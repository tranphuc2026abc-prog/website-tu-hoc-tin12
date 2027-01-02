"""Regression gates for the G5 correction overlay; no claim of teacher approval."""
import copy
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from apply_content_quality import apply, manifest, patch_record, read_js, STATUS, REVISION
from apply_curriculum import apply as curriculum
from question_quality import validate_question_bank

DATA = ROOT / 'data'
QA = ROOT / 'nguon/qa'
CHANGES = manifest(QA / 'G5_QUESTIONS.json', 'questions')
LESSONS = manifest(QA / 'G5_LESSONS.json', 'lessons')


class ContentQualityG5(unittest.TestCase):
    def test_all_expected_records_applied_and_teacher_pending(self):
        n = rubrics = 0
        for lid, entries in CHANGES.items():
            rows = read_js(DATA / 'questions' / f'{lid}.js')[1]
            records = {r['id']: r for r in rows}
            self.assertEqual(len(records), len(rows))
            for qid, change in entries.items():
                q = records[qid]
                self.assertEqual(q['qa_status'], STATUS)
                self.assertEqual(q['qa_revision'], REVISION)
                self.assertEqual(q['st'], 'ok')  # technical candidate, not approval
                for k, v in change['set'].items():
                    self.assertEqual(q[k], v, (qid, k))
                if 'pts' in change['set']:
                    rubrics += 1
                    self.assertTrue(q['hint'].strip(), qid)
                    self.assertTrue(all(p.strip() for p in q['pts']), qid)
                    self.assertEqual(len(set(q['pts'])), len(q['pts']), qid)
                    if q['type'] == 'essay':
                        self.assertGreaterEqual(len(q['pts']), 2, qid)
                if q['type'] == 'mcq':
                    self.assertEqual({o['k'] for o in q['opts']}, set('ABCD'))
                    self.assertIn(q['ans'], set('ABCD'))
                    self.assertTrue(q['exp'].strip())
                    self.assertEqual(len(set(o['x'] for o in q['opts'])), 4, qid)
                n += 1
        self.assertEqual((n, rubrics), (59, 38))
        self.assertEqual(validate_question_bank(DATA), {'files': 93, 'questions': 2186})

    def test_complete_g12_tf_explanations(self):
        statements = []
        for n in range(1, 29):
            questions = read_js(DATA / 'questions' / f'ICT12_B{n:02}.js')[1]
            for q in questions:
                if q['type'] == 'tf':
                    self.assertEqual([s['k'] for s in q['sts']], list('abcd'))
                    statements.extend(q['sts'])
        self.assertEqual(len(statements), 20)
        self.assertTrue(all(s['e'].strip() and type(s['a']) is bool for s in statements))
        self.assertNotIn('Wi-Fi là chữ viết tắt của Wireless Fidelity.', [s['x'] for s in statements])

    def test_lesson_flashcards_search_and_sections(self):
        count = 0
        for lid in LESSONS:
            data = read_js(DATA / 'lessons' / f'{lid}.js')[1]
            self.assertEqual(data['qa_status'], STATUS)
            self.assertEqual(data['qa_revision'], REVISION)
            self.assertEqual(set(data['sec']), set(('obj', 'key', 'terms', 'ex', 'steps', 'err', 'rem')))
            self.assertTrue(all(data['sec'].values()))
            self.assertGreaterEqual(len(data['terms']), 5)
            for term in data['terms']:
                self.assertIn(term['t'], data['txt'])
                self.assertIn(term['d'], data['txt'])
            count += len(data['terms'])
        self.assertEqual(count, 38)

    def test_grade12_question_lesson_concepts_agree(self):
        expected = {
            1: ('mục tiêu nghiên cứu dài hạn', 'Cortana trên Windows'),
            2: ('không tự thay thế quyết định', 'AI chẩn đoán và điều trị ung thư.'),
            3: ('Wi-Fi (IEEE 802.11)', 'Wi-Fi (Wireless Fidelity)'),
            4: ('tên miền quốc gia .vn', 'VNNIC (Trung tâm Internet Việt Nam thuộc Bộ TT&TT)'),
            7: ('Sáu cấp tiêu đề ngữ nghĩa', 'h1>` là cấp lớn nhất')
        }
        for n, (good, bad) in expected.items():
            lesson = read_js(DATA / 'lessons' / f'ICT12_B{n:02}.js')[1]
            self.assertEqual(lesson['qa_status'], STATUS)
            raw = json.dumps(lesson, ensure_ascii=False)
            self.assertIn(good, raw)
            self.assertNotIn(bad, raw)

    def test_no_conflicting_iaas_and_legal_memorization(self):
        rows = read_js(DATA/'questions/ICT10_B08.js')[1]
        drive = next(q for q in rows if q['id'] == 'BAI_08_GOC_TN_31')
        self.assertEqual(drive['ans'], 'A')
        self.assertIn('SaaS', drive['opts'][0]['x'])
        legal = read_js(DATA/'questions/ICT10_B11.js')[1]
        for q in legal:
            if q.get('qa_revision') == REVISION:
                self.assertNotIn('5.000.000 đồng', json.dumps(q, ensure_ascii=False))
                self.assertNotIn('Điều 101 Nghị định 15/2020', q.get('hint', ''))

    def test_patch_rejects_source_drift_and_is_idempotent(self):
        lid = 'ICT12_B01'
        change = CHANGES[lid][lid+'-B01']
        record = copy.deepcopy(read_js(DATA / 'questions' / f'{lid}.js')[1])
        q = next(r for r in record if r['id'] == lid+'-B01')
        corrected = copy.deepcopy(q)
        self.assertEqual(patch_record(q, change, lid), corrected)
        q['q'] += ' Biên tập mới.'
        old = copy.deepcopy(q)
        with self.assertRaisesRegex(ValueError, 'source drift'):
            patch_record(q, change, lid)
        self.assertEqual(q, old)

    def test_apply_and_curriculum_repeat_are_byte_identical(self):
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp) / 'data'
            shutil.copytree(DATA, data)
            apply(data, QA)
            curriculum(data)
            before = {p.relative_to(data): p.read_bytes() for p in data.rglob('*.js')}
            apply(data, QA)
            curriculum(data)
            after = {p.relative_to(data): p.read_bytes() for p in data.rglob('*.js')}
            self.assertEqual(before, after)
            # A later edited lesson must fail without modifying any other output.
            path = data / 'lessons/ICT10_B07.js'
            prefix, lesson = read_js(path)
            lesson['sec']['key'][0]['i'][0]['x'] += ' Nguồn mới.'
            path.write_text(prefix + json.dumps(lesson, ensure_ascii=False)+';\n')
            snapshot = {p.relative_to(data): p.read_bytes() for p in data.rglob('*.js')}
            with self.assertRaisesRegex(ValueError, 'source drift'):
                apply(data, QA)
            self.assertEqual(snapshot, {p.relative_to(data): p.read_bytes() for p in data.rglob('*.js')})


if __name__ == '__main__':
    unittest.main()
