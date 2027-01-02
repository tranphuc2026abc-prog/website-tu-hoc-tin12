'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http'), path=require('node:path');
const {chromium}=require(process.env.PW||'playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
  const server=http.createServer((req,res)=>{
    const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(f,(e,b)=>{if(e)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html'}).end(b);});
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let b;
  try{
    b=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
    const p=await b.newPage({viewport:{width:390,height:800}}), errs=[];
    p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://127.0.0.1:'+server.address().port+'/curriculum.html?grade=10');
    await p.waitForSelector('.curr-row');
    assert.equal(await p.locator('.curr-row').count(),30);
    assert.equal(await p.locator('.curr-row a[href$="ICT10_B03"]').count(),0);
    await p.selectOption('#track','CS');
    assert.equal(await p.locator('.curr-row').count(),30);
    assert.equal(await p.locator('.curr-row a[href$="ICT10_B12"]').count(),0);
    assert.equal(await p.locator('.curr-row a[href$="ICT10_B03"]').count(),1);
    await p.selectOption('#grade','12');
    await p.waitForFunction(()=>document.querySelectorAll('.curr-row').length===28);
    assert.equal(await p.locator('#track option').count(),1);
    for(const hk of ['HK1','HK2']){
      await p.selectOption('#term',hk);
      assert.equal(await p.locator('.curr-row a[href$="ICT12_B16"]').count(),1);
    }
    assert.equal(await p.locator('.curr-row a[href$="ICT12_B16"]').getAttribute('href'),'course.html?grade=12#/lesson/ICT12_B16');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    assert.deepEqual(errs,[]);
    console.log('PASS PPCT Chromium: 10 ICT/CS scope, 12 ICT, B16 both HK, lesson links and mobile layout');
  }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
