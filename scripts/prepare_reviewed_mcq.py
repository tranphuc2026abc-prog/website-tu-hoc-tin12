#!/usr/bin/env python3
"""Validate decision receipts and stage approved MCQs; never publish or mutate source bank."""
import argparse, hashlib, json, re, sys
from pathlib import Path
from datetime import datetime
FIELDS = ('id','lesson','grade','type','version','q','ans','exp','cognitive_level','level_rationale','source_reference','source_section','source_topic','orientation','review_status')
LEVELS = ('NB','TH','VD','VDC')
ROOT=Path(__file__).resolve().parents[1]
def validate(q):
    if not isinstance(q,dict) or not re.fullmatch(r'DRAFT-T12-B(?:0[1-9]|1[0-9]|2[0-8])-MC-[A-Z][0-9]{3}',q.get('id','')):raise ValueError('Invalid draft ID')
    if q.get('lesson')!='ICT12_'+q['id'][10:13] or q.get('grade')!=12 or q.get('type')!='mcq' or q.get('review_status')!='needs-review':raise ValueError('Invalid draft metadata: '+q['id'])
    if type(q.get('version')) is not int or q['version']<1 or q.get('cognitive_level') not in LEVELS:raise ValueError('Invalid level/version: '+q['id'])
    if any(not isinstance(q.get(f),str) or not q[f].strip() for f in FIELDS if f not in ('grade','version')):raise ValueError('Missing text: '+q['id'])
    opts=q.get('opts')
    if not isinstance(opts,list) or len(opts)!=4 or any(not isinstance(o,dict) or o.get('k')!=k or not isinstance(o.get('x'),str) or not o['x'].strip() for k,o in zip('ABCD',opts)):raise ValueError('Invalid options: '+q['id'])
    if len({o['x'].strip().casefold() for o in opts})!=4 or q['ans'] not in 'ABCD' or len(q['ans'])!=1:raise ValueError('Bad answer or duplicate option: '+q['id'])
def digest(q):
    validate(q)
    payload=[q[f] for f in FIELDS]+[[[o['k'],o['x']] for o in q['opts']]]
    return hashlib.sha256(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode('utf-8')).hexdigest()
def load_drafts(paths):
    out={}
    for p in paths:
        d=json.loads(Path(p).read_text(encoding='utf-8'))
        if not isinstance(d.get('questions'),list):raise ValueError('No questions list')
        for q in d['questions']:
            validate(q)
            if q['id'] in out:raise ValueError('Duplicate draft ID: '+q['id'])
            out[q['id']]=q
    if not out or len(out)>2000:raise ValueError('Invalid draft count')
    return out
def stage(drafts,receipt):
    if not isinstance(receipt,dict) or receipt.get('schema')!=1 or not isinstance(receipt.get('decisions'),list): raise ValueError('Invalid receipt schema')
    seen=set();out=[];counts={'approved':0,'revise':0,'reject':0}
    for d in receipt['decisions']:
        if not isinstance(d,dict):raise ValueError('Invalid decision')
        id=d.get('id');q=drafts.get(id)
        if not q or id in seen or digest(q)!=d.get('digest'):raise ValueError('Unknown, duplicate or altered question: '+str(id))
        seen.add(id);decision=d.get('decision');reviewer=d.get('reviewer');note=d.get('note')
        if decision not in counts or not isinstance(reviewer,str) or not reviewer.strip() or len(reviewer)>100 or not isinstance(note,str) or len(note)>2000 or (decision!='approved' and not note.strip()) or d.get('attested') is not (decision=='approved'):raise ValueError('Invalid decision: '+id)
        try:
            date=datetime.fromisoformat(d['reviewed_at'].replace('Z','+00:00'))
            if date.tzinfo is None:raise ValueError('missing timezone')
        except (TypeError,KeyError,AttributeError,ValueError) as exc:raise ValueError('Invalid date: '+id) from exc
        counts[decision]+=1
        if decision=='approved':
            out.append({'draft':q,'decision':d})
    return {'schema':1,'notice':'Staged candidates only. Identity and professional authorization must be verified separately. Not a publish command.',
            'drafts_total':len(drafts),'decisions_count':counts,'not_reviewed':len(drafts)-len(seen),'candidates':out}
def output_safe(path):
    path=path.resolve()
    # Never write into existing authoring or public data trees; only explicit staging outputs.
    if any(path.is_relative_to(ROOT/sub) for sub in ('nguon','data','assets','_site')):raise ValueError('Output must not be inside source or public website data')
    if path.suffix.lower()!='.json':raise ValueError('Output must be JSON')
    if path.exists():raise ValueError('Refuse to overwrite an existing file')
    return path

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--draft',nargs='+',required=True,type=Path);p.add_argument('--receipt',required=True,type=Path);p.add_argument('--out',required=True,type=Path)
    a=p.parse_args()
    try:
        out=output_safe(a.out);r=stage(load_drafts(a.draft),json.loads(a.receipt.read_text(encoding='utf-8')))
        out.parent.mkdir(parents=True,exist_ok=True)
        with out.open('x',encoding='utf-8') as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
        print('Staged candidates, not publication:',r['decisions_count'],'pending:',r['not_reviewed'])
    except (ValueError,OSError,TypeError) as e:sys.exit(str(e))
if __name__=='__main__':main()
