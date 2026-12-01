import unittest
from rule_contract import matches, row_digest, review_matches, validate_rule, validate_template


class RuleContractTests(unittest.TestCase):
    def test_digest_binding(self):
        row = {'id': 'rule.test', 'weight': 2}
        review = dict(status='approved', sha256=row_digest(row), reviewer='Synthetic', evidence='fixture', source_id='test.source')
        self.assertTrue(review_matches(row, review))
        self.assertFalse(review_matches(dict(row, weight=3), review))
        self.assertFalse(review_matches(row, dict(review, status='draft')))
        self.assertFalse(review_matches(row, dict(review, evidence='')))

    def test_weekday(self):
        self.assertTrue(matches(dict(kind='weekday', value=2), '2000-02-29'))
        self.assertFalse(matches(dict(kind='weekday', value=1), '2000-02-29'))

    def test_digit_sum_and_month(self):
        self.assertTrue(matches(dict(kind='digit_sum', value=1), '1990-03-15'))
        self.assertTrue(matches(dict(kind='month', value=2), '2000-02-29'))

    def test_cyclic_band(self):
        rule = dict(kind='annual_band', start='12-22', end='01-19', omit_boundary_days=1)
        self.assertTrue(matches(rule, '2026-01-05'))
        self.assertFalse(matches(rule, '2026-01-19'))
        self.assertFalse(matches(rule, '2026-07-01'))

    def test_interval(self):
        rule = dict(kind='date_interval', start='2026-02-18', end='2027-02-05')
        self.assertFalse(matches(rule, '2026-02-17'))
        self.assertTrue(matches(rule, '2026-02-18'))
        self.assertFalse(matches(rule, '2027-02-06'))

    def test_invalid_rules(self):
        for rule in [dict(kind='eval', code='anything'), dict(kind='weekday', value=True),
                     dict(kind='month', value=13), dict(kind='date_interval', start='2026-02-30', end='2027-01-01'),
                     dict(kind='date_interval', start='2027-01-01', end='2026-01-01')]:
            with self.subTest(rule=rule), self.assertRaises(ValueError):
                validate_rule(rule)

    def test_template(self):
        t = dict(roles=['observation', 'encouragement'], locale='en', max_chars=100)
        a = dict(id='test.a', role='observation', locale='en', theme='rest', unit='sentence', text='Pauses have value.')
        b = dict(id='test.b', role='encouragement', locale='en', theme='rest', unit='sentence', text='Allow a quiet moment.')
        self.assertTrue(validate_template(t, [a,b]))
        for other in [dict(b,locale='de'), dict(b,theme='hope'), dict(b,id='test.a'), dict(b,text=a['text'])]:
            with self.assertRaises(ValueError): validate_template(t,[a,other])
        with self.assertRaises(ValueError): validate_template(dict(t,max_chars=5),[a,b])
        with self.assertRaises(ValueError): validate_template(dict(t,roles=['observation','observation']),[a,b])


if __name__ == '__main__':
    unittest.main(verbosity=2)
