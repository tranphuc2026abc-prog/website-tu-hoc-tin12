#!/usr/bin/env python3
"""Attach the school 2026–2027 PPCT period/track map, without copying the source document."""
import hashlib, json, re, sys
from pathlib import Path

def r(a, b): return list(range(a, b+1))
def pairs(first, last, start): return {n:r(start+2*(n-first),start+2*(n-first)+1) for n in range(first,last+1)}
COMMON10 = {**pairs(16,20,25), 21:r(37,38),22:r(39,40),23:r(41,43),24:r(44,45),
            25:r(46,48),26:r(49,50),27:r(53,55),28:r(56,58),**pairs(29,32,59),33:[67],34:[68]}
MAPS = {
    10: {'ICT':{1:r(1,2),2:r(3,4),**pairs(7,13,5),14:r(21,22),15:r(23,24),**COMMON10},
         'CS':{**pairs(1,9,1),10:r(21,22),11:r(23,24),**COMMON10}},
    11: {'ICT':{**pairs(1,8,1),**pairs(9,16,19),**pairs(17,24,37),**pairs(25,31,55)}},
    12: {'ICT':{**pairs(1,4,1),5:r(9,12),6:r(13,14),7:r(15,16),8:r(17,18),
                **pairs(9,15,20),16:[34,37],17:r(38,39),18:r(40,42),19:r(43,44),
                20:r(45,46),21:r(47,49),22:r(50,53),23:r(55,57),
                **pairs(24,27,58),28:r(66,68)}}
}
TOPICS = {
    10: [(7,'Máy tính và xã hội tri thức'),(10,'Mạng máy tính và Internet'),(11,'Đạo đức, pháp luật và văn hoá trong môi trường số'),(15,'Ứng dụng Tin học'),(32,'Giải quyết vấn đề với sự trợ giúp của máy tính'),(34,'Hướng nghiệp với Tin học')],
    11: [(6,'Máy tính và xã hội tri thức'),(8,'Mạng máy tính và Internet'),(9,'Đạo đức, pháp luật và văn hoá trong môi trường số'),(15,'Giải quyết vấn đề với sự trợ giúp của máy tính'),(16,'Hướng nghiệp với Tin học'),(24,'Thực hành quản trị cơ sở dữ liệu'),(31,'Ứng dụng Tin học')],
}
ASSESSMENT = {10:[19,20,35,36,51,52,69,70],11:[17,18,35,36,53,54,69,70],12:[19,35,36,54,69,70]}
EXPECTED = {10:{'ICT':30,'CS':30},11:{'ICT':31},12:{'ICT':28}}
PREFIX = '(window.T=window.T||{L:{},Q:{}}).cat='

def read(path):
    raw=path.read_text(encoding='utf-8')
    return json.loads(raw.split('.cat=',1)[1].rstrip(';\n'))

def apply(root):
    for grade, tracks in MAPS.items():
        path=root / ('catalog.js' if grade==12 else f'catalog-{grade}.js')
        c=read(path)
        lessons=c['lessons']
        assert [l['n'] for l in lessons]==list(range(1,{10:34,11:31,12:28}[grade]+1))
        ids={l['n']:l['id'] for l in lessons}
        track_meta={}
        for track, mapping in tracks.items():
            assert len(mapping)==EXPECTED[grade][track]
            used=[p for ps in mapping.values() for p in ps]
            assert sorted(used+ASSESSMENT[grade])==r(1,70), (grade,track,used)
            track_meta[track]={'lessons':[ids[n] for n in sorted(mapping)],
                                'periods':{ids[n]:mapping[n] for n in sorted(mapping)},
                                'assessmentPeriods':ASSESSMENT[grade]}
        if grade in TOPICS:
            c['topics']=[f'Chủ đề {i+1}: {label}' for i,(_,label) in enumerate(TOPICS[grade])]
        for l in lessons:
            n=l['n']
            if grade in TOPICS:
                l['topic']=next(i for i,(last,_) in enumerate(TOPICS[grade]) if n<=last)
            l['periodsByTrack']={t:m[n] for t,m in tracks.items() if n in m}
            l['tracks']=list(l['periodsByTrack'])
            ps=[p for pset in l['periodsByTrack'].values() for p in pset]
            l['semesters']=[t for t,condition in [('HK1',lambda p:p<=36),('HK2',lambda p:p>=37)] if any(map(condition,ps))]
            l['tiet']=len(next(iter(l['periodsByTrack'].values())))
        c['hk']={t:[min(ns),max(ns)] for t in ('HK1','HK2') for ns in [[l['n'] for l in lessons if t in l['semesters']]]}
        c['curriculum']={'year':'2026-2027','source':'PPCT_TIN_CA TO.docx, phần Tin học THPT (trang 9–20); đối chiếu nội bộ, chờ tổ xác nhận',
                         'tracks':track_meta}
        current=c['dataVersion']
        base=c.get('curriculumBaseDataVersion',current) if c.get('curriculumResultVersion')==current or (not c.get('curriculumResultVersion') and c.get('curriculumBaseDataVersion') and re.fullmatch(r'[0-9a-f]{24}',current)) else current
        c['curriculumBaseDataVersion']=base
        payload=json.dumps([base,c['topics'],c['curriculum'],[(l['id'],l['topic'],l['semesters']) for l in lessons]],ensure_ascii=False,separators=(',',':'))
        c['dataVersion']=hashlib.sha256(payload.encode()).hexdigest()[:24]
        c['curriculumResultVersion']=c['dataVersion']
        path.write_text(PREFIX+json.dumps(c,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
        print(f'PPCT grade {grade}: '+', '.join(f'{t} {len(m)} lessons/70 periods' for t,m in tracks.items()))

if __name__=='__main__':
    apply(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'data')
