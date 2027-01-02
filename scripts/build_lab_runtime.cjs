#!/usr/bin/env node
'use strict';
// Produce only the pinned, public runtime artifacts needed by lab.html.
// Run npm install pyodide@0.26.4 sql.js@1.11.0 beforehand.
// LAB_NODE_MODULES_ROOT is an optional path to the directory containing
// node_modules, for a separate reproducible build/test workspace.
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const modules=path.resolve(process.env.LAB_NODE_MODULES_ROOT||root,'node_modules');
const out=path.join(root,'assets/vendor/lab');
const specs=[
 {name:'pyodide',version:'0.26.4',license:'Apache-2.0',files:['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']},
 {name:'sql.js',version:'1.11.0',license:'MIT',files:['dist/sql-wasm.js','dist/sql-wasm.wasm','LICENSE']}
];
fs.mkdirSync(out,{recursive:true});
const records=[];
// Verified byte hashes of the exact public NPM distributions. A changed
// package must be reviewed before replacing these values.
const expected={
  "pyodide.js": "c0069107621d5b942a659e737a12e774cc0451feaa2256f475d72e071d844ec7",
  "pyodide.asm.js": "919560652ed3dad3707cb3a394785da1e046fb13dc0defa162058ff230cb7eed",
  "pyodide.asm.wasm": "b7e66a19427a55010ac3367c1b6c64b893f9826f783412945fdf0c3337f3bc94",
  "python_stdlib.zip": "72894522b791858b9d613ac786b951d8b5094035dcf376313ea24a466810f336",
  "pyodide-lock.json": "cd50b49de944c579045e122fe8628b31f9ce446379f032f36c05e273d38766e0",
  "sql-wasm.js": "43a1f4a4e43a3869ae290c55e67ffe166652bdc5aba5561e0e04eed7bf9651ee",
  "sql-wasm.wasm": "083460b3e9d428ebbbbaa03918ba55da33d810e0fb3470d4b5d8677b462b2c2b",
  "sql.js-LICENSE.txt": "60a3f6e4d7b29b4321359e683b36cf198d24f58e24582070f56e6fa89d5ee2be"
};
for(const spec of specs){
 const source=path.join(modules,spec.name);
 const pkg=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'));
 if(pkg.version!==spec.version)throw Error(spec.name+' expected version '+spec.version+', got '+pkg.version);
 for(const item of spec.files){
  const name=item==='LICENSE'?'sql.js-LICENSE.txt':path.basename(item);
  const data=fs.readFileSync(path.join(source,item));
  const sha256=crypto.createHash('sha256').update(data).digest('hex');
  if(sha256!==expected[name])throw Error('Runtime SHA-256 mismatch: '+name);
  fs.writeFileSync(path.join(out,name),data);
  records.push({name,package:spec.name,version:spec.version,bytes:data.length,sha256});
 }
}
const documentation='Third-party runtimes are unmodified, pinned public NPM artifacts.\n'
 +'Pyodide 0.26.4 — source and Mozilla Public License 2.0: https://github.com/pyodide/pyodide/tree/0.26.4\n'
 +'The NPM package metadata lists Apache-2.0; both source and Apache license texts are in ../../licenses/lab/.\n'
 +'CPython 3.12.1 — source and license: https://github.com/python/cpython/tree/v3.12.1 ; license in ../../licenses/lab/.\n'
 +'Emscripten 3.1.58 — source and license: https://github.com/emscripten-core/emscripten/tree/3.1.58 ; license in ../../licenses/lab/.\n'
 +'sql.js 1.11.0 — MIT: see sql.js-LICENSE.txt and https://github.com/sql-js/sql.js/tree/v1.11.0\n'
 +'SQLite — public domain: https://sqlite.org/copyright.html\n';
fs.writeFileSync(path.join(out,'THIRD_PARTY.txt'),documentation,'utf8');
fs.writeFileSync(path.join(out,'runtime-manifest.json'),JSON.stringify({schema:1,files:records},null,2)+'\n','utf8');
console.log('Lab runtime generated:',records.length,'files; '+records.reduce((n,f)=>n+f.bytes,0)+' bytes');
