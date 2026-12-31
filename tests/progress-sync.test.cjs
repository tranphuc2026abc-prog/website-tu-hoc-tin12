'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const src=name=>fs.readFileSync(path.join(root,'assets/js',name),'utf8');
function storage(seed={}) {const m=new Map(Object.entries(seed));return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function context(grade=10,uid=null){
 const document={readyState:'loading',querySelector:()=>null,addEventListener:()=>{},dispatchEvent:()=>{},body:{}};
 const localStorage=storage(uid?{'tin12.supabase.session':JSON.stringify({user:{id:uid},access_token:'mock'})}:{});
 const ctx={document,localStorage,crypto:webcrypto,Event:class{},MutationObserver:class{observe(){}},console,location:{reload(){}},setTimeout:()=>1,clearTimeout:()=>{},fetch:async()=>{throw Error('No network in unit tests');}};
 ctx.window={TIN12_SUPABASE:{url:'https://mock.invalid',anonKey:'mock'},T:{cat:{grade,lessons:[]}},addEventListener:()=>{}};
 return vm.createContext(ctx);
}
function expose(c,file,keys) {
 const js=src(file);
 // Expose internal functions only inside the VM test; no production test API.
 vm.runInContext(js.replace(/\}\)\(\);\s*$/, 'globalThis.testApi={'+keys.join(',')+'};})();'),c);
 return c.testApi;
}
const plain=x=>JSON.parse(JSON.stringify(x));
const mkIds=(grade,n)=>Array.from({length:n},(_,i)=>'ICT'+grade+'_B'+String(i+1).padStart(2,'0'));
function catalog(grade,n) { // Real catalog used in CI; fixture decks used in isolated workspace.
  const file=path.join(root,'data',grade===12?'catalog.js':'catalog-'+grade+'.js');
  if(!fs.existsSync(file))return {lessons:mkIds(grade,n).map(id=>({id}))};
  const c={window:{}};vm.runInNewContext(fs.readFileSync(file,'utf8'),c);return c.window.T.cat;
}
test('account and grade keys are isolated',()=>{
 for(const g of [10,11,12]){
   const c=context(g),a=expose(c,'supabase-cloud.js',['progressKey','validLocal']);
   assert.equal(a.progressKey('alice'),'tin'+g+'.v1.user.alice');
   c.localStorage.setItem(a.progressKey('alice'),JSON.stringify({les:{a:{d:true}},hist:[]}));
   assert.equal(a.validLocal('alice').les.a.d,true);
   assert.deepEqual(plain(a.validLocal('bob').les),{});
 }
});
test('opening a lesson on an unsynced device never replaces real remote completion; other grades excluded',()=>{
 const c=context(10),a=expose(c,'supabase-cloud.js',['planProgress']);
 const local={les:{ICT10_B01:{o:1000,s:[]},ICT11_B01:{o:1000,s:[],d:true}}};
 const remote=[{lesson_id:'ICT10_B01',status:'done',section_progress:Array(7).fill(true),last_accessed_at:new Date(500).toISOString(),updated_at:new Date(600).toISOString()},
 {lesson_id:'ICT11_B02',status:'done',last_accessed_at:new Date(600).toISOString()}];
 const r=a.planProgress('alice',local,remote,new Set(['ICT10_B01']));
 assert.equal(local.les.ICT10_B01.d,true);assert.equal(local.les.ICT11_B02,undefined);
 assert.equal(r.writes.length,0);assert.equal(local.les.ICT11_B01.d,true);
});
test('newer explicit local mutations are queued with expected server revision',()=>{
 const a=expose(context(11),'supabase-cloud.js',['planProgress']);
 const local={les:{ICT11_B03:{o:2000,s:[0,0],d:false,changed:true}}};
 const remote=[{lesson_id:'ICT11_B03',status:'done',updated_at:new Date(1100).toISOString(),last_accessed_at:new Date(1000).toISOString()}];
 const plan=a.planProgress('alice',local,remote,new Set(['ICT11_B03']));
 assert.equal(plan.writes.length,1);assert.equal(plan.writes[0].row.status,'doing');assert.equal(plan.writes[0].expected.updated_at,remote[0].updated_at);
});
test('server compare-and-set prevents silent concurrent overwrite and retry inserts ignore duplicates',async()=>{
 const c=context(12,'alice'),a=expose(c,'supabase-cloud.js',['writeProgress']);
 const requests=[];c.fetch=async(url,options)=>{requests.push({url,options});return {status:200,ok:true,text:async()=>requests.length===1?'[]':'[{"lesson_id":"ICT12_B02"}]'};};
 const row={user_id:'alice',lesson_id:'ICT12_B01'};
 const r=await a.writeProgress([{row,expected:{updated_at:new Date(1000).toISOString()}},{row:{...row,lesson_id:'ICT12_B02'}}]);
 assert.equal(r.conflicts,1);assert.equal(r.uploaded,1);assert.equal(requests[0].options.method,'PATCH');assert.match(requests[0].url,/updated_at=eq\./);
 assert.match(requests[1].options.headers.Prefer,/ignore-duplicates/);
 c.localStorage.setItem('tin12.supabase.session',JSON.stringify({user:{id:'bob'}}));
 await assert.rejects(a.writeProgress([{row}]),/đã thay đổi/);
 assert.equal(requests.length,2);
});
test('attempt history uploads and downloads current grade only, preserves ID, and avoids duplicate retry records',()=>{
 const a=expose(context(10),'supabase-cloud.js',['planAttempts']);
 const local={hist:[{t:100,title:'Bài thử',n:5,sc:4,type:'practice'}]};
 const remote=[{client_attempt_id:'00000000-0000-4000-8000-000000000001',scope:'[PKS:G10] Trước đó',score:8,question_count:10,attempt_type:'exam',completed_at:new Date(50).toISOString()},
 {client_attempt_id:'00000000-0000-4000-8000-000000000002',scope:'[PKS:G11] Lớp khác',score:7,completed_at:new Date(100).toISOString()},
 {client_attempt_id:'00000000-0000-4000-8000-000000000003',scope:'Đề cũ',score:10,completed_at:new Date(100).toISOString()}];
 const first=a.planAttempts('alice',local,remote,10);
 assert.equal(first.length,1);assert.equal(first[0].scope,'[PKS:G10] Bài thử');assert.equal(first[0].attempt_type,'practice');
 assert.equal(local.hist.length,2);const id=first[0].client_attempt_id;
 const retry=a.planAttempts('alice',local,remote,10);
 assert.equal(retry[0].client_attempt_id,id);
 assert.equal(a.planAttempts('alice',local,[...remote,{client_attempt_id:id,scope:'[PKS:G10] Bài thử'}],10).length,0);
 assert.equal(local.hist.length,2);
});
test('dashboard uses actual 34/31/28 catalogs; unique in-scope lessons only',()=>{
 const a=expose(context(),'teacher-dashboard.js',['catalogIds','summarize','classGrade']);
 const scopes=new Map([[10,a.catalogIds(catalog(10,34),10)],[11,a.catalogIds(catalog(11,31),11)],[12,a.catalogIds(catalog(12,28),12)]]);
 for(const [g,n] of [[10,34],[11,31],[12,28]]){
   const student={id:'alice',class_name:g+'A1'};
   const rows=[...scopes.get(g)].map(lesson_id=>({user_id:student.id,lesson_id,status:'done'}));
   rows.push(rows[0],{user_id:'bob',lesson_id:[...scopes.get(g)][0],status:'done'},{user_id:'alice',lesson_id:'ICT'+g+'_B99',status:'done'});
   const result=a.summarize(student,rows,[],scopes);
   assert.equal(result.total,n);assert.equal(result.done,n);assert.equal(result.pct,100);
 }
 assert.equal(a.summarize({id:'x',class_name:'Chưa rõ'},[],[],scopes).pct,null);
 assert.equal(a.classGrade('Khối 11A'),11);
});
test('teacher progress uses explicit class track and excludes out-of-track lessons',()=>{
 const a=expose(context(),'teacher-dashboard.js',['summarize']);
 const scopes=new Map([[10,new Set(['ICT10_B01','ICT10_B03','ICT10_B12'])],['10:ICT',new Set(['ICT10_B01','ICT10_B12'])],['10:CS',new Set(['ICT10_B01','ICT10_B03'])]]);
 const student={id:'alice',class_name:'Lop khong suy dien'};const rows=[{user_id:'alice',lesson_id:'ICT10_B03',status:'done'},{user_id:'alice',lesson_id:'ICT10_B01',status:'done'}];
 const ict=a.summarize(student,rows,[],scopes,new Map([[student.class_name,{grade:10,track:'ICT'}]]));assert.equal(ict.total,2);assert.equal(ict.done,1);assert.equal(ict.pct,50);
 const cs=a.summarize(student,rows,[],scopes,new Map([[student.class_name,{grade:10,track:'CS'}]]));assert.equal(cs.total,2);assert.equal(cs.done,2);assert.equal(cs.pct,100);
 assert.equal(a.summarize({id:'alice',class_name:'10A'},rows,[],scopes,new Map()).pct,null);
});
test('CSV export neutralizes formula injection and quotes values',()=>{
 const a=expose(context(),'teacher-dashboard.js',['csvCell']);
 for(const x of ['=1+1',' +cmd','-2','@SUM(1)','\tname','\rname','\nname'])assert.match(a.csvCell(x),/^"'/);
 assert.equal(a.csvCell('Họ "Tên"'),'"Họ ""Tên"""');
});
test('backup history uses safe interpolation and grade validation',()=>{
 const js=src('app.js');
 assert.match(js,/\$\{esc\(h\.n\)\}/);
 assert.match(js,/\$\{esc\(h\.sc\)\}/);
 assert.match(js,/Number\(j\.grade \|\| 12\) !== \(C\.grade \|\| 12\)/);
 assert.match(js,/if\(!L\(S\.last\)\)S\.last=null/);
});

test('authenticated API rejects an old-account response if account changes while body is read', async () => {
  const c=context(12,'alice'),a=expose(c,'supabase-cloud.js',['api']);
  // fetch() resolves when headers are available, before the body has finished.
  // Simulate sign-out/account switch in another tab during that second await.
  let reads=0;
  c.fetch=async()=>({
    status:200,ok:true,
    text:async()=>{
      reads++;
      c.localStorage.setItem('tin12.supabase.session',JSON.stringify({user:{id:'bob'},access_token:'mock-bob'}));
      return JSON.stringify([{display_name:'old account fixture'}]);
    }
  });
  await assert.rejects(a.api('/rest/v1/profiles?select=display_name'),/Tài khoản đã thay đổi/);
  assert.equal(reads,1);
});

test('authenticated API still returns a complete response when account remains the same', async () => {
  const c=context(12,'alice'),a=expose(c,'supabase-cloud.js',['api']);
  c.fetch=async()=>({status:200,ok:true,text:async()=>JSON.stringify([{display_name:'fixture'}])});
  assert.deepEqual(plain(await a.api('/rest/v1/profiles?select=display_name')),[{display_name:'fixture'}]);
});
