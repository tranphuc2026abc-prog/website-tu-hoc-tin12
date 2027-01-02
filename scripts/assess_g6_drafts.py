#!/usr/bin/env python3
"""Repeatable editorial triage for all 644 unpublished drafts, never a review receipt."""
import argparse, json, re, unicodedata
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path
from apply_content_quality import read_js
from prepare_reviewed_mcq import load_drafts as load_mc, digest as digest_mc
from prepare_reviewed_non_mcq import load_drafts as load_non, digest as digest_non
from question_quality import placeholder_reason
ROOT=Path(__file__).resolve().parents[1]
AUDIT=ROOT/'docs/audit'
REPORT=AUDIT/'G6_DRAFT_ASSESSMENT.tsv'
SUMMARY=AUDIT/'G6_DRAFT_ASSESSMENT_SUMMARY.json'
MC_FILES=[AUDIT/'TIN12_MC_DRAFT_PILOT.json',*(AUDIT/f'TIN12_MC_DRAFT_PART_{l}.json' for l in 'ABC')]
NON_FILE=AUDIT/'TIN12_DRAFT_REPLACEMENTS.json'
def norm(s):
    return re.sub(r'\s+',' ',unicodedata.normalize('NFC',s).strip())
def body(v):
    if isinstance(v,str): return v
    if isinstance(v,list):return '\n'.join(map(body,v))
    if isinstance(v,dict):return '\n'.join(map(body,v.values()))
    return ''
def assess():
    mc=load_mc(MC_FILES); non=load_non(NON_FILE)
    if set(mc)&set(non):raise ValueError('Duplicate draft ID')
    bank={**mc,**non}
    if len(mc)!=560 or len(non)!=84:raise ValueError('Coverage changed')
    lessons={lid:read_js(ROOT/'data/lessons'/f'{lid}.js')[1] for lid in sorted({q['lesson'] for q in bank.values()})}
    legacy={lid:read_js(ROOT/'data/questions'/f'{lid}.js')[1] for lid in lessons}
    statuses=Counter(); flags_count=Counter(); levels=Counter(); rows=[]
    buckets=defaultdict(list)
    for q in bank.values():buckets[q['lesson']].append(q)
    fixed={
      'DRAFT-T12-B01-MC-F002':'Làm rõ mốc hội thảo năm 1956, không đồng nhất thời điểm đề xuất thuật ngữ.',
      'DRAFT-T12-B03-MC-F015':'Nêu đủ cổng cho máy và đường nối mạng; không bắt buộc cổng uplink chuyên dụng.',
      'DRAFT-T12-B04-MC-F010':'Thêm giả thiết cùng giao diện, MAC cố định; không bỏ qua MAC ngẫu nhiên.',
      'DRAFT-T12-B13-MC-F004':'Phân biệt khối khai báo và nội dung trong dấu ngoặc nhọn.',
      'DRAFT-T12-B22-MC-F010':'Giới hạn giả thiết thiết bị chỉ hỗ trợ Internet qua Wi-Fi.',
      'DRAFT-T12-B01-TF-001':'Làm rõ nhận dạng tiếng nói và vai trò NLP.',
      'DRAFT-T12-B06-SA-001':'Yêu cầu ví dụ trong đề đã khớp với đáp án.',
      'DRAFT-T12-B11-SA-001':'Xác định nội dung ảnh để mô tả alt có căn cứ.',
      'DRAFT-T12-B17-SA-001':'Bổ sung phần tử và điều kiện cascade còn thiếu; đáp án green.',
      'DRAFT-T12-B26-SA-001':'Nêu rõ bốn mục chính và hai trang con; không phụ thuộc câu khác.',
    }
    for ident,q in sorted(bank.items()):
        lid=q['lesson']; kind=q['type']; flags=[]; note=[]; errors=[]
        if q['review_status']!='needs-review' or 'st' in q:errors.append('PUBLICATION_STATUS')
        if placeholder_reason(q):errors.append('PLACEHOLDER')
        if any(r['id']==ident for r in legacy[lid]):errors.append('PUBLIC_ID')
        if f'data/lessons/{lid}.js' not in q['source_reference']:errors.append('SOURCE_PATH')
        near=[]
        for other in buckets[lid]+legacy[lid]:
            if other['id']==ident or other['type']!=kind:continue
            x,y=norm(q['q']),norm(other['q'])
            if x==y:near.append(other['id']);flags.append('EXACT_STEM')
            elif len(x)>35 and len(y)>35 and SequenceMatcher(None,x,y,autojunk=False).ratio()>=.85:
                near.append(other['id']);flags.append('NEAR_STEM')
        if near:note.append('Đối chiếu trùng/gần trùng: '+', '.join(sorted(set(near))))
        if kind=='mcq':
            level=q['cognitive_level']; levels[level]+=1
            section=q['source_section']
            if section not in lessons[lid]['sec'] or norm(q['source_topic'].replace(chr(96),'')).casefold() not in norm(body(lessons[lid]['sec'].get(section,[])).replace(chr(96),'')).casefold():
                errors.append('SOURCE_TOPIC')
            opts={o['k']:o['x'] for o in q['opts']}; answer=opts[q['ans']]
            wrong=[v for k,v in opts.items() if k!=q['ans']]
            if len(set(norm(v) for v in opts.values()))!=4:errors.append('DUPLICATE_OPTION')
            mentions=re.findall(r'(?i)\bđáp án\s*(?:là\s*)?([ABCD])\b',q['exp'])
            if mentions and any(k.upper()!=q['ans'] for k in mentions):flags.append('EXPLICIT_ANSWER_MISMATCH')
            if len(answer)>1.55*max(1,max(map(len,wrong))) and len(answer)-max(map(len,wrong))>=18:flags.append('LONG_CORRECT_OPTION')
            if sum(bool(re.search(r'\b(luôn|chắc chắn|bắt buộc|mọi|duy nhất|không bao giờ|hoàn toàn)\b',x,re.I)) for x in wrong)>=2:flags.append('ABSOLUTE_DISTRACTORS')
            if level=='VDC':
                flags.append('VDC_DEMAND_VERIFY')
                note.append('Rà độ khó thực: nhiều tình huống chọn phương án tốt nhất/đọc mã nhiều điều kiện vẫn có thể chỉ là VD, không giữ VDC vì chỉ tiêu.')
            if re.search(r'Google Sites|Google Forms|Microsoft|Windows|phiên bản|hiện nay|mới nhất|năm \d{4}',q['q']+' '+answer,re.I) or (int(lid[-2:])>=24 and re.search(r'\b(tính năng|lệnh|thao tác|chọn|nút|công cụ|bảng chọn|mục|tùy chọn)\b',q['q'],re.I)):
                flags.append('VERSION_OR_DATE_VERIFY')
            if re.search(r'\b(không|sai|ngoại trừ|chưa)\b',q['q'],re.I):flags.append('NEGATION_READ')
            if re.search(r'<[a-zA-Z!/]|\{[^}]+\}|\b(px|rem|href|src|IP|DNS|VGA|HDMI)\b',q['q']+' '+answer):
                flags.append('TECHNICAL_EXECUTION_VERIFY')
            if re.search(r'\b(mật khẩu|riêng tư|bảo mật|cá nhân|ẩn danh|quyền truy cập)\b',q['q']+' '+answer,re.I):flags.append('PRIVACY_SECURITY_REVIEW')
            note.append('Đã đọc biên tập thân câu + phương án được chọn; cần GV kiểm tra một đáp án đúng duy nhất, nhiễu hợp lí, giải thích và mức '+level+' theo yêu cầu cần đạt.')
            receipt=digest_mc(q)
        elif kind=='tf':
            level='pending-per-statement'
            flags.append('TF_LEVELS_PENDING')
            if len({norm(s['x']) for s in q['sts']})!=4:errors.append('DUPLICATE_STATEMENT')
            if all(s['a'] for s in q['sts']) or not any(s['a'] for s in q['sts']):flags.append('UNIFORM_TRUTH_PATTERN')
            if sum(bool(re.search(r'\b(luôn|chắc chắn|bắt buộc|mọi|tất cả|hoàn toàn)\b',s['x'],re.I)) for s in q['sts'] if not s['a'])>=2:flags.append('ABSOLUTE_FALSE_CUES')
            note.append('Đã đọc biên tập nhóm 4 ý; cần GV xác nhận từng mức độ, chân trị và lời giải độc lập.')
            receipt=digest_non(q)
        else:
            level='pending'
            flags.append('ESSAY_RUBRIC_PENDING')
            note.append('Đã đọc biên tập yêu cầu và gợi ý; cần xây thang điểm theo tiêu chí chấp nhận lời giải tương đương.')
            receipt=digest_non(q)
        if ident in fixed:
            flags.append('G6_REVISED')
            note.insert(0,fixed[ident])
        if errors:raise ValueError(f'{ident}: {errors}')
        flags=sorted(set(flags))
        status='prioritize-review' if any(f in flags for f in ('G6_REVISED','NEAR_STEM','EXACT_STEM','EXPLICIT_ANSWER_MISMATCH','LONG_CORRECT_OPTION','ABSOLUTE_DISTRACTORS','VDC_DEMAND_VERIFY','VERSION_OR_DATE_VERIFY','ABSOLUTE_FALSE_CUES')) else 'standard-review'
        statuses[status]+=1
        flags_count.update(flags)
        rows.append((ident,lid,kind,level,str(q['version']),receipt,status,','.join(flags) or '-', '; '.join(note)))
    counts=Counter(q['type'] for q in bank.values())
    summary={'schema':1,'status':'EDITOR_TRIAGE_ONLY_NOT_APPROVAL','count':len(rows),'by_type':dict(counts),'mc_levels_proposed':dict(levels),'priority':dict(statuses),'flags':dict(flags_count),'human_approved':0,'review_required':len(rows),'revised':len(fixed),'notice':'Các cờ là heuristic, không chứng minh đáp án đúng/sai. Đã đọc biên tập thân câu và đáp án được chọn của 560 MCQ, 112 ý thuộc 28 câu Đ/S và 56 câu tự luận/gợi ý; toàn bộ 644 câu kiểm tra kỹ thuật, 10 chỉnh sửa đề xuất; yêu cầu giáo viên thẩm định PPCT, đáp án, thang điểm/mức độ trước phát hành. Không phải receipt.'}
    tsv='id\tlesson\ttype\tlevel\tversion\treceipt_digest\tpriority\tflags\teditorial_note\n'+'\n'.join('\t'.join(r) for r in rows)+'\n'
    return tsv,json.dumps(summary,ensure_ascii=False,indent=2,sort_keys=True)+'\n'
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--check',action='store_true');a=p.parse_args()
    report,summary=assess()
    if a.check:
        if REPORT.read_text(encoding='utf-8')!=report or SUMMARY.read_text(encoding='utf-8')!=summary:raise SystemExit('Draft revision or review drift: regenerate and re-review G6 assessment')
    else:
        REPORT.write_text(report,encoding='utf-8');SUMMARY.write_text(summary,encoding='utf-8')
    print(summary)
if __name__=='__main__':main()
