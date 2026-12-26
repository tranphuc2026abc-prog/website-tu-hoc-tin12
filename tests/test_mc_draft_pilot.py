"""Structural and traceability checks for unapproved grade-12 pilot MCQs.

Does not establish curriculum compliance, answer correctness or psychometrics.
"""
import json
import re
import sys
import unittest
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from question_quality import placeholder_reason

PILOT = ROOT / 'docs/audit/TIN12_MC_DRAFT_PILOT.json'
EXPECTED = {f'ICT12_B{n:02}' for n in (5, 6, 8, 9, 11, 12, 14, 15, 16, 18, 19, 20, 21, 22, 23, 25, 26, 28)}

def parse_js_data(path, kind, lid):
    raw = path.read_text(encoding='utf-8')
    match = re.search(r'\.' + kind + r'\["' + re.escape(lid) + r'"\]=(.*);\s*$', raw, re.S)
    if not match:
        raise AssertionError(f'Invalid JS data wrapper: {path}')
    return json.loads(match.group(1))

def flatten_text(value):
    if isinstance(value, dict):
        return ' '.join(flatten_text(v) for k, v in value.items() if k != 't')
    if isinstance(value, list):
        return ' '.join(flatten_text(v) for v in value)
    return value if isinstance(value, str) else ''

class DraftPilotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bundle = json.loads(PILOT.read_text(encoding='utf-8'))
        cls.questions = cls.bundle['questions']

    def test_exact_coverage_and_review_status(self):
        self.assertIn('NEEDS_HUMAN_REVIEW', self.bundle['notice'])
        self.assertEqual(len(self.questions), 54)
        self.assertEqual(Counter(q['lesson'] for q in self.questions), {lid: 3 for lid in EXPECTED})
        self.assertEqual(len({q['id'] for q in self.questions}), 54)
        self.assertEqual(len({q['q'].casefold().strip() for q in self.questions}), 54)
        levels = defaultdict(set)
        for q in self.questions:
            self.assertTrue(q['id'].startswith('DRAFT-'))
            self.assertEqual(q['type'], 'mcq')
            self.assertEqual(q['grade'], 12)
            self.assertEqual(q['review_status'], 'needs-review')
            self.assertNotIn('st', q)
            self.assertIn('dự kiến', q['orientation'])
            self.assertGreater(len(q['level_rationale']), 15)
            levels[q['lesson']].add(q['cognitive_level'])
        self.assertTrue(all(value == {'NB', 'TH', 'VD'} for value in levels.values()))

    def test_choices_and_explanations_are_non_template(self):
        answers = Counter()
        for q in self.questions:
            with self.subTest(id=q['id']):
                self.assertGreater(len(q['q']), 25)
                self.assertEqual([opt['k'] for opt in q['opts']], list('ABCD'))
                self.assertEqual(len({opt['x'].casefold().strip() for opt in q['opts']}), 4)
                self.assertTrue(all(len(opt['x'].strip()) >= 3 for opt in q['opts']))
                self.assertIn(q['ans'], 'ABCD')
                answers[q['ans']] += 1
                self.assertGreater(len(q['exp']), 35)
                self.assertIsNone(placeholder_reason(q))
                for field in [q['q'], q['exp'], *(opt['x'] for opt in q['opts'])]:
                    self.assertNotRegex(field, r'Phương án [A-D] nhiễu\s+\d+|Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa|Phương án đúng chuẩn kiến thức')
        self.assertTrue(all(12 <= answers[k] <= 15 for k in 'ABCD'))

    def test_traceability_to_lesson_source(self):
        for q in self.questions:
            with self.subTest(id=q['id']):
                lid, section = q['lesson'], q['source_section']
                self.assertIn(section, ('key', 'err', 'steps', 'ex', 'rem', 'terms'))
                self.assertIn(f'data/lessons/{lid}.js · sec.{section}', q['source_reference'])
                lesson = parse_js_data(ROOT / 'data/lessons' / f'{lid}.js', 'L', lid)
                anchor = q['source_topic'].replace('`', '').casefold()
                body = flatten_text(lesson['sec'][section]).replace('`', '').casefold()
                self.assertIn(anchor, body)

    def test_drafts_are_not_in_public_bank(self):
        draft_ids = {q['id'] for q in self.questions}
        for n in range(1, 29):
            lid = f'ICT12_B{n:02}'
            public = parse_js_data(ROOT / 'data/questions' / f'{lid}.js', 'Q', lid)
            self.assertFalse(draft_ids.intersection(q.get('id') for q in public))
            self.assertTrue(all(not str(q.get('id', '')).startswith('DRAFT-') for q in public))

if __name__ == '__main__':
    unittest.main()
