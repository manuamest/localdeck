"""Tests for the dependency-free macOS/Linux helper (localdeck-host)."""

import json
import os
import shutil
import socket
import struct
import subprocess
import sys
from pathlib import Path

import pytest

HOST = Path(__file__).resolve().parents[1] / "localdeck-host"

LSOF = "p501\ncnode\nf20\nn127.0.0.1:5173\nf21\nn[::1]:5173\np77\ncpost\"gres\nf5\nn*:5432\n"
NETSTAT = """Active Internet connections (including servers)
Proto Recv-Q Send-Q  Local Address          Foreign Address        (state)
tcp4       0      0  127.0.0.1.5173         *.*                    LISTEN
tcp46      0      0  *.7000                 *.*                    LISTEN
tcp4       0      0  192.168.1.20.9100      *.*                    LISTEN
tcp4       0      0  127.0.0.1.50000        127.0.0.1.5173         ESTABLISHED
"""
SS = """State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
LISTEN 0      511        127.0.0.1:3000      0.0.0.0:*     users:(("node",pid=8801,fd=23))
LISTEN 0      4096         0.0.0.0:22        0.0.0.0:*
LISTEN 0      511            [::1]:3000         [::]:*     users:(("node",pid=8801,fd=24))
LISTEN 0      128   127.0.0.53%lo:53        0.0.0.0:*     users:(("systemd-resolve",pid=600,fd=13))
"""


def fake_bin(tmp_path, **commands):
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    for name, output in commands.items():
        data = tmp_path / f"{name}.out"
        data.write_text(output)
        script = bin_dir / name
        script.write_text(f"#!/bin/sh\nexec /bin/cat '{data}'\n")
        script.chmod(0o755)
    return bin_dir


def run_list(bin_dir, *, keep_system=True):
    env = {**os.environ, "PATH": f"{bin_dir}:{os.environ['PATH']}" if keep_system else str(bin_dir)}
    result = subprocess.run(["sh", str(HOST), "--list"], capture_output=True, text=True, env=env, check=True)
    return json.loads(result.stdout)["ports"]


def test_macos_merges_lsof_and_netstat(tmp_path):
    bin_dir = fake_bin(tmp_path, uname="Darwin\n", lsof=LSOF, netstat=NETSTAT)
    assert run_list(bin_dir) == [
        {"port": 5173, "address": "127.0.0.1", "local": True, "pid": 501, "process": "node"},
        {"port": 5432, "address": "*", "local": True, "pid": 77, "process": 'post"gres'},
        {"port": 7000, "address": "*", "local": True, "pid": None, "process": None},
        {"port": 9100, "address": "192.168.1.20", "local": False, "pid": None, "process": None},
    ]


def test_linux_reads_ss(tmp_path):
    bin_dir = fake_bin(tmp_path, uname="Linux\n", ss=SS)
    ports = {entry["port"]: entry for entry in run_list(bin_dir)}
    assert ports[3000] == {"port": 3000, "address": "127.0.0.1", "local": True, "pid": 8801, "process": "node"}
    assert ports[22]["local"] is True and ports[22]["process"] is None
    assert ports[53]["process"] == "systemd-resolve" and ports[53]["local"] is True


@pytest.mark.skipif(sys.platform not in {"linux", "darwin"}, reason="macOS and Linux only")
def test_native_messaging_round_trip_reports_a_real_listener():
    server = socket.socket()
    server.bind(("127.0.0.1", 0))
    server.listen()
    port = server.getsockname()[1]
    try:
        request = json.dumps({"type": "list"}).encode()
        process = subprocess.run(
            ["sh", str(HOST)],
            input=struct.pack("<I", len(request)) + request + struct.pack("<I", 15) + b'{"type":"ping"}',
            capture_output=True,
            check=True,
            timeout=20,
        )
    finally:
        server.close()

    output = process.stdout
    (length,) = struct.unpack("<I", output[:4])
    reply = json.loads(output[4 : 4 + length])
    rest = output[4 + length :]
    (ping_length,) = struct.unpack("<I", rest[:4])
    assert json.loads(rest[4 : 4 + ping_length]) == {"version": reply["version"]}
    assert any(entry["port"] == port and entry["local"] for entry in reply["ports"])


def test_rejects_unknown_requests():
    request = b'{"type":"kill"}'
    output = subprocess.run(
        ["sh", str(HOST)], input=struct.pack("<I", len(request)) + request, capture_output=True, check=True
    ).stdout
    assert json.loads(output[4:]) == {"error": "unsupported request"}


@pytest.mark.skipif(shutil.which("dash") is None, reason="dash not installed")
def test_runs_under_a_strict_posix_shell(tmp_path):
    bin_dir = fake_bin(tmp_path, uname="Darwin\n", lsof=LSOF, netstat="")
    env = {**os.environ, "PATH": f"{bin_dir}:{os.environ['PATH']}"}
    result = subprocess.run(["dash", str(HOST), "--list"], capture_output=True, text=True, env=env, check=True)
    assert json.loads(result.stdout)["ports"][0]["port"] == 5173
