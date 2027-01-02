(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const limits={code:20000,input:2000,output:16000};
  const examples={
    html:[
      {name:'Thẻ giới thiệu',task:'Tạo thẻ giới thiệu với tiêu đề, mô tả và danh sách sở thích. Hãy thử đổi màu nền và khoảng cách.',code:'<section class="card">\n  <h1>Xin chào! 👋</h1>\n  <p>Tôi đang học thiết kế web.</p>\n  <h2>Sở thích</h2>\n  <ul>\n    <li>Đọc sách</li>\n    <li>Lập trình</li>\n  </ul>\n</section>',css:'.card {\n  max-width: 340px;\n  margin: 32px auto;\n  padding: 24px;\n  border-radius: 16px;\n  background: #e6f1ff;\n  color: #153968;\n}\nh1 { font-size: 28px; }'},
      {name:'Bảng thời khóa biểu',task:'Dùng table, thead, tbody, tr, th, td để tạo bảng. Thử thêm một ngày và đổi màu hàng tiêu đề.',code:'<h1>Lịch tự học</h1>\n<table>\n  <thead><tr><th>Ngày</th><th>Môn học</th></tr></thead>\n  <tbody>\n    <tr><td>Thứ hai</td><td>Tin học</td></tr>\n    <tr><td>Thứ ba</td><td>Toán</td></tr>\n  </tbody>\n</table>',css:'table { border-collapse: collapse; width: 100%; }\nth, td { border: 1px solid #cdd8e5; padding: 12px; }\nth { background: #174e97; color: white; }\nh1 { color: #152e55; }'}
    ],
    python:[
      {name:'Biến và phép tính',task:'Tính trung bình cộng của ba số. Hãy sửa giá trị và dự đoán kết quả trước khi chạy.',code:'a = 7\nb = 8\nc = 9\ntrung_binh = (a + b + c) / 3\nprint(trung_binh)',input:'',expected:'8.0'},
      {name:'Vòng lặp for',task:'Tính tổng từ 1 đến n. Với n = 5, đầu ra mong đợi là 15.',code:'n = int(input())\ntong = 0\nfor i in range(1, n + 1):\n    tong += i\nprint(tong)',input:'5',expected:'15'},
      {name:'Hàm và điều kiện',task:'Viết hàm kiểm tra số chẵn. Với danh sách mẫu, hãy in lần lượt True, False, True.',code:'def la_so_chan(n):\n    return n % 2 == 0\n\nfor x in [2, 5, 8]:\n    print(la_so_chan(x))',input:'',expected:'True\nFalse\nTrue'}
    ],
    sql:[
      {name:'SELECT, WHERE, ORDER BY',task:'Liệt kê sản phẩm có giá từ 10.000 đến dưới 100.000 đồng theo giá tăng dần.',code:'SELECT ten, gia\nFROM san_pham\nWHERE gia >= 10000 AND gia < 100000\nORDER BY gia;',expected:['Vở | 12000','Chuột | 95000']},
      {name:'JOIN hai bảng',task:'Ghép tên sản phẩm với tên loại bằng khóa loai_id.',code:'SELECT s.ten AS san_pham, l.ten AS loai\nFROM san_pham AS s\nJOIN loai AS l ON s.loai_id = l.id\nORDER BY s.id;',expected:['Bút | Văn phòng','Bàn phím | Điện tử']},
      {name:'GROUP BY và COUNT',task:'Thống kê số lượng sản phẩm trong mỗi loại.',code:'SELECT l.ten, COUNT(*) AS so_luong\nFROM san_pham AS s\nJOIN loai AS l ON s.loai_id = l.id\nGROUP BY l.id, l.ten\nORDER BY l.id;',expected:['Văn phòng | 2','Điện tử | 2']}
    ]
  };
  const runtime={
    html:{format:'HTML + CSS',name:'Xem trước bằng iframe cách ly',hint:'JavaScript bị vô hiệu hóa. Chỉ các thẻ trình bày được giữ; CSS nội tuyến và CSS trong ô soạn thảo được áp dụng. Liên kết và tài nguyên ngoài bị chặn.'},
    python:{format:'Python 3 · thư viện chuẩn có sẵn',name:'Pyodide 0.26.4 · WebAssembly',hint:'Mỗi lần chạy dùng worker mới, không truy cập mạng hoặc tài khoản. Dùng print() để hiển thị; giới hạn chạy 5 giây, khởi động 30 giây. Lượt đầu tải bộ chạy khoảng 14 MB.'},
    sql:{format:'SQLite · cú pháp SQL',name:'sql.js 1.11.0 · WebAssembly',hint:'Cơ sở dữ liệu mẫu được tạo mới mỗi lượt. Có thể SELECT, INSERT, UPDATE, CREATE TABLE và JOIN; giới hạn 100 dòng, 20 lệnh, 5 giây chạy.'}
  };
  const assets={
    python:['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'],
    sql:['sql-wasm.js','sql-wasm.wasm']
  };
  const draft={};
  let active=null, mode='html', exampleIndex=0;

  function badge(text,state='neutral'){$('runtime-badge').textContent=text;$('runtime-badge').className='lab-status '+state;}
  function setBusy(busy){
    $('run-code').disabled=busy;
    $('stop-code').hidden=!busy;
    $('reset-code').disabled=busy;
    $('load-example').disabled=busy;
  }
  function hideCheck(){$('check-result').hidden=true;$('check-result').className='lab-check';}
  function saveDraft(){draft[mode]={code:$('code').value,css:$('css-code').value,input:$('stdin').value,exampleIndex};}
  function loadExample(i,runPreview=false) {
    const example=examples[mode][i];
    if(!example)return;
    exampleIndex=i;$('examples').value=String(i);
    $('code').value=example.code;$('css-code').value=example.css||'';$('stdin').value=example.input||'';
    $('task-title').textContent=example.name;$('task-description').textContent=example.task;
    $('output').textContent='Nhấn Chạy thử để xem kết quả.';
    hideCheck();badge('Sẵn sàng');
    saveDraft();
    if(mode==='html'&&runPreview)renderPreview();
  }
  function end(job,kind,message,output='') {
    if(active!==job)return;
    active=null;clearTimeout(job.timer);job.controller.abort();
    if(job.frame)job.frame.remove();
    setBusy(false);
    $('output').textContent=output||message;
    badge(kind==='done'?'Hoàn thành':'Chưa hoàn thành',kind==='done'?'success':'error');
    hideCheck();
    const expected=examples[mode][exampleIndex].expected;
    if(kind==='done'&&expected&&job.mode===mode){
      const match=typeof expected==='string' ? output.trim()===expected : expected.every(fragment=>output.includes(fragment));
      const check=$('check-result');
      check.hidden=false;check.className='lab-check '+(match?'pass':'fail');
      check.textContent=match?'Tự kiểm tra: đầu ra phù hợp mục tiêu của bài mẫu.':'Đầu ra khác mục tiêu bài mẫu. Nếu em sửa đề bài hoặc dữ liệu, hãy tự đối chiếu kết quả mới.';
    }
    if(kind==='done'&&!output)$('output').textContent=message+'\n(Không có dữ liệu được in ra.)';
  }
  function cancel(){if(active)end(active,'error','Đã dừng chương trình.');}
  function switchMode(next) {
    if(!Object.hasOwn(examples,next) || (next===mode&&$('examples').options.length))return;
    if($('examples').options.length)saveDraft();
    cancel();mode=next;
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    $('editor-format').textContent=runtime[mode].format;
    $('runtime-name').textContent=runtime[mode].name;
    $('runtime-hint').textContent=runtime[mode].hint;
    $('code-label').textContent=mode==='html'?'HTML':mode==='python'?'Mã Python':'Câu lệnh SQL';
    $('css-area').hidden=mode!=='html';$('stdin-area').hidden=mode!=='python';
    $('preview-area').hidden=mode!=='html';$('output').hidden=mode==='html';$('sql-schema').hidden=mode!=='sql';
    const select=$('examples');select.replaceChildren();
    examples[mode].forEach((e,i)=>{const option=document.createElement('option');option.value=i;option.textContent=e.name;select.append(option);});
    const saved=draft[mode];
    loadExample(saved?saved.exampleIndex:0);
    if(saved){$('code').value=saved.code;$('css-code').value=saved.css;$('stdin').value=saved.input;saveDraft();}
    if(mode==='html')renderPreview();
  }

  // An inert template is used to parse user HTML. The resulting tree is never
  // inserted into the main document. Construct a presentation-only copy.
  const allowedTags=new Set('article aside blockquote br caption code colgroup col dd details div dl dt em figure figcaption footer h1 h2 h3 h4 h5 h6 header hr i img kbd li main mark nav ol p pre s samp section small span strong sub summary sup table tbody td th thead tfoot tr u ul var abbr b a'.split(' '));
  const dropTags=new Set('script style iframe frame frameset object embed link meta base template svg math noscript audio video source track canvas title head'.split(' '));
  const safeAttrs=new Set(['id','class','style','title','lang','dir','role','aria-label','aria-hidden','alt','width','height','colspan','rowspan','scope','open','start','reversed','value']);
  function sanitizeHTML(raw){
    const input=document.createElement('template');input.innerHTML=raw;
    const output=document.createElement('template');
    let nodes=0;
    function visit(node,target,depth){
      if(depth>45||++nodes>2000)return;
      if(node.nodeType===Node.TEXT_NODE){target.append(document.createTextNode(node.textContent));return;}
      if(node.nodeType!==Node.ELEMENT_NODE)return;
      const tag=node.localName.toLowerCase();
      if(dropTags.has(tag))return;
      if(!allowedTags.has(tag)){for(const child of node.childNodes)visit(child,target,depth+1);return;}
      const copy=document.createElement(tag);
      for(const attr of node.attributes){
        const name=attr.name.toLowerCase(), val=attr.value;
        if(name==='src'&&tag==='img'&&val.length<=20000&&/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(val)){copy.setAttribute('src',val);continue;}
        if(!safeAttrs.has(name)||val.length>3000)continue;
        if(['width','height','rowspan','colspan','start'].includes(name)){
          if(!/^\d{1,4}$/.test(val)||Number(val)<1||Number(val)>(['rowspan','colspan'].includes(name)?100:1200))continue;
        }
        copy.setAttribute(name,val);
      }
      for(const child of node.childNodes)visit(child,copy,depth+1);
      target.append(copy);
    }
    for(const node of input.content.childNodes)visit(node,output.content,0);
    return output.innerHTML;
  }
  function renderPreview(){
    const code=$('code').value,css=$('css-code').value;
    if(code.length>limits.code||css.length>limits.code){badge('Mã quá dài','error');return;}
    // Prevent a CSS raw-text closing tag from introducing HTML.
    const safeCSS=css.replace(/<\/(style)/gi,'\\3c /$1');
    const policy="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; script-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'";
    $('preview').srcdoc='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px/1.5 system-ui,sans-serif;padding:16px;color:#14213d;overflow-wrap:anywhere}img{max-width:100%}table{max-width:100%}'+safeCSS+'</style></head><body>'+sanitizeHTML(code)+'</body></html>';
    badge('Đã xem trước','success');
  }
  function nonce(){
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function run(){
    if(active)return;
    saveDraft();hideCheck();
    if(mode==='html'){renderPreview();return;}
    const code=$('code').value,input=$('stdin').value;
    if(!code.trim()||code.length>limits.code||input.length>limits.input){badge('Mã trống hoặc quá dài','error');$('output').textContent='Hãy nhập mã hợp lệ trước khi chạy.';return;}
    const job={nonce:nonce(),mode,code,stdin:input,controller:new AbortController(),frame:null,timer:null,assets:null,sent:false};
    active=job;setBusy(true);badge('Đang tải bộ chạy','running');$('output').textContent='Đang tải tài nguyên cần thiết từ website. Vui lòng chờ…';
    job.timer=setTimeout(()=>end(job,'error','Tải hoặc thực thi bộ chạy quá lâu. Hãy thử lại.'),60000);
    try {
      const values=await Promise.all(assets[job.mode].map(async name=>{
        const url=new URL('assets/vendor/lab/'+name,location.href);
        const response=await fetch(url,{signal:job.controller.signal,credentials:'omit',cache:'force-cache',redirect:'error'});
        if(!response.ok)throw new Error('Tệp bộ chạy chưa sẵn sàng');
        const size=Number(response.headers.get('content-length'));
        if(size>16*1024*1024)throw new Error('Tệp bộ chạy vượt giới hạn');
        const buffer=await response.arrayBuffer();
        if(!buffer.byteLength||buffer.byteLength>16*1024*1024)throw new Error('Tệp bộ chạy không hợp lệ');
        return [name,buffer];
      }));
      if(active!==job)return;
      job.assets=Object.fromEntries(values);
      badge('Đang khởi động','running');$('output').textContent='Đang khởi động môi trường thực thi cách ly…';
      const frame=document.createElement('iframe');
      frame.setAttribute('sandbox','allow-scripts');
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.title='Bộ chạy phòng thực hành cách ly';
      frame.src='lab-runner.html#'+job.nonce;
      job.frame=frame;$('runner-host').append(frame);
    }catch(_){
      end(job,'error','Không tải được bộ chạy. Cần mở bản website đã đóng gói runtime qua HTTP(S); nếu mất mạng hoặc thiếu tài nguyên, dùng HTML/CSS trước.');
    }
  }
  window.addEventListener('message',event=>{
    const job=active,d=event.data;
    if(!job||!job.frame||event.source!==job.frame.contentWindow||event.origin!=='null'||!d||d.channel!=='pks-lab'||d.nonce!==job.nonce)return;
    if(d.kind==='ready'&&!job.sent){
      job.sent=true;job.frame.contentWindow.postMessage({channel:'pks-lab',nonce:job.nonce,kind:'run',mode:job.mode,code:job.code,stdin:job.stdin,assets:job.assets},'*',Object.values(job.assets));job.assets=null;
    }else if(d.kind==='running'&&job.sent){
      badge('Đang thực thi','running');$('output').textContent='Đang chạy mã trong worker…';
    }else if(['done','error'].includes(d.kind)&&job.sent&&typeof d.message==='string'&&typeof d.output==='string'){
      end(job,d.kind,d.message.slice(0,1200),d.output.slice(0,limits.output));
    }
  });
  document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>switchMode(button.dataset.mode)));
  $('run-code').addEventListener('click',run);$('stop-code').addEventListener('click',cancel);
  $('load-example').addEventListener('click',()=>loadExample(Number($('examples').value),true));
  $('reset-code').addEventListener('click',()=>loadExample(exampleIndex,true));
  window.addEventListener('pagehide',cancel);
  const requested=new URLSearchParams(location.search).get('mode');
  switchMode(Object.hasOwn(examples,requested)?requested:'html');
})();
