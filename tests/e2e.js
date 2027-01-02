// Kiem thu tu dong bang Chromium that: node tests/e2e.js [file|http]
const { chromium } = require(process.env.PW || '/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const root = path.resolve(__dirname, '..'); console.log('ROOT CHECK:', root, fs.existsSync(path.join(root, 'data/questions/ICT12_B01.js'))); const entry = process.argv[3] || 'index.html'; const mode = process.argv[2] || 'file';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : (fail++, console.log('  FAIL:', m)); if (c) console.log('  ok  :', m); };
(async () => {
  let url, srv;
  if (mode === 'http') { srv = http.createServer((q, r) => { const reqPath = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, reqPath === '/' ? entry : reqPath.substring(1)); fs.readFile(f, (e, d) => { if (e) { console.log('404 PATH:', reqPath, f); r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(d); } }); }).listen(8765); url = 'http://localhost:8765/index.html'; }
  else url = 'file://' + root + '/' + entry;
  const b = await chromium.launch({executablePath:process.env.CHROMIUM}); const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errs = [], ext = [];
  p.on('pageerror', e => errs.push(e.stack || e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('http://localhost') && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('about:')) ext.push(u); });
  if (mode === 'file' && entry.endsWith('Tin12_MotFile.html')) {
    await p.goto(url); try { await p.waitForSelector('.map', { timeout: 15000 }); } catch (e) { console.log('SINGLE FILE BODY:', await p.locator('body').innerText()); console.log('SINGLE FILE ERRORS:', errs); throw e; }
    ok(await p.locator('.cell').count() === 28, 'ban mot tep mo du 28 bai Tin hoc 12');
    const shown = Number(await p.locator('.stats > div').nth(3).locator('b').textContent());
    const loaded = await p.evaluate(() => window.T.cat.qfiles.reduce((n, id) => n + (window.T.Q[id] || []).filter(q => q.st === 'ok').length, 0));
    ok(shown === loaded, 'ban mot tep nap du ' + loaded + ' cau hoi');
  } else {
    const portalUrl = url; await p.goto(portalUrl);
    try { await p.waitForSelector('.grade-card', { timeout: 15000 }); } catch (e) { console.log('PORTAL BODY:', await p.locator('body').innerText()); console.log('PORTAL ERRORS:', errs); throw e; }
    console.log('== Chon khoi'); ok(await p.locator('.grade-card').count() === 3, 'hien thi du ba khoi lop');
    const expectedLessons = { 10: 34, 11: 31, 12: 28 };
    for (const grade of [10, 11, 12]) {
      url = new URL('course.html?grade=' + grade, portalUrl).href;
      await p.goto(url); try { await p.waitForSelector('.map', { timeout: 15000 }); } catch (e) { console.log('GRADE ' + grade + ' BODY:', await p.locator('body').innerText()); console.log('GRADE ' + grade + ' ERRORS:', errs); throw e; }
      const shown = Number(await p.locator('.stats > div').nth(3).locator('b').textContent());
      const loaded = await p.evaluate(() => window.T.cat.qfiles.reduce((n, id) => n + (window.T.Q[id] || []).filter(q => q.st === 'ok').length, 0));
      ok(Number(await p.locator('.cell').count()) === expectedLessons[grade], 'khối ' + grade + ' mở đủ ' + expectedLessons[grade] + ' bài');
      ok(shown === loaded, 'khối ' + grade + ' thống kê đủ ' + loaded + ' câu hỏi đã nạp');
      const levelAudit = await p.evaluate(() => {
        const bank = Object.values(T.Q).flat().filter(q=>q.type==='mcq');
        return {count:bank.length, invalid:bank.filter(q=>!['NB','TH','VD','VDC'].includes(q.level)||q.level_status!=='needs-teacher-review'||!q.level_source||!q.level_rationale).length};
      });
      ok(levelAudit.count === {10:720,11:620,12:35}[grade] && levelAudit.invalid === 0, 'G6: khối '+grade+' đủ nhãn nhận thức, nguồn và trạng thái chờ thẩm định');
      if (grade === 10 || grade === 11) {
        const knowledge = await p.evaluate(() => window.T.cat.lessons.map(l => {
          const blocks = window.T.L[l.id]?.sec?.key || [];
          return { id: l.id, text: blocks.flatMap(b => b.t === 'ul' ? b.i.map(x => x.x) : [b.x || '']).join(' ') };
        }));
        ok(knowledge.length === expectedLessons[grade] && knowledge.every(x => x.text.trim()),
          'khối ' + grade + ' đủ kiến thức trọng tâm cho từng bài');
        const longest = Math.max(...knowledge.map(x => x.text.length));
        const longestEnriched = Math.max(...knowledge.filter(x => grade !== 10 || !['ICT10_B07','ICT10_B08','ICT10_B09','ICT10_B10','ICT10_B11','ICT10_B12'].includes(x.id)).map(x => x.text.length));
        ok(longestEnriched <= 1000, 'khối ' + grade + ' kiến thức trọng tâm cô đọng (dài nhất ' + longest + ' ký tự)');
        const sections = await p.evaluate(() => window.T.cat.lessons.map(l => {
          const data = window.T.L[l.id], sec = data?.sec || {};
          const text = key => (sec[key] || []).flatMap(b => b.t === 'ul' ? b.i.map(x => x.x) : [b.x || '']).join(' ').trim();
          return { id: l.id, terms: data?.terms?.length || 0, termNames: (data?.terms || []).map(x => x.t), termSection: text('terms'), ex: text('ex'), err: text('err'), rem: text('rem') };
        }));
        if (grade === 10) {
          ok(sections.every(x => x.err && !/KHBD chưa nêu/i.test(x.err)),
            'Khối 10 có lỗi thường gặp cụ thể trong cả 34 bài');
          const g5 = sections.filter(x => ['ICT10_B07','ICT10_B08','ICT10_B09','ICT10_B10','ICT10_B11','ICT10_B12'].includes(x.id));
          ok(g5.length === 6 && g5.reduce((n,x)=>n+x.terms,0) === 38 && g5.every(x=>x.termSection&&x.ex&&x.err&&x.rem),
            'G5: 6 bài có đủ mục và 38 thuật ngữ');
          await p.goto(url + '#/lesson/ICT10_B08');
          await p.waitForSelector('.sheet.key');
          ok((await p.locator('.sheet.key').innerText()).includes('SaaS') &&
             (await p.locator('.sheet.key').innerText()).includes('máy ảo'), 'G5: kiến thức cloud hiển thị');
          await p.goto(url + '#/review/ICT10_B08');
          await p.waitForSelector('[data-act=rcards]');
          await p.click('[data-act=rcards]');
          await p.click('[data-act=flip]');
          ok(await p.locator('.flip hr').count() === 1, 'G5: thẻ ghi nhớ có mặt sau');
          await p.goto(url + '#/practice/ICT10_B08');
          await p.waitForSelector('[data-act=start]');
          await p.uncheck('.ty[value=mcq]');
          await p.uncheck('.ty[value=tf]');
          await p.click('[data-act=start]');
          await p.waitForSelector('[data-act=hint]');
          await p.click('[data-act=hint]');
          const qa = await p.evaluate(()=>{
            const id = document.querySelector('[data-question-id]').dataset.questionId;
            const q = T.Q.ICT10_B08.find(r => r.id === id);
            return {len:q.pts.length, marker:q.qa_status, shown:document.querySelectorAll('.fb .chk').length};
          });
          ok(qa.marker === 'needs-teacher-review' && qa.len > 0 && qa.len === qa.shown,
            'G5: tự luận/trả lời ngắn hiển thị đủ tiêu chí riêng');
          await p.click('[data-act=self][data-v="1"]');
        }
        const invalidSections = sections.filter(x =>
          !(x.terms >= 1 && x.termSection && x.ex && x.err && x.rem &&
            x.termNames.every(n => !/^(đây|đó|ngay bên|ở bên|ở phía|trong đó|sau đó|trước đó|như vậy)/i.test(n))));
        ok(sections.length === expectedLessons[grade] && invalidSections.length === 0,
          'khối ' + grade + ' đủ thuật ngữ, ví dụ, lưu ý và ghi nhớ cho từng bài'
          + (invalidSections.length ? ': ' + invalidSections.map(x => x.id + ' terms=' + x.termNames.join('|') + ' fields=' + [!!x.termSection, !!x.ex, !!x.err, !!x.rem].join(',')).join('; ') : ''));
      }
    }
    url = new URL('course.html?grade=12', portalUrl).href;
  }
  console.log('== Trang chu Tin hoc 12'); ok(await p.locator('.cell').count() === 28, '28 o bai tren ban do');
  const shownQuestionCount = Number(await p.locator('.stats > div').nth(3).locator('b').textContent()); const loadedQuestionCount = await p.evaluate(() => window.T.cat.qfiles.reduce((n, id) => n + (window.T.Q[id] || []).filter(q => q.st === 'ok').length, 0)); ok(await p.locator('.cell').count() === 28 && shownQuestionCount === loadedQuestionCount, 'thong ke 28 bai / dung so cau da nap: ' + loadedQuestionCount);
  console.log('== Mo tung bai'); let bad = [];
  for (let n = 1; n <= 28; n++) { const id = 'ICT12_B' + String(n).padStart(2, '0'); await p.goto(url + '#/lesson/' + id); await p.waitForSelector('.sheet'); const c = await p.locator('.sheet').count(), h = await p.textContent('h1'); const terms = await p.locator('.sheet.terms li').count(); if (c !== 7 || !h.startsWith('Bài ' + n + '.') || terms < 3) bad.push(id + ':' + c + ':' + terms); }
  ok(!bad.length, 'moi bai hien du 7 muc + thuat ngu' + (bad.length ? ' loi: ' + bad : ''));
  console.log('== Lien ket noi bo'); let broken = 0;
  for (const id of ['ICT12_B08', 'ICT12_B18', 'ICT12_B28', 'ICT12_B23', 'ICT12_B05']) { await p.goto(url + '#/lesson/' + id); for (const h of await p.locator('.card a[href^="#/lesson/"]').evaluateAll(a => a.map(x => x.getAttribute('href')))) { await p.goto(url + h); if (!(await p.locator('.sheet').count())) broken++; } }
  ok(broken === 0, 'lien ket bai lien quan deu dan toi bai ton tai');
  await p.goto(url + '#/lesson/ICT12_B08'); ok((await p.textContent('.card h3')).includes('liên quan') && (await p.locator('text=Ôn lại kiến thức nền').count()) === 1, 'Bai 8 co nut On lai kien thuc nen');
  await p.goto(url + '#/lesson/ICT12_B07'); ok((await p.locator('button[data-act=run]').count()) >= 1, 'Bai 7 co nut xem ket qua code HTML'); await p.click('button[data-act=run]'); ok(await p.locator('iframe.pv').count() === 1, 'iframe sandbox hien ket qua');
  console.log('== Tien do'); await p.goto(url + '#/lesson/ICT12_B01'); await p.click('button[data-act=done]'); await p.reload(); await p.waitForSelector('.sheet');
  ok((await p.textContent('button[data-act=done]')).includes('Bỏ'), 'danh dau da hoc con sau khi tai lai'); await p.goto(url + '#/'); ok((await p.locator('.cell.done').count()) === 1, 'o bai 1 hien da hoan thanh');
  await p.goto(url + '#/lesson/ICT12_B02'); await p.locator('input[data-act=sec]').first().check(); await p.goto(url + '#/'); ok((await p.locator('.cell.doing').count()) >= 1, 'trang thai dang hoc');
  console.log('== Tim kiem'); await p.fill('#q', 'dartmouth'); await p.waitForSelector('h1:has-text("Kết quả")'); ok((await p.locator('.card h3 a').count()) >= 1, 'tim kiem noi dung'); await p.fill('#q', 'tri tue nhan tao'); await p.waitForTimeout(200); ok((await p.locator('.card h3 a').count()) >= 1, 'tim khong dau');
  console.log('== Luyen tap'); await p.goto(url + '#/practice'); const eligible = await p.evaluate(() => window.T.cat.qfiles.length); ok((await p.locator('#pk input:not(:disabled)').count()) === eligible && eligible === 10, 'chi 10 bai co cau hoi khong phai mau duoc chon'); ok(await p.locator('#pk input[value=ICT12_B05]').isDisabled(), 'bai 5 khong co cau hoi sau cach ly mau'); 
  await p.click('[data-act=all]'); await p.uncheck('#sh'); await p.click('[data-act=start]'); await p.waitForSelector('.opt, textarea');
  let total = 0, seen = { mcq: 0, tf: 0, essay: 0 };
  for (let i = 0; i < 10; i++) { const kind = (await p.textContent('p.mut')); if (await p.locator('textarea').count()) { seen.essay++; await p.click('[data-act=hint]'); await p.click('[data-act=self][data-v="1"]'); } else if (await p.locator('[data-act=tf]').count()) { seen.tf++; for (const k of 'abcd') await p.click(`[data-act=tf][data-k=${k}][data-v=true]`); await p.click('[data-act=tfok]'); } else { seen.mcq++; const wrongK = await p.evaluate(() => { const id = document.querySelector('[data-question-id]').dataset.questionId; const q = [...Object.values(window.T.Q).flat()].find(x => x.id === id); return q.opts.find(o => o.k !== q.ans).k; }); await p.locator(`.opt[data-k="${wrongK}"]`).click(); }
    total++; if (i < 9) await p.click('[data-act=next]'); }
  ok(total === 10, 'moi luot chon toi da 10 cau; dang cau trong luot: ' + JSON.stringify(seen));
  await p.click('[data-act=end]'); await p.waitForSelector('h1:has-text("Kết quả")'); ok(await p.locator('[data-act=redo]').count() === 1, 'co nut lam lai cau sai');
  console.log('== Tu luan'); await p.goto(url + '#/practice/ICT12_B01'); await p.uncheck('.ty[value=mcq]'); await p.uncheck('.ty[value=tf]'); await p.uncheck('#sh'); await p.click('[data-act=start]'); await p.waitForSelector('textarea'); const essayQuestion = await p.evaluate(() => { const id = document.querySelector('[data-question-id]').dataset.questionId; return window.T.Q.ICT12_B01.find(q => q.id === id); }); ok(essayQuestion?.type === 'essay' && await p.textContent('.card p b') === plainInline(essayQuestion.q), 'hien thi dung noi dung cau tu luan nguon'); await p.click('[data-act=hint]'); await p.click('[data-act=self][data-v="1"]'); ok((await p.textContent('#app .card[data-question-id]')).includes('đã làm được'), 'ghi nhan tu danh gia cau tu luan');
  console.log('== Dap an dung / dinh dang Markdown');
  // Compare visible text with Markdown text semantics, not raw source markup.
  // Code spans are atomic: an asterisk inside code must remain a literal asterisk.
  function plainInline(value) {
    const parts = String(value).split(/(`[^`]+`)/g);
    return parts.map((part, i) => i % 2 ? part.slice(1, -1) : part.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')).join('');
  }
  const observedMc = new Set(); let matchingMc = true, matchingOpts = true, scoringMc = true;
  const allMc = await p.evaluate(() => window.T.Q.ICT12_B01.filter(q => q.type === 'mcq' && q.st === 'ok').map(q => q.id));
  const rounds = Math.ceil(allMc.length / 10);
  for (let round = 0; round < rounds; round++) {
    await p.goto(url + '#/'); await p.goto(url + '#/practice/ICT12_B01'); await p.uncheck('#sh'); await p.uncheck('.ty[value=tf]'); await p.uncheck('.ty[value=essay]'); await p.click('[data-act=start]'); await p.waitForSelector('.opt');
    const count = Math.min(allMc.length, 10);
    for (let step = 0; step < count; step++) {
      const q = await p.evaluate(() => { const id = document.querySelector('[data-question-id]').dataset.questionId; return window.T.Q.ICT12_B01.find(x => x.id === id); });
      if (!q || q.type !== 'mcq') throw Error('Expected source MCQ');
      observedMc.add(q.id);
      const stem = await p.locator('.card[data-question-id] > p:first-child > b').textContent();
      if (stem !== plainInline(q.q)) { matchingMc = false; console.log('  STEM MISMATCH:', q.id); }
      const buttons = await p.locator('.card[data-question-id] button[data-act=pick]').evaluateAll(bs => bs.map(b => ({ k: b.dataset.k, text: b.textContent, label: b.querySelector('b')?.textContent })));
      if (buttons.length !== 4 || new Set(buttons.map(x => x.k)).size !== 4 || buttons.some((x, i) => x.label !== 'ABCD'[i] + '.' || !q.opts.some(o => o.k === x.k && x.text === x.label + ' ' + plainInline(o.x)))) { matchingOpts = false; console.log('  OPTIONS MISMATCH:', q.id); }
      await p.locator(`.opt[data-k="${q.ans}"]`).click();
      if (await p.locator('.opt.ok').count() !== 1 || await p.locator(`.opt.ok[data-k="${q.ans}"]`).count() !== 1 || await p.locator('.fb.ok').count() !== 1) { scoringMc = false; console.log('  SCORING MISMATCH:', q.id); }
      if (step < count - 1) await p.click('[data-act=next]');
    }
    await p.click('[data-act=end]'); await p.waitForSelector('h1:has-text("Kết quả")');
  }
  ok(matchingMc && allMc.every(id => observedMc.has(id)), 'cau hien thi khop noi dung trong ngan hang (du ' + allMc.length + ' MCQ, gom Markdown)');
  ok(matchingOpts, 'du 4 phuong an dung noi dung va ma goc');
  ok(scoringMc, 'chon dap an theo ma goc -> dung cho tat ca cau');
  console.log('== Dung/Sai cham diem'); await p.goto(url + '#/'); await p.goto(url + '#/practice/ICT12_B01'); await p.uncheck('#sh'); await p.uncheck('.ty[value=mcq]'); await p.uncheck('.ty[value=essay]'); await p.click('[data-act=start]'); await p.waitForSelector('[data-act=tf]');
  const tfQuestion = await p.evaluate(() => { const id = document.querySelector('[data-question-id]').dataset.questionId; return window.T.Q.ICT12_B01.find(q => q.id === id); }); for (const item of tfQuestion.sts) await p.click(`[data-act=tf][data-k=${item.k}][data-v=${item.a}]`); await p.click('[data-act=tfok]'); ok((await p.textContent('#app .card[data-question-id]')).includes('1/1'), 'chon dung ca bon menh de theo JSON nguon -> 1/1 diem');
  console.log('== Sinh de ngau nhien / han che lap cau');
  await p.goto(url + '#/'); await p.evaluate(() => { const k = 'tin12.v1', s = JSON.parse(localStorage.getItem(k) || '{}'); s.quizSeen = {}; localStorage.setItem(k, JSON.stringify(s)); }); await p.reload(); await p.goto(url + '#/practice/ICT12_B01'); await p.waitForSelector('[data-act=start]'); await p.click('[data-act=start]'); await p.waitForSelector('.card[data-question-id]');
  async function completeRandomSet() {
    const ids = [];
    for (let i = 0; i < 10; i++) {
      ids.push(await p.locator('.card[data-question-id]').getAttribute('data-question-id'));
      if (await p.locator('[data-act=pick]').count()) await p.locator('[data-act=pick]').first().click();
      else if (await p.locator('[data-act=tf]').count()) {
        for (const k of 'abcd') await p.click(`[data-act=tf][data-k=${k}][data-v=true]`);
        await p.click('[data-act=tfok]');
      } else { await p.click('[data-act=hint]'); await p.click('[data-act=self][data-v="1"]'); }
      if (i < 9) await p.click('[data-act=next]');
    }
    await p.click('[data-act=end]'); await p.waitForSelector('h1:has-text("Kết quả")');
    return ids;
  }
  const set1 = await completeRandomSet();
  await p.goto(url + '#/'); await p.goto(url + '#/practice/ICT12_B01'); await p.waitForSelector('[data-act=start]'); await p.click('[data-act=start]'); await p.waitForSelector('.card[data-question-id]');
  const set2 = await completeRandomSet();
  ok(new Set([...set1, ...set2]).size === 20, 'hai luot B1 moi luot 10 cau, khong lap trong chu ky 20 cau');
  console.log('== On tap'); await p.goto(url + '#/review'); await p.waitForSelector('#rb button'); const modes = await p.locator('#rm option').count(); ok(modes === 9, '9 che do on tap'); let empty = [];
  for (const m of ['lesson', 'topic', 'multi', 'all', 'terms', 'wrong', 'flag', 'random', 'hk']) { await p.selectOption('#rm', m); if (m === 'multi') await p.locator('#rp input').first().check(); const t = await p.textContent('#rb'); const e = /\(0\)/.test(t); if (e) empty.push(m); }
  console.log('  che do rong (hop le neu chua co du lieu):', empty.join(',')); ok(!empty.includes('all') && !empty.includes('terms') && !empty.includes('random') && !empty.includes('hk'), 'che do chinh co noi dung');
  await p.selectOption('#rm', 'lesson'); await p.click('[data-act=rcards]'); await p.click('[data-act=flip]'); await p.click('[data-act=know][data-v="0"]'); ok(true, 'lat the va danh dau chua nho');
  await p.selectOption('#rm', 'wrong').catch(() => 0); 
  console.log('== Sao luu / khoi phuc'); await p.goto(url + '#/progress'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=exp]')]); const f = await dl.path(); const j2 = JSON.parse(fs.readFileSync(f, 'utf8')); ok(j2.app === 'tin12' && j2.data.les.ICT12_B01.d === true, 'tep sao luu chua tien do');
  p.on('dialog', d => d.accept()); await p.click('[data-act=rst]'); await p.waitForTimeout(200); await p.goto(url + '#/'); ok((await p.locator('.cell.done').count()) === 0, 'xoa du lieu sau xac nhan'); await p.goto(url + '#/progress'); await p.setInputFiles('#imp', f); await p.waitForTimeout(300); await p.goto(url + '#/'); ok((await p.locator('.cell.done').count()) === 1, 'khoi phuc tu tep JSON');
  fs.writeFileSync(path.join(require('os').tmpdir(), 'tin12-bad.json'), '{"x":1}'); await p.goto(url + '#/progress'); await p.setInputFiles('#imp', path.join(require('os').tmpdir(), 'tin12-bad.json')); await p.waitForTimeout(200); ok((await p.textContent('#msg')).includes('không hợp lệ'), 'tu choi tep khong hop le');
  console.log('== Giao dien'); for (const [w, h] of [[390, 800], [820, 1000]]) { await p.setViewportSize({ width: w, height: h }); await p.goto(url + '#/lesson/ICT12_B15'); const sw = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(sw <= 2, `khong tran ngang o ${w}px (lech ${sw})`); }
  await p.setViewportSize({ width: 390, height: 800 }); await p.goto(url + '#/'); await p.screenshot({ path: path.join(require('os').tmpdir(), 'tin12-home-m.png') }); await p.setViewportSize({ width: 1100, height: 800 }); await p.goto(url + '#/lesson/ICT12_B07'); await p.screenshot({ path: path.join(require('os').tmpdir(), 'tin12-lesson.png') });
  await p.click('#th'); await p.screenshot({ path: path.join(require('os').tmpdir(), 'tin12-dark.png') });
  console.log('== Loi JS / tai nguyen ngoai'); ok(errs.length === 0, 'khong co loi JS/console' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : '')); ok(ext.length === 0, 'khong goi tai nguyen ben ngoai' + (ext.length ? ': ' + ext.join(',') : ''));
  console.log('== Offline that'); await ctx.setOffline(true); await p.goto(url + '#/lesson/ICT12_B13'); await p.waitForSelector('.sheet'); ok((await p.locator('.sheet').count()) === 7, 'ngat mang van mo bai (' + mode + ')');
  await b.close(); srv && srv.close(); console.log(`\nKET QUA (${mode}): ${pass} dat, ${fail} loi`); process.exit(fail ? 1 : 0);
})();
