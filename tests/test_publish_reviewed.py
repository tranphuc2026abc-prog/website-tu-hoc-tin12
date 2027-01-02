"""Approved Tin 12 MCQs reach the student bank only through a verified receipt (synthetic receipts only)."""
import copy, json, re, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from prepare_reviewed_mcq import digest, load_drafts  # noqa: E402
from publish_reviewed_mcq import DEFAULT_BANK, publish, public_id  # noqa: E402

DRAFTS = [ROOT / 'docs/audit/TIN12_MC_DRAFT_PILOT.json', *[ROOT / 'docs/audit' / f'TIN12_MC_DRAFT_PART_{x}.json' for x in 'ABC']]


def receipt(drafts, ids, decision='approved', reviewer='TEST-ONLY reviewer'):
    return json.dumps({'schema': 1, 'decisions': [
        {'id': i, 'digest': digest(drafts[i]), 'decision': decision, 'note': '' if decision == 'approved' else 'test only',
         'reviewer': reviewer, 'reviewed_at': '2027-01-02T08:00:00+07:00', 'attested': decision == 'approved'} for i in ids]},
        ensure_ascii=False).encode('utf-8')


class PublishReviewedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.drafts = load_drafts(DRAFTS)
        cls.ids = sorted(i for i in cls.drafts if cls.drafts[i]['lesson'] == 'ICT12_B17')[:3]

    def test_only_approved_published_without_reviewer_identity(self):
        with tempfile.TemporaryDirectory() as d:
            bank_path = Path(d) / 'bank.json'
            bank, counts, decisions = publish(self.drafts, receipt(self.drafts, self.ids), bank_path)
            self.assertEqual(counts, {'added': 3, 'replaced': 0, 'unchanged': 0})
            self.assertEqual(decisions['approved'], 3)
            text = json.dumps(bank, ensure_ascii=False)
            self.assertNotIn('TEST-ONLY', text)
            self.assertNotIn('DRAFT-T12-', text)
            for r in bank['questions']:
                self.assertRegex(r['id'], r'^ICT12_B17-RV-[A-Z]\d{3}$')
                self.assertIn(r['level'], ('NB', 'TH', 'VD', 'VDC'))
                self.assertEqual(len(r['review']['receipt_sha256']), 64)
            src = self.drafts[self.ids[0]]
            first = next(r for r in bank['questions'] if r['id'] == public_id(src['id']))
            self.assertEqual((first['q'], first['ans'], [o['x'] for o in first['opts']]),
                             (src['q'], src['ans'], [o['x'] for o in src['opts']]))
            for state in ('revise', 'reject'):
                bank2, counts2, _ = publish(self.drafts, receipt(self.drafts, self.ids[:1], state), Path(d) / (state + '.json'))
                self.assertEqual(bank2['questions'], [])

    def test_republish_is_idempotent(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'bank.json'
            bank, _, _ = publish(self.drafts, receipt(self.drafts, self.ids), p)
            p.write_text(json.dumps(bank, ensure_ascii=False), encoding='utf-8')
            _, counts, _ = publish(self.drafts, receipt(self.drafts, self.ids), p)
            self.assertEqual(counts, {'added': 0, 'replaced': 0, 'unchanged': 3})

    def test_tampered_draft_or_test_receipt_into_real_bank_refused(self):
        changed = copy.deepcopy(self.drafts)
        changed[self.ids[0]]['ans'] = 'A' if changed[self.ids[0]]['ans'] != 'A' else 'B'
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):
                publish(changed, receipt(self.drafts, self.ids), Path(d) / 'bank.json')
        with self.assertRaises(ValueError):
            publish(self.drafts, receipt(self.drafts, self.ids), DEFAULT_BANK)
        self.assertFalse(DEFAULT_BANK.exists() and 'TEST' in DEFAULT_BANK.read_text(encoding='utf-8'))

    def test_build_adds_approved_questions_to_student_bank(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            shutil.copytree(ROOT / 'scripts', root / 'scripts')
            shutil.copytree(ROOT / 'nguon', root / 'nguon')
            (root / 'data').mkdir()
            for sub in ('questions', 'lessons', 'lesons'):
                if (ROOT / 'data' / sub).exists():
                    shutil.copytree(ROOT / 'data' / sub, root / 'data' / sub)
            for f in (ROOT / 'data').glob('*.js'):
                shutil.copy(f, root / 'data' / f.name)
            shutil.copy(ROOT / 'BAO_CAO_NGHIEM_THU.md', root / 'BAO_CAO_NGHIEM_THU.md')
            bank, _, _ = publish(self.drafts, receipt(self.drafts, self.ids), root / 'bank.json')
            (root / 'nguon/ngan-hang-cau-hoi/TIN12_REVIEWED_MCQ.json').write_text(json.dumps(bank, ensure_ascii=False), encoding='utf-8')
            subprocess.run([sys.executable, str(root / 'scripts/build_data.py'), 'nguon'], cwd=root, check=True,
                           capture_output=True, env={'PYTHONUTF8': '1', 'PATH': '/usr/bin:/bin'})
            text = (root / 'data/questions/ICT12_B17.js').read_text(encoding='utf-8')
            qs = json.loads(re.search(r'=(\[.*\]);\s*$', text, re.S).group(1))
            rv = [q for q in qs if q.get('rv') == 1]
            self.assertEqual(sorted(q['id'] for q in rv), sorted(public_id(i) for i in self.ids))
            self.assertTrue(all(q['st'] == 'ok' and q['level'] in ('NB', 'TH', 'VD', 'VDC') for q in rv))
            self.assertNotIn('DRAFT-T12-', text)
            self.assertNotIn('review', rv[0])


    def test_review_batch_is_verbatim_subset_of_drafts(self):
        for path in sorted((ROOT / 'docs/audit/review-batches').glob('TIN12_*.json')):
            batch = load_drafts([path])
            self.assertTrue(batch, path.name)
            for qid, q in batch.items():
                self.assertEqual(digest(q), digest(self.drafts[qid]), qid)


if __name__ == '__main__':
    unittest.main()
