'use strict';
const assert = require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), crypto=require('node:crypto');
const {chromium}=require(process.env.PW || 'playwright');
const root=path.resolve(process.env.LAB_SITE_ROOT || path.resolve(__dirname,'..'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.zip':'application/zip','.json':'application/json','.txt':'text/plain; charset=utf-8'};
let pass=0;
const ok=(condition,label)=>{assert.ok(condition,label);pass++;console.log('PASS '+label);};
(async()=>{
  // Tests must use actual built runtime files, not stubs or third-party CDN.
  const runtime=path.join(root,'assets/vendor/lab');
  const manifest=JSON.parse(fs.readFileSync(path.join(runtime,'runtime-manifest.json'),'utf8'));
  const fileNames=manifest.files.map(f=>f.name);
  for(const name of ['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json','sql-wasm.js','sql-wasm.wasm']){
    assert.ok(fileNames.includes(name),'missing '+name);
  }
  for(const record of manifest.files){
    const buf=fs.readFileSync(path.join(runtime,record.name));
    assert.equal(buf.length,record.bytes);
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),record.sha256);
  }
  ok(true,'runtime manifests and SHA-256 integrity of packaged files');
  const served=[];
  const srv=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://localhost').pathname;
    served.push(pathname);
    const target=path.resolve(root,'.'+pathname);
    if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    if(!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Content-Length':fs.statSync(target).size});
    fs.createReadStream(target).pipe(res);
  });
  await new Promise((resolve,reject)=>srv.listen(0,'127.0.0.1',resolve).on('error',reject));
  let browser;
  try {
    const origin='http://127.0.0.1:'+srv.address().port;
    browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
    const context=await browser.newContext({viewport:{width:1280,height:900}});
    const page=await context.newPage();
    const requests=[], errors=[];
    context.on('request',r=>requests.push(r.url()));
    page.on('pageerror',error=>errors.push(error.message));
    // All attempted external requests would be observed and aborted. No real service is contacted.
    await context.route('**/*',route=>{
      const url=route.request().url();
      return url.startsWith(origin+'/') || url.startsWith('blob:') || url.startsWith('data:') ? route.continue() : route.abort();
    });
    const open=async mode=>{
      await page.goto(origin+'/lab.html?mode='+mode);
      await page.waitForFunction(m=>document.querySelector('[data-mode='+m+']').getAttribute('aria-pressed')==='true',mode);
    };
    const clickMode=async mode=>{
      await page.locator('[data-mode='+mode+']').click();
      assert.equal(await page.locator('[data-mode='+mode+']').getAttribute('aria-pressed'),'true');
    };
    const run=async (code,input)=>{
      if(code!==undefined)await page.locator('#code').fill(code);
      if(input!==undefined)await page.locator('#stdin').fill(input);
      await page.locator('#run-code').click();
      await page.waitForFunction(()=>!document.getElementById('run-code').disabled,null,{timeout:65000});
      return {status:await page.locator('#runtime-badge').innerText(),output:await page.locator('#output').innerText()};
    };
    await open('html');
    const preview=page.frameLocator('#preview');
    await preview.getByText('Xin chào! 👋').waitFor();
    ok(await page.locator('#preview').getAttribute('sandbox')==='', 'HTML preview uses empty sandbox');
    await page.locator('#code').fill('<h1>Kiểm tra</h1><script>parent.postMessage("bad","*")</script><img src="/pks-lab-canary"><a href="/pks-lab-canary">Liên kết</a><form action="/pks-lab-canary"><input><button>Submit</button></form><iframe src="/pks-lab-canary"></iframe>');
    await page.locator('#css-code').fill('h1{color:rgb(12, 34, 56);background-image:url(/pks-lab-canary)}');
    await page.locator('#run-code').click();
    await preview.getByText('Kiểm tra').waitFor();
    ok(await preview.locator('h1').evaluate(el=>getComputedStyle(el).color)==='rgb(12, 34, 56)', 'HTML/CSS editable and real CSS rendering');
    ok(await preview.locator('script,iframe,form,input,button,a[href],img[src]').count()===0,'HTML sanitizes scripts, embedded sites, form and link/resource navigation');
    await page.waitForTimeout(300);
    ok(!served.includes('/pks-lab-canary'),'HTML CSS network resource blocked');
    await clickMode('python');
    let r=await run();
    ok(r.status==='Hoàn thành' && r.output.trim()==='8.0','real Python WASM arithmetic');
    await page.selectOption('#examples','1');await page.click('#load-example');
    r=await run(undefined,'5');
    ok(r.status==='Hoàn thành' && r.output.trim()==='15' && await page.locator('#check-result').isVisible(),'Python stdin and loops with example feedback');
    r=await run('print(1/0)');
    ok(r.status==='Chưa hoàn thành' && r.output.includes('ZeroDivisionError'),'Python exceptions reported without crashing app');
    r=await run('x = 5\nprint(x)');
    ok(r.status==='Hoàn thành','Python variable creation');
    r=await run('print(x)');
    ok(r.status==='Chưa hoàn thành'&&r.output.includes('NameError'),'Python worker state reset each run');
    r=await run('import js\nprint(hasattr(js, "localStorage"), hasattr(js, "indexedDB"), hasattr(js, "document"), hasattr(js, "fetch"))');
    ok(r.status==='Hoàn thành' && /^False False False False$/.test(r.output.trim()),'Python JS bridge cannot access DOM, storage or network globals');
    r=await run('import js\nprint(js.fetch("'+origin+'/pks-lab-canary"))');
    ok(r.status==='Chưa hoàn thành' && !served.includes('/pks-lab-canary'),'Python cannot call same-origin fetch');
    r=await run('print("z" * 25000)');
    ok(r.status==='Hoàn thành'&&r.output.includes('Đã giới hạn')&&r.output.length<=16000,'Python bounded output');
    r=await run('while True:\n    pass');
    ok(r.status==='Chưa hoàn thành'&&r.output.includes('5 giây'),'Python infinite loop terminated after time limit');
    r=await run('print("Tiếp tục")');
    ok(r.status==='Hoàn thành' && r.output.trim()==='Tiếp tục','Python usable after timeout');
    await page.locator('#code').fill('while True:\n    pass');
    await page.locator('#run-code').click();
    await page.locator('#stop-code').click();
    await page.waitForFunction(()=>!document.getElementById('run-code').disabled);
    ok((await page.locator('#output').innerText()).includes('Đã dừng') && await page.locator('#runner-host iframe').count()===0,'user can cancel runtime and tear down frame');
    await clickMode('sql');
    r=await run();
    ok(r.status==='Hoàn thành' && r.output.includes('Vở | 12000') && r.output.includes('Chuột | 95000'),'real SQL WASM WHERE ORDER BY');
    await page.selectOption('#examples','1');await page.click('#load-example');
    r=await run();
    ok(r.status==='Hoàn thành' && r.output.includes('Bút | Văn phòng') && r.output.includes('Bàn phím | Điện tử'),'SQL JOIN two tables');
    await page.selectOption('#examples','2');await page.click('#load-example');
    r=await run();
    ok(r.status==='Hoàn thành' && r.output.includes('Văn phòng | 2') && r.output.includes('Điện tử | 2'),'SQL GROUP BY aggregate');
    r=await run("INSERT INTO san_pham VALUES(5,'Hộp',8000,1); SELECT COUNT(*) AS total FROM san_pham;");
    ok(r.status==='Hoàn thành' && /total\s+5\s/.test(r.output),'SQL multiple statements including INSERT');
    r=await run('SELECT COUNT(*) AS total FROM san_pham;');
    ok(r.status==='Hoàn thành' && /total\s+4\s/.test(r.output),'SQL database reset each run');
    r=await run('SELECT * FROM khong_ton_tai;');
    ok(r.status==='Chưa hoàn thành' && r.output.includes('no such table'),'SQL errors reported');
    r=await run('WITH RECURSIVE nums(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM nums WHERE x<500) SELECT x FROM nums;');
    ok(r.status==='Hoàn thành'&&r.output.includes('Giới hạn tối đa 100 dòng'),'SQL row limit');
    r=await run(Array(21).fill('SELECT 1;').join('\n'));
    ok(r.status==='Hoàn thành'&&r.output.includes('20 lệnh'),'SQL statement limit');
    r=await run('WITH RECURSIVE nums(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM nums) SELECT SUM(x) FROM nums;');
    ok(r.status==='Chưa hoàn thành'&&r.output.includes('5 giây'),'SQL expensive query terminated after time limit');
    r=await run('SELECT 42 AS result;');
    ok(r.status==='Hoàn thành'&&/result\s+42\s/.test(r.output),'SQL usable after timeout');
    // Install probe listener before navigating the iframe to avoid a race.
    const probe=await page.evaluate(()=>new Promise(resolve=>{
      let gotReady=false;const listener=e=>{if(e.data&&e.data.channel==='pks-lab'&&e.data.nonce==='a'.repeat(32))gotReady=true;};
      const frame=document.createElement('iframe');
      window.addEventListener('message',listener);
      frame.src='lab-runner.html#'+'a'.repeat(32);
      frame.addEventListener('load',()=>setTimeout(()=>{window.removeEventListener('message',listener);frame.remove();resolve(gotReady);},300),{once:true});
      document.body.appendChild(frame);
    }));
    ok(!probe,'runner rejects unsandboxed same-origin iframe');
    await page.setViewportSize({width:390,height:844});
    await clickMode('html');
    ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile layout has no horizontal overflow');
    ok(requests.every(u=>u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:')),'no external network requests from actual runs');
    ok(errors.length===0,'no uncaught JS errors');
    console.log('LAB E2E: '+pass+' checks passed');
  }finally{if(browser)await browser.close();await new Promise(resolve=>srv.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
