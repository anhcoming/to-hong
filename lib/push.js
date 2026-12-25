// Thông báo đẩy (Web Push) cho app "Quản trị Cưới Nha": có đơn thanh toán, khách báo chưa kích hoạt, tiền về lệch
// → điện thoại / máy tính của chủ web hiện thông báo kể cả khi không mở trang.
// - Khoá VAPID tự tạo lần đầu, cất trong kho (db.push.keys) nên không cần đặt biến môi trường.
// - Máy nhận thông báo: db.push.subs. Máy đã gỡ app (dịch vụ trả 404 / 410) thì tự bỏ.
// - Nội dung mã hoá theo RFC 8291 (aes128gcm), chữ ký VAPID theo RFC 8292 — chỉ dùng crypto của Node, không thêm thư viện.
const crypto = require('crypto');
const { db, save } = require('./db');

const TTL = 86400; // máy tắt / mất mạng: dịch vụ giữ tin 1 ngày
const TIMEOUT = 4000;
const MAX_SUBS = 20;
const b64 = (b) => Buffer.from(b).toString('base64url');
const raw = (s) => Buffer.from(String(s || ''), 'base64url');
// chỉ gửi tới dịch vụ thông báo của trình duyệt (Apple, Google, Mozilla, Microsoft) — không để ai lái máy chủ gọi địa chỉ khác
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;

const box = () => { if (!db.push || typeof db.push !== 'object') db.push = {}; if (!Array.isArray(db.push.subs)) db.push.subs = []; return db.push; };
const subs = () => ((db.push && db.push.subs) || []);

function keys() {
  const p = box();
  if (!p.keys) {
    const e = crypto.createECDH('prime256v1'); e.generateKeys();
    // khoá riêng có thể ngắn hơn 32 byte khi bắt đầu bằng 0 → độn cho đủ
    p.keys = { pub: b64(e.getPublicKey()), priv: b64(Buffer.concat([Buffer.alloc(32 - e.getPrivateKey().length), e.getPrivateKey()])) };
    save();
  }
  return p.keys;
}

function clean(sub) {
  const s = sub || {}, k = s.keys || {};
  let u; try { u = new URL(String(s.endpoint || '')); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || !HOSTS.test(u.hostname) || u.href.length > 1000) return null;
  if (raw(k.p256dh).length !== 65 || raw(k.auth).length !== 16) return null;
  return { endpoint: u.href, keys: { p256dh: b64(raw(k.p256dh)), auth: b64(raw(k.auth)) } };
}
function add(sub, name) {
  const s = clean(sub);
  if (!s) return false;
  const p = box(), old = p.subs.find((x) => x.endpoint === s.endpoint);
  p.subs = p.subs.filter((x) => x.endpoint !== s.endpoint).concat({ ...s, name: String(name || '').slice(0, 40), at: old ? old.at : Date.now() }).slice(-MAX_SUBS);
  save();
  return true;
}
function remove(endpoints) {
  const p = box(), n = p.subs.length;
  p.subs = p.subs.filter((x) => !endpoints.includes(x.endpoint));
  if (p.subs.length !== n) save();
}
const removeAll = () => { box().subs = []; save(); };

// RFC 8291: mã hoá nội dung cho riêng máy nhận. `fixed` chỉ dùng khi kiểm thử với bộ số mẫu của RFC.
function encrypt(text, sub, fixed = {}) {
  const ua = raw(sub.keys.p256dh), auth = raw(sub.keys.auth), salt = fixed.salt || crypto.randomBytes(16);
  const me = crypto.createECDH('prime256v1');
  if (fixed.priv) me.setPrivateKey(fixed.priv); else me.generateKeys();
  const pub = me.getPublicKey();
  const hkdf = (ikm, s, info, len) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, len));
  const ikm = hkdf(me.computeSecret(ua), auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua, pub]), 32);
  const cek = hkdf(ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdf(ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([pub.length]), pub, body]);
}
// RFC 8292: chứng minh tin do đúng máy chủ này gửi
function vapid(endpoint, k, subject) {
  const pub = raw(k.pub);
  const key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: k.priv, x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) } });
  const part = (o) => b64(JSON.stringify(o));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`;
  return `vapid t=${head}.${b64(crypto.sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }))}, k=${k.pub}`;
}

async function sendOne(sub, k, msg, subject) {
  try {
    const r = await fetch(sub.endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(TIMEOUT),
      headers: { Authorization: vapid(sub.endpoint, k, subject), TTL: String(TTL), Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
      body: encrypt(JSON.stringify(msg), sub),
    });
    if (!r.ok) console.warn('[push]', new URL(sub.endpoint).hostname, r.status, (await r.text().catch(() => '')).slice(0, 200));
    return r.status;
  } catch (e) { console.warn('[push]', e.message); return 0; }
}

// Tin chờ gửi của một request: chụp danh sách máy nhận ngay (dữ liệu trong bộ nhớ có thể đổi sau khi nhả khoá),
// chỉ gửi sau khi dữ liệu đã ghi xong (server.js gọi flush) — ghi hỏng thì không báo nhầm.
function queue(res, msg) {
  if (!subs().length) return;
  (res._push = res._push || []).push({ msg, subs: subs().slice(), keys: { ...keys() } });
}
// → danh sách máy không còn nhận (gỡ app / tắt quyền) để server.js bỏ khỏi kho
async function flush(res, subject) {
  const jobs = res._push || []; res._push = null;
  const dead = new Set();
  await Promise.all(jobs.flatMap((j) => j.subs.map(async (s) => { const st = await sendOne(s, j.keys, j.msg, subject); if (st === 404 || st === 410) dead.add(s.endpoint); })));
  return [...dead];
}

module.exports = { keys, subs, add, remove, removeAll, clean, encrypt, vapid, sendOne, queue, flush };
