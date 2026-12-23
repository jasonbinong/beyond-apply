"""Prepare static search files from a completed catalog refresh."""
import json
import re
from datetime import datetime, timezone, timedelta
from urllib.parse import urlsplit, parse_qsl


def identity(link):
    url = urlsplit(link)
    query = sorted((k, v) for k, v in parse_qsl(url.query) if not k.startswith(('utm_', 'gh_src')))
    return url.netloc.lower(), url.path.rstrip('/'), tuple(query)


def guard_volume(path, boards):
    """Avoid replacing a healthy snapshot with a partial provider response."""
    if not path.exists():
        return
    previous = json.loads(path.read_text(encoding="utf-8"))
    before = sum(len(board["jobs"]) for board in previous.values())
    after = sum(len(board["jobs"]) for board in boards.values())
    if before >= 1000 and (after < before * .75 or len(boards) < len(previous) * .75):
        raise ValueError(f"Unexpected catalog drop ({before} to {after} jobs). Previous export retained.")


def export(conn, directory, root):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    boards, links, fingerprints = {}, set(), {}
    for key, checked in conn.execute("SELECT board,checked FROM sources ORDER BY checked DESC,board"):
        if key not in directory or datetime.fromisoformat(checked) < cutoff:
            continue
        name = directory[key]
        source = key.partition(':')[0] if ':' in key else 'greenhouse'
        jobs = []
        for uid, role, place, link, metadata in conn.execute(
            "SELECT id,role,location,link,details FROM postings WHERE board=? ORDER BY id DESC", (key,)
        ):
            ref = identity(link)
            fingerprint = tuple(re.sub(r'\s+', ' ', v.strip().casefold()) for v in (name, role, place))
            if ref in links or (place and fingerprints.get(fingerprint, source) != source):
                continue
            links.add(ref)
            fingerprints[fingerprint] = source
            jobs.append([uid, role, place, link, *json.loads(metadata)])
        if jobs:
            boards[key] = {"company": name, "checked": checked, "jobs": jobs}
    if not boards:
        raise ValueError("No current postings")
    guard_volume(root / "jobs.json", boards)
    names = {k: directory[k] for k in sorted(boards, key=lambda k: directory[k].casefold())}
    for file, body in [('jobs.json', json.dumps(boards, separators=(',', ':'))),
                       ('employers.js', 'const nexusEmployers = '+json.dumps(names, indent=2)+';\n')]:
        tmp = root / (file+'.tmp')
        tmp.write_text(body, encoding='utf-8')
        tmp.replace(root / file)
    print(len(set(v.casefold() for v in names.values())), 'distinct employer names,',
          len(boards), 'boards,', len(links), 'roles')


if __name__ == '__main__':
    from catalog import DB, ROOT, BOARDS
    import sqlite3
    export(sqlite3.connect(DB), {**BOARDS, **json.loads((ROOT/'backend/boards.json').read_text())}, ROOT)
