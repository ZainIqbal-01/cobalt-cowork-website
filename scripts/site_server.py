"""Cobalt Cowork local site server.

Serves website/ and saves every form lead to data/leads.csv (opens in Excel).
Test submissions from the ?test runner go to data/leads-test.csv instead.

  python scripts/site_server.py            # http://localhost:4178
  python scripts/site_server.py 8080       # another port
"""
import csv, datetime as dt, json, re, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "website"
DATA = ROOT / "data"
TYPES = {"seat", "tour", "class", "incubation", "packages", "registration", "bootcamp", "course"}
COLUMNS = ["received_at", "type", "name", "phone", "role", "start", "seats", "day", "time", "session",
           "idea", "stage", "team", "service", "program", "note",
           "utm_source", "utm_medium", "utm_campaign", "referrer", "page", "submitted_at"]


def clean(v, n=600):
    return re.sub(r"[\r\n\t]+", " ", str(v or "")).strip()[:n]


def save(lead: dict) -> Path:
    path = DATA / ("leads-test.csv" if lead.get("test") else "leads.csv")
    new = not path.exists()
    row = {k: clean(lead.get(k)) for k in COLUMNS}
    row["received_at"] = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    # a leading = + - @ would run as a formula in Excel; neutralise it
    row = {k: ("'" + v if v and v[0] in "=+-@" and k != "phone" else v) for k, v in row.items()}
    with path.open("a", newline="", encoding="utf-8-sig" if new else "utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        if new:
            w.writeheader()
        w.writerow(row)
    return path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path.split("?")[0] != "/api/lead":
            return self.reply(404, {"ok": False, "error": "not found"})
        size = int(self.headers.get("Content-Length") or 0)
        if size <= 0 or size > 10_000:
            return self.reply(413, {"ok": False, "error": "bad size"})
        try:
            lead = json.loads(self.rfile.read(size))
        except ValueError:
            return self.reply(400, {"ok": False, "error": "bad json"})
        if not isinstance(lead, dict):
            return self.reply(400, {"ok": False, "error": "bad json"})
        if lead.get("type") not in TYPES:
            return self.reply(400, {"ok": False, "error": "unknown form"})
        if len(clean(lead.get("name"))) < 2 or not re.fullmatch(r"\+923\d{9}", str(lead.get("phone", ""))):
            return self.reply(400, {"ok": False, "error": "name and Pakistani mobile number needed"})
        path = save(lead)
        self.log_message("lead saved: %s -> %s", lead["type"], path.name)
        return self.reply(200, {"ok": True})


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4178
    DATA.mkdir(exist_ok=True)
    print(f"Cobalt site on http://localhost:{port}  (leads -> {DATA / 'leads.csv'})")
    ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(SITE))).serve_forever()
