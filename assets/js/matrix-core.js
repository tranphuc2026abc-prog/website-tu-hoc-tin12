/* PKS-DL: deterministic, exact-quota draft exam generation, no authentication/storage. */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.PKSMatrix = core;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TYPES = Object.freeze({mcq:'Trắc nghiệm 4 lựa chọn',tf:'Đúng/Sai (nhóm 4 ý)',short:'Trả lời ngắn',essay:'Tự luận'});
  const LEVELS = Object.freeze({NB:'Nhận biết',TH:'Thông hiểu',VD:'Vận dụng',VDC:'Vận dụng cao',unknown:'Chưa gán mức độ'});
  const GRADES = ['10','11','12'], MAX_SLOTS = 150, MAX_ROWS = 30, MAX_VARIANTS = 10;
  const str = v => typeof v === 'string' ? v.trim() : '';
  const normalize = s => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/\s+/g,' ');
  const lessonRegex = grade => new RegExp('^(?:ICT|CS)'+grade+'_B\\d{2}$');
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function gradeOK(grade) {
    grade=String(grade); if(!GRADES.includes(grade)) throw Error('Khối không hợp lệ.'); return grade;
  }
  function parseCatalog(raw, grade) {
    grade=gradeOK(grade);
    const m=String(raw).match(/^\s*\(window\.T=window\.T\|\|\{L:\{\},Q:\{\}\}\)\.cat=(\{[\s\S]*\});\s*$/);
    if(!m) throw Error('Danh mục học liệu không đúng định dạng.');
    const c=JSON.parse(m[1]), lr=lessonRegex(grade);
    if(!c || !Array.isArray(c.lessons) || !Array.isArray(c.qfiles) || !Array.isArray(c.topics) ||
       (c.grade!==undefined && String(c.grade)!==grade) || c.lessons.some(l=>!l||!lr.test(l.id)||typeof l.title!=='string') ||
       new Set(c.lessons.map(l=>l.id)).size!==c.lessons.length || c.qfiles.some(id=>!lr.test(id)||!c.lessons.some(l=>l.id===id)) ||
       new Set(c.qfiles).size!==c.qfiles.length) throw Error('Danh mục không khớp khối hoặc có mã bài trùng/sai.');
    return c;
  }
  function parseQuestions(raw, lesson, grade) {
    grade=gradeOK(grade); if(!lessonRegex(grade).test(lesson)) throw Error('Mã bài không hợp lệ.');
    const prefix='(window.T=window.T||{L:{},Q:{}}).Q['+JSON.stringify(lesson)+']=';
    const clean=String(raw).trim();
    if(!clean.startsWith(prefix)||!clean.endsWith(';')) throw Error('Tệp câu hỏi sai định dạng hoặc sai bài: '+lesson);
    const rows=JSON.parse(clean.slice(prefix.length,-1));
    if(!Array.isArray(rows)) throw Error('Tệp ngân hàng không phải danh sách.');
    return rows;
  }
  function template(q) {
    if(!q || typeof q!=='object')return false;
    const stem=str(q.q);
    if(q.type==='mcq') {
      const o=Array.isArray(q.opts)?q.opts:[];
      if(/^Câu hỏi trắc nghiệm gốc [0-9]+ về /.test(stem) && o.some(x=>/^Phương án nhiễu [0-9]+$/.test(str(x?.x)))) return true;
      if(/^Câu hỏi [0-9]+ bổ sung \((?:Nhận biết|Thông hiểu|Vận dụng|Vận dụng cao)\): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về /.test(stem) &&
         o.some(x=>/^Phương án [A-D] (?:đúng chuẩn kiến thức cho câu [0-9]+|nhiễu [0-9]+)$/.test(str(x?.x)))) return true;
    }
    if(q.type==='tf' && /^Xét tính Đúng\/Sai của các mệnh đề liên quan đến bài \d+:/.test(stem)){
      const a=Array.isArray(q.sts)?q.sts:[];
      if(a.length&&(a.every(x=>/^Mệnh đề [a-d] (?:mô tả chính xác về nguyên lý|đưa ra nhận định sai lệch về ứng dụng|khẳng định đúng đắn về đặc điểm thuộc tính|đưa ra giả định sai về phương pháp thực hành) /.test(str(x?.x)))||
        a.every(x=>/^Phân tích căn cứ Đúng\/Sai cho từng ý a, b, c, d của bài \d+\.$/.test(str(x?.e))))) return true;
    }
    if(q.type==='essay'){
      if(stem.startsWith('Trình bày khái niệm, vai trò và ý nghĩa cốt lõi của ') && /^Hướng dẫn trả lời tự luận bài \d+: Phân tích đầy đủ 3 ý trọng tâm gồm Định nghĩa, Vai trò ứng dụng và Các lưu ý thực hành của /.test(str(q.hint)))return true;
      if(stem.startsWith('Nêu quy trình thực hành hoặc các bước triển khai kỹ thuật liên quan đến ') && str(q.hint).startsWith('Các bước thực hiện theo chuẩn tài liệu nguồn: Bước 1 (Chuẩn bị/Khởi tạo), Bước 2 (Cấu hình/Thiết lập), Bước 3 (Kiểm tra/Xuất bản).'))return true;
    }
    return false;
  }
  function level(q) {
    const map={'nhan biet':'NB','nb':'NB','thong hieu':'TH','th':'TH','van dung':'VD','vd':'VD','van dung cao':'VDC','vdc':'VDC'};
    // Never infer a level from the question wording; accept explicit, recognized source tags.
    const mapped=[q.muc_do,q.level,q.kind].map(normalize).filter(k=>own(map,k)).map(k=>map[k]);
    return mapped.length && new Set(mapped).size===1 ? mapped[0] : 'unknown';
  }
  const validKeys=(a,keys)=>a.length===keys.length&&new Set(a.map(x=>x.k)).size===keys.length&&a.every(x=>x&&keys.includes(x.k)&&str(x.x));
  function reason(q, lesson) {
    if(!q||typeof q!=='object'||Array.isArray(q)||!str(q.id)||q.lesson!==lesson||!str(q.q)||!own(TYPES,q.type))return 'malformed';
    if(q.st!=='ok'||/^DRAFT[-_]/i.test(q.id)||[q.review_status,q.status].some(x=>/^(draft|review|needs[- _]?review|rejected|quarantine|archived|unpublished|pending)/i.test(str(x))))return 'notPublished';
    if(template(q))return 'template';
    if(!str(q.src))return 'missingSource';
    if(q.type==='mcq' && (!Array.isArray(q.opts)||q.opts.some(x=>!x)||!validKeys(q.opts,['A','B','C','D'])||!q.opts.some(x=>x.k===q.ans)))return 'malformed';
    if(q.type==='tf' && (!Array.isArray(q.sts)||q.sts.some(x=>!x)||!validKeys(q.sts,['a','b','c','d'])||q.sts.some(x=>typeof x.a!=='boolean')))return 'malformed';
    if((q.type==='essay'||q.type==='short')&&!str(q.hint)&&!(Array.isArray(q.pts)&&q.pts.some(x=>str(x))))return 'missingAnswer';
    return '';
  }
  function identity(q,grade) {return JSON.stringify([grade,q.lesson,q.id]);}
  function fingerprint(q){
    // Exact duplicate question / choices, ignoring order. Distinct choices may share a stem.
    const choices=q.type==='mcq'?q.opts.map(x=>normalize(x.x)).sort():q.type==='tf'?q.sts.map(x=>normalize(x.x)).sort():[];
    return JSON.stringify([q.type,normalize(q.q),choices]);
  }
  function prepare(catalog, banks, grade) {
    grade=gradeOK(grade);
    const lessons=new Map(catalog.lessons.map(l=>[l.id,l]));
    const ids=new Set(), contents=new Set(), items=[], excluded=Object.create(null);
    let total=0;const inc=k=>excluded[k]=(excluded[k]||0)+1;
    for(const lid of catalog.qfiles) {
      if(!own(banks,lid)||!Array.isArray(banks[lid]))throw Error('Chưa tải đủ ngân hàng bài '+lid+'. Không tạo đề từ dữ liệu thiếu.');
      for(const q of banks[lid]) {
        total++;const why=reason(q,lid);if(why){inc(why);continue;}
        const key=identity(q,grade), fp=fingerprint(q);
        if(ids.has(key)||contents.has(fp)){inc('duplicate');continue;}
        ids.add(key);contents.add(fp);
        const l=lessons.get(lid);items.push({key,grade,lesson:lid,title:l.title,topic:String(l.topic),type:q.type,level:level(q),q});
      }
    }
    return {items,excluded,total,grade,catalog};
  }
  function tracks(catalog,grade){
    grade=gradeOK(grade);const lr=lessonRegex(grade), map=new Map(catalog.lessons.map(l=>[l.id,l]));
    const list=[];
    for(const [key,t] of Object.entries(catalog.curriculum?.tracks||{})){
      if(!['ICT','CS'].includes(key)||!Array.isArray(t?.lessons)||!t.lessons.length||t.lessons.some(id=>!lr.test(id)||!map.has(id)))continue;
      list.push({id:key,lessons:[...new Set(t.lessons)]});
    }
    return list;
  }
  function trackItems(bank, trackId) {
    if(!trackId||trackId==='all')return bank.items.slice();
    const t=tracks(bank.catalog,bank.grade).find(x=>x.id===trackId);
    if(!t)throw Error('Định hướng này chưa có ánh xạ PPCT trong danh mục.');
    const allowed=new Set(t.lessons);return bank.items.filter(x=>allowed.has(x.lesson));
  }
  function semesterLessons(catalog, grade, trackId='all', semester='all') {
    grade=gradeOK(grade);
    const selected=trackId==='all'?null:tracks(catalog,grade).find(t=>t.id===trackId);
    if(trackId!=='all'&&!selected)throw Error('Định hướng này chưa có ánh xạ PPCT trong danh mục.');
    if(!['all','HK1','HK2'].includes(semester))throw Error('Học kỳ không hợp lệ.');
    const allow=selected?new Set(selected.lessons):null;
    const result=catalog.lessons.filter(l=>!allow||allow.has(l.id));
    if(semester==='all')return result;
    if(!catalog.curriculum||!result.every(l=>Array.isArray(l.semesters)))throw Error('Chưa có dữ liệu PPCT học kỳ cho phạm vi này.');
    if(trackId!=='all'){
      // A lesson may cross semesters or lie in different semesters by orientation.
      // The supplied PPCT allots periods 1–36 to HK1 and 37–70 to HK2.
      const periods=catalog.curriculum.tracks[trackId].periods||{};
      if(!result.every(l=>Array.isArray(l.periodsByTrack?.[trackId]??periods[l.id])))throw Error('Thiếu dữ liệu tiết của định hướng đã chọn.');
      return result.filter(l=>(l.periodsByTrack?.[trackId]??periods[l.id]).some(n=>Number.isInteger(n)&&(semester==='HK1'?n>=1&&n<=36:n>=37&&n<=70)));
    }
    return result.filter(l=>l.semesters.includes(semester));
  }
  function scopeItems(bank,trackId='all',semester='all'){
    const ids=new Set(semesterLessons(bank.catalog,bank.grade,trackId,semester).map(l=>l.id));
    return bank.items.filter(q=>ids.has(q.lesson));
  }
  function matches(item,row) {
    const scope=String(row.scope||'all');
    const scoped=scope==='all'||(scope.startsWith('topic:')&&item.topic===scope.slice(6))||(scope.startsWith('lesson:')&&item.lesson===scope.slice(7));
    return scoped&&(row.type==='all'||item.type===row.type)&&(row.level==='all'||item.level===row.level);
  }
  function normalizeRows(rows) {
    if(!Array.isArray(rows)||!rows.length||rows.length>MAX_ROWS)throw Error('Cần từ 1 đến '+MAX_ROWS+' dòng ma trận.');
    let total=0;
    const clean=rows.map((r,i)=>{
      const scope=String(r.scope||'all'),type=r.type||'all',level=r.level||'all',count=Number(r.count),p=String(r.points??'0').trim().replace(',','.');
      if(!(scope==='all'||/^topic:\d+$/.test(scope)||/^lesson:(?:ICT|CS)1[012]_B\d{2}$/.test(scope))||!(type==='all'||own(TYPES,type))||!(level==='all'||own(LEVELS,level))||!Number.isInteger(count)||count<1||count>MAX_SLOTS||!/^\d+(?:\.\d{1,2})?$/.test(p)||Number(p)>100)throw Error('Dòng '+(i+1)+': phạm vi, loại, mức độ, số câu hoặc điểm không hợp lệ.');
      total+=count;return {scope,type,level,count,pointsCents:Math.round(Number(p)*100)};
    });
    if(total>MAX_SLOTS)throw Error('Tối đa '+MAX_SLOTS+' câu/nhóm mỗi mã đề.');
    return clean;
  }
  function rng(seed) {
    // FNV-1a and deterministic Mulberry32, not cryptographic randomness.
    let a=2166136261;
    for(const c of String(seed)){a=Math.imul(a^c.codePointAt(0),16777619)>>>0;}
    return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
  }
  function shuffle(a,random) {
    const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;
  }
  function checkAssignment(items, rows, seed) {
    // Bipartite maximum matching: one slot per requested item, one unique question per slot.
    // This resolves overlapping quotas (e.g. 'all' plus one specific lesson) without greedy starvation.
    const candidate=rows.map((r,i)=>shuffle(items.filter(q=>matches(q,r)),rng(seed+'|row'+i)));
    const diag=rows.map((r,i)=>({row:i+1,requested:r.count,available:candidate[i].length,assigned:0}));
    const slots=rows.flatMap((r,i)=>Array.from({length:r.count},()=>({row:i,candidates:candidate[i],item:null})));
    const order=slots.map((s,i)=>i).sort((a,b)=>slots[a].candidates.length-slots[b].candidates.length||a-b);
    const owner=new Map();
    function augment(i,seen){
      for(const item of slots[i].candidates){
        if(seen.has(item.key))continue;seen.add(item.key);
        const old=owner.get(item.key);
        if(old===undefined||augment(old,seen)){owner.set(item.key,i);slots[i].item=item;return true;}
      }
      return false;
    }
    let matched=0;
    for(const i of order)if(augment(i,new Set()))matched++;
    for(const s of slots)if(s.item)diag[s.row].assigned++;
    if(matched!==slots.length)return {ok:false,matched,requested:slots.length,diagnostics:diag};
    return {ok:true,rows:slots,matched,requested:slots.length,diagnostics:diag};
  }
  function orderSensitive(q) {
    // Conservative: references to answer letters/position or combinations must not be scrambled.
    const texts=[q.q,...q.opts.map(x=>x.x)];return texts.some(x=>{
      const s=normalize(x);
      return /\b(?:tat ca|ca hai|ca ba|ca bon|ca [234]|hai dap an|ba dap an|cac dap an|cac phuong an|phuong an [abcd]|dap an [abcd]|lua chon [abcd]|y [abcd]|o tren|tren day|duoi day|hai y dau|hai cau dau|[abcd] (?:va|hoac) [abcd]|[abcd], [abcd])\b/i.test(s)||
        /\b[abcd]\s*[+\/&,]\s*[abcd]\b/i.test(s);
    });
  }
  function materialize(item, pointsCents, rowIndex, random, shuffleChoices) {
    const q=item.q;
    const base={key:item.key,id:q.id,lesson:item.lesson,lessonTitle:item.title,topic:item.topic,type:item.type,level:item.level,source:q.src,question:q.q,pointsCents,row:rowIndex+1};
    if(q.type==='mcq'){
      const fixed=shuffleChoices&&orderSensitive(q);
      const source=shuffleChoices&&!fixed?shuffle(q.opts,random):q.opts.slice();
      const opts=source.map((o,i)=>({label:shuffleChoices&&!fixed?'ABCD'[i]:o.k,text:o.x,originalKey:o.k}));
      const answer=opts.find(o=>o.originalKey===q.ans).label;
      return {...base,options:opts,answer,answerText:opts.find(o=>o.label===answer).text,explanation:str(q.exp),fixedOrder:fixed};
    }
    if(q.type==='tf')return {...base,statements:q.sts.map(x=>({label:x.k,text:x.x,answer:x.a,explanation:str(x.e)})),answer:q.sts.map(x=>x.k+': '+(x.a?'Đúng':'Sai')).join('; ')};
    return {...base,answer:str(q.hint),rubric:Array.isArray(q.pts)?q.pts.filter(x=>str(x)):[],explanation:str(q.nt)};
  }
  function generate(items, rows, config={}) {
    const clean=normalizeRows(rows), n=Number(config.variants??1), seed=str(config.seed);
    if(!Number.isInteger(n)||n<1||n>MAX_VARIANTS)throw Error('Từ 1 đến '+MAX_VARIANTS+' mã đề.');
    if(!seed||seed.length>100)throw Error('Hạt giống phải có từ 1 đến 100 ký tự.');
    if(!Array.isArray(items)||new Set(items.map(x=>x.key)).size!==items.length)throw Error('Kho đầu vào có ID trùng.');
    const results=[];
    let first=null; const independent=config.mode==='independent';
    for(let v=0;v<n;v++) {
      const tag=seed+'|'+v;
      const assigned=first&&!independent?first:checkAssignment(items,clean,tag);
      if(!assigned.ok)return assigned;
      if(!first)first=assigned;
      const questions=[];
      for(let row=0;row<clean.length;row++){
        const r=rng(tag+'|order'+row);
        for(const slot of shuffle(assigned.rows.filter(s=>s.row===row),r)){
          questions.push(materialize(slot.item,clean[row].pointsCents,row,r,config.shuffleChoices!==false));
        }
      }
      results.push({code:String(101+v),questions,totalPointsCents:questions.reduce((s,x)=>s+x.pointsCents,0),fixedOrder:questions.filter(q=>q.fixedOrder).length});
    }
    return {ok:true,variants:results,diagnostics:first.diagnostics,requested:first.requested,matched:first.matched,seed,mode:independent?'independent':'same'};
  }
  return {TYPES,LEVELS,GRADES,MAX_SLOTS,MAX_ROWS,MAX_VARIANTS,parseCatalog,parseQuestions,prepare,tracks,trackItems,semesterLessons,scopeItems,matches,reason,template,level,normalizeRows,checkAssignment,generate,orderSensitive};
});
