// Makes My Space installable and shows notifications. Nothing is cached, so members always get the latest screens.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Stay Natural', { body: d.body || '', icon: 'icon-192-v2.png', badge: 'badge.png', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((all) => {
    const url = new URL(e.notification.data.url, self.registration.scope).href, help = url.endsWith('#help');
    const open = all.find((c) => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(url);
    if (url.includes('help-inbox')) return open.navigate(url).then((c) => c && c.focus()).catch(() => self.clients.openWindow(url));
    if (help) open.postMessage('help');
    return open.focus();
  }));
});
