import io
import json
import os
import socket
import struct
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import localdeck_host as host  # noqa: E402

PROC_TCP = """  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode
   0: 0100007F:1435 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 111 1 0000000000000000 100 0 0 10 0
   1: 00000000:1F90 00000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 222 1 0000000000000000 100 0 0 10 0
   2: 0100007F:A1B2 0100007F:1435 01 00000000:00000000 00:00000000 00000000  1000        0 333 1 0000000000000000 20 4 30 10 -1
"""

PROC_TCP6 = """  sl  local_address                         remote_address                        st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode
   0: 00000000000000000000000001000000:0BB8 00000000000000000000000000000000:0000 0A 00000000:00000000 00:00000000 00000000  1000        0 444 1 0000000000000000 100 0 0 10 0
"""


def test_parse_proc_net_keeps_only_listeners():
    assert host.parse_proc_net(PROC_TCP) == [
        {"port": 5173, "address": "127.0.0.1", "inode": "111"},
        {"port": 8080, "address": "0.0.0.0", "inode": "222"},
    ]


def test_parse_proc_net_decodes_ipv6_loopback():
    assert host.parse_proc_net(PROC_TCP6) == [{"port": 3000, "address": "::1", "inode": "444"}]


def test_linux_listeners_maps_sockets_to_processes(tmp_path):
    (tmp_path / "net").mkdir()
    (tmp_path / "net" / "tcp").write_text(PROC_TCP)
    (tmp_path / "net" / "tcp6").write_text(PROC_TCP6)
    proc = tmp_path / "4242"
    (proc / "fd").mkdir(parents=True)
    (proc / "comm").write_text("node\n")
    os.symlink("socket:[111]", proc / "fd" / "3")
    os.symlink("/dev/null", proc / "fd" / "0")

    listeners = host.linux_listeners(str(tmp_path))

    assert {"port": 5173, "address": "127.0.0.1", "pid": 4242, "process": "node"} in listeners
    assert {"port": 8080, "address": "0.0.0.0", "pid": None, "process": None} in listeners


def test_parse_lsof():
    output = "p501\ncnode\nn127.0.0.1:5173\nn[::1]:5173\np77\ncpostgres\nn*:5432\n"
    assert host.parse_lsof(output) == [
        {"port": 5173, "address": "127.0.0.1", "pid": 501, "process": "node"},
        {"port": 5173, "address": "::1", "pid": 501, "process": "node"},
        {"port": 5432, "address": "*", "pid": 77, "process": "postgres"},
    ]


def test_parse_netstat_and_tasklist():
    netstat = (
        "Active Connections\n\n  Proto  Local Address          Foreign Address        State           PID\n"
        "  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1100\n"
        "  TCP    127.0.0.1:5173         0.0.0.0:0              LISTENING       8800\n"
        "  TCP    127.0.0.1:50000        127.0.0.1:5173         ESTABLISHED     9000\n"
        "  TCP    [::1]:3000             [::]:0                 LISTENING       8801\n"
    )
    assert host.parse_netstat(netstat) == [
        {"port": 135, "address": "0.0.0.0", "pid": 1100},
        {"port": 5173, "address": "127.0.0.1", "pid": 8800},
        {"port": 3000, "address": "::1", "pid": 8801},
    ]
    tasklist = '"svchost.exe","1100","Services","0","10,000 K"\n"node.exe","8800","Console","1","50,000 K"\n'
    assert host.parse_tasklist(tasklist) == {1100: "svchost", 8800: "node"}


@pytest.mark.parametrize(
    ("address", "expected"),
    [("127.0.0.1", True), ("::1", True), ("0.0.0.0", True), ("::", True), ("*", True), ("192.168.1.4", False), ("fe80::1%en0", False)],
)
def test_is_local(address, expected):
    assert host.is_local(address) is expected


def test_normalize_merges_ports_and_prefers_known_process():
    result = host.normalize(
        [
            {"port": 8080, "address": "192.168.1.4", "pid": None, "process": None},
            {"port": 8080, "address": "127.0.0.1", "pid": 9, "process": "python3"},
            {"port": 22, "address": "0.0.0.0", "pid": None, "process": None},
        ]
    )
    assert result == [
        {"port": 22, "address": "0.0.0.0", "local": True, "pid": None, "process": None},
        {"port": 8080, "address": "192.168.1.4", "local": True, "pid": 9, "process": "python3"},
    ]


def test_handle_rejects_unknown_requests():
    assert host.handle({"type": "kill"}) == {"error": "unsupported request"}
    assert host.handle("list") == {"error": "unsupported request"}


def test_message_round_trip():
    buffer = io.BytesIO()
    host.write_message(buffer, {"type": "list"})
    buffer.seek(0)
    assert host.read_message(buffer) == {"type": "list"}


@pytest.mark.skipif(not sys.platform.startswith("linux"), reason="reads /proc")
def test_end_to_end_reports_a_real_listener():
    server = socket.socket()
    server.bind(("127.0.0.1", 0))
    server.listen()
    port = server.getsockname()[1]
    try:
        request = json.dumps({"type": "list"}).encode()
        process = subprocess.run(
            [sys.executable, str(Path(host.__file__))],
            input=struct.pack("=I", len(request)) + request,
            capture_output=True,
            check=True,
            timeout=10,
        )
        (length,) = struct.unpack("=I", process.stdout[:4])
        reply = json.loads(process.stdout[4 : 4 + length])
    finally:
        server.close()

    match = next(entry for entry in reply["ports"] if entry["port"] == port)
    assert match["local"] is True
    assert match["pid"] == os.getpid()
