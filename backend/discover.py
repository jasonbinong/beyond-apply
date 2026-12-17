"""Discover employer IDs only. Validate actual openings separately in catalog.py."""
import json
import re
from collections import Counter, defaultdict
from urllib.parse import urlsplit
from urllib.request import urlopen
from catalog import ROOT, BOARDS

hosts = {"boards.greenhouse.io": "", "job-boards.greenhouse.io": "",
         "jobs.ashbyhq.com": "ashby:", "jobs.lever.co": "lever:"}


def discover():
    path = ROOT / "backend/boards.json"
    known = json.loads(path.read_text(encoding="utf-8"))
    names = defaultdict(Counter)
    for repo in ["Summer2027-Internships", "New-Grad-Positions"]:
        url = f"https://raw.githubusercontent.com/SimplifyJobs/{repo}/dev/.github/scripts/listings.json"
        with urlopen(url, timeout=40) as response:
            records = json.load(response)
        for item in records:
            u = urlsplit(item.get("url") or "")
            if u.hostname not in hosts:
                continue
            pattern = r"/([\w.-]+)/" + (r"jobs/\d+" if not hosts[u.hostname] else r"[\da-fA-F-]{32,36}") + r"(?:/apply)?/?"
            m = re.fullmatch(pattern, u.path, re.ASCII)
            name = item["company_name"].strip()
            if m and name and m[1] not in (".", ".."):
                names[hosts[u.hostname]+m[1]][name] += 1
    ids = {k.casefold() for k in [*known, *BOARDS]}
    for key, choices in names.items():
        if key.casefold() not in ids:
            known[key] = choices.most_common(1)[0][0]
            ids.add(key.casefold())
    path.write_text(json.dumps(known, indent=2, sort_keys=True)+"\n", encoding="utf-8")
    print(len(ids), "candidate boards")


if __name__ == "__main__":
    discover()
