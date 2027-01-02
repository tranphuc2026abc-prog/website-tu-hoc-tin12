(() => {
'use strict';
const T = window.T = window.T || { L: {}, Q: {} };
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inl = s => { const k = []; s = esc(s).replace(/`([^`]+)`/g, (_, c) => '\0' + (k.push('<code>' + c + '</code>') - 1) + '\0').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>'); return s.replace(/\0(\d+)\0/g, (_, i) => k[i]); };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SECT = { obj: 'Mục tiêu bài học', key: 'Kiến thức trọng tâm', terms: 'Thuật ngữ & Từ khóa cốt lõi', ex: 'Ví dụ & Minh họa minh chứng', steps: 'Quy trình thực hành / Các bước thao tác', err: 'Lỗi thường gặp & Cách khắc phục', rem: 'Nội dung cần ghi nhớ' };
const KEYS = Object.keys(SECT); let KEY = 'tin12.v1';
let C, S, mem = false, run = null, rv = { mode: 'lesson', p: '' }, codes = [];

/* ---------- lưu trữ trên thiết bị ---------- */
const blank = () => ({ v: 1, les: {}, ans: {}, cards: {}, hist: [], quizSeen: {}, last: null, th: null, tfm: 0 });
function loadS() {
  try { const r = localStorage.getItem(KEY); S = r ? JSON.parse(r) : blank(); } catch (e) { S = blank(); mem = true; }
  normalizeState();
  if (mem) $('#warn').hidden = false;
}
function normalizeState() {
  if (!S || typeof S !== 'object' || Array.isArray(S)) S = blank();
  const b = blank(); for (const k in b) if (S[k] === undefined) S[k] = b[k];
  const map = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  S.les = Object.fromEntries(Object.entries(map(S.les)).filter(([id,l])=>L(id) && l && typeof l==='object' && !Array.isArray(l)).map(([id,l])=>[id,{s:Array.from({length:7},(_,i)=>Array.isArray(l.s)&&l.s[i]?1:0),d:!!l.d,r:!!l.r,o:Number.isFinite(Number(l.o))&&Math.abs(Number(l.o))<8640000000000000?Number(l.o):0,changed:!!l.changed}]));
  S.ans=map(S.ans); S.cards=map(S.cards); S.quizSeen=map(S.quizSeen);
  S.hist=(Array.isArray(S.hist)?S.hist:[]).filter(h=>h&&h.sc!=null&&Number.isFinite(Number(h.t))&&Math.abs(Number(h.t))<8640000000000000&&Number.isInteger(Number(h.n))&&Number(h.n)>0&&Number.isFinite(Number(h.sc))&&Number(h.sc)>=0&&Number(h.sc)<=10).map(h=>({
    t:Number(h.t),title:String(h.title||''),n:Number(h.n),sc:Number(h.sc),type:h.type==='practice'?'practice':'exam',
    ...(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(h.cloud_id||''))?{cloud_id:h.cloud_id}:{})
  }));
  if(!L(S.last))S.last=null;
}
function activeUserId() {
  try { return JSON.parse(localStorage.getItem('tin12.supabase.session') || 'null')?.user?.id || null; } catch (_) { return null; }
}
let storageUser = null;
const save = () => {
  if (activeUserId() !== storageUser) { location.reload(); return; }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { mem = true; $('#warn').hidden = false; return; }
  try { document.dispatchEvent(new Event('tin12:progress-changed')); } catch (_) {}
};

/* ---------- tiện ích dữ liệu ---------- */
const L = id => C?.lessons?.find(l => l.id === id);
const scopedLessons = () => T.viewTrack && T.viewTrack!=='all' && C.curriculum?.tracks?.[T.viewTrack] ? C.lessons.filter(l=>C.curriculum.tracks[T.viewTrack].lessons.includes(l.id)) : C.lessons;
const scopeHas = id => scopedLessons().some(l=>l.id===id);
const scopeText = () => C.grade===10 ? (T.viewTrack==='ICT'?'Phạm vi: Tin học ứng dụng (ICT) – PPCT 2026–2027.':T.viewTrack==='CS'?'Phạm vi: Khoa học máy tính (CS) – PPCT 2026–2027.':'Phạm vi: kho tham khảo gộp hai định hướng; chọn ICT hoặc CS để theo PPCT.') : '';

const ls = id => S.les[id] || { s: [] };
const mk = id => S.les[id] || (S.les[id] = { s: [0, 0, 0, 0, 0, 0, 0] });
const status = id => { const l = ls(id); return l.d ? 'done' : (l.o || (l.s || []).some(Boolean)) ? 'doing' : 'todo'; };
const pct = id => { const l = ls(id); return l.d ? 100 : Math.round((l.s || []).filter(Boolean).length / 7 * 100); };
const ST = { todo: 'Chưa học', doing: 'Đang học', done: 'Đã hoàn thành' };
// st=ok reflects technical usability, not human curriculum approval.
const isApprovedQuestion = q => q && q.st === 'ok';
const allQuestions = () => C.qfiles.filter(scopeHas).flatMap(i => T.Q[i] || []);
const QS = () => allQuestions().filter(isApprovedQuestion);
const qOf = id => (T.Q[id] || []).filter(isApprovedQuestion);
let summarized = false;
const countFor = id => summarized ? C.summary[id].questions : qOf(id).length;
const termsFor = id => summarized ? C.summary[id].terms : T.L[id].terms.length;
const pendingQuestions = () => allQuestions().filter(q => q && q.st === 'review');
const lnk = id => `<a href="#/lesson/${id}">${esc(L(id).title)}</a>`;
const remItems = id => (T.L[id].sec.rem.find(b => b.t === 'ul') || { i: [] }).i.map(n => n.x);
const cardsOf = ids => ids.flatMap(id => {
  const base = [...(T.L[id].terms || []).map((t, i) => ({ id: id + '-T' + i, l: id, f: t.t, b: t.d, k: 'Thuật ngữ' })), ...remItems(id).map((x, i) => ({ id: id + '-R' + i, l: id, f: 'Ghi nhớ – ' + L(id).title, b: x, k: 'Ghi nhớ' }))];
  return base.length ? base : qOf(id).filter(q => q.type === 'essay' && q.hint).map(q => ({ id: id + '-Q-' + q.id, l: id, f: q.q, b: q.hint, k: 'Câu tự luận' }));
});
const termCards = ids => cardsOf(ids).filter(c => c.k === 'Thuật ngữ');

/* ---------- hiển thị nội dung bài ---------- */
const ul = it => '<ul>' + it.map(n => '<li>' + inl(n.x) + (n.c ? ul(n.c) : '') + '</li>').join('') + '</ul>';
function blk(b) {
  if (b.t === 'h3') return '<h3>' + inl(b.x) + '</h3>';
  if (b.t === 'ul') return ul(b.i);
  if (b.t === 'p') return '<p>' + inl(b.x) + '</p>';
  if (b.t === 'tb') return '<table>' + b.r.map((r, i) => '<tr>' + r.map(c => (i ? '<td>' : '<th>') + inl(c) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>';
  const run = b.l === 'html' ? ` <button class="btn sm" data-act="run" data-i="${codes.push(b.x) - 1}">Xem kết quả</button>` : '';
  return `<pre tabindex="0" role="region" aria-label="Đoạn mã có thể cuộn"><code>${esc(b.x)}</code></pre>` + (run ? `<div class="row">${run}</div>` : '');
}
const prog = p => `<div class="bar" role="progressbar" aria-label="Tiến độ hoàn thành" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
const chip = id => { const s = status(id); return `<span class="chip ${s}">${ST[s]}</span>`; };

/* ---------- các trang ---------- */
function home() {
  const n=scopedLessons().length,d=scopedLessons().filter(l=>status(l.id)==='done').length,g=scopedLessons().filter(l=>status(l.id)==='doing').length;
  const nxt=scopedLessons().find(l=>status(l.id)!=='done'),last=S.last&&scopeHas(S.last)&&L(S.last);
  const terms=scopedLessons().reduce((a,l)=>a+termsFor(l.id),0),questions=scopedLessons().reduce((a,l)=>a+countFor(l.id),0),pctAll=Math.round(d/n*100);
  const continueLink=last?'<a class="btn pri" href="#/lesson/'+last.id+'">▶ Tiếp tục học</a>':'<a class="btn pri" href="#/lesson/'+scopedLessons()[0].id+'">▶ Bắt đầu học ngay</a>';
  const nextLink=nxt?'<a class="btn" href="#/lesson/'+nxt.id+'">Bài tiếp theo: '+esc(nxt.title)+'</a>':'';
  return `<section class="hero">
    <span class="eyebrow">✦ DIGITAL LEARNING HUB · TIN HỌC ${C.grade || 12}</span>
    <h1>Chạm công nghệ.<br>Kiến tạo tương lai.</h1>
    <p class="sub">Không gian học tập số – Kết nối tri thức với cuộc sống</p>${scopeText()?'<p>'+esc(scopeText())+'</p>':''}
    <p>Khám phá ${n} bài học, hệ thống kiến thức, luyện tập tương tác và theo dõi hành trình chinh phục ${esc(C.courseTitle || `Tin học ${C.grade || 12}`)} của em.</p>
    <div class="row">${continueLink}${nextLink}</div>
  </section>
  <div class="stats">
    <div><b>${n}</b>bài học trong chương trình</div><div><b>${d}</b>bài đã hoàn thành</div><div><b>${g}</b>bài đang học</div><div><b>${questions}</b>câu hỏi luyện tập</div><div><b>${terms}</b>thuật ngữ cốt lõi</div>
  </div>
  <section class="card" style="padding:20px 22px">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><h2 style="margin-bottom:3px">🚀 Hành trình học tập</h2><span class="mut">Tiến độ hoàn thành các bài học của em</span></div><strong style="font-size:1.5rem;color:var(--primary)">${pctAll}%</strong></div>
    <div style="margin-top:13px">${prog(pctAll)}</div>
    <p class="mut" style="margin:8px 0 0">${d}/${n} bài học đã hoàn thành · ${n-d} bài đang chờ khám phá</p>
  </section>
  <h2 style="margin-top:30px">⚡ Trạm học tập</h2>
  <div class="quick-grid">
    <a class="quick-card" href="#/lessons"><span class="quick-icon">▦</span><span><b>Kho bài học</b><small>Khám phá ${n} bài theo chủ đề</small></span><span class="quick-arrow">↗</span></a>
    <a class="quick-card" href="#/review"><span class="quick-icon purple">◈</span><span><b>Ôn tập thông minh</b><small>Thẻ ghi nhớ và kiến thức trọng tâm</small></span><span class="quick-arrow">↗</span></a>
    <a class="quick-card" href="#/practice"><span class="quick-icon cyan">⌘</span><span><b>Phòng luyện tập</b><small>${questions} câu hỏi theo từng bài</small></span><span class="quick-arrow">↗</span></a>
    <a class="quick-card" href="#/progress"><span class="quick-icon green">◴</span><span><b>Hồ sơ tiến độ</b><small>Xem kết quả và sao lưu dữ liệu</small></span><span class="quick-arrow">↗</span></a>
  </div>
  <div class="section-head"><div><span class="topic">LEARNING ROADMAP</span><h2>🧭 Bản đồ ${n} bài học</h2><p class="mut">Chọn một bài để bắt đầu hoặc tiếp tục hành trình.</p></div><a class="btn sm" href="#/lessons">Xem toàn bộ bài học →</a></div>
  ${C.topics.map((t,i)=>scopedLessons().some(l=>l.topic===i)?'<div class="topic">'+esc(t)+'</div><div class="map">'+scopedLessons().filter(l=>l.topic===i).map(l=>'<a class="cell '+status(l.id)+'" href="#/lesson/'+l.id+'" title="'+esc(l.title)+' – '+ST[status(l.id)]+'">'+l.n+'</a>').join('')+'</div>':'').join('')}
  <section class="bottom-banner"><span class="bottom-code">&lt;learn /&gt;</span><div><b>Mỗi ngày một bước tiến công nghệ</b><p>Học chủ động · Thực hành thường xuyên · Sáng tạo không giới hạn</p></div><a class="btn pri" href="#/practice">Thử thách bản thân →</a></section>`;
}
function lessons() {
  return `<h1>Danh mục bài học</h1><div class="row"><input id="lf" type="search" placeholder="Lọc theo tên bài…" aria-label="Lọc bài"><select id="sf" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div><div id="ll"></div>`;
}
function lessonList() {
  const q = norm($('#lf').value), s = $('#sf').value;
  $('#ll').innerHTML = C.topics.map((t, i) => { const r = scopedLessons().filter(l => l.topic === i && (!s || status(l.id) === s) && norm(l.title + ' ' + l.id).includes(q)); return r.length ? `<div class="topic">${esc(t)}</div>` + r.map(l => `<a class="les" href="#/lesson/${l.id}"><span class="n">${l.n}</span><span class="t">${esc(l.title)}<br><span class="mut">${l.id} · ${l.tiet} tiết · ${countFor(l.id)} câu hỏi nguồn</span></span>${chip(l.id)}</a>`).join('') : ''; }).join('') || '<p>Không có bài nào khớp. Hãy xóa bộ lọc.</p>';
}
function lesson(id) {
  const m = L(id); if(m&&!scopeHas(id)) return `<h1>Bài ngoài phạm vi định hướng</h1><p>Chọn định hướng phù hợp hoặc mở kho tham khảo để xem bài này. <a href="#/lessons">Về danh mục</a>.</p>`; if (!m || !T.L[id]) return `<h1>Không tìm thấy bài</h1><p>Mã bài “${esc(id)}” không có trong danh mục. <a href="#/lessons">Về danh mục bài học</a>.</p>`;
  const d = T.L[id], l = mk(id);
  // Merely viewing a cached lesson must not overwrite newer progress from another device.
  if (!l.o || S.last !== id) { if (!l.o) l.o = Date.now(); S.last = id; save(); } codes = [];
  const scoped=scopedLessons(), i = scoped.findIndex(l=>l.id===id), pv = scoped[i - 1], nx = scoped[i + 1], relation=C.rel[id], r={pre:relation.pre.filter(scopeHas),rel:relation.rel.filter(scopeHas)}, nq = qOf(id).length;
  const isGrade10 = C.grade === 10;
  const sectionTitles = isGrade10 ? { ...SECT, terms: 'Thuật ngữ, cú pháp và ví dụ', ex: 'Ví dụ và bài tập', steps: 'Thực hành và vận dụng', rem: 'Tổng kết và tự kiểm tra' } : SECT;
  const rl = (a, t) => a.length ? `<p><b>${t}:</b> ${a.map(lnk).join(' · ')}</p>` : '';
  return `<p class="mut">${esc(C.topics[m.topic])} · ${m.tiet} tiết · ${m.id}</p><h1>${esc(m.title)}</h1>${prog(pct(id))}
<div class="row toc">${KEYS.map((k, j) => `<a href="#" data-act="go" data-k="${k}">${j + 1}. ${['Mục tiêu','Trọng tâm','Thuật ngữ','Ví dụ','Thực hành','Lỗi thường gặp','Ghi nhớ'][j]}</a>`).join('')}</div>
${KEYS.map((k, j) => `<section class="sheet ${k}" id="s-${k}"><h2>${j + 1}. ${esc(C.grade === 11 && k === 'steps' ? 'Nội dung học tập chi tiết' : sectionTitles[k])}</h2>${d.sec[k].map(blk).join('')}<label class="chk"><input type="checkbox" data-act="sec" data-j="${j}" ${l.s[j] ? 'checked' : ''}> Đã nắm phần này</label></section>`).join('')}
${!r.pre.length && !r.rel.length ? '' : `<div class="card"><h3>Kiến thức liên quan</h3>${r.pre.length ? `<a class="btn" href="#/lesson/${r.pre[r.pre.length - 1]}">Ôn lại kiến thức nền</a>` : ''}${rl(r.pre, 'Cần học trước')}${rl(r.rel, 'Bài có nội dung liên quan')}</div>`}
<div class="row"><button class="btn pri" data-act="done">${l.d ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'}</button><button class="btn" data-act="flag">${l.r ? 'Bỏ đánh dấu cần ôn lại' : 'Đánh dấu cần ôn lại'}</button>
${nq ? `<a class="btn" href="#/practice/${id}">Luyện tập bài này (${nq} câu)</a>` : '<span class="mut">Chưa có câu hỏi đủ điều kiện kỹ thuật cho bài này – hãy ôn bằng thẻ ghi nhớ.</span>'}<a class="btn" href="#/review/${id}">Ôn bằng thẻ ghi nhớ</a></div>
<div class="row">${pv ? `<a class="btn" href="#/lesson/${pv.id}">← ${esc(pv.title)}</a>` : ''}<a class="btn" href="#/lessons">Danh mục</a>${nx ? `<a class="btn" href="#/lesson/${nx.id}">${esc(nx.title)} →</a>` : ''}</div>`;
}

/* ---------- luyện tập / kiểm tra ---------- */
function practice(pre) {
  const byL = scopedLessons().map(l => ({ l, n: qOf(l.id).length }));
  const pending = pendingQuestions().length;
  return `<h1>Luyện tập và kiểm tra</h1><p>Ngân hàng hiện có <b>${QS().length}</b> câu đủ điều kiện kỹ thuật để tự luyện (chưa xác nhận duyệt chuyên môn toàn bộ): ${QS().filter(q => q.type === 'mcq').length} trắc nghiệm bốn lựa chọn, ${QS().filter(q => q.type === 'tf').length} đúng/sai (nhiều ý), ${(C.grade === 10 || C.grade === 11) ? QS().filter(q => q.type === 'short').length + ' trả lời ngắn, ' : ''}${QS().filter(q => q.type === 'essay').length} luyện tập/vận dụng. Bài chưa có câu hỏi đạt cổng kỹ thuật sẽ không chọn được; có thể học bài và ôn bằng thẻ ghi nhớ.</p>${pending ? `<p class="mut">Có ${pending} câu đang chờ giáo viên rà soát; hệ thống tạm thời không đưa các câu này vào luyện tập hoặc kiểm tra.</p>` : ''}
<p class="mut">Mỗi lượt bắt đầu, hệ thống chọn câu hỏi ngẫu nhiên và ưu tiên câu chưa xuất hiện ở các lượt gần đây của cùng phạm vi. Khi đã dùng hết ngân hàng, hệ thống tự mở chu kỳ mới.</p>
<div class="card"><h3>1. Chọn bài</h3><div class="row"><button class="btn sm" data-act="all">Chọn tất cả</button><button class="btn sm" data-act="none">Bỏ chọn</button></div><div class="pick" id="pk">${byL.map(({ l, n }) => `<label><input type="checkbox" value="${l.id}" ${n ? '' : 'disabled'} ${n && pre === l.id ? 'checked' : ''}> ${l.n}. ${esc(l.title.replace(/^Bài \d+\.\s*/, ''))} <span class="mut">(${n})</span></label>`).join('')}</div></div>
<div class="card"><h3>2. Dạng câu hỏi và cách làm</h3><div class="row">${[['mcq', 'Trắc nghiệm 4 lựa chọn'], ['tf', 'Đúng/Sai'], ...((C.grade === 10 || C.grade === 11) ? [['short', 'Trả lời ngắn (tự đánh giá)']] : []), ['essay', 'Luyện tập / Vận dụng']].map(([k, v]) => `<label><input type="checkbox" class="ty" value="${k}" checked> ${v}</label>`).join('')}</div>
<p class="mut">Mỗi lượt lấy tối đa 10 câu ngẫu nhiên từ các bài và dạng đã chọn; nếu ngân hàng phù hợp có ít hơn 10 câu, hệ thống dùng tất cả câu phù hợp.</p><div class="row"><label><input type="checkbox" id="sh" checked> Trộn thứ tự câu và phương án</label></div>
<div class="row"><label><input type="radio" name="md" value="p" checked> Luyện tập: có đáp án ngay sau mỗi câu</label><label><input type="radio" name="md" value="e"> Kiểm tra: chấm khi nộp bài</label></div>
<div class="row"><label><input type="checkbox" id="tfm" ${S.tfm ? 'checked' : ''}> Câu Đúng/Sai chấm theo thang 0,1 – 0,25 – 0,5 – 1 điểm</label></div><p class="mut">Mặc định mỗi nhận định đúng được 1/4 điểm của câu (quy tắc của website). Thang 0,1–0,25–0,5–1 là cấu trúc đề thi tốt nghiệp THPT từ năm 2025; hồ sơ nguồn không quy định điểm, hãy đối chiếu văn bản hiện hành khi dùng chính thức.</p></div>
<button class="btn pri" data-act="start">Bắt đầu</button>`;
}
function drawQuestions(pool, count, scopeKey, shuffleOrder) {
  const all = pool.slice();
  if (!all.length) return [];
  let seen = Array.isArray(S.quizSeen[scopeKey]) ? S.quizSeen[scopeKey].filter(id => all.some(q => q.id === id)) : [];
  let fresh = shuf(all.filter(q => !seen.includes(q.id)));
  // Khi đã dùng hết câu hỏi trong chu kỳ, tự động bắt đầu chu kỳ mới.
  if (!fresh.length) { seen = []; fresh = shuf(all); }
  const chosen = fresh.slice(0, count);
  if (chosen.length < count) {
    const picked = new Set(chosen.map(q => q.id));
    chosen.push(...shuf(all.filter(q => !picked.has(q.id))).slice(0, count - chosen.length));
  }
  S.quizSeen[scopeKey] = [...new Set([...seen, ...chosen.map(q => q.id)])];
  save();
  return shuffleOrder ? shuf(chosen) : chosen.sort((a, b) => all.indexOf(a) - all.indexOf(b));
}
function start(list, o) {
  if (!list.length) { app.insertAdjacentHTML('beforeend', '<p class="fail">Không có câu hỏi phù hợp để bắt đầu.</p>'); return; }
  run = { list, i: 0, r: {}, o: {}, ex: !!o.ex, shuffle: o.shuffle, title: o.title || 'Bài làm' };
  list.forEach(q => { if (q.type === 'mcq') run.o[q.id] = o.shuffle ? shuf(q.opts) : q.opts; });
  show();
}
const gradable = q => q.type !== 'essay' && q.type !== 'short';
function pts(q, r) {
  if (q.type === 'mcq') return r.sel === q.ans ? 1 : 0;
  const n = q.sts.filter(s => r.sel && r.sel[s.k] === s.a).length;
  return S.tfm ? [0, .1, .25, .5, 1][n] : n / q.sts.length;
}
function record(q, r) {
  const a = S.ans[q.id] || (S.ans[q.id] = { n: 0 });
  a.n++; a.t = Date.now();
  if (q.type === 'essay' || q.type === 'short') a.ok = !!r.self; else { r.pt = pts(q, r); a.ok = r.pt === 1; a.pt = r.pt; }
  save();
}
function show() {
  // Ghi nhớ vị trí cuộn trước khi dựng lại câu hỏi để không làm người học bị đưa về đầu trang.
  const scrollTop = window.scrollY;
  const oldFocus=document.activeElement, keyboardFocus=oldFocus?.matches(':focus-visible'), oldAct=oldFocus?.dataset?.act, oldKey=oldFocus?.dataset?.k, oldValue=oldFocus?.dataset?.v;
  const q = run.list[run.i], r = run.r[q.id] || (run.r[q.id] = {}), n = run.list.length, fin = !!r.done;
  const fbk = (ok, t) => `<div class="fb ${ok ? 'ok' : 'no'}" role="status" tabindex="-1"><b>${ok ? 'Chính xác.' : 'Chưa đúng.'}</b> ${t}</div>`;
  let b = '';
  if (q.type === 'mcq') {
    const o = run.o[q.id];
    b = o.map((x, j) => { let c = 'opt'; if (fin && !run.ex) c += x.k === q.ans ? ' ok' : r.sel === x.k ? ' no' : ''; else if (r.sel === x.k) c += ' sel'; return `<button class="${c}" data-act="pick" data-k="${x.k}" aria-pressed="${r.sel===x.k}" ${fin && !run.ex ? 'disabled' : ''}><b>${'ABCD'[j]}.</b> ${inl(x.x)}</button>`; }).join('');
    if (fin && !run.ex) { const ok = r.sel === q.ans; b += fbk(ok, `Đáp án đúng: <b>${inl(q.opts.find(x => x.k === q.ans).x)}</b>. ${inl(q.exp)}`); }
  } else if (q.type === 'tf') {
    b = q.sts.map(s => { const v = r.sel && r.sel[s.k], ok = fin && !run.ex && v === s.a; const bad = fin && !run.ex && v !== s.a; return `<div class="card"><b>${s.k}.</b> ${inl(s.x)}<div class="row">${[[true, 'Đúng'], [false, 'Sai']].map(([a, t]) => `<button class="opt ${v === a ? 'sel' : ''}" style="width:auto" data-act="tf" data-k="${s.k}" data-v="${a}" aria-pressed="${v===a}" aria-label="Ý ${s.k}: ${t}" ${fin && !run.ex ? 'disabled' : ''}>${t}</button>`).join('')}</div>${fin && !run.ex ? `<div class="fb ${ok ? 'ok' : 'no'}">${ok ? 'Đúng' : 'Sai'} – đáp án: <b>${s.a ? 'Đúng' : 'Sai'}</b>. ${inl(s.e || '')}</div>` : ''}</div>`; }).join('');
    if (fin && !run.ex) b += `<p class="mut">Điểm câu này: ${r.pt}/1</p>`;
    else b += `<button class="btn pri" data-act="tfok" ${run.ex ? 'hidden' : ''}>Chấm câu này</button>`;
  } else {
    const a = S.ans[q.id] || {};
    b = `<p class="mut">${esc(q.kind)} (${esc(q.ref)})</p><textarea id="ta" aria-label="Câu trả lời của em" placeholder="Viết câu trả lời của em…">${esc(a.tx || '')}</textarea>
<div class="row"><button class="btn" data-act="hint" aria-expanded="${!!r.hint}">${r.hint ? 'Ẩn đáp án tham khảo' : 'Xem đáp án tham khảo'}</button></div>
${r.hint ? `<div class="fb" role="region" aria-label="Đáp án tham khảo và tiêu chí tự đối chiếu">${q.hint ? '<p>' + inl(q.hint) + '</p>' : ''}${q.pts.length ? '<p><b>Tự đối chiếu:</b></p>' + q.pts.map((p, j) => `<label class="chk"><input type="checkbox" data-act="criterion" data-j="${j}" ${r.checks?.[j] ? 'checked' : ''}> ${inl(p)}</label>`).join('') : ''}${q.nt ? `<p class="mut">${inl(q.nt)} Hãy tự thực hiện rồi đánh dấu hoàn thành.</p>` : ''}</div><div class="row"><button class="btn pri" data-act="self" data-v="1">Em đã làm được</button><button class="btn" data-act="self" data-v="0">Cần xem lại bài</button></div>` : ''}
${fin ? `<p class="mut">Đã ghi nhận: ${r.self ? 'đã làm được' : 'cần xem lại'}. ${q.type === 'short' ? 'Câu trả lời ngắn tự đánh giá, không tính điểm tự động.' : 'Câu tự luận không tính vào điểm số.'}</p>` : ''}`;
  }
  const last = run.i === n - 1;
  app.innerHTML = `<p class="mut">${esc(run.title)} · ${run.ex ? 'Kiểm tra' : 'Luyện tập'} · ${esc(q.type === 'essay' || q.type === 'short' ? q.kind : q.type === 'mcq' ? 'Trắc nghiệm' : 'Đúng/Sai')} · ${lnk(q.lesson)}</p>${prog(Math.round(run.i / n * 100))}
<h1 class="quiz-heading" tabindex="-1">Câu ${run.i + 1}/${n}</h1><div class="card" data-question-id="${esc(q.id)}"><p><b>${inl(q.q)}</b></p>${b}${q.st === 'review' ? `<p class="mut">Lưu ý: ${esc(q.nt)}</p>` : ''}</div>
<div class="row"><button class="btn" data-act="prev" ${run.i ? '' : 'disabled'}>← Câu trước</button>${last ? `<button class="btn pri" data-act="end">${run.ex ? 'Nộp bài' : 'Xem kết quả'}</button>` : '<button class="btn pri" data-act="next">Câu sau →</button>'}</div>`;
  // app.innerHTML thay thế nút vừa được nhấn; khôi phục vị trí cuộn sau khi cập nhật DOM.
  window.scrollTo(0, scrollTop);
  if(oldAct){
    const same=[...app.querySelectorAll('[data-act]')].find(x=>x.dataset.act===oldAct&&x.dataset.k===oldKey&&x.dataset.v===oldValue&&!x.disabled);
    const feedback=app.querySelector('.fb[tabindex]');
    const target=['pick','tf','hint','self','tfok'].includes(oldAct)?(same||feedback||app.querySelector('[data-act=next],[data-act=end]')):app.querySelector('.quiz-heading');
    target?.focus({preventScroll:!keyboardFocus});
  }
}
function finish() {
  const g = run.list.filter(gradable);
  run.list.forEach(q => { const r = run.r[q.id] || (run.r[q.id] = {}); if (!r.done) { r.done = 1; if (gradable(q)) record(q, r); } });
  const sum = g.reduce((a, q) => a + (run.r[q.id].pt || 0), 0), sc = g.length ? Math.round(sum / g.length * 100) / 10 : null;
  if (g.length && !run.finished) {
    const h = { t: Date.now(), title: run.title, sc, n: g.length, type: run.ex ? 'exam' : 'practice' };
    if (globalThis.crypto?.randomUUID) h.cloud_id = globalThis.crypto.randomUUID();
    S.hist.push(h); run.finished = true; save();
  }
  const bad = run.list.filter(q => gradable(q) && (run.r[q.id].pt || 0) < 1);
  app.innerHTML = `<h1>Kết quả</h1><div class="stats"><div><b>${sc === null ? '–' : sc}</b>điểm / 10</div><div><b>${g.length - bad.length}/${g.length}</b>câu đúng hoàn toàn</div><div><b>${run.list.length - g.length}</b>${(C.grade === 10 || C.grade === 11) ? 'câu tự đánh giá (trả lời ngắn/tự luận)' : 'câu tự luận (tự đánh giá)'}</div></div>
<div class="row">${bad.length ? '<button class="btn pri" data-act="redo">Làm lại câu sai (' + bad.length + ')</button>' : ''}<button class="btn" data-act="again">Làm lại cả bộ</button><a class="btn" href="#/practice">Về trang luyện tập</a></div>
<h2>Xem lại</h2>${run.list.map((q, j) => { const r = run.r[q.id], ok = !gradable(q) ? r.self : r.pt === 1; return `<div class="card"><b>${j + 1}. ${inl(q.q)}</b><br><span class="${ok ? 'pass' : 'fail'}">${!gradable(q) ? (r.self ? 'Tự đánh giá: đã làm được' : 'Tự đánh giá: cần xem lại') : ok ? 'Đúng' : 'Chưa đúng hoàn toàn (' + r.pt + '/1)'}</span>${q.type === 'mcq' ? `<p>Đáp án: ${inl(q.opts.find(x => x.k === q.ans).x)}. ${inl(q.exp)}</p>` : q.type === 'tf' ? '<ul>' + q.sts.map(s => `<li>${s.k}. ${inl(s.x)} → <b>${s.a ? 'Đúng' : 'Sai'}</b>${r.sel && r.sel[s.k] === s.a ? '' : ' <span class="fail">(em chọn khác)</span>'} ${inl(s.e)}</li>`).join('') + '</ul>' : ''}<p class="mut">Ôn lại: ${lnk(q.lesson)}</p></div>`; }).join('')}`;
  // Giữ vị trí hiện tại khi chuyển sang màn hình kết quả, tránh tự nhảy lên đầu trang.
}

/* ---------- ôn tập ---------- */
const MODES = { lesson: 'Theo từng bài', topic: 'Theo chủ đề', multi: 'Nhiều bài được chọn', all: 'Toàn bộ phạm vi', terms: 'Theo thuật ngữ', wrong: 'Các câu từng trả lời sai', flag: 'Nội dung đã đánh dấu cần ghi nhớ', random: 'Ngẫu nhiên nhanh', hk: 'Theo học kì (phạm vi kho tham khảo)' };
function pool() {
  const ids = scopedLessons().map(l => l.id); let sel = ids;
  const m = rv.mode, p = rv.p;
  if (m === 'lesson') sel = [ids.includes(p)?p:ids[0]]; else if (m === 'topic') sel = scopedLessons().filter(l => l.topic === +(p || 0)).map(l => l.id);
  else if (m === 'multi') sel = [...document.querySelectorAll('#rp input:checked')].map(x => x.value);
  else if (m === 'flag') sel = ids.filter(i => ls(i).r); else if (m === 'hk') { const term = p || 'HK1'; const [a, b] = C.hk[term]; sel = scopedLessons().filter(l => T.viewTrack && T.viewTrack!=='all' && l.periodsByTrack?.[T.viewTrack] ? l.periodsByTrack[T.viewTrack].some(p=>term==='HK1'?p<=36:p>36) : Array.isArray(l.semesters) ? l.semesters.includes(term) : l.n >= a && l.n <= b).map(l => l.id); }
  let cards = m === 'terms' ? termCards(sel) : cardsOf(sel), qs = QS().filter(q => sel.includes(q.lesson));
  if (m === 'wrong') { cards = []; qs = QS().filter(q => S.ans[q.id] && S.ans[q.id].ok === false); }
  if (m === 'random') { cards = shuf(cardsOf(ids)).slice(0, 10); qs = shuf(QS()).slice(0, 10); }
  return { cards, qs };
}
function review(pre) {
  if (pre && scopeHas(pre)) { rv.mode = 'lesson'; rv.p = pre; }
  const opt = (a, v) => a.map(([k, t]) => `<option value="${k}" ${String(v) === String(k) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const par = rv.mode === 'lesson' ? `<select id="rpv">${opt(scopedLessons().map(l => [l.id, l.title]), rv.p || scopedLessons()[0].id)}</select>` : rv.mode === 'topic' ? `<select id="rpv">${opt(C.topics.map((t, i) => [i, t]).filter(([i])=>scopedLessons().some(l=>l.topic===i)), rv.p || 0)}</select>` : rv.mode === 'hk' ? `<select id="rpv">${opt([['HK1', 'Học kì 1 (Bài ' + C.hk.HK1.join('–') + ')'], ['HK2', 'Học kì 2 (Bài ' + C.hk.HK2.join('–') + ')']], rv.p || 'HK1')}</select>` : rv.mode === 'multi' ? `<div class="pick" id="rp">${scopedLessons().map(l => `<label><input type="checkbox" value="${l.id}"> ${l.n}. ${esc(l.title.replace(/^Bài \d+\.\s*/, ''))}</label>`).join('')}</div>` : '';
  return `<h1>Ôn tập kiến thức</h1><div class="card"><div class="row"><label>Chế độ ôn tập <select id="rm">${opt(Object.entries(MODES), rv.mode)}</select></label>${rv.mode === 'multi' ? '' : par}</div>${rv.mode === 'multi' ? par : ''}<div class="row" id="rb"></div></div>
<p class="mut">Thẻ ghi nhớ gồm thuật ngữ và nội dung cần ghi nhớ của từng bài (lấy nguyên văn từ kho kiến thức). Câu hỏi ôn tập lấy từ ngân hàng câu hỏi nguồn; bài chưa có câu hỏi trong nguồn vẫn ôn được bằng thẻ.</p>`;
}
function reviewBtns() {
  const { cards, qs } = pool(), el = $('#rb'); if (!el) return;
  el.innerHTML = `<button class="btn pri" data-act="rcards" ${cards.length ? '' : 'disabled'}>Ôn bằng thẻ ghi nhớ (${cards.length})</button><button class="btn pri" data-act="rqs" ${qs.length ? '' : 'disabled'}>Ôn bằng câu hỏi (${qs.length})</button>${!cards.length && !qs.length ? '<span class="mut">Chưa có nội dung phù hợp cho chế độ này.</span>' : ''}`;
}
let cr = null;
function cardShow() {
  if (cr.i >= cr.c.length) { const un = cr.c.filter(c => S.cards[c.id] === 0); app.innerHTML = `<h1>Hoàn thành lượt ôn</h1><p>Đã nhớ ${cr.c.length - un.length}/${cr.c.length} thẻ.</p><div class="row">${un.length ? '<button class="btn pri" data-act="cagain">Ôn lại thẻ chưa nhớ (' + un.length + ')</button>' : ''}<a class="btn" href="#/review">Chọn chế độ khác</a></div>${[...new Set(un.map(c => c.l))].map(i => `<p>Cần xem lại: ${lnk(i)}</p>`).join('')}`; return; }
  const c = cr.c[cr.i];
  app.innerHTML = `<p class="mut">Thẻ ${cr.i + 1}/${cr.c.length} · ${c.k} · ${lnk(c.l)}</p>${prog(Math.round(cr.i / cr.c.length * 100))}<div class="card flip"><div>${inl(c.f)}${cr.f ? `<hr><div>${inl(c.b)}</div>` : ''}</div></div>
<div class="row">${cr.f ? '<button class="btn pri" data-act="know" data-v="1">Đã nhớ</button><button class="btn" data-act="know" data-v="0">Chưa nhớ</button>' : '<button class="btn pri" data-act="flip">Lật thẻ</button>'}</div><p class="mut">Hãy tự nhớ lại trước khi lật thẻ.</p>`;
}

/* ---------- tiến độ, sao lưu ---------- */
function progress() {
  const rows = scopedLessons().map(l => { const q = qOf(l.id).filter(gradable), a = q.filter(x => S.ans[x.id]), ok = a.filter(x => S.ans[x.id].ok); return `<tr><td>${l.n}</td><td>${lnk(l.id)}</td><td>${ST[status(l.id)]} (${pct(l.id)}%)</td><td>${q.length ? ok.length + '/' + a.length + ' đúng · ' + q.length + ' câu' : 'chưa có câu hỏi'}</td></tr>`; }).join('');
  const last = S.last && scopeHas(S.last) && L(S.last) ? ls(S.last).o : null;
  return `<h1>Tiến độ học tập</h1>${scopeText()?'<p class="mut">'+esc(scopeText())+' Lịch sử lượt và tệp sao lưu/xóa áp dụng toàn khối, kể cả định hướng khác.</p>':''}<p class="mut">Học gần nhất: ${last ? lnk(S.last) + ' · ' + new Date(last).toLocaleString('vi-VN') : 'chưa có'}. ${storageUser ? 'Tiến độ bài học và lịch sử lượt luyện tập/kiểm tra đã hoàn tất có thể đồng bộ; câu trả lời chi tiết và thẻ ghi nhớ vẫn lưu cục bộ.' : 'Dữ liệu khách chỉ lưu trên thiết bị này. Đăng nhập để đồng bộ tiến độ của tài khoản.'}</p>
<div class="row"><button class="btn pri" data-act="exp">Sao lưu tiến độ (JSON)</button><label class="btn">Khôi phục từ tệp<input type="file" id="imp" accept=".json,application/json" hidden></label><button class="btn" data-act="rst">Xóa toàn bộ dữ liệu học tập</button></div><p id="msg" class="mut" role="status"></p>
<h2>Kết quả luyện tập và kiểm tra</h2>${S.hist.length ? '<table><tr><th>Thời điểm</th><th>Dạng</th><th>Phạm vi</th><th>Số câu chấm</th><th>Điểm /10</th></tr>' + S.hist.slice().reverse().map(h => `<tr><td>${new Date(h.t).toLocaleString('vi-VN')}</td><td>${h.type === 'practice' ? 'Luyện tập' : 'Kiểm tra'}</td><td>${esc(h.title)}</td><td>${esc(h.n)}</td><td>${esc(h.sc)}</td></tr>`).join('') + '</table>' : '<p>Chưa có bài kiểm tra nào. <a href="#/practice">Làm bài kiểm tra</a>.</p>'}
<h2>Chi tiết từng bài</h2><table><tr><th>Bài</th><th>Tên bài</th><th>Trạng thái</th><th>Câu hỏi</th></tr>${rows}</table>`;
}
function search(q) {
  const k = norm(q || '').trim(); if (!k) return '<h1>Tìm kiếm</h1><p>Nhập từ khóa vào ô tìm kiếm phía trên.</p>';
  const out = [];
  scopedLessons().forEach(l => { const d = T.L[l.id], tm = d.terms.filter(t => norm(t.t + ' ' + t.d).includes(k)), ti = norm(l.title).includes(k), tx = norm(d.txt), p = tx.indexOf(k); if (ti || tm.length || p >= 0) out.push({ l, tm, p, d, ti }); });
  return `<h1>Kết quả cho “${esc(q)}”</h1><p class="mut">${out.length} bài có nội dung khớp.</p>` + out.map(({ l, tm, p, d }) => `<div class="card"><h3>${lnk(l.id)}</h3>${tm.map(t => `<p><code>${esc(t.t)}</code>: ${inl(t.d)}</p>`).join('')}${p >= 0 ? `<p class="mut">…${esc(d.txt.slice(Math.max(0, p - 50), p + 90))}…</p>` : ''}</div>`).join('');
}

/* ---------- định tuyến và sự kiện ---------- */
let routeEpoch=0;
async function route() {
  const epoch=++routeEpoch, hash=location.hash;
  let p='', a; run = null;
  try {
    const raw=location.hash.startsWith('#/')?location.hash.slice(2):'';
    const i=raw.indexOf('/');
    p=decodeURIComponent(i<0?raw:raw.slice(0,i));
    a=i<0?undefined:decodeURIComponent(raw.slice(i+1));
  } catch (_) { p='invalid'; }
  const required=routeFiles(p,a);
  const missing=required.filter(([kind,id])=>!hasData(kind,id));
  if(missing.length){
    app.innerHTML='<section class="loading-card" role="status"><span class="loading-spinner" aria-hidden="true"></span><span>Đang mở học liệu…</span></section>';
    const results=await Promise.all(missing.map(([kind,id])=>loadData(kind,id)));
    if(epoch!==routeEpoch || hash!==location.hash)return false;
    const failed=missing.filter((_,i)=>!results[i]);
    if(failed.length){
      app.innerHTML='<h1>Thiếu tệp dữ liệu</h1><p>Không nạp được: '+failed.map(([kind,id])=>esc(kind+'/'+id)).join(', ')+'. Kiểm tra kết nối hoặc cập nhật gói ngoại tuyến.</p><button class="btn pri" data-act="retry-data">Thử lại</button>';
      return false;
    }
  }
  const navPage=p==='lesson'?'lessons':p;
  document.querySelectorAll('#nav a').forEach(x => {
    const selected=x.getAttribute('href') === '#/' + navPage;
    x.classList.toggle('on',selected);
    if(selected)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');
  });
  const routes={ '': home, lessons, lesson: () => lesson(a), practice: () => practice(a), review: () => review(a), progress, search: () => search(a) };
  const v=Object.prototype.hasOwnProperty.call(routes,p)?routes[p]:null;
  app.innerHTML = v ? v() : '<h1>Không tìm thấy trang</h1><p><a href="#/">Về trang chủ</a></p>';
  if (p === 'lessons') lessonList(); if (p === 'review') reviewBtns();
  document.title = (p === 'lesson' && L(a) ? L(a).title + ' – ' : '') + (C.courseTitle || 'Tự học Tin học 12'); window.scrollTo(0, 0); return true;
}
const cur = () => run.list[run.i], rr = () => run.r[cur().id];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, id = (location.hash.split('/')[2] || '');
  if (a === 'retry-data') { route(); }
  else if (a === 'go') { e.preventDefault(); const el = $('#s-' + b.dataset.k); el && el.scrollIntoView(); }
  else if (a === 'run') { const f = document.createElement('iframe'); f.className = 'pv'; f.setAttribute('sandbox', ''); f.title = 'Kết quả hiển thị'; f.srcdoc = "<!doctype html><meta http-equiv='Content-Security-Policy' content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'\">" + String(codes[+b.dataset.i]||'').replace(/^\s*<!doctype[^>]*>/i,''); b.parentNode.after(f); b.disabled = true; }
  else if (a === 'done') { const l = mk(id); l.d = !l.d; l.s = Array.from({length:7}, () => l.d ? 1 : 0); l.o = Date.now(); l.changed = 1; save(); route(); }
  else if (a === 'flag') { const l = mk(id); l.r = !l.r; l.o = Date.now(); l.changed = 1; save(); route(); }
  else if (a === 'all' || a === 'none') document.querySelectorAll('#pk input:not(:disabled)').forEach(x => x.checked = a === 'all');
  else if (a === 'start') {
    const ids = [...document.querySelectorAll('#pk input:checked:not(:disabled)')].map(x => x.value).filter(scopeHas), ty = [...document.querySelectorAll('.ty:checked')].map(x => x.value), sh = $('#sh').checked;
    S.tfm = $('#tfm').checked ? 1 : 0; save();
    if (!ids.length) { alert('Hãy chọn ít nhất một bài có câu hỏi.'); return; }
    const l = QS().filter(q => ids.includes(q.lesson) && ty.includes(q.type));
    const bankKey = l.map(q => q.id).sort().join(','); const scopeKey = ids.slice().sort().join(',') + '|' + ty.slice().sort().join(',') + '|' + bankKey;
    const selected = drawQuestions(l, Math.min(10, l.length), scopeKey, sh);
    const ex = document.querySelector('[name=md]:checked').value === 'e';
    start(selected, { ex, shuffle: sh, title: ids.length === 1 ? L(ids[0]).title : ids.length + ' bài' });
  }
  else if (a === 'pick') { const r = rr(); if (r.done && !run.ex) return; r.sel = b.dataset.k; if (!run.ex) { r.done = 1; record(cur(), r); } show(); }
  else if (a === 'tf') { const r = rr(); r.sel = r.sel || {}; r.sel[b.dataset.k] = b.dataset.v === 'true'; show(); }
  else if (a === 'tfok') { const r = rr(), q = cur(); if (!r.sel || Object.keys(r.sel).length < q.sts.length) { alert('Hãy chọn Đúng hoặc Sai cho cả ' + q.sts.length + ' nhận định.'); return; } r.done = 1; record(q, r); show(); }
  else if (a === 'hint') { const r = rr(); r.hint = !r.hint; show(); }
  else if (a === 'self') { const r = rr(), q = cur(); r.self = b.dataset.v === '1'; r.done = 1; record(q, r); show(); }
  else if (a === 'next') { run.i++; show(); } else if (a === 'prev') { run.i--; show(); } else if (a === 'end') finish();
  else if (a === 'redo') { const l = run.list.filter(q => gradable(q) && (run.r[q.id].pt || 0) < 1), o = { ex: run.ex, shuffle: run.shuffle, title: run.title + ' (làm lại câu sai)' }; start(l, o); }
  else if (a === 'again') start(run.shuffle ? shuf(run.list) : run.list, { ex: run.ex, shuffle: run.shuffle, title: run.title });
  else if (a === 'rcards') { cr = { c: shuf(pool().cards), i: 0, f: 0 }; cardShow(); }
  else if (a === 'rqs') start(shuf(pool().qs), { ex: false, shuffle: true, title: MODES[rv.mode] });
  else if (a === 'flip') { cr.f = 1; cardShow(); }
  else if (a === 'know') { S.cards[cr.c[cr.i].id] = +b.dataset.v; save(); cr.i++; cr.f = 0; cardShow(); }
  else if (a === 'cagain') { cr = { c: cr.c.filter(c => S.cards[c.id] === 0), i: 0, f: 0 }; cardShow(); }
  else if (a === 'exp') { const t = new Blob([JSON.stringify({ app: 'tin12', grade: C.grade || 12, v: 1, exported: new Date().toISOString(), data: S })], { type: 'application/json' }), u = URL.createObjectURL(t), x = document.createElement('a'); x.href = u; x.download = 'tin' + (C.grade || 12) + '-tien-do-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.append(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); $('#msg').textContent = 'Đã tạo tệp sao lưu.'; }
  else if (a === 'rst') { if (confirm('Xóa toàn bộ tiến độ, kết quả và câu trả lời trên thiết bị này? Thao tác không thể hoàn tác.') && confirm('Xác nhận lần cuối: xóa tất cả dữ liệu học tập?')) { S = blank(); save(); route(); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'sec') { const l = mk(location.hash.split('/')[2]); l.s[+t.dataset.j] = t.checked ? 1 : 0; if (l.s.some(x => !x)) l.d = 0; l.o = Date.now(); l.changed = 1; save(); const p = $('.bar i'); p && (p.style.width = pct(location.hash.split('/')[2]) + '%'); }
  else if (t.dataset.act === 'criterion' && run && cur()) { const r=rr(); r.checks=r.checks||{}; r.checks[t.dataset.j]=t.checked; }
  else if (t.id === 'sf') lessonList();
  else if (t.id === 'rm') { rv.mode = t.value; rv.p = ''; app.innerHTML = review(); reviewBtns(); }
  else if (t.id === 'rpv') { rv.p = t.value; reviewBtns(); }
  else if (t.closest('#rp')) reviewBtns();
  else if (t.id === 'imp' && t.files[0]) {
    const f = new FileReader();
    f.onload = () => { try { const j = JSON.parse(f.result), d = j.data; if (j.app !== 'tin12' || (Number(j.grade || 12) !== (C.grade || 12)) || !d || typeof d.les !== 'object' || typeof d.ans !== 'object') throw 0; if (!confirm('Khôi phục sẽ thay thế tiến độ hiện tại bằng nội dung trong tệp. Tiếp tục?')) return; S = d; normalizeState(); save(); route(); } catch (x) { $('#msg').textContent = 'Tệp không hợp lệ: cần tệp sao lưu do website này tạo ra.'; } };
    f.readAsText(t.files[0]);
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'lf') lessonList();
  else if (t.id === 'ta' && run) { const q = cur(), a = S.ans[q.id] || (S.ans[q.id] = { n: 0 }); a.tx = t.value; save(); }
  else if (t.id === 'q') { const v = t.value.trim(); if (v) location.hash = '#/search/' + encodeURIComponent(v); }
});
const themeButton = $('#th'); if (themeButton) themeButton.onclick = () => { S.th = document.documentElement.dataset.th === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.th = S.th; save(); };

/* ---------- khởi động ---------- */
const pendingData=new Map();
const hasData=(kind,id)=>kind==='lessons'?!!T.L[id]:Array.isArray(T.Q[id]);
function routeFiles(page,id){
  // Raw source/single-file exports without a generated summary preserve legacy loading.
  if(!summarized)return [...C.lessons.map(l=>['lessons',l.id]),...C.qfiles.map(i=>['questions',i])];
  const lessons=scopedLessons().map(l=>l.id);
  const questions=C.qfiles.filter(i=>lessons.includes(i));
  if(page==='lesson'&&lessons.includes(id))return [['lessons',id],...(questions.includes(id)?[['questions',id]]:[])];
  if(page==='practice'||page==='progress')return questions.map(i=>['questions',i]);
  if(page==='review')return [...lessons.map(i=>['lessons',i]),...questions.map(i=>['questions',i])];
  if(page==='search')return lessons.map(i=>['lessons',i]);
  return [];
}
function loadData(kind,id){
  if(hasData(kind,id))return Promise.resolve(true);
  const key=kind+'/'+id;
  if(pendingData.has(key))return pendingData.get(key);
  const task=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='data/'+key+'.js?v='+encodeURIComponent(C.dataVersion||'1');
    const finish=()=>{const ok=hasData(kind,id);if(!ok)script.remove();resolve(ok);};
    script.onload=finish;script.onerror=finish;document.head.append(script);
  }).finally(()=>pendingData.delete(key));
  pendingData.set(key,task);
  return task;
}
(async () => {
  C = T.cat;
  storageUser = activeUserId();
  KEY = `tin${C && C.grade || 12}.v1` + (storageUser ? `.user.${storageUser}` : '');
  loadS();
  document.documentElement.dataset.th = S.th || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  if (!C) { app.innerHTML = '<h1>Không tải được dữ liệu</h1><p>Thiếu tệp <code>data/catalog.js</code>. Hãy giải nén đầy đủ thư mục website rồi mở lại <code>index.html</code>.</p>'; return; }
  let ready = false;
  // Cloud merge is saved before this event. Keep the running quiz and unrelated local-only data.
  document.addEventListener('tin12:cloud-merged', () => {
    if (activeUserId() !== storageUser) { location.reload(); return; }
    try {
      const merged = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!merged) return;
      S.les = merged.les; S.hist = merged.hist; normalizeState();
      if (ready && !run && !location.hash.startsWith('#/review')) route();
    } catch (_) {}
  });
  window.addEventListener('storage', e => {
    if (e.key === 'tin12.supabase.session' && activeUserId() !== storageUser) location.reload();
  });
  summarized=!!C.summary && C.lessons.every(l=>['terms','questions'].every(k=>Number.isSafeInteger(C.summary[l.id]?.[k])&&C.summary[l.id][k]>=0));
  addEventListener('hashchange', async () => { if(await route()&&!location.hash.startsWith('#/search')) app.focus({preventScroll:true}); });
  await route();
  ready = true;
})();
})();
