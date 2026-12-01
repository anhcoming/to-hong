// Gửi lỗi JavaScript của khách về máy chủ (POST /api/loi) để xem ở trang quản trị → "Lỗi trên web".
// Mỗi lỗi chỉ gửi một lần mỗi trang, tối đa 5 lỗi một trang; không gửi gì về khách ngoài trang đang mở và nội dung lỗi.
(function () {
  if (window.__cnLoi) return; window.__cnLoi = 1;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]loi=1/.test(location.search)) return; // máy của mình: lỗi đã thấy trong console
  var sent = {}, n = 0;
  function send(m, s, l, c, st) {
    m = String(m || '').slice(0, 300); if (!m) return;
    var k = m + '|' + s + '|' + l; if (sent[k] || n >= 5) return; sent[k] = 1; n++;
    var body = JSON.stringify({ m: m, s: String(s || '').slice(0, 200), l: l || 0, c: c || 0, st: String(st || '').split('\n').slice(0, 6).join('\n').slice(0, 800), p: location.pathname });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/loi', new Blob([body], { type: 'application/json' }))) return;
      fetch('/api/loi', { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(function () {});
    } catch (e) { /* bỏ qua */ }
  }
  window.addEventListener('error', function (e) {
    if (e.target && e.target !== window) return; // ảnh / script không tải được: không phải lỗi mã
    send(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    // lỗi gọi API đã báo cho khách bằng thông báo (mạng chập chờn, hết phiên…) → không phải lỗi mã
    if (r && (r.status || r.network || r.timeout)) return;
    send('Promise: ' + (r && r.message || r), '', 0, 0, r && r.stack);
  });
})();
