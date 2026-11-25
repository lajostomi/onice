"""Local test server:  python serve.py   (then open http://localhost:8000)

Like `python -m http.server 8000`, with two differences that matter while developing:
  * a long connection queue. The standard server only queues 5, so on Windows some of the game's many
    files can be refused and the page sticks.
  * "no-cache", so a normal reload always shows your latest changes.
"""
import http.server
import sys
from functools import partial
from pathlib import Path


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"   # keep connections open instead of opening one per file

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
handler = partial(Handler, directory=str(Path(__file__).parent))
with Server(("", port), handler) as server:
    print(f"Serving the game on http://localhost:{port}  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
