"""Serve synthetic read-only summaries. No files or user input are served."""
from contextlib import closing
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from lab import database, TOTALS


class Summary(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ("/ready", "/offices"):
            return self.send_error(404)
        with closing(database()) as db:
            data = db.execute(TOTALS).fetchall()
        body = json.dumps(data if self.path == "/offices" else {"ready": len(data) == 3}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    HTTPServer(("0.0.0.0", 8080), Summary).serve_forever()
