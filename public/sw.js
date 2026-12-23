// Lets the shop be installed as an app, open without internet, and show notifications.
const CACHE = 'shop-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = {};
  try {
    const sub = await self.registration.pushManager.getSubscription();
    m = await (await fetch('/api/push/latest', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) })).json();
  } catch { }
  await self.registration.showNotification(m.title || 'Sports Gallery', { body: m.body || 'আপনার অর্ডারের নতুন খবর আছে', icon: '/icon-192.png', badge: '/icon-192.png', data: m.url || '/' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data)); });
