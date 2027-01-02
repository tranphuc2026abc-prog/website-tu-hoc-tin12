/* Browser-only draft examination planner. No account, persistence, or external requests. */
(function () {
  'use strict';
  const M=window.PKSMatrix, byId=id=>document.getElementById(id);
  const refs=['grade','track','semester','bankStatus','curriculum','bankCounts','bankExcluded','rows','totals','addRow','preset10','presetGrad','presetRatio','variantCount','variantMode','seed','newSeed','shuffle','generate','check','feedback','output','variantSelect','generatedMeta','matrixPrint','examPrint','keyPrint','printExam','printKey','printMatrix'];
  const el=Object.fromEntries(refs.map(id=>[id,byId(id)]));
  const types={all:'Mọi dạng câu',...M.TYPES},levels={all:'Mọi mức độ',...M.LEVELS};
  const trackLabels={all:'Toàn bộ kho (tham khảo)',ICT:'Tin học ứng dụng (ICT)',CS:'Khoa học máy tính (CS)'};
  const semesterLabels={all:'Cả năm',HK1:'Học kỳ I',HK2:'Học kỳ II'};
  const reasons={malformed:'Sai cấu trúc',notPublished:'Chưa đủ điều kiện',template:'Câu mẫu',missingSource:'Thiếu nguồn',missingAnswer:'Thiếu đáp án/gợi ý chấm',duplicate:'Trùng câu'};
  const number=x=>Number(x).toLocaleString('vi-VN',{maximumFractionDigits:2});
  let bank=null, loadingId=0, controller=null, generation=null, requestedRows=[], rowId=0;
  function node(tag,text='',className='') {
    const n=document.createElement(tag);if(text!==null)n.textContent=text;if(className)n.className=className;return n;
  }
  function option(value,text) {const n=node('option',text);n.value=String(value);return n;}
  function controlField(label,field,className='') {
    const l=node('label',label,className);l.append(field);return l;
  }
  function select(entries,cls,label,value) {
    const s=node('select',null,cls);s.setAttribute('aria-label',label);for(const [v,t] of entries)s.append(option(v,t));s.value=value;return s;
  }
  function input(type,value,cls,label,min,max,step) {
    const n=node('input',null,cls);n.type=type;n.value=String(value);n.setAttribute('aria-label',label);
    if(min!==undefined)n.min=String(min);if(max!==undefined)n.max=String(max);if(step!==undefined)n.step=String(step);return n;
  }
  function activeLessons(){return bank?M.semesterLessons(bank.catalog,bank.grade,el.track.value,el.semester.value):[];}
  function activeItems(){return bank?M.scopeItems(bank,el.track.value,el.semester.value):[];}
  function scopeEntries(){
    const lessons=activeLessons(),topics=new Set(lessons.map(l=>String(l.topic))), entries=[['all','Toàn bộ phạm vi đã chọn']];
    if(bank)for(const [i,t] of bank.catalog.topics.entries())if(topics.has(String(i)))entries.push(['topic:'+i,'Chủ đề '+(i+1)+' · '+String(t).replace(/^Chủ đề\s+\d+\s*:\s*/i,'')]);
    for(const l of lessons)entries.push(['lesson:'+l.id,'Bài '+l.n+' · '+l.title.replace(/^Bài\s+\d+[.:]\s*/i,'')]);
    return entries;
  }
  function scopeLabel(scope) {return scopeEntries().find(x=>x[0]===scope)?.[1]||scope;}
  function note(msg,bad=false) {el.feedback.replaceChildren(node('p',msg));el.feedback.classList.toggle('bad',bad);}
  function resetOutput() {generation=null;requestedRows=[];el.output.hidden=true;el.matrixPrint.replaceChildren();el.examPrint.replaceChildren();el.keyPrint.replaceChildren();}
  function changed() {resetOutput();el.feedback.replaceChildren();el.feedback.classList.remove('bad');updateTotals();}
  function randomSeed() {
    const bytes=new Uint32Array(2);crypto.getRandomValues(bytes);el.seed.value='PKS-'+Array.from(bytes,x=>x.toString(16).padStart(8,'0')).join('-');resetOutput();
  }
  function addRow(data={scope:'all',type:'mcq',level:'all',count:1,points:1}) {
    if(!bank||el.rows.children.length>=M.MAX_ROWS)return;
    const div=node('div',null,'matrix-row');div.dataset.rowId=String(++rowId);
    const i=el.rows.children.length+1;
    const scope=select(scopeEntries(),'scope','Phạm vi dòng '+i,data.scope);
    const type=select(Object.entries(types),'qtype','Dạng câu dòng '+i,data.type);
    const level=select(Object.entries(levels),'level','Mức độ dòng '+i,data.level);
    const count=input('number',data.count,'count','Số câu dòng '+i,1,M.MAX_SLOTS,1);
    const points=input('number',data.points,'points','Điểm mỗi câu/nhóm dòng '+i,0,100,.01);
    const del=node('button','Xóa','remove');del.type='button';del.setAttribute('aria-label','Xóa dòng '+i);
    div.append(node('div','Dòng '+i,'row-no'),controlField('Phạm vi',scope,'scope-field'),controlField('Dạng câu',type,'type-field'),controlField('Mức độ',level),controlField('Số câu/nhóm',count),controlField('Điểm/câu',points),del,node('p','','row-status'));
    el.rows.append(div);div.addEventListener('input',changed);div.addEventListener('change',changed);
    del.addEventListener('click',()=>{div.remove();changed();});
    changed();
  }
  function replaceRows(data){el.rows.replaceChildren();for(const r of data)addRow(r);changed();}
  function rows(){return Array.from(el.rows.children,r=>({scope:r.querySelector('.scope').value,type:r.querySelector('.qtype').value,level:r.querySelector('.level').value,count:r.querySelector('.count').value,points:r.querySelector('.points').value}));}
  function updateTotals(){
    if(!bank)return;
    const pool=activeItems(), raw=rows();let total=0, cents=0, valid=true;
    Array.from(el.rows.children).forEach((r,i)=>{
      r.querySelector('.row-no').textContent='Dòng '+(i+1);
      for(const [selector,label] of [['.scope','Phạm vi'],['.qtype','Dạng câu'],['.level','Mức độ'],['.count','Số câu'],['.points','Điểm mỗi câu/nhóm'],['.remove','Xóa']]) r.querySelector(selector).setAttribute('aria-label',label+' dòng '+(i+1));
      r.querySelector('.remove').disabled=raw.length<=1;
      const status=r.querySelector('.row-status'),d=raw[i], c=Number(d.count),p=Number(d.points), n=pool.filter(q=>M.matches(q,d)).length;
      status.textContent='Có '+number(n)+' câu/nhóm trong phạm vi'+(Number.isInteger(c)&&c>n?' · Thiếu ít nhất '+number(c-n):'');
      status.className='row-status'+(c>n?' bad':Number.isInteger(c)&&c>0?' good':'');
      try {const k=M.normalizeRows([d])[0];total+=k.count;cents+=k.pointsCents*k.count;}catch(_){valid=false;}
    });
    if(total>M.MAX_SLOTS||!raw.length)valid=false;
    el.totals.replaceChildren(node('strong',valid?number(total)+' câu/nhóm':'Ma trận chưa hợp lệ'),node('span',valid?'Tổng điểm: '+number(cents/100):'Kiểm tra số câu, điểm và tối đa '+M.MAX_SLOTS+' câu.'));
    if(valid&&cents!==1000)el.totals.append(node('span','Tổng điểm khác 10 — giáo viên cần kiểm tra.'));
    el.addRow.disabled=raw.length>=M.MAX_ROWS;
    el.generate.disabled=el.check.disabled=!valid;
  }
  function countBox(value,label){
    const d=node('div',null,'count-box');d.append(node('b',number(value)),node('span',label));return d;
  }
  function applyScope() {
    if(!bank)return;
    let lessons,pool;
    try{lessons=activeLessons();pool=activeItems();}catch(err){note(err.message,true);el.generate.disabled=el.check.disabled=true;return;}
    const availableTracks=M.tracks(bank.catalog,bank.grade);
    const track=el.track.value,semester=el.semester.value;
    let message=bank.catalog.curriculum?'PPCT '+String(bank.catalog.curriculum.year||'2026–2027')+' · '+lessons.length+' bài trong phạm vi.':'Chưa có ánh xạ PPCT đã cung cấp. Chỉ lọc theo danh mục.';
    if(availableTracks.length>1&&track==='all')message+=' Phạm vi đang gộp hai định hướng, không tương ứng một PPCT riêng.';
    if(availableTracks.length===1)message+=' Nguồn PPCT chỉ có định hướng '+trackLabels[availableTracks[0].id]+'.';
    if(semester!=='all')message+=' · '+semesterLabels[semester]+'.';
    if(semester!=='all'&&track==='all'&&availableTracks.length>1)message+=' Chọn một định hướng để lọc chính xác các tiết học.';
    el.curriculum.textContent=message;
    el.bankCounts.replaceChildren(countBox(pool.length,'Tổng câu/nhóm khả dụng'),...Object.entries(M.TYPES).map(([k,v])=>countBox(pool.filter(q=>q.type===k).length,v)));
    const n=pool.filter(q=>q.level==='unknown').length;
    const levelText=Object.entries(M.LEVELS).map(([k,v])=>v+': '+number(pool.filter(q=>q.level===k).length)).join(' · ');
    el.bankExcluded.textContent=levelText+'. Mức độ theo nhãn nguồn hoặc đề xuất biên tập, chưa phải phê duyệt của giáo viên. Đề tạo là bản nháp. '+(n?'Không tự gán '+number(n)+' câu chưa có mức độ. ':'')+'Sàng lọc toàn kho khối '+bank.grade+': '+(Object.entries(bank.excluded).map(([k,v])=>reasons[k]+': '+v).join('; ')||'không loại thêm câu nào trong dữ liệu đã công bố kỹ thuật.')+' '+(bank.catalog.lessons.filter(l=>!bank.items.some(q=>q.lesson===l.id)).length)+' bài chưa có câu đủ điều kiện tạo đề.';
    const scopes=scopeEntries();
    for(const r of el.rows.children){const s=r.querySelector('.scope'),old=s.value;s.replaceChildren(...scopes.map(([k,v])=>option(k,v)));s.value=scopes.some(x=>x[0]===old)?old:'all';}
    changed();
  }
  async function read(path,signal) {
    const response=await fetch(path,{signal,credentials:'omit'});if(!response.ok)throw Error('Không tải được '+path+' (HTTP '+response.status+').');return response.text();
  }
  async function loadGrade(){
    const grade=el.grade.value;if(!M.GRADES.includes(grade))return;
    const id=++loadingId;controller?.abort();controller=new AbortController();const signal=controller.signal;
    bank=null;resetOutput();el.rows.replaceChildren();el.bankCounts.replaceChildren();el.bankExcluded.textContent='';el.curriculum.textContent='';el.totals.replaceChildren();el.feedback.replaceChildren();
    for(const k of ['track','semester','addRow','preset10','presetGrad','presetRatio','generate','check'])el[k].disabled=true;
    el.track.replaceChildren(option('all','Tất cả trong kho'));el.semester.value='all';el.bankStatus.textContent='Đang tải ngân hàng khối '+grade+'…';
    try {
      const c=M.parseCatalog(await read('data/catalog'+(grade==='12'?'':'-'+grade)+'.js',signal),grade);
      // Only validated, expected paths can be requested. Fetch as text, never execute data scripts.
      const pairs=await Promise.all(c.qfiles.map(async lid=>[lid,M.parseQuestions(await read('data/questions/'+lid+'.js',signal),lid,grade)]));
      if(id!==loadingId)return;
      bank=M.prepare(c,Object.fromEntries(pairs),grade);
      const t=M.tracks(c,grade);
      el.track.replaceChildren(option('all',trackLabels.all),...t.map(x=>option(x.id,trackLabels[x.id])));
      el.track.disabled=t.length===0;
      const requested=id===1?new URLSearchParams(location.search).get('track'):null;
      el.track.value=t.some(x=>x.id===requested)?requested:t.some(x=>x.id==='ICT')?'ICT':(t[0]?.id||'all');
      el.semester.disabled=!c.curriculum||!c.lessons.every(l=>Array.isArray(l.semesters));
      el.bankStatus.textContent='Đã tải đầy đủ '+c.qfiles.length+' tệp câu hỏi · '+number(bank.total)+' bản ghi của khối '+grade+'. Phiên bản: '+String(c.dataVersion||'chưa gán')+'.';
      for(const k of ['addRow','preset10','presetGrad','presetRatio'])el[k].disabled=false;
      replaceRows([{scope:'all',type:'mcq',level:'all',count:10,points:1}]);applyScope();
    }catch(err){
      if(id!==loadingId||signal.aborted)return;
      bank=null;el.bankStatus.textContent='Không thể tải đủ ngân hàng khối '+grade+'.';note(err.message+' Vui lòng tải lại trang khi có đủ dữ liệu.',true);
    }
  }
  function diagnostic(result) {
    el.feedback.replaceChildren(node('p',result.ok?'Đủ hạn ngạch chính xác: '+result.matched+'/'+result.requested+' câu/nhóm riêng biệt.':'Không thể tạo đúng ma trận: chỉ xếp được '+result.matched+'/'+result.requested+' câu/nhóm riêng biệt. Không hạ mức độ hay tái dùng câu để bù.',result.ok?'':''));
    const list=node('ul');for(const d of result.diagnostics)list.append(node('li','Dòng '+d.row+': yêu cầu '+d.requested+' · có '+d.available+' · xếp được '+d.assigned+'.'));el.feedback.append(list);
    if(!result.ok&&result.diagnostics.every(d=>d.available>=d.requested))el.feedback.append(node('p','Các dòng yêu cầu trùng một phần nguồn câu hỏi. Hãy giảm số câu hoặc thu hẹp phạm vi dòng.'));
    el.feedback.classList.toggle('bad',!result.ok);
  }
  function settings(){return{seed:el.seed.value,variants:Number(el.variantCount.value),mode:el.variantMode.value,shuffleChoices:el.shuffle.checked};}
  function runCheck(generate) {
    if(!bank)return;resetOutput();const raw=rows();
    try{
      const cfg=settings(),result=generate?M.generate(activeItems(),raw,cfg):M.checkAssignment(activeItems(),M.normalizeRows(raw),cfg.seed||'check');
      diagnostic(result);
      if(generate&&result.ok){generation=result;requestedRows=M.normalizeRows(raw);showResults();}
    }catch(err){note(err.message,true);}
  }
  function paperHeader(target,title,v,extra=''){
    const draft=node('h2',title+' – MÔN TIN HỌC '+bank.grade);
    const meta=node('p','ĐỀ NHÁP · '+trackLabels[el.track.value]+' · '+semesterLabels[el.semester.value]+'\nMã đề '+v.code+' · '+number(v.questions.length)+' câu/nhóm · Tổng '+number(v.totalPointsCents/100)+' điểm\nPhiên bản kho: '+String(bank.catalog.dataVersion||'chưa gán')+(extra?'\n'+extra:''),'paper-meta');
    target.replaceChildren(draft,meta);
  }
  function renderMatrix(variant) {
    const target=el.matrixPrint;paperHeader(target,'MA TRẬN',variant,'Hạt giống '+generation.seed);
    const wrapper=node('div',null,'matrix-table-wrap'),table=node('table'),thead=node('thead'),head=node('tr');
    for(const s of ['Dòng','Phạm vi','Dạng câu','Mức độ yêu cầu','Số câu/nhóm','Điểm/câu','Tổng điểm']){const th=node('th',s);th.scope='col';head.append(th);}
    thead.append(head);table.append(thead);const tbody=node('tbody');
    for(const [i,r] of requestedRows.entries()){
      const tr=node('tr');for(const x of [i+1,scopeLabel(r.scope),types[r.type],levels[r.level],r.count,number(r.pointsCents/100),number(r.pointsCents*r.count/100)])tr.append(node('td',String(x)));tbody.append(tr);
    }
    const total=node('tr');for(const x of ['Tổng','','','',variant.questions.length,'',number(variant.totalPointsCents/100)])total.append(node('td',String(x)));tbody.append(total);
    table.append(tbody);wrapper.append(table);target.append(wrapper);
    target.append(node('h3','Phân bố thực tế trong mã đề','paper-head'));
    const actual=node('p',Object.entries(M.LEVELS).map(([k,l])=>l+': '+number(variant.questions.filter(q=>q.level===k).length)).join(' · '),'muted');target.append(actual);
    target.append(node('p',Object.entries(M.TYPES).map(([k,l])=>l+': '+number(variant.questions.filter(q=>q.type===k).length)).join(' · '),'muted'));
    target.append(node('p','Mức độ thể hiện theo metadata nguồn, chưa thẩm định chuyên môn. Cần kiểm tra các câu chưa được gán mức độ và hoàn thiện ma trận đặc tả trước khi phát hành đề.','note'));
  }
  function renderExam(v){
    const t=el.examPrint;paperHeader(t,'ĐỀ KIỂM TRA',v,'Họ và tên: ........................................... Lớp: ...........');t.append(node('p','Giáo viên rà soát và hoàn thiện đề trước khi sử dụng.','note'));
    for(const [i,q] of v.questions.entries()){
      const wrap=node('section',null,'q');wrap.dataset.questionId=q.id;
      wrap.append(node('h3','Câu '+(i+1)+' ('+number(q.pointsCents/100)+' điểm)'),node('p',q.question));
      if(q.type==='mcq'){
        const a=node('div',null,'choices');for(const o of q.options)a.append(node('p',o.label+'. '+o.text));wrap.append(a);
      }else if(q.type==='tf'){
        wrap.append(node('p','Chọn Đúng hoặc Sai cho từng ý:','muted'));
        const a=node('div');for(const o of q.statements)a.append(node('p',o.label+') '+o.text+'   [Đúng / Sai]'));wrap.append(a);
      }else{
        for(let j=0;j<(q.type==='short'?1:3);j++)wrap.append(node('div','','answer-space'));
      }
      t.append(wrap);
    }
  }
  function renderKey(v) {
    const t=el.keyPrint;paperHeader(t,'ĐÁP ÁN THAM KHẢO',v,'Không sử dụng trực tiếp làm hướng dẫn chấm chính thức.');
    t.append(node('p','Điểm từng câu/nhóm theo ma trận. Với nhóm Đúng/Sai, giáo viên cần xác định quy tắc điểm thành phần; công cụ không tự suy đoán.','key-note'));
    for(const [i,q] of v.questions.entries()){
      const wrap=node('section',null,'q');wrap.dataset.questionId=q.id;
      wrap.append(node('h3','Câu '+(i+1)+' ('+number(q.pointsCents/100)+' điểm)'));
      if(q.type==='mcq'){wrap.append(node('p',q.answer+' · '+q.answerText,'key-answer'));if(q.explanation)wrap.append(node('p',q.explanation));if(q.fixedOrder)wrap.append(node('p','Giữ nguyên thứ tự phương án vì phát hiện tham chiếu vị trí/nhãn.','note'));}
      else if(q.type==='tf'){for(const statement of q.statements){wrap.append(node('p',statement.label+') '+(statement.answer?'Đúng':'Sai'),'key-answer'));if(statement.explanation)wrap.append(node('p',statement.explanation));}}
      else{if(q.answer)wrap.append(node('p',q.answer,'key-answer'));if(q.rubric.length){const ul=node('ul',null,'rubric');for(const p of q.rubric)ul.append(node('li',p));wrap.append(ul);}if(q.explanation)wrap.append(node('p',q.explanation));}
      wrap.append(node('p',q.lessonTitle+' · '+levels[q.level]+' · Mã nguồn: '+q.id,'q-meta'),node('p','Nguồn: '+q.source,'q-meta'));t.append(wrap);
    }
  }
  function renderVariant(){
    if(!generation)return;
    const v=generation.variants.find(x=>x.code===el.variantSelect.value)||generation.variants[0];
    renderMatrix(v);renderExam(v);renderKey(v);
  }
  function showResults() {
    el.variantSelect.replaceChildren(...generation.variants.map(x=>option(x.code,x.code)));
    el.generatedMeta.textContent=generation.variants.length+' mã đề · '+generation.requested+' câu/nhóm mỗi mã · Hạt giống '+generation.seed+' · Phiên bản kho '+String(bank.catalog.dataVersion||'chưa gán')+(generation.mode==='same'?' · Cùng câu hỏi, đảo thứ tự trong từng dòng.':' · Rút độc lập; không bảo đảm các mã đề không trùng câu.');
    el.output.hidden=false;renderVariant();el.output.scrollIntoView({behavior:'smooth',block:'start'});
  }
  const preset=(type,count,points,level='all')=>({scope:'all',type,count,points,level});
  el.grade.addEventListener('change',loadGrade);el.track.addEventListener('change',applyScope);el.semester.addEventListener('change',applyScope);
  el.addRow.addEventListener('click',()=>addRow());
  el.preset10.addEventListener('click',()=>replaceRows([preset('mcq',10,1)]));
  el.presetGrad.addEventListener('click',()=>replaceRows([preset('mcq',24,.25),preset('tf',4,1)]));
  el.presetRatio.addEventListener('click',()=>replaceRows([preset('mcq',4,1,'NB'),preset('mcq',3,1,'TH'),preset('mcq',2,1,'VD'),preset('mcq',1,1,'VDC')]));
  for(const k of ['seed','variantCount','variantMode','shuffle'])el[k].addEventListener('input',changed);
  el.newSeed.addEventListener('click',()=>{randomSeed();changed();});
  el.generate.addEventListener('click',()=>runCheck(true));el.check.addEventListener('click',()=>runCheck(false));
  el.variantSelect.addEventListener('change',renderVariant);
  for(const [k,value] of [['printExam','exam'],['printKey','key'],['printMatrix','matrix']])el[k].addEventListener('click',()=>{if(generation){document.body.dataset.print=value;window.print();}});
  window.addEventListener('afterprint',()=>{delete document.body.dataset.print;});
  window.addEventListener('beforeprint',()=>{if(generation&&!document.body.dataset.print)document.body.dataset.print='exam';});
  const grade=new URLSearchParams(location.search).get('grade');if(M.GRADES.includes(grade))el.grade.value=grade;
  randomSeed();loadGrade();
})();
