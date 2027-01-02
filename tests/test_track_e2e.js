'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http'), path=require('node:path');
const {chromium}=require(process.env.PW||'playwright');const root=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
  const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(f,(e,b)=>{if(e)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html'}).end(b);});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/course.html?grade=10';
 let b;
 try{
 b=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 const p=await b.newPage({viewport:{width:390,height:800}}),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base+'&track=ICT');await p.waitForSelector('.map');
 assert.equal(await p.locator('.cell').count(),30);
 assert.equal(await p.locator('.cell[href$="ICT10_B03"]').count(),0);
 assert.equal(await p.locator('.cell[href$="ICT10_B12"]').count(),1);
 assert.equal(await p.locator('#pks-track').inputValue(),'ICT');
 assert.equal(await p.locator('#pks-matrix-link').getAttribute('href'),'matrix.html?grade=10&track=ICT');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.goto(base+'&track=ICT#/practice');await p.waitForSelector('#pk');
 assert.equal(await p.locator('#pk input').count(),30);
 assert.equal(await p.locator('#pk input[value=ICT10_B03]').count(),0);
 await p.goto(base+'&track=ICT#/lesson/ICT10_B02');await p.waitForSelector('.sheet');
 assert.equal(await p.locator('#app a[href="#/lesson/ICT10_B07"]').count()>0,true);
 await p.goto(base+'&track=ICT#/lesson/ICT10_B01');await p.waitForSelector('.sheet');
 await p.click('button[data-act=done]');
 await p.selectOption('#pks-track','CS');await p.waitForURL(/track=CS/);await p.waitForSelector('.map');
 assert.equal(await p.locator('.cell').count(),30);
 assert.equal(await p.locator('.cell[href$="ICT10_B12"]').count(),0);
 assert.equal(await p.locator('.cell[href$="ICT10_B03"]').count(),1);
 assert.equal(await p.locator('.cell.done[href$="ICT10_B01"]').count(),1);
 await p.goto(base+'&track=CS#/lesson/ICT10_B12');await p.waitForSelector('h1:has-text("Bài ngoài phạm vi")');
 assert.equal(await p.locator('.sheet').count(),0);
 await p.goto(base+'&track=CS#/review');await p.waitForSelector('#rm');
 assert.equal(await p.locator('#rpv option[value=ICT10_B12]').count(),0);
 await p.goto(base+'&track=CS#/search/'+encodeURIComponent('hệ nhị phân'));await p.waitForSelector('h1:has-text("Kết quả")');
 assert.ok(await p.locator('#app a[href="#/lesson/ICT10_B04"]').count()>0);
 assert.equal(await p.locator('#app a[href="#/lesson/ICT10_B12"]').count(),0);
 await p.goto(base);await p.waitForSelector('.map');assert.equal(await p.locator('.cell').count(),34);
 assert.deepEqual(errs,[]);
 console.log('PASS learner track E2E: map, practice/review/search, adjacent lessons, direct-route guard, shared progress, mobile, scoped links');
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
