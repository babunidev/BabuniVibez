"""Synthetic M1 contract checks; not app or editorial approval tests."""
import hashlib
import sqlite3
import unittest
from datetime import date
from pathlib import Path


def daily_digest(birth, day, seed_hex, rules, content):
    if len(seed_hex) != 32 or seed_hex != seed_hex.lower() or any(c not in '0123456789abcdef' for c in seed_hex):
        raise ValueError('seed must be 128-bit lowercase hex')
    for value in (rules, content):
        if type(value) is not int or value < 1:
            raise ValueError('positive integer version required')
    b, d = date.fromisoformat(birth), date.fromisoformat(day)
    if b.isoformat() != birth or d.isoformat() != day or not date(1901, 1, 1) <= b <= d <= date(2100, 12, 31):
        raise ValueError('unsupported date')
    payload = f'BV1|{birth}|{day}|{seed_hex}|{rules}|{content}'
    return hashlib.sha256(payload.encode('ascii')).hexdigest()


class ContractTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))
        self.db.execute("INSERT INTO sources VALUES ('test.source',NULL,'Synthetic','fixture','Test','fixture only','fixture only','test evidence','approved')")
        self.db.execute("INSERT INTO wisdom_entries VALUES ('test.entry','test.source','original','approved','test evidence','gentle',1)")
        self.db.execute("INSERT INTO translations VALUES ('test.entry','en','Synthetic test text.','test.source','approved','test evidence')")

    def tearDown(self):
        self.db.close()

    def test_eligibility(self):
        self.assertEqual(self.db.execute('SELECT count(*) FROM eligible_text').fetchone()[0], 1)
        for table in ('translations', 'wisdom_entries', 'sources'):
            with self.subTest(table=table):
                self.db.execute(f"UPDATE {table} SET status='blocked'")
                self.assertEqual(self.db.execute('SELECT count(*) FROM eligible_text').fetchone()[0], 0)
                self.db.execute(f"UPDATE {table} SET status='approved'")
        self.db.execute("UPDATE sources SET rights_basis=''")
        self.assertEqual(self.db.execute('SELECT count(*) FROM eligible_text').fetchone()[0], 0)

    def test_foreign_keys_and_duplicates(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO entry_themes VALUES ('missing','missing')")
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO translations SELECT * FROM translations")
        self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(), [])

    def test_digest(self):
        args = ('2000-02-29','2026-12-01','00'*16,1,1)
        self.assertEqual(daily_digest(*args), '6c8b4e7cfe831efec891a447a3d3506f586e0310231dab7e812add87dc88c59c')
        self.assertNotEqual(daily_digest(*args), daily_digest(args[0],args[1],'01'*16,1,1))
        self.assertNotEqual(daily_digest(*args), daily_digest(args[0],'2026-12-02',args[2],1,1))
        self.assertNotEqual(daily_digest(*args), daily_digest(args[0],args[1],args[2],1,2))

    def test_invalid_inputs(self):
        for birth in ('1900-02-29','1900-12-31','2027-01-01','20000229'):
            with self.subTest(birth=birth), self.assertRaises(ValueError):
                daily_digest(birth,'2026-12-01','00'*16,1,1)
        with self.assertRaises(ValueError):
            daily_digest('2000-02-29','2026-12-01','zz'*16,1,1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
