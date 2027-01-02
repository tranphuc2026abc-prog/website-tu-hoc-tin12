(() => {
'use strict';
const params = new URLSearchParams(location.search);
const grade = String(params.get('grade') || '12');
if (!['10','11','12'].includes(grade)) { location.replace('index.html'); return; }
const app = document.getElementById('app');
document.title = 'Tự học Tin học ' + grade;
document.getElementById('course-name').textContent = 'TIN HỌC ' + grade;
// Reserve the track control before the network-dependent catalog arrives.
const earlyTrack = document.getElementById('pks-track-control');
const earlySelect = document.getElementById('pks-track');
if (grade==='10' && earlyTrack && earlySelect) {
  earlyTrack.hidden=false;
  earlySelect.disabled=true;
  earlySelect.value=['ICT','CS'].includes(params.get('track'))?params.get('track'):'all';
}
const load = src => new Promise((resolve,reject) => { const s=document.createElement('script'); s.src=src; s.onload=resolve; s.onerror=()=>reject(new Error(src)); document.head.append(s); });
(async () => {
 try {
   await load(grade === '12' ? 'data/catalog.js?v=20270101-g9' : 'data/catalog-' + grade + '.js?v=20270101-g9');
   const T = window.T;
   if (!T || !T.cat) throw new Error('catalog');
   T.cat.grade = Number(grade);
   T.cat.courseTitle = 'Tin học ' + grade;
   document.getElementById('course-name').textContent = 'TIN HỌC ' + grade;
   document.title = 'Tự học Tin học ' + grade;
   const track = grade==='10' && ['ICT','CS'].includes(params.get('track')) && T.cat.curriculum?.tracks?.[params.get('track')] ? params.get('track') : 'all';
   T.viewTrack=track;
   const trackControl=document.getElementById('pks-track-control'), trackSelect=document.getElementById('pks-track');
   if(grade==='10' && T.cat.curriculum?.tracks?.ICT && T.cat.curriculum?.tracks?.CS && trackControl && trackSelect){
     trackControl.hidden=false;trackSelect.disabled=false;trackSelect.value=track;
     trackSelect.addEventListener('change',()=>{
       const chosen=trackSelect.value;
       if(document.querySelector('#app [data-question-id]') && !confirm('Đổi định hướng sẽ thoát lượt luyện tập hiện tại. Tiếp tục?')){trackSelect.value=track;return;}
       location.href='course.html?grade=10'+(chosen==='all'?'':'&track='+chosen)+'#/';
     });
   } else if(trackControl){trackControl.hidden=true;}
   for(const [id,page] of [['pks-curriculum-link','curriculum.html'],['pks-matrix-link','matrix.html']]) { const link=document.getElementById(id); if(link) link.href=page+'?grade='+grade+(track==='all'?'':'&track='+track); }
   await load('assets/js/app.js?v=20270101-g9');
   await load('assets/js/panels.js?v=20261227-g6');
   if(navigator.onLine !== false) {
     try {
       await load('assets/js/supabase-config.js');
       await load('assets/js/supabase-cloud.js?v=20261227-g6');
       await load('assets/js/teacher-dashboard.js?v=20270101-g9');
       await load('assets/js/assignments.js?v=20261227-g6');
     } catch(error) { console.warn('Chức năng trực tuyến chưa tải được; học liệu cục bộ vẫn khả dụng.',error); }
   }
 } catch (error) {
   app.innerHTML = '<section class="load-error" role="alert"><h1>Chưa tải được học liệu khối ' + grade + '</h1><p>Hãy kiểm tra kết nối tới tệp dữ liệu, tải lại trang hoặc mở trang chọn khối để thử lại.</p><p><a class="btn pri" href="course.html?grade=' + grade + '">Tải lại khối này</a> <a class="btn" href="index.html">Chọn khối khác</a></p></section>';
   console.error(error);
 }
})();
})();
