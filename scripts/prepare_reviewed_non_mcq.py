#!/usr/bin/env python3
"""Stage reviewed T/F and essay candidates with explicit mapping; never publish."""
import argparse,hashlib,json,re,sys
from collections import Counter
from datetime import datetime
from pathlib import Path
from prepare_reviewed_mcq import output_safe
FIELDS=('id','lesson','grade','type','version','q','topic_title','source_reference','curriculum_mapping','orientation','cognitive_level','suggested_cognitive_level','replaces','review_status','updated')
LEVELS=('NB','TH','VD','VDC')
def nonempty(v,n=4000):return isinstance(v,str) and 0<len(v.strip())<=n and len(v)<=n
def validate(q):
    if not isinstance(q,dict) or not re.fullmatch(r'DRAFT-T12-B(?:0[1-9]|1[0-9]|2[0-8])-(?:TF-001|SA-00[12])',q.get('id','')):raise ValueError('Invalid draft ID')
    if q.get('lesson')!='ICT12_'+q['id'][10:13] or q.get('grade')!=12 or q.get('review_status')!='needs-review' or type(q.get('version')) is not int or q['version']<1:raise ValueError('Invalid metadata '+q['id'])
    if any(not nonempty(q.get(f),8000) for f in FIELDS if f not in ('grade','version')):raise ValueError('Missing text '+q['id'])
    if q['type']=='tf' and '-TF-' in q['id']:
        v=q.get('sts');
        if not isinstance(v,list) or len(v)!=4 or any(not isinstance(s,dict) or s.get('k')!=k or not nonempty(s.get('x')) or type(s.get('a')) is not bool or not nonempty(s.get('e')) for k,s in zip('abcd',v)):raise ValueError('Invalid T/F statements '+q['id'])
        if len({s['x'].strip().casefold() for s in v})!=4:raise ValueError('Duplicate statements '+q['id'])
    elif q['type']=='essay' and '-SA-' in q['id']:
        if not nonempty(q.get('answer_hint'),8000):raise ValueError('Missing answer hint '+q['id'])
    else:raise ValueError('Invalid type '+q['id'])
def digest(q):
    validate(q);payload=[q[f] for f in FIELDS]+([[ [s['k'],s['x'],s['a'],s['e']] for s in q['sts'] ]] if q['type']=='tf' else [q['answer_hint']]);return hashlib.sha256(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def load_drafts(path):
    d=json.loads(Path(path).read_text(encoding='utf-8'));result={}
    if not isinstance(d.get('questions'),list):raise ValueError('Missing questions')
    for q in d['questions']:
        validate(q)
        if q['id'] in result:raise ValueError('Duplicate ID')
        result[q['id']]=q
    if not result or len(result)>2000:raise ValueError('Invalid count')
    return result
def valid_metadata(q,m):
    if not isinstance(m,dict) or not nonempty(m.get('mapping'),1000) or m.get('orientation')!='ICT':return False
    levels=m.get('levels');expected=4 if q['type']=='tf' else 1
    if not isinstance(levels,list) or len(levels)!=expected or any(l not in LEVELS for l in levels):return False
    rubric=m.get('rubric')
    if q['type']=='tf':return rubric==[]
    if not isinstance(rubric,list) or not 2<=len(rubric)<=8:return False
    if any(not isinstance(r,dict) or not nonempty(r.get('criterion'),500) or type(r.get('quarter_points')) is not int or not 1<=r['quarter_points']<=40 for r in rubric):return False
    return len({r['criterion'].strip().casefold() for r in rubric})==len(rubric) and sum(r['quarter_points'] for r in rubric)<=40

def stage(drafts,receipt):
    if not isinstance(receipt,dict) or receipt.get('schema')!=2 or receipt.get('kind')!='non-mcq' or not isinstance(receipt.get('decisions'),list):raise ValueError('Invalid receipt')
    seen=set();out=[];counts=Counter(approved=0,revise=0,reject=0)
    for d in receipt['decisions']:
        if not isinstance(d,dict):raise ValueError('Invalid decision')
        id=d.get('id');q=drafts.get(id)
        if not q or id in seen or d.get('digest')!=digest(q):raise ValueError('Unknown, duplicate or altered draft '+str(id))
        state=d.get('decision');note=d.get('note')
        if state not in counts or not nonempty(d.get('reviewer'),100) or not isinstance(note,str) or len(note)>2000 or d.get('attested') is not (state=='approved'):raise ValueError('Invalid decision '+id)
        if state=='approved' and not valid_metadata(q,d.get('metadata')):raise ValueError('Missing mapping, levels or marking rubric '+id)
        if state!='approved' and (not note.strip() or d.get('metadata') is not None):raise ValueError('Revision requires note and no approval metadata')
        try:
            when=datetime.fromisoformat(d['reviewed_at'].replace('Z','+00:00'))
            if when.tzinfo is None:raise ValueError('timezone')
        except (ValueError,TypeError,AttributeError,KeyError) as e:raise ValueError('Invalid timestamp') from e
        seen.add(id);counts[state]+=1
        if state=='approved':out.append({'draft':q,'decision':d})
    return {'schema':2,'notice':'Staged only; verify reviewer authority and subject accuracy. Not publication.','drafts_total':len(drafts),'decisions_count':dict(counts),'not_reviewed':len(drafts)-len(seen),'candidates':out}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--draft',required=True,type=Path);p.add_argument('--receipt',required=True,type=Path);p.add_argument('--out',required=True,type=Path);a=p.parse_args()
    try:
        out=output_safe(a.out);r=stage(load_drafts(a.draft),json.loads(a.receipt.read_text(encoding='utf-8')));out.parent.mkdir(parents=True,exist_ok=True)
        with out.open('x',encoding='utf-8') as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
        print('Staged only:',r['decisions_count'],'pending:',r['not_reviewed'])
    except (ValueError,OSError,TypeError) as e:sys.exit(str(e))
if __name__=='__main__':main()
