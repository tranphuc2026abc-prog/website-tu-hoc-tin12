'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { Store, classify, CORE_FILES, catalogPath, manifestPack } = require('../assets/js/offline-core.js');
const scope = 'https://example.test/another/project/';
const hash = data => crypto.createHash('sha256').update(Buffer.from(data)).digest('hex');
const request = (path, props = {}) => new Request(new URL(path, scope), props);

class MemoryCaches {
  constructor() { this.names = new Map(); }
  async keys() { return [...this.names.keys()]; }
  async has(key) { return this.names.has(key); }
  async delete(key) { return this.names.delete(key); }
  async open(key) {
    if (!this.names.has(key)) this.names.set(key, new Map());
    const map = this.names.get(key);
    const url = req => typeof req === 'string' ? req : req.url;
    return {
      keys: async () => [...map.keys()].map(u => new Request(u)),
      match: async req => map.get(url(req))?.clone(),
      put: async (req, value) => { map.set(url(req), value.clone()); },
      delete: async req => map.delete(url(req))
    };
  }
}
function fixture() {
  const cacheStorage = new MemoryCaches(), calls = [], bodies = new Map();
  let manifest = { schema: 1, packs: {} }, counter = 0;
  const paths = grade => [...CORE_FILES, catalogPath(grade), 'data/lessons/ICT'+grade+'_B01.js', 'data/questions/ICT'+grade+'_B01.js'];
  const make = (grade, suffix = '') => {
    const files = paths(grade).map(path => {
      const body = path + ':' + suffix;
      bodies.set(path, body);
      return { path, bytes: Buffer.byteLength(body), sha256: hash(body), versions: path.endsWith('.js') ? ['v1'] : [] };
    });
    manifest.packs[grade] = { revision: hash(JSON.stringify(files)), dataVersion:'v1', bytes:files.reduce((n,f)=>n+f.bytes,0), files };
    return manifest.packs[grade];
  };
  const fetcher = async req => {
    calls.push(req);
    const path = new URL(req.url).pathname.slice(new URL(scope).pathname.length);
    if (path === 'offline-manifest.json') return new Response(JSON.stringify(manifest));
    if (!bodies.has(path)) return new Response('404', { status: 404 });
    return new Response(bodies.get(path));
  };
  const store = new Store({ scope, cacheStorage, fetcher, digest: hash, now: () => 1000+counter, id: () => String(++counter) });
  return { store, cacheStorage, calls, bodies, manifest, make };
}
test('allowlist: normalizes only approved grade and asset-version URLs', () => {
  assert.deepEqual(classify(request(''), scope), { path:'index.html', grade:null, version:null });
  assert.deepEqual(classify(request('course.html?grade=10'), scope), { path:'course.html', grade:'10', version:null });
  for (const track of ['ICT','CS']) assert.deepEqual(classify(request('course.html?grade=10&track='+track), scope), { path:'course.html', grade:'10', version:null });
  assert.deepEqual(classify(request('data/lessons/ICT12_B01.js?v=v1'), scope), { path:'data/lessons/ICT12_B01.js', grade:'12', version:'v1' });
  assert.equal(classify(request('assets/js/app.js?v=v1'), scope).version, 'v1');
});
test('deny auth, private/config/exam assets, external URLs, non-GET, arbitrary queries and path traversal', () => {
  const forbidden = [
    'assets/js/supabase-config.js', 'assets/js/supabase-cloud.js', 'assets/js/teacher-dashboard.js', 'rest/v1/student', 'data/exams/manifest.json',
    'course.html?grade=12&track=CS', 'course.html?grade=10&track=ICT&token=x','course.html?grade=12&token=x', 'course.html?grade=99', 'course.html?grade=10&grade=12',
    'data/questions/ICT12_B01.js?token=x', 'assets/js/app.js?v=v1&x=y',
    'data/questions/%49CT12_B01.js?v=v1', 'data/questions/ICT12_B01.js?v=%41',
    '../index.html', 'https://example.test/another/project2/index.html', 'https://private.test/index.html',
    'offline-manifest.json', 'lab.html', 'matrix.html'
  ];
  for (const path of forbidden) assert.equal(classify(request(path), scope), null, path);
  assert.equal(classify(request('index.html', { method:'POST' }), scope), null);
  assert.equal(classify(request('index.html', { headers:{ Authorization:'Bearer test' } }), scope), null);
  assert.equal(classify(request('index.html', { headers:{ Range:'bytes=0-1' } }), scope), null);
});
test('manifest validation rejects wrong grades, private paths, duplicate paths, malformed hashes and byte totals', () => {
  const f = fixture(); f.make('12');
  assert.equal(manifestPack(f.manifest, '12').dataVersion, 'v1');
  const invalid = mutate => {
    const bad = structuredClone(f.manifest); mutate(bad.packs['12']);
    assert.throws(() => manifestPack(bad, '12'));
  };
  invalid(pack => { pack.files[0].path = 'assets/js/supabase-config.js'; });
  invalid(pack => { pack.files.at(-1).path = 'data/questions/ICT11_B01.js'; });
  invalid(pack => { pack.files.push(pack.files[0]); });
  invalid(pack => { pack.files[0].sha256 = 'bad'; });
  invalid(pack => { pack.files[0].versions = ['x?token=y']; });
  invalid(pack => { pack.bytes++; });
  assert.throws(() => manifestPack(f.manifest, '10'));
});
test('no downloads or CacheStorage mutation before save; verify all bytes/hash with credential-free fetch', async () => {
  const f = fixture(); const pack = f.make('12');
  assert.deepEqual(await f.store.status(), []);
  assert.equal(f.calls.length, 0); assert.deepEqual(await f.cacheStorage.keys(), []);
  let last;
  const status = await f.store.save('12', p => { last = p; });
  assert.deepEqual(last, { done:pack.files.length, total:pack.files.length, bytes:pack.bytes, totalBytes:pack.bytes });
  assert.equal(status.length, 1); assert.equal(status[0].ready, true); assert.equal(status[0].grade, '12');
  assert.equal(f.calls.length, pack.files.length + 1);
  assert.ok(f.calls.every(r => r.credentials === 'omit' && r.redirect === 'error' && r.cache === 'no-store'));
  const hit = await f.store.fallback(classify(request('data/questions/ICT12_B01.js?v=v1'), scope));
  assert.equal(await hit.text(), 'data/questions/ICT12_B01.js:');
  assert.equal(await f.store.fallback(classify(request('data/questions/ICT12_B01.js?v=unknown'), scope)), null);
  assert.equal(await f.store.fallback(classify(request('course.html?grade=11'), scope)), null);
});
test('a corrupted or failed replacement rolls back without losing the old verified pack', async () => {
  const f = fixture(); const original = f.make('12', 'old');
  await f.store.save('12');
  f.make('12', 'new');
  f.bodies.set('data/lessons/ICT12_B01.js', 'tampered');
  await assert.rejects(f.store.save('12'), /Không xác minh/);
  assert.equal((await f.store.status())[0].revision, original.revision);
  const hit = await f.store.fallback(classify(request('data/lessons/ICT12_B01.js?v=v1'), scope));
  assert.equal(await hit.text(), 'data/lessons/ICT12_B01.js:old');
  assert.equal((await f.cacheStorage.keys()).length, 2);
  f.make('12','new');
  const status = await f.store.save('12');
  assert.notEqual(status[0].revision, original.revision);
  assert.equal((await f.cacheStorage.keys()).length, 2);
});
test('warning for a missing cached file and grade isolation on removal', async () => {
  const f = fixture(); f.make('12'); f.make('10');
  await f.store.save('12'); await f.store.save('10');
  await f.cacheStorage.open('foreign-application');
  const marker = await f.store.marker('12');
  await (await f.cacheStorage.open(marker.cacheName)).delete(request('data/lessons/ICT12_B01.js'));
  assert.equal((await f.store.status()).find(p=>p.grade==='12').ready, false);
  const status = await f.store.clear('12');
  assert.deepEqual(status.map(p=>[p.grade,p.ready]), [['10',true]]);
  assert.equal(await f.cacheStorage.has('foreign-application'), true);
  assert.equal(await f.store.fallback(classify(request('course.html?grade=12'), scope)), null);
  assert.ok(await f.store.fallback(classify(request('course.html?grade=10'), scope)));
});

test('corrupted cached bytes are not served and pack readiness is revoked', async () => {
  const f = fixture(); f.make('12');
  await f.store.save('12');
  const marker = await f.store.marker('12');
  const cache = await f.cacheStorage.open(marker.cacheName);
  const file = 'data/lessons/ICT12_B01.js';
  const body = f.bodies.get(file);
  // Keep the exact byte length: length-only validation cannot catch this.
  await cache.put(request(file), new Response('X' + body.slice(1)));
  assert.equal((await f.store.status())[0].ready, false);
  assert.equal(await f.store.fallback(classify(request(file+'?v=v1'), scope)), null);
  await f.store.save('12');
  assert.equal((await f.store.status())[0].ready, true);
  assert.equal(await (await f.store.fallback(classify(request(file+'?v=v1'), scope))).text(), body);
});

test('missing shared resource in selected grade cannot mix snapshots from another grade', async () => {
  const f = fixture(); f.make('12','old');
  await f.store.save('12');
  f.make('10','new');
  await f.store.save('10');
  const path = 'assets/js/app.js';
  const marker = await f.store.marker('12');
  await (await f.cacheStorage.open(marker.cacheName)).delete(request(path));
  const route = classify(request(path+'?v=v1'),scope);
  assert.equal(await f.store.fallback(route,'12'),null);
  assert.equal(await (await f.store.fallback(route,'10')).text(),path+':new');
  // The grade chooser still works even when opened from an incomplete pack.
  assert.ok(await f.store.fallback(classify(request('index.html'),scope),'12'));
});
