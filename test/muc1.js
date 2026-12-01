// Lỗi Mức 1 phía máy chủ (docs/ke-hoach-ra-loi.md, Phần 3): mỗi mục một phép thử tái hiện, sửa xong phải qua.
//  #1  chuyển khoản vào đơn ĐÃ HUỶ (quản trị huỷ) không tự kích hoạt — để quản trị xem
//  #2  "Khôi phục mặc định" của slide không phá slide đã chốt
//  #4  link từ trang khác (/tao-led?groom=…) không đổi được tên thiệp của người đang đăng nhập
//  #10 quản trị xoá hàng loạt không xoá thiệp đã thanh toán
//  #16 danh sách giao dịch giới hạn: lần chuyển thiếu của đơn đang chờ không bị cắt mất
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-muc1-'));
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
  return { status: r.status, json, text, location: r.headers.get('location') };
}
let txn = 0;
const pay = (o, amount = o.amount) => call('sepay', 'POST', '/api/pay/sepay', { id: ++txn, transferType: 'in', transferAmount: amount, content: `CK ${o.code}` }, { authorization: 'Apikey k' });
async function account(who, email) {
  await call(who, 'POST', '/api/auth/register', { email, password: '123456', name: who });
  const c = (await call(who, 'POST', '/api/cards', { template: 'dodam' })).json.card;
  const r = await call(who, 'PUT', `/api/cards/${c.id}`, { data: { ...c.data, groom: { ...c.data.groom, name: 'Hùng' }, bride: { ...c.data.bride, name: 'Dương' }, date: '2026-12-28' } });
  return r.json.card;
}

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  base = `http://127.0.0.1:${server.address().port}`;
  let r;
  await call('admin', 'POST', '/api/admin/login', { password: 'qt' });

  // #1 đơn quản trị đã huỷ → khách vẫn chuyển tiền: không tự kích hoạt, ghi chú cho quản trị xem
  let c1 = await account('a', 'a@test.vn');
  let o1 = (await call('a', 'POST', `/api/cards/${c1.id}/order`, { items: ['card'] })).json.order;
  const o1id = db.orders.find((x) => x.code === o1.code).id;
  assert.equal((await call('admin', 'POST', `/api/admin/orders/${o1id}/cancel`, {})).status, 200);
  r = await pay(o1);
  assert.equal(r.json.result, 'cancelled', '#1 tiền vào đơn đã huỷ: kết quả "cancelled", không phải "paid"');
  c1 = (await call('a', 'GET', `/api/cards/${c1.id}`)).json.card;
  assert.ok(!c1.paid, '#1 thiệp chưa được kích hoạt tự động');
  const o1b = db.orders.find((x) => x.code === o1.code);
  assert.match(o1b.bankNote || '', /đã huỷ/, '#1 có ghi chú cho quản trị');
  r = await call('admin', 'GET', '/api/admin/orders?status=review');
  assert.ok(r.json.orders.some((x) => x.code === o1.code), '#1 đơn nằm trong "Cần xem" của quản trị');

  // #2 slide đã chốt: "Khôi phục mặc định" bị chặn như mọi lần sửa khác
  let c2 = await account('b', 'b@test.vn');
  r = await call('b', 'PUT', `/api/cards/${c2.id}`, { video: { template: 'album' } });
  assert.equal(r.status, 200);
  let o2 = (await call('b', 'POST', `/api/cards/${c2.id}/order`, { items: ['video'] })).json.order;
  assert.equal((await pay(o2)).json.result, 'paid');
  c2 = (await call('b', 'GET', `/api/cards/${c2.id}`)).json.card;
  const v2 = db.cards.find((x) => x.id === c2.id).video;
  assert.ok(v2.paid && v2.snap, 'slide đã chốt sau thanh toán');
  r = await call('b', 'POST', `/api/cards/${c2.id}/video/reset`, {});
  assert.equal(r.status, 409, '#2 khôi phục mặc định slide đã chốt → 409');

  // #4 /tao-led mở từ trang khác (Sec-Fetch-Site: cross-site) không ghi tên lên thiệp đang có
  let c4 = await account('c', 'c@test.vn');
  r = await call('c', 'GET', '/tao-led?groom=KeLa&bride=GiaMao', undefined, { 'sec-fetch-site': 'cross-site' });
  assert.equal(r.status, 302);
  c4 = (await call('c', 'GET', `/api/cards/${c4.id}`)).json.card;
  assert.deepEqual([c4.data.groom.name, c4.data.bride.name], ['Hùng', 'Dương'], '#4 link từ trang khác không đổi tên');
  r = await call('c', 'GET', '/tao-led?groom=Long&bride=Vy', undefined, { 'sec-fetch-site': 'same-origin' });
  c4 = (await call('c', 'GET', `/api/cards/${c4.id}`)).json.card;
  assert.deepEqual([c4.data.groom.name, c4.data.bride.name], ['Long', 'Vy'], '#4 bấm từ chính trang web vẫn điền tên như trước');
  r = await call('c', 'GET', '/tao-video?mau=album&groom=X&bride=Y', undefined, { 'sec-fetch-site': 'cross-site' });
  c4 = (await call('c', 'GET', `/api/cards/${c4.id}`)).json.card;
  assert.deepEqual([c4.data.groom.name, c4.data.bride.name], ['Long', 'Vy'], '#4 /tao-video từ trang khác cũng không đổi tên');

  // #10 xoá hàng loạt: thiệp đã thanh toán được giữ lại
  r = await call('admin', 'POST', '/api/admin/cards/delete', { ids: [c1.id, c2.id] });
  assert.equal(r.status, 200);
  assert.ok(db.cards.some((x) => x.id === c2.id), '#10 thiệp đã thanh toán (slide) không bị xoá');
  assert.ok(!db.cards.some((x) => x.id === c1.id), '#10 thiệp chưa thanh toán vẫn xoá được');
  assert.equal(r.json.skipped, 1, '#10 báo số thiệp bỏ qua');

  // #16 giữ các lần chuyển thiếu của đơn đang chờ khi cắt bớt danh sách giao dịch
  let c16 = await account('d', 'd@test.vn');
  let o16 = (await call('d', 'POST', `/api/cards/${c16.id}/order`, { items: ['card'] })).json.order;
  assert.equal((await pay(o16, 10000)).json.result, 'underpaid');
  for (let i = 0; i < 2005; i++) db.bankTxns.push({ id: 'x' + i, amount: 1, at: Date.now(), order: null, result: 'unmatched' });
  assert.equal((await pay(o16, o16.amount - 10000)).json.result, 'paid', '#16 lần chuyển bù vẫn cộng với lần chuyển thiếu cũ');

  // #31 mã giảm giá hết hạn trong lúc khách đang chuyển khoản: vẫn giữ giá đã báo; ghi chú thừa tiền so với số phải trả
  db.discounts = (db.discounts || []).concat([{ code: 'HETHAN', type: 'amount', value: 20000, products: [], expiresAt: '2099-12-31', limit: 0, active: true, createdAt: Date.now() }]);
  let c31 = await account('e', 'e@test.vn');
  let o31 = (await call('e', 'POST', `/api/cards/${c31.id}/order`, { product: 'card', coupon: 'HETHAN' })).json.order;
  assert.ok(o31 && o31.coupon === 'HETHAN', '#31 đơn nhận mã ' + JSON.stringify(o31));
  db.discounts.find((x) => x.code === 'HETHAN').expiresAt = '2020-01-01'; // mã hết hạn sau khi đặt
  r = await pay(o31, o31.amount + 5000);
  assert.equal(r.json.result, 'paid', '#31 mã hết hạn giữa chừng: vẫn đủ tiền');
  assert.match(db.orders.find((x) => x.code === o31.code).bankNote || '', /thừa 5\.000/, '#31 ghi chú thừa đúng số');

  // #32 xem trước bản nháp trên máy chủ không giữ bản nháp: khung báo "draft-miss", trình sửa gửi lại và nhận trang đã dựng
  r = await call('e', 'GET', `/t/${c31.slug}?preview=1&draft=1`);
  assert.ok(/draft-miss/.test(r.text), '#32 máy chủ không có bản nháp: trang báo trình sửa');
  r = await call('e', 'POST', `/api/cards/${c31.id}/draft`, { data: { ...c31.data, story: 'Bản nháp chưa lưu XYZ' }, render: true });
  assert.ok(r.json.html && r.json.html.includes('Bản nháp chưa lưu XYZ'), '#32 gửi lại bản nháp: nhận trang dựng theo bản nháp');
  r = await call('e', 'GET', `/t/${c31.slug}?preview=1&draft=1`);
  assert.ok(!/draft-miss/.test(r.text) && r.text.includes('Bản nháp chưa lưu XYZ'), '#32 cùng máy chủ: dựng theo bản nháp như cũ');

  // #12 thành viên sổ tay: sửa được thiệp của chủ, không xoá / đổi link / tạm ẩn
  let c12 = await account('chu', 'chu@test.vn');
  const inv = (await call('chu', 'GET', '/api/wedding/invite')).json;
  const code = String(inv.url || inv.link || '').split('/').pop();
  await call('tv', 'POST', '/api/auth/register', { email: 'tv@test.vn', password: '123456', name: 'Thành viên' });
  assert.equal((await call('tv', 'POST', `/api/join/${code}`, {})).status, 200, 'vào sổ tay bằng link mời');
  const d12 = { ...c12.data, story: 'Thành viên sửa' };
  assert.equal((await call('tv', 'PUT', `/api/cards/${c12.id}`, { data: d12 })).status, 200, '#12 thành viên sửa nội dung được');
  assert.equal((await call('tv', 'DELETE', `/api/cards/${c12.id}`)).status, 403, '#12 thành viên không xoá được thiệp');
  assert.equal((await call('tv', 'PUT', `/api/cards/${c12.id}`, { slug: 'link-moi-cua-tv' })).status, 403, '#12 thành viên không đổi link');
  assert.equal((await call('tv', 'POST', `/api/cards/${c12.id}/publish`, { publish: false })).status, 403, '#12 thành viên không tạm ẩn thiệp');
  assert.equal((await call('chu', 'PUT', `/api/cards/${c12.id}`, { slug: 'link-moi-cua-chu' })).status, 200, '#12 chủ đổi link được');

  // #8 "Dùng mẫu" khi đã có thiệp: hỏi trước (409 choose), chọn thiệp thì đổi mẫu, chữ + ảnh giữ nguyên
  r = await call('chu', 'POST', '/api/cards', { template: 'songhy' });
  assert.deepEqual([r.status, r.json.choose], [409, true], '#8 hỏi trước khi đổi mẫu');
  r = await call('chu', 'POST', '/api/cards', { template: 'songhy', target: c12.id });
  assert.deepEqual([r.json.card.id, r.json.card.template, r.json.card.data.groom.name], [c12.id, 'songhy', 'Hùng'], '#8 đổi mẫu đúng thiệp, giữ chữ');

  // #7 đăng nhập khi tài khoản đã có thiệp: giữ bản nháp, hỏi dùng bản nào
  await call('chu', 'POST', `/api/cards/${c12.id}/publish`, {});
  await call('chu', 'POST', '/api/auth/logout');
  const g7 = (await call('chu', 'POST', '/api/cards', { template: 'longphung' })).json.card; // khách chưa đăng nhập: bản nháp
  const gd = { ...g7.data, groom: { ...g7.data.groom, name: 'Nháp Nam' }, bride: { ...g7.data.bride, name: 'Nháp Nữ' }, date: '2027-02-02' };
  assert.equal((await call('chu', 'PUT', `/api/cards/${g7.id}`, { data: gd })).status, 200);
  assert.equal((await call('chu', 'PUT', `/api/cards/${g7.id}`, { led: { palette: 'gold', effect: 'stars' } })).status, 200); // bấm "Lấy link chiếu" ở màn LED của bản nháp
  r = await call('chu', 'POST', '/api/auth/login', { email: 'chu@test.vn', password: '123456' });
  r = await call('chu', 'GET', '/api/claim');
  assert.deepEqual([r.json.draft && r.json.draft.id, r.json.card && r.json.card.id], [g7.id, c12.id], '#7 bản nháp được giữ, hỏi người dùng');
  assert.equal((await call('chu', 'GET', `/api/cards/${c12.id}`)).json.card.data.groom.name, 'Hùng', '#7 thiệp tài khoản chưa bị đè');
  r = await call('chu', 'POST', '/api/claim', { draft: g7.id, use: 'draft' });
  r = (await call('chu', 'GET', `/api/cards/${c12.id}`)).json.card;
  assert.deepEqual([r.template, r.data.groom.name, r.data.date], ['longphung', 'Nháp Nam', '2027-02-02'], '#7 chọn bản nháp: thiệp tài khoản nhận mẫu + chữ của bản nháp');
  assert.equal((await call('chu', 'GET', '/api/claim')).json.draft, null, '#7 hỏi xong thì thôi');
  assert.ok((await call('chu', 'GET', `/api/cards/${c12.id}`)).json.card.led.created, '#7 chọn bản nháp: màn LED làm ở bản nháp mang sang thiệp tài khoản');
  // thiệp đã kích hoạt: dùng bản nháp vẫn giữ tên + ngày đã chốt
  const o7 = (await call('chu', 'POST', `/api/cards/${c12.id}/order`, { items: ['card'] })).json.order;
  assert.equal((await pay(o7)).json.result, 'paid');
  await call('chu', 'POST', '/api/auth/logout');
  const g8 = (await call('chu', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  await call('chu', 'PUT', `/api/cards/${g8.id}`, { data: { ...g8.data, groom: { ...g8.data.groom, name: 'Khác' }, bride: { ...g8.data.bride, name: 'Khác' }, story: 'Câu chuyện mới' } });
  await call('chu', 'POST', '/api/auth/login', { email: 'chu@test.vn', password: '123456' });
  assert.equal((await call('chu', 'GET', '/api/claim')).json.draft.id, g8.id);
  await call('chu', 'POST', '/api/claim', { draft: g8.id, use: 'draft' });
  r = (await call('chu', 'GET', `/api/cards/${c12.id}`)).json.card;
  assert.deepEqual([r.data.groom.name, r.data.story, r.paid], ['Nháp Nam', 'Câu chuyện mới', true], '#7 thiệp đã kích hoạt: giữ tên đã chốt, lấy phần còn lại');
  // giữ thiệp tài khoản: bản nháp bỏ đi
  await call('chu', 'POST', '/api/auth/logout');
  const g9 = (await call('chu', 'POST', '/api/cards', { template: 'dodam' })).json.card;
  await call('chu', 'PUT', `/api/cards/${g9.id}`, { data: { ...g9.data, groom: { ...g9.data.groom, name: 'Bỏ' }, bride: { ...g9.data.bride, name: 'Bỏ' } } });
  await call('chu', 'POST', '/api/auth/login', { email: 'chu@test.vn', password: '123456' });
  await call('chu', 'POST', '/api/claim', { draft: g9.id, use: 'keep' });
  assert.ok(!db.cards.some((x) => x.id === g9.id), '#7 giữ thiệp tài khoản: bản nháp bỏ đi');
  assert.equal((await call('chu', 'GET', `/api/cards/${c12.id}`)).json.card.data.story, 'Câu chuyện mới', '#7 thiệp tài khoản không đổi');

  console.log('✓ Lỗi Mức 1 phía máy chủ: đều đã sửa');
  process.exit(0);
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
