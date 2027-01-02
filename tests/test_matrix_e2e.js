/* Run on the built source tree (or a packaged site via MATRIX_SITE_ROOT). */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require(process.env.PW||'playwright');
const M=require('../assets/js/matrix-core.js');
const root=path.resolve(process.env.MATRIX_SITE_ROOT||path.join(__dirname,'..'));
function serve(){
  const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
  const s=http.createServer((req,res)=>{
    let filename;
    try{filename=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}
    catch(_){res.writeHead(400).end();return;}
    if(filename!==root&&!filename.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    if(!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream'});fs.createReadStream(filename).pipe(res);
  });
  return new Promise(resolve=>s.listen(0,'127.0.0.1',()=>resolve(s)));
}
function readBank(grade){
  const c=M.parseCatalog(fs.readFileSync(path.join(root,'data','catalog'+(grade===12?'':'-'+grade)+'.js'),'utf8'),grade);
  const b=Object.fromEntries(c.qfiles.map(id=>[id,M.parseQuestions(fs.readFileSync(path.join(root,'data','questions',id+'.js'),'utf8'),id,grade)]));
  return M.prepare(c,b,grade);
}
(async()=>{
  const s=await serve(),base='http://127.0.0.1:'+s.address().port;
  let b;
  const log=[];
  function pass(message){log.push(message);console.log('PASS:',message);}
  try{
    b=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
    const context=await b.newContext({viewport:{width:1100,height:850}}),page=await context.newPage();
    const errors=[],ext=[];page.on('pageerror',err=>errors.push(String(err)));context.on('request',r=>{if(!r.url().startsWith(base+'/'))ext.push(r.url());});
    await page.addInitScript(()=>{window.print=()=>{window.__matrixPrint=document.body.dataset.print;};});
    async function ready(grade){await page.waitForFunction(g=>document.querySelector('#bankStatus').textContent.includes('Đã tải đầy đủ')&&document.querySelector('#grade').value===g&&document.querySelector('#rows').children.length,String(grade));}
    await page.goto(base+'/matrix.html?grade=12');await ready(12);
    const bank12=readBank(12),track12=await page.locator('#track').inputValue();
    assert.equal(await page.locator('#bankCounts b').first().textContent(),M.scopeItems(bank12,track12,'all').length.toLocaleString('vi-VN'));
    assert.equal(await page.locator('#track option[value="CS"]').count(),0);
    pass('Tải đủ kho lớp 12; không giả tạo định hướng CS.');
    await page.click('#presetRatio');assert.equal(await page.locator('#rows .matrix-row').count(),4);
    const expect=M.checkAssignment(M.scopeItems(bank12,track12,'all'),M.normalizeRows([
      {scope:'all',type:'mcq',level:'NB',count:4,points:1},{scope:'all',type:'mcq',level:'TH',count:3,points:1},{scope:'all',type:'mcq',level:'VD',count:2,points:1},{scope:'all',type:'mcq',level:'VDC',count:1,points:1}]),'check');
    await page.click('#check');
    assert.equal(await page.locator('#feedback').evaluate(e=>e.classList.contains('bad')),!expect.ok);
    if(!expect.ok)assert.match(await page.locator('#feedback').textContent(),/Không thể tạo đúng ma trận/);
    pass('Kiểm tra 4:3:2:1 chính xác từ metadata, không bù bằng câu không rõ mức độ.');
    await page.click('#presetGrad');await page.fill('#seed','CI-MATRIX-2026-12-26');await page.fill('#variantCount','4');await page.check('#shuffle');
    await page.click('#generate');await page.waitForSelector('#output:not([hidden])');
    assert.equal(await page.locator('#variantSelect option').count(),4);
    const variants=[];
    for(const code of ['101','102','103','104']){
      await page.selectOption('#variantSelect',code);
      const examIds=await page.locator('#examPrint [data-question-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questionId));
      const keyIds=await page.locator('#keyPrint [data-question-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questionId));
      assert.equal(examIds.length,28);assert.equal(new Set(examIds).size,28);assert.deepEqual(examIds,keyIds);
      assert.equal(await page.locator('#examPrint .choices').count(),24);
      assert.equal(await page.locator('#examPrint .q:has-text("Chọn Đúng hoặc Sai cho từng ý")').count(),4);
      assert.match(await page.locator('#examPrint .paper-meta').textContent(),/Tổng 10 điểm/);
      assert.match(await page.locator('#keyPrint .q-meta').first().textContent(),/Mã nguồn:/);
      assert.equal(await page.locator('#examPrint .key-answer').count(),0);
      variants.push(examIds.slice().sort());
    }
    assert.ok(variants.every(v=>JSON.stringify(v)===JSON.stringify(variants[0])));
    pass('4 mã đề cùng bộ 28 câu, đúng 24 TN + 4 nhóm Đ/S, 10 điểm; đề và đáp án đồng bộ.');
    for(const [btn,mode,target] of [['#printExam','exam','#examPrint'],['#printKey','key','#keyPrint'],['#printMatrix','matrix','#matrixPrint']]){
      await page.click(btn);assert.equal(await page.evaluate(()=>window.__matrixPrint),mode);await page.emulateMedia({media:'print'});
      for(const t of ['#examPrint','#keyPrint','#matrixPrint'])assert.equal(await page.locator(t).isVisible(),t===target);
      await page.emulateMedia({media:'screen'});
    }
    pass('Tách riêng bản in đề, đáp án, ma trận.');
    await page.click('#preset10');assert.equal(await page.locator('#output').isVisible(),false);
    await page.click('#addRow');const rows=page.locator('.matrix-row');await rows.nth(0).locator('.count').fill('150');await rows.nth(1).locator('.count').fill('1');
    assert.equal(await page.locator('#generate').isDisabled(),true);
    pass('Ma trận vượt giới hạn bị chặn; chỉnh sửa xóa đề cũ.');
    if(bank12.catalog.curriculum){
      await page.selectOption('#semester','HK1');assert.ok(await page.locator('.scope option[value="lesson:ICT12_B16"]').count());
      await page.selectOption('#semester','HK2');assert.ok(await page.locator('.scope option[value="lesson:ICT12_B16"]').count());
      assert.equal(await page.locator('.scope option[value="lesson:ICT12_B01"]').count(),0);
      pass('Bài 16 lớp 12 thuộc hai học kỳ theo PPCT, phạm vi loại đúng bài ngoài kỳ.');
    }
    await page.selectOption('#grade','10');await ready(10);
    const bank10=readBank(10);
    if(M.tracks(bank10.catalog,10).length===2){
      assert.equal(await page.locator('#track').inputValue(),'ICT');
      assert.equal(await page.locator('.scope option[value="lesson:ICT10_B03"]').count(),0);
      assert.ok(await page.locator('.scope option[value="lesson:ICT10_B12"]').count());
      await page.selectOption('#track','CS');
      assert.ok(await page.locator('.scope option[value="lesson:ICT10_B03"]').count());
      assert.equal(await page.locator('.scope option[value="lesson:ICT10_B12"]').count(),0);
      assert.equal(await page.locator('#bankCounts b').first().textContent(),M.scopeItems(bank10,'CS','all').length.toLocaleString('vi-VN'));
      pass('Hai định hướng ICT/CS lớp 10 có phạm vi đúng PPCT.');
    }
    await page.setViewportSize({width:390,height:844});await page.click('#preset10');await page.click('#generate');await page.waitForSelector('#output:not([hidden])');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    pass('Giao diện 390 px không tràn ngang khi tạo đề.');
    // A missing declared file means the whole grade is not eligible. Never silently reuse old data.
    const bank11=readBank(11),blocked=bank11.catalog.qfiles[0];
    await page.route('**/data/questions/'+blocked+'.js',r=>r.fulfill({status:503,body:'unavailable'}));
    await page.selectOption('#grade','11');await page.waitForFunction(()=>document.querySelector('#bankStatus').textContent.includes('Không thể tải đủ'));
    assert.equal(await page.locator('#generate').isDisabled(),true);assert.equal(await page.locator('#output').isVisible(),false);
    await page.unroute('**/data/questions/'+blocked+'.js');
    pass('Thiếu tệp ngân hàng: đóng chức năng tạo đề, không lấy dữ liệu khối cũ.');
    // Inert rendering even if a data field contains HTML/script markup.
    const firstId=bank12.catalog.qfiles[0],firstPath=path.join(root,'data','questions',firstId+'.js');
    const injected=M.parseQuestions(fs.readFileSync(firstPath,'utf8'),firstId,12);
    const target=injected.find(q=>q.type==='mcq');
    const payload='<img src="missing-matrix.png" onerror="window.__matrixInjected=1"><script>window.__matrixInjected=2</script>';
    target.q=payload;
    await page.route('**/data/questions/'+firstId+'.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:'(window.T=window.T||{L:{},Q:{}}).Q['+JSON.stringify(firstId)+']='+JSON.stringify(injected)+';'}));
    await page.selectOption('#grade','12');await ready(12);await page.locator('.scope').selectOption('lesson:'+firstId);
    const eligible=injected.filter(q=>q.type==='mcq'&&!M.reason(q,firstId)).length;
    await page.locator('.count').fill(String(eligible));await page.click('#generate');await page.waitForSelector('#output:not([hidden])');
    assert.ok((await page.locator('#examPrint').textContent()).includes(payload));
    assert.equal(await page.locator('#examPrint img,#examPrint script').count(),0);
    assert.equal(await page.evaluate(()=>window.__matrixInjected),undefined);
    await page.unroute('**/data/questions/'+firstId+'.js');
    pass('Chuỗi HTML/script trong dữ liệu chỉ hiển thị như văn bản, không thực thi.');
    assert.deepEqual(errors,[]);assert.deepEqual(ext,[]);
    const stored=await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));assert.deepEqual(stored,{local:0,session:0});
    assert.deepEqual(await context.cookies(),[]);
    pass('Không lỗi JavaScript, không kết nối ngoài, cookie, local/session storage.');
    console.log(log.length+' matrix browser checks passed.');
  }finally{if(b)await b.close();await new Promise(resolve=>s.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
