'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pks-review-'));
 try{
  const ctx=await browser.newContext({acceptDownloads:true,viewport:{width:390,height:820}}),p=await ctx.newPage(),errs=[],external=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  await p.goto(pathToFileURL(path.join(root,'docs/tools/review-mcq.html')).href);
  const draft=path.join(root,'docs/audit/TIN12_MC_DRAFT_PILOT.json');
  await p.setInputFiles('#files',draft);await p.waitForSelector('#question:not([hidden])');
  assert.equal(await p.textContent('#total'),'54');
  assert.ok(await p.locator('#approve').isDisabled());
  await p.fill('#reviewer','TEST-ONLY');await p.check('#confirm');assert.ok(await p.locator('#approve').isDisabled());
  await p.click('#reveal');assert.equal(await p.locator('.options .correct').count(),1);await p.click('#approve');
  assert.equal(await p.textContent('#approved'),'1');
  await p.click('#rejectBtn');assert.match(await p.textContent('#decisionStatus'),/ghi chú/);
  await p.fill('#notes','TEST-ONLY: sửa mức độ');await p.click('#reviseBtn');
  assert.equal(await p.textContent('#revise'),'1');assert.equal(await p.textContent('#pending'),'52');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
  const receipt=path.join(tmp,'receipt.json');await dl.saveAs(receipt);
  const data=JSON.parse(fs.readFileSync(receipt));assert.equal(data.decisions.length,2);
  const result=spawnSync(process.env.PYTHON||'python',['scripts/prepare_reviewed_mcq.py','--draft',draft,'--receipt',receipt,'--out',path.join(tmp,'staged.json')],{cwd:root,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp,'staged.json'))).candidates.length,1);
  await p.reload();await p.setInputFiles('#files',draft);await p.waitForSelector('#question:not([hidden])');await p.setInputFiles('#receipt',receipt);
  await p.waitForFunction(()=>document.getElementById('approved').textContent==='1');
  data.decisions[0].digest='0'.repeat(64);const tampered=path.join(tmp,'tampered.json');fs.writeFileSync(tampered,JSON.stringify(data));await p.setInputFiles('#receipt',tampered);await p.waitForFunction(()=>document.getElementById('status').className==='error');assert.equal(await p.textContent('#approved'),'1');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
  console.log('PASS reviewer E2E: explicit individual approval, notes, export/restore, Python digest match, tampered receipt rejection, mobile, no external requests');
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
