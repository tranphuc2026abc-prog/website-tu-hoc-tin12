'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const M=require('../assets/js/matrix-core.js');
const lid='ICT10_B01',lid2='ICT10_B02',lid3='ICT10_B03';
function catalog(){return{grade:10,topics:['A','B'],lessons:[{id:lid,n:1,title:'Test',topic:0,semesters:['HK1','HK2'],periodsByTrack:{ICT:[34,37],CS:[1,2]}},{id:lid2,n:2,title:'Other',topic:1,semesters:['HK2'],periodsByTrack:{ICT:[40,41]}},{id:lid3,n:3,title:'Third',topic:1,semesters:['HK1'],periodsByTrack:{CS:[10,11]}}],qfiles:[lid,lid2,lid3],curriculum:{year:'2026-2027',tracks:{ICT:{lessons:[lid,lid2],periods:{[lid]:[34,37],[lid2]:[40,41]}},CS:{lessons:[lid,lid3],periods:{[lid]:[1,2],[lid3]:[10,11]}}}}};}
const opts=['A','B','C','D'].map((k,i)=>({k,x:'Choice '+i}));
const mc=(id,lesson,level='NB',extra={})=>({id,lesson,type:'mcq',q:'Question '+id,opts,ans:'C',src:'Source '+id,st:'ok',level,...extra});
const tf=(id,lesson,extra={})=>({id,lesson,type:'tf',q:'Statements '+id,st:'ok',src:'Source',sts:'abcd'.split('').map((k,i)=>({k,x:'Statement '+i,a:i%2===0,e:'Explanation '+i})),...extra});
const essay=(id,lesson,extra={})=>({id,lesson,type:'essay',q:'Explain '+id,st:'ok',src:'Source',hint:'Model answer',pts:['Rubric'],...extra});
const row=(scope='all',type='mcq',level='all',count=1,points=1)=>({scope,type,level,count,points});
const C=()=>catalog();
const bank=(extra={})=>M.prepare(C(),{[lid]:[mc('a',lid),mc('b',lid,'TH')],[lid2]:[mc('c',lid2,'VD'),tf('tf',lid2),essay('e',lid2)],[lid3]:[mc('d',lid3,'VDC')],...extra},10);
const gen=(b,rows,config={})=>M.generate(b.items,rows,{seed:'test',variants:2,shuffleChoices:true,...config});
test('catalog wrapper strictly parsed; cross-grade IDs and code execution rejected',()=>{
  const c=M.parseCatalog('(window.T=window.T||{L:{},Q:{}}).cat='+JSON.stringify(C())+';',10);
  assert.equal(c.lessons.length,3);
  assert.throws(()=>M.parseCatalog('(window.T=window.T||{L:{},Q:{}}).cat='+JSON.stringify(C())+';alert(1)',10));
  assert.throws(()=>M.parseCatalog('(window.T=window.T||{L:{},Q:{}}).cat='+JSON.stringify(C())+';',11));
  assert.throws(()=>M.parseQuestions('(window.T=window.T||{L:{},Q:{}}).Q["ICT10_B02"]=[];',lid,10));
  assert.deepEqual(M.parseQuestions('(window.T=window.T||{L:{},Q:{}}).Q["ICT10_B01"]=[];',lid,10),[]);
});
test('missing declared question file prevents generation',()=>assert.throws(()=>M.prepare(C(),{[lid]:[]},10),/Chưa tải đủ/));
test('rejects unreleased, malformed, answerless, no-source, duplicate, all known template classes',()=>{
  const oldTemplate=mc('t1',lid,'NB',{q:'Câu hỏi trắc nghiệm gốc 1 về AI',opts:[{k:'A',x:'Phương án nhiễu 1'},...opts.slice(1)]});
  const addTemplate=mc('t2',lid,'NB',{q:'Câu hỏi 1 bổ sung (Nhận biết): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về AI',opts:opts.map(o=>({k:o.k,x:'Phương án '+o.k+' nhiễu 1'}))});
  const good=mc('good',lid);
  const input=[good,{...good},{...good,id:'dupe-content'},mc('DRAFT-1',lid),mc('wrong',lid,'NB',{st:'draft'}),mc('pending',lid,'NB',{review_status:'pending-review'}),mc('bad',lid,'NB',{ans:'Z'}),mc('src',lid,'NB',{src:''}),essay('missing',lid,{hint:'',pts:[]}),oldTemplate,addTemplate,tf('t-bad',lid,{sts:[{k:'a',x:'Statement',a:true}]})];
  const b=M.prepare(C(),{[lid]:input,[lid2]:[],[lid3]:[]},10);
  assert.equal(b.items.length,1);assert.deepEqual({...b.excluded},{duplicate:2,notPublished:3,malformed:2,missingSource:1,missingAnswer:1,template:2});
});
test('no level inference, ambiguity or prototype injection; explicit recognized levels only',()=>{
  assert.equal(M.level({q:'Hãy vận dụng'}),'unknown');
  assert.equal(M.level({level:'Nhận biết'}),'NB');
  assert.equal(M.level({muc_do:'TH',kind:'Vận dụng'}),'unknown');
  assert.equal(M.level({kind:'Vận dụng cao'}),'VDC');
  assert.equal(M.level({level:'constructor'}),'unknown');
});
test('PPCT track membership and semester split; both semesters include split lesson',()=>{
  const b=bank();assert.equal(M.trackItems(b,'CS').length,3);
  assert.deepEqual(M.semesterLessons(b.catalog,10,'ICT','HK1').map(l=>l.id),[lid]);
  assert.deepEqual(M.semesterLessons(b.catalog,10,'ICT','HK2').map(l=>l.id),[lid,lid2]);
  assert.deepEqual(M.semesterLessons(b.catalog,10,'CS','HK2'),[]);
  assert.deepEqual(M.semesterLessons(b.catalog,10,'all','HK1').map(l=>l.id),[lid,lid3]);
  assert.deepEqual(M.scopeItems(b,'CS','HK1').map(x=>x.id||x.q.id),['a','b','d']);
  assert.throws(()=>M.trackItems(b,'invalid'));
});
test('overlapping rows are solved using matching; no repeated item in one code',()=>{
  const b=bank();
  const g=gen(b,[row('all','mcq','all',3,.5),row('lesson:'+lid,'mcq','NB',1,.5)]);
  assert.equal(g.ok,true); assert.equal(g.matched,4);
  for(const v of g.variants){assert.equal(v.questions.length,4);assert.equal(new Set(v.questions.map(q=>q.key)).size,4);assert.equal(v.questions.filter(q=>q.row===2)[0].id,'a');assert.equal(v.totalPointsCents,200);}
});
test('detects shared-capacity deficit even if each row alone has sufficient candidates',()=>{
  const b=bank();const g=gen(b,[row('lesson:'+lid,'mcq','all',2),row('all','mcq','NB',1)]);
  assert.equal(g.ok,false);assert.equal(g.matched,2);assert.equal(g.requested,3);assert.equal(g.diagnostics.every(d=>d.available>=d.requested),true);
  assert.equal(M.generate(b.items,[row('all','tf','VDC')],{seed:'x'}).ok,false);
});
test('exact 4:3:2:1 level ratio succeeds only when all four levels have enough',()=>{
  const qs=[];for(const [l,n] of [['NB',4],['TH',3],['VD',2],['VDC',1]])for(let i=0;i<n;i++)qs.push(mc(l+i,lid,l));
  const b=M.prepare(C(),{[lid]:qs,[lid2]:[],[lid3]:[]},10);
  const rows=[row('all','mcq','NB',4),row('all','mcq','TH',3),row('all','mcq','VD',2),row('all','mcq','VDC',1)];
  const g=gen(b,rows);assert.equal(g.ok,true);
  for(const v of g.variants)assert.deepEqual(v.questions.reduce((counts,q)=>({...counts,[q.level]:(counts[q.level]||0)+1}),{}),{NB:4,TH:3,VD:2,VDC:1});
  b.items=b.items.filter(q=>q.level!=='VDC');assert.equal(gen(b,rows).ok,false);
});
test('seeded deterministic variants and remapped MCQ answer labels still reference original answer',()=>{
  const b=bank(), rows=[row('all','mcq','all',3,.25)];
  const g=gen(b,rows,{variants:4});assert.deepEqual(g,gen(b,rows,{variants:4}));
  const originalSet=g.variants[0].questions.map(q=>q.key).sort();
  for(const v of g.variants){
    assert.deepEqual(v.questions.map(q=>q.key).sort(),originalSet);
    for(const q of v.questions){const src=b.items.find(x=>x.key===q.key).q;assert.equal(q.options.find(o=>o.label===q.answer).originalKey,src.ans);assert.equal(q.answerText,src.opts.find(o=>o.k===src.ans).x);}
  }
  const independent=gen(b,rows,{mode:'independent',variants:4});
  assert.ok(independent.variants.every(v=>new Set(v.questions.map(q=>q.key)).size===3));
});
test('preserves order in position-dependent choices, and honors manually disabled shuffle',()=>{
  const b=bank({[lid]:[mc('dep',lid,'NB',{opts:[...opts.slice(0,3),{k:'D',x:'Cả A và B'}]})]});
  for(const v of gen(b,[row('lesson:'+lid)]).variants){assert.equal(v.questions[0].fixedOrder,true);assert.deepEqual(v.questions[0].options.map(o=>o.originalKey),['A','B','C','D']);}
  const ordinary=bank();
  for(const v of gen(ordinary,[row('all','mcq','all',4)],{shuffleChoices:false}).variants)
    assert.ok(v.questions.every(q=>q.options.map(o=>o.originalKey).join('')==='ABCD'));
});
test('TF is a four-statement group, retained order and truth mapping; essays retain answer and rubric',()=>{
  const b=bank();const v=gen(b,[row('all','tf','all',1,1.5),row('all','essay','all',1,2)]).variants[0];
  assert.equal(v.questions.length,2);assert.equal(v.totalPointsCents,350);
  assert.deepEqual(v.questions[0].statements.map(x=>[x.label,x.answer]),[['a',true],['b',false],['c',true],['d',false]]);
  assert.deepEqual(v.questions[1].rubric,['Rubric']);assert.equal(v.questions[1].answer,'Model answer');
});
test('invalid quotas, variant counts and seed rejected',()=>{
  const b=bank();for(const bad of [row('all','mcq','all',0),row('all','mcq','all',1.2),row('bad'),row('all','mcq','all',151),row('all','mcq','all',1,-1),row('all','mcq','all',1,.001)])assert.throws(()=>gen(b,[bad]));
  assert.throws(()=>gen(b,[row()],{variants:11}));assert.throws(()=>gen(b,[row()],{seed:''}));assert.throws(()=>gen(b,Array(31).fill(row())));
});
test('current built catalogs: all source question files load, no known templates, exact available matrix checks',()=>{
  const data=process.env.PKS_DATA_ROOT||path.join(__dirname,'..','data');
  for(const grade of [10,11,12]){
    const c=M.parseCatalog(fs.readFileSync(path.join(data,'catalog'+(grade===12?'':'-'+grade)+'.js'),'utf8'),grade);
    const banks=Object.fromEntries(c.qfiles.map(id=>[id,M.parseQuestions(fs.readFileSync(path.join(data,'questions',id+'.js'),'utf8'),id,grade)]));
    assert.ok(Object.values(banks).flat().every(q=>!M.template(q)));
    const b=M.prepare(c,banks,grade);assert.ok(b.items.length>=28);
    const g=gen(b,[row('all','mcq','all',24,.25),row('all','tf','all',4,1)],{variants:4});
    assert.equal(g.ok,true);
    for(const v of g.variants){assert.equal(v.totalPointsCents,1000);assert.equal(v.questions.filter(q=>q.type==='mcq').length,24);assert.equal(v.questions.filter(q=>q.type==='tf').length,4);assert.equal(new Set(v.questions.map(q=>q.key)).size,28);}
  }
});
