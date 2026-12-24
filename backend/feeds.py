"""Normalize public ATS listings. Never retain complete job descriptions."""
import re
import json
import html
from urllib.request import urlopen


from pathlib import Path
from datetime import datetime

terms = json.loads((Path(__file__).resolve().parent.parent / 'skills.js').read_text().split('=', 1)[1].strip().rstrip(';'))
aliases = {alias.lower(): i for i, group in enumerate(terms) for alias in group.split('|')}
pattern = re.compile(r'(?<![\w+#])(?:' + '|'.join(map(re.escape, sorted(aliases, key=len, reverse=True))) + r')(?![\w+#])', re.I)


def closing_date(job, text):
    """Only use explicit closing fields or a labelled date with a year."""
    raw = job.get('applicationDeadline') or job.get('validThrough') or job.get('closesAt')
    if isinstance(raw, str):
        try:
            return datetime.fromisoformat(raw[:10]).date().isoformat()
        except ValueError:
            pass
    match = re.search(r'\b(?:application deadline|applications? (?:close|due)|apply by|deadline to apply)\s*[:\-]?\s*(?:on\s+)?(\d{4}-\d{2}-\d{2}|[A-Za-z]+ \d{1,2},? \d{4})\b', text, re.I)
    if match:
        for fmt in ('%Y-%m-%d', '%B %d %Y', '%b %d %Y'):
            try:
                return datetime.strptime(match[1].replace(',', ''), fmt).date().isoformat()
            except ValueError:
                continue
    return None


def signals(job, title, place, description):
    text = html.unescape(re.sub('<[^>]*>', ' ', html.unescape(description or ''))).strip()
    ids = sorted({aliases[m[0].lower()] for m in pattern.finditer(text)}) if text else None
    raw = job.get('first_published') or job.get('publishedAt')
    try:
        date = datetime.fromisoformat(raw.replace('Z', '+00:00'))
        posted = int(date.timestamp()) if date.tzinfo else None
    except (AttributeError, ValueError, OverflowError):
        posted = None
    workplace = job.get('workplaceType') or ''
    modes = set()
    for source in [workplace, title+' '+(place or '')]:
        for label, regex in [('Hybrid',r'\bhybrid\b'),('Remote',r'\bremote\b'),('On-site',r'\bon[ -]?site\b')]:
            if re.search(regex, source, re.I):
                modes.add(label)
        if modes:
            break
    return [posted, next(iter(modes)) if len(modes)==1 else '', ids, closing_date(job, ' '.join(text.split()))]


def details(title, description, salary):
    text = ' '.join(re.sub(r'<[^>]+>', ' ', html.unescape(description or '')).split())
    years = set()
    for m in re.finditer(r'\b(?:graduat(?:ing|ion|e)|class of)\b[^.!?]{0,55}', text, re.I):
        years.update(re.findall(r'\b20[23]\d\b', m[0]))
    no = re.search(r'\b(?:no|without|not|unable to|cannot)\s+(?:offer |provide |require |eligible for |able to provide )?(?:employment |immigration |work authorization |visa )?sponsorship\b', text, re.I)
    yes = re.search(r'\b(?:we (?:do |can )?(?:offer|provide) (?:visa |immigration )?sponsorship|visa sponsorship is available)\b', text, re.I)
    sponsor = '' if bool(no)==bool(yes) else 'No sponsorship' if no else 'Sponsorship offered'
    if not salary:
        money = re.search(r'[$£€]\s?\d[\d,.]*(?:[kK])?\s*(?:-|–|—|to)\s*[$£€]?\s?\d[\d,.]*[kK]?(?:\s*(?:per |/)(?:year|hour|yr|hr|month))?', text)
        salary = money[0] if money else ''
    return [salary, sponsor, sorted(years)]


def fetch(key):
    source, _, slug = key.rpartition(':')
    url = {
        'ashby': f'https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true',
        'lever': f'https://api.lever.co/v0/postings/{slug}?mode=json',
        '': f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true',
    }[source]
    with urlopen(url, timeout=25) as response:
        data = json.load(response)
    jobs = data if source == 'lever' else data['jobs']
    if not isinstance(jobs, list) or (source == '' and data.get('meta', {}).get('total', len(jobs)) != len(jobs)):
        raise ValueError('Incomplete response')
    rows = []
    for j in jobs:
        if source == 'lever':
            link, title, place = j['hostedUrl'], j['text'], j['categories'].get('location')
            text = (j.get('descriptionPlain') or '')+' '+(j.get('additionalPlain') or '')
            text += ' '+' '.join(x.get('content','') for x in j.get('lists',[]))
            pay = j.get('salaryRange') or {}
            salary = f"{pay.get('currency','')} {pay['min']}–{pay['max']} {pay.get('interval','')}" if pay.get('min') and pay.get('max') else ''
        elif source == 'ashby':
            if not j.get('isListed', True):
                continue
            link, title, place = j['jobUrl'], j['title'], j.get('location')
            text = j.get('descriptionPlain')
            salary = (j.get('compensation') or {}).get('compensationTierSummary') or ''
        else:
            link, title, place = j['absolute_url'], j['title'], (j.get('location') or {}).get('name')
            text, salary = j.get('content'), ''
        if link.startswith('https://') and title:
            rows.append((key, str(j['id']), title, place or '', link, json.dumps(details(title, text, salary) + signals(j, title, place, text))))
    return rows
