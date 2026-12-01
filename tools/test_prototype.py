import unittest
from datetime import date, timedelta
from prototype import compile_fixture, digest, message, profile, NEW_YEAR


class PrototypeTests(unittest.TestCase):
    def setUp(self):
        self.db = compile_fixture()

    def tearDown(self):
        self.db.close()

    def test_calendar(self):
        self.assertEqual(len(NEW_YEAR), 56)
        self.assertEqual(profile(date(1990,3,15))['chinese'], 'horse')
        self.assertEqual(profile(date(1990,3,15))['element'], 'metal')
        self.assertEqual(profile(date(2026,2,16))['chinese'], 'snake')
        self.assertIsNone(profile(date(2026,2,17))['chinese'])
        self.assertEqual(profile(date(2026,2,18))['chinese'], 'horse')
        self.assertIsNone(profile(date(1901,1,1))['chinese'])
        self.assertIsNone(profile(date(2000,3,21))['western'])
        self.assertEqual(profile(date(2000,2,29))['weekday'], 2)
        self.assertEqual(profile(date(1990,3,15))['number'], 1)

    def test_determinism(self):
        args = ('1990-03-15','2026-12-01','00'*16)
        self.assertEqual(message(self.db,*args), message(self.db,*args))
        self.assertEqual(digest('2000-02-29','2026-12-01','00'*16).hex(),'6c8b4e7cfe831efec891a447a3d3506f586e0310231dab7e812add87dc88c59c')
        self.assertGreater(len({message(self.db,args[0],args[1],f'{i:032x}')['text'] for i in range(100)}), 10)

    def test_drafts_never_eligible(self):
        self.assertEqual(self.db.execute('SELECT count(*) FROM eligible_text').fetchone()[0],0)
        self.assertEqual(self.db.execute('SELECT count(*) FROM wisdom_entries').fetchone()[0],280)
        self.assertEqual(self.db.execute('SELECT count(*) FROM templates').fetchone()[0],10)
        self.assertEqual(self.db.execute("SELECT count(*) FROM wisdom_entries WHERE kind='original'").fetchone()[0],120)
        self.assertEqual(self.db.execute('SELECT count(*) FROM fragments').fetchone()[0],160)
        self.assertEqual(self.db.execute('SELECT count(*) FROM themes').fetchone()[0],40)
        self.assertEqual(self.db.execute("SELECT text FROM translations WHERE entry_id='draft.courage.messages.0'").fetchone()[0], 'A small brave choice is enough for today.')
        self.assertNotEqual(digest('2000-02-29','2026-12-01','00'*16), digest('2000-02-29','2026-12-01','00'*16,2,2))

    def test_invalid_input(self):
        for birth in ['2027-01-01','1900-02-29','20000229']:
            with self.assertRaises(ValueError):
                digest(birth,'2026-12-01','00'*16)
        with self.assertRaises(ValueError):
            digest('1990-03-15','2026-12-01','ZZ'*16)

    def test_simulation(self):
        texts, themes, templates = set(), set(), set()
        for i in range(10000):
            day = (date(2026,1,1)+timedelta(days=i%365)).isoformat()
            result = message(self.db,'1990-03-15',day,f'{i:032x}')
            self.assertTrue(result['draft'])
            self.assertLessEqual(len(result['text']),300)
            texts.add(result['text'])
            themes.add(result['theme'])
            templates.add(result['template'])
        self.assertEqual(len(themes),40)
        self.assertGreater(len(texts),300)
        self.assertTrue({f'draft.template.{i}' for i in range(10)} <= templates)
        print(f'Simulation: 10000 outputs, {len(texts)} distinct texts, {len(themes)} themes')


if __name__ == '__main__':
    unittest.main(verbosity=2)
