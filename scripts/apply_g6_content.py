#!/usr/bin/env python3
"""G6: explicit source-level restoration and guarded teacher-pending content edits."""
import hashlib
import json
from collections import Counter
from pathlib import Path
from apply_content_quality import read_js, serialize, digest, manifest, STATUS

ROOT = Path(__file__).resolve().parents[1]
QA = ROOT/'nguon/qa'
DATA = ROOT/'data'
REVISION = 'G6-20261227'
LEVELS = {'Nhận biết':'NB','Thông hiểu':'TH','Vận dụng':'VD','Vận dụng cao':'VDC'}
GLOSSARY_FIELDS = ('key','terms','ex','steps','err','rem')

def merge_parts(qa, stem, key):
    result={}
    for part in 'ABC':
        sub=manifest(qa/f'G6_{stem}_{part}.json',key)
        if set(result)&set(sub):raise ValueError('Duplicate lesson across manifest parts')
        result.update(sub)
    return result

def patch_subset(q, item, fields):
    current={k:q.get(k) for k in fields}
    if digest(current)!=item['before'] and current!=item['after']:
        raise ValueError(f"{q['id']}: source drift; re-review G6")
    if set(item['after'])!=set(fields):
        raise ValueError(f"{q['id']}: invalid field set")
    q.update(item['after'])

def texts(node):
    if isinstance(node,list):
        for v in node:yield from texts(v)
    elif isinstance(node,dict):
        # Do not search structural type/language metadata.
        for k,v in node.items():
            if k not in ('t','l'):yield from texts(v)
    elif isinstance(node,str):yield node

def enrich_lesson(d,item,lid):
    key=item['add']['key'];g=item['glossary']
    if digest(d['sec']['key'])!=item['key_before'] and d['sec']['key']!=key:
        raise ValueError(f'{lid}: key drift')
    if digest(d['terms'])!=item['terms_before'] and d['terms']!=g:
        raise ValueError(f'{lid}: glossary drift')
    if len(g)<4 or any(not x['t'].strip() or not x['d'].strip() for x in g):
        raise ValueError(f'{lid}: incomplete glossary')
    d['sec']['key']=key
    d['terms']=g
    for k in GLOSSARY_FIELDS[1:]:
        add=item['add'][k]
        if d['sec'][k][:len(add)]!=add:
            d['sec'][k]=add+d['sec'][k]
    d['txt']='\n'.join(texts(d['sec']))
    d['g6_status']=STATUS
    d['g6_revision']=REVISION
    return d

def source_records(source,grade,n):
    path=source/f'khoi-{grade}'/'ngan-hang-cau-hoi'/f'BAI_{n:02}_QUESTIONS.json'
    d=json.loads(path.read_text(encoding='utf-8'))
    if grade==10:
        rows=d['cau_hoi_goc']['trac_nghiem']+d['cau_hoi_bo_sung']['trac_nghiem']
    else:rows=d['trac_nghiem_nhieu_lua_chon']
    out={}
    for q in rows:
        ident=q['id'] if grade==10 else 'T11-'+q['id']
        if ident in out or q['muc_do'] not in LEVELS:raise ValueError(f'{path}/{ident}: invalid level')
        out[ident]={'level':LEVELS[q['muc_do']], 'raw_level':q['muc_do'],
                    'q':q['noi_dung'] if grade==10 else q['cau_hoi'],
                    'ans':q['dap_an'] if grade==10 else q['dap_an_dung'],
                    'opts':q['phuong_an'] if grade==10 else q['lua_chon'],'source':path.relative_to(source).as_posix()}
    return out

def apply(data=DATA,qa=QA,source=ROOT/'nguon'):
    rubrics=merge_parts(qa,'RUBRICS','questions')
    lessons=merge_parts(qa,'LESSONS','lessons')
    manual=manifest(qa/'G6_MANUAL_LEVELS.json','questions')
    pending={};total=Counter();distribution=Counter()
    for grade,count in ((10,34),(11,31),(12,28)):
        for n in range(1,count+1):
            lid=f'ICT{grade}_B{n:02}'
            path=data/'questions'/f'{lid}.js'
            prefix,qs=read_js(path)
            by={q['id']:q for q in qs}
            if len(by)!=len(qs):raise ValueError(f'{lid}: duplicate IDs')
            edits=rubrics.get(lid,{})
            if not set(edits)<=set(by):raise ValueError(f'{lid}: missing rubric ID')
            for ident,r in edits.items():
                q=by[ident]
                if q['type']!=r['type'] or q['type'] not in ('short','essay'):raise ValueError(f'{ident}: wrong type')
                patch_subset(q,r,('q','hint','pts'))
                if not q['hint'].strip() or not q['pts'] or any(not x.strip() for x in q['pts']):raise ValueError(f'{ident}: empty checklist')
                q.update(g6_status=STATUS,g6_revision=REVISION)
                total[q['type']]+=1
            raw=source_records(source,grade,n) if grade<12 else {}
            mc=[q for q in qs if q['type']=='mcq']
            overrides=manual.get(lid,{})
            ids={q['id'] for q in mc}
            if (grade<12 and ids!=set(raw)) or not set(overrides)<=ids or (grade==12 and ids!=set(overrides)):
                raise ValueError(f'{lid}: MCQ source IDs/overrides do not match')
            for q in mc:
                ident=q['id']
                if ident in overrides:
                    item=overrides[ident];patch_subset(q,item,('q','opts','ans','exp'))
                    level=item['level'];rationale=item['rationale']
                    provenance='editor-proposed-G6'
                    total['editor_levels']+=1
                else:
                    item=raw[ident]
                    if q['q']!=item['q'] or q['ans']!=item['ans'] or {o['k']:o['x'] for o in q['opts']}!=item['opts']:
                        raise ValueError(f'{lid}/{ident}: source content drift; manual review required')
                    level=item['level'];rationale='Nhãn mức độ ghi trong nguồn: '+item['raw_level']
                    provenance='nguon/'+item['source']+'#'+ident.removeprefix('T11-') if grade==11 else 'nguon/'+item['source']+'#'+ident
                    total['source_levels']+=1
                if level not in LEVELS.values():raise ValueError(f'{ident}: invalid level')
                q.update(level=level,level_status=STATUS,level_source=provenance,level_rationale=rationale)
                distribution[f'{grade}:{level}']+=1
            pending[path]=serialize(prefix,qs)
            if lid in lessons:
                lp=data/'lessons'/f'{lid}.js';pre,d=read_js(lp)
                pending[lp]=serialize(pre,enrich_lesson(d,lessons[lid],lid))
                total['lessons']+=1;total['terms']+=len(lessons[lid]['glossary'])
    expected={'short':103,'essay':94,'editor_levels':46,'source_levels':1329,'lessons':28,'terms':129}
    if dict(total)!=expected:raise ValueError(f'G6 coverage changed: {total}')
    # Identical hashing convention to G5; all three catalogs version actual served content.
    for grade in (10,11,12):
        h=hashlib.sha256()
        for kind in ('lessons','questions'):
            for p in sorted((data/kind).glob(f'ICT{grade}_B*.js')):
                h.update(f'{kind}/{p.name}\0'.encode())
                h.update(pending[p].encode() if p in pending else p.read_bytes())
        p=data/('catalog.js' if grade==12 else f'catalog-{grade}.js');pre,c=read_js(p,'.cat=')
        c['dataVersion']=f'g{grade}-qa-'+h.hexdigest()[:20]
        pending[p]=serialize(pre,c)
    for p,raw in pending.items():p.write_text(raw,encoding='utf-8')
    return dict(total),dict(distribution)

if __name__=='__main__':
    print('G6 content QA:',apply())
