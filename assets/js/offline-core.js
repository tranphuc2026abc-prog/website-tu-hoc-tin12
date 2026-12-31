/* PKS-DL: allowlisted, opt-in storage for public learning materials only. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PKSOfflineCore = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const GRADES = Object.freeze(['10', '11', '12']);
  const PROTOCOL = 1;
  const MAX_FILE = 8 * 1024 * 1024;
  const MAX_PACK = 20 * 1024 * 1024;
  const MAX_MANIFEST = 256 * 1024;
  const SHA_RE = /^[a-f0-9]{64}$/;
  const VERSION_RE = /^[A-Za-z0-9._-]{1,128}$/;
  const CORE_FILES = Object.freeze([
    'index.html',
    'course.html',
    'manifest.webmanifest',
    'assets/css/style.css',
    'assets/css/multigrade.css',
    'assets/css/panels.css',
    'assets/images/banner-tin-hoc-10-12.webp',
    'assets/images/pks-offline-icon.svg',
    'assets/js/course-loader.js',
    'assets/js/app.js',
    'assets/js/panels.js',
    'assets/js/offline.js'
  ]);
  const CORE_SET = new Set(CORE_FILES);
  const catalogPath = grade => grade === '12' ? 'data/catalog.js' : 'data/catalog-' + grade + '.js';

  const fileGrade = path => {
    if (path === 'data/catalog.js') return '12';
    const c = /^data\/catalog-(10|11)\.js$/.exec(path);
    if (c) return c[1];
    const f = /^data\/(?:lessons|questions)\/(?:ICT|CS)(10|11|12)_B\d{2}\.js$/.exec(path);
    return f ? f[1] : null;
  };
  const allowedPath = path => CORE_SET.has(path) || fileGrade(path) !== null;

  // Query parameters are independently validated: never normalize arbitrary queries into a
  // public cache hit. Reading /data/questions/... with a token or auth query is network-only.
  function classify(request, scope) {
    if (!request || request.method !== 'GET') return null;
    if (request.headers && (request.headers.has('authorization') || request.headers.has('range'))) return null;
    let url, base;
    try { url = new URL(request.url); base = new URL(scope); } catch (_) { return null; }
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || url.username || url.password) return null;
    let path = url.pathname.slice(base.pathname.length);
    if (path === '') path = 'index.html';
    if (!allowedPath(path)) return null;
    let grade = fileGrade(path), version = null;
    if (path === 'course.html') {
      if (!url.search) grade = '12';
      else {
        const match = /^\?grade=(10|11|12)(?:&track=(ICT|CS))?$/.exec(url.search);
        if (!match || (match[2] && match[1]!=='10')) return null;
        grade = match[1];
      }
    } else if (url.search) {
      // Only build version tokens on assets and data, never on HTML navigation.
      if (!/\.(?:js|css)$/.test(path)) return null;
      const match = /^\?v=([A-Za-z0-9._-]{1,128})$/.exec(url.search);
      if (!match) return null;
      version = match[1];
    }
    return { path, grade, version };
  }

  function validatePack(pack, grade) {
    if (!GRADES.includes(grade) || !pack || !SHA_RE.test(pack.revision || '') || !VERSION_RE.test(pack.dataVersion || '')) throw new Error('Gói học liệu không hợp lệ.');
    if (!Array.isArray(pack.files) || pack.files.length <= CORE_FILES.length || pack.files.length > 160) throw new Error('Danh mục tệp không hợp lệ.');
    let bytes = 0;
    const seen = new Set();
    for (const file of pack.files) {
      if (!file || typeof file.path !== 'string' || !allowedPath(file.path) || (fileGrade(file.path) && fileGrade(file.path) !== grade)) throw new Error('Gói chứa đường dẫn không được phép.');
      if (seen.has(file.path) || !SHA_RE.test(file.sha256 || '') || !Number.isSafeInteger(file.bytes) || file.bytes < 1 || file.bytes > MAX_FILE) throw new Error('Tệp học liệu không hợp lệ.');
      if (!Array.isArray(file.versions) || file.versions.length > 32 || file.versions.some(v => typeof v !== 'string' || !VERSION_RE.test(v))) throw new Error('Phiên bản tệp không hợp lệ.');
      seen.add(file.path);
      bytes += file.bytes;
      if (bytes > MAX_PACK) throw new Error('Gói học liệu quá lớn.');
    }
    if (!CORE_FILES.every(path => seen.has(path)) || !seen.has(catalogPath(grade)) ||
        !pack.files.some(f => f.path.startsWith('data/lessons/')) ||
        !pack.files.some(f => f.path.startsWith('data/questions/')) ||
        bytes !== pack.bytes) throw new Error('Gói học liệu chưa đủ.');
    return pack;
  }

  function manifestPack(manifest, grade) {
    if (!manifest || manifest.schema !== PROTOCOL || !manifest.packs) throw new Error('Danh mục ngoại tuyến chưa được xây dựng.');
    return validatePack(manifest.packs[grade], grade);
  }

  async function sha256(buffer) {
    const bytes = await globalThis.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('');
  }

  class Store {
    constructor({ scope, cacheStorage, fetcher, digest = sha256, now = () => Date.now(), id = () => globalThis.crypto.randomUUID() }) {
      this.scope = new URL(scope);
      if (!this.scope.pathname.endsWith('/')) throw new Error('Invalid service worker scope');
      this.caches = cacheStorage;
      this.fetcher = fetcher;
      this.digest = digest;
      this.now = now;
      this.id = id;
      this.prefix = 'pks-dl-public-v1:' + encodeURIComponent(this.scope.pathname) + ':';
      this.metaName = this.prefix + 'meta';
      this.busy = new Set();
    }
    url(path) { return new URL(path, this.scope).href; }
    req(path) { return new Request(this.url(path), { credentials: 'omit' }); }
    gradePrefix(grade) { return this.prefix + 'grade-' + grade + ':'; }
    markerKey(grade) { return this.req('.pks-internal/grade-' + grade + '.json'); }

    async marker(grade) {
      if (!GRADES.includes(grade) || !await this.caches.has(this.metaName)) return null;
      try {
        const meta = await this.caches.open(this.metaName);
        const res = await meta.match(this.markerKey(grade));
        if (!res) return null;
        const marker = await res.json();
        if (!marker || typeof marker.cacheName !== 'string' ||
            !marker.cacheName.startsWith(this.gradePrefix(grade)) ||
            !Number.isSafeInteger(marker.savedAt) || marker.savedAt < 1) return null;
        validatePack(marker.pack, grade);
        return marker;
      } catch (_) { return null; }
    }

    async verifiedResponse(cache, file) {
      // CacheStorage is mutable and may be partially evicted after a successful save.
      // Never serve an offline response whose bytes no longer match its own snapshot.
      try {
        const response = await cache.match(this.req(file.path));
        if (!response || !response.ok) return null;
        const body = await response.clone().arrayBuffer();
        if (body.byteLength !== file.bytes || await this.digest(body) !== file.sha256) return null;
        return response;
      } catch (_) { return null; }
    }

    async status() {
      const list = [];
      for (const grade of GRADES) {
        const marker = await this.marker(grade);
        if (!marker) continue;
        let ready = false;
        if (await this.caches.has(marker.cacheName)) {
          const cache = await this.caches.open(marker.cacheName);
          ready = true;
          // Four bounded lanes avoid opening the whole pack in memory at once.
          let next = 0;
          const lane = async () => {
            while (ready && next < marker.pack.files.length) {
              const file = marker.pack.files[next++];
              if (!await this.verifiedResponse(cache, file)) ready = false;
            }
          };
          await Promise.all(Array.from({ length: Math.min(4, marker.pack.files.length) }, lane));
        }
        list.push({
          grade, ready, revision: marker.pack.revision,
          bytes: marker.pack.bytes, savedAt: marker.savedAt
        });
      }
      return list;
    }

    async fetchPublic(path, signal) {
      // Downloads are explicitly public, no cookies/credentials, no redirects, no HTTP cache reuse.
      const request = new Request(this.url(path), {
        method: 'GET', credentials: 'omit', cache: 'no-store',
        redirect: 'error', referrerPolicy: 'no-referrer', signal
      });
      const res = await this.fetcher(request);
      if (!res || !res.ok || res.type === 'opaque' || res.redirected) throw new Error('Không tải được tệp công khai: ' + path);
      if (res.url && res.url !== request.url) throw new Error('Đường dẫn trả về không hợp lệ.');
      return res;
    }

    async withTimeout(action, ms = 30000) {
      const controller = new AbortController();
      let timer;
      try {
        return await Promise.race([
          Promise.resolve().then(() => action(controller.signal)),
          new Promise((_, reject) => {
            timer = setTimeout(() => {
              controller.abort();
              reject(new Error('Kết nối quá chậm. Hãy thử lại khi mạng ổn định.'));
            }, ms);
          })
        ]);
      } finally { clearTimeout(timer); }
    }

    async downloadManifest(grade) {
      return this.withTimeout(async signal => {
        const res = await this.fetchPublic('offline-manifest.json', signal);
        const declared = Number(res.headers.get('content-length') || '0');
        if (declared > MAX_MANIFEST) throw new Error('Danh mục ngoại tuyến quá lớn.');
        const raw = await res.text();
        if (raw.length > MAX_MANIFEST) throw new Error('Danh mục ngoại tuyến quá lớn.');
        return manifestPack(JSON.parse(raw), grade);
      });
    }

    async save(grade, progress = () => {}) {
      if (!GRADES.includes(grade)) throw new Error('Chỉ hỗ trợ khối 10, 11, 12.');
      if (this.busy.has(grade)) throw new Error('Khối này đang được xử lý; hãy đợi.');
      this.busy.add(grade);
      let stageName, committed = false;
      try {
        const pack = await this.downloadManifest(grade);
        const previous = await this.marker(grade);
        stageName = this.gradePrefix(grade) + pack.revision + ':' + this.id();
        const stage = await this.caches.open(stageName);
        let next = 0, done = 0, bytes = 0, problem = null;
        const report = () => progress({ done, total: pack.files.length, bytes, totalBytes: pack.bytes });
        report();
        // Four lanes, bounded concurrency; wait for all lanes before deleting an incomplete pack.
        const lane = async () => {
          while (!problem && next < pack.files.length) {
            const file = pack.files[next++];
            try {
              const res = await this.withTimeout(async signal => {
                const response = await this.fetchPublic(file.path, signal);
                const body = await response.clone().arrayBuffer();
                if (body.byteLength !== file.bytes || await this.digest(body) !== file.sha256) {
                  throw new Error('Không xác minh được tệp: ' + file.path + '. Có thể website vừa cập nhật; hãy thử lại.');
                }
                return response;
              });
              await stage.put(this.req(file.path), res);
              done++;
              bytes += file.bytes;
              report();
            } catch (err) { problem = problem || err; }
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, pack.files.length) }, lane));
        if (problem) throw problem;
        if (done !== pack.files.length || bytes !== pack.bytes) throw new Error('Gói chưa tải đủ.');
        // Publish a single marker only after every file is saved and its hash verified.
        const meta = await this.caches.open(this.metaName);
        await meta.put(this.markerKey(grade), new Response(JSON.stringify({
          cacheName: stageName, savedAt: this.now(), pack
        }), { headers: { 'Content-Type': 'application/json' } }));
        committed = true;
        // A failed replacement never destroys the prior version. Clean up only after commit.
        if (previous && previous.cacheName !== stageName) {
          try { await this.caches.delete(previous.cacheName); } catch (_) {}
        }
        return await this.status();
      } catch (err) {
        if (stageName && !committed) {
          try { await this.caches.delete(stageName); } catch (_) {}
        }
        throw err;
      } finally { this.busy.delete(grade); }
    }

    async clear(grade) {
      if (!GRADES.includes(grade)) throw new Error('Khối không hợp lệ.');
      if (this.busy.has(grade)) throw new Error('Khối này đang được xử lý; hãy đợi.');
      this.busy.add(grade);
      try {
        if (await this.caches.has(this.metaName)) {
          const meta = await this.caches.open(this.metaName);
          await meta.delete(this.markerKey(grade));
        }
        // Remove only this app's grade caches, including incomplete packs left by a closed tab.
        for (const name of await this.caches.keys()) {
          if (name.startsWith(this.gradePrefix(grade))) await this.caches.delete(name);
        }
        return await this.status();
      } finally { this.busy.delete(grade); }
    }

    async fallback(route, preferredGrade) {
      if (!route) return null;
      // A course page must use shared assets from its own verified snapshot.
      // The grade chooser (index.html) remains available from any intact pack.
      const selected = route.grade || (route.path !== 'index.html' && GRADES.includes(preferredGrade) ? preferredGrade : null);
      const grades = selected ? [selected] : GRADES;
      const candidates = [];
      for (const grade of grades) {
        const marker = await this.marker(grade);
        if (!marker) continue;
        const file = marker.pack.files.find(f => f.path === route.path);
        if (!file || (route.version !== null && !file.versions.includes(route.version))) continue;
        if (await this.caches.has(marker.cacheName)) candidates.push({ grade, marker, file });
      }
      // For scripts/styles on a course page, prefer that grade's own snapshot.
      candidates.sort((a,b) => Number(b.grade === preferredGrade) - Number(a.grade === preferredGrade) ||
        b.marker.savedAt - a.marker.savedAt);
      for (const { marker, file } of candidates) {
        const res = await this.verifiedResponse(await this.caches.open(marker.cacheName), file);
        if (res) return res;
      }
      return null;
    }
  }

  return { GRADES, PROTOCOL, CORE_FILES, catalogPath, fileGrade, allowedPath, classify, validatePack, manifestPack, sha256, Store };
});
