// Hosted staging acceptance probe for Auth, PostgREST/RLS and the deployed Edge function.
// Synthetic fixtures only. No production URL, no real pupil data, no secret is ever printed.
//
// Modes
//   node tests/test_supabase_hosted.mjs             hosted staging (jqfutmmnajwhketdbkzo) with keys from
//                                                    the protected GitHub environment pks-hosted-staging
//   node tests/test_supabase_hosted.mjs --rehearsal  same scenarios against a disposable loopback Supabase
//                                                    (status JSON from PKS_SUPABASE_STATUS); Edge is NOT RUN
// A rehearsal never counts as hosted acceptance; it only proves the probe and its cleanup are correct.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const STAGING_REF='jqfutmmnajwhketdbkzo';
export const STAGING_ORIGIN='https://'+STAGING_REF+'.supabase.co';
export const PRODUCTION_REF='ggtguqqfbkneawwnbqhh';
const LOOPBACK_ORIGINS=new Set(['http://127.0.0.1:54321','http://localhost:54321']);
const API_PREFIXES=['/auth/v1/','/rest/v1/','/functions/v1/'];
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function assertAllowedOrigin(origin,{allowLoopback=false}={}){
 if(typeof origin!=='string'||origin.includes(PRODUCTION_REF))throw Error('Refusing non-staging Supabase origin');
 const url=new URL(origin);
 if(url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Refusing decorated Supabase origin');
 if(url.origin===STAGING_ORIGIN)return url.origin;
 if(allowLoopback&&LOOPBACK_ORIGINS.has(url.origin))return url.origin;
 throw Error('Refusing non-staging Supabase origin');
}

export function makeEndpoint(origin,options){
 const base=assertAllowedOrigin(origin,options);
 return path=>{
  if(typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||path.includes('\\')||path.includes(PRODUCTION_REF))throw Error('Invalid staging path');
  const url=new URL(path,base);
  if(url.origin!==base||url.pathname.split('/').includes('..')||!API_PREFIXES.some(p=>url.pathname.startsWith(p)))throw Error('Invalid staging endpoint');
  return url;
 };
}
export const endpoint=makeEndpoint(STAGING_ORIGIN);

export function adminUsers(value){
 if(!Array.isArray(value?.users))throw Error('Unexpected Auth users response');
 if(value.users.some(x=>!x||typeof x.id!=='string'||typeof x.email!=='string'))throw Error('Unexpected Auth row');
 return value.users;
}

export function distinctKeys(anon,admin){
 if(typeof anon!=='string'||typeof admin!=='string'||!anon||!admin||anon===admin)throw Error('Require distinct staging keys in the protected GitHub environment.');
 if(anon.startsWith('sb_secret_')||admin.startsWith('sb_publishable_'))throw Error('Staging keys are swapped.');
 return {anon,admin};
}

const eq=v=>encodeURIComponent('eq.'+v);

export async function runAcceptance({origin,anon,admin,edge,allowLoopback=false,log=console.log}){
 const to=makeEndpoint(origin,{allowLoopback});
 distinctKeys(anon,admin);
 const suffix=randomUUID().replaceAll('-','').slice(0,12),password='Stage-only-'+randomUUID()+'!';
 const classes=['PKS-SYN-'+suffix+'-A','PKS-SYN-'+suffix+'-B'];
 const names=['ta','tb','sa','sb'];
 const emailOf=name=>'pks-'+name+'-'+suffix+'@example.test';
 const emails=new Set(names.map(emailOf));
 const userHeaders=token=>({apikey:anon,...(token?{Authorization:'Bearer '+token}:anon.startsWith('sb_publishable_')?{}:{Authorization:'Bearer '+anon}),'Content-Type':'application/json'});
 const adminHeaders={apikey:admin,...(admin.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+admin}),'Content-Type':'application/json'};
 const call=async(path,{method='GET',h=userHeaders(),body}={})=>{
  const r=await fetch(to(path),{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000),redirect:'error'});
  let data=null;const raw=await r.text();try{data=raw?JSON.parse(raw):null;}catch{data=null;}
  return {status:r.status,ok:r.ok,data};
 };
 // Labels and HTTP status only: never echo bodies, tokens, keys or passwords.
 const ok=(r,label)=>{assert.ok(r.ok,label+' failed (HTTP '+r.status+')');return r.data;};
 const denied=(r,label,expected=[400,401,403,409,422])=>{assert.ok(expected.includes(r.status),label+': expected rejection, got HTTP '+r.status);};
 const adminRest=(table,method,filter='',body)=>call('/rest/v1/'+table+(filter?'?'+filter:''),{method,h:adminHeaders,body});
 const rest=(table,token,filter='',method='GET',body)=>call('/rest/v1/'+table+(filter?'?'+filter:''),{method,h:userHeaders(token),body});
 const list=async()=>adminUsers(ok(await call('/auth/v1/admin/users?page=1&per_page=50',{h:adminHeaders}),'list Auth users'));
 const ids={};
 const results=[];
 const pass=name=>{results.push(name);log('PASS '+name);};
 async function login(name,pwd=password){
  const data=ok(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email:emailOf(name),password:pwd}}),'Auth password login '+name);
  assert.equal(data?.user?.id,ids[name],'login returned another account');assert.ok(data.access_token&&data.refresh_token,'login returned no session');return data;
 }

 // The dedicated staging project must hold no accounts; refuse to write otherwise.
 const before=await list();
 if(before.length!==0)throw Error('Refusing acceptance: Auth is not empty ('+before.length+' accounts). No writes made.');

 let failure=null;
 try{
  for(const name of names){
   const data=ok(await call('/auth/v1/admin/users',{method:'POST',h:adminHeaders,body:{email:emailOf(name),password,email_confirm:true,user_metadata:{display_name:'SYNTHETIC '+name,role:'teacher'}}}),'create synthetic Auth user');
   const id=data?.id||data?.user?.id;assert.ok(UUID.test(id||''),'Auth returned no user id');ids[name]=id;
   assert.deepEqual(ok(await adminRest('profiles','GET','id='+eq(id)+'&select=id,role'),'profile bootstrap'),[{id,role:'student'}],'self-declared teacher metadata must not elevate role');
   ok(await adminRest('profiles','PATCH','id='+eq(id),{role:name.startsWith('t')?'teacher':'student',class_name:name.startsWith('s')?classes[name.endsWith('a')?0:1]:null}),'configure synthetic profile');
  }
  ok(await adminRest('teacher_classes','POST','',[{teacher_id:ids.ta,class_name:classes[0]},{teacher_id:ids.tb,class_name:classes[1]}]),'configure synthetic rosters');
  ok(await adminRest('class_course_settings','POST','',[{class_name:classes[0],grade:10,track:'ICT'},{class_name:classes[1],grade:10,track:'CS'}]),'configure synthetic class tracks');
  const sessions={};for(const n of names)sessions[n]=await login(n);
  const t=n=>sessions[n].access_token;
  pass('Auth admin provisioning, metadata trigger stays student, password login for 4 synthetic users');

  denied(await rest('profiles',null,'select=id'),'anonymous profile read');
  denied(await rest('profiles','invalid.jwt.token','select=id'),'malformed JWT');
  assert.deepEqual(ok(await rest('profiles',t('sa'),'select=id'),'student own profile'),[{id:ids.sa}]);
  assert.deepEqual(ok(await rest('profiles',t('ta'),'select=id&role=eq.student'),'teacher roster'),[{id:ids.sa}]);
  assert.deepEqual(ok(await rest('profiles',t('tb'),'select=id&role=eq.student'),'other teacher roster'),[{id:ids.sb}]);
  denied(await rest('profiles',t('sa'),'id='+eq(ids.sa),'PATCH',{role:'teacher'}),'role escalation');
  denied(await rest('profiles',t('sa'),'id='+eq(ids.sa),'PATCH',{class_name:classes[1]}),'class escalation');
  assert.deepEqual(ok(await adminRest('profiles','GET','id='+eq(ids.sa)+'&select=role,class_name'),'post-escalation profile'),[{role:'student',class_name:classes[0]}],'escalation attempt changed the profile');
  assert.deepEqual(ok(await rest('class_course_settings',t('sa'),'select=class_name,track'),'student class setting'),[{class_name:classes[0],track:'ICT'}]);
  assert.deepEqual(ok(await rest('class_course_settings',t('tb'),'select=class_name,track'),'teacher class setting'),[{class_name:classes[1],track:'CS'}]);
  denied(await rest('class_course_settings',t('ta'),'','POST',{class_name:'PKS-SYN-'+suffix+'-X',grade:10,track:'ICT'}),'teacher self-creates class setting');
  denied(await rest('teacher_classes',t('ta'),'','POST',{teacher_id:ids.ta,class_name:classes[1]}),'teacher self-assigns another class');
  pass('PostgREST/RLS rejects anonymous and malformed JWT, isolates classes, blocks role/class/roster escalation');

  ok(await rest('lesson_progress',t('sa'),'','POST',{user_id:ids.sa,lesson_id:'ICT10_B12',status:'done'}),'student writes own progress');
  denied(await rest('lesson_progress',t('sb'),'','POST',{user_id:ids.sa,lesson_id:'ICT10_B13',status:'done'}),'student forges another student progress');
  assert.deepEqual(ok(await rest('lesson_progress',t('sb'),'select=user_id'),'other student progress'),[]);
  assert.deepEqual(ok(await rest('lesson_progress',t('tb'),'select=user_id'),'other teacher progress'),[]);
  assert.deepEqual(ok(await rest('lesson_progress',t('ta'),'select=user_id,lesson_id'),'own teacher progress'),[{user_id:ids.sa,lesson_id:'ICT10_B12'}]);
  assert.deepEqual(ok(await rest('quiz_attempts',t('sb'),'select=id'),'other student attempts'),[]);
  pass('progress and attempts are private to the learner and the assigned teacher');

  const refreshed=ok(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:sessions.ta.refresh_token}}),'refresh Auth token');
  assert.equal(refreshed?.user?.id,ids.ta,'refresh returned another account');
  const temp=await login('sb');
  ok(await call('/auth/v1/logout?scope=local',{method:'POST',h:userHeaders(temp.access_token)}),'logout');
  denied(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:temp.refresh_token}}),'refresh after logout');
  pass('refresh rotates the right account; logout revokes its refresh token');

  ok(await adminRest('teacher_classes','DELETE','teacher_id='+eq(ids.ta)),'revoke synthetic teacher class');
  assert.deepEqual(ok(await rest('lesson_progress',t('ta'),'select=user_id'),'progress after revocation'),[]);
  assert.deepEqual(ok(await rest('profiles',t('ta'),'select=id&role=eq.student'),'roster after revocation'),[]);
  assert.deepEqual(ok(await rest('class_course_settings',t('ta'),'select=class_name'),'class settings after revocation'),[]);
  pass('class revocation applies at once to a still-valid teacher JWT');

  if(edge){
   // Probe the deployed function itself, not an imported local handler.
   const reset='Stage-reset-'+randomUUID()+'!';
   const action={action:'reset_password',user_id:ids.sb,password:reset};
   const invoke=token=>call('/functions/v1/create-student-account',{method:'POST',h:userHeaders(token),body:action});
   const probe=await invoke(t('sa'));
   if(probe.status===404)throw Error('Edge function create-student-account is not deployed on staging (HTTP 404)');
   denied(probe,'student Edge reset',[401,403]);
   denied(await invoke(t('ta')),'revoked/cross-class teacher Edge reset',[401,403]);
   denied(await invoke(null),'anonymous Edge reset',[401,403]);
   const allowed=ok(await invoke(t('tb')),'own-class teacher Edge reset');
   assert.equal(allowed?.success,true,'Edge reset did not report success');assert.equal(allowed?.user_id,ids.sb,'Edge reset touched another account');
   assert.ok(!JSON.stringify(allowed).includes(reset),'Edge reset echoed the new password');
   await login('sb',reset);
   denied(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email:emailOf('sb'),password}}),'old password after reset');
   pass('deployed Edge function: student, anonymous and other-class teacher denied; own-class reset works');
  }else{
   log('NOT RUN Edge function (rehearsal has no deployed Edge runtime; not hosted acceptance)');
  }
 }catch(error){failure=error;}

 // Cleanup runs whatever happened above. It deletes only this run's exact synthetic emails and classes.
 let cleanupError=null;
 try{
  const synthetic=(await list()).filter(u=>emails.has(u.email));
  for(const user of synthetic){assert.ok(UUID.test(user.id));ok(await call('/auth/v1/admin/users/'+user.id,{method:'DELETE',h:adminHeaders}),'delete synthetic Auth user');}
  for(const cls of classes)ok(await adminRest('class_course_settings','DELETE','class_name='+eq(cls)),'delete synthetic class setting');
  assert.ok(!(await list()).some(u=>emails.has(u.email)),'synthetic accounts remain');
  const inList='in.('+classes.map(c=>'"'+c+'"').join(',')+')';
  assert.deepEqual(ok(await adminRest('class_course_settings','GET','class_name='+encodeURIComponent(inList)+'&select=class_name'),'verify class cleanup'),[]);
  assert.deepEqual(ok(await adminRest('teacher_classes','GET','class_name='+encodeURIComponent(inList)+'&select=class_name'),'verify roster cleanup'),[]);
  const idList=Object.values(ids);
  if(idList.length)assert.deepEqual(ok(await adminRest('profiles','GET','id='+encodeURIComponent('in.('+idList.join(',')+')')+'&select=id'),'verify profile cleanup'),[]);
  assert.equal((await list()).length,0,'Auth is not empty after cleanup');
  log('PASS exact synthetic fixture cleanup (Auth users back to 0)');
 }catch(error){cleanupError=error;}

 if(failure&&cleanupError)throw Error(failure.message+' | cleanup also failed: '+cleanupError.message);
 if(failure)throw failure;
 if(cleanupError)throw Error('Scenarios passed but cleanup failed: '+cleanupError.message);
 return results;
}

export function loopbackStatus(file){
 const cfg=JSON.parse(fs.readFileSync(file||'','utf8'));
 const origin=assertAllowedOrigin(cfg.API_URL||'',{allowLoopback:true});
 if(origin===STAGING_ORIGIN)throw Error('Rehearsal must not target hosted staging');
 return {origin,anon:cfg.ANON_KEY,admin:cfg.SERVICE_ROLE_KEY};
}

async function main(){
 const rehearsal=process.argv.includes('--rehearsal');
 if(rehearsal){
  const target=loopbackStatus(process.env.PKS_SUPABASE_STATUS);
  const done=await runAcceptance({...target,edge:false,allowLoopback:true});
  console.log('REHEARSAL PASS '+done.length+' scenario groups on disposable loopback Supabase; Edge NOT RUN; this is not hosted acceptance.');
  return;
 }
 const {anon,admin}=distinctKeys(process.env.PKS_STAGING_ANON_KEY,process.env.PKS_STAGING_SERVICE_ROLE_KEY);
 const done=await runAcceptance({origin:STAGING_ORIGIN,anon,admin,edge:true});
 console.log('HOSTED STAGING ACCEPTANCE PASS '+done.length+' scenario groups on '+STAGING_REF+' (Auth, PostgREST/RLS, Edge, cleanup). Not production, not release certification.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error('HOSTED STAGING FAILED: '+e.message);process.exitCode=1;});
