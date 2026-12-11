// Eski Günlüğüm sürümünün önbelleğini temizler, sonra kendini kaldırır.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (olay) => {
  olay.waitUntil((async () => {
    for (const ad of await caches.keys()) await caches.delete(ad);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll()) c.navigate(c.url);
  })());
});
