// Máy dựng mẫu "canvas" nhập từ mehappy.vn (tools/mehappy-import.js → templates/mh/<slug>.json).
// Bản gốc là trang kéo thả: mỗi khối (section) cao cố định, phần tử con đặt toạ độ tuyệt đối trên khung rộng W (~400px),
// trên điện thoại hẹp hơn W thì khung nằm giữa và bị cắt hai mép (giống bản gốc). Chữ/ảnh có `initField` được thay bằng
// dữ liệu thiệp (tên, bố mẹ, địa chỉ, ngày giờ, lễ, tài khoản…); ô không có dữ liệu thì ẩn. Các khối động (đếm ngược,
// lịch, album, xác nhận, lưu bút, mừng cưới) dựng lại bằng đúng móc của card.js (#rsvpForm, #wishForm, .ph[data-i]…).
const { esc } = require('./util');
const { inviteWord, matchCase } = require('./carddata');
const { lunarText } = require('./lunar');
const banksMod = require('./banks');
const BANKS = Array.isArray(banksMod) ? banksMod : (banksMod.banks || []);

const px = (v, d = 0) => { if (v === null || v === undefined || v === '') return d; const n = typeof v === 'number' ? v : parseFloat(String(v)); return Number.isFinite(n) ? n : d; };
const arr4 = (v, d = 0) => (Array.isArray(v) ? v.map((x) => px(x, d)) : [px(v, d), px(v, d), px(v, d), px(v, d)]);
const col = (c) => (c && typeof c === 'object' ? `rgba(${c.r},${c.g},${c.b},${c.a === undefined ? 1 : c.a})` : (typeof c === 'string' ? c : ''));
const pad2 = (n) => String(n).padStart(2, '0');
const WD = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const parts = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? { y: m[1], m: m[2], d: m[3] } : null; };
const weekday = (iso) => { const p = parts(iso); return p ? WD[new Date(Date.UTC(+p.y, +p.m - 1, +p.d)).getUTCDay()] : ''; };
const dmy = (iso, sep = '/') => { const p = parts(iso); return p ? `${p.d}${sep}${p.m}${sep}${p.y}` : ''; };
const clock = (t) => (/^\d{2}:\d{2}$/.test(t || '') ? t : '');
const bankName = (bin) => (BANKS.find((b) => b.bin === bin) || {}).name || '';
const qrUrl = (p, who) => (p && p.qr ? p.qr : p && p.bin && p.acc ? `https://img.vietqr.io/image/${p.bin}-${encodeURIComponent(p.acc)}-qr_only.png?accountName=${encodeURIComponent(p.holder || '')}&addInfo=${encodeURIComponent('Mung cuoi ' + who)}` : '');
// "10:00 - Chủ Nhật, Ngày 20/12/2026" — định dạng ngày giờ đầy đủ của bản gốc
const fullDT = (iso, t) => { const w = weekday(iso); if (!w) return ''; const c = clock(t); return `${c ? c + ' - ' : ''}${w}, Ngày ${dmy(iso)}`; };
const lunarOf = (iso) => { try { return iso ? lunarText(iso) : ''; } catch (e) { return ''; } };
const HON = /^\s*(ông|bà)\s*[:.]?\s+/i;
const parent = (name, orig) => (name && !HON.test(String(orig).replace(/<[^>]+>/g, '')) ? String(name).replace(HON, '') : name || '');
// link của bản gốc trỏ về trang/mạng xã hội của nơi bán mẫu (mehappy, messenger, facebook, zalo) — không để lọt ra thiệp khách
const FOREIGN = /mehappy\.vn|messenger\.com|(^|\/\/|\.)m\.me\/|facebook\.com|fb\.com|zalo\.me/i;
const firstEv = (p) => (p.events || []).find((e) => e && e.eventType && e.eventType !== 'none');
const nodeText = (n) => [n.props && n.props.text, ...(n.children || []).map(nodeText)].filter(Boolean).join(' ');
// popup chỉ để chiếu video mẫu của bản gốc (thiệp chưa có ô video của cô dâu chú rể) và khối giới thiệu mở popup ấy → bỏ cả hai
function deadParts(json) {
  const pops = new Set(), secs = new Set();
  const has = (n, f) => !!n && (f(n) || (n.children || []).some((k) => has(k, f)));
  const walk = (n) => { if (!n || typeof n !== 'object') return; if (n.type === 'Popup' && has(n, (k) => k.type === 'Video')) pops.add(n.id); (n.children || []).forEach(walk); };
  json.sections.forEach(walk);
  const opensDead = (k) => { const e = firstEv(k.props || {}); return !!e && e.eventType === 'open-popup' && pops.has(e.popupId); };
  const foreign = (k) => { const e = firstEv(k.props || {}); return !!e && e.eventType === 'link' && FOREIGN.test(e.url || ''); };
  json.sections.forEach((s) => {
    if (s.type !== 'Sections') return;
    const kids = s.children || [];
    // khối "Xem video cưới" (chữ + nút phát) hoặc khối chỉ toàn link về bản gốc (chân trang "Powered by…")
    if (kids.some((k) => has(k, opensDead)) || (kids.length && kids.every(foreign))) secs.add(s.id);
  });
  return { pops, secs };
}

// Phần mừng cưới của bản gốc (tắt "Mừng cưới" trong trình sửa thì ẩn hết): popup có ô tài khoản / mã QR, khung nhóm chỉ chứa
// ô tài khoản (khung QR in thẳng trên thiệp), nút mở popup đó, và chữ "Gửi mừng cưới", "Hộp mừng cưới", "Wedding gift"…
const BANK_F = /BankInfo\./;
const GIFT_TXT = /^(?!.*lời\s+chúc).*((gửi|hộp|quà|mở\s+hộp)\s+(quà\s+)?mừng\s+cưới|^\s*mừng\s+cưới\s*(đến|tới)?|wedding\s+gift|mã\s+qr|^\s*mừng\s+cưới\s*$)/iu;
function giftParts(json) {
  const pops = new Set(), boxes = new Set();
  const fields = (n, out = []) => { if (!n) return out; const f = (n.props || {}).initField; if (f && f !== 'none') out.push(f); (n.children || []).forEach((k) => fields(k, out)); return out; };
  const hasForm = (n) => !!n && (/^(RSVPForm|WishForm|WishList|Form)$/.test(n.type) || (n.children || []).some(hasForm));
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    const fs = fields(n);
    if (n.type === 'Popup' && fs.some((f) => BANK_F.test(f))) { pops.add(n.id); return; }
    if (/^(Group|GroupV2|GroupV3|Container)$/.test(n.type) && fs.length && fs.every((f) => BANK_F.test(f)) && !hasForm(n)) { boxes.add(n.id); return; }
    (n.children || []).forEach(walk);
  };
  json.sections.forEach(walk);
  return { pops, boxes };
}
// ---------- gắn dữ liệu thiệp vào ô có initField ----------
// lễ tiệc: "Tiệc cưới" / "Khai tiệc", không có thì lễ cuối (bỏ dòng giữ chỗ "+ Thêm lễ" của trình sửa)
function partyOf(d) {
  const evs = (d.events || []).filter((e) => e && !/^\+\s/.test(e.name || ''));
  return evs.find((e) => /khai tiệc|tiệc cưới/i.test(e.name)) || evs.find((e) => /tiệc/i.test(e.name)) || evs[evs.length - 1] || null;
}
// trả về chuỗi (có thể rỗng = ẩn ô) hoặc undefined = không gắn, giữ chữ gốc
// ngày giờ theo đúng kiểu viết của chữ mẫu ("10:00 Thứ 6 ngày 05 thg 06, 2026", "17h00 Thứ 3, ngày 03/03/2026"):
// thay ngày, giờ, thứ; thiệp chưa có giờ thì bỏ giờ. null = chữ mẫu không có ngày nhận ra được.
function restyleDT(orig, iso, time) {
  const p = parts(iso); if (!p) return null;
  let t = plain(orig), hit = false;
  t = t.replace(/(\d{1,2})\s*thg\s*(\d{1,2})\s*,?\s*(\d{4})/iu, () => { hit = true; return `${p.d} thg ${p.m}, ${p.y}`; });
  t = t.replace(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/iu, (x) => { hit = true; return matchCase(`Ngày ${+p.d} Tháng ${+p.m} Năm ${p.y}`, x); });
  t = t.replace(RX_DATE, (x, a, sep) => { hit = true; return `${p.d}${sep.trim() || sep}${p.m}${sep.trim() || sep}${p.y}`; }); RX_DATE.lastIndex = 0;
  if (!hit) return null;
  const c = clock(time);
  t = t.replace(RX_TIME, (x, a, sep) => (c ? c.replace(':', sep.trim() || ':') : '\u0000')); RX_TIME.lastIndex = 0;
  t = t.replace(/\u0000[\s\-–,]*/u, '');
  t = t.replace(RX_WD, (x) => matchCase(weekday(iso), x)); RX_WD.lastIndex = 0;
  return t.trim();
}
function bindText(field, ctx, env, orig = '') {
  if (!field || field === 'none') return undefined;
  const d = ctx.d, g = d.groom, b = d.bride;
  const ev = (i) => d.events[i] || null;
  const who = /^bride/.test(field) ? 'bride' : 'groom';
  const card = env && env.card; // đang dựng một thẻ lễ: ngày / giờ / địa chỉ theo lễ của thẻ
  const dateOf = () => (card ? card.date || d.date : d.date), timeOf = () => (card ? card.time : d.time);
  if (card && /^((groom|bride)Location|location)$/.test(field)) return card.address || card.place || '';
  // giữ dấu phân cách ngày của bản gốc ("16 . 05 . 2027", "20/12/2026", "20-12-2026")
  const sep = (/^\s*\d{1,2}(\s*[./-]\s*)\d{1,2}\1\d{4}/.exec(String(orig).replace(/<[^>]+>/g, '')) || [])[1] || '/';
  const dmyS = (iso) => dmy(iso, sep);
  switch (field) {
    case 'groom': return ctx.g;
    case 'bride': return ctx.b;
    // bố mẹ: bản gốc thường ghi "Ông:" ở ô riêng và tên trần ở ô này → bỏ "Ông/Bà" đầu tên nếu ô gốc không có
    case 'groomParents.father': return parent(g.father, orig); case 'groomParents.mother': return parent(g.mother, orig);
    case 'brideParents.father': return parent(b.father, orig); case 'brideParents.mother': return parent(b.mother, orig);
    case 'groomLocation': return g.address; case 'brideLocation': return b.address;
    case 'groomDescription': case 'brideDescription': return d.story || ''; // chưa có câu chuyện: ẩn (trước: giữ đoạn giới thiệu mẫu của bản gốc)
    case 'location': return (ev(0) && (ev(0).place || ev(0).address)) || ''; // bản gốc: "Tại: Tư gia nhà trai" (nơi tổ chức)
    case 'date': return dmyS(dateOf());
    case 'groomBankInfo.accountHolder': return d.gifts.groom.holder; case 'brideBankInfo.accountHolder': return d.gifts.bride.holder;
    case 'groomBankInfo.accountNumber': return d.gifts.groom.acc; case 'brideBankInfo.accountNumber': return d.gifts.bride.acc;
    case 'groomBankInfo.bankName': return bankName(d.gifts.groom.bin); case 'brideBankInfo.bankName': return bankName(d.gifts.bride.bin);
    default: break;
  }
  let m = /^events\.(\d+)\.(title|dateText|venueLabel|location|lunarDateTime)$/.exec(field);
  if (m) {
    // mẫu có khu địa điểm mà không in tên lễ (tiêu đề viết sẵn "Tiệc cưới sẽ tổ chức tại") → luôn là lễ tiệc,
    // không phụ thuộc thứ tự lễ người dùng nhập
    const e = env.venueParty && /venueLabel|location/.test(m[2]) ? partyOf(d) : ev(+m[1]); if (!e) return '';
    switch (m[2]) {
      case 'title': return e.name; case 'venueLabel': return e.place; case 'location': return e.address;
      case 'dateText': return fullDT(e.date || d.date, e.time); case 'lunarDateTime': return lunarOf(e.date || d.date);
      default: return '';
    }
  }
  // cả kiểu viết thường không tiền tố nhà trai / nhà gái (solarHour, solarDay… — trước bị bỏ qua: thiệp in ngày mẫu)
  m = /^(groom|bride)?(Solar|Lunar|solar|lunar)(DateTimeFormat1|DateTimeFormat2|DateTime|DateShort|DayOfWeek|Hour|Day|Month|Year|Time)$/.exec(field);
  if (m) {
    const iso = dateOf(), p = parts(iso); if (!p) return '';
    switch (m[2][0].toUpperCase() + m[2].slice(1) + m[3]) {
      case 'SolarDateTimeFormat1': return restyleDT(orig, iso, timeOf()) || `Ngày ${+p.d} Tháng ${+p.m} Năm ${p.y}`;
      case 'SolarDateTimeFormat2': return restyleDT(orig, iso, timeOf()) || fullDT(iso, timeOf());
      case 'SolarDateTime': return fullDT(iso, timeOf());
      case 'SolarDateShort': return dmyS(iso);
      case 'SolarDayOfWeek': return weekday(iso);
      case 'SolarHour': return clock(timeOf());
      case 'SolarDay': return p.d; case 'SolarMonth': return p.m; case 'SolarYear': return p.y;
      case 'LunarTime': case 'LunarDateTime': return lunarOf(iso);
      default: return '';
    }
  }
  void who;
  return undefined;
}
function bindImage(field, ctx) {
  if (!field || field === 'none') return undefined;
  const d = ctx.d;
  const photos = d.photos || [];
  switch (field) {
    // chân dung riêng: thiệp không có ô này → lấy 2 ảnh cuối album (bản xem thử xếp chân dung của bản gốc vào cuối)
    case 'groomAvatarUrl': return photos.length >= 2 ? photos[photos.length - 2] : (d.cover || photos[0] || '');
    case 'brideAvatarUrl': return photos.length >= 2 ? photos[photos.length - 1] : (d.cover || photos[0] || '');
    case 'groomBankInfo.qrCodeImage': return qrUrl(d.gifts.groom, ctx.g);
    case 'brideBankInfo.qrCodeImage': return qrUrl(d.gifts.bride, ctx.b);
    default: break;
  }
  const m = /^events\.(\d+)\.imageUrl$/.exec(field);
  if (m) return photos[(+m[1] + 2) % Math.max(1, photos.length)] || d.cover || '';
  if (field === 'photos') return photos[0] || '';
  return undefined;
}

// ---------- font ----------
const GENERIC = /^(inherit|initial|serif|sans-serif|cursive|monospace|system-ui|arial|helvetica|times new roman|times|georgia|verdana|tahoma)$/i;
const GOOGLE_ALIAS = { 'Source Sans Pro': 'Source Sans 3' };
function fontCss(fam, env) {
  if (!fam) return '';
  const s = String(fam).trim();
  if (env.fontMap[s]) return `'${s.replace(/\.(ttf|otf|woff2?)$/i, '')}'`; // font file của bản gốc (nháy đơn vì nằm trong style="…")
  // chuỗi CSS: "Quicksand, sans-serif" → ghi nhớ họ Google để nạp
  const first = s.split(',')[0].replace(/["']/g, '').trim();
  if (first && !GENERIC.test(first) && !/\.(ttf|otf)$/i.test(first)) env.google.add(GOOGLE_ALIAS[first] || first);
  return (GOOGLE_ALIAS[first] ? s.replace(first, GOOGLE_ALIAS[first]) : s).replace(/"/g, "'");
}

// ---------- phần tử ----------
// form / danh sách lời chúc rộng quá khung thiết kế (bản gốc đặt lệch) → co lại, chừa lề hai bên bằng nhau
function fitW(p, env) {
  const x = px(p.left), w = px(p.width);
  return x >= 0 && w && env && env.W && x + w > env.W ? { ...p, width: Math.max(120, env.W - 2 * x) } : p;
}
function baseStyle(p, extra = '') {
  const st = [`left:${px(p.left)}px`, `top:${px(p.top)}px`];
  if (p.width !== undefined && p.width !== '' && p.width !== 'auto') st.push(`width:${px(p.width)}px`);
  if (p.height !== undefined && p.height !== '' && p.height !== 'auto') st.push(`height:${px(p.height)}px`);
  const tf = [];
  if (p.rotate) tf.push(`rotate(${px(p.rotate)}deg)`);
  if (p.flipX) tf.push('scaleX(-1)'); if (p.flipY) tf.push('scaleY(-1)');
  if (tf.length) st.push(`transform:${tf.join(' ')}`);
  if (p.opacity !== undefined && p.opacity !== null && p.opacity !== '' && +p.opacity !== 100 && +p.opacity !== 1) st.push(`opacity:${+p.opacity > 1 ? +p.opacity / 100 : +p.opacity}`);
  if (p.zIndex) st.push(`z-index:${px(p.zIndex)}`);
  if (p.hidden || (p.style && p.style.display === 'none')) st.push('display:none');
  const r = p.borderRadius !== undefined ? arr4(p.borderRadius) : (p.radius !== undefined ? arr4(p.radius) : null);
  if (r && r.some((x) => x)) st.push(`border-radius:${r.map((x) => x + 'px').join(' ')}`);
  const bw = p.borderWidth !== undefined ? arr4(p.borderWidth) : null;
  if (bw && bw.some((x) => x) && p.borderColor) st.push(`border-style:${p.borderStyle || 'solid'}`, `border-width:${bw.map((x) => x + 'px').join(' ')}`, `border-color:${col(p.borderColor)}`);
  if (p.backgroundType === 'image' && p.backgroundImage) st.push(`background:url('${esc(p.backgroundImage)}') ${p.backgroundPosition || 'center'}/cover no-repeat`);
  else if (p.backgroundType === 'gradient' && p.gradientColor1) st.push(`background:linear-gradient(${px(p.gradientAngle, 90)}deg,${col(p.gradientColor1)},${col(p.gradientColor2)})`);
  else if (p.backgroundColor && p.backgroundColor !== 'transparent') st.push(`background-color:${col(p.backgroundColor)}`);
  if (p.boxShadow) st.push(`box-shadow:${p.boxShadow}`);
  if (extra) st.push(extra);
  return st.join(';');
}
function textStyle(p, env) {
  const st = [];
  if (p.fontSize) st.push(`font-size:${px(p.fontSize)}px`);
  if (p.fontFamily) st.push(`font-family:${fontCss(p.fontFamily, env)}`);
  if (p.color) st.push(`color:${col(p.color)}`);
  if (p.textAlign) st.push(`text-align:${p.textAlign}`);
  if (p.fontWeight) st.push(`font-weight:${p.fontWeight}`);
  if (p.fontStyle && p.fontStyle !== 'normal') st.push(`font-style:${p.fontStyle}`);
  if (p.lineHeight) st.push(`line-height:${p.lineHeight}`);
  if (p.letterSpacing && px(p.letterSpacing)) st.push(`letter-spacing:${px(p.letterSpacing)}px`);
  if (p.textTransform && p.textTransform !== 'none') st.push(`text-transform:${p.textTransform}`);
  if (p.textDecoration && p.textDecoration !== 'none') st.push(`text-decoration:${p.textDecoration}`);
  if (p.textShadow && p.textShadow.enabled) st.push(`text-shadow:${px(p.textShadow.x)}px ${px(p.textShadow.y)}px ${px(p.textShadow.blur)}px ${col(p.textShadow.color)}`);
  return st.join(';');
}
// sự kiện bấm → thuộc tính data-mh (public/card/mh.js xử lý) hoặc bọc thẻ <a>
function eventAttrs(p, ctx, env) {
  const evs = (p.events || []).filter((e) => e && e.eventType && e.eventType !== 'none');
  if (!evs.length) return { attr: '', href: '' };
  const e = evs[0];
  const d = ctx.d;
  switch (e.eventType) {
    case 'navigate-section': return { attr: ` data-mh="nav" data-to="mh-${esc(e.sectionId || '')}"` };
    case 'open-popup': return { attr: ` data-mh="popup" data-to="mh-pop-${esc(e.popupId || '')}"` };
    case 'open-lightbox': return { attr: ` data-mh="lb" data-src="${esc(e.lightboxImageUrl || '')}"` };
    case 'open-album-modal': return { attr: ' data-mh="album"' };
    case 'toggle-element': return { attr: ` data-mh="toggle" data-show="${esc((e.showElementIds || '').split(/\s+/).filter(Boolean).join(','))}" data-hide="${esc((e.hideElementIds || '').split(/\s+/).filter(Boolean).join(','))}"` };
    case 'open-card': return { attr: ' data-mh="open"' };
    case 'copy-clipboard': {
      const f = e.copyAutoFillField || '';
      const v = f === 'groomBankInfo.accountNumber' ? d.gifts.groom.acc : f === 'brideBankInfo.accountNumber' ? d.gifts.bride.acc : (e.defaultValue || '');
      return { attr: v ? ` data-copy="${esc(v)}"` : '' };
    }
    case 'link': {
      const m = /^events\.(\d+)\.mapUrl$/.exec(e.autoFillField || '');
      if (env && env.card && !m && (/GoogleMapUrl$/.test(e.autoFillField || '') || /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/i.test(e.url || ''))) {
        const c = env.card; return { attr: '', href: c.mapUrl || (c.address || c.place ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.address || c.place) : '') };
      }
      // nút chỉ đường về nhà trai / nhà gái: theo địa chỉ hai nhà của thiệp (trước: rơi vào link cứng của mẫu → cả hai nút cùng chỉ một lễ)
      const side = /^(groom|bride)GoogleMapUrl$/.exec(e.autoFillField || '');
      if (side) { const a = (d[side[1]] || {}).address; if (a) return { attr: '', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a) }; }
      let href = e.url || '';
      // link Google Maps viết cứng của bản gốc (địa điểm mẫu) → địa điểm lễ đầu tiên của thiệp
      const fixedMap = !m && /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/i.test(href);
      if (fixedMap) { const ev = d.events.find((x) => x.mapUrl || x.address); href = ev ? (ev.mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ev.address)) : ''; }
      if (m) { const ev = d.events[+m[1]]; href = ev ? (ev.mapUrl || (ev.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ev.address) : '')) : ''; }
      return { attr: '', href };
    }
    case 'add-to-calendar': {
      const ev = (env && env.card) || d.events.find((x) => x.name && e.calendarTitle && x.name.trim().toLowerCase() === String(e.calendarTitle).trim().toLowerCase()) || d.events[0];
      const iso = (ev && ev.date) || d.date, p = parts(iso); if (!p) return { attr: '', href: '' };
      const [h, mi] = (clock((ev && ev.time) || d.time) || '09:00').split(':');
      const q = new URLSearchParams({ action: 'TEMPLATE', text: (ev && ev.name) || e.calendarTitle || 'Lễ cưới', dates: `${p.y}${p.m}${p.d}T${h}${mi}00/${p.y}${p.m}${p.d}T${pad2(Math.min(23, +h + 3))}${mi}00`, ctz: 'Asia/Ho_Chi_Minh', location: (ev && (ev.address || ev.place)) || e.calendarLocation || '' });
      return { attr: '', href: 'https://calendar.google.com/calendar/render?' + q };
    }
    case 'call': return { attr: '', href: '' }; // thiệp không có số điện thoại — bỏ
    default: return { attr: '', href: '' };
  }
}
// Nút chuyển ẩn / hiện (toggle-element) của bản gốc gọi phần tử theo tên riêng (custom.customId), không theo id.
// data-cid = tên riêng; data-off = đang ẩn lúc mở thiệp (public/card/mh.js bật / tắt khi bấm nút)
const cidOf = (n) => (n && n.custom && n.custom.customId) || '';
function idAttr(n, env) {
  const cid = cidOf(n), off = cid && env && env.tg && env.tg.off.has(cid);
  return `id="mh-${esc(n.id)}"${cid ? ` data-cid="${esc(cid)}"` : ''}${off ? ' data-off="1"' : ''}`;
}
// trạng thái ban đầu: khối bản gốc để ẩn (hidden) là kết quả của một lần bấm nút chuyển → áp đúng lần bấm đó cho cả nhóm
// (vd. mhradiant: thiệp nhà gái ẩn ⇒ nút "Nhà Trai" đang chọn hiện, nút "Nhà Trai" chưa chọn ẩn)
function toggleState(json) {
  const evs = [], hidden = new Set(), all = new Set();
  const list = (v) => String(v || '').split(/\s+/).filter(Boolean);
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    const p = n.props || {}, cid = cidOf(n);
    if (cid && p.hidden) hidden.add(cid);
    (p.events || []).forEach((e) => { if (e && e.eventType === 'toggle-element') { const ev = { show: list(e.showElementIds), hide: list(e.hideElementIds) }; evs.push(ev); ev.show.concat(ev.hide).forEach((x) => all.add(x)); } });
    (n.children || []).forEach(walk);
  };
  json.sections.forEach(walk);
  // khối ẩn sẵn giữ nguyên ẩn; mỗi nhóm nút chuyển: lần bấm nào ẩn một khối ẩn sẵn mà không mở khối ẩn sẵn nào khác
  // chính là trạng thái lúc mở thiệp → áp lần bấm đó (mhbustle: "Chú rể"/"Cô dâu" đều ẩn tới khi bấm; lịch cưới nhà trai hiện trước)
  const off = new Set([...hidden].filter((x) => all.has(x)));
  evs.forEach((e) => {
    if (!e.hide.some((x) => hidden.has(x)) || e.show.some((x) => hidden.has(x))) return;
    e.hide.forEach((x) => off.add(x)); e.show.forEach((x) => off.delete(x));
  });
  return { off, targets: all };
}
// Khối "Timeline" của bản gốc: giờ + tên từng mục viết cứng (10:00 Đón khách, 11:00 Lễ thành hôn…), không nối với lịch của thiệp
// → khách thấy giờ giả, sửa lễ trong trình sửa không đổi gì. Dò các ô giờ (≥ 2 ô chỉ có "hh:mm" cùng một khối), ghép mỗi ô với
// ô chữ tên mục ngay dưới / cạnh nó, rồi lấy lần lượt các lễ của thiệp; mục thừa (thiệp ít lễ hơn) ẩn luôn biểu tượng cùng hàng.
const TL_TIME = /^\s*\d{1,2}\s*[:hg]\s*\d{2}\s*$/;
const plain = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
function timelineMap(json) {
  const map = new Map(); // id node → { row, kind: 'time' | 'name' | 'deco' }
  const isTxt = (k) => (k.type === 'Text' || k.type === 'div') && k.props && !k.props.initField;
  const box = (k) => { const q = k.props || {}; const t = px(q.top), h = px(q.height, px(q.fontSize, 16) * 1.5); return { t, b: t + h, l: px(q.left), r: px(q.left) + px(q.width, 120) }; };
  const walk = (n) => {
    const kids = n.children || [];
    const times = kids.filter((k) => isTxt(k) && TL_TIME.test(plain(k.props.text)));
    if (times.length >= 2) {
      const used = new Set(), rows = [];
      times.forEach((tm) => {
        const a = box(tm);
        let best = null, bd = 1e9;
        kids.forEach((k) => {
          if (k === tm || used.has(k) || !isTxt(k) || TL_TIME.test(plain(k.props.text))) return;
          const txt = plain(k.props.text); if (txt.length < 2 || txt.length > 40) return;
          const b = box(k), dy = b.t - a.t, dx = Math.abs(b.l - a.l);
          if (dy < -10 || dy > 70 || dx > 140) return;
          if (dy + dx * 0.3 < bd) { bd = dy + dx * 0.3; best = k; }
        });
        if (best) used.add(best);
        const b2 = best ? box(best) : a;
        rows.push({ tm, nm: best, top: Math.min(a.t, b2.t), bot: Math.max(a.b, b2.b) });
      });
      rows.sort((x, y) => x.top - y.top).forEach((r, i) => {
        map.set(r.tm.id, { row: i, kind: 'time' });
        if (r.nm) map.set(r.nm.id, { row: i, kind: 'name' });
        // biểu tượng / ảnh nhỏ / chấm cùng hàng: ẩn theo mục khi thiệp không có lễ đó
        kids.forEach((k) => {
          if (map.has(k.id) || !/^(Icon|Image|Container|Group)$/.test(k.type)) return;
          const b = box(k), cy = (b.t + b.b) / 2;
          if (px((k.props || {}).width) < 160 && cy > r.top - 40 && cy < r.bot + 50) map.set(k.id, { row: i, kind: 'deco' });
        });
      });
    }
    kids.forEach(walk);
  };
  json.sections.forEach(walk);
  return map;
}
// Thẻ lễ của bản gốc: một nhóm (GroupV2 / Container…) có đúng một tiêu đề lễ viết cứng ("Lễ Vu Quy", "Tiệc Cưới Nhà Trai")
// kèm ô ngày / giờ / địa chỉ theo nhà trai – nhà gái (groomSolar…, brideLocation…) — bản gốc không gắn thẻ với lễ nào nên
// mọi thẻ cùng in ngày cưới chính, nơi tổ chức viết cứng. Gắn mỗi thẻ với một lễ của thiệp (cùng tên trước, rồi theo thứ tự);
// thẻ thừa (thiệp ít lễ hơn) thì ẩn.
const EV_TITLE = /^(lễ|tiệc|đám)\s+[\p{L}\s]{2,26}$/iu;
const EV_NOT = /\b(được|tổ\s+chức|cử\s+hành|của|vào|tại|chúng|mời)\b/iu;
const EV_FIELD = /^(groom|bride)?(Solar|Lunar)|^(groom|bride)Location$|^location$/;
const PLACE_TXT = /^(tại\s*:?\s*)?(tư\s+gia|nhà\s+hàng|trung\s+tâm|khách\s+sạn|sảnh|nhà\s+văn\s+hoá|nhà\s+văn\s+hóa)\b/iu;
function eventCards(json) {
  const cards = []; // { id, title, place, top, order }
  let order = 0;
  const flat = (n, out) => { if (!n) return out; out.push(n); (n.children || []).forEach((c) => flat(c, out)); return out; };
  const walk = (n, secTop) => {
    if (!n) return;
    const kids = n.children || [];
    if (/^(Group|GroupV2|GroupV3|Container)$/.test(n.type) && kids.length) {
      const all = flat(n, []).slice(1);
      const titles = all.filter((k) => (k.type === 'Text' || k.type === 'div') && k.props && !k.props.initField && EV_TITLE.test(plain(k.props.text)) && !EV_NOT.test(plain(k.props.text)));
      const hasEv = all.some((k) => /^events\.\d+\./.test((k.props || {}).initField || ''));
      const hasField = all.some((k) => EV_FIELD.test((k.props || {}).initField || ''));
      if (titles.length === 1 && hasField && !hasEv) {
        const place = all.filter((k) => (k.type === 'Text' || k.type === 'div') && k.props && !k.props.initField && PLACE_TXT.test(plain(k.props.text))).map((k) => k.id);
        cards.push({ id: n.id, title: titles[0].id, name: plain(titles[0].props.text), place, top: secTop + px((n.props || {}).top), order: order++ });
        return; // thẻ lồng trong thẻ: không xét tiếp
      }
    }
    kids.forEach((k) => walk(k, secTop));
  };
  let acc = 0;
  (json.sections || []).forEach((sec) => { walk(sec, acc); acc += px((sec.props || {}).height, 0); });
  return cards.sort((a, b) => a.top - b.top || a.order - b.order);
}
// thẻ → lễ của thiệp: trùng tên (không phân biệt hoa thường) trước, còn lại theo thứ tự
function assignCards(cards, d) {
  const evs = tlEvents(d), used = new Set(), out = new Map();
  const key = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  cards.forEach((c) => { const i = evs.findIndex((e, j) => !used.has(j) && key(e.name) === key(c.name)); if (i >= 0) { used.add(i); out.set(c.id, { ...evs[i], pos: i }); } });
  cards.forEach((c) => { if (out.has(c.id)) return; const i = evs.findIndex((e, j) => !used.has(j)); if (i >= 0) { used.add(i); out.set(c.id, { ...evs[i], pos: i }); } else out.set(c.id, null); });
  return out;
}
// Chữ chỉ gồm ngày / giờ / thứ (không có chữ khác) viết cứng của bản gốc: nằm trong khối của đúng một lễ (khối có ô gắn
// events.N.*) → thay bằng ngày giờ của lễ đó, giữ kiểu viết ("Vào Chủ Nhật - 11:45" → "Vào Thứ Bảy - 18:00");
// ngoài khối lễ: ngày → ngày cưới (một ngày) hoặc ẩn (mốc chuyện tình nhiều ngày, giờ lẻ không rõ của lễ nào).
// Trả về: undefined = giữ nguyên (không phải chữ ngày giờ); '' = ẩn; chuỗi = chữ mới.
const RX_DATE = /(\d{1,2})(\s*[./\-︱|]\s*)(\d{1,2})\s*[./\-︱|]\s*(\d{4})/g; // cả kiểu "15︱06 ︱2025"
const RX_TIME = /(\d{1,2})(\s*[:h]\s*)(\d{2})(?!\d)/g;
const RX_WD = /(thứ\s+(hai|ba|tư|năm|sáu|bảy|[2-7])(?!\d)|chủ\s+nhật|\bcn\b)/giu;
const RX_HOUR = /(\d{1,2})(\s*)(giờ)(?![\s:]*\d)/giu; // "11 Giờ"
function fixedDateTime(html, ctx, evCtx) {
  const t = plain(html);
  if (!t || t.length > 60) return undefined;
  const rest = t.replace(RX_DATE, '').replace(RX_TIME, '').replace(RX_HOUR, '').replace(RX_WD, '').replace(/(^|\s)(vào|lúc|ngày|giờ|tháng|năm|nhà\s+trai|nhà\s+gái)(?=\s|$)/giu, ' ').replace(/[\s\-–—,.:|︱/·]+/g, '');
  const hasDate = RX_DATE.test(t); RX_DATE.lastIndex = 0;
  const hasHour = RX_HOUR.test(t); RX_HOUR.lastIndex = 0;
  const hasTime = RX_TIME.test(t) || hasHour; RX_TIME.lastIndex = 0;
  if (rest && hasTime && !hasDate && t.length <= 40 && /^[\p{L}\s&]+$/u.test(t.replace(RX_TIME, '').replace(RX_HOUR, '').replace(/[\s\-–—,.:|︱/·]+/g, ' ').trim())) {
    // "ĐÓN KHÁCH 17:30", "KHAI TIỆC 18:00": tên mục + giờ viết cứng → giờ của đúng mục đó trên thiệp (không có thì ẩn)
    const label = plain(t.replace(RX_TIME, '').replace(RX_HOUR, '')).replace(/[\s\-–—,.:|︱/·]+/g, ' ').trim().toLowerCase();
    if (label.split(' ').length > 4 || /(^|\s)(hãy|nhé|xin|mời|vui|lúc|vào|đến)(\s|$)/u.test(label)) return undefined; // câu văn có giờ: giữ nguyên
    const evs = tlEvents(ctx.d), party = partyOf(ctx.d);
    const hit = evs.find((e) => e.name.toLowerCase().trim() === label);
    const tm = hit ? clock(hit.time) : /đón\s*khách/.test(label) ? clock(party && party.welcome) : /khai\s*tiệc/.test(label) ? clock(party && party.time) : '';
    if (!tm) return '';
    return String(html).replace(RX_TIME, (m, a, sep) => tm.replace(':', sep)).replace(RX_HOUR, (m, a, sp, w) => `${+tm.split(':')[0]}${sp}${w}`);
  }
  if (rest || (!hasDate && !hasTime)) return undefined; // còn chữ khác (câu văn) → không đụng
  const d = ctx.d, e = evCtx != null ? tlEvents(d)[evCtx] : null;
  const iso = (e && e.date) || d.date, tm = e ? clock(e.time) : clock(d.time); // ngoài khối lễ: ngày + giờ cưới chính
  const nDates = (t.match(RX_DATE) || []).length;
  if (!e && nDates > 1) return ''; // nhiều ngày ngoài khối lễ (mốc chuyện tình): không bịa — ẩn
  const p = parts(iso);
  if ((hasDate && !p) || (hasTime && !tm)) return ''; // thiệp chưa có ngày / giờ của lễ đó: ẩn
  let out = String(html);
  if (hasDate) out = out.replace(RX_DATE, (m, a, sep) => `${p.d}${sep}${p.m}${sep}${p.y}`);
  if (hasTime) out = out.replace(RX_TIME, (m, a, sep) => tm.replace(':', sep)).replace(RX_HOUR, (m, a, sp, w) => `${+tm.split(':')[0]}${sp}${w}`);
  out = out.replace(RX_WD, (m) => matchCase(weekday(iso), m));
  return out;
}
const tlEvents = (d) => (d.events || []).map((e, i) => (e ? { ...e, i } : null)).filter((e) => e && e.name && !/^\+\s/.test(e.name)); // i: vị trí trong danh sách lễ của thiệp
const anim = (p) => (p.displayAnimation && p.displayAnimation.effect ? ' reveal' : '');

function renderText(n, ctx, env) {
  const p = n.props || {};
  // chữ bản gốc có chỗ viết kiểu tổ hợp (U + dấu rời, NFD): chuẩn hoá NFC để dò / thay chữ (thứ, lời mời, tên mẫu) cho đúng
  let html = p.text === undefined || p.text === null ? '' : String(p.text).normalize('NFC');
  let bound = bindText(p.initField, ctx, env, html);
  const tl = env.tl && env.tl.get(n.id);
  let ceKey = '';
  if (env.card && bound === undefined) {
    if (n.id === env.cardTitle) bound = env.card.name;
    else if (env.cardPlace && env.cardPlace.includes(n.id)) { const pre = (/^\s*tại\s*:?\s*/iu.exec(plain(html)) || [''])[0]; bound = env.card.place ? pre + env.card.place : ''; }
  }
  if (tl && bound === undefined) { const e = tlEvents(ctx.d)[tl.row]; bound = !e ? '' : tl.kind === 'time' ? clock(e.time) : e.name; if (e) ceKey = `events.${e.i}.${tl.kind === 'time' ? 'time' : 'name'}`; } // ô sửa đúng lễ đó (trình sửa không phải đoán theo chữ — các lễ hay trùng giờ)
  if (bound !== undefined) { if (!bound) return ''; html = esc(bound).replace(/\n/g, '<br>'); }
  else {
    // chữ mời viết sẵn trong mẫu ("TRÂN TRỌNG KÍNH MỜI", "Thân mời tới dự…") → thay bằng lời mời cô dâu chú rể tự đặt
    const own = inviteWord(ctx.d, ''), h0 = html, INV = /trân\s+trọng\s+kính\s+mời|thân\s+mời/iu;
    const hasInv = INV.test(plain(html)); // chữ mời viết sẵn = ô lời mời của thiệp (trình sửa bấm vào sửa được)
    if (own) html = html.replace(INV, (m) => esc(matchCase(own, m)));
    // tên đôi xem thử nằm trong câu viết sẵn ("Xác nhận tham dự đám cưới của Gia Huy & Bảo Ngọc") → tên thật của thiệp
    if (env.demoNames) env.demoNames.forEach(([from, to]) => { if (from && to) html = html.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'), (m) => esc(matchCase(to, m))); }); // kể cả chữ viết hoa ("GIA HUY")
    if (html !== h0 || hasInv) bound = 'x'; // đã thay bằng chữ của thiệp (dài hơn chữ mẫu → đẩy phần dưới, chừa lề)
    // ngày / giờ / thứ viết cứng của bản gốc ("CHỦ NHẬT - 11:45", "21/09/2026", "01/01/2023 - 13/09/2025")
    const fixed = fixedDateTime(html, ctx, env.evCtx);
    if (fixed === '') return '';
    if (fixed) { html = fixed; bound = 'x'; }
    else if (RX_DATE.test(plain(html))) {
      // ngày cứng nằm trong câu ("Hãy xác nhận … trước ngày 20.07.2026"): theo ngày cưới của thiệp (hạn xác nhận: trước 7 ngày)
      RX_DATE.lastIndex = 0;
      const p0 = parts(ctx.d.date);
      if (!p0) return '';
      let iso = ctx.d.date;
      if (/trước/iu.test(plain(html))) { const t0 = new Date(Date.UTC(+p0.y, +p0.m - 1, +p0.d) - 7 * 864e5); iso = t0.toISOString().slice(0, 10); }
      const q = parts(iso);
      html = html.replace(RX_DATE, (m, a, sep) => `${q.d}${sep}${q.m}${sep}${q.y}`); bound = 'x';
    }
    RX_DATE.lastIndex = 0;
  }
  const { attr, href } = eventAttrs(p, ctx, env);
  const tag = href ? 'a' : 'div';
  const nm = (p.initField === 'groom' || p.initField === 'bride' ? ' mh-name' : '') + (bound ? ' mh-bd' : ''); // mh-bd: chữ của thiệp (dài hơn chữ mẫu → public/card/mh.js đẩy phần dưới)
  return `<${tag} class="mh-t${nm}${anim(p)}" ${idAttr(n, env)}${ceKey ? ` data-ce-key="${ceKey}"` : ''} style="${baseStyle(p)};${textStyle(p, env)}"${attr}${href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : ''}>${html}</${tag}>`;
}
const SLOT = '/card/slot.svg'; // ô ảnh trống trong trình sửa (lib/render.js)
function renderImage(n, ctx, env) {
  const p = n.props || {};
  let src = p.url || '';
  const bound = bindImage(p.initField, ctx);
  const w = px(p.width), h = px(p.height);
  const isQr = /qrCodeImage$/.test(p.initField || '');
  if (bound !== undefined) { if (!bound) return ''; src = bound; }
  // ảnh lớn cố định của bản gốc (ảnh ghép, khung ảnh…) = ảnh xem thử thứ i → nối với ô ảnh thứ i của thiệp:
  // thiệp có ảnh ở ô đó thì hiện ảnh của cô dâu chú rể; chưa có thì giữ ảnh mẫu, nhưng trong trình sửa vẫn bấm vào để thay
  let own = false;
  if (bound === undefined && env.photoIdx && env.photoIdx.has(src) && !(env.deco && env.deco.has(src))) {
    const i = env.photoIdx.get(src), d = ctx.d;
    const real = (u) => u && !String(u).startsWith(SLOT) && !/[#&]s=1/.test(u); // ô trống / ảnh mẫu (thiệp chưa có ảnh) → giữ ảnh của bản gốc
    const key = i === 0 && real(d.cover) ? 'cover' : `photos.${i}`;
    const mine = key === 'cover' ? d.cover : (d.photos || [])[i];
    if (real(mine)) { own = String(mine).split('#')[0] !== src; src = mine; }
    else if (/[#&]k=/.test(String((d.photos || [])[i] || d.cover || ''))) src += '#k=' + key + '&s=1'; // đang ở trình sửa: bấm vào là tải ảnh lên
  }
  if (!src) return '';
  // mã QR: ảnh của bản gốc chỉ là hình giữ chỗ, thay cả ảnh bằng VietQR của thiệp — khung dọc thì dùng bản có logo ngân hàng + tên chủ TK
  if (isQr) {
    if (w && h && h / w > 1.1) src = src.replace('-qr_only.png', '-compact2.png');
    return `<div class="mh-img${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p, 'overflow:hidden;background:#fff')}"><img src="${esc(src)}" alt="Mã QR chuyển khoản" loading="lazy" style="width:100%;height:100%;object-fit:contain"></div>`;
  }
  const { attr, href } = eventAttrs(p, ctx, env);
  const c = p.cropData;
  let inner;
  if (!own && src === p.url && c && c.width && c.height && (c.width < 99 || c.height < 99)) { // vùng cắt chỉ đúng với ảnh gốc của mẫu (ảnh của thiệp: hiện cả ảnh, phủ ô)
    inner = `<img src="${esc(src)}" alt="" loading="lazy" style="position:absolute;width:${(100 / c.width * 100).toFixed(2)}%;height:${(100 / c.height * 100).toFixed(2)}%;left:-${(c.x / c.width * 100).toFixed(2)}%;top:-${(c.y / c.height * 100).toFixed(2)}%;object-fit:cover">`; // cover: cùng một vùng cắt dùng cho ô khác tỉ lệ thì không bị kéo méo
  } else {
    // ô ảnh cưới (ảnh của thiệp / ảnh xem thử) mà bản gốc đặt object-fit:fill → kéo giãn méo ảnh khác tỉ lệ; ảnh cưới luôn phủ ô
    const isPhoto = own || (env.photoIdx && env.photoIdx.has(p.url)) || bound !== undefined;
    const fit = p.objectFit === 'fill' && isPhoto ? 'cover' : p.objectFit || 'cover';
    inner = `<img src="${esc(src)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:${fit};object-position:${p.objectPosition || 'center'}">`;
  }
  if (p.overlayType && p.overlayType !== 'none' && p.overlayColor) inner += `<i class="mh-ov" style="background:${col(p.overlayColor)};opacity:${px(p.overlayOpacity, 30) / 100}"></i>`;
  const isPhotoLb = attr.includes('data-mh="lb"');
  const tag = href ? 'a' : (isPhotoLb ? 'button' : 'div');
  return `<${tag} class="mh-img${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p, 'overflow:hidden')}"${attr}${href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : ''}${tag === 'button' ? ' type="button"' : ''}>${inner}</${tag}>`;
}
// icon có iconColor: bản gốc tô lại cả màu cứng trong SVG (fill="#FFFFFF"…) bằng màu đã chọn
function tintSvg(svg, color) {
  if (!color) return svg;
  const keep = (v) => /^(none|transparent|currentColor|url\()/i.test(v.trim());
  // chỉ icon một màu — hình minh hoạ nhiều màu giữ nguyên màu vẽ
  const hard = new Set((svg.match(/\b(?:fill|stroke)\s*(?:=\s*"|:\s*)([^";]+)/g) || []).map((m) => m.replace(/^[a-z]+\s*(?:=\s*"|:\s*)/i, '').trim().toLowerCase().replace(/\s+/g, '')).filter((v) => !keep(v)));
  if (hard.size > 1) return svg;
  return svg
    .replace(/\b(fill|stroke)="([^"]*)"/g, (m, k, v) => (keep(v) ? m : `${k}="currentColor"`))
    .replace(/\b(fill|stroke)\s*:\s*([^;"]+)/g, (m, k, v) => (keep(v) ? m : `${k}:currentColor`));
}
function renderIcon(n, ctx, env) {
  const p = n.props || {};
  const svg = tintSvg(String(p.svgCode || '').replace(/<script[\s\S]*?<\/script>/gi, ''), p.iconColor);
  if (!svg.trim()) return '';
  const { attr, href } = eventAttrs(p, ctx, env);
  const tag = href ? 'a' : 'div';
  return `<${tag} class="mh-icon${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)};color:${col(p.iconColor) || 'currentColor'}"${attr}${href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : ''}>${svg}</${tag}>`;
}
function renderButton(n, ctx, env) {
  const p = n.props || {};
  const { attr, href } = eventAttrs(p, ctx, env);
  // nhãn nút: bản gốc hay để chữ trong node Text con (p.text / textComponent.text chỉ là "Text" giữ chỗ)
  const kidTexts = (n.children || []).filter((k) => (k.type === 'Text' || k.type === 'div') && k.props && k.props.text && String(k.props.text).trim() !== 'Text');
  const kidText = kidTexts[kidTexts.length - 1] || (n.children || []).find((k) => k.type === 'Text' || k.type === 'div');
  const kidIcon = (n.children || []).find((k) => k.type === 'Icon');
  const kt = (kidText && kidText.props) || {};
  const t = { ...(p.textComponent || {}), ...kt };
  const ph = (s) => !s || String(s).trim() === 'Text';
  let text = kidTexts.length ? String(kt.text) : !ph(p.text) ? String(p.text) : (!ph((p.textComponent || {}).text) ? String(p.textComponent.text) : '');
  if (!text && env.twin) text = env.twin.get(`${px(p.left)},${px(p.top)}`) || '';
  const bound = bindText(p.initField || kt.initField, ctx, env);
  let label = bound !== undefined ? esc(bound) : text;
  // nút bản gốc để nhãn giữ chỗ ("Text") — nút chỉ đường thì đặt nhãn, nút khác giữ trống như cũ
  if (!label && href && /google\.[a-z.]+\/maps|maps\.app\.goo\.gl/.test(href)) label = 'Xem chỉ đường';
  const ic = { ...(p.iconComponent || {}), ...((kidIcon && kidIcon.props) || {}) };
  const icon = p.showIcon !== false && ic.svgCode ? `<i class="mh-bi" style="width:${px(ic.width, 20)}px;height:${px(ic.height, 20)}px;color:${col(ic.iconColor) || 'currentColor'}">${tintSvg(String(ic.svgCode).replace(/<script[\s\S]*?<\/script>/gi, ''), ic.iconColor)}</i>` : '';
  const bg = p.background && p.background !== 'transparent' ? `background:${col(p.background)};` : (p.backgroundColor ? `background:${col(p.backgroundColor)};` : '');
  const ts = textStyle({ ...t, color: t.color || p.color, fontSize: t.fontSize || p.fontSize, fontFamily: t.fontFamily || p.fontFamily, fontWeight: t.fontWeight || p.fontWeight, textTransform: t.textTransform || p.textTransform, textAlign: undefined }, env);
  const tag = href ? 'a' : 'button';
  const iconRight = (p.iconHorizontalPosition || ic.iconHorizontalPosition) === 'right';
  // nút chỉ có biểu tượng (iconPosition center, ô vuông nhỏ): nhãn chỉ để đọc màn hình, không in ra (in ra thì tràn sang nút bên cạnh)
  const iconOnly = icon && p.iconPosition === 'center';
  const span = iconOnly ? (label.trim() ? `<span class="mh-vh">${label}</span>` : '') : `<span>${label}</span>`;
  return `<${tag} class="mh-btn${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)};${bg}${ts}${iconOnly ? ';padding:0' : ''}"${attr}${iconOnly && label.trim() ? ` aria-label="${label}" title="${label}"` : ''}${href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : ' type="button"'}>${iconRight ? '' : icon}${span}${iconRight ? icon : ''}</${tag}>`;
}
function renderContainer(n, ctx, env, kids) {
  const p = n.props || {};
  const { attr, href } = eventAttrs(p, ctx, env);
  return `<div class="mh-box${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)}"${attr}>${kids}</div>`;
}
function renderLine(n, ctx, env) {
  const p = n.props || {};
  const bw = arr4(p.borderWidth, 1);
  const b = `${bw[0] || 1}px ${p.borderStyle || 'solid'} ${col(p.borderColor) || '#999'}`;
  // đường dọc: bản gốc chỉ có height, không có width — vẽ bằng viền trái
  if (p.direction === 'vertical') return `<div class="mh-line" ${idAttr(n, env)} style="${baseStyle({ ...p, borderWidth: undefined, width: undefined })};width:0;border-left:${b}"></div>`;
  return `<div class="mh-line" ${idAttr(n, env)} style="${baseStyle({ ...p, borderWidth: undefined, height: undefined })};height:0;border-top:${b}"></div>`;
}
function renderCount(n, ctx, env) {
  const p = n.props || {};
  const cw = px(p.cellWidth, 60), ch = px(p.cellHeight, 60), gap = px(p.spacing, 10);
  const cell = (k, label) => `<div class="mh-cd-c" style="width:${cw}px;height:${ch}px;${p.cellBackground ? `background:${col(p.cellBackground)};` : ''}${p.cellBorderRadius !== undefined ? `border-radius:${px(p.cellBorderRadius)}px;` : ''}"><b data-cd="${k}">0</b>${p.showLabels === false ? '' : `<small style="color:${col(p.labelColor) || 'inherit'};font-size:${px(p.labelFontSize, 13)}px">${label}</small>`}</div>`;
  return `<div class="mh-cd${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)};${textStyle(p, env)};gap:${gap}px">${cell('d', 'Ngày')}${cell('h', 'Giờ')}${cell('m', 'Phút')}${cell('s', 'Giây')}</div>`;
}
function renderCalendar(n, ctx, env) {
  const p = n.props || {};
  const dp = ctx.dparts;
  if (!dp) return '';
  const y = +dp.y, m = +dp.m, day = +dp.d;
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // CN = 0 (bản gốc bắt đầu tuần bằng CN)
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let cells = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((w) => `<span class="w">${w}</span>`).join('') + '<span></span>'.repeat(first);
  const hl = col(p.highlightColor) || '#c0392b';
  const svg = p.highlightType === 'svg' && p.highlightSvg ? String(p.highlightSvg).replace(/<script[\s\S]*?<\/script>/gi, '') : '';
  for (let i = 1; i <= days; i++) cells += i === day ? `<span class="on" style="color:${svg ? '#fff' : hl}">${svg ? `<i style="color:${hl}">${svg}</i>` : ''}<b>${i}</b></span>` : `<span>${i}</span>`;
  const fs = p.fontSizeMode === 'custom' && p.customFontSize ? `font-size:${px(p.customFontSize)}px;` : '';
  return `<div class="mh-cal${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)};${textStyle(p, env)};${fs}"><div class="mh-cal-h">Tháng ${m} / ${y}</div><div class="mh-cal-g">${cells}</div></div>`;
}
function renderAlbum(n, ctx, env) {
  const p = n.props || {};
  const photos = ctx.d.photos || [];
  const src = (p.albumImages || []).map((x) => x.url).filter(Boolean);
  const list = photos.length ? photos : src;
  if (!list.length) return '';
  const gap = px(p.albumGap, 10), wp = px(p.wrapperPadding, 0), r = px(p.imageBorderRadius, 0);
  const H = px(p.height, 800), layout = p.albumLayout || 'carousel';
  const ph = (u, i, extra = '') => `<button type="button" class="ph" data-i="${i}" aria-label="Ảnh ${i + 1}" style="background-image:url('${esc(u)}');border-radius:${r}px;aspect-ratio:auto;grid-column:auto;${extra}"></button>`;
  // hero: một ảnh phủ cả khối
  if (layout === 'hero') return `<div class="mh-album mh-album-hero${anim(p)}" ${idAttr(n, env)} style="padding:${wp}px">${ph(list[0], 0, `height:${H - 2 * wp}px`)}</div>`;
  // masonry: hai cột xếp theo chiều cao thật của ảnh, cắt ở chiều cao khối như bản gốc
  if (layout === 'masonry') {
    const items = list.map((u, i) => `<button type="button" class="ph mh-ph-m" data-i="${i}" aria-label="Ảnh ${i + 1}" style="margin-bottom:${gap}px"><img src="${esc(u)}" alt="" loading="lazy" style="border-radius:${r}px"></button>`).join('');
    return `<div class="mh-album mh-album-m${anim(p)}" ${idAttr(n, env)} style="padding:${wp}px;column-gap:${gap}px;height:${H}px">${items}</div>`;
  }
  // lưới: 2 cột, chia đều chiều cao khối
  if (layout === 'grid' || layout === 'grid3') {
    const cols = layout === 'grid3' ? 3 : 2;
    const rows = Math.ceil(list.length / cols);
    const rowH = Math.max(80, Math.floor((H - 2 * wp - gap * (rows - 1)) / rows));
    return `<div class="mh-album mh-album-g${anim(p)}" ${idAttr(n, env)} style="padding:${wp}px;gap:${gap}px;grid-template-columns:repeat(${cols},1fr)">${list.map((u, i) => ph(u, i, `height:${rowH}px`)).join('')}</div>`;
  }
  // băng chuyền (mặc định của bản gốc): trượt ngang có bắt dính, mỗi màn `carouselItemsMobile` ảnh
  const per = Math.max(1, px(p.carouselItemsMobile, 1));
  const items = list.map((u, i) => ph(u, i, `flex:none;width:calc((100% - ${gap * (per - 1)}px) / ${per});height:${H - 2 * wp}px;scroll-snap-align:start`)).join('');
  return `<div class="mh-album mh-album-c${anim(p)}" ${idAttr(n, env)} style="padding:${wp}px;gap:${gap}px;height:${H}px">${items}</div>`;
}
function renderRsvp(n, ctx, env) {
  const p = fitW(n.props || {}, env);
  const gname = ctx.guest ? esc(ctx.guest.name) : '';
  const fields = p.allFields || [];
  const on = (id) => { const f = fields.find((x) => x.fieldId === id); return f ? f.enabled !== false : true; };
  const bg = col(p.buttonBackground) || col(p.buttonColor) || 'var(--accent,#333)';
  return `<form class="form mh-form${anim(p)}" id="rsvpForm" style="${baseStyle(p)}">
    <input name="name" required maxlength="80" value="${gname}" placeholder="Họ và tên *">
    <div class="choice"><label><input type="radio" name="attending" value="yes" checked><span>Có! Tôi sẽ đến</span></label><label><input type="radio" name="attending" value="no"><span>Xin lỗi! Tôi bận mất rồi</span></label></div>
    <div class="row2">${on('numberOfPeople') ? `<select name="count">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => `<option value="${k}">${k} người</option>`).join('')}</select>` : '<input type="hidden" name="count" value="1">'}${on('guestOf') ? '<select name="side"><option value="trai">Khách chú rể</option><option value="gai">Khách cô dâu</option></select>' : '<input type="hidden" name="side" value="trai">'}</div>
    <input name="note" maxlength="200" placeholder="Nhắn gửi">
    <button class="btn block" type="submit" style="background:${bg};border-color:${bg};font-size:${px(p.buttonFontSize, 16)}px">${esc(p.buttonText || 'Xác nhận')}</button>
    <p class="form-msg" role="status"></p></form>`;
}
function renderWishForm(n, ctx, env) {
  const p = fitW(n.props || {}, env);
  const bg = col(p.buttonBackground) || 'var(--accent,#333)';
  const sug = p.showSuggestedWishes !== false && Array.isArray(p.suggestedWishes) ? p.suggestedWishes.slice(0, 5) : [];
  return `<form class="form mh-form${anim(p)}" id="wishForm" style="${baseStyle(p)}">
    <input name="name" required maxlength="60" value="${ctx.guest ? esc(ctx.guest.name) : ''}" placeholder="Tên của bạn *">
    <textarea name="message" required maxlength="500" rows="3" placeholder="Lời chúc của bạn *"></textarea>
    ${sug.length ? `<div class="mh-sug">${sug.map((s) => `<button type="button" data-mh="sug">${esc(String(s).slice(0, 80))}</button>`).join('')}</div>` : ''}
    <button class="btn block" type="submit" style="background:${bg};border-color:${bg};font-size:${px(p.buttonFontSize, 16)}px">${esc(p.buttonText || 'Gửi lời chúc')}</button>
    <p class="form-msg" role="status"></p></form>`;
}
function renderWishList(n, ctx, env) {
  const p = fitW(n.props || {}, env);
  const ws = env.wishes || [];
  const nf = p.wishNameFontFamily ? `font-family:${fontCss(p.wishNameFontFamily, env)};` : '';
  const cf = p.wishContentFontFamily ? `font-family:${fontCss(p.wishContentFontFamily, env)};` : '';
  return `<div class="wish-list mh-wl${anim(p)}" id="wishList" style="${baseStyle(p)};overflow:auto">${ws.map((w) => `<div class="wish"><b style="${nf}">${esc(w.name)}</b><p style="${cf}">${esc(w.message)}</p></div>`).join('')}</div>`;
}
function renderPopup(n, ctx, env, kids) {
  const p = n.props || {};
  const w = px(p.width, 360), h = px(p.height, 400);
  return `<dialog class="mh-pop" id="mh-pop-${esc(n.id)}" style="width:${Math.min(w, env.W)}px"><button type="button" class="mh-pop-x" data-mh="close" aria-label="Đóng">×</button><div class="mh-pop-c" style="width:${w}px;height:${h}px;${p.backgroundColor ? `background:${col(p.backgroundColor)};` : ''}${p.backgroundImage ? `background-image:url('${esc(p.backgroundImage)}');background-size:cover;` : ''}">${kids}</div></dialog>`;
}
function renderQuick(n, ctx, env) {
  const p = n.props || {};
  const size = px(p.buttonSize, 45);
  const dead = env.dead || { pops: new Set() };
  const btns = (p.actionButtons || []).filter((b) => { const e = firstEv(b); return !(e && ((e.eventType === 'open-popup' && dead.pops.has(e.popupId)) || (e.eventType === 'link' && FOREIGN.test(e.url || '')))); }).map((b) => {
    const { attr, href } = eventAttrs(b, ctx, env);
    const bg = b.backgroundType === 'gradient' ? `linear-gradient(${px(b.gradientAngle, 90)}deg,${col(b.gradientColor1)},${col(b.gradientColor2)})` : (col(b.background) || '#333');
    const tag = href ? 'a' : 'button';
    return `<${tag} class="mh-qa-b" title="${esc(b.tooltipText || '')}" style="width:${size}px;height:${size}px;background:${bg};color:${col(b.iconColor) || '#fff'}"${attr}${href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : ' type="button"'}><i style="width:${px(b.iconSize, 22)}px;height:${px(b.iconSize, 22)}px">${String(b.svgCode || '').replace(/<script[\s\S]*?<\/script>/gi, '')}</i></${tag}>`;
  }).join('');
  if (!btns) return '';
  const trig = String(p.triggerIcon || '').replace(/<script[\s\S]*?<\/script>/gi, '') || '☰';
  return `<div class="mh-qa" ${idAttr(n, env)}><div class="mh-qa-list">${btns}</div><button type="button" class="mh-qa-t" data-mh="qa" aria-label="Menu nhanh" style="width:${size}px;height:${size}px;background:${col(p.triggerBackground) || col(p.background) || '#333'};color:${col(p.triggerIconColor) || col(p.iconColor) || '#fff'}"><i>${trig}</i></button></div>`;
}
function renderVideo(n, ctx, env) {
  const p = n.props || {};
  const m = /(?:youtu\.be\/|v=|embed\/)([\w-]{6,})/.exec(p.videoUrl || '');
  if (!m) return '';
  const poster = p.backgroundImage ? `background:url('${esc(p.backgroundImage)}') center/cover` : 'background:#000';
  return `<button type="button" class="mh-video${anim(p)}" ${idAttr(n, env)} data-mh="yt" data-id="${esc(m[1])}" style="${baseStyle({ ...p, opacity: undefined, backgroundImage: undefined })};${poster}" aria-label="Phát video">▶</button>`;
}
function renderHtml(n, ctx, env) {
  const p = n.props || {};
  const html = String(p.htmlContent || '');
  if (/google\.com\/maps/.test(html)) {
    // bản đồ nhúng của bản gốc → bản đồ của lễ (renderCard ghim toạ độ nếu có link Google Maps)
    const pe = env.venueParty ? partyOf(ctx.d) : null;
    const ev = (pe && pe.address ? pe : null) || ctx.d.events.find((e) => e.address) || null;
    if (!ev) return '';
    return `<div class="mh-map${anim(p)}" ${idAttr(n, env)} style="${baseStyle(p)}"><iframe loading="lazy" title="Bản đồ ${esc(ev.name || '')}" src="https://www.google.com/maps?q=${encodeURIComponent(ev.address)}&amp;output=embed" style="width:100%;height:100%;border:0"></iframe></div>`;
  }
  return ''; // HTML tuỳ ý khác của bản gốc: bỏ (an toàn)
}

function renderNode(n, ctx, env) {
  if (!n || !n.type) return '';
  let p = n.props || {};
  const dead = env.dead || { pops: new Set(), secs: new Set() };
  const e0 = firstEv(p);
  if (n.type === 'Video') return ''; // video mẫu của bản gốc — thiệp chưa có ô video riêng
  if (n.type === 'Popup' && dead.pops.has(n.id)) return '';
  if (e0 && e0.eventType === 'open-popup' && dead.pops.has(e0.popupId)) return '';
  if (e0 && e0.eventType === 'link' && FOREIGN.test(e0.url || '')) {
    // biểu tượng mạng xã hội, logo, dòng "Gửi ảnh qua messenger", "Powered by…" → bỏ; ảnh cưới lớn hay dải chữ trang trí → giữ, chỉ bỏ link
    if (n.type === 'Icon' || (n.type === 'Image' && px(p.width) < 150) || /mehappy|mewedding|powered|messenger|gửi ảnh/i.test(nodeText(n))) return '';
    p = { ...p, events: [] }; n = { ...n, props: p };
  }
  // ô liên hệ (gọi điện / link trống) của bản gốc: thiệp không có số điện thoại → biểu tượng bấm không ra gì, bỏ
  if (n.type === 'Icon' && e0 && (e0.eventType === 'call' || (e0.eventType === 'link' && !e0.url && !e0.autoFillField))) return '';
  if (ctx.d.show && ctx.d.show.gift === false && env.gift) { // tắt "Mừng cưới": bỏ popup tài khoản, khung QR, nút mở, chữ mời gửi quà
    if (env.gift.pops.has(n.id) || env.gift.boxes.has(n.id)) return '';
    if (e0 && e0.eventType === 'open-popup' && env.gift.pops.has(e0.popupId)) return '';
    if (e0 && e0.eventType === 'copy-clipboard' && /BankInfo/.test(e0.copyAutoFillField || '')) return '';
    if ((n.type === 'Text' || n.type === 'div' || n.type === 'Button') && GIFT_TXT.test(plain(nodeText(n)))) return '';
    if (BANK_F.test(p.initField || '')) return '';
  }
  const tlr = env.tl && env.tl.get(n.id);
  if (tlr && tlr.kind === 'deco' && !tlEvents(ctx.d)[tlr.row]) return ''; // mục timeline thừa: thiệp ít lễ hơn
  const cardEv = env.cardEv && env.cardEv.has(n.id) ? env.cardEv.get(n.id) : undefined;
  if (cardEv === null) return ''; // thẻ lễ thừa: thiệp ít lễ hơn
  if (cardEv) {
    const c = env.cards.find((x) => x.id === n.id), prev = [env.card, env.cardTitle, env.cardPlace, env.evCtx];
    env.card = cardEv; env.cardTitle = c.title; env.cardPlace = c.place; env.evCtx = cardEv.pos;
    try { return renderContainer(n, ctx, env, renderKids0(n.children, ctx, env)); } finally { [env.card, env.cardTitle, env.cardPlace, env.evCtx] = prev; }
  }
  const kids = () => renderKids(n.children, ctx, env);
  switch (n.type) {
    case 'Text': case 'div': return renderText(n, ctx, env);
    case 'Image': return renderImage(n, ctx, env);
    case 'Icon': return renderIcon(n, ctx, env);
    case 'Button': return renderButton(n, ctx, env);
    case 'Container': case 'Group': case 'GroupV2': case 'GroupV3': return renderContainer(n, ctx, env, kids());
    case 'Line': return renderLine(n, ctx, env);
    case 'Count': return ctx.d.show.countdown === false ? '' : renderCount(n, ctx, env);
    case 'Calendar': return ctx.d.show.calendar === false ? '' : renderCalendar(n, ctx, env);
    case 'AlbumSection': return ctx.d.show.gallery === false ? '' : renderAlbum(n, ctx, env);
    case 'AlbumModal': return '';
    case 'RSVPForm': return ctx.d.show.rsvp === false || env.rsvpDone ? '' : (env.rsvpDone = true, renderRsvp(n, ctx, env));
    // "Form" mờ hẳn (opacity 0) / đặt ngoài khung là form cũ bản gốc để quên: bỏ, kẻo nó chiếm chỗ của form lời chúc thật
    // (mhtd03: form lời chúc nằm ẩn ngoài mép trái; mhda04, mhhb02: form vô hình chồng lên form xác nhận)
    case 'Form': if (+p.opacity === 0 || p.hidden || px(p.left) + px(p.width, 1) <= 0) return ''; // eslint-disable-line no-fallthrough
    case 'WishForm': return ctx.d.show.wishes === false || env.wishDone ? '' : (env.wishDone = true, renderWishForm(n, ctx, env));
    case 'WishList': return ctx.d.show.wishes === false || env.listDone ? '' : (env.listDone = true, renderWishList(n, ctx, env));
    case 'Popup': return (env.popups.push(renderPopup(n, ctx, env, kids())), '');
    case 'QuickActions': return (env.quick = renderQuick(n, ctx, env), '');
    case 'Video': return renderVideo(n, ctx, env);
    case 'HtmlSelector': return renderHtml(n, ctx, env);
    case 'Input': return '';
    default: return kids();
  }
  void p;
}
// ô chữ gắn dữ liệu mà thiệp để trống (giờ, địa chỉ…) bị ẩn → ẩn luôn biểu tượng đứng ngay trước nó trên cùng hàng
// (đồng hồ, ghim bản đồ), không để biểu tượng đứng trơ một mình
function evIndexOf(list) {
  const ns = new Set();
  const walk = (n) => { if (!n) return; const f = (n.props || {}).initField || ''; const m = /^events\.(\d+)\./.exec(f); if (m) ns.add(+m[1]); (n.children || []).forEach(walk); };
  (list || []).forEach(walk);
  return ns.size === 1 ? [...ns][0] : null;
}
function renderKids(list, ctx, env) {
  const ev = evIndexOf(list), prev = env.evCtx;
  if (ev !== null) env.evCtx = ev;
  try { return renderKids0(list, ctx, env); } finally { env.evCtx = prev; }
}
function renderKids0(list, ctx, env) {
  const gone = (list || []).filter((k) => k && (k.type === 'Text' || k.type === 'div') && k.props && k.props.initField).filter((k) => {
    const v = bindText(k.props.initField, ctx, env, String(k.props.text || '')); return v !== undefined && !v;
  }).map((k) => { const q = k.props, t = px(q.top); return { l: px(q.left), t, b: t + px(q.height, px(q.fontSize, 16) * 1.5) }; });
  return (list || []).map((k) => {
    if (gone.length && k && k.type === 'Icon') {
      const q = k.props || {}, t = px(q.top), b = t + px(q.height, 24), r = px(q.left) + px(q.width, 24);
      if (gone.some((g) => t < g.b && b > g.t && r <= g.l + 8 && g.l - r < 60)) return '';
    }
    return renderNode(k, ctx, env);
  }).join('');
}
function renderSection(s, ctx, env) {
  const p = s.props || {};
  // mảng `sections` của bản gốc còn chứa popup, menu nhanh, album modal ở cấp cao nhất — không phải khối cuộn
  if (s.type === 'AlbumSection') return `<section class="mh-s" ${idAttr(s, env)} style="height:${px(p.height, 0)}px">${renderAlbum(s, ctx, env)}</section>`;
  if (s.type !== 'Sections') return renderNode(s, ctx, env);
  if (env.dead && env.dead.secs.has(s.id)) return '';
  if (p.hidden && !(env.tg && env.tg.targets.has(cidOf(s)))) return ''; // ẩn hẳn; khối nút chuyển gọi tới thì dựng sẵn ở dạng ẩn (data-off)
  const st = [`height:${px(p.height, 0)}px`];
  if (p.backgroundType === 'image' && p.backgroundImage) st.push(`background:url('${esc(p.backgroundImage)}') ${p.backgroundPosition || 'center'}/cover no-repeat`);
  else if (p.backgroundColor && p.backgroundColor !== 'transparent') st.push(`background-color:${col(p.backgroundColor)}`);
  if (p.isBrand) return ''; // khối thương hiệu của bản gốc (chân trang "Powered by…") — bỏ
  return `<section class="mh-s" ${idAttr(s, env)} style="${st.join(';')}">${renderKids(s.children, ctx, env)}</section>`;
}

// ---------- dữ liệu xem thử lấy từ chữ của bản gốc ----------
function demoFrom(json) {
  const texts = {}; const photos = []; const imgs = [];
  const walk = (n, depth) => {
    if (!n || typeof n !== 'object') return;
    const p = n.props || {};
    if (n.type === 'Text' && p.initField && p.text && !texts[p.initField]) texts[p.initField] = String(p.text).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    if (n.type === 'AlbumSection') (p.albumImages || []).forEach((x) => x.url && photos.push(x.url));
    if (n.type === 'Image' && p.url) imgs.push({ url: p.url, w: px(p.width), h: px(p.height), field: p.initField || '', depth });
    (n.children || []).forEach((k) => walk(k, depth + 1));
  };
  json.sections.forEach((s) => walk(s, 0));
  const big = imgs.filter((i) => i.w >= 150 && i.h >= 150).sort((a, b) => b.w * b.h - a.w * a.h);
  const avatar = (f) => (imgs.find((i) => i.field === f) || {}).url;
  // thứ tự ảnh xem thử: ảnh album của bản gốc trước (băng chuyền/lưới dùng từ ảnh đầu), ảnh lớn khác, hai chân dung xếp cuối
  const av = [avatar('groomAvatarUrl'), avatar('brideAvatarUrl')].filter(Boolean);
  const pool = [...photos, ...big.map((i) => i.url).filter((u) => !av.includes(u))].filter(Boolean);
  const uniq = [...new Set(pool)].slice(0, 10).concat(av.filter((u, i, a) => a.indexOf(u) === i));
  const events = [];
  for (let i = 0; i < 4; i++) {
    const t = texts[`events.${i}.title`]; if (!t) continue;
    const dt = texts[`events.${i}.dateText`] || '';
    const tm = (/(\d{1,2}):(\d{2})/.exec(dt) || [])[0] || '';
    const dm = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(dt);
    events.push({ name: t, date: dm ? `${dm[3]}-${pad2(dm[2])}-${pad2(dm[1])}` : '2026-12-20', time: tm ? pad2(tm.split(':')[0]) + ':' + tm.split(':')[1] : '', place: texts[`events.${i}.venueLabel`] || '', address: texts[`events.${i}.location`] || '', mapUrl: '' });
  }
  const dateTxt = texts.groomSolarDateTime || texts.solarDateTime || texts['events.0.dateText'] || '';
  const dm = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(dateTxt);
  const demo = { cover: uniq[0] || '', photos: uniq.slice(0, 12) };
  if (events.length) demo.events = events;
  if (dm) demo.date = `${dm[3]}-${pad2(dm[2])}-${pad2(dm[1])}`;
  const tm = /(\d{1,2}):(\d{2})/.exec(dateTxt); if (tm) demo.time = pad2(tm[1]) + ':' + tm[2];
  if (texts.groomDescription) demo.story = texts.groomDescription;
  // tài khoản xem thử rõ là giả: mã QR trên /demo không chuyển tiền tới người thật
  demo.gifts = { groom: require('./carddata').demoBank(), bride: require('./carddata').demoBank() };
  return demo;
}
// nhóm phong cách theo nhãn của bản gốc
function groupOf(tags) {
  const t = (tags || []).join(' ');
  if (/Cổ phục|Đỏ Trắng/i.test(t)) return 'truyenthong';
  if (/Chibi/i.test(t)) return 'minhhoa';
  if (/Cây|Ngoại cảnh|Hồng Trắng|Hoa/i.test(t)) return 'hoa';
  if (/Sang Trọng/i.test(t)) return 'hoanggia';
  return 'toigian';
}
// màu nhấn = nền nút hay gặp nhất; màu chữ = màu chữ hay gặp nhất
function paletteOf(json) {
  const btn = {}, ink = {};
  const walk = (n) => { if (!n || typeof n !== 'object') return; const p = n.props || {}; if (n.type === 'Button') { const c = col(p.background) || col(p.backgroundColor); if (c && c !== 'transparent') btn[c] = (btn[c] || 0) + 1; } if (n.type === 'Text' && p.color) { const c = col(p.color); ink[c] = (ink[c] || 0) + 1; } (n.children || []).forEach(walk); };
  json.sections.forEach(walk);
  // nền nút trắng / trong suốt (nút viền) không dùng làm màu nhấn — nút nhạc, nút mở thiệp sẽ trắng trên trắng
  const solid = (c) => {
    let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c || ''), r, g, b, a = 1;
    if (m) { [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); if (m[2]) a = parseInt(m[2], 16) / 255; }
    else if ((m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i.exec(c || ''))) { r = +m[1]; g = +m[2]; b = +m[3]; if (m[4] !== undefined) a = +m[4]; }
    else return true;
    return a >= 0.6 && (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.7;
  };
  const top = (o, d) => Object.entries(o).filter(([c]) => solid(c)).sort((a, b) => b[1] - a[1])[0]?.[0] || d;
  const text = top(ink, '#222'), accent = top(btn, text);
  const bg = (json.sections.find((s) => s.props && s.props.backgroundColor) || { props: {} }).props.backgroundColor || json.page.bg || '#fff';
  return { bg: col(bg), accent, ink: text };
}

function template(meta) {
  const json = meta.json;
  const W = px(json.page.width, 400);
  const raw = JSON.stringify(json.sections);
  const venueParty = raw.includes('"events.0.venueLabel"') && !raw.includes('"events.0.title"');
  const pal = paletteOf(json);
  // ảnh mờ phủ hết bề ngang khung (nền giấy, vân hoa) — bản nhập xếp nhầm vào ảnh xem thử vì ảnh to
  const deco = new Set();
  const walkD = (n) => { if (!n || typeof n !== 'object') return; const q = n.props || {}, o = q.opacity; if (n.type === 'Image' && q.url && o !== undefined && o !== null && o !== '' && (+o > 1 ? +o / 100 : +o) < 0.95 && px(q.width) >= W * 0.9) deco.add(q.url); (n.children || []).forEach(walkD); };
  json.sections.forEach(walkD);
  const dead = deadParts(json);
  const tg = toggleState(json);
  const sampleNames = (ctx) => [[require('./carddata').sample().groom.name, ctx.g], [require('./carddata').sample().bride.name, ctx.b]];
  const tl = timelineMap(json);
  const cards = eventCards(json);
  const gift = giftParts(json);
  const twin = new Map(); // "left,top" → nhãn của nút có nhãn ở đúng chỗ đó
  const walkT = (n) => { if (!n || typeof n !== 'object') return; const q = n.props || {}; if (n.type === 'Button') { const ks = (n.children || []).filter((k) => k.props && k.props.text && String(k.props.text).trim() !== 'Text'); const t = ks.length ? ks[ks.length - 1].props.text : q.text; if (t && String(t).trim() && String(t).trim() !== 'Text') { const key = `${px(q.left)},${px(q.top)}`; if (!twin.has(key)) twin.set(key, String(t)); } } (n.children || []).forEach(walkT); };
  json.sections.forEach(walkT);
  const fontFaces = Object.entries(json.fontMap || {}).map(([k, u]) => `@font-face{font-family:'${k.replace(/\.(ttf|otf|woff2?)$/i, '')}';src:url('${u}');font-display:swap}`).join('\n');
  // thu họ Google khi dựng thử một lần để điền `fonts` (danh sách tĩnh theo JSON)
  const env0 = { W, fontMap: json.fontMap || {}, google: new Set(), popups: [], wishes: [] };
  const probe = { d: { groom: {}, bride: {}, events: [], photos: [], gifts: { groom: {}, bride: {} }, show: {} }, g: '', b: '', dparts: null };
  try { json.sections.forEach((s) => renderSection(s, probe, env0)); } catch (e) { /* chỉ để gom font */ }
  const google = [...env0.google].map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700`).join('&');
  const fonts = google ? `https://fonts.googleapis.com/css2?${google}&display=swap` : '';
  const demo = demoFrom(json);
  const photoIdx = new Map((demo.photos || []).map((u, i) => [u, i]));
  const open = json.opening;
  const openMs = open ? (open.duration > 20 ? open.duration : (open.duration || 1.2) * 1000) : 0; // bản gốc ghi ms (1000) hoặc giây (1.2)
  // khối đầu có nút "mở thiệp" (sự kiện open-card: phong bì, bìa) → làm màn mở thiệp, không nằm trong luồng cuộn
  const hasOpen = (n) => !!n && (((n.props || {}).events || []).some((e) => e && e.eventType === 'open-card') || (n.children || []).some(hasOpen));
  const coverIdx = json.sections.findIndex((s) => s.type === 'Sections' && !(s.props && s.props.isBrand) && hasOpen(s));
  const flow = json.sections.filter((s, i) => i !== coverIdx);
  const pageBg = col(json.page.bg) || '#fff';
  return {
    id: meta.id,
    name: meta.name,
    group: meta.group || groupOf(json.source.tags),
    badge: meta.badge || 'Mới',
    desc: meta.desc || 'Thiệp cưới một trang: ảnh cưới, thông tin lễ, album và mừng cưới',
    fonts,
    palettes: [{ id: 'goc', name: 'Màu gốc', swatch: [pal.bg, pal.accent], vars: { '--page': col(json.page.bg) || '#fff', '--bg': pal.bg, '--paper': '#fff', '--ink': '#333', '--muted': '#777', '--accent': pal.accent, '--accent-ink': '#fff', '--gold': pal.accent, '--line': '#e5e5e5', '--font-title': 'inherit', '--font-script': 'inherit', '--font-body': 'Arial, sans-serif' } }],
    demo,
    layout: ['canvas'],
    title: (text) => `<h2 class="mh-h">${esc(text)}</h2>`,
    opener(ctx) {
      const p = ctx.dparts;
      if (coverIdx >= 0) {
        const env = { W, venueParty, dead, fontMap: json.fontMap || {}, google: new Set(), popups: [], quick: '', wishes: [], photoIdx, deco, tg, twin, tl, cards, gift, cardEv: assignCards(cards, ctx.d), demoNames: sampleNames(ctx) };
        const s = json.sections[coverIdx];
        const bg = (s.props && s.props.backgroundColor && s.props.backgroundColor !== 'transparent') ? col(s.props.backgroundColor) : pageBg;
        return `<div class="opener mh-opener mh-cover" id="opener" style="background:${bg}"><div class="mh-canvas" style="--mh-w:${W}px">${renderSection(s, ctx, env)}</div><button class="mh-sr" id="openBtn" aria-label="Mở thiệp">Mở thiệp</button></div>`;
      }
      if (open && open.renderer === 'split-panels' && open.mobileLeftPanelImage && open.mobileRightPanelImage) {
        return `<div class="opener mh-opener mh-split" id="opener" data-open-ms="${openMs}"><img class="mh-pl" src="${esc(open.mobileLeftPanelImage)}" alt=""><img class="mh-pr" src="${esc(open.mobileRightPanelImage)}" alt=""><div class="mh-oc"><p class="mh-oto">${ctx.guest ? `${esc(inviteWord(ctx.d, 'Thân mời'))} ${esc(ctx.guest.name)}` : esc(inviteWord(ctx.d, 'Thân mời'))}</p><button class="mh-obtn" id="openBtn">Mở thiệp</button></div></div>`;
      }
      return `<div class="opener mh-opener" id="opener"><div class="mh-oc"><p class="mh-onames">${esc(ctx.g)} &amp; ${esc(ctx.b)}</p>${p ? `<p class="mh-odate">${+p.d} · ${+p.m} · ${p.y}</p>` : ''}<p class="mh-oto">${ctx.guest ? `${esc(inviteWord(ctx.d, 'Thân mời'))} ${esc(ctx.guest.name)}` : esc(inviteWord(ctx.d, 'Thân mời'))}</p><button class="mh-obtn" id="openBtn">Mở thiệp</button></div></div>`;
    },
    cover: () => '',
    sections: {
      canvas(ctx, opts) {
        const env = { W, venueParty, dead, fontMap: json.fontMap || {}, google: new Set(), popups: [], quick: '', wishes: opts.wishes || [], photoIdx, deco, tg, twin, tl, cards, gift, cardEv: assignCards(cards, ctx.d), demoNames: sampleNames(ctx) };
        const body = flow.map((s) => renderSection(s, ctx, env)).join('\n');
        // màn hẹp hơn khung thiết kế (W px): thu nhỏ cả khung cho vừa (zoom giữ nguyên bố cục), thay vì xén hai mép
        const fit = `<script>(function(){var W=${W};function f(){var k=Math.min(1,document.documentElement.clientWidth/W);document.querySelectorAll('.mh-canvas').forEach(function(c){c.style.zoom=k<1?String(k):'';c.classList.toggle('mh-fit',k<1)})}f();document.addEventListener('DOMContentLoaded',f);addEventListener('resize',f)})()</script>`;
        return `<div class="mh-wrap" style="--mh-w:${W}px;background:${col(json.page.bg) || '#fff'}"><div class="mh-canvas">${body}</div></div>${fit}${env.popups.join('')}${env.quick}<script src="/card/mh.js" defer></script>`;
      },
    },
    css: `${fontFaces}
.tpl-${meta.id} .card{max-width:${W}px;overflow:clip}
.tpl-${meta.id} .mh-wrap{position:relative;width:100%;overflow:clip}
.tpl-${meta.id} .mh-canvas{position:relative;width:var(--mh-w);margin-left:calc(50% - var(--mh-w) / 2)}
.tpl-${meta.id} .mh-canvas.mh-fit,.tpl-${meta.id} .mh-cover .mh-canvas.mh-fit{margin:0}
.tpl-${meta.id} .mh-s{position:relative;width:100%;overflow:visible}
.tpl-${meta.id} [data-off]{display:none!important}
.tpl-${meta.id} .mh-s>*,.tpl-${meta.id} .mh-box>*,.tpl-${meta.id} .mh-pop-c>*{position:absolute;box-sizing:border-box}
.tpl-${meta.id} .mh-t{white-space:pre-wrap;overflow-wrap:break-word;line-height:1.5;margin:0;text-decoration:none} /* 1.5 như bản gốc */
.tpl-${meta.id} .mh-t a{color:inherit}
.tpl-${meta.id} .mh-t.mh-name{white-space:nowrap}
.tpl-${meta.id} .mh-img{display:block;padding:0;border:0;background:none;cursor:default}
.tpl-${meta.id} .mh-img[data-mh],.tpl-${meta.id} [data-mh]{cursor:pointer}
.tpl-${meta.id} .mh-img img{display:block;max-width:none}
.tpl-${meta.id} .mh-ov{position:absolute;inset:0;pointer-events:none}
.tpl-${meta.id} .mh-icon svg{width:100%;height:100%;display:block}
.tpl-${meta.id} .mh-icon svg [fill]:not([fill="none"]),.tpl-${meta.id} .mh-bi svg [fill]:not([fill="none"]),.tpl-${meta.id} .mh-qa-b svg [fill]:not([fill="none"]){fill:currentColor}
.tpl-${meta.id} .mh-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:0 10px;border:0;cursor:pointer;text-decoration:none;font:inherit;line-height:1.2;white-space:nowrap}
.tpl-${meta.id} .mh-vh{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.tpl-${meta.id} .mh-bi{display:inline-block;flex:none}.tpl-${meta.id} .mh-bi svg{width:100%;height:100%;display:block}
.tpl-${meta.id} .mh-box{overflow:visible}
/* khung nhóm trong suốt không nhận chạm (các nhóm bản gốc chồng lên nhau: khung nhóm sau phủ mất nút của nhóm trước); phần con vẫn bấm được */
.tpl-${meta.id} .mh-box:not([data-mh]){pointer-events:none}.tpl-${meta.id} .mh-box:not([data-mh])>*{pointer-events:auto}.tpl-${meta.id} .mh-box:not([data-mh])>.mh-box:not([data-mh]){pointer-events:none}
.tpl-${meta.id} .mh-cd{display:flex;justify-content:center;align-items:stretch}
.tpl-${meta.id} .mh-cd-c{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.tpl-${meta.id} .mh-cd-c b{font-weight:inherit}.tpl-${meta.id} .mh-cd-c small{margin-top:4px}
.tpl-${meta.id} .mh-cal{padding:8px;overflow:hidden}
.tpl-${meta.id} .mh-cal-h{text-align:center;font-weight:600;margin-bottom:6px}
.tpl-${meta.id} .mh-cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px 0;text-align:center}
.tpl-${meta.id} .mh-cal-g span{position:relative;display:grid;place-items:center;aspect-ratio:1.15}
.tpl-${meta.id} .mh-cal-g .w{font-weight:600;opacity:.75}
.tpl-${meta.id} .mh-cal-g .on b{position:relative;z-index:1;font-weight:700}
.tpl-${meta.id} .mh-cal-g .on i{position:absolute;inset:6% 12%;display:block}.tpl-${meta.id} .mh-cal-g .on i svg{width:100%;height:100%}
.tpl-${meta.id} .mh-album{width:100%;box-sizing:border-box}
.tpl-${meta.id} .mh-album .ph{display:block;width:100%;background-size:cover;background-position:center}
.tpl-${meta.id} .mh-album-g{display:grid;align-content:start}
.tpl-${meta.id} .mh-album-c{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tpl-${meta.id} .mh-album-c::-webkit-scrollbar{display:none}
.tpl-${meta.id} .mh-album-m{column-count:2;overflow:hidden}
.tpl-${meta.id} .mh-album-m .ph{break-inside:avoid;padding:0;border:0;background:none;aspect-ratio:auto;grid-column:auto}
.tpl-${meta.id} .mh-album-m img{display:block;width:100%}
.tpl-${meta.id} .mh-form{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin:0;text-align:left}
.tpl-${meta.id} .mh-form input:not([type=radio]):not([type=checkbox]),.tpl-${meta.id} .mh-form select,.tpl-${meta.id} .mh-form textarea{width:100%;min-width:0;box-sizing:border-box;padding:9px 12px;border:1px solid #d1d5db;border-radius:6px;font:14px/1.4 inherit;background:#fff;color:#111}
.tpl-${meta.id} .mh-form .choice{display:grid;gap:6px;font-size:14px}.tpl-${meta.id} .mh-form .choice label{display:flex;gap:8px;align-items:center;justify-content:flex-start;text-align:left}
.tpl-${meta.id} .mh-form .choice input{flex:none;width:18px;height:18px;margin:0}.tpl-${meta.id} .mh-form .choice span{flex:1;min-width:0}
.tpl-${meta.id} .mh-form .row2>*{min-width:0}
.tpl-${meta.id} .mh-form .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tpl-${meta.id} .mh-form .btn{width:100%;padding:11px;border:1px solid;border-radius:6px;color:#fff;font-weight:600;cursor:pointer}
.tpl-${meta.id} .mh-sug{display:flex;flex-wrap:wrap;gap:6px}.tpl-${meta.id} .mh-sug button{padding:5px 10px;border:1px solid #ddd;border-radius:999px;background:#fff;font-size:12px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tpl-${meta.id} .mh-wl{display:grid;gap:8px;align-content:start;max-height:none}
.tpl-${meta.id} .mh-pop{border:0;border-radius:12px;padding:0;max-width:calc(100vw - 24px);overflow:visible;background:#fff}
.tpl-${meta.id} .mh-pop::backdrop{background:rgba(0,0,0,.55)}
.tpl-${meta.id} .mh-pop-c{position:relative;max-width:100%;overflow:hidden;border-radius:12px}
.tpl-${meta.id} .mh-pop-x{position:absolute;right:-6px;top:-6px;z-index:2;width:30px;height:30px;border:0;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:18px;cursor:pointer}
.tpl-${meta.id} .mh-qa{position:fixed;right:max(14px,calc(50% - ${W / 2}px + 14px));bottom:76px;z-index:45;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.tpl-${meta.id} .mh-qa-list{display:none;flex-direction:column;gap:8px}.tpl-${meta.id} .mh-qa.open .mh-qa-list{display:flex}
.tpl-${meta.id} .mh-qa-b,.tpl-${meta.id} .mh-qa-t{display:grid;place-items:center;border:0;border-radius:50%;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);padding:0}
.tpl-${meta.id} .mh-qa-b i,.tpl-${meta.id} .mh-qa-t i{display:block;width:22px;height:22px}.tpl-${meta.id} .mh-qa i svg{width:100%;height:100%;display:block}
.tpl-${meta.id} .mh-video{display:grid;place-items:center;border:0;color:#fff;font-size:40px;cursor:pointer}
.tpl-${meta.id} .mh-video iframe{width:100%;height:100%;border:0}
.tpl-${meta.id} .mh-map{overflow:hidden}
.tpl-${meta.id} .mh-line{pointer-events:none}
.tpl-${meta.id} .mh-opener{background:var(--page,#fff);color:var(--ink);text-align:center;overflow:hidden}
.tpl-${meta.id} .mh-oc{position:relative;z-index:2;padding:24px}
.tpl-${meta.id} .mh-onames{font-size:34px;margin:0 0 8px}.tpl-${meta.id} .mh-odate{margin:0 0 6px;letter-spacing:.1em}.tpl-${meta.id} .mh-oto{margin:0 0 18px;font-size:15px}
.tpl-${meta.id} .mh-obtn{padding:12px 28px;border:0;border-radius:999px;background:var(--accent);color:#fff;font:600 15px/1 inherit;cursor:pointer}
.tpl-${meta.id} .mh-cover{display:block;overflow:auto;text-align:left}
.tpl-${meta.id} .mh-cover .mh-canvas{margin:0 auto;width:var(--mh-w)}
.tpl-${meta.id} .mh-sr{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;background:none;cursor:pointer} /* bấm đâu cũng mở, như bản gốc */
.tpl-${meta.id} .mh-split{background:#fff}
.tpl-${meta.id} .mh-split .mh-pl,.tpl-${meta.id} .mh-split .mh-pr{position:absolute;top:0;height:100%;width:50%;object-fit:cover;transition:transform ${(openMs || 1200) / 1000}s ease-in-out}
.tpl-${meta.id} .mh-split .mh-pl{left:0;object-position:right}.tpl-${meta.id} .mh-split .mh-pr{right:0;object-position:left}
.tpl-${meta.id} .mh-split.opening .mh-pl{transform:translateX(-100%)}.tpl-${meta.id} .mh-split.opening .mh-pr{transform:translateX(100%)}
.tpl-${meta.id} .mh-split.opening .mh-oc{opacity:0;transition:opacity .4s}
.tpl-${meta.id} .credit{position:relative}
.tpl-${meta.id} .music-btn{right:max(14px,calc(50% - ${W / 2}px + 14px))}
${meta.css || ''}`,
  };
}

module.exports = { template, demoFrom, bindText, bindImage, fixedDateTime, eventCards };
