// Thông báo đẩy cho app Quản trị: mã hoá đúng chuẩn RFC 8291, chữ ký VAPID, bật / tắt / gửi thử, và báo đúng lúc
// (đơn trả xong, khách báo chưa kích hoạt, tiền về lệch) — không gọi mạng thật.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), crypto = require('crypto');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-push-'));
process.env.BASE_URL = 'http://localhost';
process.env.ALLOW_EMAIL_SIGNUP = '1';
process.env.SEPAY_API_KEY = 'k';
process.env.ADMIN_PASSWORD = 'quan-tri';
const server = require('../server');
const push = require('../lib/push');
const { db } = require('../lib/db');
const raw = (s) => Buffer.from(s, 'base64url');

// giải mã như trình duyệt
function open(body, me) {
  const salt = body.subarray(0, 16), idlen = body[20], pub = body.subarray(21, 21 + idlen), data = body.subarray(21 + idlen);
  const h = (ikm, s, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, n));
  const ikm = h(me.ecdh.computeSecret(pub), me.auth, Buffer.concat([Buffer.from('WebPush: info\0'), me.ecdh.getPublicKey(), pub]), 32);
  const d = crypto.createDecipheriv('aes-128-gcm', h(ikm, salt, 'Content-Encoding: aes128gcm\0', 16), h(ikm, salt, 'Content-Encoding: nonce\0', 12));
  d.setAuthTag(data.subarray(-16));
  const out = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  assert.equal(out[out.length - 1], 2, 'dấu kết thúc bản ghi cuối');
  return out.subarray(0, -1).toString();
}
const device = (endpoint) => { const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const auth = crypto.randomBytes(16); return { ecdh, auth, sub: { endpoint, keys: { p256dh: ecdh.getPublicKey('base64url'), auth: auth.toString('base64url') } } }; };

// dịch vụ thông báo giả
const sent = []; let status = 201;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (!/push\.apple\.com|fcm\.googleapis/.test(String(url))) return realFetch(url, o);
  sent.push({ url: String(url), headers: o.headers, body: o.body });
  return new Response('', { status });
};
let base; const jar = {};
async function call(who, method, url, body, headers = {}) {
  if (jar[who]) headers.cookie = jar[who];
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await realFetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) jar[who] = sc.split(';')[0];
  return { status: r.status, json: await r.json().catch(() => null) };
}
const wait = () => new Promise((ok) => setTimeout(ok, 60));
let txn = 0;
const bank = (amount, content) => call('sepay', 'POST', '/api/pay/sepay', { id: ++txn, transferType: 'in', transferAmount: amount, content }, { authorization: 'Apikey k' });

(async () => {
  // bộ số mẫu trong RFC 8291, mục 5 và phụ lục A
  const out = push.encrypt('When I grow up, I want to be a watermelon', { keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } },
    { salt: raw('DGv6ra1nlYgDCS1FRnbzlw'), priv: raw('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
  assert.equal(out.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN', 'đúng kết quả mẫu RFC 8291');

  await new Promise((ok) => server.listen(0, ok));
  base = `http://127.0.0.1:${server.address().port}`;

  // người ngoài không đụng được
  for (const p of ['', '/on', '/off', '/test']) assert.ok([401, 403].includes((await call('la', 'POST', '/api/admin/push' + p, {})).status), 'người ngoài bị chặn: ' + p);
  await call('a', 'POST', '/api/admin/login', { password: 'quan-tri' });

  // chưa máy nào bật: đơn vẫn chạy, không gửi gì
  await call('u', 'POST', '/api/auth/register', { email: 'khach@test.vn', password: '123456' });
  const order = async (names, product = 'card') => {
    const c = (await call('u', 'POST', '/api/cards', { template: 'dodam', fresh: true })).json.card;
    await call('u', 'PUT', `/api/cards/${c.id}`, { data: { ...c.data, groom: { ...c.data.groom, name: names[0] }, bride: { ...c.data.bride, name: names[1] }, date: '2027-05-01' } });
    return (await call('u', 'POST', `/api/cards/${c.id}/order`, { product })).json.order;
  };
  let r = await bank(1000, 'khong co ma'); await wait();
  assert.equal(r.json.result, 'unmatched'); assert.equal(sent.length, 0);

  // bật: chỉ nhận địa chỉ của dịch vụ thông báo thật
  const me = device('https://web.push.apple.com/abc');
  for (const bad of ['http://web.push.apple.com/a', 'https://127.0.0.1/a', 'https://evil.com/push.apple.com', 'https://web.push.apple.com.evil.com/a', 'https://web.push.apple.com:8443/a']) {
    assert.equal((await call('a', 'POST', '/api/admin/push/on', { sub: { ...me.sub, endpoint: bad } })).status, 400, bad);
  }
  r = await call('a', 'POST', '/api/admin/push', {});
  const key = r.json.key; assert.equal(raw(key).length, 65); assert.equal(r.json.count, 0);
  r = await call('a', 'POST', '/api/admin/push/on', { sub: me.sub, name: 'iPhone' });
  assert.deepEqual([r.json.on, r.json.count, r.json.key], [true, 1, key]);
  await call('a', 'POST', '/api/admin/push/on', { sub: me.sub, name: 'iPhone' });
  assert.equal(db.push.subs.length, 1, 'bật lại cùng máy không thêm bản thứ hai');

  // gửi thử + chữ ký
  assert.equal((await call('a', 'POST', '/api/admin/push/test', { endpoint: me.sub.endpoint })).status, 200);
  assert.equal(sent.length, 3, 'ba mẫu'); assert.ok(sent.every((x) => /^Thử · /.test(JSON.parse(open(x.body, me)).title)));
  let m = sent.pop(); sent.length = 0;
  assert.equal(m.headers.TTL, '86400'); assert.equal(m.headers['Content-Encoding'], 'aes128gcm');
  const [, jwt, k] = /^vapid t=(\S+), k=(\S+)$/.exec(m.headers.Authorization);
  assert.equal(k, key);
  const [h, p, sig] = jwt.split('.'), claims = JSON.parse(raw(p)), pub = raw(key);
  assert.equal(claims.aud, 'https://web.push.apple.com'); assert.match(claims.sub, /^https:\/\//); assert.ok(claims.exp < Date.now() / 1000 + 86400);
  assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${p}`), { key: crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, raw(sig)), 'chữ ký VAPID đúng');

  const last = async () => { await wait(); assert.equal(sent.length, 1, 'đúng một thông báo'); return JSON.parse(open(sent.pop().body, me)); };
  // tạo đơn mà chưa chuyển tiền: không báo
  const o = await order(['An', 'Bình']); await wait(); assert.equal(sent.length, 0, 'mới tạo đơn thì không báo');
  // khách báo chưa thấy kích hoạt: báo một lần, bấm lại ngay không báo nữa
  await call('u', 'POST', `/api/orders/${o.code}/claim`, {}); m = await last();
  assert.match(m.title, /Khách báo chưa thấy kích hoạt/); assert.match(m.body, /An & Bình/); assert.equal(m.badge, 1, 'số trên icon = thông báo chưa đọc');
  await call('u', 'POST', `/api/orders/${o.code}/claim`, {}); await wait(); assert.equal(sent.length, 0);
  // chuyển thiếu → chuyển nốt → trả thừa lần hai
  await bank(9000, o.code); m = await last(); assert.match(m.title, /Khách chuyển thiếu · 9\.000đ/);
  await bank(o.amount - 9000, o.code); m = await last();
  assert.equal(m.title, `Đơn mới · ${o.amount.toLocaleString('vi-VN')}đ`); assert.match(m.body, new RegExp(`An & Bình.*${o.code}`)); assert.equal(m.url, '/admin#notices'); assert.equal(m.badge, 3);
  assert.ok(!JSON.stringify(m).includes('khach@test.vn'), 'không lộ email khách');
  await bank(o.amount, o.code); m = await last(); assert.match(m.title, /Khách trả hai lần/);
  // ngân hàng gửi lại cùng giao dịch: không báo lần hai
  txn--; r = await bank(o.amount, o.code); assert.equal(r.json.duplicate, true); await wait(); assert.equal(sent.length, 0);
  // tiền riêng của chủ web vào cùng tài khoản: không báo, không hiện ở trang Thông báo
  for (const n of [122000, 500000]) assert.equal((await bank(n, 'PHAM THI NGA chuyen tien')).json.result, 'unmatched');
  await wait(); assert.equal(sent.length, 0, 'tiền riêng không báo');
  // khách quên ghi mã nhưng đúng giá bán: có báo, kèm nội dung nhưng che dãy số dài
  const price = require('../config.json').price;
  await bank(price, 'NHAN TU 9704229286494526 TRACE 605139 ND chuc mung 0912345678'); m = await last();
  assert.equal(m.title, `Tiền về không có mã đơn · ${price.toLocaleString('vi-VN')}đ`); assert.ok(!/9704229286494526|0912345678/.test(m.body)); assert.match(m.body, /chuc mung/);

  // trang Thông báo: đủ từng lần tiền về + khách báo, mới nhất trước; đọc một tin / đọc hết
  assert.ok([401, 403].includes((await call('la', 'GET', '/api/admin/notices')).status)); assert.ok([401, 403].includes((await call('la', 'POST', '/api/admin/notices/read', { all: true })).status));
  r = (await call('a', 'GET', '/api/admin/notices')).json;
  assert.deepEqual(r.notices.map((n) => n.kind).sort(), ['already-paid', 'claim', 'paid', 'underpaid', 'unmatched']);
  assert.ok(r.notices.every((n, i, a) => !i || a[i - 1].at >= n.at)); assert.equal(r.unread, 5);
  const paidN = r.notices.find((n) => n.kind === 'paid'); assert.equal(paidN.names, 'An & Bình'); assert.equal(paidN.code, o.code); assert.equal(paidN.amount, o.amount - 9000);
  assert.ok(!JSON.stringify(r).includes('khach@test.vn'));
  assert.equal((await call('a', 'POST', '/api/admin/notices/read', { id: paidN.id })).json.unread, 4);
  assert.equal((await call('a', 'POST', '/api/admin/notices/read', { id: paidN.id })).json.unread, 4); assert.equal((await call('a', 'POST', '/api/admin/notices/read', { id: 'la' })).json.unread, 4);
  assert.equal((await call('a', 'POST', '/api/admin/notices/read', { all: true })).json.unread, 0);
  await wait(); await bank(price, 'moi'); await last(); assert.equal((await call('a', 'GET', '/api/admin/notices')).json.unread, 1, 'tin mới sau khi đọc hết');
  // đơn theo thời gian + giới hạn số dòng
  const o2 = await order(['Cường', 'Dung']); r = (await call('a', 'GET', '/api/admin/orders?by=time&limit=1')).json;
  assert.equal(r.orders.length, 1); assert.equal(r.orders[0].code, o2.code); assert.equal(r.total, 2);
  // đơn đang chờ có giá riêng (đã giảm giá): tiền về đúng số đó mà quên mã cũng báo
  const w = db.orders.find((x) => x.code === o2.code), full = w.amount; w.amount = 62100;
  await bank(62100, 'quen ma'); m = await last(); assert.match(m.title, /không có mã đơn · 62\.100đ/);
  w.amount = full;

  // đơn đã trả mà nhận thừa: nằm ở "Cần xem" tới khi bấm "Đã xử lý"; tiền lệch lần nữa thì hiện lại
  const review = async () => (await call('a', 'GET', '/api/admin/orders?status=review')).json;
  r = await review(); assert.equal(r.total, 1); assert.equal(r.orders[0].review, true); const rid = r.orders[0].id;
  assert.ok([401, 403].includes((await call('la', 'POST', `/api/admin/orders/${rid}/reviewed`, {})).status));
  assert.equal((await call('a', 'POST', `/api/admin/orders/${rid}/reviewed`, {})).status, 200); assert.equal((await review()).total, 0);
  await bank(5000, o.code); await last(); assert.equal((await review()).total, 1, 'nhận thừa lần nữa');
  assert.equal((await call('a', 'POST', `/api/admin/orders/${db.orders.find((x) => x.code === o2.code).id}/reviewed`, {})).status, 400);

  // dịch vụ hỏng: đơn vẫn xong; máy đã gỡ app (410) thì tự bỏ
  status = 500; assert.equal((await bank(price, 'x')).json.success, true); await wait(); sent.length = 0;
  assert.equal(db.push.subs.length, 1, 'lỗi tạm thời không bỏ máy');
  status = 410; await bank(price, 'x'); await wait(); sent.length = 0;
  assert.equal(db.push.subs.length, 0, 'máy đã gỡ app được bỏ');
  status = 201;

  // tắt từng máy / tắt hết
  const d2 = device('https://fcm.googleapis.com/fcm/send/xyz');
  await call('a', 'POST', '/api/admin/push/on', { sub: me.sub }); await call('a', 'POST', '/api/admin/push/on', { sub: d2.sub });
  // gửi thử tới mọi máy, dù bấm ở máy nào
  sent.length = 0; r = await call('a', 'POST', '/api/admin/push/test', {}); assert.equal(r.status, 200); assert.equal(r.json.sent.length, 2); assert.equal(sent.length, 6);
  assert.match(JSON.parse(open(sent.find((x) => /apple/.test(x.url)).body, me)).title, /^Thử/); assert.match(JSON.parse(open(sent.find((x) => /fcm/.test(x.url)).body, d2)).title, /^Thử/); sent.length = 0;
  r = await call('a', 'POST', '/api/admin/push/off', { endpoint: me.sub.endpoint }); assert.equal(r.json.count, 1);
  r = await call('a', 'POST', '/api/admin/push/off', { all: true }); assert.equal(r.json.count, 0);
  assert.equal(r.json.key, key, 'khoá giữ nguyên');
  assert.equal((await call('a', 'POST', '/api/admin/push/test', {})).status, 404, 'chưa máy nào bật');
  // bản sao lưu không kèm khoá
  r = await call('a', 'GET', '/api/admin/export'); assert.equal(r.status, 200); assert.equal(r.json.data.push, undefined);

  console.log('push: OK');
  process.exit(0);
})().catch((e) => { console.error('✗', e); process.exit(1); });
