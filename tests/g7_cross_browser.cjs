'use strict';
// Smoke test the exact Pages artifact in Firefox and WebKit; no production access.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PW || 'playwright');
const root = path.resolve(process.argv[2] || '_site');
const out = path.resolve(process.argv[3] || 'g6-quality/cross-browser.json');
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.webmanifest':'application/manifest+json', '.webp':'image/webp', '.png':'image/png',
  '.svg':'image/svg+xml', '.wasm':'application/wasm', '.pdf':'application/pdf'
};
const prefix = '/preview/pks/';
const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!pathname.startsWith(prefix)) return res.writeHead(404).end();
    const file = path.resolve(root, pathname.slice(prefix.length) || 'index.html');
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    const stat = fs.statSync(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream',
      'Content-Length':stat.size, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch (_) { res.writeHead(404).end(); }
});
const routes = [
  ['portal','index.html','.grade-card'],
  ['course10','course.html?grade=10&track=ICT','.map'],
  ['course11','course.html?grade=11','.map'],
  ['course12','course.html?grade=12','.map'],
  ['lesson','course.html?grade=12#/lesson/ICT12_B07','.sheet.key'],
  ['practice','course.html?grade=10#/practice/ICT10_B01','[data-act=start]'],
  ['curriculum','curriculum.html','main h1'],
  ['matrix','matrix.html','#bankStatus'],
  ['lab','lab.html','main h1'],
  ['graduation','de-thi-tot-nghiep.html','main h1'],
];
const viewports = [{width:390,height:844}, {width:1280,height:900}];
const engines = ['firefox','webkit'];
const result = {
  scope:'headless desktop engines, staged artifact on localhost; not real devices, Safari certification, WCAG certification or field metrics',
  engines:[], cases:[], failures:[]
};
function check(condition, label) {
  if (!condition) throw new Error(label);
}
async function exercise(browser, engine, viewport, base) {
  const context = await browser.newContext({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
  try {
    // Never access production Supabase, externally hosted content or real user accounts.
    const external = [];
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(base) || /^(?:data|blob|about):/.test(url)) return route.continue();
      external.push(new URL(url).origin);
      return route.abort();
    });
    const page = await context.newPage();
    let errors = [];
    page.on('pageerror', error => errors.push(String(error.message).slice(0,250)));
    for (const [name, route, selector] of routes) {
      // A hash-only navigation returns no HTTP Response. Start each case afresh.
      await page.goto('about:blank');
      errors = []; external.length = 0;
      const entry = {engine,viewport,name,passed:false};
      try {
        const response = await page.goto(base+route,{waitUntil:'load',timeout:30000});
        check(response?.ok(), 'navigation not successful');
        await page.waitForSelector(selector,{timeout:20000,state:'visible'});
        if (name === 'matrix') {
          await page.waitForFunction(()=>!document.getElementById('addRow').disabled,{timeout:20000});
        }
        await page.waitForLoadState('networkidle',{timeout:15000});
        entry.overflow = await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
        check(entry.overflow<=2, 'horizontal overflow: '+entry.overflow);
        await page.locator('.skip-link').focus();
        await page.keyboard.press('Enter');
        check(await page.locator('main').evaluate(el=>document.activeElement===el), 'skip link did not focus main');
        if(name==='portal') check(await page.locator('.grade-card').count()===3, 'three grade choices expected');
        if(name==='lesson') {
          check(await page.locator('.sheet').count()===7,'seven lesson sections expected');
          const button = page.locator('button[data-act=done]');
          await button.click();
          await page.reload({waitUntil:'load'});
          await page.waitForSelector('.sheet.key');
          check((await button.textContent()).includes('Bỏ'),'completed lesson was not persisted after reload');
          // Leave no synthetic completion in this test context.
          await button.click();
        }
        if(name==='practice') {
          for(const type of ['mcq','tf']) await page.locator('.ty[value='+type+']').uncheck();
          await page.locator('[data-act=start]').click();
          await page.waitForSelector('textarea');
          await page.locator('[data-act=hint]').click();
          const criterion=page.locator('[data-act=criterion]').first();
          await criterion.check();
          await page.locator('[data-act=hint]').click();
          await page.locator('[data-act=hint]').click();
          check(await criterion.isChecked(),'self-check was not retained');
        }
        await page.waitForLoadState('networkidle',{timeout:15000});
        check(errors.length===0,'page errors: '+errors.join('; '));
        check(external.length===0,'unsolicited outside origin: '+external.join(', '));
        entry.passed=true;
      }catch(error){
        entry.error=String(error.message).slice(0,500);
        result.failures.push(engine+' '+viewport.width+' '+name+': '+entry.error);
      }
      result.cases.push(entry);
      console.log(engine,viewport.width,name,entry.passed?'PASS':'FAIL');
    }
  } finally { await context.close(); }
}
(async()=>{
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port+prefix;
    for(const engine of engines){
      let browser;
      try {
        browser=await playwright[engine].launch({headless:true});
        result.engines.push({engine,version:browser.version()});
        for(const viewport of viewports) await exercise(browser,engine,viewport,base);
      }catch(error){
        result.failures.push(engine+': '+String(error.message).slice(0,500));
      }finally{if(browser)await browser.close();}
    }
  } finally {
    server.close();
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n','utf8');
  }
  assert.equal(result.cases.length,engines.length*viewports.length*routes.length,'all browser/viewport/route cases required');
  assert.equal(result.failures.length,0,'cross-browser gate failed; see '+out);
})().catch(error=>{console.error(error);process.exitCode=1;});
