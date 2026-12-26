/* The runner must always be loaded in a sandboxed, opaque-origin iframe.
 * The outer page transfers only the pinned public runtime files; no user data
 * or account credentials are passed. This worker has a no-network CSP and
 * is destroyed after each run, including timeouts and user cancellation.
 */
(function () {
  'use strict';
  const nonce = location.hash.slice(1);
  if (window.parent === window || window.origin !== 'null' || !/^[a-f0-9]{32}$/.test(nonce)) return;
  const send = (kind, extra = {}) => window.parent.postMessage({ channel:'pks-lab', nonce, kind, ...extra }, '*');
  const LIMIT_CODE = 20000, LIMIT_INPUT = 2000, LIMIT_OUTPUT = 16000;
  const ASSETS = {
    python:['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'],
    sql:['sql-wasm.js','sql-wasm.wasm']
  };
  let worker = null, timer = null, busy = false, finished = false;

  function finish(kind, message, output = '') {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    if (worker) { worker.terminate(); worker = null; }
    send(kind, { message:String(message).slice(0,1200), output:String(output).slice(0,LIMIT_OUTPUT) });
  }
  function timeout(ms, message) {
    clearTimeout(timer);
    timer=setTimeout(()=>finish('error',message),ms);
  }
  // This entire function is serialized into a fresh blob Worker.
  function workerMain() {
    'use strict';
    const send = self.postMessage.bind(self);
    const nativeImport = self.importScripts.bind(self);
    const BASE = 'https://pks-runtime.invalid/';
    const OUTPUT_LIMIT=16000, ROW_LIMIT=100, STMT_LIMIT=20;
    let output = '', truncated = false;
    function append(value) {
      const text = String(value);
      const room = OUTPUT_LIMIT - output.length;
      if (room > 0) output += text.slice(0, room);
      if (text.length > Math.max(0,room)) truncated = true;
    }
    function result() {
      return truncated ? output.slice(0,OUTPUT_LIMIT-36) + '\n[Đã giới hạn độ dài đầu ra.]' : output;
    }
    function errorMessage(err) {
      return String(err && err.message || err || 'Lỗi không xác định').slice(0,4000);
    }
    self.addEventListener('message', async event => {
      const { mode, code, stdin, assets } = event.data;
      const files = new Map(Object.entries(assets));
      const findAsset = input => {
        const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, BASE);
        if (url.origin !== new URL(BASE).origin || url.search || url.hash) throw new Error('Mạng không được phép trong phòng thực hành');
        const name = url.pathname.slice(1);
        if (!files.has(name)) throw new Error('Tệp/gói không có trong bộ chạy được cài đặt: ' + name.slice(0,100));
        return {name,buffer:files.get(name)};
      };
      // Pyodide's own loader can fetch the transferred runtime files only.
      // Native network is separately blocked by the sandbox CSP.
      self.fetch = async input => {
        const {name,buffer}=findAsset(input);
        const type=name.endsWith('.wasm')?'application/wasm':name.endsWith('.json')?'application/json':name.endsWith('.js')?'text/javascript':'application/octet-stream';
        return new Response(buffer, {status:200, headers:{'Content-Type':type}});
      };
      self.importScripts = (...urls) => {
        for(const input of urls) {
          const {name,buffer}=findAsset(input);
          if(!name.endsWith('.js')) throw new Error('Không phải mã bộ chạy JavaScript');
          const objectURL=URL.createObjectURL(new Blob([buffer],{type:'text/javascript'}));
          try {nativeImport(objectURL);} finally {URL.revokeObjectURL(objectURL);}
        }
      };
      // Bound the initial WASM memory and its maximum where the runtime allocates it.
      // The hard wall-clock timeout remains necessary; this is not a general browser memory sandbox.
      const NativeMemory=WebAssembly.Memory;
      WebAssembly.Memory=new Proxy(NativeMemory,{construct(target,args){
        const desc=args[0]||{};
        const maximum=Math.min(desc.maximum??4096,4096);
        if((desc.initial??0)>maximum) throw new Error('Vượt giới hạn bộ nhớ');
        return Reflect.construct(target,[{...desc,maximum}],target);
      }});
      try {
        if(mode==='python'){
          self.importScripts(BASE+'pyodide.js');
          const lines=stdin.split('\n');let at=0;
          const py=await self.loadPyodide({
            indexURL:BASE, jsglobals:Object.create(null),
            stdin:()=>at<lines.length ? lines[at++] : null,
            stdout:text=>append(text+'\n'), stderr:text=>append(text+'\n')
          });
          send({kind:'running'});
          const value=await py.runPythonAsync(code);
          // Python programs print with print(); displaying arbitrary PyProxy
          // representations can trigger extra user code and isn't needed.
          if(value&&typeof value.destroy==='function')value.destroy();
          send({kind:'done',output:result(),message:'Đã chạy xong Python.'});
        }else if(mode==='sql'){
          self.importScripts(BASE+'sql-wasm.js');
          const SQL=await self.initSqlJs({wasmBinary:files.get('sql-wasm.wasm')});
          const db=new SQL.Database();
          try {
            db.run("CREATE TABLE loai(id INTEGER PRIMARY KEY, ten TEXT NOT NULL); INSERT INTO loai VALUES (1,'Văn phòng'),(2,'Điện tử'); CREATE TABLE san_pham(id INTEGER PRIMARY KEY, ten TEXT NOT NULL, gia INTEGER NOT NULL, loai_id INTEGER); INSERT INTO san_pham VALUES (1,'Bút',5000,1),(2,'Vở',12000,1),(3,'Chuột',95000,2),(4,'Bàn phím',180000,2);");
            send({kind:'running'});
            let statements=0, rowsSeen=0, limited=false;
            for(const stmt of db.iterateStatements(code)){
              if(++statements>STMT_LIMIT){limited=true;break;}
              const cols=stmt.getColumnNames();
              append('Lệnh '+statements+'\n');
              if(cols.length){
                append(cols.map(x=>String(x).slice(0,150)).join(' | ')+'\n');
                let rows=0;
                while(stmt.step()){
                  if(rowsSeen>=ROW_LIMIT){limited=true;break;}
                  const values=stmt.get().map(x=>x===null?'NULL':x instanceof Uint8Array?'[BLOB '+x.length+' byte]':String(x).slice(0,1000));
                  append(values.join(' | ')+'\n');rows++;rowsSeen++;
                }
                append('('+rows+(limited?'+':'')+' dòng hiển thị)\n\n');
              }else{
                stmt.step();
                append('Đã thực thi lệnh không trả về bảng kết quả.\n\n');
              }
              if(limited)break;
            }
            if(!statements)append('Không có lệnh SQL để thực hiện.\n');
            if(limited)append('[Giới hạn tối đa '+ROW_LIMIT+' dòng hoặc '+STMT_LIMIT+' lệnh.]\n');
            send({kind:'done',output:result(),message:'Đã chạy xong SQL. Cơ sở dữ liệu tạm sẽ được hủy.'});
          }finally{db.close();}
        }else throw new Error('Chế độ không hợp lệ');
      }catch(err){
        append('\nLỗi: '+errorMessage(err));
        send({kind:'error',output:result(),message:'Chưa thể hoàn thành chương trình. Kiểm tra mã và chạy lại.'});
      }
    },{once:true});
  }

  window.addEventListener('message', event=>{
    if (event.source!==window.parent || !event.data || event.data.channel!=='pks-lab' || event.data.nonce!==nonce || finished) return;
    if(event.data.kind==='stop'){finish('error','Đã dừng chương trình.');return;}
    if(event.data.kind!=='run'||busy)return;
    busy=true;
    const {mode,code,stdin,assets}=event.data;
    if(!ASSETS[mode] || typeof code!=='string'||code.length>LIMIT_CODE||typeof stdin!=='string'||stdin.length>LIMIT_INPUT||!assets||Object.keys(assets).length!==ASSETS[mode].length||!ASSETS[mode].every(name=>assets[name] instanceof ArrayBuffer&&assets[name].byteLength>0&&assets[name].byteLength<=16*1024*1024)){
      finish('error','Dữ liệu gửi tới bộ chạy không hợp lệ.');return;
    }
    try {
      const blob=new Blob(['('+workerMain.toString()+')();'],{type:'text/javascript'});
      const objectURL=URL.createObjectURL(blob);
      worker=new Worker(objectURL);
      URL.revokeObjectURL(objectURL);
      let started=false;
      worker.onmessage=e=>{
        const d=e.data;
        if(!d || !['running','done','error'].includes(d.kind))return;
        if(d.kind==='running'&&!started){started=true;timeout(5000,'Đã dừng chương trình vì vượt quá 5 giây chạy.');send('running');return;}
        if(d.kind==='done'||d.kind==='error') {
          if(typeof d.output!=='string'||typeof d.message!=='string'||d.output.length>LIMIT_OUTPUT||d.message.length>1200){finish('error','Đầu ra của chương trình không hợp lệ.');return;}
          finish(d.kind,d.message,d.output);
        }
      };
      worker.onerror=()=>finish('error','Không khởi động được bộ chạy cách ly. Hãy thử lại hoặc dùng HTML/CSS.');
      timeout(30000,'Bộ chạy khởi động quá lâu. Hãy thử lại trên thiết bị hoặc kết nối khác.');
      worker.postMessage({mode,code,stdin,assets},Object.values(assets));
    }catch(_){finish('error','Trình duyệt không hỗ trợ bộ chạy WebAssembly cách ly hoặc tài nguyên chưa sẵn sàng.');}
  });
  send('ready');
})();
