// Erzeugt von html_bauen.py. Speichert die App auf dem Gerät, damit sie ohne Internet läuft.
const STAND = 'justbaby-ea4abb48a4a3';
const DATEIEN = ['./', 'app.webmanifest', 'symbol-180.png', 'symbol-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(STAND);
  await Promise.all(DATEIEN.map(async d => {
    const r = await fetch(d + '?v=ea4abb48a4a3', {cache:'reload'});
    if (!r.ok) throw new Error(d);
    if (d === './' && !(await r.clone().text()).includes('ea4abb48a4a3')) throw new Error('alter Stand');
    await c.put(d, r);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('justbaby-') && k !== STAND).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(STAND);
    return (await c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch:true})) || fetch(e.request);
  })());
});
