/* Home Base pop-ups */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Home Base', { body: d.body || '', tag: d.tag || undefined, icon: 'icon-v3.png', badge: 'icon-v3.png' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (l) {
    for (var i = 0; i < l.length; i++) if (l[i].url.indexOf('/home/') > 0 && 'focus' in l[i]) return l[i].focus();
    return self.clients.openWindow('/home/');
  }));
});
