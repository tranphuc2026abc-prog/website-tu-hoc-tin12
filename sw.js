/* PKS-DL public offline packs. Registration/storage is initiated by the user. */
'use strict';
importScripts('assets/js/offline-core.js?v=20261231-pks-dl-offline-integrity');
const core = self.PKSOfflineCore;
const scope = self.registration.scope;
const store = new core.Store({ scope, cacheStorage: caches, fetcher: request => fetch(request) });

self.addEventListener('install', () => {
  // Deliberately do not precache; no downloads before the user opts in.
});
self.addEventListener('activate', event => {
  // Let the browser activate updated workers naturally; no skipWaiting or global cache deletion.
  event.waitUntil(self.clients.claim());
});

function reply(port, value) {
  try { if (port) port.postMessage(value); } catch (_) { /* closed client */ }
}

self.addEventListener('message', event => {
  const port = event.ports[0];
  const data = event.data;
  // Accept requests only from pages in this app, not another project on the same origin.
  const clientRoute = core.classify({
    method: 'GET', url: event.source && event.source.url
  }, scope);
  if (!port || !clientRoute || !['index.html', 'course.html'].includes(clientRoute.path) ||
      !data || data.v !== core.PROTOCOL || !['status', 'save', 'clear'].includes(data.type)) return;
  event.waitUntil((async () => {
    try {
      let packs;
      if (data.type === 'status') packs = await store.status();
      else if (data.type === 'clear') packs = await store.clear(data.grade);
      else packs = await store.save(data.grade, p => reply(port, { type: 'progress', ...p }));
      reply(port, { type: 'done', packs });
    } catch (err) {
      reply(port, { type: 'error', message: err && err.message || 'Không xử lý được học liệu ngoại tuyến.' });
    }
  })());
});

function unavailable(grade) {
  // Only a validated, fixed grade is interpolated. This is an uncached offline fallback.
  const text = grade ? 'Học liệu khối ' + grade + ' chưa được lưu đầy đủ trên thiết bị.' : 'Chưa có bản học liệu ngoại tuyến trên thiết bị.';
  return new Response('<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Học ngoại tuyến</title></head><body><main><h1>Chưa mở được học liệu</h1><p>' +
    text + '</p><p>Hãy kết nối mạng để tải học liệu hoặc trở về trang chọn khối.</p><p><a href="index.html">Chọn khối học</a></p></main></body></html>',
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

self.addEventListener('fetch', event => {
  const route = core.classify(event.request, scope);
  // POST, auth/config/dashboard, exams, external origins, arbitrary paths/query strings:
  // no interception and no CacheStorage writes.
  if (!route) return;
  event.respondWith((async () => {
    let network;
    try {
      network = await fetch(event.request);
      // No runtime caching. Public responses are stored only by the explicit save operation.
      if (network.status < 500) return network;
    } catch (_) { /* fall back to a verified, opt-in snapshot */ }
    let preferredGrade = route.grade;
    if (!preferredGrade && event.clientId) {
      try {
        const client = await self.clients.get(event.clientId);
        const clientRoute = core.classify({ method: 'GET', url: client && client.url }, scope);
        if (clientRoute) preferredGrade = clientRoute.grade;
      } catch (_) {}
    }
    try {
      const cached = await store.fallback(route, preferredGrade);
      if (cached) return cached;
    } catch (_) { /* CacheStorage unavailable: fail clearly */ }
    if (network) return network;
    if (event.request.mode === 'navigate') return unavailable(route.grade);
    return new Response('Học liệu ngoại tuyến chưa có sẵn.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  })());
});
