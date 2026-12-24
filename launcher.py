"""시퀀스 배선 시험판 실행기.

이 PC 안에서만 열리는 작은 서버(127.0.0.1)로 프로그램을 띄우고, GitHub에 올라온 새 버전을 git으로 받아 온다.
화면을 모두 닫으면 몇 분 뒤 스스로 꺼진다.
  python launcher.py               켜기
  python launcher.py --no-browser  화면을 띄우지 않고 켜기 (시험용, 스스로 꺼지지 않음)
"""
import http.server
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8765
URL = f"http://localhost:{PORT}/"
HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
APP = "seqsim"
BRANCH = "main"
IDLE = 10  # 30초 x 10번 동안 화면에서 소식이 없으면 끈다
OPEN_EXT = {".html", ".js", ".css", ".webp", ".png", ".jpg", ".svg", ".ico"}
lock = threading.Lock()
seen = threading.Event()


def git(*args, timeout=60):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="never", LC_ALL="C")
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    r = subprocess.run(["git", "-C", ROOT, *args], capture_output=True, timeout=timeout, env=env, creationflags=flags)
    return r.returncode, r.stdout.decode("utf-8", "replace").strip(), r.stderr.decode("utf-8", "replace").strip()


def version_at(ref):
    code, out, _ = git("show", f"{ref}:version.js")
    if code:
        return {}
    try:
        return json.loads(out[out.index("{"):out.rindex("}") + 1])
    except ValueError:
        return {}


def check():
    if not shutil.which("git"):
        return {"error": "이 PC에 git이 없어 업데이트를 받을 수 없습니다."}
    if not os.path.isdir(os.path.join(ROOT, ".git")) or git("remote", "get-url", "origin")[0]:
        return {"error": "GitHub와 이어진 폴더가 아니어서 업데이트를 받을 수 없습니다."}
    code, _, err = git("fetch", "--quiet", "origin", BRANCH)
    if code:
        low = err.lower()
        if any(w in low for w in ("authentication", "could not read username", "not found", "403")):
            return {"error": "GitHub 로그인이 필요합니다. 이 PC에서 gh auth login으로 로그인한 뒤 다시 확인하세요."}
        return {"error": "GitHub에 연결하지 못했습니다. 인터넷 연결을 확인하세요."}
    code, out, _ = git("rev-list", "--left-right", "--count", f"HEAD...origin/{BRANCH}")
    if code:
        return {"error": "버전을 비교하지 못했습니다."}
    ahead, behind = map(int, out.split())
    if not behind:
        return {"new": False}
    v = version_at(f"origin/{BRANCH}")
    return {"new": True, "ahead": ahead, "version": v.get("version", "?"), "date": v.get("date", ""), "notes": v.get("notes", [])}


def update():
    st = check()
    if st.get("error"):
        return st
    if not st["new"]:
        return {"ok": True}
    if st["ahead"]:
        return {"error": "이 PC에만 있는 수정본이 있어 자동으로 합칠 수 없습니다. 수정본을 먼저 GitHub에 올리세요."}
    _, names, _ = git("diff", "--name-only", "HEAD", f"origin/{BRANCH}")
    code, _, _ = git("merge", "--ff-only", "--quiet", f"origin/{BRANCH}")
    if code:
        return {"error": "이 PC에서 고친 파일이 있어 덮어쓰지 않고 멈췄습니다. 고친 파일을 먼저 GitHub에 올리거나 되돌리세요."}
    return {"ok": True, "restart": "launcher.py" in names.splitlines()}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
                      ".html": "text/html; charset=utf-8", ".webp": "image/webp"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def reply(self, data, code=200):
        b = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def api(self, post):
        # 다른 웹사이트가 이 주소를 부르지 못하게 주소와 전용 머리글을 확인한다
        if self.headers.get("Host") not in HOSTS or self.headers.get("X-Seqsim") != "1":
            return self.reply({"error": "forbidden"}, 403)
        name = urllib.parse.urlsplit(self.path).path
        if name == "/api/ping" and not post:
            seen.set()
            return self.reply({"app": APP})
        job = {("/api/check", False): check, ("/api/update", True): update}.get((name, post))
        if not job:
            return self.reply({"error": "not found"}, 404)
        try:
            with lock:
                r = job()
        except subprocess.TimeoutExpired:
            r = {"error": "GitHub 응답이 너무 늦습니다. 잠시 뒤 다시 확인하세요."}
        except OSError:
            r = {"error": "git을 실행하지 못했습니다."}
        self.reply(r)

    def do_GET(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if path.startswith("/api/"):
            return self.api(False)
        if self.blocked(path):
            return self.send_error(404)
        super().do_GET()

    def do_HEAD(self):
        if self.blocked(urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)):
            return self.send_error(404)
        super().do_HEAD()

    def do_POST(self):
        self.api(True)

    def blocked(self, path):
        parts = path.replace("\\", "/").split("/")
        return self.headers.get("Host") not in HOSTS or any(p.startswith(".") for p in parts) or (
            path != "/" and os.path.splitext(path)[1].lower() not in OPEN_EXT)

    def log_message(self, *a):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True


def show():
    for base in (os.environ.get("ProgramFiles(x86)"), os.environ.get("ProgramFiles")):
        exe = os.path.join(base or "", "Microsoft", "Edge", "Application", "msedge.exe")
        if base and os.path.isfile(exe):
            subprocess.Popen([exe, f"--app={URL}"])
            return
    webbrowser.open(URL)


def running():
    try:
        q = urllib.request.Request(f"http://127.0.0.1:{PORT}/api/ping", headers={"X-Seqsim": "1"})
        with urllib.request.urlopen(q, timeout=3) as r:
            return json.load(r).get("app") == APP
    except (OSError, ValueError):
        return False


def alert(text):
    if os.name == "nt":
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, text, "시퀀스 배선 시험판", 0x30)
    else:
        print(text)


def main():
    quiet = "--no-browser" in sys.argv
    if running():
        if not quiet:
            show()
        return
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        return alert(f"다른 프로그램이 {PORT}번 포트를 쓰고 있어 켤 수 없습니다.")
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    if not quiet:
        show()
    miss = 0
    try:
        while quiet or miss < IDLE:
            time.sleep(30)
            miss = 0 if seen.is_set() else miss + 1
            seen.clear()
    except KeyboardInterrupt:
        pass
    srv.shutdown()


if __name__ == "__main__":
    main()
