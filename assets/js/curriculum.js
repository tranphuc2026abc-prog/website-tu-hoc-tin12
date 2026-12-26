(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const grade=$('grade'), track=$('track'), term=$('term'), status=$('curr-status'), list=$('curr-list'), assessment=$('assessment');
  let cat, generation=0;
  const label = {ICT:'Tin học ứng dụng (ICT)',CS:'Khoa học máy tính (CS)'};
  function render(){
    if(!cat) return;
    const t=cat.curriculum.tracks[track.value], hk=term.value;
    const included=p=>hk==='all'||(hk==='HK1'?p<=36:p>=37);
    const lessons=cat.lessons.filter(l=>t.lessons.includes(l.id) && t.periods[l.id].some(included));
    const periods=lessons.reduce((s,l)=>s+t.periods[l.id].filter(included).length,0);
    const exams=t.assessmentPeriods.filter(included);
    status.textContent=lessons.length+' bài · '+periods+' tiết học · '+exams.length+' tiết ôn tập/kiểm tra';
    list.replaceChildren();
    for(const l of lessons){
      const row=document.createElement('article');row.className='curr-row';
      const n=document.createElement('span');n.className='curr-n';n.textContent='Bài '+l.n;
      const block=document.createElement('div');
      const a=document.createElement('a');a.href='course.html?grade='+grade.value+(grade.value==='10'?'&track='+track.value:'')+'#/lesson/'+encodeURIComponent(l.id);a.textContent=l.title.replace(/^Bài \d+\.\s*/,'');
      const small=document.createElement('small');small.textContent=cat.topics[l.topic];block.append(a,small);
      const ps=document.createElement('span');ps.className='curr-period';ps.textContent='Tiết '+t.periods[l.id].filter(included).join(', ');
      row.append(n,block,ps);list.append(row);
    }
    assessment.textContent='Tiết ôn tập/kiểm tra ngoài bài học: '+exams.join(', ')+'.';
  }
  async function load(){
    const token=++generation;cat=null;track.replaceChildren();list.replaceChildren();assessment.textContent='';status.textContent='Đang tải chương trình…';
    try{
      const path=grade.value==='12'?'data/catalog.js':'data/catalog-'+grade.value+'.js';
      const res=await fetch(path);if(!res.ok)throw Error('catalog');
      const raw=await res.text(), match=raw.match(/\.cat\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
      if(!match)throw Error('bad catalog');
      const next=JSON.parse(match[1]);if(!next.curriculum?.tracks)throw Error('missing PPCT');
      if(token!==generation)return;cat=next;
      for(const t of Object.keys(cat.curriculum.tracks)){const opt=document.createElement('option');opt.value=t;opt.textContent=label[t];track.append(opt);}
      const requested=new URLSearchParams(location.search).get('track');if(grade.value==='10' && cat.curriculum.tracks[requested])track.value=requested;
      render();
    }catch(e){if(token===generation) status.textContent='Không tải được PPCT. Hãy mở bằng website hoặc máy chủ HTTP và kiểm tra kết nối.';}
  }
  const g=new URLSearchParams(location.search).get('grade');if(['10','11','12'].includes(g))grade.value=g;
  grade.addEventListener('change',load);track.addEventListener('change',render);term.addEventListener('change',render);load();
})();
