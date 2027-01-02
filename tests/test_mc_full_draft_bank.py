"""Technical checks only; these are NOT professional approval of 560 MCQs."""
import json,sys,unittest,re,unicodedata
from collections import Counter,defaultdict
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from prepare_reviewed_mcq import load_drafts,digest
from question_quality import placeholder_reason
PATHS=[ROOT/'docs/audit/TIN12_MC_DRAFT_PILOT.json',*[ROOT/'docs/audit'/f'TIN12_MC_DRAFT_PART_{letter}.json' for letter in 'ABC']]
def parse_js(path,kind,lid):
    raw=path.read_text(encoding='utf-8')
    m=re.search(r'\.'+kind+r'\["'+re.escape(lid)+r'"\]=(.*);\s*$',raw,re.S)
    if not m:raise ValueError('Malformed wrapper: '+str(path))
    return json.loads(m.group(1))
def body(value):
    if isinstance(value,str):return value
    if isinstance(value,list):return '\n'.join(body(v) for v in value)
    if isinstance(value,dict):return '\n'.join(body(v) for v in value.values())
    return ''
def norm(s):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',s).strip().casefold())
class FullDraftTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.qs=list(load_drafts(PATHS).values())
    def test_560_and_exact_quota(self):
        self.assertEqual(len(self.qs),560)
        bank=defaultdict(Counter)
        for q in self.qs:bank[q['lesson']][q['cognitive_level']]+=1
        self.assertEqual(set(bank),{f'ICT12_B{i:02}' for i in range(1,29)})
        for lid,count in bank.items():
            self.assertEqual(dict(count),{'NB':8,'TH':6,'VD':4,'VDC':2},lid)
    def test_no_duplicates_or_known_templates(self):
        self.assertEqual(len({norm(q['q']) for q in self.qs}),560)
        self.assertEqual(len({digest(q) for q in self.qs}),560)
        for q in self.qs:
            self.assertIsNone(placeholder_reason(q),q['id'])
            self.assertGreaterEqual(len(q['q']),20,q['id']);self.assertGreaterEqual(len(q['exp']),24,q['id'])
            self.assertGreaterEqual(len(q['level_rationale']),12,q['id'])
            self.assertNotIn('st',q)
    def test_existing_content_trace(self):
        lessons={l:parse_js(ROOT/'data/lessons'/f'{l}.js','L',l) for l in {q['lesson'] for q in self.qs}}
        for q in self.qs:
            section=q['source_section'];lid=q['lesson']
            self.assertIn(section,lessons[lid]['sec'],q['id'])
            self.assertIn(norm(q['source_topic'].replace('`','')),norm(body(lessons[lid]['sec'][section]).replace('`','')),q['id'])
            self.assertIn(f'data/lessons/{lid}.js',q['source_reference'],q['id'])
    def test_excluded_from_public_bank(self):
        ids={q['id'] for q in self.qs}
        for i in range(1,29):
            l=f'ICT12_B{i:02}';public=parse_js(ROOT/'data/questions'/f'{l}.js','Q',l)
            self.assertFalse(ids.intersection(q.get('id') for q in public))
            self.assertTrue(all(not str(q.get('id','')).startswith('DRAFT-') for q in public))
if __name__=='__main__':unittest.main()
