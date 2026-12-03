import http.server, functools, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
d = sys.argv[1]; p = int(sys.argv[2])
http.server.ThreadingHTTPServer(('127.0.0.1', p), functools.partial(H, directory=d)).serve_forever()
