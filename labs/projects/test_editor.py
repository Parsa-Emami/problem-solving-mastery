from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
from threading import Thread
import unittest

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]/'site'


class Editor(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        allowed = {'/fieldwork-editor.html':'text/html', '/workshops/editor.mjs':'text/javascript'}
        if self.path not in allowed:
            self.send_error(404)
            return
        raw = (SITE/self.path[1:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',allowed[self.path]+'; charset=utf-8')
        self.send_header('Content-Length',str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


class Storage(unittest.TestCase):
    def run_tabs(self, mode):
        with ThreadingHTTPServer(('127.0.0.1',0),Editor) as server:
            thread = Thread(target=server.serve_forever,args=(0.02,),daemon=True)
            thread.start()
            try:
                subprocess.run(['node',HERE/'editor-probe.mjs',str(server.server_port),mode],timeout=60,check=True)
            finally:
                server.shutdown()
                thread.join(2)

    def test_stacklab__abort_leaves_revision_free(self):
        self.run_tabs('abort')

    def test_stacklab__preserve_stale_draft(self):
        self.run_tabs('race')
