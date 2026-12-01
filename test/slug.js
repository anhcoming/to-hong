// Đường dẫn thiệp tự sinh: tên đôi + ngày cưới; trùng thì thêm đuôi; link cũ đã phát hành vẫn mở (301); tự đặt / đã kích hoạt thì giữ nguyên.
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-slug-'));
// dữ liệu có sẵn: thiệp đã kích hoạt + thiệp khách tự đặt link, cả hai có từ trước khi đổi cách đặt đường dẫn
const oldData = (g, b) => ({ groom: { name: g, fullName: '', father: '', mother: '', address: '' }, bride: { name: b, fullName: '', father: '', mother: '', address: '' }, date: '2027-03-01', time: '10:00', events: [], photos: [], gifts: {}, show: {} });
const oldCard = (id, slug, g, b, paid) => ({ id, userId: 'u0', slug, title: 'Thiệp cũ', template: 'dodam', palette: '', status: 'published', paid, paidAt: paid ? 1 : undefined, views: 0, data: oldData(g, b), createdAt: 1, updatedAt: 2, publishedAt: 1 });
fs.mkdirSync(path.join(process.env.DATA_DIR, 'uploads'));
fs.writeFileSync(path.join(process.env.DATA_DIR, 'db.json'), JSON.stringify({
  users: [{ id: 'u0', email: 'cu@test.vn', name: 'Cũ', salt: 'x', passHash: 'y', createdAt: 1 }],
  sessions: {}, cards: [{ ...oldCard('p1', 'thiep-b6h8fb', 'Đức Anh', 'Phạm Nga', true), led: {} }, oldCard('p2', 'nha-cu', 'Tí', 'Tèo', true), oldCard('p3', 'ti-teo-2zkz', 'Tí', 'Tèo', true)],
  guests: [], rsvps: [], wishes: [], orders: [],
}));
process.env.BASE_URL = 'http://localhost';
process.env.ALLOW_EMAIL_SIGNUP = '1';
process.env.SEPAY_API_KEY = 'khoa-thu';
require('../config.json').firstOrderPercent = 0;
const server = require('../server');

let base;
const jars = {};
async function call(who, method, url, body, headers = {}) {
  if (jars[who]) headers.cookie = jars[who];
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await fetch(base + url, { method, headers, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) jars[who] = sc.split(';')[0];
  return { status: r.status, loc: r.headers.get('location'), json: await r.clone().json().catch(() => null) };
}
const put = async (who, card, groom, bride, date, extra = {}) => {
  const d = { ...card.data, groom: { ...card.data.groom, name: groom }, bride: { ...card.data.bride, name: bride }, date };
  const r = await call(who, 'PUT', `/api/cards/${card.id}`, { data: d, ...extra });
  assert.equal(r.status, 200);
  return r.json.card;
};

(async () => {
  await new Promise((done) => server.listen(0, done));
  base = `http://127.0.0.1:${server.address().port}`;

  // thiệp đã kích hoạt còn mang đường dẫn tạm: đổi một lần lúc nạp dữ liệu, link tạm (kèm mã khách) chuyển hướng; link đã có tên thì giữ
  const { db } = require('../lib/db');
  const byId = (id) => db.cards.find((x) => x.id === id);
  assert.equal(byId('p1').slug, 'duc-anh-pham-nga-01-03-2027', 'thiệp đã kích hoạt: thiep-… → tên + ngày');
  let r0 = await call('x', 'GET', '/t/thiep-b6h8fb/kh1234');
  assert.equal(r0.status, 301, 'link tạm đã gửi khách vẫn mở');
  assert.equal(r0.loc, '/t/duc-anh-pham-nga-01-03-2027/kh1234');
  assert.equal((await call('x', 'GET', '/t/duc-anh-pham-nga-01-03-2027')).status, 200);
  assert.notEqual((await call('x', 'GET', '/led/thiep-b6h8fb')).status, 404, 'link màn LED cũ vẫn tìm ra thiệp');
  assert.equal(byId('p2').slug, 'nha-cu', 'đường dẫn tự đặt của thiệp đã kích hoạt: giữ');
  assert.equal(byId('p3').slug, 'ti-teo-2zkz', 'đường dẫn theo tên kiểu cũ của thiệp đã kích hoạt: giữ');

  await call('a', 'POST', '/api/auth/register', { email: 'a@test.vn', password: '123456' });
  let a = (await call('a', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  const first = a.slug;
  assert.match(first, /^thiep-[a-z0-9]{6}$/, 'chưa có tên: đường dẫn tạm');

  a = await put('a', a, 'Huy', 'Ngọc', '');
  assert.equal(a.slug, 'huy-ngoc', 'có tên, chưa có ngày: tạm theo tên');
  a = await put('a', a, 'Huy', 'Ngọc', '2026-12-20');
  assert.equal(a.slug, 'huy-ngoc-20-12-2026', 'đủ tên + ngày: tên đôi + ngày cưới, bỏ dấu');
  a = await put('a', a, 'Huy', 'Ngọc', '2026-12-20');
  assert.equal(a.slug, 'huy-ngoc-20-12-2026', 'lưu lại không đổi');

  // người khác trùng tên + ngày → thêm đuôi ngắn, lưu lại không đổi đuôi
  await call('b', 'POST', '/api/auth/register', { email: 'b@test.vn', password: '123456' });
  let b = (await call('b', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  b = await put('b', b, 'Huy', 'Ngọc', '2026-12-20');
  assert.match(b.slug, /^huy-ngoc-20-12-2026-[a-z0-9]{4}$/, 'trùng: thêm đuôi 4 ký tự');
  const bSlug = b.slug;
  b = await put('b', b, 'Huy', 'Ngọc', '2026-12-20');
  assert.equal(b.slug, bSlug, 'đuôi chống trùng giữ nguyên qua các lần lưu');

  // phát hành rồi sửa ngày: link đã gửi (kèm mã khách, tham số) chuyển 301 sang link mới
  assert.equal((await call('a', 'POST', `/api/cards/${a.id}/publish`, {})).status, 200);
  assert.equal((await call('x', 'GET', '/t/huy-ngoc-20-12-2026')).status, 200);
  a = await put('a', a, 'Huy', 'Ngọc', '2026-12-27');
  assert.equal(a.slug, 'huy-ngoc-27-12-2026', 'chưa kích hoạt: đổi ngày thì đường dẫn theo');
  let r = await call('x', 'GET', '/t/huy-ngoc-20-12-2026/abc123?x=1');
  assert.equal(r.status, 301, 'link cũ không chết');
  assert.equal(r.loc, '/t/huy-ngoc-27-12-2026/abc123?x=1');
  // đường dẫn cũ còn giữ chỗ: người khác đặt đúng tên + ngày cũ không chiếm được link đã gửi
  await call('c', 'POST', '/api/auth/register', { email: 'c@test.vn', password: '123456' });
  let c = (await call('c', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  c = await put('c', c, 'Huy', 'Ngọc', '2026-12-20');
  assert.notEqual(c.slug, 'huy-ngoc-20-12-2026', 'bí danh của thiệp khác không bị lấy');
  assert.equal((await call('c', 'PUT', `/api/cards/${c.id}`, { slug: 'huy-ngoc-20-12-2026' })).status, 409);

  // khách tự đặt đường dẫn: từ đó không tự đổi theo tên + ngày
  c = (await call('c', 'PUT', `/api/cards/${c.id}`, { slug: 'nha-minh' })).json.card;
  c = await put('c', c, 'Tuấn', 'Lan', '2027-01-01');
  assert.equal(c.slug, 'nha-minh', 'đường dẫn tự đặt giữ nguyên');
  // gõ có dấu / khoảng trắng / ký tự lạ: tự bỏ dấu; quá ngắn: báo lỗi
  c = (await call('c', 'PUT', `/api/cards/${c.id}`, { slug: '  Đức Anh & Hà!! ' })).json.card;
  assert.equal(c.slug, 'duc-anh-ha', 'đường dẫn có dấu → không dấu, gạch ngang');
  assert.equal((await call('c', 'PUT', `/api/cards/${c.id}`, { slug: 'ab' })).status, 400, 'đường dẫn quá ngắn');
  c = (await call('c', 'PUT', `/api/cards/${c.id}`, { slug: 'nha-minh' })).json.card; // đặt lại như cũ cho phần sau

  // đã kích hoạt: tên + ngày chốt, đường dẫn giữ nguyên
  const o = (await call('a', 'POST', `/api/cards/${a.id}/order`, { product: 'card' })).json.order;
  r = await call('x', 'POST', '/api/pay/sepay', { id: 's1', transferType: 'in', transferAmount: o.amount, content: o.code }, { authorization: 'Apikey khoa-thu' });
  assert.equal(r.json.result, 'paid');
  a = await put('a', a, 'Khác', 'Hẳn', '2028-02-02');
  assert.equal(a.slug, 'huy-ngoc-27-12-2026', 'đã kích hoạt: không đổi đường dẫn');
  assert.equal((await call('x', 'GET', '/t/huy-ngoc-20-12-2026')).status, 301, 'link cũ vẫn chuyển hướng sau kích hoạt');
  assert.equal((await call('x', 'GET', `/t/${first}`)).status, 404, 'đường dẫn tạm lúc còn nháp (chưa ai có link) không giữ');

  // tên dài: cắt gọn, vẫn giữ đủ ngày
  await call('d', 'POST', '/api/auth/register', { email: 'd@test.vn', password: '123456' });
  let d = (await call('d', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  d = await put('d', d, 'Nguyễn Hoàng Minh Đức', 'Trần Thị Phương Thảo', '2027-03-08');
  assert.match(d.slug, /-08-03-2027$/);
  assert.ok(d.slug.length <= 40, 'không quá 40 ký tự');
  assert.ok(!/--/.test(d.slug));

  // thiệp nháp làm lúc chưa đăng nhập: giữ đường dẫn tạm; đăng ký xong nhận về tài khoản thì đổi theo tên + ngày
  let g = (await call('g', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  const gs = g.slug;
  g = await put('g', g, 'An', 'Bình', '2027-05-05');
  assert.equal(g.slug, gs, 'khách chưa đăng nhập: giữ đường dẫn tạm');
  assert.equal((await call('g', 'POST', '/api/auth/register', { email: 'g@test.vn', password: '123456' })).status, 200);
  g = (await call('g', 'GET', '/api/cards')).json.cards[0];
  assert.equal(g.slug, 'an-binh-05-05-2027', 'đăng ký xong: thiệp nháp về tài khoản, đường dẫn theo tên + ngày');

  console.log('slug: OK');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
