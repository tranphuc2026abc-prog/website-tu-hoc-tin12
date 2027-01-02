import copy,json,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from prepare_reviewed_mcq import digest,stage,load_drafts,output_safe
class ReceiptTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.drafts=load_drafts([ROOT/'docs/audit/TIN12_MC_DRAFT_PILOT.json'])
        cls.id=next(iter(cls.drafts))
    def receipt(self,decision='approved',note=''):
        return {'schema':1,'decisions':[{'id':self.id,'digest':digest(self.drafts[self.id]),'decision':decision,'note':note,'reviewer':'TEST-ONLY','reviewed_at':'2026-12-26T00:00:00Z','attested':decision=='approved'}]}
    def test_only_approved_staged(self):
        for state,n in [('approved',1),('revise',0),('reject',0)]:
            r=stage(self.drafts,self.receipt(state,'test only' if state!='approved' else ''))
            self.assertEqual(len(r['candidates']),n);self.assertEqual(r['not_reviewed'],53)
            if n:self.assertEqual(r['candidates'][0]['draft']['review_status'],'needs-review')
    def test_tampered_content(self):
        modified=copy.deepcopy(self.drafts);modified[self.id]['q']+=' edited'
        with self.assertRaises(ValueError):stage(modified,self.receipt())
    def test_unknown_duplicate_attestation(self):
        r=self.receipt();r['decisions']*=2
        with self.assertRaises(ValueError):stage(self.drafts,r)
        r=self.receipt();r['decisions'][0]['id']='UNKNOWN'
        with self.assertRaises(ValueError):stage(self.drafts,r)
        r=self.receipt();r['decisions'][0]['attested']=False
        with self.assertRaises(ValueError):stage(self.drafts,r)
    def test_note_and_identity_required(self):
        with self.assertRaises(ValueError):stage(self.drafts,self.receipt('reject'))
        r=self.receipt();r['decisions'][0]['reviewer']=' '
        with self.assertRaises(ValueError):stage(self.drafts,r)
    def test_no_output_to_public_source(self):
        for name in ['data','nguon','_site','assets']:
            with self.assertRaises(ValueError):output_safe(ROOT/name/'x.json')
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'out.json';self.assertEqual(output_safe(p),p)
            p.touch()
            with self.assertRaises(ValueError):output_safe(p)
if __name__=='__main__':unittest.main()
