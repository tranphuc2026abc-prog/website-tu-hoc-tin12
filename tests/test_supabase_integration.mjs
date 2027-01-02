// Actual local Supabase Auth + PostgREST, with synthetic accounts only.
// Refuse all non-loopback endpoints. No production project, no browser service-role key.
import fs from 'node:fs';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {createStudentAccountHandler} from '../supabase/functions/create-student-account/handler.mjs';
const cfg=JSON.parse(fs.readFileSync(process.env.PKS_SUPABASE_STATUS||'', 'utf8'));
const u=new URL(cfg.API_URL||'');
if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.port!=='54321')throw Error('Refusing: local loopback Supabase port 54321 only');
const base=u.origin,anon=cfg.ANON_KEY,admin=cfg.SERVICE_ROLE_KEY;
if(!anon||!admin||anon===admin)throw Error('Missing local legacy keys');
const suffix=randomUUID().slice(0,8),pwd='Synthetic-'+randomUUID()+'!';
const clsA='TEST-'+suffix+'-ICT',clsB='TEST-'+suffix+'-CS';
const authHeaders=(token=anon)=>({apikey:anon,Authorization:'Bearer '+token,'Content-Type':'application/json'});
const adminHeaders={apikey:admin,Authorization:'Bearer '+admin,'Content-Type':'application/json'};
async function call(path,{method='GET',headers=authHeaders(),body}={}){
 if(!path.startsWith('/')||path.startsWith('//'))throw Error('Invalid local path');
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(30000)});let data=null;const raw=await r.text();try{data=raw?JSON.parse(raw):null;}catch{data=null;}return {status:r.status,ok:r.ok,data};
}
function ok(r,label){assert.ok(r.ok,`${label} failed (HTTP ${r.status}, code ${r.data?.code||'none'})`);return r.data;}
function denied(r,label){assert.ok([400,401,403,409,422].includes(r.status),`${label}: expected rejection, got HTTP ${r.status}`);}
const eq=v=>encodeURIComponent('eq.'+v);
async function create(name,role,cls){const email=`test-${name}-${suffix}@example.test`;const r=ok(await call('/auth/v1/admin/users',{method:'POST',headers:adminHeaders,body:{email,password:pwd,email_confirm:true,user_metadata:{display_name:'SYNTHETIC '+name,role:'teacher'}}}),'create fake Auth user');const id=r.id||r.user?.id;assert.ok(id);const initial=ok(await call('/rest/v1/profiles?id='+eq(id)+'&select=id,role',{headers:adminHeaders}),'profile trigger');assert.equal(initial[0]?.role,'student','metadata must not elevate role');ok(await call('/rest/v1/profiles?id='+eq(id),{method:'PATCH',headers:adminHeaders,body:{role,class_name:cls}}),'admin configure profile');return {email,id};}
async function login(user,password=pwd){const d=ok(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email:user.email,password}}),'real Auth login');assert.equal(d.user?.id,user.id);assert.ok(d.access_token&&d.refresh_token);return d;}
async function test(name,fn){await fn();console.log('PASS '+name);}
let ta,tb,sa,sb,sc,taToken,tbToken,saToken,sbToken,scToken,a,b;
const rest=(table,token,filter='',opts={})=>call('/rest/v1/'+table+(filter?'?'+filter:''),{...opts,headers:{...authHeaders(token),...(opts.headers||{})}});
const task=(cls,track,lesson)=>({class_name:cls,grade:10,track,lesson_id:lesson,title:'SYNTHETIC task',instructions:'TEST ONLY',due_at:new Date(Date.now()+86400000).toISOString()});
const add=(token,cls,track,lesson)=>rest('lesson_assignments',token,'',{method:'POST',headers:{Prefer:'return=representation'},body:task(cls,track,lesson)});
await test('Auth creates synthetic accounts with no privilege from user metadata',async()=>{
 [ta,tb,sa,sb,sc]=await Promise.all([create('ta','teacher',null),create('tb','teacher',null),create('sa','student',clsA),create('sb','student',clsB),create('sc','student',clsA)]);
 ok(await call('/rest/v1/teacher_classes',{method:'POST',headers:adminHeaders,body:[{teacher_id:ta.id,class_name:clsA},{teacher_id:tb.id,class_name:clsB}]}),'configure teacher roster');
 ok(await call('/rest/v1/class_course_settings',{method:'POST',headers:adminHeaders,body:[{class_name:clsA,grade:10,track:'ICT'},{class_name:clsB,grade:10,track:'CS'}]}),'configure fake class PPCT');
 [taToken,tbToken,saToken,sbToken,scToken]=(await Promise.all([ta,tb,sa,sb,sc].map(u=>login(u)))).map(x=>x.access_token);
});
await test('Actual JWT and PostgREST block anonymous and cross-class reads',async()=>{
 denied(await rest('profiles',anon,'select=id'),'anon profile');denied(await rest('profiles','malformed.jwt.token','select=id'),'invalid JWT');
 const p=ok(await rest('profiles',taToken,'select=id&role=eq.student'),'teacher roster');assert.deepEqual(new Set(p.map(x=>x.id)),new Set([sa.id,sc.id]));
 assert.deepEqual(ok(await rest('profiles',saToken,'select=id'),'own student profile').map(x=>x.id),[sa.id]);
 denied(await rest('profiles',saToken,'id='+eq(sa.id),{method:'PATCH',body:{role:'teacher'}}),'role elevation');
 denied(await rest('profiles',saToken,'id='+eq(sa.id),{method:'PATCH',body:{class_name:clsB}}),'class elevation');
 const cfg=ok(await rest('class_course_settings',taToken,'select=class_name,track'),'teacher scoped settings');assert.deepEqual(cfg,[{class_name:clsA,track:'ICT'}]);
});
await test('Task insert enforces teacher, class and real FK PPCT',async()=>{
 a=ok(await add(taToken,clsA,'ICT','ICT10_B12'),'own class task')[0];b=ok(await add(tbToken,clsB,'CS','ICT10_B03'),'other class task')[0];assert.equal(a.teacher_id,ta.id);
 denied(await add(taToken,clsB,'CS','ICT10_B03'),'teacher cross class');denied(await add(taToken,clsA,'ICT','ICT10_B03'),'wrong track lesson');denied(await add(saToken,clsA,'ICT','ICT10_B12'),'student assignment creation');
 assert.deepEqual(ok(await rest('lesson_assignments',saToken,'select=id'),'student class task').map(x=>x.id),[a.id]);
 assert.deepEqual(ok(await rest('lesson_assignments',sbToken,'select=id'),'student other task').map(x=>x.id),[b.id]);
});
await test('Learner self-report requires done, rejects cross-class and duplicates',async()=>{
 const submit=(token,id,extra={})=>rest('assignment_submissions',token,'',{method:'POST',headers:{Prefer:'return=representation'},body:{assignment_id:id,...extra}});
 denied(await submit(saToken,a.id),'unfinished');denied(await submit(saToken,b.id),'cross class');denied(await submit(saToken,a.id,{student_id:sc.id}),'forged student');
 ok(await rest('lesson_progress',saToken,'',{method:'POST',body:{user_id:sa.id,lesson_id:'ICT10_B12',status:'done'}}),'sync fake completion');
 const s=ok(await submit(saToken,a.id),'submit own')[0];assert.equal(s.student_id,sa.id);assert.ok(Math.abs(Date.now()-Date.parse(s.submitted_at))<120000);
 denied(await submit(saToken,a.id),'duplicate');denied(await submit(scToken,a.id,{submitted_at:'2000-01-01T00:00:00Z'}),'forged timestamp');
 assert.deepEqual(ok(await rest('assignment_submissions',taToken,'select=student_id'),'teacher report'),[{student_id:sa.id}]);
 assert.deepEqual(ok(await rest('assignment_submissions',tbToken,'select=student_id'),'other teacher report'),[]);assert.deepEqual(ok(await rest('assignment_submissions',scToken,'select=student_id'),'other student report'),[]);
});
await test('Cancellation preserves history and restricts new submissions',async()=>{
 const cancel=token=>rest('rpc/cancel_lesson_assignment',token,'',{method:'POST',body:{target_assignment:a.id}});
 assert.equal(ok(await cancel(tbToken),'non-owner cancel'),false);assert.equal(ok(await cancel(taToken),'owner cancel'),true);assert.equal(ok(await cancel(taToken),'repeat cancel'),false);
 ok(await rest('lesson_progress',scToken,'',{method:'POST',body:{user_id:sc.id,lesson_id:'ICT10_B12',status:'done'}}),'other fake completion');denied(await rest('assignment_submissions',scToken,'',{method:'POST',body:{assignment_id:a.id}}),'cancelled submit');
 assert.equal(ok(await rest('assignment_submissions',taToken,'select=student_id'),'retained report').length,1);
});
await test('Real Auth refresh and scoped account handler over live Auth/REST',async()=>{
 const loginA=await login(ta);const refreshed=ok(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:loginA.refresh_token}}),'refresh JWT');assert.equal(refreshed.user.id,ta.id);
 const handler=createStudentAccountHandler({getEnv:k=>({SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:admin,SUPABASE_ANON_KEY:anon}[k])});
 const invoke=(token,body)=>handler(new Request('http://127.0.0.1/handler',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}));
 const nextPwd='Synthetic-reset-'+randomUUID()+'!';const request={action:'reset_password',user_id:sb.id,password:nextPwd};assert.equal((await invoke(saToken,request)).status,403);assert.equal((await invoke(taToken,request)).status,403);
 const allowed=await invoke(tbToken,request);assert.equal(allowed.status,200);await login(sb,nextPwd);denied(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email:sb.email,password:pwd}}),'old password');
});
await test('Revoked teacher class loses reads immediately despite old valid JWT',async()=>{
 ok(await call('/rest/v1/teacher_classes?teacher_id='+eq(ta.id),{method:'DELETE',headers:adminHeaders}),'revoke fake teacher class');
 assert.deepEqual(ok(await rest('lesson_assignments',taToken,'select=id'),'revoked assignments'),[]);assert.deepEqual(ok(await rest('assignment_submissions',taToken,'select=student_id'),'revoked reports'),[]);assert.deepEqual(ok(await rest('lesson_assignments',saToken,'select=id'),'revoked teacher task for learner'),[]);
});
console.log('7 integration scenarios passed on actual loopback Supabase services. No production access.');
