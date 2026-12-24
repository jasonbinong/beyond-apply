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
    def test_deadline(self):
        self.assertEqual(signals({}, '', '', 'Apply by January 10, 2027')[3], '2027-01-10')
        self.assertIsNone(signals({}, '', '', 'Graduation January 10, 2027')[3])
        self.assertIsNone(signals({}, '', '', 'Apply by February 31, 2027')[3])

    def test_dates_and_location(self):
        self.assertEqual(signals({'updated_at':'2026-05-01'}, 'Designer', 'NY', '')[:2], [None,''])
        self.assertEqual(signals({'first_published':'2026-01-01T00:00:00Z'}, 'Hybrid role', 'NY', '')[:2], [1767225600,'Hybrid'])
        self.assertEqual(signals({'workplaceType':'remote'}, 'Designer', 'NY', '')[1], 'Remote')

    def test_skill_boundaries(self):
        ids = signals({}, '', '', 'SQL, SQL and JavaScript, C++ or C#')[2]
        self.assertEqual({terms[i].split('|')[0] for i in ids}, {'SQL','JavaScript','C++','C#'})
        self.assertEqual(len(ids), 4)

class SnapshotTests(unittest.TestCase):
    def test_volume_guard(self):
        from export_jobs import guard_volume
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'jobs.json'
            previous = {k: {'jobs': [1]*250} for k in 'abcd'}
            path.write_text(json.dumps(previous))
            guard_volume(path, {k: previous[k] for k in 'abc'})
            with self.assertRaises(ValueError):
                guard_volume(path, {'a': {'jobs': [1]*1000}})
            with self.assertRaises(ValueError):
                guard_volume(path, {k: {'jobs': [1]} for k in previous})
            self.assertEqual(json.loads(path.read_text()), previous)

    def test_expired_board_omitted(self):
        from datetime import timedelta
        from catalog import replace
        db = sqlite3.connect(':memory:')
        db.executescript('CREATE TABLE sources(board TEXT PRIMARY KEY,checked); CREATE TABLE postings(board,id,role,location,link,details);')
        now = datetime.now(timezone.utc)
        for key, hours in [('old',25), ('new',1)]:
            replace(db,key,[(key,1,'Developer','NY','https://example.org/'+key,'["","",[]]')],(now-timedelta(hours=hours)).isoformat())
        with tempfile.TemporaryDirectory() as tmp:
            export(db, {'old':'Old','new':'New'}, Path(tmp))
            self.assertEqual(list(json.loads((Path(tmp)/'jobs.json').read_text())), ['new'])
        db.close()
