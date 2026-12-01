// Giai đoạn 6 (docs/ke-hoach-ra-loi.md, 2.14): quyền từng API theo vai.
// Vai: an = chưa đăng nhập; kh2 = khách chưa đăng nhập đang giữ bản nháp khác; la = người dùng khác;
// tv = thành viên sổ tay (sửa được, không xoá / đổi link / tạm ẩn); chu = chủ thiệp; qt = quản trị.
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-quyen-'));
process.env.BASE_URL = 'http://localhost';
process.env.ALLOW_EMAIL_SIGNUP = '1';
process.env.SEPAY_API_KEY = 'k';
process.env.ADMIN_PASSWORD = 'qt';
require('../config.json').firstOrderPercent = 0;
const server = require('../server');
const { db } = require('../lib/db');

let base; const jar = {};
async function call(who, method, url, body, headers = {}) {
  if (jar[who]) headers.cookie = jar[who];
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await fetch(base + url, { method, headers, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) jar[who] = sc.split(';')[0];
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}
const bad = [];
// mong đợi: số mã trạng thái, hoặc 'ok' (2xx), hoặc 'deny' (401 / 403 / 404)
async function expect(who, method, url, body, want, what) {
  const r = await call(who, method, url, body);
  const ok = want === 'ok' ? r.status >= 200 && r.status < 300 : want === 'deny' ? [401, 403, 404].includes(r.status) : r.status === want;
  if (!ok) bad.push(`${who} ${method} ${url} → ${r.status} (mong ${want}) — ${what}`);
  return r;
}

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  base = `http://127.0.0.1:${server.address().port}`;
  await call('qt', 'POST', '/api/admin/login', { password: 'qt' });
  for (const [who, email] of [['chu', 'chu@q.vn'], ['la', 'la@q.vn'], ['tv', 'tv@q.vn']]) await call(who, 'POST', '/api/auth/register', { email, password: '123456', name: who });
  let c = (await call('chu', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  c = (await call('chu', 'PUT', `/api/cards/${c.id}`, { data: { ...c.data, groom: { ...c.data.groom, name: 'Hùng' }, bride: { ...c.data.bride, name: 'Dương' }, date: '2026-12-28' } })).json.card;
  await call('chu', 'POST', `/api/cards/${c.id}/publish`, {});
  const inv = (await call('chu', 'GET', '/api/wedding/invite')).json;
  await call('tv', 'POST', `/api/join/${inv.url.split('/').pop()}`, {});
  // khách chưa đăng nhập giữ một bản nháp riêng
  const g = (await call('kh', 'POST', '/api/cards', { template: 'nau' })).json.card;
  await call('kh2', 'POST', '/api/cards', { template: 'tim' });

  const id = c.id, data = c.data;
  // ---- thiệp ----
  for (const who of ['an', 'kh2', 'la']) {
    await expect(who, 'GET', `/api/cards/${id}`, undefined, 'deny', 'xem thiệp người khác');
    await expect(who, 'PUT', `/api/cards/${id}`, { data }, 'deny', 'sửa thiệp người khác');
    await expect(who, 'POST', `/api/cards/${id}/draft`, { data }, 'deny', 'bản nháp xem trước của người khác');
    await expect(who, 'DELETE', `/api/cards/${id}`, undefined, 'deny', 'xoá thiệp người khác');
    await expect(who, 'POST', `/api/cards/${id}/publish`, { publish: false }, 'deny', 'tạm ẩn thiệp người khác');
    await expect(who, 'GET', `/api/cards/${id}/guests`, undefined, 'deny', 'danh sách khách của thiệp người khác');
    await expect(who, 'GET', `/api/cards/${id}/responses`, undefined, 'deny', 'phản hồi của thiệp người khác');
    await expect(who, 'GET', `/api/cards/${id}/rsvps.csv`, undefined, 'deny', 'tải phản hồi CSV của người khác');
    await expect(who, 'POST', `/api/cards/${id}/order`, { product: 'card' }, 'deny', 'đặt hàng cho thiệp người khác');
    await expect(who, 'POST', `/api/cards/${id}/video/reset`, {}, 'deny', 'đặt lại slide của người khác');
  }
  await expect('kh2', 'PUT', `/api/cards/${g.id}`, { data: g.data }, 'deny', 'khách sửa bản nháp của khách khác');
  await expect('kh', 'PUT', `/api/cards/${g.id}`, { data: g.data }, 'ok', 'khách sửa bản nháp của mình');
  await expect('kh', 'PUT', `/api/cards/${g.id}`, { slug: 'khach-tu-dat' }, 401, 'khách chưa đăng nhập không đặt đường dẫn riêng');
  // thành viên sổ tay: sửa / xem / đặt hàng được; không xoá, đổi link, tạm ẩn
  await expect('tv', 'GET', `/api/cards/${id}`, undefined, 'ok', 'thành viên xem thiệp');
  await expect('tv', 'PUT', `/api/cards/${id}`, { data }, 'ok', 'thành viên sửa thiệp');
  await expect('tv', 'PUT', `/api/cards/${id}`, { slug: 'doi-link-tv' }, 403, 'thành viên đổi đường dẫn');
  await expect('tv', 'POST', `/api/cards/${id}/publish`, { publish: false }, 403, 'thành viên tạm ẩn');
  await expect('tv', 'DELETE', `/api/cards/${id}`, undefined, 403, 'thành viên xoá thiệp');
  await expect('tv', 'POST', '/api/wedding/invite/reset', {}, 403, 'thành viên đổi link mời sổ tay');
  // ---- sổ tay: dữ liệu đám cưới khác không đụng được ----
  const task = (await call('chu', 'POST', '/api/wedding/tasks', { title: 'Đặt nhà hàng' })).json.task;
  const item = (await call('chu', 'POST', '/api/wedding/budget', { name: 'Nhà hàng', amount: 1000 })).json.item;
  await call('chu', 'POST', '/api/wedding/guests', { names: 'Cô Lan' });
  const guest = (await call('chu', 'GET', '/api/wedding/guests')).json.guests[0];
  for (const [m, u, b] of [['PUT', `/api/tasks/${task.id}`, { title: 'x' }], ['DELETE', `/api/tasks/${task.id}`], ['PUT', `/api/budget/${item.id}`, { name: 'x' }], ['DELETE', `/api/budget/${item.id}`], ['PUT', `/api/guests/${guest.id}`, { name: 'x' }]]) {
    await expect('la', m, u, b, 'deny', 'người ngoài sửa / xoá dữ liệu sổ tay');
    await expect('an', m, u, b, 'deny', 'chưa đăng nhập sửa dữ liệu sổ tay');
  }
  await expect('tv', 'PUT', `/api/tasks/${task.id}`, { title: 'Đặt nhà hàng (đã gọi)' }, 'ok', 'thành viên sửa việc');
  const otherGuests = (await call('la', 'GET', '/api/wedding/guests')).json.guests;
  assert.ok(!otherGuests.some((x) => x.id === guest.id), 'người ngoài không thấy khách mời của đám cưới khác');
  // ---- tải tệp, quản trị ----
  await expect('an', 'POST', '/api/upload', undefined, 'deny', 'chưa đăng nhập tải tệp');
  for (const u of ['/api/admin/stats', '/api/admin/orders', '/api/admin/users', '/api/admin/loi']) {
    await expect('la', 'GET', u, undefined, 'deny', 'người dùng thường vào trang quản trị');
    await expect('an', 'GET', u, undefined, 'deny', 'chưa đăng nhập vào trang quản trị');
    await expect('qt', 'GET', u, undefined, 'ok', 'quản trị');
  }
  await expect('qt', 'GET', `/api/cards/${id}`, undefined, 'ok', 'quản trị mở thiệp của khách');
  // ---- SePay: không có khoá thì không ghi nhận chuyển khoản ----
  const o = (await call('chu', 'POST', `/api/cards/${id}/order`, { product: 'card' })).json.order;
  const r = await call('gia', 'POST', '/api/pay/sepay', { id: 999, transferType: 'in', transferAmount: o.amount, content: `CK ${o.code}` });
  assert.ok([401, 403].includes(r.status), 'SePay giả (không có khoá) bị chặn: ' + r.status);
  assert.equal(db.orders.find((x) => x.code === o.code).status, 'pending', 'đơn không đổi khi SePay giả');
  // ---- trang chiếu LED / slide chưa kích hoạt: người ngoài không mở được ----
  await expect('an', 'GET', `/led/${c.slug}`, undefined, 'deny', 'mở màn LED chưa kích hoạt');

  assert.deepEqual(bad, [], '\n' + bad.join('\n'));
  console.log('✓ Quyền từng API theo vai: chưa đăng nhập, khách khác, người ngoài, thành viên, chủ, quản trị');
  process.exit(0);
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
