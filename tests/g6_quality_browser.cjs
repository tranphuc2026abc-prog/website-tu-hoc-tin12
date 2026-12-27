// Browser lab checks on the staged website, not the production domain.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const axe=require('axe-core');
const root=path.resolve(process.argv[2]||'_site'),out=path.resolve(process.argv[3]||'g6-quality/browser.json');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.pdf':'application/pdf'};
const server=http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),target=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/' ? '/index.html' : url.pathname));
    if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
    const f=target===root?path.join(root,'index.html'):target;
    const stat=fs.statSync(f);if(!stat.isFile())throw new Error('not file');
    res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    fs.createReadStream(f).pipe(res);
  }catch(_){res.writeHead(404);res.end();}
});
const tests=[
  ['portal','index.html','.grade-card',800000,16],
  ['course10','course.html?grade=10','.map',3500000,110],
  ['course11','course.html?grade=11','.map',3500000,110],
  ['course12','course.html?grade=12','.map',3500000,110],
  ['lesson10','course.html?grade=10#/lesson/ICT10_B01','.sheet.key',3500000,110],
  ['lesson12','course.html?grade=12#/lesson/ICT12_B07','.sheet.key',3500000,110],
  ['practice','course.html?grade=10#/practice/ICT10_B01','[data-act=start]',3500000,110],
  ['curriculum','curriculum.html','main h1',1800000,40],
  ['matrix','matrix.html','#bankStatus',3500000,110],
  ['lab','lab.html','main h1',1500000,25],
  ['graduation','de-thi-tot-nghiep.html','main h1',5000000,45]
];
const gatedRules=new Set(['button-name','label','html-has-lang','document-title','image-alt','frame-title','link-name','aria-valid-attr-value','aria-required-attr','aria-progressbar-name','scrollable-region-focusable']);
const result={scope:'local Chromium lab/staged artifact; not field Core Web Vitals, Lighthouse, or WCAG certification',axe:axe.version,budgets:{renderReadyMs:20000,bytes:'per route, decoded body plus main document',requests:'per route'},pages:[],failures:[],security:[]};
const check=(cond,message)=>{if(!cond)result.failures.push(message);};
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    for(const [name,route,selector,byteLimit,requestLimit] of tests){
      const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce',colorScheme:'light'});
      const p=await c.newPage(),external=[],errors=[];
      await c.route('**/*',r=>{const u=r.request().url();if(!u.startsWith(origin+'/')&&!u.startsWith('data:')&&!u.startsWith('blob:')&&!u.startsWith('about:')){external.push(new URL(u).origin);return r.abort();}return r.continue();});
      p.on('pageerror',e=>errors.push(e.message));
      try{
        const start=Date.now();
        await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});
        await p.waitForSelector(selector,{timeout:20000,state:'visible'});
        if(name==='matrix')await p.waitForFunction(()=>!document.getElementById('addRow').disabled,{timeout:20000});
        const readyMs=Date.now()-start;
        await p.waitForLoadState('networkidle',{timeout:20000});
        const metrics=await p.evaluate(()=>{
          const nav=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource');
          return {bytes:(nav?.decodedBodySize||0)+resources.reduce((a,x)=>a+x.decodedBodySize,0),requests:1+resources.length,domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),hOverflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)};
        });
        check(readyMs<=20000,name+' render-ready budget: '+readyMs);
        check(metrics.bytes>0&&metrics.bytes<=byteLimit,name+' byte budget: '+metrics.bytes);
        check(metrics.requests<=requestLimit,name+' request budget: '+metrics.requests);
        check(metrics.hOverflow<=2,name+' mobile horizontal overflow: '+metrics.hOverflow);
        await p.keyboard.press('Tab');
        check(await p.locator('.skip-link').evaluate(x=>document.activeElement===x),name+' first Tab should focus skip link');
        await p.keyboard.press('Enter');
        check(await p.locator('main').evaluate(x=>document.activeElement===x),name+' skip link transfers focus');
        await p.evaluate(axe.source);
        const audit=await p.evaluate(async()=>await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
        const violations=audit.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,5).map(n=>n.target)}));
        for(const v of violations)if(gatedRules.has(v.id))result.failures.push(name+' '+v.id+' ('+v.count+')');
        if(name.startsWith('course')||name.startsWith('lesson')||name==='practice'){
          check(await p.locator('#nav [aria-current=page]').count()===1,name+' active navigation semantics');
          check((await p.locator('#nav a').first().innerText()).trim()==='Tổng quan',name+' no duplicate nav labels');
        }
        check(external.length===0,name+' unsolicited external origin');
        check(errors.length===0,name+' page errors: '+errors.slice(0,2).join('; '));
        if(name==='graduation'){
          const fetched=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name));
          check(!fetched.some(u=>/data\/exams\/(questions|source-audit)\.json/.test(u)), 'graduation PDF browser does not eagerly load scoring data');
        }
        result.pages.push({name,readyMs,...metrics,byteLimit,requestLimit,externalOrigins:[...new Set(external)],violations,incomplete:audit.incomplete.map(v=>({id:v.id,count:v.nodes.length}))});
        if(name==='practice'){
          // Grade 10 B01 has G6 rubric questions. Verify keyboard focus and retained checks.
          for(const ty of ['mcq','tf'])await p.locator('.ty[value='+ty+']').uncheck();
          await p.locator('[data-act=start]').focus();
          await p.keyboard.press('Enter');
          await p.waitForSelector('textarea');
          check(await p.locator('.quiz-heading').evaluate(x=>document.activeElement===x),'practice heading receives focus');
          await p.locator('[data-act=hint]').focus();
          await p.keyboard.press('Enter');
          const criterion=p.locator('[data-act=criterion]').first();
          await criterion.check();
          await p.locator('[data-act=hint]').click();
          await p.locator('[data-act=hint]').click();
          check(await criterion.isChecked(),'self-check retained after hide/show');
          const active=await p.evaluate(async()=>await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
          const violations=active.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,5).map(n=>n.target)}));
          result.pages[result.pages.length-1].activePracticeViolations=violations;
          for(const v of violations)if(gatedRules.has(v.id))result.failures.push('active practice '+v.id+' ('+v.count+')');
        }
        if(name==='lesson12'){
          await p.goto(origin+'/course.html?grade=12#/%E0%A4%A');
          await p.waitForSelector('h1:has-text("Không tìm thấy trang")');
          await p.goto(origin+'/course.html?grade=12#/__proto__');
          await p.waitForSelector('h1:has-text("Không tìm thấy trang")');
          await p.goto(origin+'/course.html?grade=12#/lesson/ICT12_B07');
          await p.waitForSelector('.sheet.key');
          await p.locator('button[data-act=run]').first().click();
          const f=p.locator('iframe.pv');
          check(await f.count()===1,'lesson preview exists');
          check(await f.getAttribute('sandbox')==='', 'lesson preview opaque sandbox');
          check((await f.getAttribute('srcdoc')).includes("default-src 'none'"),'lesson preview blocks external resource loads');
          await p.goto(origin+'/course.html?grade=12#/search/'+encodeURIComponent('<img src=x onerror=alert(1)>'));
          await p.waitForSelector('h1:has-text("Kết quả")');
          check(await p.locator('#app img[src=x]').count()===0,'search treats HTML as text');
          result.security.push('malformed URL, prototype route, sandbox/CSP and search HTML rendering exercised');
        }
        if(name==='course10'){
          await p.locator('#th').click();
          const dark=await p.evaluate(async()=>await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
          const darkViolations=dark.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,5).map(n=>n.target)}));
          result.pages[result.pages.length-1].darkViolations=darkViolations;
          for(const v of darkViolations)if(gatedRules.has(v.id))result.failures.push('course10 dark '+v.id+' ('+v.count+')');
        }
      }catch(e){result.failures.push(name+': '+String(e.message).slice(0,500));}
      finally{await c.close();}
    }
  }finally{await b.close();server.close();fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');}
  console.log(JSON.stringify({pages:result.pages.map(p=>({name:p.name,readyMs:p.readyMs,bytes:p.bytes,requests:p.requests,hOverflow:p.hOverflow,axe:p.violations.map(v=>[v.id,v.count])})),failures:result.failures},null,2));
  assert.equal(result.failures.length,0,'G6 browser gate failed; see report');
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
