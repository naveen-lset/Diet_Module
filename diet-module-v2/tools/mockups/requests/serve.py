"""Mockup server (7 Dec 2026; reused for the Diet Requests mockup, 10–11 Dec 2026): serves diet-module-v2 at / and this mock folder at /mock/. Usage: python3 serve.py <v2 dir> <port>"""
import http.server, functools, sys, os, posixpath, urllib.parse

V2 = os.path.abspath(sys.argv[1]); MOCK = os.path.dirname(os.path.abspath(__file__)); PORT = int(sys.argv[2])

class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = posixpath.normpath(urllib.parse.unquote(urllib.parse.urlsplit(path).path))
        if p == '/mock' or p.startswith('/mock/'):
            root, rest = MOCK, p[len('/mock'):]
        else:
            root, rest = V2, p
        full = os.path.abspath(os.path.join(root, rest.lstrip('/')))
        return full if full.startswith(root) else root
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass

http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
