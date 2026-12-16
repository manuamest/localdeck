#!/usr/bin/env python3
"""Localdeck native messaging host (Windows; macOS and Linux use localdeck-host).

Lists the TCP ports in LISTEN state on this machine, with the owning process
when the OS lets the current user see it. Read-only: it never opens, kills or
connects to anything. Standard library only, Python 3.9+.

Protocol (browser native messaging): each message is a 4-byte native-endian
length followed by UTF-8 JSON. Request ``{"type": "list"}`` returns
``{"ports": [{"port": 5173, "address": "127.0.0.1", "local": true,
"pid": 4242, "process": "node"}, ...]}``.
"""

from __future__ import annotations

import ipaddress
import json
import os
import re
import struct
import subprocess
import sys
from typing import Iterable

VERSION = "2.1.0"
LISTEN_STATE = "0A"
MAX_MESSAGE_BYTES = 1024 * 1024


# --- Linux: /proc/net/tcp{,6} -------------------------------------------------


def _decode_proc_address(value: str) -> tuple[str, int]:
    host_hex, _, port_hex = value.rpartition(":")
    raw = bytes.fromhex(host_hex)
    if len(raw) == 4:
        address = str(ipaddress.IPv4Address(raw[::-1]))
    else:
        # IPv6 is stored as four little-endian 32-bit words.
        words = b"".join(raw[i : i + 4][::-1] for i in range(0, 16, 4))
        address = str(ipaddress.IPv6Address(words))
    return address, int(port_hex, 16)


def parse_proc_net(text: str) -> list[dict]:
    """Parse the content of /proc/net/tcp or /proc/net/tcp6."""
    listeners = []
    for line in text.splitlines()[1:]:
        fields = line.split()
        if len(fields) < 10 or fields[3] != LISTEN_STATE:
            continue
        try:
            address, port = _decode_proc_address(fields[1])
        except ValueError:
            continue
        listeners.append({"port": port, "address": address, "inode": fields[9]})
    return listeners


def _socket_owners(proc_root: str) -> dict[str, int]:
    owners: dict[str, int] = {}
    try:
        pids = [name for name in os.listdir(proc_root) if name.isdigit()]
    except OSError:
        return owners
    for pid in pids:
        fd_dir = os.path.join(proc_root, pid, "fd")
        try:
            fds = os.listdir(fd_dir)
        except OSError:
            continue  # Another user's process: not visible, which is fine.
        for fd in fds:
            try:
                target = os.readlink(os.path.join(fd_dir, fd))
            except OSError:
                continue
            if target.startswith("socket:["):
                owners.setdefault(target[8:-1], int(pid))
    return owners


def _process_name(proc_root: str, pid: int) -> str | None:
    try:
        with open(os.path.join(proc_root, str(pid), "comm")) as handle:
            return handle.read().strip() or None
    except OSError:
        return None


def linux_listeners(proc_root: str = "/proc") -> list[dict]:
    listeners: list[dict] = []
    for name in ("net/tcp", "net/tcp6"):
        try:
            with open(os.path.join(proc_root, name)) as handle:
                listeners.extend(parse_proc_net(handle.read()))
        except OSError:
            continue
    owners = _socket_owners(proc_root)
    for entry in listeners:
        pid = owners.get(entry.pop("inode"))
        entry["pid"] = pid
        entry["process"] = _process_name(proc_root, pid) if pid else None
    return listeners


# --- macOS: lsof ----------------------------------------------------------------


def parse_lsof(text: str) -> list[dict]:
    """Parse ``lsof -nP -iTCP -sTCP:LISTEN -F pcn`` output."""
    listeners = []
    pid: int | None = None
    command: str | None = None
    for line in text.splitlines():
        if not line:
            continue
        tag, value = line[0], line[1:]
        if tag == "p":
            pid, command = int(value), None
        elif tag == "c":
            command = value
        elif tag == "n":
            address, _, port = value.rpartition(":")
            if not port.isdigit():
                continue
            listeners.append(
                {"port": int(port), "address": address.strip("[]"), "pid": pid, "process": command}
            )
    return listeners


def darwin_listeners() -> list[dict]:
    output = _run(["lsof", "-nP", "-iTCP", "-sTCP:LISTEN", "-F", "pcn"])
    return parse_lsof(output)


# --- Windows: netstat + tasklist -------------------------------------------------

_NETSTAT_LINE = re.compile(r"^\s*TCP\s+(\S+):(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$", re.IGNORECASE)


def parse_netstat(text: str) -> list[dict]:
    """Parse ``netstat -ano -p TCP`` / ``-p TCPv6`` output (English or localized states)."""
    listeners = []
    for line in text.splitlines():
        match = _NETSTAT_LINE.match(line)
        if match:
            address, port, pid = match.groups()
            listeners.append({"port": int(port), "address": address.strip("[]"), "pid": int(pid)})
    return listeners


def parse_tasklist(text: str) -> dict[int, str]:
    names = {}
    for line in text.splitlines():
        parts = [part.strip('"') for part in line.split('","')]
        if len(parts) >= 2 and parts[1].isdigit():
            names[int(parts[1])] = re.sub(r"\.exe$", "", parts[0], flags=re.IGNORECASE)
    return names


def windows_listeners() -> list[dict]:
    listeners = parse_netstat(_run(["netstat", "-ano", "-p", "TCP"]) + _run(["netstat", "-ano", "-p", "TCPv6"]))
    names = parse_tasklist(_run(["tasklist", "/fo", "csv", "/nh"]))
    for entry in listeners:
        entry["process"] = names.get(entry["pid"])
    return listeners


# --- Shared -----------------------------------------------------------------------


def _run(command: list[str]) -> str:
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=5, check=False)
    except (OSError, subprocess.SubprocessError):
        return ""
    return result.stdout


def is_local(address: str) -> bool:
    """True when the listener is reachable through localhost."""
    if address in {"*", "0.0.0.0", "::", "localhost"}:
        return True
    try:
        parsed = ipaddress.ip_address(address.split("%", 1)[0])
    except ValueError:
        return False
    return parsed.is_loopback or parsed.is_unspecified


def normalize(listeners: Iterable[dict]) -> list[dict]:
    """One entry per port, preferring a reachable address and a known process."""
    by_port: dict[int, dict] = {}
    for entry in listeners:
        item = {
            "port": entry["port"],
            "address": entry.get("address"),
            "local": is_local(entry.get("address") or ""),
            "pid": entry.get("pid"),
            "process": entry.get("process"),
        }
        known = by_port.get(item["port"])
        if known is None:
            by_port[item["port"]] = item
            continue
        known["local"] = known["local"] or item["local"]
        if known["process"] is None and item["process"]:
            known["pid"], known["process"] = item["pid"], item["process"]
    return [by_port[port] for port in sorted(by_port)]


def list_listeners(platform: str = sys.platform) -> list[dict]:
    if platform.startswith("linux"):
        raw = linux_listeners()
    elif platform == "darwin":
        raw = darwin_listeners()
    elif platform.startswith("win"):
        raw = windows_listeners()
    else:
        raw = []
    return normalize(raw)


def handle(message: object) -> dict:
    if isinstance(message, dict) and message.get("type") == "list":
        return {"version": VERSION, "ports": list_listeners()}
    if isinstance(message, dict) and message.get("type") == "ping":
        return {"version": VERSION}
    return {"error": "unsupported request"}


def read_message(stream) -> object | None:
    header = stream.read(4)
    if len(header) < 4:
        return None
    (length,) = struct.unpack("=I", header)
    if length > MAX_MESSAGE_BYTES:
        return None
    return json.loads(stream.read(length).decode("utf-8"))


def write_message(stream, payload: dict) -> None:
    data = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    stream.write(struct.pack("=I", len(data)))
    stream.write(data)
    stream.flush()


def main() -> int:
    stdin, stdout = sys.stdin.buffer, sys.stdout.buffer
    while True:
        try:
            message = read_message(stdin)
        except (ValueError, UnicodeDecodeError):
            write_message(stdout, {"error": "invalid message"})
            continue
        if message is None:
            return 0
        write_message(stdout, handle(message))


if __name__ == "__main__":
    sys.exit(main())
