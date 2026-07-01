#!/usr/bin/env python3
"""OpenMind HTTP server with auto-discovery of projects in data/."""

import json
import os
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

# ROOT = openmind/ (3 levels up from .internal/tools/server.py)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(ROOT, 'data')

class OpenMindHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        path = unquote(self.path.split('?')[0])

        if path == '/api/projects':
            self._handle_projects()
        elif path.startswith('/api/projects/') and path.endswith('/files'):
            self._handle_project_files(path)
        elif path == '/api/context':
            self._handle_get_context()
        else:
            super().do_GET()

    def do_POST(self):
        path = unquote(self.path.split('?')[0])

        if path == '/api/context':
            self._handle_post_context()
        elif path == '/api/context/clear':
            self._handle_clear_context()
        elif path.startswith('/api/save/'):
            self._handle_save(path)
        else:
            self._send_json(404, {'error': 'Not found'})

    # --- API handlers ---

    def _handle_projects(self):
        """List all projects in data/ directory."""
        if not os.path.isdir(DATA_DIR):
            self._send_json(200, {'projects': []})
            return

        projects = sorted([
            d for d in os.listdir(DATA_DIR)
            if os.path.isdir(os.path.join(DATA_DIR, d))
        ])
        self._send_json(200, {'projects': projects})

    def _handle_project_files(self, url_path):
        """List JSON files in a project."""
        parts = url_path.split('/')
        # /api/projects/{name}/files
        if len(parts) < 5:
            self._send_json(400, {'error': 'Invalid path'})
            return

        name = parts[3]
        project_dir = os.path.realpath(os.path.join(DATA_DIR, name))

        # Path traversal protection
        if not project_dir.startswith(os.path.realpath(DATA_DIR)):
            self._send_json(403, {'error': 'Forbidden'})
            return

        if not os.path.isdir(project_dir):
            self._send_json(404, {'error': 'Project not found'})
            return

        files = sorted([
            f for f in os.listdir(project_dir)
            if f.endswith('.json') and os.path.isfile(os.path.join(project_dir, f))
        ])
        self._send_json(200, {'files': files})

    def _handle_get_context(self):
        """Read context.json."""
        ctx_path = os.path.join(ROOT, 'context.json')
        if os.path.exists(ctx_path):
            with open(ctx_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            self._send_json(200, data)
        else:
            self._send_json(200, {'contexts': []})

    def _handle_post_context(self):
        """Update context.json."""
        body = self._read_body()
        if body is None:
            return

        ctx_path = os.path.join(ROOT, 'context.json')
        with open(ctx_path, 'w', encoding='utf-8') as f:
            json.dump(body, f, indent=2)
        self._send_json(200, {'ok': True})

    def _handle_clear_context(self):
        """Reset context.json."""
        ctx_path = os.path.join(ROOT, 'context.json')
        with open(ctx_path, 'w', encoding='utf-8') as f:
            json.dump({'contexts': []}, f, indent=2)
        self._send_json(200, {'ok': True})

    def _handle_save(self, url_path):
        """Save any JSON file."""
        # /api/save/{path...}
        file_path = url_path[len('/api/save/'):]
        if not file_path:
            self._send_json(400, {'error': 'No path'})
            return

        # Resolve and check for traversal
        real_path = os.path.realpath(os.path.join(ROOT, file_path))
        if not real_path.startswith(os.path.realpath(ROOT)):
            self._send_json(403, {'error': 'Forbidden'})
            return

        # Only allow .json files
        if not real_path.endswith('.json'):
            self._send_json(403, {'error': 'Only JSON files allowed'})
            return

        body = self._read_body()
        if body is None:
            return

        os.makedirs(os.path.dirname(real_path), exist_ok=True)
        with open(real_path, 'w', encoding='utf-8') as f:
            json.dump(body, f, indent=2)
        self._send_json(200, {'ok': True})

    # --- Helpers ---

    def _read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        if length == 0:
            self._send_json(400, {'error': 'Empty body'})
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            self._send_json(400, {'error': 'Invalid JSON'})
            return None

    def _send_json(self, code, data):
        body = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        # Quieter logging
        if '/api/' in (args[0] if args else ''):
            return
        super().log_message(format, *args)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server = HTTPServer(('localhost', port), OpenMindHandler)
    print(f'OpenMind server running at http://localhost:{port}')
    print(f'Root: {ROOT}')
    print(f'Data: {DATA_DIR}')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nShutting down.')
        server.server_close()


if __name__ == '__main__':
    main()
