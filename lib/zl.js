// Máy dựng mẫu "canvas" dựng theo zenlove.me (tools/zl-snap*.js chụp bố cục → tools/zl-build.js → templates/zl/<id>.json).
// Bản gốc là khung rộng 375px, mọi phần tử đặt toạ độ tuyệt đối. Ở đây giữ nguyên toạ độ, cỡ chữ, màu, font (font Google tương tự),
// nhưng KHÔNG dùng ảnh / chữ của bản gốc: ô ảnh cưới lấy ảnh của thiệp, ảnh trang trí thay bằng hoạ tiết tự vẽ (lib/zl-orn.js),
// chữ gắn dữ liệu thiệp qua mã {g}, {b}, {dd}… (ô có mã mà thiệp chưa có dữ liệu thì ẩn), đoạn văn dài thay bằng lời của mình.
// Khối động (đếm ngược, lịch, bản đồ, xác nhận, lưu bút, mừng cưới, album) dựng bằng đúng móc của card.js.
const { esc } = require('./util');
const { inviteWord } = require('./carddata');
const { lunarText, solarToLunar, canChiYear } = require('./lunar');
const banksMod = require('./banks');
const { ORN } = require('./zl-orn');
const BANKS = Array.isArray(banksMod) ? banksMod : (banksMod.banks || []);

const pad2 = (n) => String(n).padStart(2, '0');
const WD = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const WDN = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const WDS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WDE = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_E = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? { y: m[1], m: m[2], d: m[3] } : null; };
const clock = (t) => (/^\d{2}:\d{2}$/.test(t || '') ? t : '');
const bankName = (bin) => (BANKS.find((b) => b.bin === bin) || {}).name || '';
const qrUrl = (p, who) => (p && p.qr ? p.qr : p && p.bin && p.acc ? `https://img.vietqr.io/image/${p.bin}-${encodeURIComponent(p.acc)}-qr_only.png?accountName=${encodeURIComponent(p.holder || '')}&addInfo=${encodeURIComponent('Mung cuoi ' + who)}` : '');
const noHon = (s) => String(s || '').replace(/^\s*(ông|bà)\s*[:.]?\s+/i, '');

// lời của Cưới Nha (không chép văn của mẫu gốc): đoạn văn dài của bản gốc được thay bằng câu cùng loại, độ dài gần nhất
const OWN = {
  invite: [
    'Trân trọng kính mời bạn đến chung vui cùng gia đình chúng tôi',
    'Sự hiện diện của bạn là niềm vui lớn của gia đình chúng tôi trong ngày trọng đại này',
    'Chúng mình rất mong được đón bạn đến chung vui, cùng chứng kiến và gửi lời chúc phúc trong ngày đặc biệt này của hai đứa',
    'Hai đứa mình sắp về chung một nhà. Thật vui nếu có bạn ở bên trong ngày hôm ấy để cùng nâng ly, cùng cười và giữ lại những khoảnh khắc đẹp nhất. Chờ bạn nhé!',
  ],
  thanks: [
    'Cảm ơn bạn rất nhiều!',
    'Cảm ơn bạn đã dành thời gian chung vui cùng chúng mình',
    'Cảm ơn bạn đã luôn ở bên, yêu thương và ủng hộ chúng mình. Sự có mặt của bạn làm ngày vui thêm trọn vẹn',
    'Cảm ơn bạn vì đã đồng hành cùng chúng mình trên chặng đường vừa qua. Mong rằng ngày vui này cũng sẽ là một kỷ niệm đẹp của bạn — hẹn gặp bạn ở tiệc cưới nhé!',
  ],
  love: [
    'Mãi bên nhau bạn nhé',
    'Từ hôm nay, mọi ngày đều là ngày của chúng mình',
    'Gặp nhau là duyên, thương nhau là nợ, về chung một nhà là phúc của đôi ta',
    'Có những người chỉ cần gặp một lần là biết sẽ đi cùng nhau rất lâu. Chúng mình đã tìm thấy nhau như thế — giữa những ngày bình thường, và muốn cùng nhau viết tiếp thật nhiều trang mới',
    'Tình yêu không phải là nhìn nhau, mà là cùng nhìn về một hướng. Hôm nay chúng mình chọn nắm tay nhau thật chặt, để những ngày sau dù nắng hay mưa cũng có người cùng đi, cùng cười và cùng xây một mái ấm nhỏ thật bình yên',
  ],
  eninvite: ['Join us as we celebrate our wedding', 'We would love for you to join us as we begin our forever together', 'Together with our families, we joyfully invite you to celebrate the beginning of our new life together. Your presence would mean the world to us'],
  enthanks: ['Thank you!', 'Thank you for being part of our special day', 'Thank you for your love and support. Having you with us makes this day complete, and we cannot wait to celebrate together'],
  enlove: ['Forever starts today', 'Two hearts, one love, one beautiful journey', 'Every love story is beautiful, but ours is our favorite. Today we promise to walk side by side, through every season of life'],
};
const ownText = (kind, len) => { const L = OWN[kind] || OWN.love; return L.reduce((a, s) => (Math.abs(s.length - len) < Math.abs(a.length - len) ? s : a), L[0]); };

// lễ của thiệp cho từng "ô lễ" của bản gốc (vu quy / thành hôn / tiệc …)
function evKind(name) {
  const n = String(name || '');
  if (/tiệc|liên\s*hoan|reception|party/i.test(n)) return 'tiec';
  if (/vu\s*quy|xuất\s*giá|nhà\s*gái/i.test(n)) return 'vuquy';
  if (/thành\s*hôn|tân\s*hôn|hôn\s*lễ|lễ\s*cưới|rước\s*dâu|nhà\s*trai/i.test(n)) return 'thanhhon';
  return 'khac';
}
// hai lượt: ghép đúng loại trước, ô còn trống lấy lễ chưa dùng theo thứ tự
function mapEvents(kinds, d) {
  const evs = (d.events || []).filter((e) => e && e.name && !/^\+\s/.test(e.name));
  const used = new Set(), out = kinds.map(() => null);
  kinds.forEach((k, i) => {
    if (k === 'any') return;
    const j = evs.findIndex((e, n) => !used.has(n) && evKind(e.name) === k);
    if (j >= 0) { used.add(j); out[i] = evs[j]; }
  });
  kinds.forEach((k, i) => {
    if (out[i]) return;
    const j = evs.findIndex((e, n) => !used.has(n));
    if (j >= 0) { used.add(j); out[i] = evs[j]; }
  });
  return out;
}
function partyOf(d) {
  const evs = (d.events || []).filter((e) => e && e.name);
  return evs.find((e) => /tiệc/i.test(e.name)) || evs[evs.length - 1] || null;
}

function dateVals(pre, iso, time) {
  const p = parts(iso), o = {};
  if (!p) return o;
  const dt = new Date(Date.UTC(+p.y, +p.m - 1, +p.d)), w = dt.getUTCDay();
  Object.assign(o, { [pre + 'dd']: p.d, [pre + 'd']: String(+p.d), [pre + 'mm']: p.m, [pre + 'm']: String(+p.m), [pre + 'yyyy']: p.y, [pre + 'yy']: p.y.slice(2),
    [pre + 'wd']: WD[w], [pre + 'wdn']: WDN[w], [pre + 'wds']: WDS[w], [pre + 'wde']: WDE[w], [pre + 'mon']: MON_E[+p.m - 1] });
  try {
    const l = solarToLunar(+p.d, +p.m, +p.y);
    Object.assign(o, { [pre + 'ld']: String(l.day), [pre + 'ldd']: pad2(l.day), [pre + 'lm']: String(l.month), [pre + 'lmm']: pad2(l.month), [pre + 'ly']: canChiYear(l.year), [pre + 'lunar']: lunarText(iso) });
  } catch (e) { /* ngày không hợp lệ */ }
  const t = clock(time);
  if (t) Object.assign(o, { [pre + 't']: t, [pre + 'th']: t.replace(':', 'h'), [pre + 'hh']: t.slice(0, 2), [pre + 'min']: t.slice(3), [pre + 'h']: String(+t.slice(0, 2)) });
  return o;
}

// mọi giá trị mã {…} của một thiệp
function values(ctx, model) {
  const d = ctx.d, gr = d.groom || {}, br = d.bride || {};
  const party = partyOf(d);
  const v = {
    g: ctx.g, b: ctx.b, gf: gr.fullName || ctx.g, bf: br.fullName || ctx.b, gi: (ctx.g.trim().split(/\s+/).pop() || '')[0] || '', bi: (ctx.b.trim().split(/\s+/).pop() || '')[0] || '',
    grank: gr.rank || '', brank: br.rank || '',
    gfa: gr.father || '', gmo: gr.mother || '', bfa: br.father || '', bmo: br.mother || '',
    gfan: noHon(gr.father), gmon: noHon(gr.mother), bfan: noHon(br.father), bmon: noHon(br.mother),
    gad: gr.address || '', bad: br.address || '', gph: gr.phone || '', bph: br.phone || '',
    guest: ctx.guest ? ctx.guest.name : 'Quý Khách', inv: inviteWord(d, 'Trân trọng kính mời'),
    msg: d.message || '', pp: party ? (party.place || '') : '', pa: party ? (party.address || '') : '', pn: party ? party.name : '',
    ...dateVals('', d.date, (party && party.time) || d.time),
  };
  const evs = mapEvents(model.evs || [], d);
  evs.forEach((e, i) => {
    if (!e) return;
    Object.assign(v, { [`e${i}n`]: e.name || '', [`e${i}p`]: e.place || '', [`e${i}a`]: e.address || '' }, dateVals(`e${i}`, e.date || d.date, e.time));
  });
  return v;
}
const MOD = { up: (s) => s.toLocaleUpperCase('vi'), low: (s) => s.toLocaleLowerCase('vi'), cap: (s) => s.toLocaleLowerCase('vi').replace(/(^|\s)(\p{L})/gu, (m, a, c) => a + c.toLocaleUpperCase('vi')) };
// thay mã; trả null nếu có mã thiếu dữ liệu (ô bị ẩn). {own:invite:120} = câu của mình loại invite, dài ~120
function fill(t, v) {
  let miss = false;
  const out = String(t).replace(/\{([a-z0-9]+)(?::(\w+))?(?::(\d+))?(?:\|(\w+))?\}/g, (m, k, a, n, mod) => {
    let s;
    if (k === 'own') s = ownText(a, +n || 80);
    else s = v[k];
    if (s === undefined || s === null || s === '') { miss = true; return ''; }
    s = String(s);
    return mod && MOD[mod] ? MOD[mod](s) : s;
  });
  return miss ? null : out;
}

const GIFT_TXT = /mừng\s*cưới|quà\s*mừng|gửi\s*quà|hộp\s*quà|wedding\s*gift|\bgift\b/iu;
const LOOP = { pulse: 'zlPulse 2s ease-in-out infinite', bounce: 'zlBounce 2s ease-in-out infinite', float: 'zlFloat 3.2s ease-in-out infinite', spin: 'zlSpin 8s linear infinite', heart: 'zlHeart 1.4s ease-in-out infinite', shake: 'zlShake 2.4s ease-in-out infinite' };
const box = (it) => `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px${it.z ? `;z-index:${it.z}` : ''}${it.op !== undefined && it.op < 1 ? `;opacity:${it.op}` : ''}${it.rot ? `;transform:rotate(${it.rot}deg)` : ''}`;
const textCss = (s, fonts) => [s.f && `font-family:${fonts(s.f)}`, s.fs && `font-size:${s.fs}px`, s.fw && s.fw !== '400' && `font-weight:${s.fw}`, s.fi && 'font-style:italic', s.lh && `line-height:${s.lh === 'normal' ? 'normal' : s.lh + 'px'}`, s.ls && `letter-spacing:${s.ls}px`, s.c && `color:${s.c}`, s.al && `text-align:${s.al}`, s.tt && `text-transform:${s.tt}`, s.ts && `text-shadow:${s.ts}`].filter(Boolean).join(';');

function renderItem(it, ctx, env) {
  const cls = `zl-i${it.rv === 0 ? '' : ' reveal'}${it.anim ? ' zl-loop' : ''}`;
  const anim = it.anim && LOOP[it.anim] ? `;--zl-loop:${LOOP[it.anim]}` : '';
  const st = `${box(it)}${anim}`;
  if (it.k === 't') {
    const s = fill(it.t, env.v);
    if (s === null || !s.trim()) return '';
    // tắt "Mừng cưới": ẩn cả tiêu đề / lời mời gửi quà (lời chúc mừng cưới vẫn giữ)
    if (!ctx.d.show.gift && GIFT_TXT.test(s) && !/lời\s*chúc/i.test(s)) return '';
    return `<div class="${cls} zl-t${it.one ? ' zl-one' : ''}" style="${st};${textCss(it, env.font)}">${esc(s)}</div>`;
  }
  if (it.k === 'p') {
    const list = env.photos;
    if (!list.length) return '';
    const i = it.i % list.length, u = list[i];
    const r = it.r ? `;border-radius:${it.r}` : '';
    const di = env.galleryIdx.has(u) ? ` data-i="${env.galleryIdx.get(u)}"` : '';
    return `<button type="button" class="${cls} zl-p${di ? ' ph' : ''}"${di} aria-label="Ảnh cưới" style="${st}${r};background-image:url('${esc(u)}')${it.pos ? `;background-position:${it.pos}` : ''}${it.bd ? `;border:${it.bd}` : ''}${it.sh ? `;box-shadow:${it.sh}` : ''}"></button>`;
  }
  if (it.k === 'o') {
    const f = ORN[it.n];
    if (!f) return '';
    return `<div class="${cls} zl-o zl-o-${it.n}" style="${st};color:${it.c || 'var(--accent)'}">${f(it.n === 'seal' ? esc(env.v.gi + env.v.bi) : '')}</div>`;
  }
  if (it.k === 's') return `<div class="${cls} zl-s" style="${st};color:${it.c || 'inherit'}">${it.svg}</div>`;
  if (it.k === 'r') {
    return `<div class="${cls} zl-r" style="${st}${it.bg ? `;background:${it.bg}` : ''}${it.grad ? `;background-image:${it.grad}` : ''}${it.bd ? `;border:${it.bd}` : ''}${it.r ? `;border-radius:${it.r}` : ''}${it.sh ? `;box-shadow:${it.sh}` : ''}"></div>`;
  }
  if (it.k === 'w') return renderWidget(it, ctx, env, cls, st);
  return '';
}

function renderWidget(it, ctx, env, cls, st) {
  const d = ctx.d, v = env.v, ts = textCss(it, env.font);
  const btnBg = it.btn || 'var(--accent)';
  if (it.n === 'countdown') {
    if (!ctx.dparts) return '';
    const L = it.labels || ['Ngày', 'Giờ', 'Phút', 'Giây'];
    return `<div class="${cls} zl-cd" style="${st};${ts}">${['d', 'h', 'm', 's'].map((k, i) => `<div class="zl-cd-c"${it.cell ? ` style="background:${it.cell}${it.cellR ? `;border-radius:${it.cellR}` : ''}${it.cellBd ? `;border:${it.cellBd}` : ''}"` : ''}><b data-cd="${k}">0</b><small>${esc(L[i])}</small></div>`).join('')}</div>`;
  }
  if (it.n === 'calendar') {
    const p = ctx.dparts; if (!p) return '';
    const y = +p.y, m = +p.m, day = +p.d;
    const sunFirst = !!it.sunFirst;
    const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + (sunFirst ? 0 : 6)) % 7;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const W = it.wk || (sunFirst ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
    let cells = W.map((w) => `<span class="w">${esc(w)}</span>`).join('') + '<span></span>'.repeat(first);
    for (let i = 1; i <= days; i++) cells += i === day ? `<span class="on"><i style="color:${it.hl || 'var(--accent)'}">${ORN.heart()}</i><b>${i}</b></span>` : `<span>${i}</span>`;
    const head = it.head === 'en' ? `${MON_E[m - 1]} ${y}` : `Tháng ${m} / ${y}`;
    return `<div class="${cls} zl-cal" style="${st};${ts}">${it.head === 'none' ? '' : `<div class="zl-cal-h"${it.hc ? ` style="color:${it.hc}"` : ''}>${esc(head)}</div>`}<div class="zl-cal-g">${cells}</div></div>`;
  }
  if (it.n === 'map') {
    const e = (it.ev !== undefined && env.evs[it.ev]) || partyOf(d);
    const addr = e && (e.address || e.place);
    if (!addr) return '';
    const q = encodeURIComponent(addr);
    return `<div class="${cls} zl-map" style="${st}${it.r ? `;border-radius:${it.r}` : ''}"><iframe loading="lazy" title="Bản đồ" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${q}&amp;output=embed"></iframe></div>`;
  }
  if (it.n === 'rsvp') {
    if (!d.show.rsvp) return '';
    const gname = ctx.guest ? esc(ctx.guest.name) : '';
    return `<form class="${cls} form zl-form" id="rsvpForm" style="${st};${ts}">
      <input name="name" required maxlength="80" value="${gname}" placeholder="Họ và tên *">
      <div class="choice"><label><input type="radio" name="attending" value="yes" checked><span>Có, tôi sẽ đến</span></label><label><input type="radio" name="attending" value="no"><span>Tiếc quá, tôi bận mất rồi</span></label></div>
      <div class="row2"><select name="count">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => `<option value="${k}">${k} người</option>`).join('')}</select><select name="side"><option value="trai">Khách nhà trai</option><option value="gai">Khách nhà gái</option></select></div>
      <button class="btn block" type="submit" style="background:${btnBg};border-color:${btnBg}">${esc(it.label || 'Gửi xác nhận')}</button>
      <p class="form-msg" role="status"></p></form>`;
  }
  if (it.n === 'wish') {
    if (!d.show.wishes) return '';
    return `<form class="${cls} form zl-form" id="wishForm" style="${st};${ts}">
      <input name="name" required maxlength="60" value="${ctx.guest ? esc(ctx.guest.name) : ''}" placeholder="Tên của bạn *">
      <textarea name="message" required maxlength="500" rows="3" placeholder="Lời chúc của bạn *"></textarea>
      <button class="btn block" type="submit" style="background:${btnBg};border-color:${btnBg}">${esc(it.label || 'Gửi lời chúc')}</button>
      <p class="form-msg" role="status"></p></form>`;
  }
  if (it.n === 'wishlist') {
    if (!d.show.wishes) return '';
    return `<div class="${cls} wish-list zl-wl" id="wishList" style="${st};${ts}">${(env.wishes || []).map((w) => `<div class="wish"><b>${esc(w.name)}</b><p>${esc(w.message)}</p></div>`).join('')}</div>`;
  }
  if (it.n === 'gift') {
    if (!d.show.gift) return '';
    const who = it.who === 'bride' ? 'bride' : 'groom';
    const p = (d.gifts || {})[who] || {}, name = who === 'groom' ? ctx.g : ctx.b;
    const qr = qrUrl(p, name);
    if (!qr) return '';
    const code = (BANKS.find((b) => b.bin === p.bin) || {}).code || '';
    const gid = env.giftId ? '' : ' id="zlGift"'; env.giftId = true;
    return `<div class="${cls} zl-gift"${gid} data-gift data-who="${who === 'groom' ? 'Mừng cưới chú rể' : 'Mừng cưới cô dâu'}" data-ba="${p.acc && code ? esc(`${p.acc}@${code}`) : ''}" data-tn="${esc('Mung cuoi ' + name)}" data-bank="${esc(bankName(p.bin))}" data-acc="${esc(p.acc || '')}" data-holder="${esc(p.holder || '')}" style="${st};${ts}">
      <img loading="lazy" src="${esc(qr)}" alt="Mã QR mừng cưới" width="160" height="160">
      <p class="zl-gift-t">${esc(bankName(p.bin))}${p.acc ? ` · ${esc(p.acc)}` : ''}</p>${p.holder ? `<p class="zl-gift-h">${esc(p.holder)}</p>` : ''}</div>`;
  }
  if (it.n === 'album') {
    const list = d.photos || [];
    if (!d.show.gallery || !list.length) return '';
    const per = it.per || 1, gap = it.gap === undefined ? 8 : it.gap;
    return `<div class="${cls} zl-album" style="${st};gap:${gap}px">${list.map((u, i) => `<button type="button" class="ph" data-i="${i}" aria-label="Ảnh ${i + 1}" style="flex:none;width:calc((100% - ${gap * (per - 1)}px) / ${per});background-image:url('${esc(u)}')${it.r ? `;border-radius:${it.r}` : ''}"></button>`).join('')}</div>`;
  }
  if (it.n === 'grid') {
    const list = d.photos || [];
    if (!d.show.gallery || !list.length) return '';
    const cols = it.cols || 2, gap = it.gap === undefined ? 6 : it.gap;
    return `<div class="${cls} zl-grid" style="${st};gap:${gap}px;grid-template-columns:repeat(${cols},1fr)">${list.map((u, i) => `<button type="button" class="ph" data-i="${i}" aria-label="Ảnh ${i + 1}" style="background-image:url('${esc(u)}')${it.r ? `;border-radius:${it.r}` : ''}"></button>`).join('')}</div>`;
  }
  if (it.n === 'button') {
    // nút: chỉ đường (bản đồ lễ tiệc), xác nhận / lưu bút / mừng cưới (cuộn tới khối đó), còn lại để trang trí
    const label = fill(it.t || '', v); if (label === null) return '';
    if (!d.show.gift && GIFT_TXT.test(label) && !/lời\s*chúc/i.test(label)) return '';
    const e = (it.ev !== undefined && env.evs[it.ev]) || partyOf(d);
    let href = '';
    if (it.act === 'map' && e && (e.address || e.place)) href = e.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.address || e.place)}`;
    else if (it.act === 'rsvp' && d.show.rsvp) href = '#rsvpForm';
    else if (it.act === 'wish' && d.show.wishes) href = '#wishForm';
    else if (it.act === 'gift' && d.show.gift) href = '#zlGift';
    else if (it.act) return '';
    const ext = /^https?:/.test(href);
    return `<a class="${cls} zl-btn"${href ? ` href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}` : ''} style="${st};${ts}${it.bg ? `;background:${it.bg}` : ''}${it.r ? `;border-radius:${it.r}` : ''}${it.bd ? `;border:${it.bd}` : ''}${it.sh ? `;box-shadow:${it.sh}` : ''}">${esc(label)}</a>`;
  }
  return '';
}

// ---------- màn mở thiệp (vẽ lại kiểu mở của nền tảng gốc bằng hoạ tiết của mình) ----------
function opener(ctx, model, env) {
  const o = model.opener || { kind: 'tap' };
  const v = env.v, p = ctx.dparts;
  const date = p ? `${p.d} · ${p.m} · ${p.y}` : '';
  const guest = `<p class="zl-o-to">${esc(v.inv)}</p><p class="zl-o-guest">${esc(v.guest)}</p>`;
  const names = `<p class="zl-o-names">${esc(ctx.g)} <span>&amp;</span> ${esc(ctx.b)}</p>`;
  if (o.kind === 'door') {
    return `<div class="opener zl-op zl-op-door" id="opener" data-open-ms="1300"><div class="zl-door l"></div><div class="zl-door r"></div>
      <div class="zl-op-c">${guest}<div class="zl-seal">${ORN.seal(esc(v.gi + v.bi))}</div><button class="zl-obtn" id="openBtn">Mở thiệp</button></div></div>`;
  }
  if (o.kind === 'card') {
    return `<div class="opener zl-op zl-op-card" id="opener" data-open-ms="1300"><div class="zl-ocard"><span class="zl-ohy">${ORN.hy()}</span>${names}<p class="zl-o-date">${esc(date)}</p>${guest}<div class="zl-seal">${ORN.seal(esc(v.gi + v.bi))}</div><button class="zl-obtn" id="openBtn">Mở thiệp</button></div></div>`;
  }
  if (o.kind === 'envelope') {
    return `<div class="opener zl-op zl-op-env" id="opener" data-open-ms="1500"><div class="zl-env"><div class="zl-env-flap"></div><div class="zl-env-body">${guest}<p class="zl-o-head">A love letter from</p>${names}</div><div class="zl-seal">${ORN.seal(esc(v.gi + v.bi))}</div></div><button class="zl-obtn" id="openBtn">Mở thiệp</button></div>`;
  }
  if (o.kind === 'cover') {
    const u = env.photos[0];
    return `<div class="opener zl-op zl-op-cover" id="opener" data-open-ms="900">${u ? `<div class="zl-cov" style="background-image:url('${esc(u)}')"></div>` : ''}<div class="zl-cov-sh"></div><div class="zl-op-c">${guest}${names}<p class="zl-o-date">${esc(date)}</p><button class="zl-obtn" id="openBtn">Mở thiệp</button></div></div>`;
  }
  // mẫu gốc hiện thẳng thiệp: lớp mờ nhẹ với nút "Chạm để mở thiệp" (bấm để bật nhạc), mở là thấy trang đầu
  return `<div class="opener zl-op zl-op-tap" id="opener" data-open-ms="500"><div class="zl-op-c">${guest}${names}<button class="zl-obtn" id="openBtn">Chạm để mở thiệp</button></div></div>`;
}

const FONT_FALLBACK = (f) => (/script|vibes|dancing|brush|allura|parisienne|ephesis|corinthia|moon|charm|mea|imperial|pinyon/i.test(f) ? 'cursive' : /sans|montserrat|quicksand|nunito|be vietnam|inter|roboto/i.test(f) ? 'sans-serif' : 'serif');

function template(meta) {
  const model = meta.json;
  const W = model.W || 375, id = meta.id;
  const fam = [...new Set(model.items.map((i) => i.f).filter(Boolean).concat(model.google || []))];
  const fonts = fam.length ? `https://fonts.googleapis.com/css2?${fam.map((f) => `family=${f.replace(/ /g, '+')}:ital,wght@0,400;0,500;0,600;0,700;1,400`).join('&')}&display=swap` : '';
  const font = (f) => `'${f}',${FONT_FALLBACK(f)}`;
  const pal = model.pal || {};
  const env0 = (ctx, opts = {}) => {
    const v = values(ctx, model);
    const d = ctx.d;
    const photos = [...new Set([d.cover, ...(d.photos || [])].filter(Boolean))];
    const galleryIdx = new Map((d.photos || []).map((u, i) => [u, i]));
    return { v, photos, galleryIdx, font, wishes: opts.wishes || [], evs: mapEvents(model.evs || [], d) };
  };
  const palettes = [{ id: 'goc', name: 'Màu gốc', swatch: [pal.bg || '#fff', pal.accent || '#a33'], vars: { '--page': pal.page || pal.bg || '#fff', '--bg': pal.bg || '#fff', '--paper': pal.bg || '#fff', '--ink': pal.ink || '#333', '--muted': pal.muted || '#777', '--accent': pal.accent || '#a33', '--accent-ink': '#fff', '--gold': pal.gold || pal.accent || '#b08d57', '--line': pal.line || '#e5e5e5', '--font-title': font(model.fTitle || 'Playfair Display'), '--font-script': font(model.fScript || 'Great Vibes'), '--font-body': font(model.fBody || 'Montserrat') } }]
    .concat(meta.palettes || []);
  return {
    id,
    name: meta.name,
    group: meta.group || 'hoa',
    badge: meta.badge || 'Mới',
    desc: meta.desc || 'Thiệp cưới một trang: ảnh cưới, thông tin lễ, lịch, bản đồ, xác nhận tham dự và mừng cưới',
    fonts,
    palettes,
    demo: meta.demo || {},
    layout: ['canvas'],
    title: (text) => `<h2 class="zl-h">${esc(text)}</h2>`,
    opener: (ctx) => opener(ctx, model, env0(ctx)),
    cover: () => '',
    sections: {
      canvas(ctx, opts) {
        const env = env0(ctx, opts);
        const body = model.items.map((it) => renderItem(it, ctx, env)).join('');
        // khung thiết kế rộng W px: phóng / thu cả khung theo bề ngang cột thiệp (tối đa 430px)
        // chữ một dòng dài hơn chữ mẫu (tên, bố mẹ, địa chỉ của thiệp): thu nhỏ cỡ chữ cho vừa khung (tối đa còn 55%)
        const fit = `<script>(function(){function f(){var c=document.querySelector('.tpl-${id} .zl-wrap');if(!c)return;var k=Math.min(c.clientWidth,430)/${W};document.querySelectorAll('.tpl-${id} .zl-canvas').forEach(function(x){x.style.zoom=String(k)})}function t(){document.querySelectorAll('.tpl-${id} .zl-one').forEach(function(e){if(!e.dataset.fs)e.dataset.fs=e.style.fontSize||'x';e.style.fontSize=e.dataset.fs==='x'?'':e.dataset.fs;var s=parseFloat(getComputedStyle(e).fontSize),m=s*.55;while(e.scrollWidth>e.clientWidth+1&&s>m){s-=.5;e.style.fontSize=s+'px'}})}f();document.addEventListener('DOMContentLoaded',function(){f();t()});if(document.fonts)document.fonts.ready.then(t);addEventListener('resize',f)})()</script>`;
        return `<div class="zl-wrap" style="background:${model.bg || 'var(--bg)'}"><div class="zl-canvas" style="width:${W}px;height:${model.H}px">${body}</div></div>${model.snow ? `<div class="zl-snow" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 7.3) % 100}%;animation-delay:-${(i * 1.7) % 9}s;animation-duration:${8 + (i % 5)}s">${ORN[model.snow] ? ORN[model.snow]() : ORN.heart()}</i>`).join('')}</div>` : ''}${fit}`;
      },
    },
    css: `
.tpl-${id} .card{max-width:430px;overflow:clip;background:${model.bg || 'var(--bg)'}}
.tpl-${id} .zl-wrap{position:relative;width:100%;overflow:clip;isolation:isolate}
.tpl-${id} .zl-canvas{position:relative;margin:0 auto}
.tpl-${id} .zl-i{position:absolute;box-sizing:border-box;margin:0}
.tpl-${id} .zl-i.reveal{transform:translateY(14px)}
.tpl-${id} .zl-i.reveal.in{transform:none}
.tpl-${id} .zl-loop.in,.tpl-${id} .zl-loop:not(.reveal){animation:var(--zl-loop)}
.tpl-${id} .zl-t{white-space:pre-wrap;overflow-wrap:break-word;color:var(--ink)}
.tpl-${id} .zl-t.zl-one{white-space:nowrap}
.tpl-${id} .zl-p{display:block;padding:0;border:0;background:#ddd center/cover no-repeat;cursor:pointer}
.tpl-${id} .zl-o svg{display:block;width:100%;height:100%}
.tpl-${id} .zl-o{pointer-events:none}
.tpl-${id} .zl-r{pointer-events:none}
.tpl-${id} .zl-s{pointer-events:none}.tpl-${id} .zl-s svg{display:block;width:100%;height:100%;overflow:visible}
.tpl-${id} .zl-cd{display:flex;justify-content:center;gap:10px}
.tpl-${id} .zl-cd-c{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.tpl-${id} .zl-cd-c b{font-size:1.6em;font-weight:600}.tpl-${id} .zl-cd-c small{margin-top:5px;font-size:.75em}
.tpl-${id} .zl-cal{display:flex;flex-direction:column}
.tpl-${id} .zl-cal-h{text-align:center;font-weight:600;margin-bottom:6px}
.tpl-${id} .zl-cal-g{flex:1;display:grid;grid-template-columns:repeat(7,1fr);align-content:space-evenly;text-align:center}
.tpl-${id} .zl-cal-g span{position:relative;display:grid;place-items:center;padding:4px 0}
.tpl-${id} .zl-cal-g .w{font-weight:600;font-size:.85em;opacity:.8}
.tpl-${id} .zl-cal-g .on{color:#fff}.tpl-${id} .zl-cal-g .on b{position:relative;z-index:1}
.tpl-${id} .zl-cal-g .on i{position:absolute;left:50%;top:50%;width:2.1em;height:2.1em;transform:translate(-50%,-50%);animation:zlHeart 1.4s ease-in-out infinite}
.tpl-${id} .zl-cal-g .on i svg{width:100%;height:100%;display:block}
.tpl-${id} .zl-map{overflow:hidden}.tpl-${id} .zl-map iframe{width:100%;height:100%;border:0;display:block}
.tpl-${id} .zl-form{display:grid;gap:8px;align-content:start;text-align:left}
.tpl-${id} .zl-form input:not([type=radio]),.tpl-${id} .zl-form select,.tpl-${id} .zl-form textarea{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid rgba(0,0,0,.18);border-radius:8px;font:14px/1.4 inherit;font-family:inherit;background:rgba(255,255,255,.92);color:#222}
.tpl-${id} .zl-form .choice{display:grid;gap:6px;font-size:14px}.tpl-${id} .zl-form .choice label{display:flex;gap:8px;align-items:center}
.tpl-${id} .zl-form .choice input{width:18px;height:18px;margin:0;accent-color:var(--accent)}
.tpl-${id} .zl-form .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tpl-${id} .zl-form .btn{width:auto;justify-self:center;padding:10px 26px;border:1px solid;border-radius:999px;color:#fff;font:600 14px/1.2 inherit;font-family:inherit;cursor:pointer}
.tpl-${id} .zl-form .form-msg{margin:0;font-size:13px;text-align:center}
.tpl-${id} .zl-wl{display:grid;gap:8px;align-content:start;overflow:auto}
.tpl-${id} .zl-wl .wish{padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.75);text-align:left}
.tpl-${id} .zl-wl .wish b{color:var(--accent)}.tpl-${id} .zl-wl .wish p{margin:2px 0 0;font-size:13px}
.tpl-${id} .zl-gift{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer}
.tpl-${id} .zl-gift img{width:min(160px,70%);height:auto;aspect-ratio:1;background:#fff;padding:6px;border-radius:8px}
.tpl-${id} .zl-gift p{margin:0;font-size:13px;text-align:center}
.tpl-${id} .zl-album{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.tpl-${id} .zl-album::-webkit-scrollbar{display:none}
.tpl-${id} .zl-album .ph,.tpl-${id} .zl-grid .ph{display:block;height:100%;padding:0;border:0;background:#ddd center/cover;scroll-snap-align:start;cursor:pointer;aspect-ratio:auto;grid-column:auto}
.tpl-${id} .zl-grid{display:grid;align-content:start}.tpl-${id} .zl-grid .ph{height:auto;aspect-ratio:3/4}
.tpl-${id} .zl-btn{display:flex;align-items:center;justify-content:center;text-decoration:none;color:#fff;background:var(--accent);border-radius:999px;cursor:pointer}
.tpl-${id} .zl-snow{position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden;max-width:430px;margin:0 auto}
.tpl-${id} .zl-snow i{position:absolute;top:-30px;width:14px;height:14px;color:var(--accent);opacity:.55;animation:zlFall 9s linear infinite}
.tpl-${id} .zl-snow svg{width:100%;height:100%;display:block}
@keyframes zlFall{to{transform:translate3d(40px,110vh,0) rotate(300deg)}}
@keyframes zlPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes zlBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes zlFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes zlSpin{to{transform:rotate(360deg)}}
@keyframes zlHeart{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.12)}}
@keyframes zlShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}
/* màn mở thiệp */
.tpl-${id} .zl-op{display:grid;place-items:center;text-align:center;color:var(--ink);background:var(--bg);overflow:hidden}
.tpl-${id} .zl-op-c{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:24px}
.tpl-${id} .zl-o-to{margin:0;font:500 13px/1.4 var(--font-body);letter-spacing:.18em;text-transform:uppercase;opacity:.8}
.tpl-${id} .zl-o-guest{margin:0 0 8px;font:400 34px/1.2 var(--font-script);color:var(--accent)}
.tpl-${id} .zl-o-names{margin:4px 0;font:400 38px/1.2 var(--font-script);color:var(--accent)}.tpl-${id} .zl-o-names span{font-size:.7em}
.tpl-${id} .zl-o-date{margin:0 0 10px;font:500 15px/1 var(--font-title);letter-spacing:.2em}
.tpl-${id} .zl-o-head{margin:10px 0 0;font:500 12px/1 var(--font-body);letter-spacing:.3em;text-transform:uppercase}
.tpl-${id} .zl-obtn{margin-top:10px;padding:12px 30px;border:0;border-radius:999px;background:var(--accent);color:#fff;font:600 15px/1 var(--font-body);cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.18);animation:zlPulse 2s ease-in-out infinite}
.tpl-${id} .zl-seal{width:92px;height:92px;color:var(--accent);filter:drop-shadow(0 4px 8px rgba(0,0,0,.3));animation:zlPulse 2s ease-in-out infinite}
.tpl-${id} .zl-seal svg{width:100%;height:100%;display:block}
.tpl-${id} .opening .zl-seal{animation:zlSealBreak .7s ease-in forwards}
@keyframes zlSealBreak{to{transform:scale(1.5);opacity:0}}
.tpl-${id} .zl-op-tap{background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(3px)}
.tpl-${id} .zl-op-tap.opening{opacity:0;transition:opacity .5s}
.tpl-${id} .zl-op-door{background:transparent;perspective:1400px}
.tpl-${id} .zl-door{position:absolute;top:0;bottom:0;width:50%;background:var(--accent);background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.06) 0 2px,transparent 2px 14px),linear-gradient(90deg,rgba(0,0,0,.18),transparent 30%,transparent 70%,rgba(0,0,0,.18));transition:transform 1.2s cubic-bezier(.6,.05,.3,1)}
.tpl-${id} .zl-door::after{content:"";position:absolute;inset:18px;border:1.5px solid rgba(255,255,255,.35)}
.tpl-${id} .zl-door.l{left:0;transform-origin:left center}.tpl-${id} .zl-door.r{right:0;transform-origin:right center}
.tpl-${id} .zl-op-door .zl-op-c{color:#fff}.tpl-${id} .zl-op-door .zl-o-guest{color:#fff}
.tpl-${id} .zl-op-door .zl-seal{color:${pal.gold || '#c9a24a'}}
.tpl-${id} .zl-op-door .zl-obtn{background:#fff;color:var(--accent)}
.tpl-${id} .zl-op-door.opening .zl-door.l{transform:rotateY(-100deg)}.tpl-${id} .zl-op-door.opening .zl-door.r{transform:rotateY(100deg)}
.tpl-${id} .zl-op-door.opening .zl-op-c>:not(.zl-seal){opacity:0;transition:opacity .3s}
.tpl-${id} .zl-op-card{background:linear-gradient(160deg,var(--accent),color-mix(in srgb,var(--accent) 70%,#000))}
.tpl-${id} .zl-ocard{position:relative;width:min(310px,84vw);padding:34px 20px 26px;background:var(--bg);border-radius:6px;box-shadow:0 20px 50px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform 1.1s ease,opacity 1.1s ease}
.tpl-${id} .zl-ohy{width:46px;height:46px;color:var(--accent);opacity:.9}.tpl-${id} .zl-ohy svg{width:100%;height:100%}
.tpl-${id} .zl-op-card.opening .zl-ocard{transform:translateY(-30px) scale(1.04);opacity:0}
.tpl-${id} .zl-op-env{background:linear-gradient(180deg,var(--bg),color-mix(in srgb,var(--accent) 18%,var(--bg)))}
.tpl-${id} .zl-env{position:relative;width:min(330px,88vw);aspect-ratio:1.45;background:color-mix(in srgb,var(--accent) 22%,#fff);border-radius:6px;box-shadow:0 18px 40px rgba(0,0,0,.25);display:grid;place-items:center}
.tpl-${id} .zl-env-flap{position:absolute;left:0;right:0;top:0;height:58%;background:color-mix(in srgb,var(--accent) 34%,#fff);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .9s ease;z-index:2}
.tpl-${id} .zl-env-body{position:relative;z-index:1;padding:24% 16px 12px;display:flex;flex-direction:column;align-items:center}
.tpl-${id} .zl-env .zl-seal{position:absolute;left:50%;top:58%;width:70px;height:70px;margin:-35px 0 0 -35px;z-index:3}
.tpl-${id} .zl-op-env .zl-obtn{margin-top:26px}
.tpl-${id} .zl-op-env.opening .zl-env-flap{transform:rotateX(180deg)}.tpl-${id} .zl-op-env.opening .zl-env{transform:translateY(40px);opacity:0;transition:all .9s ease .5s}
.tpl-${id} .zl-op-cover{background:#000;color:#fff}
.tpl-${id} .zl-cov{position:absolute;inset:-4%;background:center/cover;animation:zlKen 14s ease-in-out infinite alternate}
@keyframes zlKen{to{transform:scale(1.12) translate(-2%,-2%)}}
.tpl-${id} .zl-cov-sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.55))}
.tpl-${id} .zl-op-cover .zl-o-guest,.tpl-${id} .zl-op-cover .zl-o-names{color:#fff}
.tpl-${id} .zl-op-cover.opening{opacity:0;transition:opacity .9s}
@media (prefers-reduced-motion:reduce){.tpl-${id} .zl-loop,.tpl-${id} .zl-snow i,.tpl-${id} .zl-obtn,.tpl-${id} .zl-seal{animation:none!important}}
.tpl-${id} .music-btn{right:max(14px,calc(50% - 215px + 14px))}
${meta.css || ''}`,
  };
}

module.exports = { template, values, fill, mapEvents };
