/* Public offline learning packs. No service worker registration or download before consent. */
(() => {
  'use strict';
  const grade = new URLSearchParams(location.search).get('grade') || '12';
  const section = document.createElement('section');
  section.className = 'pks-offline';
  section.setAttribute('aria-labelledby', 'pks-offline-title');
  section.innerHTML = `<h2 id="pks-offline-title">Học ngoại tuyến</h2>
    <p>Chủ động lưu bài học, câu hỏi luyện tập công khai theo khối vào thiết bị. Sau khi lưu xong, có thể mở lại và học khi mất mạng.</p>
    <p class="pks-offline-note">Gói tải này không chứa tài khoản, dữ liệu giáo viên, bộ đề tốt nghiệp, trợ lý AI hoặc phòng thực hành. Đồng bộ đám mây cần mạng. Tiến độ học tập được lưu riêng trên thiết bị.</p>
    <div class="pks-offline-actions">
      <label for="pks-offline-grade">Khối học</label>
      <select id="pks-offline-grade"><option value="10">10</option><option value="11">11</option><option value="12">12</option></select>
      <button class="btn pri" type="button" id="pks-offline-save">Lưu / cập nhật học liệu</button>
      <button class="btn" type="button" id="pks-offline-clear">Xóa gói đã lưu</button>
    </div>
    <p id="pks-offline-status" role="status" aria-live="polite">Đang kiểm tra…</p>
    <progress id="pks-offline-progress" hidden aria-label="Tiến độ tải học liệu"></progress>
    <ul id="pks-offline-packs" aria-label="Gói học liệu trên thiết bị"></ul>`;
  const style = document.createElement('style');
  style.textContent = '.pks-offline{background:var(--surface,Canvas);border:1px solid var(--bd,#dce5f2);border-radius:var(--radius-sm,13px);box-shadow:var(--shadow-sm,none);margin-block:1rem;padding:1rem;overflow-wrap:anywhere}.pks-offline.wrap{min-height:0;width:calc(100% - 32px);margin:0 auto 2rem}.pks-offline h2{margin-top:0;font-size:1.2rem}.pks-offline-actions{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.pks-offline select{font:inherit;max-width:100%;padding:.45em;border:1px solid currentColor;border-radius:.4rem;background:var(--surface,Canvas);color:inherit}.pks-offline button:disabled{opacity:.55;cursor:not-allowed}.pks-offline progress{width:100%;height:1rem}.pks-offline ul{margin-block:.5rem;padding-inline-start:1.2rem}.pks-offline-note{font-size:.9rem;color:var(--mut,inherit)}';
  document.head.append(style);
  const grid = document.querySelector('.grade-grid');
  if (grid) grid.after(section);
  else {
    const app = document.getElementById('app');
    if (!app) return;
    section.classList.add('wrap');
    app.after(section);
  }
  const el = id => document.getElementById('pks-offline-' + id);
  const select = el('grade'), save = el('save'), clear = el('clear');
  const status = el('status'), progress = el('progress'), list = el('packs');
  select.value = ['10', '11', '12'].includes(grade) ? grade : '12';

  let packs = [], busy = false, enabled = 'serviceWorker' in navigator && window.isSecureContext;
  const root = new URL('./', location.href).href;
  const workerUrl = new URL('sw.js', root).href;
  const bytes = n => (n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' MiB';
  const online = () => navigator.onLine !== false;
  const setStatus = value => { status.textContent = value; };

  function render() {
    const selected = packs.find(p => p.grade === select.value);
    select.disabled = busy || !enabled;
    save.disabled = busy || !enabled || !online();
    clear.disabled = busy || !enabled || !selected;
    list.replaceChildren();
    for (const p of packs) {
      const item = document.createElement('li');
      item.textContent = 'Khối ' + p.grade + ' — ' + (p.ready ? 'Đã lưu đủ' : 'Gói thiếu hoặc sai dữ liệu, cần lưu lại') + ', ' + bytes(p.bytes) + ', ' + new Date(p.savedAt).toLocaleString('vi-VN') + '.';
      if (p.ready) {
        const link = document.createElement('a');
        link.href = 'course.html?grade=' + p.grade;
        link.textContent = ' Mở học liệu';
        item.append(link);
      }
      list.append(item);
    }
    if (!list.children.length) {
      const item = document.createElement('li');
      item.textContent = 'Chưa xác nhận được gói học liệu đã lưu.';
      list.append(item);
    }
  }
  function timeout(promise, ms, message) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })])
      .finally(() => clearTimeout(timer));
  }
  async function existingWorker() {
    const registration = await navigator.serviceWorker.getRegistration(root);
    if (!registration) return null;
    if (registration.scope !== root) throw new Error('Thiết bị có bộ nhớ ngoại tuyến của một ứng dụng khác.');
    const workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
    if (!workers.every(worker => worker.scriptURL === workerUrl)) throw new Error('Không thay đổi bộ nhớ ngoại tuyến của ứng dụng khác.');
    if (!registration.active && workers.length) {
      const ready = await timeout(navigator.serviceWorker.ready, 20000, 'Chưa khởi động được chế độ ngoại tuyến.');
      if (ready.scope !== root || ready.active?.scriptURL !== workerUrl) throw new Error('Không xác định được bộ nhớ ngoại tuyến.');
      return ready.active;
    }
    return registration.active || null;
  }
  async function prepareWorker() {
    const existing = await existingWorker();
    if (existing) return existing;
    if (!online()) throw new Error('Cần kết nối mạng để lưu học liệu.');
    // This function is called ONLY after explicit click on the save button.
    const registered = await navigator.serviceWorker.register(workerUrl, { scope: root, updateViaCache: 'none' });
    if (registered.scope !== root) throw new Error('Không xác định được phạm vi ngoại tuyến.');
    const active = await existingWorker();
    if (!active) throw new Error('Chưa khởi động được chế độ ngoại tuyến.');
    return active;
  }
  function message(worker, type, opts = {}, onProgress = () => {}) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      let timer;
      const finish = (error, result) => {
        clearTimeout(timer); channel.port1.close();
        if (error) reject(error); else resolve(result);
      };
      const wait = () => {
        clearTimeout(timer);
        timer = setTimeout(() => finish(new Error('Chưa nhận được phản hồi. Hãy thử kiểm tra lại sau.')), type === 'save' ? 60000 : 15000);
      };
      channel.port1.onmessage = event => {
        const m = event.data;
        if (!m || typeof m !== 'object') return;
        if (m.type === 'progress' && type === 'save') { wait(); onProgress(m); }
        else if (m.type === 'done' && Array.isArray(m.packs)) finish(null, m.packs.filter(p => p && ['10','11','12'].includes(p.grade)));
        else if (m.type === 'error') finish(new Error(String(m.message || 'Không xử lý được gói.')));
      };
      channel.port1.onmessageerror = () => finish(new Error('Phản hồi ngoại tuyến không hợp lệ.'));
      wait();
      try { worker.postMessage({ v: 1, type, ...opts }, [channel.port2]); }
      catch (err) { finish(err); }
    });
  }
  async function refresh() {
    if (!enabled || busy) return;
    busy = true; render();
    try {
      const worker = await existingWorker();
      packs = worker ? await message(worker, 'status') : [];
      setStatus(online() ? 'Đang có mạng. Chọn khối và lưu học liệu nếu cần.' : 'Đang ngoại tuyến. Chỉ mở được khối đã lưu đủ.');
    } catch (err) {
      setStatus('Chưa kiểm tra được gói: ' + err.message);
    } finally { busy = false; render(); }
  }
  save.addEventListener('click', async () => {
    if (busy || !enabled || !online()) return;
    const selected = select.value;
    busy = true; progress.hidden = true; setStatus('Đang chuẩn bị tải học liệu khối ' + selected + '…'); render();
    try {
      const worker = await prepareWorker();
      packs = await message(worker, 'save', { grade: selected }, p => {
        progress.hidden = false; progress.max = p.total; progress.value = p.done;
        setStatus('Đang lưu ' + p.done + '/' + p.total + ' tệp · ' + bytes(p.bytes) + ' / ' + bytes(p.totalBytes));
      });
      if (!packs.some(p => p.grade === selected && p.ready)) throw new Error('Chưa xác nhận được toàn bộ gói.');
      setStatus('Đã xác minh và lưu đủ học liệu khối ' + selected + '.');
    } catch (err) {
      setStatus('Chưa lưu được gói: ' + err.message + ' Nếu đã lưu bản trước đó, hãy kiểm tra trạng thái.');
      try { const worker = await existingWorker(); if (worker) packs = await message(worker, 'status'); } catch (_) {}
    } finally { busy = false; progress.hidden = true; render(); }
  });
  clear.addEventListener('click', async () => {
    if (busy || !enabled) return;
    const selected = select.value;
    if (!packs.some(p => p.grade === selected) ||
        !window.confirm('Xóa học liệu ngoại tuyến khối ' + selected + ' trên thiết bị? Tiến độ học tập không bị xóa.')) return;
    busy = true; setStatus('Đang xóa gói khối ' + selected + '…'); render();
    try {
      const worker = await existingWorker();
      if (!worker) throw new Error('Không tìm thấy chế độ ngoại tuyến.');
      packs = await message(worker, 'clear', { grade: selected });
      setStatus('Đã xóa học liệu khối ' + selected + '. Tiến độ học tập vẫn giữ nguyên.');
    } catch (err) { setStatus('Chưa xóa được gói: ' + err.message); }
    finally { busy = false; render(); }
  });
  select.addEventListener('change', render);
  addEventListener('online', refresh);
  addEventListener('offline', refresh);
  render();
  if (!enabled) setStatus('Trình duyệt hoặc kết nối không hỗ trợ lưu học liệu an toàn. Hãy dùng HTTPS hoặc localhost với trình duyệt hiện đại.');
  else refresh();
})();
