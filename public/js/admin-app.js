// App "Quản trị" trên điện thoại (màn ≤ 900px): Tổng quan, danh sách đơn chia theo ngày, trang Thông báo, trang Thêm.
// Khung chung (popup, bảng chi tiết, điều hướng) và các trang còn lại ở admin.js; kiểu dáng ở /css/admin-app.css.
const phoneMq = matchMedia('(max-width:900px)');
const isPhone = () => phoneMq.matches;
const ICO = {
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>', card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  led: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>', video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 11l6-3v8l-6-3"/>',
  multi: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', go: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  warn: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>', tag: '<path d="M3 3h9l9 9-9 9-9-9z"/><path d="M8 8h.01"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', log: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', out: '<path d="M10 4H4v16h6M15 8l4 4-4 4M19 12H9"/>',
};
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const hhmm = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const dayName = (t) => {
  const d0 = (x) => new Date(x).setHours(0, 0, 0, 0), n = Math.round((d0(Date.now()) - d0(t)) / 864e5);
  return n === 0 ? 'Hôm nay' : n === 1 ? 'Hôm qua' : new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
// chia danh sách (đã xếp mới → cũ) theo ngày
const byDay = (list, at, row) => {
  const days = [];
  list.forEach((x) => { const d = dayName(at(x)); if (!days.length || days[days.length - 1][0] !== d) days.push([d, []]); days[days.length - 1][1].push(x); });
  return days.map(([d, l]) => `<h2 class="dayh">${d}</h2><div class="box">${l.map(row).join('')}</div>`).join('');
};
// số chưa đọc: chuông, thanh bên và số đỏ trên biểu tượng app
const setUnread = (n) => { A.unread = n; Push.badge(n); $$('[data-unread]').forEach((b) => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }); };

// ---- đơn hàng ----
const orderAt = (o) => o.paidAt || o.claimedAt || o.createdAt;
const orderName = (o) => (o.card ? o.card.names || o.card.title : '(thiệp đã xoá)');
const orderWord = (o) => (isReview(o) ? ['wn', 'Cần xem'] : o.status === 'paid' ? ['ok', 'Đã nhận'] : o.status === 'cancelled' ? ['', 'Đã huỷ'] : ['', 'Chưa chuyển']);
const orderRow = (o) => { const [c, w] = orderWord(o); return `<button class="row" data-k="${o.id}"><span class="pic">${ico(ICO[o.product] ? o.product : 'card')}</span><span class="tx"><b>${esc(orderName(o))}</b><span>${PROD[o.product] || ''} · ${hhmm(orderAt(o))}</span></span><span class="am">${money(o.amount)}<small class="${c}">${w}</small></span></button>`; };
const orderWhy = (o) => (o.bankNote ? o.bankNote : 'Khách báo đã chuyển nhưng SePay chưa thấy tiền có mã này.');

// ---- tổng quan ----
async function homeApp() {
  const [d, po, ds, tr, last, nt] = await Promise.all([
    api('/api/admin/stats?days=30'), api('/api/admin/orders?status=review&by=time'), api('/api/admin/discounts'),
    api('/api/admin/traffic?days=7').catch(() => null), api('/api/admin/orders?by=time&limit=5'), api('/api/admin/notices').catch(() => ({ unread: A.unread || 0 })),
  ]);
  if (A.page !== 'home') return;
  badge(po.total);
  const week = d.series.slice(-7), max = Math.max(1, ...week.map((s) => s.revenue)), today = week[week.length - 1];
  const wd = (s, i) => (i === 6 ? 'Nay' : s.wd ? 'T' + (s.wd + 1) : 'CN');
  const soon = discSoon(ds.discounts), all = [...po.orders, ...last.orders];
  $('#view').innerHTML = `<div class="ph"><h1>Tổng quan</h1><button class="ib" data-go="notices" aria-label="Thông báo">${ico('bell')}<span class="n" data-unread hidden></span></button></div>
    ${po.orders.slice(0, 3).map((o) => `<div class="need"><div class="hd"><span>${esc(orderName(o))}</span><span>${money(o.amount)}</span></div><p>${esc(orderWhy(o))}</p><div class="bts">${o.status === 'pending' ? `<button class="btn" data-ok="${o.id}">Đã nhận tiền</button>` : `<button class="btn" data-done="${o.id}">Đã xử lý</button>`}<button class="btn plain" data-o="${o.id}">Xem đơn</button></div></div>`).join('')}
    ${po.total > 3 ? `<button class="more" id="goReview">Xem cả ${po.total} đơn cần xem</button>` : ''}
    <div class="box rev"><p id="rvT"></p><div class="big" id="rvN"></div><p id="rvS"></p><div class="wbars" id="wbars">${week.map((s, i) => `<button data-i="${i}" aria-label="${s.day}: ${money(s.revenue)}"><i style="height:${Math.round((s.revenue / max) * 84)}px"></i>${wd(s, i)}</button>`).join('')}</div></div>
    <div class="box duo"><div><b>${tr ? num(tr.today.visitors) : '—'}</b><span>Khách ghé hôm nay</span></div><div><b>${num(today.cards)}</b><span>Thiệp mới hôm nay</span></div></div>
    <div class="box duo"><div><b>${money(d.series.reduce((n, s) => n + s.revenue, 0))}</b><span>Doanh thu 30 ngày</span></div><div><b>${num(d.totals.users)}</b><span>Người dùng</span></div></div>
    ${soon.length ? `<button class="more" id="goDisc">Mã ${soon.map((x) => esc(x.code)).join(', ')} sắp hết hạn hoặc hết lượt</button>` : ''}
    <h2 class="dayh">Đơn gần đây<button class="lk" data-go="orders">Xem tất cả</button></h2>
    <div class="box" id="recent">${last.orders.map(orderRow).join('') || '<p class="empty">Chưa có đơn nào.</p>'}</div>`;
  setUnread(nt.unread);
  const pick = (i) => {
    const s = week[i];
    $('#rvT').textContent = i === 6 ? 'Doanh thu hôm nay' : `Doanh thu ngày ${s.day}`;
    $('#rvN').textContent = money(s.revenue);
    $('#rvS').textContent = `${s.orders} đơn · 7 ngày qua ${money(week.reduce((n, x) => n + x.revenue, 0))}`;
    $$('#wbars button').forEach((b, k) => b.classList.toggle('on', k === i));
  };
  pick(6);
  $('#wbars').onclick = (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
  const find = (id) => all.find((o) => o.id === id);
  $$('#view [data-ok]').forEach((b) => (b.onclick = () => confirmOrder(find(b.dataset.ok))));
  $$('#view [data-done]').forEach((b) => (b.onclick = () => reviewedOrder(find(b.dataset.done))));
  $$('#view [data-o]').forEach((b) => (b.onclick = () => orderDrawer(find(b.dataset.o))));
  $('#recent').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) orderDrawer(find(b.dataset.k)); };
  if ($('#goReview')) $('#goReview').onclick = () => { A.f.orders = { q: '', seg: 'review', sel: '' }; go('orders'); };
  if ($('#goDisc')) $('#goDisc').onclick = () => go('discounts');
}

// ---- thông báo (kiểu biến động số dư) ----
const NK = { // loại → [tiêu đề, nhóm lọc, câu sau tên]
  paid: ['Tiền về', 'in', 'Đã kích hoạt.'], coupon: ['Đơn dùng mã giảm 100%', 'in', 'Đã kích hoạt.'],
  claim: ['Khách báo đã chuyển', 'at', ''], underpaid: ['Khách chuyển thiếu', 'at', ''], 'already-paid': ['Khách trả hai lần', 'at', 'Cần hoàn lại tiền.'],
  cancelled: ['Tiền về đơn đã huỷ', 'at', 'Kích hoạt tay hoặc hoàn tiền.'], unmatched: ['Tiền về không có mã đơn', 'at', ''],
};
function noticeText(n) {
  if (n.kind === 'unmatched') return `Nội dung: “${esc(n.content || '(trống)')}”. Chưa khớp đơn nào.`;
  const who = `${esc(n.names || n.code || '')}${n.product ? ' · ' + (PROD[n.product] || '') : ''}. `;
  const paid = n.status === 'paid';
  if (n.kind === 'claim') return who + (paid ? 'Đơn đã được kích hoạt.' : n.status === 'cancelled' ? 'Đơn đã huỷ.' : 'SePay chưa thấy tiền, bạn kiểm tra ngân hàng.');
  if (n.kind === 'underpaid') return who + (paid ? 'Đơn đã được kích hoạt.' : 'Chờ khách chuyển nốt.');
  return who + (n.coupon && n.kind === 'coupon' ? `Mã ${esc(n.coupon)}. ` : '') + NK[n.kind][2];
}
async function notices() {
  const f = A.f.notices = A.f.notices || { seg: '' };
  const d = await api('/api/admin/notices');
  if (A.page !== 'notices') return;
  $('#view').innerHTML = `${page('Thông báo', '', `<button class="ib" data-go="pushset" aria-label="Cài đặt thông báo">${ico('set')}</button>`)}
    <div class="bar"><div class="seg" id="nseg">${[['', 'Tất cả'], ['in', 'Tiền về'], ['at', 'Cần xem']].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div><button class="lk" id="nall">Đọc hết</button></div>
    <div id="nlist"></div>`;
  const row = (n) => {
    const k = NK[n.kind] || NK.unmatched, inn = k[1] === 'in';
    return `<button class="nt ${n.unread ? 'un' : ''}" data-k="${esc(n.id)}"><span class="pic ${inn ? 'in' : 'at'}">${ico(inn ? 'down' : 'warn')}</span><span class="bd"><span class="l1"><span>${k[0]}</span><span>${hhmm(n.at)}${n.unread ? '<i class="dot" aria-label="chưa đọc"></i>' : ''}</span></span><span class="mn ${inn ? 'ok' : ''}">${n.kind === 'claim' || !n.amount ? '' : '+'}${money(n.amount)}</span><span class="ds">${noticeText(n)}</span></span></button>`;
  };
  const draw = () => {
    const list = d.notices.filter((n) => !f.seg || (NK[n.kind] || NK.unmatched)[1] === f.seg);
    $$('#nseg button').forEach((b) => b.classList.toggle('on', b.dataset.v === f.seg));
    $('#nall').hidden = !A.unread;
    $('#nlist').innerHTML = byDay(list, (n) => n.at, row) || `<p class="empty">${f.seg === 'at' ? 'Không có gì cần bạn xem.' : 'Chưa có thông báo nào. Có tiền về là hiện ở đây.'}</p>`;
  };
  setUnread(d.unread); draw();
  $('#nseg').onclick = (e) => { const b = e.target.closest('button'); if (b) { f.seg = b.dataset.v; draw(); } };
  $('#nall').onclick = async () => { try { setUnread((await api('/api/admin/notices/read', { method: 'POST', body: { all: true } })).unread); d.notices.forEach((n) => { n.unread = false; }); draw(); } catch (e) { err(e); } };
  $('#nlist').onclick = async (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const n = d.notices.find((x) => x.id === b.dataset.k);
    if (n.unread) {
      n.unread = false; setUnread(Math.max(0, A.unread - 1)); draw();
      api('/api/admin/notices/read', { method: 'POST', body: { id: n.id } }).then((r) => setUnread(r.unread)).catch(() => {});
    }
    if (!n.status) return txnDrawer(n);
    try { const o = (await api('/api/admin/orders?' + new URLSearchParams({ q: n.code }))).orders.find((x) => x.code === n.code); if (o) orderDrawer(o); else txnDrawer(n); } catch (er) { err(er); }
  };
}
// tiền về chưa khớp đơn nào
function txnDrawer(n) {
  drawer(`${dhead('Giao dịch', fmtDateTime(n.at))}
    <div class="db"><div class="sum">+${money(n.amount)}</div>
      <p class="say">Tiền đã vào tài khoản nhưng nội dung không có mã đơn nên chưa kích hoạt đơn nào. Tìm đúng đơn của khách rồi bấm “Đã nhận tiền”.</p>
      <dl class="kv"><dt>Nội dung</dt><dd>${esc(n.content || '(trống)')}</dd><dt>Lúc</dt><dd>${fmtDateTime(n.at)}</dd>${n.code ? `<dt>Mã đơn</dt><dd>${esc(n.code)}</dd>` : ''}</dl></div>
    <div class="df"><button class="btn" id="tfind">Tìm đơn đang chờ</button></div>`,
  (box) => { $('#tfind', box).onclick = () => { A.f.orders = { q: '', seg: 'pending', sel: '' }; go('orders'); }; });
}
async function pushset() {
  $('#view').innerHTML = `${page('Cài đặt thông báo')}<div class="set"><div class="box" id="pushBox"><div class="srow"><small>Đang kiểm tra máy này…</small></div></div>
    <div><h2 class="dayh" style="margin-top:0">Máy này sẽ báo khi</h2><div class="box">${[['Có đơn thanh toán xong', 'Món, số tiền và tên đôi'], ['Khách báo chưa thấy kích hoạt', 'Cần bạn xem lại ngân hàng'], ['Tiền về bị lệch', 'Thiếu, thừa hoặc không có mã đơn']].map(([b, s]) => `<div class="srow"><div><b>${b}</b><small>${s}</small></div></div>`).join('')}</div></div></div>`;
  Push.panel($('#pushBox'));
}

// ---- thêm ----
async function more() {
  const lk = (i, label, p, extra = '') => `<button class="row" ${p ? `data-go="${p}"` : `id="${extra}"`}><span class="pic">${ico(i)}</span><span class="tx"><b>${label}</b></span>${p === 'notices' ? '<span class="n" data-unread hidden></span>' : ''}<span class="ar">${ico('go')}</span></button>`;
  $('#view').innerHTML = `<div class="ph"><h1>Thêm</h1></div>
    <div class="box">${lk('bell', 'Thông báo', 'notices')}${lk('tag', 'Mã giảm giá', 'discounts')}${lk('user', 'Người dùng', 'users')}</div>
    <h2 class="dayh">Hệ thống</h2><div class="box">${lk('set', 'Cài đặt', 'settings')}${lk('log', 'Nhật ký', 'audit')}${lk('warn', 'Lỗi trên web', 'loi')}${lk('sun', 'Đổi nền sáng / tối', '', 'mtheme')}${lk('out', 'Đăng xuất', '', 'mout')}</div>
    <p class="who">${esc($('#meName').textContent)}</p>`;
  if (A.unread) setUnread(A.unread);
  $('#mtheme').onclick = () => toggleTheme();
  $('#mout').onclick = () => ask({ title: 'Đăng xuất?', text: 'Máy này vẫn nhận thông báo nếu đang bật.', ok: 'Đăng xuất', run: async () => $('#alogout').click() });
  const d = await api('/api/admin/notices').catch(() => null);
  if (d) setUnread(d.unread);
}
