"""Find public Greenhouse board IDs from Simplify's internship directory.
Only employer metadata is retained. Openings come from the employer API.
"""
import json
import re
from collections import Counter
from urllib.parse import urlsplit
from urllib.request import urlopen

from catalog import ROOT, BOARDS, fetch, futures

DIRECTORY = "https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json"


def discover():
    with urlopen(DIRECTORY, timeout=30) as response:
        entries = json.load(response)
    names, priority = {}, Counter()
    for item in entries:
        url = urlsplit(item.get("url") or "")
        if url.hostname not in {"boards.greenhouse.io", "job-boards.greenhouse.io"}:
            continue
        match = re.fullmatch(r"/([a-zA-Z0-9_-]+)/jobs/\d+/?", url.path)
        if not match:
            continue
        key = match[1]
        name = item["company_name"].strip()
        if name and key not in BOARDS and name.casefold() not in {x.casefold() for x in BOARDS.values()}:
            names[key] = name
            priority[key] += 10 if item.get("active") else 1
    seen = {x.casefold() for x in BOARDS.values()}
    found = {}
    with futures.ThreadPoolExecutor(max_workers=4) as pool:
        tasks = {pool.submit(fetch, k): k for k, _ in priority.most_common(150)}
        for task, key in tasks.items():
            try:
                jobs = task.result()
            except Exception as exc:
                print(key, exc)
                continue
            if jobs and names[key].casefold() not in seen:
                seen.add(names[key].casefold())
                found[key] = names[key]
    if not found:
        raise SystemExit("No additional boards verified")
    (ROOT / "backend/boards.json").write_text(json.dumps(found, indent=2, sort_keys=True)+"\n", encoding="utf-8")
    print(len(found), "additional employers")


if __name__ == "__main__":
    discover()
