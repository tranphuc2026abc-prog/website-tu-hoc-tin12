'use strict';
// Real PostgreSQL WASM engine (PGlite), synthetic accounts and auth.uid() shim.
// Not a Supabase gateway/JWT/Edge deployment or access to production.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.PGLITE||'@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const users={ta:'10000000-0000-4000-8000-000000000001',tb:'10000000-0000-4000-8000-000000000002',sa:'10000000-0000-4000-8000-000000000003',sb:'10000000-0000-4000-8000-000000000004'};
const attempts={a:'20000000-0000-4000-8000-000000000001',b:'20000000-0000-4000-8000-000000000002'};
test('RLS in isolated PostgreSQL engine with synthetic claims',async t=>{
 const db=new PGlite();
 try{
 await db.exec(`
 CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
 CREATE SCHEMA auth;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS \$\$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid \$\$;
 GRANT USAGE ON SCHEMA auth TO anon,authenticated;
 GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;
 `);
 const migrations=fs.readdirSync(path.join(root,'supabase/migrations')).filter(n=>n.endsWith('.sql')).sort();
 assert.deepEqual(migrations,['202610300001_initial_lms.sql','202610300002_optimize_rls_auth_uid.sql','20261101025918_add_student_code_and_birth_date.sql','202612270001_class_assignments.sql','202701010001_service_role_explicit_grants.sql']);
 for(const file of migrations){
  let sql=fs.readFileSync(path.join(root,'supabase/migrations',file),'utf8');
  // PGlite lacks extension pgcrypto; equivalent gen_random_uuid() exists in PG core.
  // Only this exact extension DDL is removed; all policies/grants/helpers/triggers unchanged.
  sql=sql.replace(/^create extension if not exists pgcrypto;\s*$/m,'');
  await db.exec(sql);
 }
 for(const [name,id] of Object.entries(users))await db.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES($1,$2,$3) ',[id,name+'@example.invalid',JSON.stringify({display_name:'TEST '+name,role:'teacher'})]);
 assert.deepEqual((await db.query('SELECT DISTINCT role FROM profiles')).rows,[{role:'student'}]);
 await db.query("UPDATE profiles SET role='teacher' WHERE id IN($1,$2)",[users.ta,users.tb]);
 await db.query("UPDATE profiles SET class_name='SYN-A',student_code='TEST-A' WHERE id=$1",[users.sa]);
 await db.query("UPDATE profiles SET class_name='SYN-B',student_code='TEST-B' WHERE id=$1",[users.sb]);
 await db.query("INSERT INTO teacher_classes(teacher_id,class_name) VALUES($1,'SYN-A'),($2,'SYN-B')",[users.ta,users.tb]);
 for(const [u,a] of [[users.sa,attempts.a],[users.sb,attempts.b]]){
  await db.query("INSERT INTO lesson_progress(user_id,lesson_id,status) VALUES($1,'ICT12_B01','doing')",[u]);
  await db.query("INSERT INTO quiz_attempts(id,user_id,client_attempt_id,attempt_type,scope,score) VALUES($1,$2,$1,'practice','synthetic',7)",[a,u]);
  await db.query("INSERT INTO quiz_answers(attempt_id,question_id,is_correct) VALUES($1,'TEST-Q',true)",[a]);
 }
 async function as(role,id,fn){
  await db.exec('RESET ROLE');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
  await db.exec('SET ROLE '+role);
  try{return await fn();}finally{await db.exec('RESET ROLE');}
 }
 const rows=async(sql,p=[])=> (await db.query(sql,p)).rows;
 const denied=async(sql,p=[])=>assert.rejects(()=>db.query(sql,p),e=>e.code==='42501');
 await t.test('explicit service grants work with automatic grants absent',async()=>as('service_role',null,async()=>{
  assert.equal((await rows('SELECT id FROM profiles')).length,4);
  assert.equal((await rows('SELECT class_name FROM teacher_classes')).length,2);
  await db.query("UPDATE profiles SET display_name='SYNTHETIC SERVICE' WHERE id=$1",[users.sa]);
  assert.equal((await rows('SELECT display_name FROM profiles WHERE id=$1',[users.sa]))[0].display_name,'SYNTHETIC SERVICE');
  await denied('UPDATE profiles SET id=id');
  await denied('DELETE FROM profiles');
  await denied('SELECT * FROM lesson_progress');
  await db.query("INSERT INTO class_course_settings(class_name,grade,track) VALUES('SYN-A',10,'ICT')");
  await db.query("UPDATE class_course_settings SET track='CS' WHERE class_name='SYN-A'");
  await db.query("DELETE FROM class_course_settings WHERE class_name='SYN-A'");
 }));
 await t.test('anon has no grants on five private tables',async()=>as('anon',null,async()=>{
  for(const table of ['profiles','teacher_classes','lesson_progress','quiz_attempts','quiz_answers'])await denied('SELECT * FROM '+table);
 }));
 await t.test('authenticated empty claim sees no private rows',async()=>as('authenticated',null,async()=>{
  for(const table of ['profiles','teacher_classes','lesson_progress','quiz_attempts','quiz_answers'])assert.equal((await rows('SELECT * FROM '+table)).length,0);
 }));
 await t.test('student A cannot read B profiles/progress/quiz answers',async()=>as('authenticated',users.sa,async()=>{
  assert.deepEqual((await rows('SELECT id FROM profiles')).map(r=>r.id),[users.sa]);
  assert.deepEqual((await rows('SELECT user_id FROM lesson_progress')).map(r=>r.user_id),[users.sa]);
  assert.deepEqual((await rows('SELECT id FROM quiz_attempts')).map(r=>r.id),[attempts.a]);
  assert.deepEqual((await rows('SELECT attempt_id FROM quiz_answers')).map(r=>r.attempt_id),[attempts.a]);
  assert.equal((await rows('SELECT * FROM teacher_classes')).length,0);
 }));
 await t.test('student can change own display name, not role, class, birth date or code',async()=>as('authenticated',users.sa,async()=>{
  assert.equal((await rows("UPDATE profiles SET display_name='SYN UPDATED' WHERE id=$1 RETURNING id",[users.sa])).length,1);
  for(const sql of ["UPDATE profiles SET role='teacher'","UPDATE profiles SET class_name='SYN-B'","UPDATE profiles SET birth_date='2000-01-01'","UPDATE profiles SET student_code='OTHER'"])await denied(sql);
  await denied("INSERT INTO teacher_classes(teacher_id,class_name) VALUES($1,'SYN-B')",[users.sa]);
 }));
 await t.test('student can update own lesson, but cannot write another student',async()=>as('authenticated',users.sa,async()=>{
  assert.equal((await rows("UPDATE lesson_progress SET status='done' WHERE user_id=$1 RETURNING id",[users.sa])).length,1);
  assert.equal((await rows("UPDATE lesson_progress SET status='done' WHERE user_id=$1 RETURNING id",[users.sb])).length,0);
  await denied("INSERT INTO lesson_progress(user_id,lesson_id) VALUES($1,'ICT12_B02')",[users.sb]);
  await denied("UPDATE lesson_progress SET user_id=$1 WHERE user_id=$2",[users.sb,users.sa]);
  await denied("DELETE FROM lesson_progress WHERE user_id=$1",[users.sa]);
 }));
 await t.test('student cannot insert other owner attempts or cross-attempt answers, nor edit submitted history',async()=>as('authenticated',users.sa,async()=>{
  await denied("INSERT INTO quiz_attempts(user_id,client_attempt_id,attempt_type) VALUES($1,gen_random_uuid(),'practice')",[users.sb]);
  await denied("INSERT INTO quiz_answers(attempt_id,question_id,is_correct) VALUES($1,'CROSS',true)",[attempts.b]);
  await denied("UPDATE quiz_attempts SET score=10 WHERE id=$1",[attempts.a]);
  await denied("DELETE FROM quiz_answers WHERE attempt_id=$1",[attempts.a]);
  assert.equal((await rows("INSERT INTO quiz_attempts(user_id,client_attempt_id,attempt_type,score) VALUES($1,gen_random_uuid(),'practice',10) RETURNING id",[users.sa])).length,1);
  // Client can submit own claimed score; not evidence of an official grade.
 }));
 for(const [teacher,student,attempt,other] of [[users.ta,users.sa,attempts.a,users.sb],[users.tb,users.sb,attempts.b,users.sa]])
 await t.test('teacher sees only self and assigned class; no cross-class writes '+teacher.slice(-1),async()=>as('authenticated',teacher,async()=>{
  assert.deepEqual(new Set((await rows('SELECT id FROM profiles')).map(r=>r.id)),new Set([teacher,student]));
  assert.equal((await rows('SELECT * FROM profiles WHERE id=$1',[other])).length,0);
  assert.deepEqual(new Set((await rows('SELECT user_id FROM lesson_progress')).map(r=>r.user_id)),new Set([student]));
  assert.deepEqual(new Set((await rows('SELECT user_id FROM quiz_attempts')).map(r=>r.user_id)),new Set([student]));
  assert.deepEqual(new Set((await rows('SELECT attempt_id FROM quiz_answers')).map(r=>r.attempt_id)),new Set([attempt]));
  assert.equal((await rows('SELECT teacher_id FROM teacher_classes')).length,1);
  assert.equal((await rows("UPDATE lesson_progress SET status='done' WHERE user_id=$1 RETURNING id",[student])).length,0);
  await denied("INSERT INTO lesson_progress(user_id,lesson_id) VALUES($1,'ICT12_B03')",[other]);
  await denied("UPDATE profiles SET role='teacher' WHERE id=$1",[student]);
  await denied("INSERT INTO teacher_classes(teacher_id,class_name) VALUES($1,'OTHER')",[teacher]);
 }));
 await t.test('revocation of assignment immediately filters roster and progress',async()=>{
  await db.query('DELETE FROM teacher_classes WHERE teacher_id=$1',[users.ta]);
  await as('authenticated',users.ta,async()=>{
   assert.deepEqual((await rows('SELECT id FROM profiles')).map(r=>r.id),[users.ta]);
   assert.equal((await rows('SELECT * FROM lesson_progress')).length,0);
   assert.equal((await rows('SELECT * FROM quiz_attempts')).length,0);
   assert.equal((await rows('SELECT * FROM quiz_answers')).length,0);
  });
 });
 }finally{await db.close();}
});
