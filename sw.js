// Deeprut service worker: the whole game is kept on the device, so it starts and plays without a connection.
// tools/build_site.mjs replaces the two lines below with the real file list. Files are stored by content hash, so an update only
// downloads what changed, and a new version never mixes with the one that is running: it waits until the player restarts.
const BUILD = 'dev', FILES = {};
const CACHE = 'deeprut-files', BASE = new URL('./', self.location).href, key = p => `${BASE}${p}?h=${FILES[p]}`;
const tell = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m); };
const hash = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

// one file, checked against its hash. The page has often just loaded it, so the browser's own copy is tried first.
async function grab(p) {
  for (const [url, cache] of [[BASE + p, 'force-cache'], [key(p), 'no-store'], [key(p) + '&r=1', 'no-store']]) {
    try { const r = await fetch(url, { cache }); if (!r.ok) continue; const buf = await r.arrayBuffer(); if (await hash(buf) !== FILES[p]) continue; return new Response(buf, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(buf.byteLength) } }); } catch { }
  }
  throw new Error('could not fetch ' + p);
}
async function fill() {
  const c = await caches.open(CACHE), have = new Set((await c.keys()).map(r => r.url)), todo = Object.keys(FILES).filter(p => !have.has(key(p))), total = todo.length; let done = 0;
  const lane = async () => { for (let p; (p = todo.shift());) { await c.put(key(p), await grab(p)); done++; if (done % 10 === 0) tell({ type: 'progress', done, total }); } };
  await Promise.all([lane(), lane(), lane()]);
}
self.addEventListener('install', e => e.waitUntil(fill()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key)); for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
  await self.clients.claim(); await tell({ type: 'offline-ready', build: BUILD });
})()));
self.addEventListener('message', e => { if (e.data === 'apply') self.skipWaiting(); if (e.data === 'heal') e.waitUntil(fill().then(() => tell({ type: 'offline-ready', build: BUILD }), () => tell({ type: 'incomplete' }))); }); // heal: other apps on the same github.io address can clear this cache
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !(u.origin + u.pathname).startsWith(BASE)) return;
  let p = decodeURIComponent((u.origin + u.pathname).slice(BASE.length)); if (e.request.mode === 'navigate' && (p === '' || p === 'index.html')) p = 'index.html'; 
  // music is only kept once it has been played; it is not part of the install
  if (p.startsWith('assets/music/')) { e.respondWith((async () => { const c = await caches.open('deeprut-music'), hit = await c.match(BASE + p); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) await c.put(BASE + p, r.clone()); return r; })()); return; }
  if (!Object.hasOwn(FILES, p)) return;
  e.respondWith((async () => { const c = await caches.open(CACHE), hit = await c.match(key(p)); if (hit) return hit; try { const r = await grab(p); await c.put(key(p), r.clone()); return r; } catch { return fetch(e.request); } })());
});
