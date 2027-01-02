'use strict';
/* End-to-end test against the exact staged Pages artifact; no production account or network. */
const { chromium } = require(process.env.PW || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(process.argv[2] || '_site');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'offline-manifest.json'), 'utf8'));
const prefix = '/preview/pks-school/';
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
let networkOff = false;
const server = http.createServer((req,res) => {
  // Stop serving all network responses during the offline reload checks. Explicitly
  // disable the browser HTTP disk cache through the server's no-store response.
  if (networkOff) { req.socket.destroy(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch (_) { res.writeHead(400).end(); return; }
  if (!pathname.startsWith(prefix)) { res.writeHead(404).end(); return; }
  const file = path.resolve(root, pathname.slice(prefix.length) || 'index.html');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type':types[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
  fs.createReadStream(file).pipe(res);
});
const good = msg => console.log('PASS: '+msg);
(async () => {
  let browser, ctx;
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port + prefix;
  try {
    browser = await chromium.launch({ headless:true, ...(process.env.CHROMIUM_PATH ? { executablePath:process.env.CHROMIUM_PATH } : {}) });
    ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(base + 'index.html');
    await page.waitForFunction(()=>document.getElementById('pks-offline-status')?.textContent.includes('Chọn khối'));
    assert.deepEqual(await page.evaluate(async()=>[(await navigator.serviceWorker.getRegistrations()).length, (await caches.keys()).length]), [0,0]);
    good('no registration / CacheStorage before user opt-in');
    for (const grade of ['12','10']) {
      await page.selectOption('#pks-offline-grade',grade);
      await page.click('#pks-offline-save');
      await page.waitForFunction(g=>document.getElementById('pks-offline-status')?.textContent.includes('lưu đủ học liệu khối '+g), grade, { timeout:90000 });
      assert.match(await page.textContent('#pks-offline-packs'), new RegExp('Khối '+grade+' — Đã lưu đủ'));
      good('verified pack saved for grade '+grade);
    }
    const cachePaths = await page.evaluate(async()=> {
      const all = [];
      for (const name of await caches.keys()) {
        for (const req of await (await caches.open(name)).keys()) all.push(new URL(req.url).pathname);
      }
      return all;
    });
    assert.ok(cachePaths.length > 10);
    assert.ok(cachePaths.every(p=>p.startsWith(prefix) && !/(supabase|teacher-dashboard|data\/exams|lab\.html|matrix\.html)/i.test(p)));
    for (const f of manifest.packs['12'].files) assert.ok(cachePaths.includes(prefix+f.path),f.path);
    assert.ok(cachePaths.every(p=>p.includes('/.pks-internal/') || ['12','10'].some(g=>manifest.packs[g].files.some(f=>prefix+f.path===p))));
    good('only public allowlist is in cache; scope stays inside preview subdirectory');
    // New tab with network disabled and server forcibly refusing network requests.
    networkOff = true; await ctx.setOffline(true);
    const offline = await ctx.newPage();
    await offline.goto(base + 'course.html?grade=12#/lesson/ICT12_B13');
    await offline.waitForSelector('.sheet',{timeout:30000});
    assert.equal(await offline.locator('.sheet').count(),7);
    assert.ok((await offline.locator('#course-name').textContent()).includes('12'));
    await offline.click('button[data-act=done]');
    await offline.reload();
    await offline.waitForSelector('.sheet');
    assert.match(await offline.textContent('button[data-act=done]'), /Bỏ/);
    good('grade 12 fresh offline navigation and hard reload; progress persists locally');
    await offline.goto(base + 'course.html?grade=10&track=CS#/lesson/ICT10_B03');
    await offline.waitForSelector('.sheet');
    assert.equal(await offline.locator('.sheet').count(),7);
    good('second saved grade remains usable offline');
    await offline.goto(base + 'course.html?grade=11');
    await offline.waitForSelector('h1:has-text("Chưa mở được học liệu")');
    assert.match(await offline.locator('main').textContent(),/khối 11 chưa được lưu/);
    good('unsaved grade rejected instead of serving incorrect grade');
    await offline.goto(base + 'index.html');
    await offline.waitForFunction(()=>document.querySelector('#pks-offline-packs')?.textContent.includes('Khối 12 — Đã lưu đủ'));
    // Corrupt one cached grade-12 lesson without changing its byte length.
    // The actual Service Worker must reject it and the UI must revoke readiness.
    const damaged = 'data/lessons/ICT12_B13.js';
    await offline.evaluate(async ({base, damaged}) => {
      const name = (await caches.keys()).find(n => n.includes(':grade-12:'));
      if (!name) throw Error('grade 12 cache missing');
      const cache = await caches.open(name);
      const url = base + damaged;
      const response = await cache.match(url);
      const bytes = new Uint8Array(await response.arrayBuffer());
      bytes[0] ^= 1;
      await cache.put(url, new Response(bytes, {headers:response.headers}));
    }, {base,damaged});
    const rejected = await offline.evaluate(async url => (await fetch(url)).status,
      base+damaged+'?v='+manifest.packs['12'].dataVersion);
    assert.equal(rejected,503,'corrupted offline bytes must not be served');
    await offline.evaluate(()=>window.dispatchEvent(new Event('offline')));
    await offline.waitForFunction(()=>document.querySelector('#pks-offline-packs')?.textContent.includes('Khối 12 — Gói thiếu hoặc sai dữ liệu'));
    assert.match(await offline.textContent('#pks-offline-packs'), /Khối 10 — Đã lưu đủ/);
    good('corrupted cached file rejected by real worker; only damaged pack loses readiness');
    await offline.selectOption('#pks-offline-grade','12');
    offline.once('dialog', d=>d.accept());
    await offline.click('#pks-offline-clear');
    await offline.waitForFunction(()=>document.querySelector('#pks-offline-status')?.textContent.includes('Đã xóa học liệu khối 12'));
    assert.doesNotMatch(await offline.textContent('#pks-offline-packs'), /Khối 12 —/);
    assert.match(await offline.textContent('#pks-offline-packs'), /Khối 10 — Đã lưu đủ/);
    assert.ok(await offline.evaluate(()=> JSON.parse(localStorage.getItem('tin12.v1') || '{}').les?.ICT12_B13?.d === true));
    await offline.goto(base + 'course.html?grade=12');
    await offline.waitForSelector('h1:has-text("Chưa mở được học liệu")');
    await offline.goto(base + 'course.html?grade=10&track=CS#/lesson/ICT10_B03');
    await offline.waitForSelector('.sheet');
    good('offline clear deletes only selected grade, preserves other grade and progress');
  } finally {
    if (ctx) await ctx.close();
    if (browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
