'use strict';
// Reproducible lab measurements of the staged public artifact only, never production.
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROUTES = [
  ['portal','index.html'],
  ['course10','course.html?grade=10&track=ICT'],
  ['course11','course.html?grade=11'],
  ['lesson12','course.html?grade=12#/lesson/ICT12_B07']
];
const DEVICES = ['mobile','desktop'];
const CATEGORIES = ['performance','accessibility','best-practices'];
// Predeclared lab acceptance thresholds; not a field-performance or WCAG certification.
const FLOORS = {
  mobile: {performance:.80,accessibility:.90,'best-practices':.85},
  desktop: {performance:.90,accessibility:.90,'best-practices':.85}
};
const METRICS = ['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift'];
const MIME = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf','.wasm':'application/wasm',
  '.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const PREFIX = '/preview/pks/';

function summarize(lhr, device, name, url) {
  const row = {device,name,url,version:lhr?.lighthouseVersion,scores:{},metrics:{},failures:[]};
  if (!row.version) row.failures.push('missing Lighthouse version');
  if (lhr?.requestedUrl !== url) row.failures.push('report URL does not match requested route');
  if (lhr?.runtimeError) row.failures.push('Lighthouse runtime error: '+String(lhr.runtimeError.code||'unknown'));
  const origin = new URL(url).origin;
  try {
    const actual = new URL(lhr.finalDisplayedUrl || lhr.finalUrl);
    const requested = new URL(url);
    if(actual.origin!==origin || actual.pathname!==requested.pathname || actual.search!==requested.search) row.failures.push('unexpected final route');
    if(requested.hash && actual.hash!==requested.hash) row.failures.push('unexpected final hash route');
  } catch (_) { row.failures.push('missing final URL'); }
  for (const cat of CATEGORIES) {
    const score=lhr?.categories?.[cat]?.score;
    if (!Number.isFinite(score)||score<0||score>1) row.failures.push('missing or invalid category: '+cat);
    else {
      row.scores[cat]=score;
      if(score<FLOORS[device][cat]) row.failures.push(cat+' '+score+' < '+FLOORS[device][cat]);
    }
  }
  for (const id of METRICS) {
    const value=lhr?.audits?.[id]?.numericValue;
    if(!Number.isFinite(value)||value<0) row.failures.push('missing or invalid metric: '+id);
    else row.metrics[id]=value;
  }
  const requests=lhr?.audits?.['network-requests']?.details?.items;
  if(!Array.isArray(requests)||!requests.some(r=>typeof r.url==='string'&&r.url.split('#')[0]===url.split('#')[0])) row.failures.push('missing main document network evidence');
  else {
    const external=requests.filter(r=>{
      try {const u=new URL(r.url);return ['http:','https:'].includes(u.protocol)&&u.origin!==origin;}catch(_){return false;}
    });
    if(external.length) row.failures.push('external HTTP(S) requests: '+external.length);
  }
  row.passed=row.failures.length===0;
  return row;
}

function createArtifactServer(root) {
  return createServer((req,res)=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(!pathname.startsWith(PREFIX)) return res.writeHead(404).end();
      const relative=pathname.slice(PREFIX.length)||'index.html';
      const file=path.resolve(root,relative);
      if(!file.startsWith(root+path.sep)) return res.writeHead(403).end();
      const real=fs.realpathSync(file);
      if(!real.startsWith(root+path.sep)) return res.writeHead(403).end();
      const stat=fs.statSync(real);
      if(!stat.isFile()) return res.writeHead(404).end();
      res.writeHead(200,{'Content-Type':MIME[path.extname(real)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      fs.createReadStream(real).on('error',()=>res.destroy()).pipe(res);
    } catch (_) {res.writeHead(404).end();}
  });
}

async function runCLI(executable, args, env) {
  return new Promise((resolve,reject)=>{
    const child=spawn(executable,args,{env,stdio:['ignore','inherit','inherit']});
    const timer=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('Lighthouse case exceeded 180 seconds'));},180000);
    child.once('error',e=>{clearTimeout(timer);reject(e);});
    child.once('close',code=>{clearTimeout(timer);code===0?resolve():reject(new Error('Lighthouse CLI exit '+code));});
  });
}

async function main(){
  const root=fs.realpathSync(path.resolve(process.argv[2]||'_site'));
  const out=path.resolve(process.argv[3]||'g6-quality/lighthouse');
  fs.mkdirSync(out,{recursive:true});
  const {chromium}=require(process.env.PW||'playwright');
  const cli=path.resolve('node_modules/.bin/lighthouse');
  const chrome=chromium.executablePath();
  assert.ok(fs.existsSync(cli),'pinned Lighthouse CLI missing');
  assert.ok(fs.existsSync(chrome),'Playwright Chromium executable missing');
  const server=createArtifactServer(root);
  // A rejecting loopback proxy makes external HTTP and HTTPS unreachable without
  // injecting artificial CSP headers into the measured artifact.
  const proxy=createServer((_req,res)=>res.writeHead(403).end());
  proxy.on('connect',(_req,socket)=>socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'));
  const results={scope:'staged artifact, simulated lab settings; not real network/device, field Web Vitals or independent WCAG',floors:FLOORS,cases:[]};
  try {
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(0,'127.0.0.1',resolve);});
    const base='http://127.0.0.1:'+server.address().port+PREFIX;
    const proxyURL='http://127.0.0.1:'+proxy.address().port;
    for(const device of DEVICES) for(const [name,route] of ROUTES){
      const url=base+route;
      const output=path.join(out,device+'-'+name+'.json');
      // Never reuse prior reports. The rejecting proxy prevents contact with hosted production.
      fs.rmSync(output,{force:true});
      try{
        const args=[url,'--quiet','--output=json','--output-path='+output,
          '--only-categories='+CATEGORIES.join(','),
          '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --disable-background-networking --disable-dns-prefetch --proxy-server='+proxyURL+' --proxy-bypass-list=127.0.0.1;localhost'];
        if(device==='desktop') args.push('--preset=desktop');
        await runCLI(cli,args,{...process.env,CHROME_PATH:chrome});
        results.cases.push(summarize(JSON.parse(fs.readFileSync(output,'utf8')),device,name,url));
      }catch(e){results.cases.push({device,name,url,passed:false,failures:[String(e.message).slice(0,500)]});}
      const row=results.cases.at(-1);
      console.log(device,name,row.passed?'PASS':'FAIL',JSON.stringify(row.scores||{}),JSON.stringify(row.metrics||{}),row.failures.join('; '));
    }
  } finally {
    server.close();
    proxy.close();
    fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2)+'\n');
  }
  assert.equal(results.cases.length,DEVICES.length*ROUTES.length,'all Lighthouse cases required');
  assert.ok(results.cases.every(r=>r.passed),'Lighthouse gate failed; inspect summary and raw reports');
}
module.exports={summarize,FLOORS,ROUTES,DEVICES,METRICS,createArtifactServer};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
