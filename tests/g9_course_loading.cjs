'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PW||'playwright');
const {createArtifactServer}=require('./g9_lighthouse.cjs');
const dataFile=url=>{const p=new URL(url).pathname;return /\/data\/(?:lessons|questions)\/[^/]+\.js$/.test(p)?p.match(/data\/(?:lessons|questions)\/[^/]+\.js$/)[0]:null;};
const catalog=(root,g)=>JSON.parse(fs.readFileSync(path.join(root,g===12?'data/catalog.js':'data/catalog-'+g+'.js'),'utf8').split('.cat=')[1].trim().replace(/;$/,''));
(async()=>{
 const root=fs.realpathSync(path.resolve(process.argv[2]||'_site'));
 const server=createArtifactServer(root);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base='http://127.0.0.1:'+server.address().port+'/preview/pks/course.html?grade=';
 let browser;
 try{
 browser=await chromium.launch({...(process.env.PKS_CHROMIUM?{executablePath:process.env.PKS_CHROMIUM}:{}),headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 for(const grade of [10,11,12]){
  const page=await context.newPage(),requested=[];
  page.on('request',r=>{const f=dataFile(r.url());if(f)requested.push(f);});
  try{
   await page.goto(base+grade);await page.waitForSelector('.map');await page.waitForLoadState('networkidle');
   const c=catalog(root,grade), counts=await page.locator('.stats > div b').allTextContents();
   assert.equal(+counts[3],Object.values(c.summary).reduce((a,l)=>a+l.questions,0),'actual staged summary question total');
   assert.equal(+counts[4],Object.values(c.summary).reduce((a,l)=>a+l.terms,0),'actual staged summary term total');
   assert.deepEqual(requested,[],'home must not fetch any lesson or question payload');
   const size=await page.locator('#pks-course-tools').boundingBox();
   assert.ok(size.height<200,'compact tools do not inherit the viewport-height main container');
   assert.equal(await page.locator('#teacher-open:visible,#assignment-open:visible').count(),0,'no privileged guest buttons');
   await page.evaluate(()=>location.hash='#/lessons');
   await page.waitForSelector('#ll .les');
   assert.deepEqual(requested,[],'lesson catalog must not fetch lesson or question payload');
   const first=c.lessons.find(l=>c.qfiles.includes(l.id)).id;
   await page.evaluate(id=>location.hash='#/lesson/'+id,first);await page.waitForSelector('.sheet.key');
   assert.equal(await page.locator('.sheet').count(),7);
   assert.deepEqual([...new Set(requested)].sort(),['data/lessons/'+first+'.js','data/questions/'+first+'.js'].sort(),'only requested lesson and bank');
   await page.evaluate(()=>location.hash='#/practice');await page.waitForSelector('#pk');
   assert.equal(await page.locator('#pk input:not(:disabled)').count(),c.lessons.filter(l=>c.summary[l.id].questions>0).length);
   assert.equal(requested.filter(f=>f.startsWith('data/lessons/')).length,1,'practice needs questions, not all lesson bodies');
   console.log('grade '+grade+': metadata-only home/catalog, targeted lesson, questions-only practice PASS');
  }finally{await page.close();}
 }
 // Failed loads must be explicit and retryable, never render a zero-question substitute.
 const c=catalog(root,12),first=c.lessons.find(l=>c.qfiles.includes(l.id)).id,second=c.lessons.find(l=>l.id!==first).id;
 const p=await context.newPage(), firstPattern='**/data/lessons/'+first+'.js*';
 await p.route(firstPattern,r=>r.abort());
 await p.goto(base+'12#/lesson/'+first);await p.waitForSelector('h1:has-text("Thiếu tệp dữ liệu")');
 await p.unroute(firstPattern);
 await p.locator('[data-act=retry-data]').click();await p.waitForSelector('.sheet.key');
 let release,entered;const gate=new Promise(r=>{release=r;});const started=new Promise(r=>{entered=r;});
 await p.route('**/data/lessons/'+second+'.js*',async r=>{entered();await gate;await r.continue();});
 await p.evaluate(id=>location.hash='#/lesson/'+id,second);
 await started;
 await p.evaluate(()=>location.hash='#/');await p.waitForSelector('.map');release();
 await p.waitForLoadState('networkidle');
 assert.equal(await p.locator('.cell').count(),c.lessons.length,'late lesson response must preserve all home lesson cells');
 assert.equal(new URL(p.url()).hash,'#/','late lesson response must preserve current route');
 assert.equal(await p.locator('.sheet').count(),0);
 console.log('missing data retry and stale route cancellation PASS');
 await context.close();
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
