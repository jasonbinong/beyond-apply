import unittest
import tempfile
import sqlite3
from pathlib import Path
from datetime import datetime, timezone
import json
from feeds import details, signals, terms
from export_jobs import identity, export


class CatalogTests(unittest.TestCase):
    def test_terms(self):
        self.assertEqual(details('Intern', 'Summer 2027', ''), ['', '', []])
        self.assertEqual(details('Intern', 'Graduating in 2027. We offer visa sponsorship. $20-$25 per hour', ''),
                         ['$20-$25 per hour', 'Sponsorship offered', ['2027']])
        self.assertEqual(details('', 'We cannot provide visa sponsorship.', '')[1], 'No sponsorship')

    def test_links(self):
        self.assertEqual(identity('https://jobs.example.org/1?utm_source=a'), identity('https://jobs.example.org/1/'))
        self.assertNotEqual(identity('https://jobs.example.org/?id=1'), identity('https://jobs.example.org/?id=2'))

    def test_cross_source(self):
        db = sqlite3.connect(':memory:')
        db.executescript('CREATE TABLE sources(board,checked); CREATE TABLE postings(board,id,role,location,link,details);')
        now = datetime.now(timezone.utc).isoformat()
        for i, key in enumerate(['sample', 'lever:sample']):
            db.execute('INSERT INTO sources VALUES (?,?)', (key, now))
            db.execute('INSERT INTO postings VALUES (?,?,?,?,?,?)',
                       (key, i, 'Developer', 'NY', f'https://example.org/{i}', '["","",[]]'))
        with tempfile.TemporaryDirectory() as tmp:
            export(db, {'sample':'Example', 'lever:sample':'Example'}, Path(tmp))
            self.assertEqual(len(json.loads((Path(tmp)/'jobs.json').read_text())), 1)
        db.close()


class SignalsTests(unittest.TestCase):
    def test_dates_and_location(self):
        self.assertEqual(signals({'updated_at':'2026-05-01'}, 'Designer', 'NY', '')[:2], [None,''])
        self.assertEqual(signals({'first_published':'2026-01-01T00:00:00Z'}, 'Hybrid role', 'NY', '')[:2], [1767225600,'Hybrid'])
        self.assertEqual(signals({'workplaceType':'remote'}, 'Designer', 'NY', '')[1], 'Remote')

    def test_skill_boundaries(self):
        ids = signals({}, '', '', 'SQL, SQL and JavaScript, C++ or C#')[2]
        self.assertEqual({terms[i].split('|')[0] for i in ids}, {'SQL','JavaScript','C++','C#'})
        self.assertEqual(len(ids), 4)
