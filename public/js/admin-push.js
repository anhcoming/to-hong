// App "Quản trị": bật / tắt / gửi thử thông báo trên máy đang dùng (máy chủ: lib/push.js, nhận tin: /admin-sw.js).
// iPhone chỉ cho bật khi mở từ biểu tượng ngoài màn hình chính (iOS 16.4 trở lên).
const Push = (() => {
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !/Android/.test(navigator.userAgent));
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const name = () => (iOS ? 'iPhone / iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Máy Mac' : 'Máy tính');
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const same = (buf, key) => { if (!buf) return true; const a = new Uint8Array(buf), b = bytes(key); return a.length === b.length && a.every((x, i) => x === b[i]); };
  const post = (path, body) => api('/api/admin/push' + path, { method: 'POST', body: body || {} });
  let reg = null, st = null; // st: { key, count, on } từ máy chủ

  const current = async () => (reg ? reg.pushManager.getSubscription() : null);
  async function load() {
    if (supported()) {
      reg = reg || await navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin' });
      const sub = await current().catch(() => null);
      st = await post('', { endpoint: sub ? sub.endpoint : '' });
      if (sub && !same(sub.options && sub.options.applicationServerKey, st.key)) { await sub.unsubscribe(); st.on = false; } // khoá máy chủ đã đổi
    } else st = await post('');
    return st;
  }
  // Gọi thẳng trong lúc bấm nút: iOS chỉ hiện hộp hỏi quyền khi có thao tác tay
  async function on() {
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error(iOS ? 'Bạn chưa cho phép. Vào Cài đặt iPhone → Thông báo → Quản trị để bật lại.' : 'Bạn chưa cho phép thông báo. Bấm biểu tượng cạnh địa chỉ web để bật lại.');
    if (!st) await load();
    if (!reg.active) await Promise.race([new Promise((ok) => { const w = reg.installing || reg.waiting; if (!w) return ok(); w.addEventListener('statechange', () => w.state === 'activated' && ok()); }), new Promise((ok) => setTimeout(ok, 5000))]);
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(st.key) });
    st = await post('/on', { sub: sub.toJSON(), name: name() });
    localStorage.setItem('cn_push', '1');
  }
  async function off(all) {
    const sub = await current();
    if (sub) await sub.unsubscribe().catch(() => {});
    st = await post('/off', all ? { all: true } : { endpoint: sub ? sub.endpoint : '' });
    localStorage.removeItem('cn_push');
  }
  // mở app: máy đã bật mà máy chủ không còn ghi (hoặc trình duyệt đổi địa chỉ nhận) → đăng ký lại, khỏi mất thông báo mà không biết
  async function keep() {
    if (!supported()) return;
    await load();
    if (localStorage.getItem('cn_push') && !st.on && Notification.permission === 'granted') await on();
  }

  // khung trong trang Cài đặt
  async function panel(el) {
    if (!el) return;
    const row = (title, sub, btn) => `<div class="srow"><div><b>${title}</b><small>${sub}</small></div>${btn || ''}</div>`;
    const draw = () => {
      const others = st.count - (st.on ? 1 : 0);
      let h;
      if (iOS && !standalone()) h = row('Thêm vào màn hình chính trước', 'Mở trang này bằng Safari → nút Chia sẻ → Thêm vào MH chính → mở app Quản trị từ biểu tượng đó, rồi vào lại đây để bật.');
      else if (!supported()) h = row('Máy này chưa hỗ trợ thông báo', iOS ? 'Cần iOS 16.4 trở lên.' : 'Bạn dùng Chrome, Edge hoặc Safari bản mới.');
      else if (st.on) h = row('Máy này đang bật', 'Báo khi có đơn thanh toán, khách báo chưa kích hoạt, tiền về lệch.', '<button class="btn sm plain" data-p-test>Gửi thử</button><button class="sw on" role="switch" aria-checked="true" aria-label="Thông báo trên máy này" data-p-off></button>');
      else h = row('Máy này chưa bật', 'Báo khi có đơn thanh toán, khách báo chưa kích hoạt, tiền về lệch.', '<button class="btn sm" data-p-on>Bật thông báo</button>');
      if (others > 0) h += row(`${others} máy khác đang bật`, 'Mất máy hoặc đổi máy thì tắt hết rồi bật lại trên máy đang dùng.', '<button class="btn sm plain" data-p-all>Tắt mọi máy</button>');
      el.innerHTML = `<div class="bh"><h3>Thông báo</h3></div>${h}`;
      const act = (sel, fn) => { const b = $(sel, el); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { toast(e.message, true); } draw(); }; };
      act('[data-p-on]', async () => { await on(); toast('Đã bật thông báo trên máy này'); });
      act('[data-p-off]', async () => { await off(); toast('Đã tắt thông báo trên máy này'); });
      act('[data-p-all]', async () => { await off(true); toast('Đã tắt thông báo trên mọi máy'); });
      act('[data-p-test]', async () => {
        let r; try { r = await post('/test'); } catch (e) { await load(); throw e; }
        if (r.failed.length) await load();
        toast(`Đã gửi 3 tin thử tới ${r.sent.join(', ')}${r.failed.length ? ` · chưa gửi được: ${r.failed.join(', ')}` : ''}`, r.failed.length > 0);
      });
    };
    try { await load(); if (el.isConnected) draw(); } catch (e) { el.innerHTML = `<div class="bh"><h3>Thông báo</h3></div>${row('Chưa kiểm tra được', esc(e.message))}`; }
  }

  // app mở từ biểu tượng mà chưa bật: nhắc một dòng ở Tổng quan
  const nudge = () => (supported() && standalone() && st && !st.on ? '<div class="note w">Máy này chưa bật thông báo đơn hàng<button class="lk" data-go="pushset">Bật</button></div>' : '');
  const badge = (n) => { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); };
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.go && typeof go === 'function') go(e.data.go); });
  return { panel, keep, nudge, badge };
})();
