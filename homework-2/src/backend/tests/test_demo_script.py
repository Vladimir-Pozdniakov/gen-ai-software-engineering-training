"""Regression tests for demo/run_demo.sh, run against a fake API server (no installs, no build)."""
import os
import shutil
import signal
import socket
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[3] / "demo" / "run_demo.sh"

pytestmark = pytest.mark.skipif(
    os.name == "nt" or not (shutil.which("bash") and shutil.which("curl")), reason="needs bash and curl"
)

FAKE_UVICORN = """
import os, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"[]")

    def do_POST(self):
        self.rfile.read(int(self.headers["Content-Length"]))
        self.send_response(int(os.environ.get("FAKE_IMPORT_STATUS", "200"))); self.end_headers()
        self.wfile.write(b"IMPORTED")

if os.environ.get("FAKE_CRASH"):
    sys.exit(1)
time.sleep(float(os.environ.get("FAKE_DELAY", "0")))
HTTPServer(("127.0.0.1", int(sys.argv[sys.argv.index("--port") + 1])), Handler).serve_forever()
"""


def _executable(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)
    path.chmod(0o755)


@pytest.fixture
def demo(tmp_path):
    (tmp_path / "demo" / "sample-data").mkdir(parents=True)
    shutil.copy(SCRIPT, tmp_path / "demo" / "run_demo.sh")
    for ext in ("csv", "json", "xml"):
        (tmp_path / "demo" / "sample-data" / f"sample_tickets.{ext}").write_text("x")
    (tmp_path / "src" / "frontend").mkdir(parents=True)
    venv = tmp_path / "src" / "backend" / ".venv" / "bin"
    _executable(venv / "pip", "#!/bin/sh\n")
    _executable(venv / "python", f'#!/bin/sh\nexec "{sys.executable}" "$@"\n')
    _executable(venv / "uvicorn", f"#!{sys.executable}\n{FAKE_UVICORN}")
    _executable(tmp_path / "bin" / "npm", "#!/bin/sh\n")
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    processes = []

    def start(**env):
        proc = subprocess.Popen(
            ["bash", str(tmp_path / "demo" / "run_demo.sh")],
            env={**os.environ, "PATH": f"{tmp_path / 'bin'}{os.pathsep}{os.environ['PATH']}",
                 "DEMO_PORT": str(port), **env},
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True,
        )
        processes.append(proc)
        return proc

    start.port = port
    yield start
    for proc in processes:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass


def test_waits_for_a_slow_server(demo):
    proc = demo(FAKE_DELAY="3")
    lines = []
    for line in proc.stdout:
        lines.append(line)
        if line.startswith("Open http"):
            break
    assert "".join(lines).count("IMPORTED") == 3


def test_reports_a_server_that_exits(demo):
    out, _ = demo(FAKE_CRASH="1").communicate(timeout=20)
    assert "The API server exited" in out


def test_refuses_a_port_in_use(demo):
    with socket.socket() as other:
        other.bind(("127.0.0.1", demo.port))
        other.listen()
        proc = demo()
        out, _ = proc.communicate(timeout=20)
    assert proc.returncode != 0 and "already in use" in out
    assert "IMPORTED" not in out


def test_fails_when_an_import_is_rejected(demo):
    proc = demo(FAKE_IMPORT_STATUS="500")
    out, _ = proc.communicate(timeout=20)
    assert proc.returncode != 0 and "Open http" not in out
