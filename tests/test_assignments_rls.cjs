'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.PGLITE||'@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const ids=Object.fromEntries(['ta','tb','sa','sb','sc'].map((x,i)=>[x,'10000000-0000-4000-8000-00000000000'+(i+1)]));
test('assignment RLS and integrity in isolated PostgreSQL engine',async t=>{
 const db=new PGlite();try{
 await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS; CREATE SCHEMA auth;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 GRANT USAGE ON SCHEMA auth TO anon,authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;`);
 const migrations=fs.readdirSync(path.join(root,'supabase/migrations')).filter(n=>n.endsWith('.sql')).sort();
 for(const file of migrations)await db.exec(fs.readFileSync(path.join(root,'supabase/migrations',file),'utf8').replace(/^create extension if not exists pgcrypto;\s*$/m,''));
 const rows=async(sql,p=[])=> (await db.query(sql,p)).rows;
 const rejects=async(sql,p=[],code='42501')=>assert.rejects(()=>db.query(sql,p),e=>e.code===code);
 async function as(role,id,fn){await db.exec('RESET ROLE');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);await db.exec('SET ROLE '+role);try{return await fn();}finally{await db.exec('RESET ROLE');}}
 for(const [name,id] of Object.entries(ids))await db.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES($1,$2,$3)',[id,name+'@example.invalid','{}']);
 await db.query("UPDATE profiles SET role='teacher' WHERE id IN($1,$2)",[ids.ta,ids.tb]);
 await db.query("UPDATE profiles SET class_name='10A' WHERE id IN($1,$2)",[ids.sa,ids.sc]);await db.query("UPDATE profiles SET class_name='10B' WHERE id=$1",[ids.sb]);
 await db.query("INSERT INTO teacher_classes(teacher_id,class_name) VALUES($1,'10A'),($2,'10B')",[ids.ta,ids.tb]);
 await db.exec("INSERT INTO class_course_settings VALUES('10A',10,'ICT'),('10B',10,'CS')");
 const add=(cls,track,lesson,title)=>rows('INSERT INTO lesson_assignments(class_name,grade,track,lesson_id,title,due_at) VALUES($1,10,$2,$3,$4,now()+interval \'1 day\') RETURNING id,teacher_id,created_at',[cls,track,lesson,title]);
 const submit=id=>rows('INSERT INTO assignment_submissions(assignment_id) VALUES($1) RETURNING assignment_id,student_id,submitted_at',[id]);
 let a,b;
 await t.test('seed exact 119 track lesson rows and CS/ICT exclusion',async()=>{
  const actual=(await rows('SELECT grade,track,lesson_id FROM curriculum_lessons ORDER BY grade,track,lesson_id')).map(x=>`${x.grade}:${x.track}:${x.lesson_id}`);
  const expected=[];for(const g of [10,11,12]){const cat=JSON.parse(fs.readFileSync(path.join(root,'data',g===12?'catalog.js':`catalog-${g}.js`),'utf8').split('.cat=')[1].trim().replace(/;$/,''));for(const [track,v] of Object.entries(cat.curriculum.tracks))for(const id of v.lessons)expected.push(`${g}:${track}:${id}`);}
  assert.equal(actual.length,119);assert.deepEqual(actual,expected.sort());
 });
 await t.test('anon no access and authenticated without claim no class data',async()=>{
  await as('anon',null,async()=>{for(const table of ['class_course_settings','lesson_assignments','assignment_submissions','curriculum_lessons'])await rejects('SELECT * FROM '+table);await rejects('SELECT cancel_lesson_assignment(gen_random_uuid())');});
  await as('authenticated',null,async()=>{for(const table of ['class_course_settings','lesson_assignments','assignment_submissions'])assert.equal((await rows('SELECT * FROM '+table)).length,0);});
 });
 await t.test('teachers create only assigned class and correct PPCT track',async()=>{
  await as('authenticated',ids.ta,async()=>{assert.deepEqual((await rows('SELECT class_name FROM class_course_settings')).map(x=>x.class_name),['10A']);a=(await add('10A','ICT','ICT10_B12','Test ICT'))[0];assert.equal(a.teacher_id,ids.ta);await assert.rejects(()=>add('10B','CS','ICT10_B03','Wrong class'),e=>e.code==='42501');await assert.rejects(()=>add('10A','CS','ICT10_B03','Wrong track'),e=>e.code==='23503');await assert.rejects(()=>add('10A','ICT','ICT10_B03','Wrong lesson'),e=>e.code==='23503');await rejects("UPDATE class_course_settings SET track='CS'");await rejects("UPDATE lesson_assignments SET cancelled_at=now()");await rejects("INSERT INTO lesson_assignments(teacher_id,class_name,grade,track,lesson_id,title,due_at) VALUES($1,'10A',10,'ICT','ICT10_B12','forged',now()+interval '1 day')",[ids.tb]);await assert.rejects(()=>rows("INSERT INTO lesson_assignments(class_name,grade,track,lesson_id,title,due_at) VALUES('10A',10,'ICT','ICT10_B12','past',now()-interval '1 day')"),e=>e.code==='23514');});
  await as('authenticated',ids.tb,async()=>{b=(await add('10B','CS','ICT10_B03','Test CS'))[0];assert.equal((await rows('SELECT id FROM lesson_assignments')).length,1);assert.equal((await rows('SELECT cancel_lesson_assignment($1) as cancelled',[a.id]))[0].cancelled,false);});
 });
 await t.test('student sees only own class, cannot create task or submit until synced done',async()=>as('authenticated',ids.sa,async()=>{assert.deepEqual((await rows('SELECT id FROM lesson_assignments')).map(x=>x.id),[a.id]);await assert.rejects(()=>add('10A','ICT','ICT10_B12','student'),e=>e.code==='42501');await rejects('INSERT INTO assignment_submissions(assignment_id) VALUES($1)',[a.id]);await rows("INSERT INTO lesson_progress(user_id,lesson_id,status) VALUES($1,'ICT10_B12','done')",[ids.sa]);await rejects('INSERT INTO assignment_submissions(assignment_id) VALUES($1)',[b.id]);const s=(await submit(a.id))[0];assert.equal(s.student_id,ids.sa);assert.ok(s.submitted_at);await rejects('INSERT INTO assignment_submissions(assignment_id,student_id) VALUES($1,$2)',[a.id,ids.sc]);await rejects('UPDATE assignment_submissions SET submitted_at=now()');await rejects('DELETE FROM assignment_submissions');await assert.rejects(()=>submit(a.id),e=>e.code==='23505');}));
 await t.test('classmate cannot read other submission; teacher report scoped to owned tasks',async()=>{await as('authenticated',ids.sc,async()=>assert.equal((await rows('SELECT * FROM assignment_submissions')).length,0));await as('authenticated',ids.ta,async()=>{assert.deepEqual((await rows('SELECT student_id FROM assignment_submissions')).map(x=>x.student_id),[ids.sa]);await rejects('INSERT INTO assignment_submissions(assignment_id) VALUES($1)',[a.id]);});await as('authenticated',ids.tb,async()=>assert.equal((await rows('SELECT * FROM assignment_submissions')).length,0));});
 await t.test('cancellation retains history, cannot be repeated, prevents new submission',async()=>{await as('authenticated',ids.ta,async()=>{assert.equal((await rows('SELECT cancel_lesson_assignment($1) as cancelled',[a.id]))[0].cancelled,true);assert.equal((await rows('SELECT cancel_lesson_assignment($1) as cancelled',[a.id]))[0].cancelled,false);assert.equal((await rows('SELECT * FROM assignment_submissions')).length,1);});await as('authenticated',ids.sc,async()=>{await rows("INSERT INTO lesson_progress(user_id,lesson_id,status) VALUES($1,'ICT10_B12','done')",[ids.sc]);await rejects('INSERT INTO assignment_submissions(assignment_id) VALUES($1)',[a.id]);});});
 await t.test('removed teacher or moved student loses class access immediately',async()=>{await rows('DELETE FROM teacher_classes WHERE teacher_id=$1',[ids.ta]);await as('authenticated',ids.ta,async()=>{assert.equal((await rows('SELECT * FROM lesson_assignments')).length,0);assert.equal((await rows('SELECT * FROM assignment_submissions')).length,0);});await as('authenticated',ids.sa,async()=>assert.equal((await rows('SELECT * FROM lesson_assignments')).length,0));await rows("UPDATE profiles SET class_name='10B' WHERE id=$1",[ids.sa]);await as('authenticated',ids.sa,async()=>{assert.deepEqual((await rows('SELECT id FROM lesson_assignments')).map(x=>x.id),[b.id]);assert.equal((await rows('SELECT * FROM assignment_submissions')).length,0);});});
 }finally{await db.close();}
});
