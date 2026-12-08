"""Deterministic, loopback-only DevOps network lab. No privileges or network targets."""
from __future__ import annotations

import argparse
import contextlib
import http.client
import ipaddress
import json
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LOOPBACK = "127.0.0.1"
CASES = ("transport", "refused", "timeout", "dns", "ready", "unhealthy", "upstream", "routes")
HTTP_CASES = {"ready": 200, "unhealthy": 503, "upstream": 502}


@contextlib.contextmanager
def listener(status: int, delayed: bool = False):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if delayed:
                # Client times out after connecting; this is not a TCP connect timeout.
                time.sleep(0.45)
            try:
                self.send_response(status if self.path == "/readyz" else 404)
                self.send_header("Content-Length", "0")
                self.end_headers()
            except (BrokenPipeError, ConnectionResetError):
                pass

    with ThreadingHTTPServer((LOOPBACK, 0), Handler) as server:
        worker = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True)
        worker.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            worker.join(timeout=1)


def transport():
    with listener(200) as port:
        with socket.create_connection((LOOPBACK, port), timeout=1):
            return {"layer": "TCP", "observation": "connected"}


def refused():
    # Hold an ephemeral port without listening: no race with an unrelated process.
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as bound:
        bound.bind((LOOPBACK, 0))
        port = bound.getsockname()[1]
        try:
            with socket.create_connection((LOOPBACK, port), timeout=1):
                raise RuntimeError("An unlistened port unexpectedly accepted TCP")
        except ConnectionRefusedError:
            return {"layer": "TCP", "observation": "connection_refused"}


def http_probe(port: int, timeout: float):
    conn = http.client.HTTPConnection(LOOPBACK, port, timeout=timeout)
    connected = False
    try:
        conn.connect()
        connected = True
        conn.request("GET", "/readyz")
        with conn.getresponse() as response:
            return {"layer": "HTTP", "observation": "status", "status": response.status}
    except socket.timeout:
        return {"layer": "HTTP" if connected else "TCP",
                "observation": "response_timeout" if connected else "connect_timeout"}
    finally:
        conn.close()


def dns_demo():
    # Hosts-file analogue, intentionally not a recursive DNS query. No external resolver.
    synthetic = {"api.lab.invalid": LOOPBACK}
    return {"layer": "resolution_model", "observation": "synthetic_only",
            "known": synthetic.get("api.lab.invalid"), "missing": synthetic.get("missing.lab.invalid")}


def routes():
    entries = [(ipaddress.ip_network(prefix), next_hop) for prefix, next_hop in (
        ("0.0.0.0/0", "192.0.2.1"),
        ("10.42.8.0/24", "192.0.2.2"),
        ("10.42.8.64/26", "192.0.2.3"),
        ("10.42.8.64/28", "192.0.2.4"),
    )]
    matches = []
    for target in ("10.42.8.70", "10.42.8.100", "10.42.8.222", "203.0.113.20"):
        address = ipaddress.ip_address(target)
        network, hop = max(((prefix, hop) for prefix, hop in entries if address in prefix),
                           key=lambda row: row[0].prefixlen)
        matches.append({"destination": target, "prefix": str(network), "next_hop": hop})
    return {"layer": "routing_model", "observation": "longest_prefix", "matches": matches}


def run(case: str) -> dict:
    if case == "transport":
        result = transport()
    elif case == "refused":
        result = refused()
    elif case == "timeout":
        with listener(200, delayed=True) as port:
            result = http_probe(port, 0.16)
    elif case == "dns":
        result = dns_demo()
    elif case == "routes":
        result = routes()
    elif case in HTTP_CASES:
        # HTTP symptoms are scripted. No separate gateway, DNS server or backend is started.
        with listener(HTTP_CASES[case]) as port:
            result = http_probe(port, 1)
    else:
        raise ValueError("Unknown owned-lab case")
    return {"case": case, **result}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=(*CASES, "all"))
    args = parser.parse_args()
    results = [run(case) for case in CASES] if args.case == "all" else run(args.case)
    print(json.dumps(results, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
