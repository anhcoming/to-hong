// Service worker riêng của app "Quản trị Cưới Nha" (phạm vi /admin): chỉ nhận thông báo đẩy, không lưu trang nào.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* tin trống: vẫn phải hiện thông báo, iOS tắt quyền nếu nhận tin mà không hiện */ }
  const jobs = [self.registration.showNotification(m.title || 'Cưới Nha', { body: m.body || 'Mở trang quản trị để xem.', icon: '/icons/admin-192.png', tag: m.tag || undefined, data: { url: m.url || '/admin#orders' } })];
  if (self.navigator.setAppBadge && Number.isFinite(m.badge)) jobs.push((m.badge ? self.navigator.setAppBadge(m.badge) : self.navigator.clearAppBadge()).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

// bấm thông báo: app đang mở thì đưa lên trước và chuyển sang Đơn hàng, chưa mở thì mở
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data || {}).url || '/admin#orders', self.location.origin);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
    const w = list.find((c) => new URL(c.url).pathname === '/admin');
    if (!w) return self.clients.openWindow(url.href);
    w.postMessage({ go: url.hash.slice(1) });
    return w.focus();
  }));
});
