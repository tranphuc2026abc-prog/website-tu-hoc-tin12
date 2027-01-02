(() => {
'use strict';
const cfg = window.TIN12_SUPABASE;
if (!cfg || !cfg.url || !cfg.anonKey) return;
const SESSION = 'tin12.supabase.session';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const read = () => { try { return JSON.parse(localStorage.getItem(SESSION) || 'null'); } catch (_) { return null; } };
let session = read(), profile = null, busy = false, pending = false, pushTimer = null, refreshRequest = null;
const grade = () => Number(window.T?.cat?.grade || 12);
const progressKey = uid => 'tin' + grade() + '.v1' + (uid ? '.user.' + uid : '');
const base = cfg.url.replace(/\/$/, '');
async function api(path, options = {}, retry = true) {
  const uid = session?.user?.id || null;
  if(uid)requireSameAccount(uid);
  const headers = Object.assign({ apikey: cfg.anonKey, 'Content-Type': 'application/json' }, options.headers || {});
  if (session && session.access_token) headers.Authorization = 'Bearer ' + session.access_token;
  const res = await fetch(base + path, Object.assign({}, options, { headers }));
  if(uid)requireSameAccount(uid);
  if (res.status === 401 && retry && session && session.refresh_token) {
    if(!refreshRequest)refreshRequest=(async()=>{
      const rr=await fetch(base+'/auth/v1/token?grant_type=refresh_token',{
        method:'POST',headers:{apikey:cfg.anonKey,'Content-Type':'application/json'},
        body:JSON.stringify({refresh_token:session.refresh_token})});
      requireSameAccount(uid);
      if(!rr.ok) {
        // Network/temporary server failures must not erase the local account session.
        if(rr.status!==400&&rr.status!==401)throw new Error('Chưa thể làm mới phiên đăng nhập.');
        signOutLocal();throw new Error('Phiên đăng nhập hết hạn.');
      }
      const refreshed=await rr.json();requireSameAccount(uid);
      if(refreshed?.user?.id!==uid)throw new Error('Phiên đăng nhập không khớp.');
      session=refreshed;localStorage.setItem(SESSION,JSON.stringify(session));
    })().finally(()=>{refreshRequest=null;});
    await refreshRequest;
    requireSameAccount(uid);
    return api(path,options,false);
  }
  const body = await res.text();
  // A fetch resolves at response headers, not at completion of the body.
  // A sign-out/switch in another tab during body transfer must discard the old response.
  if(uid)requireSameAccount(uid);
  let data = null; try { data = body ? JSON.parse(body) : null; } catch (_) { data = body; }
  if (!res.ok) throw new Error((data && (data.msg || data.message || data.error_description || data.error)) || ('Supabase HTTP ' + res.status));
  return data;
}
function signOutLocal() { clearTimeout(pushTimer); session = null; profile = null; localStorage.removeItem(SESSION); document.dispatchEvent(new Event('tin12:auth-changed')); location.reload(); }
function statusText() {
  if (!session || !session.user) return 'Chưa đăng nhập';
  const name = profile && profile.display_name || session.user.email || 'Tài khoản';
  return name + (profile && profile.role === 'teacher' ? ' · Giáo viên' : ' · Học sinh');
}

function injectStyles() {
  if ($('#cloud-style')) return;
  const s = document.createElement('style'); s.id = 'cloud-style';
  s.textContent = `.cloud-area{display:inline-flex;align-items:center;margin-left:8px}.cloud-btn{white-space:nowrap}.cloud-modal{position:fixed;inset:0;z-index:9999;background:rgba(10,20,35,.62);display:grid;place-items:center;padding:16px}.cloud-modal[hidden]{display:none}.cloud-panel{position:relative;width:min(100%,480px);max-height:90vh;overflow:auto;background:var(--panel,#fff);color:var(--text,#172033);border-radius:18px;padding:26px;box-shadow:0 18px 60px rgba(0,0,0,.28)}.cloud-panel h2{margin-top:0}.cloud-panel label{display:grid;gap:6px;margin:12px 0;font-weight:600}.cloud-panel input{width:100%;padding:11px;border:1px solid #9aa5b5;border-radius:9px;background:transparent;color:inherit;font:inherit}.cloud-close{position:absolute;right:14px;top:10px;border:0;background:transparent;font-size:28px;cursor:pointer;color:inherit}.cloud-message{min-height:1.5em;margin:14px 0 4px;font-weight:600}.cloud-message.error{color:#b42318}.cloud-note{font-size:.88em}.cloud-panel button:disabled{opacity:.55;cursor:wait}@media(max-width:760px){.cloud-area{margin:8px 0 0}.cloud-btn{font-size:.88rem}.cloud-panel{padding:22px 18px}}`;
  document.head.append(s);
}
function render() {
  injectStyles();
  let host = $('#cloud-area');
  if (!host) {
    const nav = $('#nav');
    if (!nav) return;
    host = document.createElement('div'); host.id = 'cloud-area'; host.className = 'cloud-area';
    nav.after(host);
  }
  host.innerHTML = '<button class="btn cloud-btn" id="cloud-open" type="button">' +
    (session ? '☁ ' + esc(statusText()) + ' · ' + esc(syncState) : 'Đăng nhập') + '</button>';
  let modal = $('#cloud-modal');
  if (!modal) {
    modal = document.createElement('div'); modal.id = 'cloud-modal'; modal.className = 'cloud-modal'; modal.hidden = true;
    modal.innerHTML = '<section class="cloud-panel" role="dialog" aria-modal="true" aria-labelledby="cloud-title">' +
      '<button type="button" class="cloud-close" id="cloud-close" aria-label="Đóng">×</button>' +
      '<h2 id="cloud-title">Tài khoản học tập</h2><p class="mut" id="cloud-status"></p>' +
      '<div id="cloud-auth"><label>Mã học sinh (hoặc email giáo viên)<input id="cloud-email" type="text" autocomplete="username" placeholder="Nhập mã học sinh hoặc email" required></label>' +
      '<label>Mật khẩu<input id="cloud-password" type="password" autocomplete="current-password" minlength="6" required></label>' +
      '<label>Họ và tên<input id="cloud-name" type="text" autocomplete="name" maxlength="100" placeholder="Tên hiển thị (khi tạo tài khoản)"></label>' +
      '<div class="row"><button class="btn pri" id="cloud-login" type="button">Đăng nhập</button></div>' +
      '<p class="mut">Tài khoản học tập do giáo viên cấp. Nếu chưa có tài khoản, em hãy liên hệ giáo viên bộ môn.</p></div>' +
      '<div id="cloud-account" hidden><p id="cloud-profile"></p>' +
      '<div class="row"><button class="btn pri" id="cloud-sync" type="button">Đồng bộ tiến độ</button>' +
      '<button class="btn" id="cloud-logout" type="button">Đăng xuất</button></div>' +
      '<p class="mut">Đồng bộ tiến độ và lượt luyện tập/kiểm tra hoàn tất của khối đang mở. Câu trả lời chi tiết và thẻ ghi nhớ vẫn lưu cục bộ. Điểm do trình duyệt gửi chỉ để tham khảo.</p></div>' +
      '<p id="cloud-message" class="cloud-message" role="status" aria-live="polite"></p>' +
      '<p class="mut cloud-note">Dữ liệu cục bộ vẫn được giữ trên thiết bị. Không xóa dữ liệu trình duyệt sau khi đăng nhập.</p></section>';
    document.body.append(modal);
  }
  $('#cloud-status').textContent = statusText();
  $('#cloud-auth').hidden = !!session;
  $('#cloud-account').hidden = !session;
  $('#cloud-profile').textContent = profile ? ('Vai trò: ' + (profile.role === 'teacher' ? 'Giáo viên' : 'Học sinh') + (profile.class_name ? ' · Lớp ' + profile.class_name : '')) : '';
  $('#cloud-message').textContent = '';
  document.dispatchEvent(new Event('tin12:auth-changed'));
}
function message(s, error = false) { const el = $('#cloud-message'); if (el) { el.textContent = s; el.className = 'cloud-message' + (error ? ' error' : ''); } }
function setBusy(v) { busy = v; ['cloud-login','cloud-signup','cloud-sync','cloud-logout'].forEach(id => { const e = $('#' + id); if (e) e.disabled = v; }); }
async function loadProfile() {
  if (!session || !session.user) return;
  const rows = await api('/rest/v1/profiles?id=eq.' + encodeURIComponent(session.user.id) + '&select=id,display_name,role,class_name,student_code,birth_date');
  profile = Array.isArray(rows) ? rows[0] || null : null;
  render();
}
async function authenticate(kind) {
  if (busy) return;
  const loginId = $('#cloud-email').value.trim(), password = $('#cloud-password').value, name = $('#cloud-name').value.trim();
  if (!loginId || !password) { message('Vui lòng nhập mã học sinh/email và mật khẩu.', true); return; }
  // Giáo viên tiếp tục đăng nhập bằng email; học sinh dùng mã học sinh.
  const email = loginId.includes('@') ? loginId.toLowerCase() : (/^[A-Za-z0-9][A-Za-z0-9_-]{0,49}$/.test(loginId) ? 'hs-' + loginId.toLowerCase() + '@students.example.com' : '');
  if (!email) { message('Mã học sinh không hợp lệ. Chỉ dùng chữ cái, chữ số, dấu chấm, gạch ngang hoặc gạch dưới.', true); return; }
  setBusy(true);
  try {
    const isSignup = kind === 'signup';
    const result = await api(isSignup ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', {
      method: 'POST', body: JSON.stringify(isSignup ? { email, password, data: { display_name: name } } : { email, password })
    }, false);
    if (!result || !result.access_token) {
      message('Tài khoản đã được gửi yêu cầu tạo. Nếu dự án bật xác nhận email, hãy mở email xác nhận rồi đăng nhập.', false);
      return;
    }
    session = result; localStorage.setItem(SESSION, JSON.stringify(session));
    await loadProfile();
    message('Đăng nhập thành công. Đang chuẩn bị không gian học tập riêng…', false);
    location.reload();
  } catch (e) { message(e.message || 'Không thể kết nối Supabase.', true); }
  finally { setBusy(false); render(); }
}
function validLocal(uid) {
  const value = localStorage.getItem(progressKey(uid));
  if (!value) return {v:1,les:{},ans:{},cards:{},hist:[],quizSeen:{},last:null,th:null,tfm:0};
  const s = JSON.parse(value);
  if (!s || typeof s !== 'object' || !s.les || typeof s.les !== 'object' || Array.isArray(s.les)) throw new Error('Dữ liệu cục bộ không hợp lệ; chưa đồng bộ để tránh ghi đè.');
  if (!Array.isArray(s.hist)) s.hist = [];
  return s;
}
function dateMs(v) { const n = v ? Date.parse(v) : 0; return Number.isFinite(n) ? n : 0; }
function currentIds() { return new Set((window.T?.cat?.lessons || []).map(l => l.id)); }
function sectionFlags(s) { return Array.from({length:7}, (_,i) => !!(Array.isArray(s) && s[i])); }
function fromRow(row) {
  return {s:sectionFlags(row.section_progress).map(Number),d:row.status==='done',r:!!row.needs_review,
    o:dateMs(row.last_accessed_at || row.updated_at),changed:true};
}
function accessOnly(l) { return !l.changed && !l.d && !l.r && !sectionFlags(l.s).some(Boolean); }
function toRow(uid, lessonId, l) {
  const touched = Number(l.o) || Date.now();
  return {user_id:uid,lesson_id:lessonId,status:l.d?'done':(sectionFlags(l.s).some(Boolean)||l.o?'doing':'todo'),
    section_progress:sectionFlags(l.s),completed_at:l.d?new Date(touched).toISOString():null,last_accessed_at:new Date(touched).toISOString(),needs_review:!!l.r};
}
function planProgress(uid, local, remote, allowedIds) {
  const byId = new Map(remote.filter(r => allowedIds.has(r.lesson_id)).map(r => [r.lesson_id,r]));
  const writes = []; let downloaded = 0;
  for (const id of allowedIds) {
    const l = local.les[id], r = byId.get(id);
    if (r && (!l || accessOnly(l) || dateMs(r.last_accessed_at || r.updated_at) >= (Number(l.o)||0))) {
      const value = fromRow(r);
      if (!l || JSON.stringify(l)!==JSON.stringify(value)) {local.les[id]=value; downloaded++;}
    } else if(l && (!r || (Number(l.o)||0)>dateMs(r.last_accessed_at || r.updated_at))) {
      if (l.o || l.d || l.r || sectionFlags(l.s).some(Boolean)) writes.push({row:toRow(uid,id,l),expected:r});
    }
  }
  return {writes,downloaded};
}
const scopeTag = g => '[PKS:G' + g + '] ';
function attemptGrade(scope) { const match=String(scope||'').match(/^\[PKS:G(10|11|12)\] /); return match?Number(match[1]):12; }
function attemptTitle(scope) { return String(scope||'').replace(/^\[PKS:G(10|11|12)\] /,''); }
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16)); bytes[6]=bytes[6]&15|64; bytes[8]=bytes[8]&63|128;
  const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function planAttempts(uid,local,remote,grade) {
  const known=new Set(remote.map(r=>r.client_attempt_id));
  const writes=[], byId=new Map();
  // Existing IDs are preserved; history rows are immutable and uploads ignore conflicts.
  for (const h of local.hist) {
    if (!h || !Number.isFinite(Number(h.t)) || Math.abs(Number(h.t))>=8640000000000000 || !Number.isInteger(Number(h.n)) || Number(h.n)<=0 || h.sc==null || !Number.isFinite(Number(h.sc)) || Number(h.sc)<0 || Number(h.sc)>10) continue;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(h.cloud_id||''))) h.cloud_id=uuid();
    if(byId.has(h.cloud_id))continue;
    byId.set(h.cloud_id,h);
    if(!known.has(h.cloud_id)) writes.push({user_id:uid,client_attempt_id:h.cloud_id,attempt_type:h.type==='practice'?'practice':'exam',
      scope:scopeTag(grade)+String(h.title||''),question_count:Number(h.n),correct_count:Number(h.sc)/10*Number(h.n),
      score:Number(h.sc),completed_at:new Date(Number(h.t)).toISOString()});
  }
  for(const r of remote.filter(r=>attemptGrade(r.scope)===grade)) {
    if(byId.has(r.client_attempt_id))continue;
    const h={t:dateMs(r.completed_at),title:attemptTitle(r.scope),sc:r.score,n:r.question_count,type:r.attempt_type,cloud_id:r.client_attempt_id};
    local.hist.push(h);byId.set(h.cloud_id,h);
  }
  local.hist=[...byId.values()].sort((a,b)=>(Number(a?.t)||0)-(Number(b?.t)||0));
  return writes;
}
async function allRows(path) {
  const rows=[], pageSize=500;
  for(let offset=0;;offset+=pageSize) {
    const page=await api(path+'&limit='+pageSize+'&offset='+offset);
    if(!Array.isArray(page))throw new Error('Máy chủ trả về dữ liệu không hợp lệ.');
    rows.push(...page);if(page.length<pageSize)return rows;
  }
}
async function writeProgress(plan) {
  let uploaded=0,conflicts=0;
  for(const {row,expected} of plan) {
    requireSameAccount(row.user_id);
    let result;
    if(expected) {
      // Compare-and-set updated_at: a concurrent device change cannot be silently overwritten.
      const timestamp=expected.updated_at;
      if(!timestamp)throw new Error('Thiếu mốc phiên bản tiến độ; chưa ghi đè.');
      result=await api('/rest/v1/lesson_progress?user_id=eq.'+encodeURIComponent(row.user_id)+'&lesson_id=eq.'+encodeURIComponent(row.lesson_id)+'&updated_at=eq.'+encodeURIComponent(timestamp),{
        method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(row)});
    }else {
      result=await api('/rest/v1/lesson_progress?on_conflict=user_id,lesson_id',{
        method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify([row])});
    }
    if(Array.isArray(result)&&result.length)uploaded++;else conflicts++;
  }
  return {uploaded,conflicts};
}
let syncState='Chưa đồng bộ';
function syncLabel(label) {
  syncState=label;
  const button=$('#cloud-open');
  if(button && session)button.textContent='☁ '+statusText()+' · '+label;
}
function sameAccount(uid) { return !!uid && session?.user?.id===uid && read()?.user?.id===uid; }
function requireSameAccount(uid) { if(!sameAccount(uid))throw new Error('Tài khoản đã thay đổi; dừng đồng bộ.'); }
function queueSync() {
  if(!session?.user||!currentIds().size)return;
  pending=true; syncLabel('Chờ đồng bộ');
  clearTimeout(pushTimer);
  if(!busy)pushTimer=setTimeout(()=>syncProgress(),1200);
}
async function syncProgress() {
  if(!session?.user||!currentIds().size)return;
  if(busy){pending=true;return;}
  clearTimeout(pushTimer);pending=false;setBusy(true);syncLabel('Đang đồng bộ');message('Đang đồng bộ tiến độ khối '+grade()+'…');
  const uid=session.user.id, g=grade(), allowedIds=currentIds();
  let downloaded=0,uploaded=0,failed=false;
  try {
    requireSameAccount(uid);
    // Each page has one grade catalog; the server retains unique lesson IDs for all grades.
    const filter='user_id=eq.'+encodeURIComponent(uid);
    for(let retry=0;retry<2;retry++) {
      const [remote, attempts]=await Promise.all([
        allRows('/rest/v1/lesson_progress?'+filter+'&select=lesson_id,status,section_progress,completed_at,last_accessed_at,updated_at,needs_review&order=lesson_id.asc'),
        allRows('/rest/v1/quiz_attempts?'+filter+'&select=client_attempt_id,attempt_type,scope,question_count,score,completed_at&order=client_attempt_id.asc')
      ]);
      requireSameAccount(uid);
      // Read only AFTER outstanding GETs, so edits made while fetching are retained.
      const local=validLocal(uid), before=JSON.stringify(local);
      const plan=planProgress(uid,local,remote,allowedIds), attemptWrites=planAttempts(uid,local,attempts,g);
      requireSameAccount(uid);
      const after=JSON.stringify(local);
      if(after!==before) {
        localStorage.setItem(progressKey(uid),after);
        document.dispatchEvent(new Event('tin12:cloud-merged'));
      }
      downloaded+=plan.downloaded;
      const result=await writeProgress(plan.writes);
      uploaded+=result.uploaded;
      if(attemptWrites.length) {
        requireSameAccount(uid);
        await api('/rest/v1/quiz_attempts?on_conflict=user_id,client_attempt_id',{
          method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(attemptWrites)});
      }
      if(!result.conflicts)break;
      if(retry===1)throw new Error('Có thay đổi từ thiết bị khác. Vui lòng đồng bộ lại.');
    }
    syncLabel(pending?'Chờ đồng bộ':'Đã đồng bộ');
    message('Đồng bộ khối '+g+' thành công: tải '+downloaded+' bài, gửi '+uploaded+' bài và cập nhật lịch sử lượt đã hoàn tất.');
  } catch(e) {
    failed=true; syncLabel('Chưa đồng bộ');
    message('Chưa đồng bộ: '+(e.message||'Lỗi kết nối/RLS.')+'. Dữ liệu cục bộ được giữ lại.',true);
  } finally {
    setBusy(false);
    if(pending&&!failed)queueSync();
  }
}

window.TIN12_AUTH={api,getSession:()=>session,getProfile:()=>profile};
document.addEventListener('tin12:progress-changed',queueSync);
window.addEventListener('online',()=>{if(session?.user){loadProfile().catch(()=>{});queueSync();}});
window.addEventListener('storage',e=>{if(e.key===SESSION && read()?.user?.id!==session?.user?.id){clearTimeout(pushTimer);session=null;profile=null;document.dispatchEvent(new Event('tin12:auth-changed'));location.reload();}});

document.addEventListener('click', async e => {
  const t = e.target;
  if (t.id === 'cloud-open') { $('#cloud-modal').hidden = false; if(!session)$('#cloud-email').focus(); else $('#cloud-sync').focus(); }
  else if (t.id === 'cloud-close' || t.id === 'cloud-modal') { $('#cloud-modal').hidden = true; }
  else if (t.id === 'cloud-login') await authenticate('login');
  else if (t.id === 'cloud-signup') await authenticate('signup');
  else if (t.id === 'cloud-sync') await syncProgress();
  else if (t.id === 'cloud-logout') { signOutLocal(); $('#cloud-modal').hidden = true; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#cloud-modal')) $('#cloud-modal').hidden = true; });
if (session && session.user) loadProfile().then(()=>syncProgress()).catch(()=>{syncLabel('Chưa đồng bộ');message('Chưa kết nối được máy chủ. Tiến độ cục bộ vẫn được giữ lại.',true);});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render, { once:true }); else render();
})();
