import copy,sys,unittest
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from prepare_reviewed_non_mcq import load_drafts,digest,stage
class TestNonMCQ(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bank=load_drafts(ROOT/'docs/audit/TIN12_DRAFT_REPLACEMENTS.json');cls.tf=next(q for q in cls.bank.values() if q['type']=='tf');cls.essay=next(q for q in cls.bank.values() if q['type']=='essay')
    def receipt(self,q):
        return {'schema':2,'kind':'non-mcq','decisions':[{'id':q['id'],'digest':digest(q),'decision':'approved','attested':True,'note':'','reviewer':'TEST ONLY','reviewed_at':'2026-12-27T00:00:00Z','metadata':{'mapping':'TEST-ONLY','orientation':'ICT','levels':['NB','TH','VD','VDC'] if q['type']=='tf' else ['VD'],'rubric':[] if q['type']=='tf' else [{'quarter_points':2,'criterion':'TEST criteria 1'},{'quarter_points':2,'criterion':'TEST criteria 2'}]}}]}
    def test_bank_counts_and_unique_digests(self):
        self.assertEqual(Counter(q['type'] for q in self.bank.values()),{'tf':28,'essay':56});self.assertEqual(len({digest(q) for q in self.bank.values()}),84)
        for lesson in {q['lesson'] for q in self.bank.values()}:self.assertEqual(Counter(q['type'] for q in self.bank.values() if q['lesson']==lesson),{'tf':1,'essay':2})
    def test_approved_requires_mapping_levels_and_rubric(self):
        for q in (self.tf,self.essay):
            r=self.receipt(q);self.assertEqual(stage(self.bank,r)['not_reviewed'],83);self.assertEqual(stage(self.bank,r)['candidates'][0]['draft']['review_status'],'needs-review')
            for field,value in [('mapping',' '),('levels',['NB','?']),('orientation','CS'),('rubric',[{'quarter_points':99,'criterion':'invalid'}])]:
                bad=copy.deepcopy(r);bad['decisions'][0]['metadata'][field]=value
                with self.assertRaises(ValueError):stage(self.bank,bad)
    def test_rubric_unique_criteria_and_total(self):
        for rub in [[{'quarter_points':21,'criterion':'a'},{'quarter_points':20,'criterion':'b'}],[{'quarter_points':1,'criterion':'a'},{'quarter_points':1,'criterion':'A'}],[{'quarter_points':1.5,'criterion':'a'},{'quarter_points':2,'criterion':'b'}]]:
            r=self.receipt(self.essay);r['decisions'][0]['metadata']['rubric']=rub
            with self.assertRaises(ValueError):stage(self.bank,r)
    def test_tampering_answer_statement_or_source_rejected(self):
        for q,mut in [(self.tf,lambda q:q['sts'][0].update(a=not q['sts'][0]['a'])),(self.essay,lambda q:q.update(answer_hint='changed')),(self.essay,lambda q:q.update(source_reference='changed'))]:
            bank=copy.deepcopy(self.bank);mut(bank[q['id']]);
            with self.assertRaises(ValueError):stage(bank,self.receipt(q))
    def test_revision_requires_reason_and_no_approval_metadata(self):
        r=self.receipt(self.tf);d=r['decisions'][0];d.update(decision='revise',attested=False)
        with self.assertRaises(ValueError):stage(self.bank,r)
        d.update(note='TEST only',metadata=None);o=stage(self.bank,r);self.assertEqual(o['candidates'],[]);self.assertEqual(o['decisions_count']['revise'],1)
if __name__=='__main__':unittest.main()
