"""G6 coverage, provenance, deterministic integration and transaction checks."""
import copy
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from collections import Counter
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from apply_g6_content import apply, read_js, merge_parts, manifest, STATUS, LEVELS, texts, source_records
DATA=ROOT/'data'; QA=ROOT/'nguon/qa'
SOURCE=Path(os.environ.get('G6_SOURCE_DIR',ROOT/'nguon'))
RUBRICS=merge_parts(QA,'RUBRICS','questions')
LESSONS=merge_parts(QA,'LESSONS','lessons')
MANUAL=manifest(QA/'G6_MANUAL_LEVELS.json','questions')

class G6(unittest.TestCase):
    def test_complete_checklists(self):
        types=Counter()
        all_types=Counter()
        for p in sorted((DATA/'questions').glob('ICT10_B*.js')):
            rows=read_js(p)[1]
            for q in rows:
                if q['type'] not in ('short','essay'):continue
                all_types[q['type']]+=1
                self.assertTrue(q['hint'].strip(),q['id'])
                self.assertTrue(q['pts'] and all(x.strip() for x in q['pts']),q['id'])
                self.assertEqual(len(q['pts']),len(set(q['pts'])),q['id'])
                if q['id'] in RUBRICS.get(p.stem,{}):
                    self.assertEqual(q['g6_status'],STATUS)
                    self.assertEqual({k:q[k] for k in ('q','hint','pts')},RUBRICS[p.stem][q['id']]['after'])
                    if q['type']=='essay':self.assertGreaterEqual(len(q['pts']),2,q['id'])
                    types[q['type']]+=1
        self.assertEqual(sum(all_types.values()),232)
        self.assertEqual(types,{'short':103,'essay':94})
    def test_learning_content(self):
        count=terms=0
        for p in sorted((DATA/'lessons').glob('ICT10_B*.js')):
            d=read_js(p)[1]
            self.assertEqual(set(d['sec']),{'obj','key','terms','ex','steps','err','rem'})
            self.assertTrue(all(d['sec'].values()),p.stem)
            self.assertGreaterEqual(len(d['terms']),4)
            for term in d['terms']:
                self.assertIn(term['t'],d['txt'],p.stem)
                self.assertIn(term['d'],d['txt'],p.stem)
            terms+=len(d['terms'])
            if p.stem in LESSONS:
                self.assertEqual(d['g6_status'],STATUS)
                self.assertEqual(d['terms'],LESSONS[p.stem]['glossary'])
                self.assertLessEqual(len(' '.join(texts(d['sec']['key']))),1000)
                count+=1
        self.assertEqual((count,terms),(28,167))
    def test_levels_and_provenance(self):
        levels=Counter()
        origins=Counter()
        for g,count in ((10,34),(11,31),(12,28)):
            for n in range(1,count+1):
                lid=f'ICT{g}_B{n:02}'
                raw=source_records(SOURCE,g,n) if g<12 else {}
                for q in read_js(DATA/'questions'/f'{lid}.js')[1]:
                    if q['type']!='mcq':continue
                    self.assertIn(q['level'],LEVELS.values(),q['id'])
                    self.assertEqual(q['level_status'],STATUS)
                    self.assertTrue(q['level_rationale'].strip())
                    levels[(g,q['level'])]+=1
                    if q['id'] in MANUAL.get(lid,{}):
                        self.assertEqual(q['level_source'],'editor-proposed-G6')
                        self.assertEqual(q['level'],MANUAL[lid][q['id']]['level'])
                        origins['editor']+=1
                    else:
                        self.assertEqual(q['level'],raw[q['id']]['level'])
                        self.assertTrue(q['level_source'].startswith('nguon/'))
                        origins['source']+=1
        self.assertEqual(origins,{'source':1329,'editor':46})
        self.assertEqual(levels,{(10,'NB'):355,(10,'TH'):253,(10,'VD'):112,(11,'NB'):176,(11,'TH'):199,(11,'VD'):184,(11,'VDC'):61,(12,'NB'):18,(12,'TH'):15,(12,'VD'):2})
    def test_idempotence_and_drift(self):
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)/'data';shutil.copytree(DATA,d)
            def snapshots():
                return {p.relative_to(d):hashlib.sha256(p.read_bytes()).hexdigest() for p in d.rglob('*.js')}
            before=snapshots()
            apply(d,QA,SOURCE)
            from apply_curriculum import apply as curriculum
            curriculum(d)
            self.assertEqual(snapshots(),before)
            p=d/'questions/ICT10_B01.js'
            prefix,qs=read_js(p)
            q=next(q for q in qs if q['type']=='mcq' and q['id'] not in MANUAL.get(p.stem,{}))
            q['q']+=' DRIFT'
            from apply_content_quality import serialize
            p.write_text(serialize(prefix,qs),encoding='utf-8')
            damaged=snapshots()
            with self.assertRaisesRegex(ValueError,'source content drift'):
                apply(d,QA,SOURCE)
            self.assertEqual(snapshots(),damaged)
if __name__=='__main__': unittest.main()
