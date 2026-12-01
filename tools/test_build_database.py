"""Synthetic compiler tests; fixture approval is not editorial approval."""
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from build_database import compile_database


class CompilerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.source = self.root / 'source'
        self.source.mkdir()
        self.out = self.root / 'out.sqlite'
        self.rows = {
            'sources': [dict(id='test.source', tradition_id=None, title='Synthetic only', edition='1', attribution='Test', citation='fixture', rights_basis='test only', review_evidence='test only', status='approved'),
                        dict(id='test.blocked', tradition_id=None, title='Blocked test', edition='1', attribution='Test', citation='fixture', rights_basis='', review_evidence='', status='blocked')],
            'themes': [dict(id='theme.test', definition='Synthetic theme')],
            'wisdom_entries': [dict(id='test.'+n, source_id=s, kind='original', status=st, review_evidence='test only' if st=='approved' else '', tone='gentle', version=1) for n,s,st in [('good','test.source','approved'),('draft','test.source','draft'),('bad','test.blocked','approved')]],
            'translations': [dict(entry_id='test.'+n, locale='en', text=n+' test text.', source_id='test.source', status='approved', review_evidence='test only') for n in ('good','draft','bad')]+[dict(entry_id='test.good',locale='de',text='Blocked translation.',source_id='test.blocked',status='approved',review_evidence='test only')],
            'entry_themes': [dict(entry_id='test.'+n,theme_id='theme.test') for n in ('good','draft','bad')],
        }

    def tearDown(self):
        self.temp.cleanup()

    def write(self):
        for table, rows in self.rows.items():
            (self.source/(table+'.jsonl')).write_text(''.join(json.dumps(r)+'\n' for r in rows),encoding='utf-8')

    def build(self, output=None):
        self.write()
        return compile_database(self.source,output or self.out,1,1)

    def test_exclusion(self):
        report=self.build()
        self.assertEqual(report['entries'],1)
        with closing(sqlite3.connect(self.out)) as db:
            self.assertEqual(db.execute('SELECT id FROM wisdom_entries').fetchall(), [('test.good',)])
            self.assertEqual(db.execute('SELECT locale FROM translations').fetchall(), [('en',)])
            self.assertEqual(db.execute('SELECT id FROM sources').fetchall(), [('test.source',)])
            self.assertEqual(db.execute('SELECT count(*) FROM eligible_text').fetchone()[0],1)

    def test_reproducibility(self):
        a=self.build()
        for rows in self.rows.values(): rows.reverse()
        second=self.root/'second.sqlite'
        self.assertEqual(a,self.build(second))
        self.assertEqual(self.out.read_bytes(),second.read_bytes())

    def test_no_fallback(self):
        self.rows['wisdom_entries'][0]['status']='draft'
        with self.assertRaisesRegex(ValueError,'fallback'): self.build()
        self.assertFalse(self.out.exists())

    def test_missing_rights(self):
        self.rows['sources'][0]['rights_basis']=''
        with self.assertRaisesRegex(ValueError,'rights'): self.build()
        self.assertFalse(self.out.exists())

    def test_orphan(self):
        self.rows['entry_themes'][0]['theme_id']='theme.missing'
        with self.assertRaises(sqlite3.IntegrityError): self.build()
        self.assertFalse(self.out.exists())

    def test_unreviewable_rule(self):
        self.rows['compatibility_rules']=[dict(id='test.rule',locale='en',rule_json='{}')]
        with self.assertRaisesRegex(ValueError,'disabled'): self.build()
        self.assertFalse(self.out.exists())

    def test_no_overwrite(self):
        self.out.write_bytes(b'keep')
        with self.assertRaisesRegex(ValueError,'overwrite'): self.build()
        self.assertEqual(self.out.read_bytes(),b'keep')

    def test_duplicate_text(self):
        self.rows['wisdom_entries'][1].update(status='approved',review_evidence='test only')
        self.rows['translations'][1]['text']=' GOOD   TEST TEXT. '
        with self.assertRaisesRegex(ValueError,'duplicate'): self.build()
        self.assertFalse(self.out.exists())

    def test_duplicate_json_key(self):
        self.write()
        (self.source/'themes.jsonl').write_text('{"id":"theme.test","id":"theme.other","definition":"test"}\n')
        with self.assertRaisesRegex(ValueError,'duplicate JSON key'):
            compile_database(self.source,self.out,1,1)
        self.assertFalse(self.out.exists())


if __name__=='__main__': unittest.main(verbosity=2)
