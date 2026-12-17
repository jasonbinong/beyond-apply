"""Refresh public listings in a standalone SQLite database and export for static hosting."""
import concurrent.futures as futures
import json
import os
import sqlite3
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB = Path(os.getenv("NEXUS_CATALOG_DB", ROOT / "backend/catalog.db"))
BOARDS = {
    "stripe": "Stripe", "cloudflare": "Cloudflare", "figma": "Figma", "datadog": "Datadog",
    "airbnb": "Airbnb", "coinbase": "Coinbase", "discord": "Discord", "duolingo": "Duolingo",
    "mongodb": "MongoDB", "reddit": "Reddit", "robinhood": "Robinhood", "twitch": "Twitch",
    "affirm": "Affirm", "gusto": "Gusto", "lyft": "Lyft", "pinterest": "Pinterest",
}


def fetch(key):
    url = f"https://boards-api.greenhouse.io/v1/boards/{key}/jobs"
    with urllib.request.urlopen(url, timeout=18) as response:
        data = json.load(response)
    jobs = data["jobs"]
    if not isinstance(jobs, list) or data.get("meta", {}).get("total", len(jobs)) != len(jobs):
        raise ValueError("Incomplete board")
    return [(key, int(j["id"]), j["title"], (j.get("location") or {}).get("name") or "",
             j["absolute_url"]) for j in jobs if j["absolute_url"].startswith("https://") and j["title"]]


def replace(conn, key, rows, stamp):
    with conn:
        conn.execute("DELETE FROM listings WHERE board=?", (key,))
        conn.executemany("INSERT INTO listings VALUES (?,?,?,?,?)", rows)
        conn.execute("INSERT OR REPLACE INTO sources VALUES (?,?)", (key, stamp))


def refresh():
    directory = {**BOARDS, **json.loads((ROOT / "backend/boards.json").read_text(encoding="utf-8"))}
    conn = sqlite3.connect(DB)
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS sources(board TEXT PRIMARY KEY, checked TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS listings(board TEXT, id INTEGER, role TEXT, location TEXT,
      link TEXT NOT NULL, PRIMARY KEY(board,id));
    """)
    now = datetime.now(timezone.utc)
    success = 0
    with futures.ThreadPoolExecutor(max_workers=4) as pool:
        tasks = {pool.submit(fetch, k): k for k in directory}
        for task in futures.as_completed(tasks):
            key = tasks[task]
            try:
                rows = task.result()
                replace(conn, key, rows, now.isoformat())
                success += 1
                print(key, len(rows))
            except Exception as exc:
                print(key, str(exc))
    if not success:
        raise SystemExit("No successful boards. Existing export retained.")
    boards = {}
    for key, checked in conn.execute("SELECT board,checked FROM sources ORDER BY board"):
        if key in directory and datetime.fromisoformat(checked) >= now - timedelta(hours=24):
            jobs = conn.execute("SELECT id,role,location,link FROM listings WHERE board=? ORDER BY id DESC", (key,))
            boards[key] = {"checked": checked, "jobs": list(jobs)}
    conn.close()
    out = ROOT / "jobs.json"
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(boards, separators=(",", ":")), encoding="utf-8")
    tmp.replace(out)
    names = dict(sorted(directory.items(), key=lambda item: item[1].casefold()))
    (ROOT / "employers.js").write_text("const nexusEmployers = " + json.dumps(names, indent=2) + ";\n", encoding="utf-8")
    print(len(boards), "boards,", sum(len(x["jobs"]) for x in boards.values()), "roles")


if __name__ == "__main__":
    refresh()
