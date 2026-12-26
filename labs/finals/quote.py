"""A stateless teaching service. Pod mode is confined to the disposable lab."""
import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import socket
import time


class Quote(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        mode = self.server.mode
        status = 200
        payload = {'build': self.server.build, 'instance': socket.gethostname() if self.server.pod else 'local'}
        if self.path == '/ready':
            status = 503 if mode == 'cold' else 200
        elif self.path.startswith('/quote/') and self.path[7:].isascii() and self.path[7:].isdigit() and len(self.path) <= 12:
            quantity = int(self.path[7:])
            if mode == 'slow':
                time.sleep(.15)
            if mode in ('down', 'cold'):
                status = 503
            elif quantity > 0:
                # A volume tier starts at ten units. One lab build misprices the boundary.
                price = 97 if quantity >= 10 else 100
                payload['cents'] = price * quantity + int(mode == 'drift' and quantity == 10)
            else:
                status = 400
        elif self.path != '/live':
            status = 404
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('build', choices=['blue', 'green'])
    cli.add_argument('mode', choices=['ok', 'cold', 'down', 'drift', 'slow'])
    cli.add_argument('--pod', action='store_true')
    args = cli.parse_args()
    address = ('0.0.0.0', 8080) if args.pod else ('127.0.0.1', 0)
    with HTTPServer(address, Quote) as server:
        server.mode, server.build, server.pod = args.mode, args.build, args.pod
        print(server.server_port, flush=True)
        server.serve_forever()
