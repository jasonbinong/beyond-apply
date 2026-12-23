"""Verify additional Greenhouse employers from MIT-licensed open-ats-feed."""
import json
import re
import sqlite3
from datetime import datetime, timezone
from urllib.request import urlopen
from catalog import ROOT, DB, BOARDS, futures, replace
from feeds import fetch

BASE = "https://raw.githubusercontent.com/veresk06/open-ats-feed/main/"


def check(key):
    with urlopen(f"https://boards-api.greenhouse.io/v1/boards/{key}/jobs", timeout=15) as response:
        jobs = json.load(response)['jobs']
    if jobs and jobs[0].get("company_name"):
        return jobs[0]['company_name'].strip(), fetch(key)
    return None, []


def expand(limit=730):
    with urlopen(BASE+"LICENSE", timeout=30) as source:
        (ROOT/"backend/open-ats-feed.LICENSE").write_bytes(source.read())
    with urlopen(BASE+"data/coverage-c3-fast.json", timeout=30) as source:
        candidates = json.load(source)['greenhouse']
    path = ROOT/'backend/boards.json'
    names = json.loads(path.read_text(encoding="utf-8"))
    prior = {x.casefold() for x in [*names.values(), *BOARDS.values()]}
    keys = [r['token'] for r in candidates if 8 <= r.get('jobs',0) <= 150
            and re.fullmatch('[a-zA-Z0-9_-]+',r['token']) and r['token'] not in names and r['token'] not in BOARDS]
    import random
    random.Random(datetime.now(timezone.utc).strftime("%G-%V")).shuffle(keys)
    conn = sqlite3.connect(DB, timeout=30)
    with futures.ThreadPoolExecutor(max_workers=5) as pool:
        for future, key in [(pool.submit(check,k), k) for k in keys[:limit]]:
            try:
                name, rows = future.result()
            except Exception:
                continue
            if rows and name and name.casefold() not in prior:
                names[key] = name
                prior.add(name.casefold())
                replace(conn, key, rows, datetime.now(timezone.utc).isoformat())
    conn.close()
    path.write_text(json.dumps(names, indent=2, sort_keys=True)+'\n', encoding='utf-8')
    print(len(names), 'candidate boards')


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=730)
    expand(parser.parse_args().limit)
