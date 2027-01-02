import sys, unittest, shutil, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from apply_curriculum import apply,read,EXPECTED,ASSESSMENT
class CurriculumTest(unittest.TestCase):
    def test_exact_coverage(self):
        for grade, tracks in EXPECTED.items():
            c=read(ROOT/'data'/('catalog.js' if grade==12 else f'catalog-{grade}.js'))
            self.assertEqual(c['curriculum']['year'],'2026-2027')
            self.assertEqual(set(c['curriculum']['tracks']),set(tracks))
            for t,n in tracks.items():
                m=c['curriculum']['tracks'][t]
                self.assertEqual(len(m['lessons']),n)
                self.assertEqual(set(m['lessons']),set(m['periods']))
                self.assertEqual(sorted([p for ps in m['periods'].values() for p in ps]+m['assessmentPeriods']),list(range(1,71)))
            for l in c['lessons']:
                self.assertEqual(set(l['tracks']),set(l['periodsByTrack']))
                self.assertTrue(l['semesters'])
                self.assertTrue(0<=l['topic']<len(c['topics']))
            if grade==10:
                for i in range(3,7): self.assertEqual(c['lessons'][i-1]['tracks'],['CS'])
                for i in range(12,16): self.assertEqual(c['lessons'][i-1]['tracks'],['ICT'])
            if grade==12:self.assertEqual(c['lessons'][15]['semesters'],['HK1','HK2'])
    def test_idempotent(self):
        with tempfile.TemporaryDirectory() as d:
            temp=Path(d)
            for p in (ROOT/'data').glob('catalog*.js'):shutil.copy2(p,temp/p.name)
            before={p.name:p.read_bytes() for p in temp.glob('*.js')}
            apply(temp)
            self.assertEqual(before,{p.name:p.read_bytes() for p in temp.glob('*.js')})
if __name__=='__main__':unittest.main()
