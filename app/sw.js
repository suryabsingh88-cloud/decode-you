// Makes My Space installable and shows notifications. Nothing is cached, so members always get the latest screens.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// Without internet, say so in our own words. Still nothing is stored on the phone.
const OFFLINE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stay Natural</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FAF6EE;color:#2d3a24;font:18px/1.5 system-ui,sans-serif;text-align:center"><div style="padding:24px"><h1 style="font:600 28px Georgia,serif">You are offline</h1><p>Connect to the internet to open My Space.</p><button onclick="location.reload()" style="min-height:44px;padding:0 24px;border:0;border-radius:999px;background:#3d5a2c;color:#fff;font:600 16px system-ui,sans-serif">Try again</button></div></body>';
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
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
