"""Refresh public listings in a standalone SQLite database and export for static hosting."""
import concurrent.futures as futures
import json
import os
import sqlite3
from feeds import fetch
from export_jobs import export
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


def replace(conn, key, rows, stamp):
    with conn:
        conn.execute("DELETE FROM postings WHERE board=?", (key,))
        conn.executemany("INSERT INTO postings VALUES (?,?,?,?,?,?)", rows)
        conn.execute("INSERT OR REPLACE INTO sources VALUES (?,?)", (key, stamp))


def refresh():
    directory = {**BOARDS, **json.loads((ROOT / "backend/boards.json").read_text(encoding="utf-8"))}
    conn = sqlite3.connect(DB)
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS sources(board TEXT PRIMARY KEY, checked TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS postings(board TEXT, id TEXT, role TEXT, location TEXT,
      link TEXT NOT NULL, details TEXT, PRIMARY KEY(board,id));
    """)
    now = datetime.now(timezone.utc)
    success = 0
    with futures.ThreadPoolExecutor(max_workers=6) as pool:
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
    if success < len(directory)*0.75:
        raise SystemExit("Too few responding boards. Keeping previous export.")
    export(conn, directory, ROOT)
    conn.close()


if __name__ == "__main__":
    refresh()
