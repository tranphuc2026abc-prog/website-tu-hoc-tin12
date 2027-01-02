import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {STAGING_ORIGIN,PRODUCTION_REF,endpoint,makeEndpoint,assertAllowedOrigin,adminUsers,distinctKeys,loopbackStatus,runAcceptance} from './test_supabase_hosted.mjs';

test('hosted probe only reaches hard-coded staging Auth/REST/Edge endpoints',()=>{
 assert.equal(endpoint('/auth/v1/token').origin,STAGING_ORIGIN);
 assert.equal(endpoint('/functions/v1/create-student-account').href,STAGING_ORIGIN+'/functions/v1/create-student-account');
 for(const p of ['https://'+PRODUCTION_REF+'.supabase.co/auth/v1/users','//'+PRODUCTION_REF+'.supabase.co/auth/v1/users','/\\'+PRODUCTION_REF+'.supabase.co/auth/v1/users','/auth/v1/../../dashboard','/rest/v1/%2e%2e/x/'+PRODUCTION_REF,'/storage/v1/files','/pg/query','auth/v1/token',42])assert.throws(()=>endpoint(p),undefined,String(p));
});

test('production and decorated origins are refused; loopback only in rehearsal',()=>{
 for(const o of ['https://'+PRODUCTION_REF+'.supabase.co','https://user:pw@jqfutmmnajwhketdbkzo.supabase.co','https://jqfutmmnajwhketdbkzo.supabase.co/rest','https://evil.example/?x='+STAGING_ORIGIN,'http://jqfutmmnajwhketdbkzo.supabase.co','http://127.0.0.1:54321'])assert.throws(()=>assertAllowedOrigin(o),undefined,o);
 assert.equal(assertAllowedOrigin('http://127.0.0.1:54321',{allowLoopback:true}),'http://127.0.0.1:54321');
 for(const o of ['http://127.0.0.1:5432','http://10.0.0.5:54321','https://'+PRODUCTION_REF+'.supabase.co'])assert.throws(()=>assertAllowedOrigin(o,{allowLoopback:true}),undefined,o);
 assert.equal(makeEndpoint('http://localhost:54321',{allowLoopback:true})('/rest/v1/profiles').origin,'http://localhost:54321');
});

test('unknown Auth list shape fails closed instead of assuming empty',()=>{
 assert.deepEqual(adminUsers({users:[]}),[]);
 assert.throws(()=>adminUsers({}));assert.throws(()=>adminUsers({users:[null]}));assert.throws(()=>adminUsers(null));
});

test('keys must be present, distinct and not swapped',()=>{
 for(const [a,b] of [['',''],['k','k'],[undefined,'s'],['sb_secret_x','sb_publishable_y'],['a','sb_publishable_y']])assert.throws(()=>distinctKeys(a,b));
 assert.deepEqual(distinctKeys('sb_publishable_a','sb_secret_b'),{anon:'sb_publishable_a',admin:'sb_secret_b'});
});

test('rehearsal status must be loopback, never hosted staging or production',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pks-guard-'));
 const write=url=>{const f=path.join(dir,'s.json');fs.writeFileSync(f,JSON.stringify({API_URL:url,ANON_KEY:'a',SERVICE_ROLE_KEY:'b'}));return f;};
 try{
  assert.equal(loopbackStatus(write('http://127.0.0.1:54321')).origin,'http://127.0.0.1:54321');
  assert.throws(()=>loopbackStatus(write(STAGING_ORIGIN)));
  assert.throws(()=>loopbackStatus(write('https://'+PRODUCTION_REF+'.supabase.co')));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('non-empty Auth refuses before any write',async()=>{
 const seen=[];const realFetch=globalThis.fetch;
 globalThis.fetch=async(url,init={})=>{seen.push([(init.method||'GET'),String(url)]);return new Response(JSON.stringify({users:[{id:'00000000-0000-4000-8000-000000000001',email:'x@example.test'}]}),{status:200});};
 try{
  await assert.rejects(runAcceptance({origin:STAGING_ORIGIN,anon:'sb_publishable_a',admin:'sb_secret_b',edge:true,log:()=>{}}),/Auth is not empty.*No writes made/);
  assert.deepEqual(seen.map(x=>x[0]),['GET']);
  assert.ok(seen.every(x=>x[1].startsWith(STAGING_ORIGIN+'/auth/v1/admin/users')));
 }finally{globalThis.fetch=realFetch;}
});

test('a failing scenario still cleans up exactly its own synthetic accounts',async()=>{
 const calls=[];const realFetch=globalThis.fetch;let users=[];let n=0;
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(String(url));const method=init.method||'GET';calls.push(method+' '+u.pathname);
  const body=init.body?JSON.parse(init.body):null;
  if(u.pathname==='/auth/v1/admin/users'&&method==='GET')return new Response(JSON.stringify({users}),{status:200});
  if(u.pathname==='/auth/v1/admin/users'&&method==='POST'){const id='00000000-0000-4000-8000-00000000000'+(++n);users.push({id,email:body.email});return new Response(JSON.stringify({id}),{status:200});}
  if(u.pathname.startsWith('/auth/v1/admin/users/')&&method==='DELETE'){const id=u.pathname.split('/').pop();users=users.filter(x=>x.id!==id);return new Response('{}',{status:200});}
  if(u.pathname==='/rest/v1/profiles'&&method==='GET'&&u.searchParams.get('select')==='id,role'){const id=u.searchParams.get('id').slice(3);return new Response(JSON.stringify([{id,role:'teacher'}]),{status:200});}
  if(method==='GET')return new Response('[]',{status:200});
  return new Response(null,{status:204});
 };
 try{
  // The bootstrap trigger "elevates" to teacher in this fake, so the scenario must fail and then clean up.
  await assert.rejects(runAcceptance({origin:STAGING_ORIGIN,anon:'sb_publishable_a',admin:'sb_secret_b',edge:true,log:()=>{}}),/must not elevate role/);
  assert.equal(users.length,0);
  assert.equal(calls.filter(c=>c.startsWith('DELETE /auth/v1/admin/users/')).length,1);
 }finally{globalThis.fetch=realFetch;}
});
