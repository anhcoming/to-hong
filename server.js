require('./lib/env');
const http = require('http');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
const store = require('./lib/db');
const { db, save, UPLOAD_DIR } = store;
const { rid, json, send, readJson, readBody, httpError, slugify, str, cookies } = require('./lib/util');
const auth = require('./lib/auth');
const google = require('./lib/google');
const facebook = require('./lib/facebook');
const maplink = require('./lib/maplink');
const adminLib = require('./lib/admin');
const adminAuth = require('./lib/adminauth');
// giá, mã giảm giá… sửa trên trang quản trị đè lên config.json. Áp lại mỗi lần nạp dữ liệu từ kho: trên Vercel
// lúc khởi động dữ liệu chưa nạp, và cài đặt đổi ở bản chạy khác phải có hiệu lực ở mọi bản chạy.
store.onLoad(adminLib.applySettings);
const cd = require('./lib/carddata');
const { renderCard, renderNotice, templates, templateList, groups: templateGroups, DEFAULT_TEMPLATE } = require('./lib/render');
const banks = require('./lib/banks');
const ledLib = require('./lib/led');
const { fixNames, isFinal } = require('./lib/fixnames');
const videoLib = require('./lib/video');
const musicLib = require('./lib/music');
const { execFile } = require('child_process');
const Wd = require('./lib/wedding');
const Gs = require('./lib/guests');
const stats = require('./lib/stats');
const discounts = require('./lib/discounts');
const push = require('./lib/push');

store.onLoad(() => { Wd.migrate(); db.cards.forEach((c) => fixNames(c, false)); }); // fixNames: mở lại tên lỡ bị khoá trống (kích hoạt lúc chưa nhập tên) // dữ liệu từ trước khi có sổ tay cưới → gắn vào đám cưới

// Sản phẩm bán (kiểu Shopee, giá lẻ, không combo): thiệp, màn LED, slide cưới / màn hình dạm ngõ (sản phẩm "video") —
// đều gắn với một thiệp. Khách tick món ở màn thanh toán: một món = đơn món đó, nhiều món = một đơn gộp (multi), một mã QR.
// prepaid: màn LED / slide đã trả tiền khi chưa tạo — tạo ra là tự kích hoạt (unlockPrepaid)
const prepaid = (c, k) => !!(c.prepaid && c.prepaid[k]);
const PARTS = [['card', (c) => c.paid, () => cardPrice()], ['led', (c) => (c.led && c.led.paid) || prepaid(c, 'led'), () => ledPrice()], ['video', (c) => (c.video && c.video.paid) || prepaid(c, 'video'), () => config.videoPrice]];
const PART_KEYS = PARTS.map(([k]) => k);
const partPaid = (c, k) => PARTS.find(([x]) => x === k)[1](c);
const partPrice = (k) => PARTS.find(([x]) => x === k)[2]();
const PART_NAME = { card: 'thiệp', led: 'màn LED', video: 'slide' };
const PRODUCTS = {
  card: { name: 'Thiệp cưới online', price: () => cardPrice(), coupons: true, prefix: 'TH', sub: (c) => c },
  led: { name: 'Màn hình LED tiệc cưới', price: () => ledPrice(), coupons: false, prefix: 'LD', sub: (c) => c.led },
  video: { name: 'Slide / màn hình dạm ngõ', price: () => videoPrice(), coupons: false, prefix: 'VD', sub: (c) => c.video },
  // đơn "Trọn bộ" cũ (đã bỏ, không bán nữa): chỉ để đọc / hiển thị đơn cũ trong kho — trả rồi thì như mua đủ 3 món
  combo: { name: 'Trọn bộ (cũ)', legacy: true, coupons: false, prefix: 'CB', price: () => 0, sub: (c) => ({ paid: PART_KEYS.every((k) => partPaid(c, k)) }) },
  // nhiều món một đơn (vd. thiệp + màn LED) → một mã QR (order.items), giá = cộng giá lẻ
  multi: { name: 'Đơn nhiều món', coupons: false, prefix: 'DC', price: (c, o) => ((o && o.items) || []).reduce((n, k) => n + (c && partPaid(c, k) ? 0 : partPrice(k)), 0), sub: () => ({ paid: false }) },
};
// món khách tick ở màn thanh toán → sản phẩm của đơn: một món = món đó; nhiều món = multi
function pickProduct(card, items) {
  const want = PART_KEYS.filter((k) => items.includes(k) && !partPaid(card, k));
  if (!want.length) throw httpError(400, 'Các món bạn chọn đều đã kích hoạt rồi');
  if (want.length === 1) return { product: want[0], items: want };
  return { product: 'multi', items: want };
}
// Trả tiền là chốt (thiệp: lúc kích hoạt; màn LED / video: lúc kích hoạt, hoặc lần đầu chiếu / xuất nếu trả trước khi tạo)
const LOCKED = {
  led: 'Màn LED đã kích hoạt nên đã chốt — không sửa được nữa.',
  video: 'Video đã kích hoạt nên đã chốt — không sửa được nữa.',
};
// màn LED / slide đã trả trước (lúc chưa tạo): tạo ra là kích hoạt luôn, chưa chốt — chốt lúc chiếu thật / xuất MP4 lần đầu
function unlockPrepaid(card, kind, at = Date.now()) {
  const t = card[kind];
  if (!prepaid(card, kind) || !t || t.paid) return;
  t.paid = true; t.paidAt = at;
  delete card.prepaid[kind];
  fixNames(card, false);
}
// Mỗi thiệp là một món riêng (kiểu Shopee): kích hoạt thiệp nào thì chỉ thiệp đó — thiệp thứ hai tự tạo, tự trả 99k.
function payCard(card, at) {
  card.paid = true; card.paidAt = card.paidAt || at;
}

// Giá bán: một mức duy nhất cho mỗi món, đặt trong config.json (không giá gạch, không hạn giảm giá — chốt 21/12)
const cardPrice = () => config.price;
const ledPrice = () => config.ledPrice;
const videoPrice = () => config.videoPrice;

const PORT = +process.env.PORT || config.port;
const BASE_URL = (process.env.BASE_URL || config.baseUrl).replace(/\/$/, '');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DAY = 864e5;

// ---------------- router tối giản ----------------
const routes = [];
// opts.noDb: route không đọc/ghi dữ liệu (vd. /api/meta) → không chờ kho, trang vẫn chạy khi kho trục trặc
function route(method, pattern, handler, opts = {}) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, re, keys, handler, noDb: !!opts.noDb });
}

// ---------------- tiện ích nghiệp vụ ----------------
function needUser(ctx) {
  if (!ctx.user) throw httpError(401, 'Bạn cần đăng nhập');
  return ctx.user;
}
// Quản trị không gắn với tài khoản người dùng: vào bằng mật khẩu riêng ở /admin (lib/adminauth.js)
function needAdmin(ctx) {
  if (!ctx.admin) throw httpError(403, 'Cần đăng nhập trang quản trị');
}
// ----- bản nháp của khách chưa đăng nhập -----
// Bấm "Dùng mẫu" khi chưa có tài khoản: thiệp nháp gắn với cookie ẩn danh `gid` (userId = null, guestId = gid).
// Khách sửa chữ, đổi mẫu, xem trước thoải mái; tải ảnh, khách mời, phát hành… vẫn cần đăng nhập (401).
// Đăng nhập xong thì thiệp nháp chuyển về tài khoản (claimGuestCards).
const GUEST_DAYS = 30;
const guestCookie = (v, maxAge) => `gid=${v}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}` + (BASE_URL.startsWith('https') ? '; Secure' : '');
const guestId = (req) => { const g = cookies(req).gid; return /^[a-f0-9]{32}$/.test(g || '') ? g : null; };
const guestOwns = (ctx, card) => !!(card && card.guestId && !card.userId && ctx.guest && card.guestId === ctx.guest);
// Trả về { from, to } khi bản nháp của khách được gộp vào thiệp sẵn có của tài khoản (để chuyển link /sua/<nháp> sang thiệp đó).
function claimGuestCards(req, res, user) {
  const gid = guestId(req);
  if (!gid) return null;
  let moved = null;
  const mine = db.cards.filter((c) => c.guestId === gid && !c.userId);
  if (mine.length) {
    const w = Wd.ensure(user);
    // sổ tay chưa có tên đôi → lấy tên đôi, ngày cưới từ thiệp nháp vừa điền (kể cả khi tài khoản đã có thiệp cũ còn trống tên);
    // sổ tay đã có tên thì giữ nguyên sổ tay
    const src = mine.filter((c) => c.data.groom.name || c.data.bride.name).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    const fresh = !w.couple.groom.name && !w.couple.bride.name;
    const has = userCard(user);
    if (has) {
      // tài khoản đã có thiệp: thiệp đó chưa phát hành → chép nội dung + mẫu từ bản nháp vừa làm (giữ trạng thái kích hoạt);
      // đã phát hành → giữ thiệp đang chạy. Bản nháp của khách bỏ đi (mỗi tài khoản một thiệp).
      const g = mine.sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const filled = (c) => !!(c.data.groom.name || c.data.bride.name || c.data.cover || c.data.photos.some(Boolean));
      // hỏi giữ bản nào: cả bản nháp vừa sửa lẫn thiệp của tài khoản đều có nội dung (hoặc thiệp tài khoản đã phát hành /
      // kích hoạt) → không tự bỏ, không tự đè; giữ bản nháp (claimFor) để trình sửa / Đám cưới của tôi hỏi (GET/POST /api/claim)
      const ask = !g.ledOnly && filled(g) && (has.paid || has.status === 'published' || filled(has));
      if (ask) {
        // không đụng thiệp tài khoản; bản nháp chờ người dùng chọn
      } else if (has.paid) {
        // thiệp của tài khoản đã kích hoạt = đã chốt: giữ nguyên, không lấy gì từ bản nháp
      } else if (g.ledOnly) {
        // bản nháp chỉ dùng cho màn LED (vào từ /tao-led): không thay cả thiệp, chỉ điền tên đôi, bố mẹ, ngày giờ vừa gõ
        if (has.status !== 'published') {
          const put = (o, k, v) => { if (v) o[k] = v; };
          ['groom', 'bride'].forEach((s) => ['name', 'father', 'mother'].forEach((k) => put(has.data[s], k, g.data[s][k])));
          put(has.data, 'date', g.data.date); put(has.data, 'time', g.data.time);
        }
      } else if (has.status !== 'published' && (g.data.groom.name || g.data.bride.name || g.data.cover || g.data.photos.some(Boolean) || g.updatedAt > has.updatedAt)) {
        Object.assign(has, { data: g.data, template: g.template, palette: g.palette, updatedAt: Date.now() });
      }
      // màn LED làm lúc chưa đăng nhập: mẫu, chữ, cảnh chuyển sang thiệp của tài khoản (giữ trạng thái kích hoạt, tên đã cố định)
      if (g.led && !isFinal(has.led)) { has.led = ledLib.normalize(g.led, has.led || {}); unlockPrepaid(has, 'led'); has.updatedAt = Date.now(); }
      const drop = new Set(mine.map((c) => c.id));
      if (ask) { g.claimFor = user.id; g.claimAt = Date.now(); } // giữ lại bản nháp này cho tới khi người dùng chọn
      db.cards = db.cards.filter((c) => !drop.has(c.id) || (ask && c === g));
      if (fresh && has.status !== 'published' && !ask) Wd.syncFromCard(has, true);
      moved = { from: drop, to: has.id };
    } else {
      const keep = mine.sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const drop = new Set(mine.filter((c) => c !== keep).map((c) => c.id));
      if (drop.size) db.cards = db.cards.filter((c) => !drop.has(c.id));
      Object.assign(keep, { userId: user.id, weddingId: w.id, updatedAt: Date.now() }); delete keep.guestId; delete keep.ledOnly;
      if (fresh && src) Wd.syncFromCard(src, true);
    }
    db.cards.filter((c) => c.userId === user.id).forEach(autoSlug); // thiệp nháp vừa nhận về tài khoản: đường dẫn theo tên + ngày
    save();
  }
  const prev = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [].concat(prev || [], guestCookie('', 0)));
  return moved;
}
// Bản nháp chờ chọn (claimFor): trình sửa / Đám cưới của tôi hỏi "Dùng bản nháp vừa sửa hay giữ thiệp trong tài khoản?"
const claimDraftOf = (user) => db.cards.filter((c) => c.claimFor === user.id && !c.userId).sort((a, b) => b.updatedAt - a.updatedAt)[0];
const brief = (c) => ({ id: c.id, template: c.template, names: [c.data.groom.name, c.data.bride.name].filter(Boolean).join(' & '), date: c.data.date, cover: (c.data.cover || c.data.photos.find(Boolean) || '').split('#')[0], updatedAt: c.updatedAt, paid: !!c.paid, status: c.status });
route('GET', '/api/claim', async (req, res, ctx) => {
  const user = needUser(ctx), g = claimDraftOf(user);
  const has = g && userCard(user);
  json(res, 200, g && has ? { draft: brief(g), card: brief(has) } : { draft: null });
});
route('POST', '/api/claim', async (req, res, ctx) => {
  const user = needUser(ctx), b = await readJson(req);
  const g = db.cards.find((c) => c.id === b.draft && c.claimFor === user.id && !c.userId);
  if (!g) throw httpError(404, 'Bản nháp không còn');
  const has = (b.target && db.cards.find((c) => c.id === b.target && c.userId === user.id)) || userCard(user);
  if (b.use === 'draft' && has) {
    // dùng bản nháp: chữ, ảnh, mẫu của bản nháp vào thiệp tài khoản; thiệp đã kích hoạt vẫn giữ tên đôi + ngày cưới đã chốt
    fixNames(has, false);
    has.data = Wd.keepFrozen(has, cd.normalize(g.data));
    if (templates[g.template]) setTemplate(has, g.template, g.palette);
    // màn LED / slide vừa làm ở bản nháp (bấm "Lấy link chiếu" rồi mới đăng nhập): mang sang, trừ khi bản trong tài khoản đã kích hoạt / chốt
    if (g.led && !(has.led && (has.led.paid || isFinal(has.led)))) has.led = g.led;
    if (g.video && !(has.video && (has.video.paid || isFinal(has.video)))) has.video = g.video;
    has.updatedAt = Date.now();
    Wd.syncFromCard(has);
    autoSlug(has);
  }
  db.cards = db.cards.filter((c) => c !== g);
  save();
  json(res, 200, { card: has ? cardSummary(has) : null });
});

// link trang đang dở trỏ tới bản nháp đã gộp → trỏ sang thiệp của tài khoản
const movedNext = (next, moved) => (moved ? next.replace(/^\/(sua|sua-led|sua-video)\/([\w-]+)/, (m, p, id) => (moved.from.has(id) ? `/${p}/${moved.to}` : m)) : next);
// Thiệp của mình, hoặc thiệp trong đám cưới mà mình là thành viên (người yêu, bố mẹ cùng sửa).
// opts.guest: cho phép cả khách chưa đăng nhập đang giữ thiệp nháp này.
function ownedCard(ctx, id, opts = {}) {
  if (ctx.admin) { const c = db.cards.find((x) => x.id === id); if (c) return c; } // quản trị viên: mở / sửa được thiệp, màn LED, video của khách
  if (!ctx.user && opts.guest) {
    const c = db.cards.find((x) => x.id === id);
    if (guestOwns(ctx, c)) return c;
  }
  const user = needUser(ctx);
  const card = db.cards.find((c) => c.id === id && (c.userId === user.id || (c.weddingId && Wd.isMember(Wd.get(c.weddingId), user))));
  if (!card) throw httpError(404, 'Không tìm thấy thiệp');
  return card;
}
// chủ thiệp (người tạo) hoặc quản trị: mới được xoá thiệp, đổi đường dẫn, tạm ẩn thiệp — thành viên sổ tay chỉ sửa
function needCardOwner(ctx, card, what) {
  if (ctx.admin || (ctx.user && card.userId === ctx.user.id) || (!card.userId && guestOwns(ctx, card))) return;
  throw httpError(403, `Chỉ người tạo thiệp mới ${what} được — bạn vẫn sửa nội dung thiệp như thường`);
}
function canManage(user, card) {
  return !!(user && card && (card.userId === user.id || (card.weddingId && Wd.isMember(Wd.get(card.weddingId), user))));
}
// thiệp theo đường dẫn; đường dẫn cũ (đã đổi sang tên đôi) vẫn tìm được để link đã gửi không chết
const cardBySlug = (slug) => db.cards.find((c) => c.slug === slug) || db.cards.find((c) => (c.oldSlugs || []).includes(slug)) || null;
const slugTaken = (x, exceptId) => RESERVED.has(x) || db.cards.some((c) => c.id !== exceptId && (c.slug === x || (c.oldSlugs || []).includes(x)));
// Đường dẫn tự sinh ("thiep-ab12cd") → tên đôi + ngày cưới ("huy-ngoc-20-12-2026") khi đã có đủ tên; chưa có ngày thì tạm chỉ tên,
// có ngày thì thêm vào. Trùng thiệp khác mới thêm đuôi 4 ký tự. Chỉ đường dẫn do máy đặt (card.slugAuto) mới tự đổi theo —
// đường dẫn khách tự đặt và thiệp đã kích hoạt (tên + ngày đã chốt, link đã gửi khách) thì giữ nguyên.
// Thiệp đã từng phát hành: đường dẫn cũ giữ làm bí danh (301 sang đường dẫn mới) để link đã gửi không chết.
const AUTO_SLUG = /^thiep-[a-z0-9]{6}(-[a-z0-9]{4})?$/;
function autoSlugBase(card) {
  const d = card.data || {}, g = d.groom && d.groom.name, b = d.bride && d.bride.name;
  if (!g || !b) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date || '');
  const names = slugify(`${g} ${b}`).slice(0, 29).replace(/-+$/, '');
  return names ? names + (m ? `-${m[3]}-${m[2]}-${m[1]}` : '') : '';
}
function autoSlug(card) {
  if (!card || !card.userId) return;
  // đã kích hoạt: chỉ đổi MỘT lần cho thiệp còn mang đường dẫn tạm "thiep-…" (tên + ngày đã chốt nên sau đó không đổi nữa); link tạm vẫn chuyển hướng
  if (card.paid ? !AUTO_SLUG.test(card.slug) : !(card.slugAuto || AUTO_SLUG.test(card.slug))) return;
  const base = autoSlugBase(card);
  if (!base) return;
  // đã đúng tên + ngày (kể cả bản có đuôi chống trùng) → thôi, không đổi đuôi mỗi lần lưu
  if (card.slugAuto && (card.slug === base || (card.slug.startsWith(base + '-') && /^[a-z0-9]{4}$/.test(card.slug.slice(base.length + 1))))) return;
  const s = uniqueSlug(base, card.id);
  if (s !== card.slug) {
    card.oldSlugs = card.publishedAt || card.paid ? [...(card.oldSlugs || []).filter((x) => x !== s), card.slug].slice(-12) : [card.slug]; // bản nháp chưa ai có link: chỉ giữ đường dẫn liền trước
    card.slug = s;
  }
  card.slugAuto = true;
}
function uniqueSlug(wanted, exceptId) {
  let s = slugify(wanted) || 'thiep';
  if (s.length < 3) s += '-' + rid(4);
  const taken = (x) => slugTaken(x, exceptId);
  if (!taken(s)) return s;
  for (;;) { const t = `${s}-${rid(4)}`; if (!taken(t)) return t; }
}
const RESERVED = new Set(['api', 'admin', 'demo', 'uploads', 'card', 'css', 'js', 'led', 'video', 'so-tay', 'tham-gia', 'kiem-tra']);
// thiệp có sẵn còn mang đường dẫn tạm "thiep-…" (kể cả đã kích hoạt) mà đã đủ tên: đổi sang tên + ngày, link tạm giữ làm bí danh
store.onLoad(() => {
  let n = 0;
  db.cards.forEach((c) => { if (c.userId && AUTO_SLUG.test(c.slug)) { autoSlug(c); if (!AUTO_SLUG.test(c.slug)) n++; } });
  if (n) save();
});

// Từ 27/11 (v1.27): không còn dùng thử 7 ngày / khoá link. Chưa trả tiền = bản xem thử: link mở được mãi (gửi vợ/chồng, người nhà duyệt),
// thiệp luôn có nhãn "Bản xem thử", chưa có link tên riêng từng khách. Trả 99k = gửi khách thật: thiệp sạch + tên riêng từng khách.
function cardState(card) {
  return { paid: !!card.paid, trialEndsAt: null, expired: false, guestLimit: card.paid ? null : 0 };
}

function cardSummary(card) {
  const rs = db.rsvps.filter((r) => r.cardId === card.id);
  return {
    id: card.id, slug: card.slug, title: card.title, template: card.template, palette: card.palette,
    status: card.status, createdAt: card.createdAt, updatedAt: card.updatedAt, publishedAt: card.publishedAt || null,
    views: card.views || 0,
    guests: card.weddingId ? db.guests.filter((g) => g.weddingId === card.weddingId).length : 0,
    ownerId: card.userId, guest: !card.userId, // guest: thiệp nháp của khách chưa đăng nhập
    rsvpYes: rs.filter((r) => r.attending === 'yes').reduce((n, r) => n + r.count, 0),
    rsvpCount: rs.length,
    wishes: db.wishes.filter((w) => w.cardId === card.id).length,
    url: `${BASE_URL}/t/${card.slug}`,
    names: [card.data.groom.name, card.data.bride.name].filter(Boolean).join(' & '),
    date: card.data.date,
    cover: card.data.cover || card.data.photos.find(Boolean) || '',
    ...cardState(card),
    namesFrozen: Wd.namesFrozen(card), // đã kích hoạt: tên đôi + ngày cưới cố định
    led: { ...ledLib.state(card.led), prepaid: prepaid(card, 'led'), url: `${BASE_URL}/led/${card.slug}`, palette: card.led ? card.led.palette : null, effect: card.led ? card.led.effect : null },
    video: { ...videoLib.state(card.video), prepaid: prepaid(card, 'video'), url: `${BASE_URL}/video/${card.slug}`, template: card.video ? card.video.template : null, kind: card.video ? card.video.event.kind : null },
  };
}
function cardFull(card) {
  // chuẩn hoá khi trả về: thiệp lưu từ trước có đủ các trường mới (trang phục, hỏi đáp, hiệu ứng…)
  const d = cd.normalize(card.data);
  // thiệp chưa có ảnh nào: kèm bộ ảnh mẫu của mẫu đang chọn (trình sửa đang hiện các ảnh này; video TikTok cũng dùng)
  const demo = !d.cover && !d.photos.some(Boolean) && (templates[card.template] || {}).demo;
  const samplePhotos = demo ? [demo.cover, ...(demo.photos || [])].filter(Boolean).slice(0, 10) : undefined;
  return { ...cardSummary(card), data: d, ledConfig: card.led || null, videoConfig: card.video || null, samplePhotos };
}

function qrPay(amount, code) {
  const p = config.payment;
  return `https://img.vietqr.io/image/${p.bankBin}-${p.accountNo}-qr_only.png?amount=${amount}&addInfo=${encodeURIComponent(code)}&accountName=${encodeURIComponent(p.accountName)}`;
}
// Tiền khách đã chuyển cho đơn đang chờ mà chưa đủ (các lần chuyển thiếu, SePay ghi 'underpaid'): chuyển nốt phần còn lại là kích hoạt
const receivedFor = (o) => (o.status === 'pending' ? db.bankTxns.filter((x) => x.order === o.code && x.result === 'underpaid').reduce((n, x) => n + x.amount, 0) : 0);
function orderView(o) {
  const card = db.cards.find((c) => c.id === o.cardId);
  const product = o.product || 'card';
  const received = receivedFor(o), due = Math.max(0, o.amount - received);
  return {
    product, productName: product === 'multi' ? (o.items || []).map((k) => PART_NAME[k]).join(' + ').replace(/^./, (c) => c.toUpperCase()) : product === 'video' && card ? videoLib.videoName(card.video) : PRODUCTS[product].name,
    items: product === 'multi' ? o.items || [] : [product],
    code: o.code, amount: o.amount, coupon: o.coupon || null, status: o.status, claimedAt: o.claimedAt || null,
    createdAt: o.createdAt, paidAt: o.paidAt || null, paidVia: o.paidVia || null, bankNote: o.bankNote || null,
    // đã chuyển thiếu: báo khách số đã nhận + còn thiếu, mã QR theo phần còn thiếu (cùng nội dung chuyển khoản)
    ...(received ? { received, due } : {}),
    qr: qrPay(received ? due : o.amount, o.code),
    bank: { name: config.payment.bankName, accountNo: config.payment.accountNo, accountName: config.payment.accountName },
    card: card ? { id: card.id, title: card.title, names: [card.data.groom.name, card.data.bride.name].filter(Boolean).join(' & ') } : null,
  };
}

// Giới hạn tần suất theo IP (chống dò mật khẩu, spam lời chúc/RSVP).
// shared = true: bộ đếm nằm trong kho dữ liệu (db.limits) để mọi bản chạy trên Vercel đếm chung — bộ đếm trong bộ nhớ thì mỗi
// bản chạy đếm riêng và mất khi khởi động lại, gần như vô dụng với đăng nhập / mật khẩu quản trị. Chỉ dùng cho route ghi dữ liệu
// (POST…: đang giữ khoá kho nên đếm chính xác, và lần thử sai cũng được ghi lại khi trả lời). Chạy máy thường: đếm trong bộ nhớ.
const hits = new Map();
function rateLimit(key, max, windowMs, shared) {
  const now = Date.now();
  const tooMany = () => httpError(429, 'Bạn thao tác nhanh quá, thử lại sau ít phút nhé');
  if (shared && store.remote) {
    const L = db.limits || (db.limits = {});
    const k = require('crypto').createHash('sha1').update(key).digest('hex').slice(0, 20); // không lưu IP dạng đọc được
    const arr = (L[k] || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) { L[k] = arr; throw tooMany(); }
    arr.push(now);
    L[k] = arr;
    const keys = Object.keys(L);
    if (keys.length > 400) for (const x of keys) if (!L[x].some((t) => now - t < 36e5)) delete L[x]; // dọn bộ đếm đã nguội
    return save();
  }
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) throw tooMany();
  arr.push(now);
  hits.set(key, arr);
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 36e5)) hits.delete(k); }, 6e5).unref();

// ---------------- API: sổ tay cưới ----------------
require('./lib/planner-routes')({ route, needUser, rateLimit, cardSummary, BASE_URL });

// ---------------- API: tài khoản ----------------
// Tự tạo tài khoản bằng email + mật khẩu đã đóng: không xác minh được email và không có cách lấy lại mật khẩu.
// Tài khoản mới vào bằng Google / Facebook; tài khoản email cũ vẫn đăng nhập được (quản trị đặt lại mật khẩu giúp khi quên).
// Vẫn mở khi máy chủ chưa cấu hình Google lẫn Facebook (chạy thử trên máy) hoặc đặt ALLOW_EMAIL_SIGNUP=1.
const emailSignup = () => process.env.ALLOW_EMAIL_SIGNUP === '1' || !(google.enabled() || facebook.enabled());
route('POST', '/api/auth/register', async (req, res, ctx) => {
  if (!emailSignup()) throw httpError(403, 'Tạo tài khoản bằng email đã đóng — bạn bấm "Tiếp tục với Google" hoặc Facebook nhé');
  rateLimit('reg:' + ctx.ip, 10, 36e5, true);
  const b = await readJson(req);
  const user = auth.createUser(b);
  auth.startSession(res, user.id);
  const moved = claimGuestCards(req, res, user);
  json(res, 200, { user: auth.publicUser(user), moved: moved ? { from: [...moved.from], to: moved.to } : null });
});
route('POST', '/api/auth/login', async (req, res, ctx) => {
  rateLimit('login:' + ctx.ip, 20, 9e5, true);
  const b = await readJson(req);
  const user = auth.verifyLogin(b.email, b.password);
  auth.startSession(res, user.id);
  const moved = claimGuestCards(req, res, user);
  json(res, 200, { user: auth.publicUser(user), moved: moved ? { from: [...moved.from], to: moved.to } : null });
});
route('POST', '/api/auth/logout', async (req, res) => {
  auth.endSession(req, res);
  json(res, 200, { ok: true });
});
route('GET', '/api/me', async (req, res, ctx) => {
  if (ctx.admin || stats.isOwnerAccount(ctx.user)) stats.markOwner(req, res, BASE_URL.startsWith('https')); // máy của chủ web: không tính vào thống kê
  json(res, 200, { user: auth.publicUser(ctx.user) });
});

// ---------------- đăng nhập Google / Facebook ----------------
const GOOGLE_CB = BASE_URL + '/auth/google/callback';
const FACEBOOK_CB = BASE_URL + '/auth/facebook/callback';
const safeNext = (n) => (typeof n === 'string' && /^\/(?![\/\\])[^\s\\]*$/.test(n) ? n : '/thiep-cua-toi'); // chỉ đường dẫn trong trang: chặn //, /\, khoảng trắng / tab (trình duyệt hiểu thành trang ngoài) // không có trang đang dở → Thiệp của tôi
function redirect(res, to, cookiesToSet = []) {
  res.writeHead(302, { Location: to, 'Set-Cookie': cookiesToSet, 'Cache-Control': 'no-store' });
  res.end();
}
route('GET', '/auth/google', async (req, res, ctx) => {
  if (!google.enabled()) return redirect(res, '/dang-nhap?loi=' + encodeURIComponent('Chưa bật đăng nhập Google'));
  const state = google.newState();
  const val = encodeURIComponent(state + '|' + safeNext(ctx.query.get('next')));
  redirect(res, google.authUrl(state, GOOGLE_CB), [`gst=${val}; HttpOnly; Path=/auth; SameSite=Lax; Max-Age=600` + (BASE_URL.startsWith('https') ? '; Secure' : '')]);
});
route('GET', '/auth/google/callback', async (req, res, ctx) => {
  const clear = 'gst=; HttpOnly; Path=/auth; SameSite=Lax; Max-Age=0';
  const fail = (msg) => redirect(res, '/dang-nhap?loi=' + encodeURIComponent(msg), [clear]);
  const [state, next] = decodeURIComponent(cookies(req).gst || '').split('|');
  if (ctx.query.get('error')) return fail('Bạn đã huỷ đăng nhập Google');
  if (!state || state !== ctx.query.get('state')) return fail('Phiên đăng nhập Google không hợp lệ, thử lại nhé');
  try {
    rateLimit('google:' + ctx.ip, 30, 9e5);
    const g = await google.exchange(String(ctx.query.get('code') || ''), GOOGLE_CB);
    const user = auth.googleUser(g);
    auth.startSession(res, user.id, 'google');
    const moved = claimGuestCards(req, res, user);
    redirect(res, movedNext(safeNext(next), moved), [].concat(res.getHeader('Set-Cookie'), clear));
  } catch (e) {
    if (e.status === 500 || !e.status) console.error('Google login lỗi:', e);
    fail(e.status && e.status !== 500 ? e.message : 'Không đăng nhập được bằng Google, thử lại sau nhé');
  }
});

route('GET', '/auth/facebook', async (req, res, ctx) => {
  if (!facebook.enabled()) return redirect(res, '/dang-nhap?loi=' + encodeURIComponent('Chưa bật đăng nhập Facebook'));
  const state = facebook.newState();
  const val = encodeURIComponent(state + '|' + safeNext(ctx.query.get('next')));
  redirect(res, facebook.authUrl(state, FACEBOOK_CB), [`fst=${val}; HttpOnly; Path=/auth; SameSite=Lax; Max-Age=600` + (BASE_URL.startsWith('https') ? '; Secure' : '')]);
});
route('GET', '/auth/facebook/callback', async (req, res, ctx) => {
  const clear = 'fst=; HttpOnly; Path=/auth; SameSite=Lax; Max-Age=0';
  const fail = (msg) => redirect(res, '/dang-nhap?loi=' + encodeURIComponent(msg), [clear]);
  const [state, next] = decodeURIComponent(cookies(req).fst || '').split('|');
  if (ctx.query.get('error')) return fail('Bạn đã huỷ đăng nhập Facebook');
  if (!state || state !== ctx.query.get('state')) return fail('Phiên đăng nhập Facebook không hợp lệ, thử lại nhé');
  try {
    rateLimit('facebook:' + ctx.ip, 30, 9e5);
    const f = await facebook.exchange(String(ctx.query.get('code') || ''), FACEBOOK_CB);
    const user = auth.facebookUser(f);
    auth.startSession(res, user.id, 'facebook');
    const moved = claimGuestCards(req, res, user);
    redirect(res, movedNext(safeNext(next), moved), [].concat(res.getHeader('Set-Cookie'), clear));
  } catch (e) {
    if (e.status === 500 || !e.status) console.error('Facebook login lỗi:', e);
    fail(e.status && e.status !== 500 ? e.message : 'Không đăng nhập được bằng Facebook, thử lại sau nhé');
  }
});

// phiên bản đang chạy: "v1.1" theo package.json (mỗi lần đẩy bản mới tăng số sau dấu chấm) — hiện mờ ở góc dưới các trang (public/js/ver.js)
const APP_VERSION = 'v' + require('./package.json').version.replace(/\.0$/, '');
route('GET', '/api/version', async (req, res) => json(res, 200, { v: APP_VERSION }));
route('GET', '/api/meta', async (req, res) => {
  // giá, ngày dùng thử, liên hệ hỗ trợ… sửa trên trang quản trị nằm trong kho dữ liệu: bản chạy vừa khởi động (hoặc đã
  // lâu chưa nạp) phải nạp trước, nếu không khách thấy giá / liên hệ mặc định trong config.json. Kho lỗi thì dùng tạm bản đang có.
  await store.fresh(60000).catch((e) => console.error('meta:', e.message));
  json(res, 200, {
    brand: config.brand, tagline: config.tagline, price: cardPrice(), trialDays: config.trialDays,
    trialGuestLimit: config.trialGuestLimit, banks, templates: templateList(), templateGroups, baseUrl: BASE_URL, support: config.support, business: config.business || {},
    ledPrice: ledPrice(), led: ledLib.options(),
    videoPrice: videoPrice(), video: { ...videoLib.options(), samples: Object.fromEntries(videoLib.options().templates.filter((t) => t.photos).map((t) => [t.id, videoSamples(t)])) }, music: musicLib.options(),
    blobUpload: !!process.env.BLOB_READ_WRITE_TOKEN,
    googleLogin: google.enabled(), facebookLogin: facebook.enabled(), emailSignup: emailSignup(),
  });
}, { noDb: true });

// ---------------- thống kê truy cập ----------------
// Trang giới thiệu gửi về (public/js/site.js): p = đường dẫn, v = lượt đầu trong ngày của trình duyệt này, n = lần đầu ghé,
// r = nguồn tới, m = điện thoại; hoặc u = bấm "Dùng mẫu" (thiep:<mẫu> | video:<mẫu> | led:<màu>-<hiệu ứng>).
const TRACK_PAGES = { '/': 'Trang chủ', '/mau-thiep': 'Mẫu thiệp', '/video-dam-ngo': 'Màn hình dạm ngõ', '/slide-cuoi': 'Slide cưới', '/man-hinh-led-dam-cuoi': 'Màn hình LED', '/so-tay-cuoi': 'Sổ tay cưới', '/dang-nhap': 'Đăng nhập', '/goi-y': 'Gợi ý thiệp từ ảnh', '/video': 'Video báo hỷ' };
route('POST', '/api/t', async (req, res, ctx) => {
  try {
    if (stats.isBot(req) || stats.isOwner(req, ctx)) throw 0; // bot và máy của chủ web không tính
    rateLimit('t:' + ctx.ip, 240, 6e5);
    const b = JSON.parse((await readBody(req, 2000)).toString('utf8') || '{}');
    const items = [];
    if (typeof b.u === 'string') { if (/^(thiep|video|led):[\w-]{1,40}$/.test(b.u)) items.push(['use', b.u]); }
    else if (typeof b.p === 'string') {
      items.push(['pv', TRACK_PAGES[b.p.replace(/(.)\/$/, '$1')] || 'Trang khác']);
      if (b.v) {
        items.push(['visitor', 'all'], ['device', b.m ? 'Điện thoại' : 'Máy tính'], ['ref', stats.source(b.r, req)]);
        if (b.n) items.push(['visitor', 'new']);
      }
    }
    await stats.hit(items); // ghi xong mới trả lời: hàm serverless bị đóng băng ngay sau khi trả lời
  } catch (e) { /* thống kê hỏng không được ảnh hưởng tới khách */ }
  res.writeHead(204); res.end();
}, { noDb: true });
// lượt mở trang xem thử một mẫu (không tính ảnh xem trước nhúng ở trang chủ, không tính bot)
const demoView = (req, ctx, key) => (ctx.query.get('preview') === '1' || stats.isBot(req) || stats.isOwner(req, ctx) ? null : stats.hit([['view', key]]));

// Xoá sạch báo cáo truy cập (không hoàn tác) — phải gửi kèm confirm: 'XOÁ'
route('POST', '/api/admin/traffic/clear', async (req, res, ctx) => {
  needAdmin(ctx);
  const b = await readJson(req);
  if (b.confirm !== 'XOÁ') throw httpError(400, 'Gõ đúng chữ XOÁ để xoá báo cáo truy cập');
  const n = await stats.clear();
  adminLib.audit(ctx, 'Xoá báo cáo truy cập', `${n} dòng số liệu`);
  json(res, 200, { ok: true, cleared: n });
});
route('GET', '/api/admin/traffic', async (req, res, ctx) => {
  needAdmin(ctx);
  const days = Math.min(180, Math.max(7, parseInt(ctx.query.get('days'), 10) || 30));
  const rows = await stats.range(days);
  const t0 = Date.now() - (days - 1) * DAY;
  const series = Array.from({ length: days }, (_, i) => { const d = stats.today(t0 + i * DAY); return { date: d, day: d.slice(8) + '/' + d.slice(5, 7), visitors: 0, fresh: 0, pv: 0 }; });
  const byDay = Object.fromEntries(series.map((s) => [s.date, s]));
  const sums = { pv: {}, ref: {}, device: {}, view: {}, use: {} };
  rows.forEach((r) => {
    const s = byDay[r.day]; if (!s) return;
    if (r.kind === 'visitor') s[r.key === 'new' ? 'fresh' : 'visitors'] += r.n;
    else if (r.kind === 'pv') s.pv += r.n;
    if (sums[r.kind]) sums[r.kind][r.key] = (sums[r.kind][r.key] || 0) + r.n;
  });
  const top = (m) => Object.entries(m).map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);
  const vt = videoLib.options().templates, L = ledLib.options();
  const nameOf = (key) => {
    const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (kind === 'thiep') return templates[id] ? templates[id].name : id;
    if (kind === 'video') return (vt.find((t) => t.id === id) || {}).name || (id === 'chung' ? 'Chưa chọn mẫu' : id);
    const [p, e] = id.split('-');
    const pn = (L.palettes.find((x) => x.id === p) || {}).name, en = (L.effects.find((x) => x.id === e) || {}).name;
    return pn ? `${pn}${en ? ' · ' + en : ''}` : id === 'chung' ? 'Chưa chọn mẫu' : id;
  };
  const keys = new Set([...Object.keys(sums.view), ...Object.keys(sums.use)]);
  const tpls = [...keys].map((key) => ({ key, kind: key.split(':')[0], name: nameOf(key), views: sums.view[key] || 0, uses: sums.use[key] || 0 }))
    .sort((a, b) => b.views + b.uses * 3 - (a.views + a.uses * 3));
  const since = new Date(stats.today(t0) + 'T00:00:00+07:00').getTime();
  const sum = (k) => series.reduce((n, s) => n + s[k], 0);
  // tài khoản của chủ web không tính vào phễu (thiệp, đăng ký, phát hành, thanh toán)
  const mine = new Set(db.users.filter((u) => stats.isOwnerAccount(u)).map((u) => u.id));
  const cards = db.cards.filter((c) => c.createdAt >= since && !mine.has(c.userId));
  const paid = db.orders.filter((o) => o.status === 'paid' && o.paidAt >= since && !mine.has(o.userId));
  json(res, 200, {
    days, series,
    exclude: { device: stats.ownerDevice(req) || !!ctx.admin, accounts: stats.ownerList().filter((x) => !x.includes('@') || db.users.some((u) => String(u.email).toLowerCase() === x)), users: mine.size }, today: series[series.length - 1], yesterday: series[series.length - 2],
    totals: { visitors: sum('visitors'), fresh: sum('fresh'), pv: sum('pv') },
    pages: top(sums.pv), refs: top(sums.ref), devices: top(sums.device), templates: tpls,
    funnel: {
      visitors: sum('visitors'), views: Object.values(sums.view).reduce((a, b) => a + b, 0), uses: Object.values(sums.use).reduce((a, b) => a + b, 0),
      cards: cards.length, drafts: cards.filter((c) => !c.userId).length,
      signups: db.users.filter((u) => u.createdAt >= since && !mine.has(u.id)).length,
      published: db.cards.filter((c) => c.publishedAt && c.publishedAt >= since && !mine.has(c.userId)).length,
      paid: paid.length, revenue: paid.reduce((n, o) => n + o.amount, 0),
    },
  });
});

// ---------------- API: thiệp ----------------
route('GET', '/api/cards', async (req, res, ctx) => {
  const user = needUser(ctx);
  const w = Wd.ensure(user);
  // thiệp của mình + thiệp của các thành viên khác trong cùng đám cưới
  const list = db.cards.filter((c) => c.userId === user.id || c.weddingId === w.id).sort((a, b) => b.updatedAt - a.updatedAt).map(cardSummary);
  json(res, 200, { cards: list });
});

route('POST', '/api/cards', async (req, res, ctx) => {
  if (!ctx.user) return guestCard(req, res, ctx);
  const card = newCard(needUser(ctx), await readJson(req));
  json(res, 200, { card: cardFull(card) });
});
// Bấm "Tạo màn LED" / "Dùng mẫu" video: chuyển thẳng tới trình sửa (máy chủ chọn thiệp gần nhất, chưa có thì tạo),
// không ghé trang "Thiệp của tôi" rồi mới nhảy tiếp. Chưa đăng nhập thì đăng nhập xong quay lại đúng link này.
// /tao-led?palette=&effect=  → /sua-led/<thiệp>?palette=&effect=      /tao-video?mau=<mẫu> → /sua-video/<thiệp>?mau=<mẫu>
// tên + ngày trên link chỉ nhận khi bấm từ chính trang web (hoặc gõ thẳng link); link từ trang khác (Sec-Fetch-Site: cross-site /
// same-site) bỏ qua tên, vẫn mở trình sửa — kẻo một link độc đổi được tên thiệp của người đang đăng nhập
const ownNav = (req) => { const s = req.headers['sec-fetch-site']; return !s || s === 'same-origin' || s === 'none'; };
const nameQ = (ctx, req) => (req && !ownNav(req) ? { groom: '', bride: '', date: '' } : { groom: ctx.query.get('groom') || '', bride: ctx.query.get('bride') || '', date: ctx.query.get('date') || '' });
for (const [path, to, keep] of [['/tao-led', 'sua-led', ['palette', 'effect']], ['/tao-video', 'sua-video', ['mau']]]) {
  route('GET', path, async (req, res, ctx) => {
    const q = new URLSearchParams();
    keep.forEach((k) => { const v = String(ctx.query.get(k) || '').slice(0, 40); if (/^[\w-]+$/.test(v)) q.set(k, v); });
    const qs = q.toString() ? '?' + q : '';
    if (!ctx.user && to === 'sua-led') { // màn LED: khách chưa đăng nhập sửa + xem trước trên bản nháp; lấy link chiếu mới cần đăng nhập
      const card = ensureGuestCard(res, ctx, { keepTemplate: true, ...nameQ(ctx, req) });
      q.set('tao', '1');
      return redirect(res, `/${to}/${card.id}?${q}`, res.getHeader('Set-Cookie'));
    }
    if (!ctx.user) return redirect(res, '/dang-nhap?next=' + encodeURIComponent(path + qs));
    const user = ctx.user, w = Wd.ensure(user);
    const mine = db.cards.filter((c) => c.userId === user.id || c.weddingId === w.id).sort((a, b) => b.updatedAt - a.updatedAt);
    let card = mine[0] || newCard(user, { template: 'dodam' });
    // "Thử ngay" một mẫu LED khác khi màn LED đã mua (đã chốt mẫu) = mua thêm một màn LED: dùng thiệp có màn LED chưa mua,
    // không có thì tạo thiệp mới (tên, ngày lấy từ hồ sơ cưới) — kích hoạt riêng như mua món mới
    const lc = card.ledConfig;
    if (to === 'sua-led' && card.led && card.led.paid && q.get('palette') && lc && (lc.palette !== q.get('palette') || lc.effect !== q.get('effect'))) {
      card = mine.find((c) => c.userId === user.id && !(c.led && c.led.paid)) || newCard(user, { new: true, template: card.template, palette: card.palette, title: 'Màn LED ' + (mine.filter((c) => c.ledConfig).length + 1) });
    }
    fillNames(card, nameQ(ctx, req)); // tên đôi + ngày khách gõ lúc xem mẫu → ghi vào thiệp (thay tên cũ nếu chưa chốt)
    if (to === 'sua-led') q.set('tao', '1'); // trình sửa LED tự bật màn LED, khỏi bấm thêm nút "Tạo màn LED từ thiệp này"
    redirect(res, `/${to}/${card.id}?${q}`);
  });
}

// Mỗi tài khoản MỘT thiệp. "Dùng mẫu" khi đã có thiệp → đổi mẫu cho thiệp đó (chữ, ảnh giữ nguyên), không tạo thêm.
// Thiệp đã kích hoạt vẫn đổi mẫu được — kích hoạt chỉ chốt tên cô dâu chú rể + ngày cưới.
const userCard = (user) => db.cards.filter((c) => c.userId === user.id).sort((a, b) => b.updatedAt - a.updatedAt)[0];
const mineOf = (userId) => db.cards.filter((c) => c.userId === userId).sort((a, b) => (b.paid ? 1 : 0) - (a.paid ? 1 : 0) || b.updatedAt - a.updatedAt);
function setTemplate(card, tpl, palette) {
  if (!templates[tpl]) return;
  Object.assign(card, { template: tpl, palette: templates[tpl].palettes.find((p) => p.id === palette)?.id || templates[tpl].palettes[0].id, updatedAt: Date.now() });
  delete card.ledOnly;
}
// tên đôi + ngày cưới khách vừa gõ lúc xem mẫu (b.groom / b.bride / b.date) → ghi vào thiệp, thay tên cũ / tên lấy từ hồ sơ cưới
// (khách cố ý gõ tên này để dùng). Thiệp đã chốt (kích hoạt / qua ngày cưới) giữ nguyên. Đổi xong cập nhật luôn hồ sơ cưới.
function fillNames(card, b) {
  if (!card || !card.data || Wd.namesFrozen(card)) return;
  const d = card.data, g = str(b.groom, 40), br = str(b.bride, 40);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : '';
  let changed = false;
  if (g && d.groom.name !== g) { d.groom.name = g; changed = true; }
  if (br && d.bride.name !== br) { d.bride.name = br; changed = true; }
  if (date && d.date !== date) { const old = d.date; d.date = date; (d.events || []).forEach((e) => { if (!e.date || e.date === old) e.date = date; }); changed = true; }
  if (changed) { card.updatedAt = Date.now(); if (card.weddingId && card.userId) Wd.syncFromCard(card); }
}
function newCard(user, b = {}) {
  const tpl = templates[b.template] ? b.template : DEFAULT_TEMPLATE;
  const mine = mineOf(user.id), has = mine[0];
  // "Dùng mẫu": đổi mẫu thiệp chính (kể cả đã kích hoạt) rồi vào trình sửa luôn.
  // b.target = id thiệp của mình → đổi mẫu thiệp đó; b.new → tạo thêm một thiệp riêng (kích hoạt riêng, giá như thiệp đầu).
  if (has && !b.new) {
    if (b.target) {
      const t = mine.find((c) => c.id === b.target);
      if (!t) throw httpError(404, 'Không tìm thấy thiệp');
      if (b.template && templates[b.template]) setTemplate(t, tpl, b.palette);
      fillNames(t, b); save();
      return t;
    }
    // "Thử ngay" khi đã có thiệp: còn thiệp chưa kích hoạt → đổi mẫu thiệp đó (đang sửa dở, chữ / ảnh giữ nguyên);
    // thiệp nào cũng đã kích hoạt → coi như mua thêm: tạo thiệp mới bên dưới (tài khoản có 2 thiệp)
    const draft = mine.find((c) => !c.paid);
    if (draft) {
      if (b.template && templates[b.template]) setTemplate(draft, tpl, b.palette);
      fillNames(draft, b); save();
      return draft;
    }
  }
  if (mine.length >= 10) throw httpError(400, 'Mỗi tài khoản tối đa 10 thiệp');
  const now = Date.now();
  const w = Wd.ensure(user);
  const data = cd.defaults();
  // hồ sơ cưới (sổ tay): tên đôi, danh xưng, bố mẹ, ngày cưới; các lễ + tài khoản mừng cưới của thiệp đã lưu trước đó
  if (!Wd.prefill(data, w)) {
    data.events = [
      { name: 'Lễ Thành Hôn', date: w.date, time: '10:00', place: '', address: '', mapUrl: '' },
      { name: 'Tiệc Cưới', date: w.date, time: '18:00', place: '', address: '', mapUrl: '' },
    ];
  }
  const card = {
    id: rid(12), userId: user.id, weddingId: w.id, slug: uniqueSlug('thiep-' + rid(6)),
    title: str(b.title, 60) || `Thiệp ${mine.length + 1}`,
    // thiệp thêm dùng chung đồng hồ dùng thử với thiệp đầu (tạo thiệp mới không được thêm hạn dùng thử)
    ...(mine.length ? { trialFrom: Math.min(...mine.map((c) => c.trialFrom || c.publishedAt || c.createdAt)) } : {}),
    template: tpl, palette: templates[tpl].palettes.find((p) => p.id === b.palette)?.id || templates[tpl].palettes[0].id,
    status: 'draft', paid: false, views: 0, data, createdAt: now, updatedAt: now,
  };
  fillNames(card, b);
  db.cards.push(card);
  autoSlug(card); // sổ tay đã có tên + ngày: thiệp mới có ngay đường dẫn theo tên
  save();
  return card;
}

// Khách chưa đăng nhập bấm "Dùng mẫu": mỗi khách một thiệp nháp; chọn mẫu khác thì đổi mẫu trên chính thiệp đó (giữ chữ đã gõ)
async function guestCard(req, res, ctx) {
  const card = ensureGuestCard(res, ctx, await readJson(req));
  json(res, 200, { card: cardFull(card) });
}
// b.template: đổi mẫu thiệp của bản nháp sẵn có; b.keepTemplate: chỉ lấy bản nháp (mở trình sửa LED), không đổi mẫu thiệp
function ensureGuestCard(res, ctx, b = {}) {
  const tpl = templates[b.template] ? b.template : DEFAULT_TEMPLATE;
  const palette = templates[tpl].palettes.find((p) => p.id === b.palette)?.id || templates[tpl].palettes[0].id;
  const now = Date.now();
  let gid = ctx.guest;
  let card = gid && db.cards.find((c) => c.guestId === gid && !c.userId);
  if (card) { if (!b.keepTemplate && !card.paid) { Object.assign(card, { template: tpl, palette, updatedAt: now }); delete card.ledOnly; } }
  else {
    rateLimit('gcard:' + ctx.ip, 12, 36e5, true);
    // dọn thiệp nháp vô chủ đã quá hạn cookie
    const old = now - GUEST_DAYS * DAY;
    if (db.cards.some((c) => c.guestId && !c.userId && c.updatedAt < old)) db.cards = db.cards.filter((c) => !(c.guestId && !c.userId && c.updatedAt < old));
    gid = gid || require('crypto').randomBytes(16).toString('hex');
    const data = cd.defaults();
    data.events = [
      { name: 'Lễ Thành Hôn', date: '', time: '10:00', place: '', address: '', mapUrl: '' },
      { name: 'Tiệc Cưới', date: '', time: '18:00', place: '', address: '', mapUrl: '' },
    ];
    card = {
      id: rid(12), userId: null, guestId: gid, weddingId: null, slug: uniqueSlug('thiep-' + rid(6)), title: 'Thiệp 1',
      template: tpl, palette, status: 'draft', paid: false, views: 0, data, createdAt: now, updatedAt: now,
    };
    if (b.keepTemplate) card.ledOnly = true; // vào từ màn LED: bấm "Dùng mẫu" thiệp sau đó thì bỏ dấu này
    db.cards.push(card);
  }
  fillNames(card, b);
  save();
  res.setHeader('Set-Cookie', guestCookie(gid, GUEST_DAYS * 86400));
  return card;
}

route('GET', '/api/cards/:id', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id, { guest: true });
  json(res, 200, { card: cardFull(card) });
});

route('PUT', '/api/cards/:id', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id, { guest: true });
  const b = await readJson(req);
  // trả tiền là chốt: thiệp đã kích hoạt giữ nguyên tên đôi + ngày cưới (Wd.keepFrozen) và mẫu (kiểm tra bên dưới); màn LED / video đã chốt không sửa gì nữa
  if (b.led && isFinal(card.led) && !ctx.admin) throw httpError(409, LOCKED.led);
  if (b.video && isFinal(card.video)) throw httpError(409, LOCKED.video);
  if (!ctx.user) {
    if (b.slug !== undefined || b.video) needUser(ctx); // đường dẫn riêng, video: cần tài khoản (màn LED: nháp xem trước được, lấy link chiếu mới cần đăng nhập)
    rateLimit('gsave:' + ctx.ip, 600, 36e5);
    if (b.data) { // khách chưa đăng nhập không tải tệp lên được → không nhận link ảnh / nhạc gửi kèm
      const cur = new Set([card.data.cover, card.data.music, ...card.data.photos].filter(Boolean).map((u) => String(u).split('#')[0]));
      const ok = (u) => !u || cur.has(String(u).split('#')[0]) || /^\/music\/[\w-]+\.mp3$/.test(u); // nhạc mẫu: ai cũng chọn được
      if (!ok(b.data.cover) || !ok(b.data.music) || (Array.isArray(b.data.photos) && !b.data.photos.every(ok))) needUser(ctx);
    }
  }
  if (b.title !== undefined) card.title = str(b.title, 60) || card.title;
  if (b.template && templates[b.template]) {
    if (b.template !== card.template) card.palette = templates[b.template].palettes[0].id;
    card.template = b.template;
  }
  if (b.template || b.palette) delete card.ledOnly; // khách đã làm cả thiệp trên bản nháp này
  if (!templates[card.template]) card.template = DEFAULT_TEMPLATE;
  if (b.palette && templates[card.template].palettes.some((p) => p.id === b.palette)) card.palette = b.palette;
  if (b.slug !== undefined && slugify(b.slug) !== card.slug) {
    needCardOwner(ctx, card, 'đổi đường dẫn thiệp');
    const s = slugify(b.slug);
    if (s.length < 3) throw httpError(400, 'Đường dẫn cần ít nhất 3 ký tự (a-z, 0-9)');
    if (slugTaken(s, card.id)) throw httpError(409, 'Đường dẫn này đã có người dùng');
    card.oldSlugs = [...(card.oldSlugs || []).filter((x) => x !== s), card.slug].slice(-12); // link đã gửi vẫn mở được
    card.slug = s;
    delete card.slugAuto; // khách tự đặt: từ nay không tự đổi theo tên + ngày nữa
  }
  if (b.data) { fixNames(card, false); card.data = Wd.keepFrozen(card, cd.normalize(b.data)); Wd.syncFromCard(card); } // đã kích hoạt: tên đôi + ngày cưới giữ nguyên // màn LED kích hoạt từ trước: cố định tên trước khi đổi
  if (b.data && b.slug === undefined && card.userId) autoSlug(card); // thiệp nháp của khách chưa đăng nhập: giữ nguyên
  if (b.led) { card.led = ledLib.normalize(b.led, card.led, { admin: ctx.admin }); unlockPrepaid(card, 'led'); }
  // quản trị viên sửa giúp màn LED đã chốt: sửa bản chụp lúc chốt (tên, ngày, lời cảm ơn…), thiệp của khách giữ nguyên
  if (b.snap && ctx.admin && isFinal(card.led)) {
    const s = cd.normalize(b.snap);
    if (!(s.groom.name && s.bride.name)) throw httpError(400, 'Cần đủ tên cô dâu chú rể');
    card.led.snap = s; card.led.names = { groom: s.groom.name, bride: s.bride.name };
    adminLib.audit(ctx, 'Sửa màn LED đã chốt', card.slug, `${s.groom.name} & ${s.bride.name}`);
  } // tạo màn LED (chưa kích hoạt: chỉ xem trước; đã trả trước: kích hoạt luôn)
  if (b.video) {
    const nv = videoLib.normalize(b.video, card.video);
    // video đã kích hoạt: tên đôi cố định — không được bỏ chỗ hiện tên ({chu_re} / {co_dau}) để gõ tên khác vào
    if (card.video && card.video.paid) {
      const cnt = (v, k) => v.scenes.reduce((n, s) => n + s.lines.reduce((m, l) => m + l.text.split(k).length - 1, 0), 0);
      if (['{chu_re}', '{co_dau}'].some((k) => cnt(nv, k) < Math.min(1, cnt(card.video, k)))) throw httpError(409, 'Video đã kích hoạt nên tên cô dâu chú rể cố định — không xoá hay thay được dòng tên. Bấm Hoàn tác để lấy lại nhé.');
    }
    card.video = nv; unlockPrepaid(card, 'video');
  }
  card.updatedAt = Date.now();
  if (b.data || b.template || b.palette) DRAFTS.delete(card.id);
  save();
  json(res, 200, { card: cardFull(card) });
});

// Bản nháp để xem trước (trình sửa thiệp chỉ lưu khi bấm "Lưu"): giữ trong bộ nhớ, KHÔNG ghi vào thiệp.
// Khung xem trước của chủ thiệp (/t/:slug?preview=1&draft=1) vẽ theo bản nháp; bấm Lưu (PUT dữ liệu) thì bỏ bản nháp.
const DRAFTS = new Map(); // card.id → { data, template, palette, title, at }
route('POST', '/api/cards/:id/draft', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id, { guest: true });
  rateLimit('draft:' + ctx.ip, 3000, 36e5);
  const b = await readJson(req);
  let template = templates[b.template] ? b.template : card.template;
  if (!templates[template]) template = DEFAULT_TEMPLATE;
  let palette = template !== card.template ? templates[template].palettes[0].id : card.palette;
  if (b.palette && templates[template].palettes.some((p) => p.id === b.palette)) palette = b.palette;
  const d = { data: b.data ? cd.normalize(b.data) : card.data, template, palette, title: b.title !== undefined ? str(b.title, 60) || card.title : card.title, at: Date.now() };
  DRAFTS.set(card.id, d);
  if (DRAFTS.size > 500) { const old = Date.now() - 6 * 36e5; for (const [k, v] of DRAFTS) if (v.at < old) DRAFTS.delete(k); }
  // b.render: trả luôn trang thiệp dựng theo bản nháp (khung xem trước rơi vào máy chủ không có bản nháp — trình sửa ghi thẳng vào khung)
  let page;
  if (b.render) {
    const view = { ...card, data: d.data, template: d.template, palette: d.palette, title: d.title };
    const wishes = db.wishes.filter((w) => w.cardId === card.id && !w.hidden).sort((a, c) => c.createdAt - a.createdAt).slice(0, 200);
    page = renderCard(view, { guest: null, wishes, preview: true, edit: !!b.edit, trial: !cardState(card).paid, baseUrl: BASE_URL });
  }
  json(res, 200, { card: { ...cardFull(card), template: d.template, palette: d.palette, title: d.title }, html: page });
});

route('POST', '/api/cards/:id/publish', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const b = await readJson(req);
  if (b.publish === false) { needCardOwner(ctx, card, 'tạm ẩn thiệp'); card.status = 'draft'; }
  else {
    if (!card.data.groom.name || !card.data.bride.name || !card.data.date) throw httpError(400, 'Cần điền tên cô dâu, chú rể và ngày cưới trước khi phát hành');
    autoSlug(card); // trước khi có link gửi đi: đường dẫn theo tên + ngày cưới
    card.status = 'published';
    if (!card.publishedAt) card.publishedAt = Date.now();
  }
  card.updatedAt = Date.now();
  save();
  json(res, 200, { card: cardSummary(card) });
});

route('POST', '/api/cards/:id/duplicate', async (req, res, ctx) => {
  ownedCard(ctx, ctx.params.id);
  // mỗi tài khoản một thiệp: muốn mẫu khác thì đổi mẫu ngay trong trình sửa
  throw httpError(400, 'Mỗi tài khoản chỉ có một thiệp — muốn mẫu khác thì đổi mẫu ngay trong trình sửa');
});

route('DELETE', '/api/cards/:id', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  needCardOwner(ctx, card, 'xoá thiệp');
  // đã trả tiền (thiệp / màn LED / slide) thì không cho xoá: giữ link khách đã nhận và món đã mua
  if (PART_KEYS.some((k) => partPaid(card, k))) throw httpError(400, 'Thiệp đã kích hoạt nên không xoá được');
  const keep = (x) => x.cardId !== card.id;
  db.cards = db.cards.filter((c) => c.id !== card.id);
  // khách mời thuộc đám cưới (sổ tay) nên giữ lại; chỉ xoá phản hồi gắn riêng với thiệp này
  db.rsvps = db.rsvps.filter(keep);
  db.wishes = db.wishes.filter(keep);
  save();
  json(res, 200, { ok: true });
});

// ---------------- API: khách mời ----------------
// Khách mời thuộc đám cưới; mỗi thiệp tạo link riêng cho từng khách trong danh sách chung.
// Thiệp chưa kích hoạt: chỉ N khách đầu có link mang tên riêng.
route('GET', '/api/cards/:id/guests', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const guests = Gs.list(card.weddingId).map((g) => ({
    ...g, url: `${BASE_URL}/t/${card.slug}/${g.code}`, locked: !Gs.personalAllowed(card, g),
  }));
  json(res, 200, { guests, limit: cardState(card).guestLimit });
});

route('POST', '/api/cards/:id/guests', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const b = await readJson(req, 1e6);
  const added = Gs.addNames(card.weddingId, b.names, { side: ['trai', 'gai'].includes(b.side) ? b.side : '', invited: true });
  json(res, 200, { added: added.length });
});

route('DELETE', '/api/guests/:gid', async (req, res, ctx) => {
  const g = db.guests.find((x) => x.id === ctx.params.gid);
  if (!g) throw httpError(404, 'Không tìm thấy khách');
  const wd = Wd.get(g.weddingId);
  if (!Wd.isMember(wd, needUser(ctx))) throw httpError(404, 'Không tìm thấy khách');
  // khách đã mở link riêng rồi mới bị xoá: suất dùng thử đó coi như đã dùng (xoá 20 khách đầu để mời tiếp 20 khách khác thì không được)
  if (g.opens > 0 && wd) wd.trialBurned = (wd.trialBurned || 0) + 1;
  db.guests.splice(db.guests.indexOf(g), 1);
  save();
  json(res, 200, { ok: true });
});

// ---------------- API: phản hồi ----------------
route('GET', '/api/cards/:id/responses', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const rsvps = db.rsvps.filter((r) => r.cardId === card.id).sort((a, b) => b.createdAt - a.createdAt);
  const wishes = db.wishes.filter((w) => w.cardId === card.id).sort((a, b) => b.createdAt - a.createdAt);
  json(res, 200, { rsvps, wishes });
});

route('GET', '/api/cards/:id/rsvps.csv', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const q = (v) => `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v ?? '')).replace(/"/g, '""')}"`; // chữ bắt đầu = + - @ (khách gõ) → thêm ' để Excel không chạy như công thức
  const rows = [['Thời gian', 'Tên', 'Tham dự', 'Số người', 'Khách nhà', 'Nhắn gửi'].map(q).join(',')];
  db.rsvps.filter((r) => r.cardId === card.id).forEach((r) => {
    rows.push([new Date(r.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), r.name, r.attending === 'yes' ? 'Có' : 'Không', r.count, r.side === 'gai' ? 'Gái' : 'Trai', r.note].map(q).join(','));
  });
  send(res, 200, '﻿' + rows.join('\r\n'), {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="xac-nhan-${card.slug}.csv"`,
  });
});

route('POST', '/api/wishes/:wid/toggle', async (req, res, ctx) => {
  const w = db.wishes.find((x) => x.id === ctx.params.wid);
  if (!w) throw httpError(404, 'Không tìm thấy');
  ownedCard(ctx, w.cardId);
  w.hidden = !w.hidden;
  save();
  json(res, 200, { hidden: w.hidden });
});

// ---------------- API: đọc link Google Maps (link rút gọn → toạ độ + tên địa điểm) ----------------
// GET (không giữ khoá dữ liệu trong lúc chờ Google trả lời)
route('GET', '/api/maplink', async (req, res, ctx) => {
  if (!ctx.user && !(ctx.guest && db.cards.some((c) => c.guestId === ctx.guest && !c.userId))) needUser(ctx);
  rateLimit('map:' + (ctx.user ? ctx.user.id : ctx.ip), ctx.user ? 60 : 20, 36e5);
  const url = String(ctx.query.get('url') || '').trim().slice(0, 500);
  if (!maplink.isMaps(url)) throw httpError(400, 'Đây không phải link Google Maps');
  const r = await maplink.resolve(url) || {};
  const pin = r.lat != null ? `${r.lat},${r.lng}` : r.query ? 'q:' + r.query : '';
  console.log('maplink', JSON.stringify({ pin, name: r.name, chain: r.chain }));
  // chain: các bước chuyển hướng (để xem link được đọc ra sao khi bản đồ chưa đúng chỗ)
  json(res, 200, { pin, exact: r.lat != null, name: r.name || '', chain: r.chain || [] });
});

// ---------------- API: tải ảnh / nhạc ----------------
// video clip ngắn cho slide cưới (MP4 / WebM / MOV, tối đa 60MB — bản chạy thật gửi thẳng lên kho Blob, không qua máy chủ)
const UPLOAD_TYPES = { 'image/jpeg': ['.jpg', 6e6], 'image/png': ['.png', 6e6], 'image/webp': ['.webp', 6e6], 'audio/mpeg': ['.mp3', 12e6], 'video/mp4': ['.mp4', 60e6], 'video/webm': ['.webm', 60e6], 'video/quicktime': ['.mov', 60e6] };
// chữ ký đầu tệp theo loại (chặn đổi tên / giả Content-Type để đẩy tệp lạ lên kho công khai)
function magicOk(type, b) {
  const hex = b.subarray(0, 12).toString('hex'), ascii = b.subarray(0, 12).toString('latin1');
  if (type === 'image/jpeg') return hex.startsWith('ffd8ff');
  if (type === 'image/png') return hex.startsWith('89504e47');
  if (type === 'image/webp') return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
  if (type === 'audio/mpeg') return ascii.startsWith('ID3') || /^fff[2-b]/.test(hex);
  if (/^video\/(mp4|quicktime)$/.test(type)) return /^(ftyp|moov|mdat|wide|free|skip)$/.test(ascii.slice(4, 8)); // MOV cũ có thể mở đầu bằng wide / mdat
  if (type === 'video/webm') return hex.startsWith('1a45dfa3');
  return false;
}
// giới hạn mỗi tài khoản: 200 tệp / giờ, 600 tệp / ngày, video 40 / ngày (kho tệp công khai tốn tiền theo dung lượng)
function uploadQuota(userId, clip) {
  rateLimit('up:' + userId, 200, 36e5);
  rateLimit('upd:' + userId, 600, 864e5, true);
  if (clip) rateLimit('upv:' + userId, 40, 864e5, true);
}
route('POST', '/api/upload', async (req, res, ctx) => {
  const user = needUser(ctx);
  const type = String(req.headers['content-type'] || '').split(';')[0].trim();
  const t = UPLOAD_TYPES[type];
  if (!t) throw httpError(415, 'Chỉ nhận ảnh JPG/PNG/WEBP, nhạc MP3 hoặc video MP4/MOV');
  uploadQuota(user.id, /^video\//.test(type));
  const buf = await readBody(req, t[1]);
  ctx.tm.mark('body');
  if (!buf.length) throw httpError(400, 'Tệp rỗng');
  if (!magicOk(type, buf)) throw httpError(415, 'Tệp không đúng định dạng ảnh / nhạc / video'); // đọc mấy byte đầu: không tin mỗi Content-Type
  const name = `${user.id}-${rid(10)}${t[0]}`;
  let url;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    // Vercel Blob: ổ đĩa serverless không giữ được tệp, nên lưu lên kho Blob (trả về link https)
    const { put } = require('@vercel/blob');
    url = (await put(`uploads/${name}`, buf, { access: 'public', contentType: type, addRandomSuffix: false })).url;
    ctx.tm.mark('blob');
  } else {
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    url = `/uploads/${name}`;
  }
  res.setHeader('Server-Timing', ctx.tm.header());
  ctx.tm.log('upload', { bytes: buf.length, type });
  json(res, 200, { url });
});

// Ảnh gửi thẳng từ trình duyệt lên Vercel Blob (không đi qua hàm máy chủ): máy chủ chỉ cấp vé.
// Tên tệp bắt buộc bắt đầu bằng mã người dùng để biết ảnh của ai (dùng khi xoá ảnh bỏ dở).
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CLIP_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
route('POST', '/api/upload/blob', async (req, res, ctx) => {
  const user = needUser(ctx);
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw httpError(501, 'Chưa cấu hình kho lưu trữ');
  const body = await readJson(req);
  if (!body || body.type !== 'blob.generate-client-token') throw httpError(400, 'Yêu cầu không hợp lệ');
  const { handleUpload } = require('@vercel/blob/client');
  const out = await handleUpload({
    body, request: req,
    onBeforeGenerateToken: async (pathname) => {
      if (!new RegExp(`^uploads/${user.id}-[\\w-]+\\.(webp|jpg|png|mp4|webm|mov)$`).test(pathname)) throw httpError(400, 'Tên tệp không hợp lệ');
      const clip = /\.(mp4|webm|mov)$/.test(pathname);
      uploadQuota(user.id, clip);
      return { allowedContentTypes: clip ? CLIP_TYPES : IMG_TYPES, maximumSizeInBytes: clip ? 60e6 : 6e6, addRandomSuffix: true };
    },
  });
  res.setHeader('Server-Timing', ctx.tm.header());
  ctx.tm.log('upload-token');
  json(res, 200, out);
});

// Ảnh vừa tải lên nhưng người dùng bỏ (đóng bảng căn chỉnh) → xoá khỏi kho. Chỉ xoá ảnh của chính mình
// và chỉ khi chưa thiệp nào của họ dùng tới.
route('POST', '/api/upload/discard', async (req, res, ctx) => {
  const user = needUser(ctx);
  const { url } = await readJson(req);
  const u = String(url || '');
  const local = /^\/uploads\/([\w-]+)\.(webp|jpg|png)$/.exec(u);
  const blob = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/uploads\/([\w-]+)\.(webp|jpg|png)$/i.exec(u);
  const m = local || blob;
  if (!m || !m[1].startsWith(user.id + '-')) throw httpError(400, 'Ảnh không hợp lệ');
  const used = db.cards.some((c) => JSON.stringify(c.data || {}).includes(u) || JSON.stringify(c.video || {}).includes(u));
  if (!used) {
    if (local) fs.rmSync(path.join(UPLOAD_DIR, path.basename(u)), { force: true });
    else if (process.env.BLOB_READ_WRITE_TOKEN) { try { await require('@vercel/blob').del(u); } catch (e) { console.warn('Không xoá được ảnh bỏ dở:', e.message); } }
  }
  json(res, 200, { ok: true, removed: !used });
});

// ---------------- API: thanh toán ----------------
route('POST', '/api/cards/:id/order', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  const b = await readJson(req);
  // màn thanh toán chung gửi b.items (các món khách tick); cách cũ gửi b.product
  let product = PRODUCTS[b.product] && b.product !== 'multi' && !PRODUCTS[b.product].legacy ? b.product : 'card', items = null;
  if (Array.isArray(b.items)) ({ product, items } = pickProduct(card, b.items.map(String)));
  const P = PRODUCTS[product];
  if (product === 'led' || product === 'video') { if (partPaid(card, product)) throw httpError(400, `${P.name} này đã được kích hoạt`); }
  else if (product !== 'multi') {
    const target = P.sub(card);
    if (!target) throw httpError(400, `Hãy tạo ${P.name.toLowerCase()} trước`);
    if (target.paid) throw httpError(400, `${P.name} này đã được kích hoạt`);
  }
  // trả tiền là chốt tên cô dâu chú rể + ngày cưới (màn LED / video: chốt hẳn) → phải có đủ trước khi kích hoạt
  if (!card.data.groom.name || !card.data.bride.name || !card.data.date) throw httpError(400, 'Điền tên cô dâu, chú rể và ngày cưới trước khi kích hoạt nhé — kích hoạt là chốt, sau đó không đổi được nữa.');
  const key = (x) => (x || []).slice().sort().join(',');
  const isThis = (o) => o.cardId === card.id && (o.product || 'card') === product && o.status === 'pending' && (product !== 'multi' || key(o.items) === key(items));
  let order = db.orders.find(isThis);
  if (!order) {
    order = { id: rid(12), code: P.prefix + rid(6).toUpperCase(), product, cardId: card.id, userId: card.userId, status: 'pending', createdAt: Date.now() };
    if (product === 'multi') order.items = items;
    order.amount = P.price(card, order);
    db.orders.push(order);
  }
  if (product === 'multi') { order.amount = P.price(card, order); delete order.coupon; delete order.discount; } // gói tự chọn: không áp mã giảm giá
  // mã giảm giá (lib/discounts.js): b.coupon = mã mới ('' = bỏ mã); không gửi thì giữ mã đã áp, mã hết hạn/hết lượt thì tự bỏ
  const code = b.coupon !== undefined ? discounts.norm(b.coupon) : order.coupon || '';
  let d = null;
  if (code) {
    // nhập mã mới: giới hạn số lần thử (chống dò mã, nhất là mã giảm 100%)
    if (b.coupon !== undefined) rateLimit('coupon:' + ((ctx.user && ctx.user.id) || ctx.ip), 20, 36e5, true);
    try { d = discounts.check(code, product, order.id); } catch (e) { if (b.coupon !== undefined) throw e; }
  }
  if (product !== 'multi' && (d || b.coupon !== undefined || order.coupon)) {
    const price = P.price(card), off = d ? discounts.offFor(d, price) : 0;
    order.amount = price - off;
    if (d) { order.coupon = d.code; order.discount = off; } else { delete order.coupon; delete order.discount; }
  }
  // giá đã hạ sau khi tạo đơn (đổi giá trong config.json): đơn đang chờ theo giá mới. Chỉ hạ, không nâng giá đơn khách đã thấy
  // (khách lỡ chuyển theo QR cũ giá cao hơn vẫn được kích hoạt: SePay nhận khi số tiền ≥ giá đơn).
  if (!d && !order.coupon && product !== 'multi') { const now = P.price(card); if (now < order.amount) order.amount = now; }
  // đơn chờ cũ còn ưu đãi khách mới (đã bỏ 21/12): về giá thường, trừ khi đã có mã giảm giá hoặc đã nhận tiền thiếu
  if (order.firstOff) { if (!order.coupon && !receivedFor(order)) order.amount = P.price(card, order); delete order.firstOff; }
  // mã giảm hết 100% → không cần chuyển khoản: khách thấy giá 0đ, bấm "Xác nhận kích hoạt" (b.confirm) mới kích hoạt
  if (order.amount <= 0 && d && b.confirm === true) { markPaid(order, 'coupon'); notifyOrder(res, 'paid', order); }
  // đã chuyển thiếu trước đó mà giá đơn nay hạ (đổi giá, áp mã) xuống còn ≤ số đã nhận → đủ tiền, kích hoạt luôn
  else if (order.status === 'pending' && receivedFor(order) > 0 && receivedFor(order) >= order.amount) { markPaid(order, 'sepay'); notifyOrder(res, 'paid', order); }
  save();
  json(res, 200, { order: orderView(order) });
});

// Chủ thiệp xem trạng thái đơn (cửa sổ thanh toán hỏi lại vài giây một lần để biết tiền đã về)
route('GET', '/api/orders/:code', async (req, res, ctx) => {
  const o = db.orders.find((x) => x.code === ctx.params.code);
  if (!o) throw httpError(404, 'Không tìm thấy đơn');
  ownedCard(ctx, o.cardId, { guest: true });
  json(res, 200, { order: orderView(o) });
});

// Bấm "Đặt hàng" ở màn thanh toán: đơn mới vào mục "Chờ thanh toán" của trang Đơn hàng
// (đơn chỉ mở màn thanh toán xem giá rồi thôi thì không hiện ở đó)
route('POST', '/api/orders/:code/place', async (req, res, ctx) => {
  const o = db.orders.find((x) => x.code === ctx.params.code);
  if (!o) throw httpError(404, 'Không tìm thấy đơn');
  ownedCard(ctx, o.cardId, { guest: true });
  if (o.status === 'pending' && !o.placedAt) { o.placedAt = Date.now(); save(); }
  json(res, 200, { order: orderView(o) });
});

// Trang "Đơn hàng của tôi" (kiểu Shopee): đơn đã thanh toán + đơn đã đặt mà chưa trả xong.
// Đơn chờ mà các món nay đều đã kích hoạt bằng đơn khác thì bỏ qua.
route('GET', '/api/my-orders', async (req, res, ctx) => {
  const user = needUser(ctx);
  const mine = new Set(db.cards.filter((c) => c.userId === user.id).map((c) => c.id));
  const list = db.orders.filter((o) => {
    if (o.userId !== user.id && !mine.has(o.cardId)) return false;
    if (o.status === 'paid') return true;
    if (o.status !== 'pending' || !(o.placedAt || o.claimedAt || receivedFor(o))) return false;
    const card = db.cards.find((c) => c.id === o.cardId);
    if (!card) return false;
    const items = (o.product || 'card') === 'multi' ? o.items || [] : [o.product || 'card'];
    return items.some((k) => PARTS.some(([x]) => x === k) && !partPaid(card, k));
  }).sort((a, b) => (b.paidAt || b.placedAt || b.createdAt) - (a.paidAt || a.placedAt || a.createdAt)).map((o) => {
    const v = orderView(o), card = db.cards.find((c) => c.id === o.cardId);
    return { code: v.code, product: v.product, productName: v.productName, items: v.items, amount: v.amount, status: v.status, claimedAt: v.claimedAt,
      createdAt: v.createdAt, placedAt: o.placedAt || null, paidAt: v.paidAt, received: v.received || 0, due: v.due || 0, card: v.card,
      cover: card ? (card.data.cover || card.data.photos.find(Boolean) ? String(card.data.cover || card.data.photos.find(Boolean)).split('#')[0] : `/demo/cover-${card.template}-${card.palette}.jpg`) : null };
  });
  json(res, 200, { orders: list });
});

// Chủ thiệp báo "Tôi đã chuyển khoản"
route('POST', '/api/orders/:code/claim', async (req, res, ctx) => {
  rateLimit('claim:' + ctx.ip, 10, 36e5, true);
  const o = db.orders.find((x) => x.code === ctx.params.code);
  if (!o) throw httpError(404, 'Không tìm thấy đơn');
  ownedCard(ctx, o.cardId, { guest: true });
  if (o.status === 'pending') {
    const last = o.claimPushAt || 0;
    o.claimedAt = Date.now();
    if (o.claimedAt - last > 30 * 6e4) { o.claimPushAt = o.claimedAt; notifyOrder(res, 'claim', o); } // khách bấm nhiều lần: 30 phút báo một lần
    save();
  }
  json(res, 200, { order: orderView(o) });
});

// Kích hoạt sản phẩm của đơn — dùng chung cho quản trị viên bấm tay và SePay báo tiền về
// Số phải trả lúc tiền về: mã giảm giá đã hết lượt (đơn khác dùng trước) → về giá đầy đủ
// (khách tạo nhiều đơn chờ cùng giữ một mã 1 lượt thì chỉ đơn trả trước được giảm; ưu đãi khách mới đã bỏ nên đơn cũ còn firstOff cũng về giá đầy đủ)
function dueNow(o) {
  let due = o.amount;
  // mã đã kiểm lúc đặt đơn: hết hạn trong lúc khách đang chuyển khoản vẫn giữ giá đã báo; chỉ thu lại khi mã bị tắt / hết lượt (dùng ở đơn khác)
  if (o.coupon && o.discount) { try { discounts.check(o.coupon, o.product, o.id); } catch (e) { if (!/hết hạn/.test(e.message || '')) due += o.discount; } }
  if (o.firstOff) due += o.firstOff;
  return due;
}
// Tài khoản nhận tiền còn nhận cả tiền riêng của chủ web. Tiền không có mã đơn chỉ coi là của web khi đúng bằng giá bán
// hoặc đúng số tiền một đơn đang chờ (khách quên ghi mã); còn lại không báo, không hiện ở trang Thông báo.
const looksLikeOurs = (amount) => PART_KEYS.some((k) => partPrice(k) === amount) || db.orders.some((o) => o.status === 'pending' && dueNow(o) === amount);
function markPaid(o, via) {
  o.status = 'paid';
  o.paidAt = Date.now();
  o.paidVia = via;
  const card = db.cards.find((c) => c.id === o.cardId);
  if (card) {
    for (const k of o.product === 'multi' ? o.items || [] : o.product === 'combo' ? PART_KEYS : [o.product || 'card']) activatePart(card, k, o.paidAt);
    fixNames(card);
  }
  closeCovered(o);
}

// một món: thiệp (chỉ thiệp này), màn LED / slide (đã tạo thì kích hoạt, chưa tạo thì ghi đã trả — tạo ra là tự mở)
function activatePart(card, k, at) {
  if (k === 'card') return payCard(card, at);
  const t = card[k];
  if (t) { if (!t.paid) { t.paid = true; t.paidAt = at; } } else card.prepaid = { ...(card.prepaid || {}), [k]: true };
}
function productPaid(o) {
  const card = db.cards.find((c) => c.id === o.cardId);
  if (!card) return false;
  if (o.product === 'multi') return (o.items || []).every((k) => partPaid(card, k));
  if (o.product === 'led' || o.product === 'video') return partPaid(card, o.product);
  const target = PRODUCTS[o.product || 'card'].sub(card);
  return !!(target && target.paid);
}
// Đơn đang chờ mà sản phẩm của nó đã được trả bằng đơn khác (vd. tạo đơn thiệp 99k rồi trả đơn thiệp + màn LED) → tự đóng,
// khỏi nằm mãi ở "Cần xử lý" và khỏi bị trả nhầm lần nữa. `by`: đơn vừa trả (không có = dọn dữ liệu cũ lúc nạp kho).
function closeCovered(by) {
  let n = 0;
  db.orders.forEach((x) => {
    if (x === by || x.status !== 'pending' || (by && x.cardId !== by.cardId) || !productPaid(x)) return;
    x.status = 'cancelled'; x.cancelledAt = (by && by.paidAt) || Date.now();
    x.note = by ? `Tự đóng — đã thanh toán qua đơn ${by.code}` : 'Tự đóng — sản phẩm đã được thanh toán qua đơn khác';
    n++;
  });
  return n;
}
store.onLoad(() => { if (closeCovered()) save(); });

// SePay báo có giao dịch vào tài khoản ngân hàng (https://docs.sepay.vn — webhook, xác thực "API Key").
// Tìm mã đơn (TH/LD/VD + 6 ký tự) trong nội dung chuyển khoản; đủ tiền thì kích hoạt ngay.
// Thiếu tiền / đơn đã trả rồi / không thấy mã → ghi chú để quản trị viên xử lý tay. Luôn trả success
// cho SePay (trừ sai khoá) để SePay không gửi lại mãi.
const money = (n) => n.toLocaleString('vi-VN') + 'đ';
// Báo cho chủ web qua app Quản trị (lib/push.js). Không ghi số điện thoại / email của khách; dãy số dài trong nội dung
// chuyển khoản (số thẻ, số điện thoại) cũng che đi vì thông báo hiện trên màn hình khoá.
const NOTICE = {
  paid: ['Đơn mới', (o) => money(o.amount)], claim: ['Khách báo chưa thấy kích hoạt', (o) => money(o.amount)],
  underpaid: ['Khách chuyển thiếu', (o, a) => money(a)], 'already-paid': ['Khách trả hai lần', (o, a) => money(a)],
  cancelled: ['Tiền về đơn đã huỷ', (o, a) => money(a)], unmatched: ['Tiền về không có mã đơn', (o, a) => money(a)],
};
function notifyOrder(res, kind, o, amount, content) {
  const [title, sum] = NOTICE[kind];
  let body = `Nội dung: ${str(content || '(trống)', 140).replace(/\d{8,}/g, '…')}`;
  if (o) {
    const v = orderView(o);
    body = [`${v.productName}${v.card && v.card.names ? ` · ${v.card.names}` : ''}`, kind === 'paid' && !o.amount ? `mã ${o.coupon} giảm 100%` : '', o.bankNote || '', o.code].filter(Boolean).join(' · ');
  }
  push.queue(res, { title: `${title} · ${sum(o, amount)}`, body, tag: `${kind}-${o ? o.code : Date.now()}`, url: '/admin#notices', badge: adminLib.unread() });
}
route('POST', '/api/pay/sepay', async (req, res, ctx) => {
  const key = process.env.SEPAY_API_KEY || '';
  if (!key) throw httpError(503, 'Chưa cấu hình SEPAY_API_KEY');
  const got = Buffer.from(String(req.headers.authorization || '').replace(/^apikey\s+/i, '').trim());
  const want = Buffer.from(key);
  if (got.length !== want.length || !require('crypto').timingSafeEqual(got, want)) throw httpError(401, 'Sai khoá API');
  const t = await readJson(req, 64 * 1024);
  const txnId = String(t.id || t.referenceCode || '');
  const amount = Math.round(+t.transferAmount || 0);
  if (t.transferType !== 'in' || !txnId || amount <= 0) return json(res, 200, { success: true, skipped: true });
  if (db.bankTxns.some((x) => x.id === txnId)) return json(res, 200, { success: true, duplicate: true });

  const text = `${t.code || ''} ${t.content || ''} ${t.description || ''}`.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prefixes = Object.values(PRODUCTS).map((p) => p.prefix).join('|');
  let o = null;
  // dò mọi vị trí (kể cả chồng lấn): mã ngân hàng kiểu "MBVCB.123…" có thể nuốt mất đầu mã đơn nếu dò kiểu thường
  for (const m of text.matchAll(new RegExp(`(?=((?:${prefixes})[A-Z0-9]{6}))`, 'g'))) {
    o = db.orders.find((x) => x.code === m[1]);
    if (o) break;
  }
  let result;
  if (!o) result = 'unmatched';
  else if (o.status === 'paid' || productPaid(o)) {
    result = 'already-paid';
    o.bankNote = `Nhận thêm ${money(amount)} khi đơn đã thanh toán — cần hoàn tiền`;
  } else if (o.status === 'cancelled') {
    // đơn quản trị đã huỷ (giá / món có thể đã khác): không tự kích hoạt; quản trị xem rồi xác nhận tay hoặc hoàn tiền
    result = 'cancelled';
    o.bankNote = `Nhận ${money(amount)} vào đơn đã huỷ — cần xem: kích hoạt tay hoặc hoàn tiền`;
  } else {
    // khách chuyển thiếu rồi chuyển bù: cộng các lần chuyển trước của cùng đơn, đủ tiền thì kích hoạt
    const before = db.bankTxns.filter((x) => x.order === o.code && x.result === 'underpaid').reduce((n, x) => n + x.amount, 0);
    const total = before + amount, due = dueNow(o);
    if (total < due) {
      result = 'underpaid';
      o.claimedAt = o.claimedAt || Date.now();
      o.bankNote = `Nhận ${money(total)}${before ? ` (${money(before)} + ${money(amount)})` : ''}, thiếu ${money(due - total)}${due > o.amount ? ' (ưu đãi / mã giảm giá đã dùng ở đơn khác)' : ''}`;
    } else {
      result = 'paid';
      o.bankNote = total > due ? `Nhận ${money(total)}, thừa ${money(total - due)}` : before ? `Nhận đủ sau nhiều lần chuyển (${money(total)})` : o.bankNote;
      if (!o.bankNote) delete o.bankNote;
      markPaid(o, 'sepay');
    }
  }
  const ours = !!o || looksLikeOurs(amount);
  db.bankTxns.push({ id: txnId, amount, content: str(t.content || '', 300), at: Date.now(), order: o ? o.code : null, result, ...(!o && ours ? { ours: true } : {}) });
  if (ours) notifyOrder(res, result, o, amount, t.content);
  if (db.bankTxns.length > 2000) {
    const open = new Set(db.orders.filter((x) => x.status === 'pending').map((x) => x.code));
    const keep = (x) => x.result === 'underpaid' && open.has(x.order); // lần chuyển thiếu của đơn còn chờ: cần để cộng lần chuyển bù
    const cut = db.bankTxns.length - 2000; let n = 0;
    db.bankTxns = db.bankTxns.filter((x) => (n < cut && !keep(x) ? (n++, false) : true));
  }
  save();
  json(res, 200, { success: true, result });
});

// ---------------- API: quản trị ----------------
route('GET', '/api/admin/session', async (req, res, ctx) => {
  if (ctx.admin) stats.markOwner(req, res, BASE_URL.startsWith('https'));
  // byEmail: quản trị theo tài khoản Google được chỉ định (ADMIN_EMAILS) thay cho mật khẩu
  json(res, 200, { admin: ctx.admin, enabled: adminAuth.byEmail() || adminAuth.enabled(), byEmail: adminAuth.byEmail(), email: ctx.user ? ctx.user.email : '' });
});
route('POST', '/api/admin/login', async (req, res, ctx) => {
  if (adminAuth.byEmail()) throw httpError(403, 'Trang quản trị chỉ mở cho tài khoản Google của chủ web');
  rateLimit('admin-login:' + ctx.ip, 8, 15 * 60e3, true);
  if (!adminAuth.enabled()) throw httpError(503, 'Chưa đặt mật khẩu quản trị (biến môi trường ADMIN_PASSWORD)');
  const b = await readJson(req);
  if (!adminAuth.verify(String(b.password || ''))) throw httpError(401, 'Sai mật khẩu');
  adminAuth.login(res);
  json(res, 200, { ok: true });
});
route('POST', '/api/admin/logout', async (req, res) => {
  adminAuth.logout(res);
  json(res, 200, { ok: true });
});
route('GET', '/api/admin/overview', async (req, res, ctx) => {
  needAdmin(ctx);
  const paid = db.orders.filter((o) => o.status === 'paid');
  // đơn chờ xác nhận lên đầu, rồi mới nhất trước
  const orders = db.orders.slice().sort((a, b) =>
    (b.status === 'pending') - (a.status === 'pending') || (b.claimedAt || b.createdAt) - (a.claimedAt || a.createdAt));
  json(res, 200, {
    stats: {
      users: db.users.length, cards: db.cards.length, published: db.cards.filter((c) => c.status === 'published').length,
      paid: paid.length, revenue: paid.reduce((n, o) => n + o.amount, 0), rsvps: db.rsvps.length,
    },
    orders: orders.slice(0, 300).map((o) => ({ ...orderView(o), id: o.id, email: (db.users.find((u) => u.id === o.userId) || {}).email })),
  });
});
route('POST', '/api/admin/orders/:id/confirm', async (req, res, ctx) => {
  needAdmin(ctx);
  const o = db.orders.find((x) => x.id === ctx.params.id);
  if (!o) throw httpError(404, 'Không tìm thấy đơn');
  // đơn đã thanh toán (SePay vừa báo, hoặc bấm hai lần) thì không xác nhận lại
  if (o.status === 'paid' || productPaid(o)) throw httpError(409, 'Đơn này đã được thanh toán rồi');
  markPaid(o, 'admin');
  adminLib.audit(ctx, 'Xác nhận đơn', o.code, `${o.amount}đ`);
  json(res, 200, { ok: true });
});
// ---- app Quản trị: bật / tắt / gửi thử thông báo (lib/push.js, public/js/admin-push.js) ----
const PUSH_SUBJECT = /^https:/.test(BASE_URL) ? BASE_URL : 'https://cuoinha.com'; // Apple chỉ nhận địa chỉ https thật
const pushState = (endpoint) => ({ key: push.keys().pub, count: push.subs().length, on: !!endpoint && push.subs().some((x) => x.endpoint === endpoint) });
route('POST', '/api/admin/push', async (req, res, ctx) => {
  needAdmin(ctx);
  const b = await readJson(req);
  json(res, 200, pushState(b.endpoint));
});
route('POST', '/api/admin/push/on', async (req, res, ctx) => {
  needAdmin(ctx);
  const b = await readJson(req), fresh = !pushState((b.sub || {}).endpoint).on;
  if (!push.add(b.sub, b.name)) throw httpError(400, 'Trình duyệt này chưa hỗ trợ thông báo');
  if (fresh) adminLib.audit(ctx, 'Bật thông báo', str(b.name || '', 40));
  json(res, 200, pushState(b.sub.endpoint));
});
route('POST', '/api/admin/push/off', async (req, res, ctx) => {
  needAdmin(ctx);
  const b = await readJson(req);
  if (b.all === true) push.removeAll(); else push.remove([String(b.endpoint || '')]);
  adminLib.audit(ctx, b.all === true ? 'Tắt thông báo mọi máy' : 'Tắt thông báo');
  json(res, 200, pushState());
});
route('POST', '/api/admin/push/test', async (req, res, ctx) => {
  needAdmin(ctx);
  rateLimit('push-test', 20, 36e5);
  const list = push.subs().slice(), k = push.keys();
  if (!list.length) throw httpError(404, 'Chưa có máy nào bật thông báo');
  const badge = adminLib.unread() + 3; // tin thử không lưu lại: mở app là số về đúng số chưa đọc
  // ba mẫu giống ba loại tin thật; tiêu đề ghi "Thử" để không nhầm với đơn thật
  const msgs = [
    [`Thử · Đơn mới · ${money(config.price)}`, 'Thiệp cưới online · Minh Quân & Thu Hà'],
    ['Thử · Khách báo chưa thấy kích hoạt', 'Màn hình LED · Hoàng Nam & Mai Anh'],
    [`Thử · Tiền về không có mã đơn · ${money(config.price)}`, 'Nội dung: chuyen tien thiep cuoi'],
  ].map(([title, body], i) => ({ title, body, tag: `thu-${i}`, url: '/admin#notices', badge }));
  // gửi mọi máy đang bật: bấm trên máy tính thì điện thoại cũng phải báo
  const out = await Promise.all(list.map(async (s) => {
    const r = await Promise.all(msgs.map((m) => push.sendOne(s, k, m, PUSH_SUBJECT)));
    return { s, st: r.find((x) => x < 200 || x > 299) ?? r[0] };
  }));
  const dead = out.filter((x) => x.st === 404 || x.st === 410), names = (l) => l.map((x) => x.s.name || 'máy không tên');
  if (dead.length) push.remove(dead.map((x) => x.s.endpoint));
  const ok = out.filter((x) => x.st >= 200 && x.st < 300), bad = out.filter((x) => !ok.includes(x));
  if (!ok.length) return json(res, dead.length === out.length ? 410 : 502, { error: dead.length === out.length ? 'Máy đã hết hạn nhận thông báo, bạn bật lại nhé' : `Chưa gửi được (mã ${bad[0].st || 'mạng'}), bạn thử lại sau ít phút` });
  json(res, 200, { ok: true, sent: names(ok), failed: names(bad) });
});
// Gửi các thông báo của request này rồi bỏ máy không còn nhận. Không bao giờ ném lỗi: thông báo hỏng không được làm hỏng đơn.
async function sendPush(res) {
  if (!res._push) return;
  try {
    const dead = await push.flush(res, PUSH_SUBJECT);
    if (!dead.length) return;
    const done = store.remote ? await store.begin('POST', '/push') : null;
    try { push.remove(dead); } finally { if (done) await done(); }
  } catch (e) { console.error('[push]', e); }
}
adminLib.routes({ route, needAdmin, PRODUCTS, orderView, cardSummary, BASE_URL });

// Thiệp bị quản trị viên gỡ: khách mở link thấy thông báo (chủ thiệp vẫn xem trước được)
const BLOCKED_HTML = () => renderNotice('Thiệp tạm thời không khả dụng', 'Thiệp này đang được đội ngũ hỗ trợ kiểm tra. Bạn vui lòng liên hệ cô dâu chú rể nhé.');

// ---------------- API công khai trên trang thiệp ----------------
const isOwner = (ctx, card) => !!(ctx.admin || canManage(ctx.user, card));
function publicCard(slug) {
  const card = cardBySlug(slug);
  if (!card || card.blocked || card.status !== 'published' || cardState(card).expired) throw httpError(404, 'Thiệp không còn nhận phản hồi');
  return card;
}
route('POST', '/api/public/:slug/rsvp', async (req, res, ctx) => {
  const card = publicCard(ctx.params.slug);
  // chủ thiệp thử nhiều lần không bị chặn; khách: nhiều người dự tiệc hay chung một IP (4G / wifi nhà hàng) nên nới rộng
  if (!isOwner(ctx, card)) rateLimit(`rsvp:${ctx.ip}:${card.id}`, 30, 6e5, true);
  const b = await readJson(req, 4096);
  const name = str(b.name, 80);
  if (!name) throw httpError(400, 'Bạn nhập tên giúp mình nhé');
  const r = {
    name, attending: b.attending === 'no' ? 'no' : 'yes', count: b.attending === 'no' ? 0 : Math.min(10, Math.max(1, parseInt(b.count, 10) || 1)), // không đến: không tính số người
    side: b.side === 'gai' ? 'gai' : 'trai', note: str(b.note, 200),
  };
  // ghi ngược vào danh sách khách của sổ tay: khớp link riêng → khớp tên → thêm khách mới
  const guest = Gs.recordRsvp(card.weddingId, typeof b.g === 'string' ? b.g : null, r);
  db.rsvps.push({ id: rid(12), cardId: card.id, guestId: guest ? guest.id : null, ...r, createdAt: Date.now() });
  save();
  json(res, 200, { ok: true });
});
route('POST', '/api/public/:slug/wish', async (req, res, ctx) => {
  const card = publicCard(ctx.params.slug);
  if (!isOwner(ctx, card)) rateLimit(`wish:${ctx.ip}:${card.id}`, 20, 6e5, true);
  const b = await readJson(req, 4096);
  const name = str(b.name, 60);
  const message = str(b.message, 500);
  if (!name || !message) throw httpError(400, 'Bạn nhập tên và lời chúc nhé');
  db.wishes.push({ id: rid(12), cardId: card.id, name, message, hidden: false, createdAt: Date.now() });
  save();
  json(res, 200, { ok: true });
});

// ---------------- lượt xem thiệp ----------------
// Chạy máy thường: cộng thẳng vào dữ liệu. Kho từ xa (Vercel): mỗi lần ghi là giữ khoá chung + ghi lại toàn bộ dữ liệu, nên
// lúc cô dâu chú rể vừa gửi link (hàng trăm lượt mở trong vài phút) từng lượt xem mà ghi ngay thì cả web phải xếp hàng.
// → gom lượt xem trong bộ nhớ, ghi gộp mỗi 30 giây hoặc ghi kèm vào lần ghi dữ liệu kế tiếp của bản chạy này.
const pendingViews = new Map(); // id thiệp → { n, guests: Map(id khách → { n, at }) }
let pendingSince = 0;
function flushViews() {
  if (!pendingViews.size) return false;
  for (const [id, p] of pendingViews) {
    const card = db.cards.find((c) => c.id === id);
    if (!card) continue;
    card.views = (card.views || 0) + p.n;
    for (const [gid, x] of p.guests) {
      const g = db.guests.find((y) => y.id === gid);
      if (g) { g.opens = (g.opens || 0) + x.n; g.openedAt = g.openedAt || x.at; }
    }
  }
  pendingViews.clear();
  pendingSince = 0;
  save();
  return true;
}
function countView(card, guest) {
  if (!store.remote) {
    card.views = (card.views || 0) + 1;
    if (guest) { guest.opens = (guest.opens || 0) + 1; guest.openedAt = guest.openedAt || Date.now(); }
    return save();
  }
  const p = pendingViews.get(card.id) || { n: 0, guests: new Map() };
  p.n++;
  if (guest) { const x = p.guests.get(guest.id) || { n: 0, at: Date.now() }; x.n++; p.guests.set(guest.id, x); }
  pendingViews.set(card.id, p);
  pendingSince = pendingSince || Date.now();
  if (Date.now() - pendingSince > 30000) flushViews();
}

// ---------------- trang thiệp ----------------
function html(res, status, body) {
  send(res, status, body, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
}

async function showCard(req, res, ctx) {
  const card = cardBySlug(ctx.params.slug);
  if (!card) return html(res, 404, renderNotice('Không tìm thấy thiệp', 'Đường dẫn có thể đã bị đổi hoặc thiệp đã bị xoá.'));
  if (card.slug !== ctx.params.slug) { // link cũ (trước khi đổi sang tên đôi) → chuyển sang link mới, giữ mã khách mời
    const q = ctx.query.toString();
    res.writeHead(301, { Location: `/t/${card.slug}${ctx.params.code ? '/' + encodeURIComponent(ctx.params.code) : ''}${q ? '?' + q : ''}` });
    return res.end();
  }
  const isOwner = canManage(ctx.user, card) || guestOwns(ctx, card) || ctx.admin; // quản trị viên xem trước được để kiểm tra
  const preview = isOwner && ctx.query.get('preview') === '1';
  const st = cardState(card);
  if (!preview) {
    if (card.blocked) return html(res, 403, BLOCKED_HTML());
    if (card.status !== 'published') return html(res, 404, renderNotice('Thiệp chưa được phát hành', 'Cô dâu chú rể đang hoàn thiện thiệp, bạn quay lại sau nhé.'));
    if (st.expired) return html(res, 403, renderNotice('Thiệp đang tạm khoá', 'Thời gian dùng thử của thiệp đã hết. Chủ thiệp cần kích hoạt để tiếp tục chia sẻ.'));
  }
  const code = ctx.params.code || ctx.query.get('g');
  const found = code && card.weddingId ? db.guests.find((g) => g.weddingId === card.weddingId && g.code === code) : null;
  const guest = found && Gs.personalAllowed(card, found) ? found : null; // quá giới hạn dùng thử → lời mời chung
  if (!preview && !isOwner) countView(card, guest);
  const wishes = db.wishes.filter((w) => w.cardId === card.id && !w.hidden).sort((a, b) => b.createdAt - a.createdAt).slice(0, 200);
  const edit = preview && ctx.query.get('edit') === '1'; // khung sửa trực tiếp trong trang sửa thiệp (chỉ chủ thiệp)
  const dr = preview && ctx.query.get('draft') === '1' && DRAFTS.get(card.id);
  const view = dr ? { ...card, data: dr.data, template: dr.template, palette: dr.palette, title: dr.title } : card;
  let out = renderCard(view, { guest, wishes, preview, edit, trial: !st.paid, baseUrl: BASE_URL });
  // máy chủ này không giữ bản nháp (Vercel: bản nháp nằm ở máy khác) → báo trình sửa gửi lại bản nháp để dựng (POST …/draft render)
  if (preview && ctx.query.get('draft') === '1' && !dr) out = out.replace(/<head[^>]*>/i, (m) => m + '<script>try{if(parent!==window)parent.postMessage({ce:1,type:"draft-miss"},location.origin)}catch(e){}</script>');
  html(res, 200, out);
}
route('GET', '/t/:slug', showCard);
route('GET', '/t/:slug/:code', showCard);

// "Thấy đám cưới của mình": các trang xem mẫu (thiệp, màn LED, slide) nhận tên đôi + ngày cưới khách vừa gõ
// (?groom= ?bride= ?date=) — chỉ để xem, không lưu gì. Không gõ thì giữ tên mẫu.
// màn mẫu (LED / video) không phủ chữ chìm, kể cả khi đã điền tên thật qua "Thử tên của hai bạn" (27/11, chủ web chọn)
function demoNames(ctx, d) {
  const q = ctx.query, groom = str(q.get('groom'), 40), bride = str(q.get('bride'), 40);
  if (groom) Object.assign(d.groom, { name: groom, fullName: groom });
  if (bride) Object.assign(d.bride, { name: bride, fullName: bride });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') || '') ? q.get('date') : '';
  if (date) { d.date = date; (d.events || []).forEach((e) => { e.date = date; }); }
  // ?anh=fan: dựng thiệp bằng bộ ảnh của quạt thiệp trang chủ (public/demo/fan-1..4.jpg — cùng cặp đôi với ảnh polaroid bay vào khung),
  // dùng khi chụp ảnh bìa fan-<mẫu>.jpg (tools/fan-covers.js)
  // &bia=2..4: ảnh bìa là ảnh thứ mấy của bộ (mỗi thiệp trong quạt một ảnh bìa khác nhau)
  if (q.get('anh') === 'fan') { const b = Math.min(4, Math.max(1, +q.get('bia') || 1)); const ph = [b, 1, 2, 3, 4].filter((i, k) => k === 0 || i !== b).concat([2, 3, 1, 4]).map((i) => `/demo/fan-${i}.jpg`); d.cover = ph[0]; d.photos = ph; }
  return d;
}
route('GET', '/demo/:tpl', async (req, res, ctx) => {
  const tpl = templates[ctx.params.tpl];
  if (!tpl) return serveStatic(req, res, '/demo/' + ctx.params.tpl); // ảnh mẫu trong public/demo
  // mẫu có thể kèm ảnh xem thử riêng: demo: { cover: '/demo/<id>-1.jpg', photos: [...] }
  const card = { slug: 'demo', template: tpl.id, palette: ctx.query.get('palette') || '', data: demoNames(ctx, cd.normalize({ ...cd.sample(), ...tpl.demo })) };
  const guest = { name: 'Anh Hoàng & Người thương', code: 'demo' };
  const wishes = [
    { name: 'Lan Anh', message: 'Chúc hai bạn trăm năm hạnh phúc, sớm có tin vui nhé!' },
    { name: 'Team Marketing', message: 'Mãi yêu thương và luôn cười thật tươi như hôm nay ❤' },
  ];
  // ?preview=1: bỏ màn mở thiệp, hiện thẳng trang bìa (ảnh xem trước trong bộ sưu tập trang chủ)
  // ?lite=1: bản nhẹ cho thẻ rê chuột — ảnh nạp lười, khối ngoài màn hình chưa vẽ, bản đồ Google thay bằng ô giữ chỗ
  const preview = ctx.query.get('preview') === '1', lite = ctx.query.get('lite') === '1';
  await demoView(req, ctx, 'thiep:' + tpl.id);
  html(res, 200, renderCard(card, { guest, wishes, demo: true, preview, lite, trial: false, baseUrl: BASE_URL }));
});

// ---------------- SEO: trang từng phong cách mẫu thiệp (lib/seo.js). robots.txt, sitemap.xml là tệp tĩnh trong public/ ----------------
const seo = require('./lib/seo');
route('GET', '/mau-thiep/:style', async (req, res, ctx) => {
  const out = seo.stylePage(ctx.params.style);
  if (!out) return redirect(res, '/mau-thiep'); // slug lạ / cũ → trang tất cả mẫu
  send(res, 200, out, { 'Content-Type': MIME['.html'], 'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' });
}, { noDb: true });

// ---------------- Blog (lib/blog.js, bài trong content/blog/*.md — bài hẹn ngày tự lên khi tới ngày) ----------------
const blog = require('./lib/blog');
const BLOG_CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'; // CDN giữ 1 giờ: bài hẹn ngày lên trễ tối đa ~1 giờ
route('GET', '/blog', async (req, res) => send(res, 200, blog.indexPage(), { 'Content-Type': MIME['.html'], 'Cache-Control': BLOG_CACHE }), { noDb: true });
route('GET', '/blog/:slug', async (req, res, ctx) => {
  if (/\.\w+$/.test(ctx.params.slug)) return serveStatic(req, res, '/blog/' + ctx.params.slug); // ảnh minh hoạ public/blog/*.jpg
  const p = blog.find(ctx.params.slug);
  if (!p) return html(res, 404, renderNotice('Không tìm thấy bài viết', 'Bài viết có thể đã được đổi tên hoặc chưa đăng.', { href: '/blog', text: 'Xem các bài khác' }));
  send(res, 200, blog.postPage(p), { 'Content-Type': MIME['.html'], 'Cache-Control': BLOG_CACHE });
}, { noDb: true });
route('GET', '/sitemap-blog.xml', async (req, res) => send(res, 200, blog.sitemap(), { 'Content-Type': MIME['.xml'], 'Cache-Control': BLOG_CACHE }), { noDb: true });

// ---------------- Lỗi JavaScript trên máy khách (public/js/loi.js gửi về) ----------------
// Gom theo nội dung + tệp + dòng: mỗi nhóm đếm số lần, giữ vài trang và trình duyệt gặp lỗi. Giữ 200 nhóm mới nhất.
// Trang quản trị → "Lỗi trên web" đọc ở /api/admin/loi.
const errUa = (ua) => {
  ua = String(ua || '');
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Khác';
  const br = /Zalo/i.test(ua) ? 'Zalo' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /CriOS|Chrome\//.test(ua) ? (/SamsungBrowser/.test(ua) ? 'Samsung' : /EdgA?\//.test(ua) ? 'Edge' : 'Chrome') : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Khác';
  const v = (/(?:Android|OS) ([\d_.]+)/.exec(ua) || [])[1];
  return `${os}${v ? ' ' + v.replace(/_/g, '.').split('.').slice(0, 2).join('.') : ''} · ${br}`;
};
route('POST', '/api/loi', async (req, res, ctx) => {
  try {
    if (stats.isBot(req)) throw 0;
    rateLimit('loi:' + ctx.ip, 30, 6e5);
    const b = JSON.parse((await readBody(req, 4000)).toString('utf8') || '{}');
    const m = str(b.m, 300), s = str(b.s, 200).replace(/^https?:\/\/[^/]+/, ''), l = +b.l || 0;
    // lỗi không có thông tin (script nơi khác), tiện ích trình duyệt, cảnh báo vô hại của trình duyệt → bỏ
    if (!m || /^Script error\.?$/i.test(m) || /ResizeObserver loop|chrome-extension:|moz-extension:|safari-extension:/i.test(m + ' ' + s)) throw 0;
    if (!Array.isArray(db.jsErrors)) db.jsErrors = [];
    const k = `${m}|${s}|${l}`, now = Date.now(), page = str(b.p, 120).replace(/[?#].*$/, ''), ua = errUa(req.headers['user-agent']);
    let e = db.jsErrors.find((x) => x.k === k);
    if (!e) { e = { k, m, s, l, st: str(b.st, 800), n: 0, first: now, last: now, pages: [], uas: [] }; db.jsErrors.push(e); }
    e.n++; e.last = now;
    if (page && !e.pages.includes(page) && e.pages.length < 6) e.pages.push(page);
    if (!e.uas.includes(ua) && e.uas.length < 6) e.uas.push(ua);
    if (db.jsErrors.length > 200) { db.jsErrors.sort((x, y) => y.last - x.last); db.jsErrors.length = 200; }
    save();
  } catch (e) { if (e && e.status === 429) { /* quá nhiều: bỏ qua */ } }
  json(res, 200, { ok: true });
});
route('GET', '/api/admin/loi', async (req, res, ctx) => {
  needAdmin(ctx);
  json(res, 200, { errors: (db.jsErrors || []).slice().sort((a, b) => b.last - a.last) });
});
route('POST', '/api/admin/loi/xoa', async (req, res, ctx) => {
  needAdmin(ctx);
  const b = await readJson(req);
  const n = (db.jsErrors || []).length;
  db.jsErrors = b.k ? (db.jsErrors || []).filter((x) => x.k !== b.k) : [];
  adminLib.audit(ctx, 'Xoá lỗi trên web', b.k ? 'một nhóm' : `${n} nhóm`);
  json(res, 200, { ok: true });
});

// ---------------- Quét lỗi giao diện mọi mẫu (/kiem-tra) ----------------
// Dựng từng mẫu với bộ dữ liệu "khó" (lib/kiemtra.js) để trang public/kiem-tra.html đo chữ tràn, khối đè nhau, ảnh méo…
// Chỉ mở trên máy (BASE_URL không phải https) hoặc với tài khoản quản trị.
const ktSets = require('./lib/kiemtra').SETS;
const ktOk = (ctx) => { if (!(ctx.admin || !BASE_URL.startsWith('https'))) throw httpError(404, 'Không tìm thấy trang'); };
route('GET', '/kiem-tra', async (req, res, ctx) => { ktOk(ctx); return serveStatic(req, res, '/kiem-tra.html'); });
route('GET', '/api/kiem-tra', async (req, res, ctx) => {
  ktOk(ctx);
  json(res, 200, { templates: Object.values(templates).map((t) => ({ id: t.id, name: t.name, mh: (t.layout || [])[0] === 'canvas' })), sets: Object.entries(ktSets).map(([id, x]) => ({ id, name: x.name })) });
});
// dữ liệu dùng để dựng /kiem-tra/:tpl?bo= (trang quét so với chữ hiện trên thiệp: dữ liệu nào không hiện, chữ mẫu nào lọt ra)
const ktData = (tpl, bo) => {
  let data = cd.normalize({ ...cd.sample(), ...tpl.demo });
  if (ktSets[bo]) data = cd.normalize(ktSets[bo].apply(JSON.parse(JSON.stringify(data))));
  return data;
};
route('GET', '/api/kiem-tra/du-lieu/:tpl', async (req, res, ctx) => {
  ktOk(ctx);
  const tpl = templates[ctx.params.tpl]; if (!tpl) throw httpError(404, 'Không có mẫu này');
  const data = ktData(tpl, ctx.query.get('bo'));
  // chữ xem thử (dữ liệu mẫu chung + dữ liệu xem thử của mẫu): hiện ra mà không thuộc dữ liệu đang dựng = chữ mẫu lọt
  const strs = new Set();
  const walk = (v) => { if (typeof v === 'string') { if (v.trim().length >= 4 && !/^(https?:|\/)/.test(v)) strs.add(v.trim()); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(cd.sample()); walk(tpl.demo || {});
  const generic = new Set(); const g2 = (v) => { if (typeof v === 'string') generic.add(v.trim()); else if (v && typeof v === 'object') Object.values(v).forEach(g2); };
  g2(cd.defaults()); // chữ mặc định chung (lời mời, lời nhắn mặc định…) không tính là chữ mẫu
  json(res, 200, { data, sample: [...strs].filter((x) => !generic.has(x)) });
});
route('GET', '/kiem-tra/:tpl', async (req, res, ctx) => {
  ktOk(ctx);
  const tpl = templates[ctx.params.tpl]; if (!tpl) throw httpError(404, 'Không có mẫu này');
  const data = ktData(tpl, ctx.query.get('bo'));
  const card = { id: 'kiem-tra', slug: 'demo', template: tpl.id, palette: '', data };
  // ?sua=1: dựng như khung xem trước trong trình sửa (nhãn ✎, ô ảnh trống bấm để tải lên)
  const edit = ctx.query.get('sua') === '1';
  const out = renderCard(card, { guest: edit ? null : { name: 'Cô chú Nguyễn Văn Thành & gia đình', code: 'demo' }, wishes: [{ name: 'Lan Anh', message: 'Chúc hai bạn trăm năm hạnh phúc!' }], demo: !edit, edit, preview: edit, trial: false, baseUrl: BASE_URL });
  // gom lỗi JavaScript của trang để trang quét đọc được (window.__ktErr)
  const catcher = '<script>window.__ktErr=[];addEventListener("error",function(e){window.__ktErr.push((e.message||"lỗi")+" @"+(e.filename||"").split("/").pop()+":"+(e.lineno||""))});addEventListener("unhandledrejection",function(e){window.__ktErr.push("promise: "+(e.reason&&e.reason.message||e.reason))})</script>';
  html(res, 200, out.replace(/<head[^>]*>/i, (m) => m + catcher));
});

// "Chọn cùng người ấy" (/chon) đã bỏ 01/12/2026 — link cũ chuyển về trang mẫu thiệp (xem MOVED / serveStatic)

// ---------------- gợi ý thiệp từ ảnh (trang /goi-y) ----------------
// Khách thả ảnh cưới vào trang /goi-y: trình duyệt tự đọc màu ảnh, chọn vài mẫu hợp tông rồi mở từng mẫu ở đây trong khung
// xem thử. Ảnh KHÔNG gửi lên máy chủ: thiệp vẽ ra với các ô ảnh giữ chỗ mang "#k=<vị trí>" (như chế độ sửa), trang /goi-y
// thay ảnh trong máy khách vào đúng các ô đó. ?n= số ảnh album, ?groom= ?bride= ?date= chữ khách vừa gõ.
route('GET', '/goi-y/xem/:tpl', async (req, res, ctx) => {
  const tpl = templates[ctx.params.tpl];
  if (!tpl) throw httpError(404, 'Không có mẫu này');
  const q = ctx.query;
  const d = cd.normalize(cd.sample());
  const groom = str(q.get('groom'), 40), bride = str(q.get('bride'), 40);
  Object.assign(d.groom, { name: groom || 'Chú Rể', fullName: groom || 'Chú Rể' });
  Object.assign(d.bride, { name: bride || 'Cô Dâu', fullName: bride || 'Cô Dâu' });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') || '') ? q.get('date') : '';
  if (date) { d.date = date; d.events.forEach((e) => { e.date = date; }); }
  d.gifts = cd.defaults().gifts; // không hiện tài khoản mẫu
  d.music = ''; d.musicOff = true;
  const n = Math.max(0, Math.min(12, parseInt(q.get('n'), 10) || 0));
  d.cover = '/card/slot.svg#k=cover';
  d.photos = Array.from({ length: n }, (_, i) => `/card/slot.svg#k=photos.${i}`);
  const card = { slug: 'demo', template: tpl.id, palette: q.get('palette') || '', data: d };
  html(res, 200, renderCard(card, { guest: null, wishes: [], demo: true, preview: true, lite: q.get('lite') === '1', trial: false, baseUrl: BASE_URL }));
}, { noDb: true });

// ---------------- màn hình LED ----------------
route('GET', '/led/:slug', async (req, res, ctx) => {
  const slug = ctx.params.slug;
  if (slug.includes('.')) return serveStatic(req, res, '/led/' + slug); // led.js, led.css
  if (slug === 'demo') {
    const q = Object.fromEntries(ctx.query);
    const led = ledLib.normalize({ ...q, kicker: 'Lễ Thành Hôn', message: ledLib.defaults().message });
    await demoView(req, ctx, `led:${led.palette}-${led.effect}`);
    const card = { data: demoNames(ctx, cd.normalize(cd.sample())) };
    return html(res, 200, ledLib.renderLed(card, led, { demo: true, preview: q.preview === '1', trial: false }));
  }
  const card = cardBySlug(slug);
  const isOwner = canManage(ctx.user, card) || guestOwns(ctx, card) || ctx.admin;
  if (!card || !card.led) return html(res, 404, renderNotice('Không tìm thấy màn hình LED', 'Đường dẫn có thể đã bị đổi. Hãy hỏi lại cô dâu chú rể nhé.'));
  if (card.blocked && !isOwner) return html(res, 403, BLOCKED_HTML());
  const st = ledLib.state(card.led);
  // khung xem trước của trình sửa: chủ thiệp + ?preview=1 + mở trong khung (trình duyệt tự gửi Sec-Fetch-Dest, trang web không giả được)
  const preview = isOwner && ctx.query.get('preview') === '1' && req.headers['sec-fetch-dest'] !== 'document';
  // chưa kích hoạt: không có trình chiếu thật — chỉ xem trước trong trình sửa
  // ?xem=1: link xem thử gửi vợ/chồng duyệt (thiệp đã vào tài khoản) — luôn có chữ chìm "Xem trước tại cuoinha.com", không phải link chiếu ở tiệc
  const review = ctx.query.get('xem') === '1' && !!card.userId;
  if (st.locked && !preview && !review) {
    return html(res, 403, isOwner
      ? renderNotice('Màn hình LED chưa kích hoạt', 'Bạn vẫn xem trước và sửa màn LED trong trình sửa. Kích hoạt một lần để trình chiếu ở tiệc cưới, không còn chữ "Xem trước tại cuoinha.com".', { href: `/sua-led/${card.id}`, text: 'Kích hoạt màn LED' })
      : renderNotice('Màn hình LED chưa sẵn sàng', 'Chủ thiệp chưa kích hoạt màn LED này.'));
  }
  if (!preview && !review && !(card.led.names && card.led.names.groom && card.led.names.bride)) { fixNames(card); if (card.led.names) save(); } // lần đầu chiếu thật: khoá tên đôi (kích hoạt lúc chưa đủ tên)
  html(res, 200, ledLib.renderLed(card, card.led, { preview, trial: !st.paid || (review && st.locked), review: review && st.locked }));
});

// mẫu album xem thử với một bộ ảnh cưới đầy đủ
const P = (pool, ns, ext = 'jpg') => ns.map((n) => `/demo/${pool}-${n}.${ext}`);
const VIDEO_SETS = { // bộ ảnh xem thử hợp từng mẫu
  album: P('longphung', [2, 5, 1, 3, 6, 4, 8, 7, 9, 10]).concat(P('dodam', [1, 2, 4, 3])),
  songhy: P('longphung', [3, 1, 6, 2, 8, 4, 9, 5, 10, 7]),
  dienanh: P('tim', [2, 6, 1, 5, 3, 8, 4, 7]),
  phimcu: P('nau', [2, 4, 6, 1, 5, 8, 3, 7]),
  polaroid: P('hoamoc', [2, 5, 3, 7, 4, 8, 6], 'webp'),
  tapchi: P('naudam', [7, 5, 6, 9, 3, 4, 10, 8]),
  traitim: P('toduyen', [3, 1, 4, 2, 5, 6, 7], 'webp'),
  hoadao: P('toduyen', [2, 5, 3, 6, 1, 4, 7], 'webp'),
  laxanh: P('hoamoc', [6, 2, 7, 3, 1, 4, 8, 5], 'webp'),
  toigian: P('xanhla', [1, 3, 2, 5, 4, 6, 8, 7, 9]),
  baocuoi: P('nau', [1, 3, 5, 2, 6, 4, 7, 8]),
  lichhen: P('toduyen', [1, 4, 2, 6, 3, 5, 7], 'webp'),
  saodem: P('tim', [1, 3, 5, 2, 7, 4, 6, 8]),
};
// ảnh mẫu cho trang sửa video khi người dùng chưa có ảnh nào: đủ số ô của mẫu (lặp lại bộ ảnh nếu thiếu)
function videoSamples(t) {
  const base = VIDEO_SETS[t.id] || VIDEO_SETS.album, n = t.slots || base.length;
  return Array.from({ length: n }, (_, i) => base[i % base.length]);
}

// ---------------- slide cưới / màn hình dạm ngõ ----------------
route('GET', '/video/:slug', async (req, res, ctx) => {
  const slug = ctx.params.slug;
  if (slug.includes('.')) return serveStatic(req, res, '/video/' + slug); // engine.js
  if (slug === 'demo') {
    const q = Object.fromEntries(ctx.query);
    const card = { data: demoNames(ctx, cd.normalize(cd.sample())) };
    const photos = VIDEO_SETS[q.template] || [];
    await demoView(req, ctx, 'video:' + (videoLib.options().templates.some((t) => t.id === q.template) ? q.template : 'chung'));
    const v = videoLib.normalize({ template: q.template, photoBg: q.photo === '1', photos, event: { kind: 'Lễ Dạm Ngõ', date: '2026-11-22', time: '09:00', place: 'Tư gia nhà gái' } });
    const useUrl = videoLib.options().templates.some((t) => t.id === q.template) ? `/tao-video?mau=${encodeURIComponent(q.template)}` : '';
    return html(res, 200, videoLib.renderVideo(card, v, { preview: q.preview === '1', useUrl, trial: false }));
  }
  const card = cardBySlug(slug);
  const isOwner = canManage(ctx.user, card);
  if (!card || !card.video) return html(res, 404, renderNotice('Không tìm thấy video', 'Đường dẫn có thể đã bị đổi.'));
  if (card.blocked && !isOwner) return html(res, 403, BLOCKED_HTML());
  const st = videoLib.state(card.video);
  // ?xem=1: link xem thử gửi vợ/chồng duyệt — có nhãn "Bản xem thử · làm tại cuoinha.com" ở góc (như thiệp)
  if (st.locked && ctx.query.get('xem') === '1' && card.userId) return html(res, 200, videoLib.renderVideo(card, card.video, { trial: true }));
  // chưa kích hoạt: không có link chiếu TV — chỉ xem trước trong trình sửa
  if (st.locked) {
    return html(res, 403, isOwner
      ? renderNotice('Video chưa kích hoạt', 'Bạn vẫn xem trước và sửa video trong trình sửa. Kích hoạt một lần để chiếu TV bằng link và tải MP4 Full HD, không còn nhãn "Bản xem thử".', { href: `/sua-video/${card.id}`, text: 'Kích hoạt video' })
      : renderNotice('Video chưa sẵn sàng', 'Chủ thiệp chưa kích hoạt video này.'));
  }
  const inEditor = isOwner && ctx.query.get('preview') === '1' && req.headers['sec-fetch-dest'] !== 'document'; // khung xem trước của trình sửa (mở thẳng một tab thì tính là chiếu thật)
  if (!inEditor && !(card.video.names && card.video.names.groom && card.video.names.bride)) { fixNames(card); if (card.video.names) save(); } // lần đầu chiếu thật: khoá tên đôi
  html(res, 200, videoLib.renderVideo(card, card.video, { preview: isOwner && ctx.query.get('preview') === '1', trial: false }));
});

route('POST', '/api/cards/:id/video/reset', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  if (!card.video) throw httpError(400, 'Hãy tạo video trước');
  if (isFinal(card.video)) throw httpError(409, LOCKED.video); // đã chốt: như mọi lần sửa khác
  card.video.scenes = videoLib.defaultScenes();
  card.updatedAt = Date.now();
  save();
  json(res, 200, { card: cardFull(card) });
});

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    execFile(config.ffmpegPath || 'ffmpeg', args, { timeout: 10 * 60e3, windowsHide: true, maxBuffer: 8e6 }, (err, _out, stderr) => {
      // máy chủ không cài ffmpeg (ENOENT): báo rõ để khách dùng link chiếu TV thay vì "lỗi máy chủ" chung chung
      if (err && err.code === 'ENOENT') { console.error('ffmpeg chưa được cài trên máy chủ'); reject(httpError(503, 'Máy chủ tạm chưa xuất được MP4 — bạn vẫn chiếu được bằng link "Chép link chiếu TV". Vui lòng thử lại sau hoặc nhắn hỗ trợ.')); }
      else if (err) { console.error('ffmpeg lỗi:', String(stderr).slice(-1500)); reject(httpError(500, 'Chuyển video thất bại')); }
      else resolve();
    });
  });
}

// Nhận bản quay WebM từ trình duyệt → MP4 Full HD H.264 (TV, USB, Zalo đều mở được)
let exporting = 0;
route('POST', '/api/cards/:id/video/export', async (req, res, ctx) => {
  const card = ownedCard(ctx, ctx.params.id);
  if (!card.video) throw httpError(400, 'Hãy tạo video trước');
  if (!card.video.paid) throw httpError(402, 'Kích hoạt video để tải bản MP4 Full HD');
  fixNames(card); // xuất MP4: khoá tên đôi (kích hoạt lúc chưa đủ tên)
  rateLimit('export:' + card.userId, 10, 36e5);
  if (exporting >= 2) throw httpError(503, 'Máy chủ đang bận xuất video khác, thử lại sau 1 phút nhé');
  const type = String(req.headers['content-type'] || '').split(';')[0].trim();
  const EXT = { 'video/webm': '.webm', 'video/mp4': '.mp4', 'video/h264': '.h264' }; // h264 thô từ WebCodecs, 30 khung/giây
  if (!EXT[type]) throw httpError(415, 'Định dạng bản quay không hợp lệ');
  const loops = Math.min(30, Math.max(1, parseInt(ctx.query.get('loops'), 10) || 1));
  const buf = await readBody(req, 200e6);
  if (buf.length < 1000) throw httpError(400, 'Bản quay rỗng');
  exporting++;
  const tmp = path.join(UPLOAD_DIR, `tmp-${rid(10)}${EXT[type]}`);
  const name = `${card.userId}-video-${rid(10)}.mp4`;
  try {
    fs.writeFileSync(tmp, buf);
    const args = ['-y', '-hide_banner', '-loglevel', 'error'];
    if (loops > 1) args.push('-stream_loop', String(loops - 1));
    if (type === 'video/h264') args.push('-f', 'h264', '-framerate', '30');
    args.push('-i', tmp);
    const music = card.data.music && /^\/uploads\/[\w.-]+\.mp3$/.test(card.data.music) ? path.join(UPLOAD_DIR, path.basename(card.data.music))
      : card.data.music && /^\/music\/[\w-]+\.mp3$/.test(card.data.music) ? path.join(PUBLIC_DIR, 'music', path.basename(card.data.music)) : null;
    if (music && fs.existsSync(music)) args.push('-stream_loop', '-1', '-i', music);
    args.push('-map', '0:v:0', '-vf', 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-profile:v', 'high', '-level', '4.1', '-movflags', '+faststart');
    if (music && fs.existsSync(music)) args.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '160k', '-shortest');
    else args.push('-an');
    // ghi ra file tạm rồi mới đổi tên: máy chủ tắt giữa chừng không để lại MP4 hỏng
    const part = path.join(UPLOAD_DIR, `tmp-${name}`);
    args.push('-f', 'mp4', part);
    try {
      await runFfmpeg(args);
      fs.renameSync(part, path.join(UPLOAD_DIR, name));
    } catch (e) {
      fs.rmSync(part, { force: true });
      throw e;
    }
  } finally {
    exporting--;
    fs.rm(tmp, { force: true }, () => {});
  }
  const old = card.video.mp4;
  if (old && /^\/uploads\/[\w.-]+\.mp4$/.test(old)) fs.rmSync(path.join(UPLOAD_DIR, path.basename(old)), { force: true });
  card.video.mp4 = `/uploads/${name}`;
  save();
  json(res, 200, { url: card.video.mp4 });
});

// ---- bản sao MP4 (video dựng & đóng gói ngay trong trình duyệt khách) ----
// Chạy thật trên Vercel: trình duyệt tải file thẳng lên Vercel Blob (không qua hàm, không vướng giới hạn 4,5MB);
// máy chủ chỉ cấp vé tải lên và ghi lại đường dẫn. Chạy máy riêng (không có Blob): nhận file và lưu vào uploads.
const BLOB_HOST = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/videos\/[\w-]+\.mp4$/i;
function paidVideoCard(ctx, id) {
  const card = ownedCard(ctx, id);
  if (!card.video) throw httpError(400, 'Hãy tạo video trước');
  if (!card.video.paid) throw httpError(402, 'Kích hoạt video để tải bản MP4 Full HD');
  return card;
}
// bỏ bản xuất cũ (chỉ giữ bản mới nhất của mỗi video)
async function dropOldMp4(old) {
  if (!old) return;
  if (/^\/uploads\/[\w.-]+\.mp4$/.test(old)) fs.rmSync(path.join(UPLOAD_DIR, path.basename(old)), { force: true });
  else if (BLOB_HOST.test(old) && process.env.BLOB_READ_WRITE_TOKEN) {
    try { await require('@vercel/blob').del(old); } catch (e) { console.warn('Không xoá được bản MP4 cũ:', e.message); }
  }
}
route('POST', '/api/cards/:id/video/blob', async (req, res, ctx) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw httpError(501, 'Chưa cấu hình kho lưu trữ');
  const body = await readJson(req);
  if (!body || body.type !== 'blob.generate-client-token') throw httpError(400, 'Yêu cầu không hợp lệ');
  const card = paidVideoCard(ctx, ctx.params.id);
  rateLimit('mp4copy:' + card.userId, 20, 36e5);
  const { handleUpload } = require('@vercel/blob/client');
  const out = await handleUpload({
    body, request: req,
    onBeforeGenerateToken: async (pathname) => {
      if (pathname !== `videos/${card.id}.mp4`) throw httpError(400, 'Tên file không hợp lệ');
      return { allowedContentTypes: ['video/mp4'], maximumSizeInBytes: 400e6, addRandomSuffix: true, tokenPayload: card.id };
    },
  });
  json(res, 200, out);
});
route('POST', '/api/cards/:id/video/saved', async (req, res, ctx) => {
  const card = paidVideoCard(ctx, ctx.params.id);
  const { url } = await readJson(req);
  if (!BLOB_HOST.test(url || '') || !url.includes(`/videos/${card.id}`)) throw httpError(400, 'Đường dẫn video không hợp lệ');
  const old = card.video.mp4;
  card.video.mp4 = url;
  fixNames(card); // đã xuất MP4: khoá tên đôi (kích hoạt lúc chưa đủ tên)
  save();
  if (old !== url) await dropOldMp4(old);
  json(res, 200, { url });
});
route('POST', '/api/cards/:id/video/saved-file', async (req, res, ctx) => {
  const card = paidVideoCard(ctx, ctx.params.id);
  if (process.env.VERCEL) throw httpError(501, 'Tạm thời chưa lưu được video, bạn thử lại sau hoặc nhắn hỗ trợ nhé');
  const type = String(req.headers['content-type'] || '').split(';')[0].trim();
  if (type !== 'video/mp4') throw httpError(415, 'Chỉ nhận file MP4');
  rateLimit('mp4copy:' + card.userId, 20, 36e5);
  const buf = await readBody(req, 400e6);
  // MP4 hợp lệ có hộp "ftyp" ngay đầu file
  if (buf.length < 1000 || buf.toString('latin1', 4, 8) !== 'ftyp') throw httpError(400, 'File MP4 không hợp lệ');
  const name = `${card.userId}-video-${rid(10)}.mp4`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  const old = card.video.mp4;
  card.video.mp4 = `/uploads/${name}`;
  save();
  await dropOldMp4(old);
  json(res, 200, { url: card.video.mp4 });
});

// ---------------- trang tĩnh ----------------
// Trên Vercel các trang này được CDN trả thẳng (rewrites trong vercel.json) — thêm/đổi trang thì sửa cả hai nơi.
const PAGES = {
  '/': 'index.html', '/dang-nhap': 'auth.html', '/thiep-cua-toi': 'dashboard.html', '/admin': 'admin.html', '/mau-thiep': 'templates.html',
  '/video-dam-ngo': 'video-landing.html',
  '/slide-cuoi': 'slide-landing.html',
  '/man-hinh-led-dam-cuoi': 'led-landing.html',
  '/so-tay': 'planner.html',
  '/so-tay-cuoi': 'planner-landing.html',
  '/goi-y': 'suggest.html', // thả ảnh cưới → gợi ý thiệp
  '/video': 'video-tiktok.html', // video báo hỷ đăng TikTok, miễn phí, không cần đăng nhập (dựng trên máy khách)
  '/dieu-khoan': 'dieu-khoan.html', '/chinh-sach-bao-mat': 'chinh-sach-bao-mat.html', '/hoan-tien': 'hoan-tien.html', // trang pháp lý
};
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

function serveFile(res, file, cache, req) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return html(res, 404, renderNotice('Không tìm thấy trang', 'Đường dẫn không tồn tại.'));
    // tải từng đoạn (Range): trình duyệt / TV tua được video MP4 lưu trên máy chủ
    const m = req && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      let start = m[1] ? +m[1] : Math.max(0, st.size - +m[2]);
      let end = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes',
        'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff',
      });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(file).pipe(res);
  });
}

// trang cũ gộp vào "Video cưới" (màn LED không còn bán riêng; khách cũ vẫn sửa & chiếu ở /sua-led, /led/…)
const MOVED = { '/video-cuoi': '/video-dam-ngo', '/don-hang': '/thiep-cua-toi', '/gio-hang': '/thiep-cua-toi', '/video-cua-toi': '/thiep-cua-toi' }; // gộp: một trang "Đám cưới của tôi" // /don-hang: bỏ trang Đơn hàng, chỉ còn Giỏ hàng // video ảnh chuyển sang trang Slide cưới, mẫu chữ ở Video dạm ngõ

function serveStatic(req, res, pathname) {
  if (process.env.VERCEL && /^\/mock-/.test(pathname)) return json(res, 404, { error: 'Không tìm thấy' }); // trang nháp chỉ mở trên máy (xem .vercelignore)
  if (MOVED[pathname]) { res.writeHead(301, { Location: MOVED[pathname] }); return res.end(); }
  if (PAGES[pathname]) return serveFile(res, path.join(PUBLIC_DIR, PAGES[pathname]), 'no-cache');
  if (/^\/sua\/[\w-]+$/.test(pathname)) return serveFile(res, path.join(PUBLIC_DIR, 'editor.html'), 'no-cache');
  if (/^\/sua-led\/[\w-]+$/.test(pathname)) return serveFile(res, path.join(PUBLIC_DIR, 'led-editor.html'), 'no-cache');
  if (/^\/chon\/[\w-]+$/.test(pathname)) return redirect(res, '/mau-thiep'); // "Chọn cùng người ấy" đã bỏ
  if (/^\/tham-gia\/[\w-]+$/.test(pathname)) return serveFile(res, path.join(PUBLIC_DIR, 'join.html'), 'no-cache');
  if (/^\/sua-video\/[\w-]+$/.test(pathname)) return serveFile(res, path.join(PUBLIC_DIR, 'video-editor.html'), 'no-cache');
  if (pathname === '/js/cn-guard.js') { // chặn F12 cho khách (lib/guard.js); máy của chủ web nhận bản rỗng
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'private, no-cache', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff' });
    return res.end(stats.ownerDevice(req) ? '/* máy của chủ web: không chặn */\n' : require('./lib/guard').source);
  }
  if (pathname === '/js/lunar.js') { // dựng từ module trong bộ nhớ, không đọc tệp (xem lib/lunar.js)
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    return res.end(require('./lib/lunar').browserSource);
  }
  if (/^\/uploads\/[\w.-]+$/.test(pathname)) return serveFile(res, path.join(UPLOAD_DIR, path.basename(pathname)), 'public, max-age=31536000, immutable', req);
  const file = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return html(res, 404, renderNotice('Không tìm thấy trang', ''));
  // JS/CSS đổi theo phiên bản code: bắt trình duyệt kiểm tra lại, tránh khách chạy bản cũ
  // ảnh/font/nhạc/video ít đổi → cho trình duyệt giữ lâu (trên Vercel CDN đặt header này qua vercel.json)
  serveFile(res, file, /\.(woff2?|ttf|otf|mp3)$/.test(file) ? 'public, max-age=2592000' : /\.(jpe?g|png|webp|svg|mp4)$/.test(file) ? 'public, max-age=604800' : 'no-cache', req);
}

// ---------------- máy chủ ----------------
// Đo thời gian từng bước của một request (khởi động lạnh, chờ kho dữ liệu, nhận tệp, gửi sang Blob…):
// ghi vào header Server-Timing (xem trong DevTools) và nhật ký Vercel — để biết chậm ở đâu.
let warm = false;
function stopwatch() {
  const t0 = Date.now(), cold = !warm, marks = [];
  warm = true;
  let last = t0;
  return {
    cold,
    mark(name) { const now = Date.now(); marks.push([name, now - last]); last = now; },
    header() { return [...marks.map(([n, d]) => `${n};dur=${d}`), `total;dur=${Date.now() - t0}`, ...(cold ? ['cold'] : [])].join(', '); },
    log(label, extra = {}) { console.log(label, JSON.stringify({ cold, ...Object.fromEntries(marks), total: Date.now() - t0, ...extra })); },
  };
}

const server = http.createServer(async (req, res) => {
  const tm = stopwatch();
  restoreUrl(req); // Vercel có thể gửi request thẳng vào server này, bỏ qua `handler` bên dưới
  // chống nhúng trang vào khung của web khác (bấm lừa nút trong admin / trình sửa), không gửi đường dẫn đầy đủ sang web ngoài
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  let url, pathname;
  try { url = new URL(req.url, 'http://x'); pathname = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: 'URL lỗi' }); }
  let matched = null, params = null;
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(pathname);
    if (!m) continue;
    matched = r;
    params = Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]]));
    break;
  }
  // Kho từ xa: nạp dữ liệu mới nhất, và ghi lại trước khi trả lời (res.end chờ ghi xong).
  // Chỉ làm khi có route xử lý — file tĩnh và trang HTML không đụng tới dữ liệu nên không phải chờ kho.
  if (store.remote && matched && !matched.noDb) {
    let finish;
    // Đọc xong nội dung gửi lên rồi mới giữ khoá dữ liệu: máy khách mạng chậm không giữ khoá của cả web trong lúc gửi.
    // Tệp lớn (tải ảnh, video) không đọc sẵn — các route đó tự đọc.
    if (req.method !== 'GET' && req.method !== 'HEAD' && !/^\/api\/upload(\/|$)|\/video\//.test(pathname) && !(+req.headers['content-length'] > 1.5e6)) {
      try { req._body = await readBody(req, 1.5e6); } catch (e) { return json(res, e.status || 400, { error: e.message }); }
    }
    try {
      finish = await store.begin(req.method, pathname); tm.mark('db');
      if (req.method !== 'GET' && req.method !== 'HEAD') flushViews(); // đang giữ khoá sẵn → ghi kèm lượt xem đang gom
    } catch (e) {
      console.error(e);
      // gợi ý nguyên nhân (không lộ chuỗi kết nối) để chủ web tự sửa cấu hình
      const m = String(e && e.message || '');
      const why = /password authentication/i.test(m) ? 'sai mật khẩu trong POSTGRES_URL'
        : /tenant|user .* not found/i.test(m) ? 'sai tên người dùng/mã dự án trong POSTGRES_URL (phải là postgres.<mã dự án mới>)'
        : /ENOTFOUND|EAI_AGAIN|ENETUNREACH|getaddrinfo/i.test(m) ? 'sai địa chỉ máy chủ trong POSTGRES_URL (dùng Transaction pooler)'
        : /timeout|ETIMEDOUT|ECONNREFUSED/i.test(m) ? 'máy chủ cơ sở dữ liệu không trả lời (sai cổng hoặc dự án đang tạm dừng)'
        : /invalid url|URI|URL/i.test(m) ? 'chuỗi POSTGRES_URL không hợp lệ (mật khẩu có ký tự đặc biệt?)'
        : 'lỗi khác, xem Logs trên Vercel';
      console.error('[db] ' + why); // gợi ý chỉ ghi vào Logs (chủ web xem trên Vercel), không trả cho người ngoài
      return json(res, 503, { error: 'Không kết nối được cơ sở dữ liệu, vui lòng thử lại' });
    }
    // Trả lời chỉ gửi đi sau khi ghi dữ liệu xong. Ghi thất bại → trả 503 thay cho câu trả lời "thành công" đã soạn
    // (webhook thanh toán báo thành công mà chưa lưu là mất giao dịch). Muốn vậy dòng đầu (mã trạng thái + header)
    // phải giữ lại tới lúc đó; route nào ghi dần nội dung (res.write) thì gửi dòng đầu ngay như cũ.
    const end = res.end.bind(res);
    const writeHead = res.writeHead.bind(res);
    const write = res.write.bind(res);
    let head = null;
    let ending = false;
    const flushHead = () => { if (head) { const h = head; head = null; writeHead(...h); } };
    res.writeHead = (...a) => { head = a; return res; };
    res.write = (...a) => { flushHead(); return write(...a); };
    res.end = (...a) => {
      if (ending) return res;
      ending = true;
      // thông báo gửi sau khi đã ghi xong, trước khi trả lời (Vercel dừng hàm ngay khi trả lời xong)
      finish().then(() => sendPush(res)).then(() => { flushHead(); end(...a); }, (e) => {
        console.error('Lỗi ghi dữ liệu:', e);
        if (res.headersSent) return end(...a); // đã gửi dở nội dung → không đổi được nữa
        writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        end(JSON.stringify({ error: 'Chưa lưu được, bạn thử lại sau ít giây nhé' }));
      });
      return res;
    };
  }
  try {
    if (matched) {
      const user = matched.noDb ? null : auth.currentUser(req);
      const ctx = {
        query: url.searchParams,
        user,
        admin: adminAuth.byEmail() ? adminAuth.isAdminUser(user, user && auth.viaGoogle(req)) : adminAuth.check(req),
        guest: guestId(req),
        ip: (process.env.VERCEL && (req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress, // chỉ tin X-Forwarded-For khi chạy sau Vercel (tự chạy: ai cũng giả được để lách giới hạn)
        params,
        tm,
      };
      await matched.handler(req, res, ctx);
      if (!store.remote) sendPush(res);
      return;
    }
    if (pathname.startsWith('/api/')) { console.warn('API 404:', req.method, req.url); throw httpError(404, 'Không có API này'); }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw httpError(405, 'Không hỗ trợ');
    serveStatic(req, res, pathname);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (res.headersSent) return res.end();
    json(res, status, { error: status === 500 ? 'Lỗi máy chủ, vui lòng thử lại' : e.message, ...(e.choose ? { choose: true } : {}) });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`${config.brand} đang chạy tại ${BASE_URL} (cổng ${PORT})`));
}
// Xuất dạng hàm (req, res) để chạy được cả trên Vercel; vẫn có listen/close cho chạy thường và kiểm thử.
// Trên Vercel, mọi đường dẫn được rewrite vào một hàm; đường dẫn gốc được gửi kèm ở ?__p=
// (xem vercel.json), Vercel còn tự thêm ?path=. Khôi phục lại req.url để bộ định tuyến khớp đúng.
function restoreUrl(req) {
  if (!req.url || !req.url.includes('__p=')) return;
  const u = new URL(req.url, 'http://x');
  let p = u.searchParams.get('__p') || '/';
  if (!p.startsWith('/')) p = '/' + p;
  u.searchParams.delete('__p');
  u.searchParams.delete('path');
  const q = u.searchParams.toString();
  req.url = p + (q ? '?' + q : '');
}
const handler = (req, res) => server.emit('request', req, res);
handler.server = server;
handler.listen = (...a) => server.listen(...a);
handler.close = (...a) => server.close(...a);
handler.address = () => server.address();
module.exports = handler;
