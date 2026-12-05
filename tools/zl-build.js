// Chuyển bản chụp bố cục zenlove (tools/zl-snap-run.js) thành mẫu thiệp: templates/zl/<id>.json (bố cục) + templates/<id>.js (thông tin mẫu).
// Dùng: node tools/zl-build.js <thư-mục-bản-chụp> <slug> [<slug>…]   (--force: ghi đè cả templates/<id>.js đã sửa tay)
// Chỉ lấy bố cục (toạ độ, cỡ chữ, màu, kiểu chữ, hiệu ứng). Ảnh cưới → ô ảnh của thiệp; ảnh trang trí → hoạ tiết tự vẽ;
// chữ → mã dữ liệu thiệp ({g}, {b}, {dd}…) đoán theo nội dung; đoạn văn dài → lời của Cưới Nha ({own:…}). Mẫu sinh ra cần soát lại bằng mắt.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const [SNAP, ...SLUGS] = args.filter((a) => a !== '--force');

const R = (n) => Math.round(n);
const nfc = (s) => String(s || '').normalize('NFC');
const norm = (s) => nfc(s).replace(/\s+/g, ' ').trim();
const isUp = (s) => /\p{L}/u.test(s) && s === s.toLocaleUpperCase('vi') && s !== s.toLocaleLowerCase('vi');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- id, tên ----------
const idOf = (slug) => ('zl' + slug.replace(/^thiep-cuoi-/, 'tc').replace(/-premium$/, 'p').replace(/-pre$/, '').replace(/-new$/, 'n').replace(/[^a-z0-9]/g, '')).slice(0, 26);

// ---------- màu ----------
function rgb(c) { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c || ''); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null; }
const hex = (o) => '#' + [o.r, o.g, o.b].map((x) => R(x).toString(16).padStart(2, '0')).join('');
function hsl({ r, g, b }) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s, l }; }
const colorCss = (c) => { const o = rgb(c); if (!o) return c; return o.a < 1 ? `rgba(${o.r},${o.g},${o.b},${o.a})` : hex(o); };
function hueName(c) {
  const o = rgb(c); if (!o) return 'Ngà';
  const { h, s, l } = hsl(o);
  if (s < 0.12) return l < 0.3 ? 'Mực' : l > 0.85 ? 'Ngà' : 'Tro';
  if (h < 15 || h >= 345) return l < 0.35 ? 'Đỏ Rượu' : 'Đỏ';
  if (h < 40) return l < 0.4 ? 'Nâu' : 'Cam Đất';
  if (h < 65) return 'Vàng';
  if (h < 160) return l < 0.35 ? 'Rêu' : 'Xanh Lá';
  if (h < 200) return 'Xanh Ngọc';
  if (h < 255) return 'Xanh Lam';
  if (h < 300) return 'Tím';
  return 'Hồng';
}
const WORDS = ['Hoa Mai', 'Ngọc Lan', 'Sương Mai', 'Lụa', 'Mây', 'Trăng', 'Nắng', 'Thu', 'Xuân', 'Hạ', 'Đông', 'Gió', 'Biển', 'Sông', 'Cát', 'Ngàn Hoa', 'Hoa Cúc', 'Hoa Đào', 'Hoa Sen', 'Thạch Thảo', 'Bách Hợp', 'Mẫu Đơn', 'Tú Cầu', 'Lavender', 'Hướng Dương', 'Ánh Dương', 'Hoàng Hôn', 'Bình Minh', 'Phố Cổ', 'Đồi Thông', 'Vườn Xanh', 'Pha Lê', 'Ngọc Trai', 'Gấm', 'Nhung', 'Ruy Băng', 'Thư Tình', 'Hẹn Ước', 'Duyên', 'Tơ Hồng', 'Song Hỷ', 'Phượng', 'Uyên Ương', 'Hạc', 'Én', 'Đồng Tâm', 'Trăm Năm', 'Bến Đỗ', 'Tổ Ấm', 'Mái Nhà'];

// ---------- font: họ font của bản gốc → font Google có tiếng Việt, dáng gần giống ----------
const GOOGLE_OK = ['Tinos', 'Arimo', 'Yeseva One', 'Luxurious Script', 'Great Vibes', 'Dancing Script', 'Playfair Display', 'Cormorant Garamond', 'EB Garamond', 'Lora', 'Noto Serif', 'Crimson Pro', 'Montserrat', 'Be Vietnam Pro', 'Quicksand', 'Nunito', 'Prata', 'Alex Brush', 'Charm', 'Ephesis', 'Imperial Script', 'Corinthia', 'Moon Dance', 'Pinyon Script', 'Allura', 'Josefin Sans', 'Roboto', 'Open Sans', 'Lexend', 'Inter', 'Cormorant', 'Bodoni Moda', 'Oswald', 'Arima', 'Comfortaa', 'Pacifico', 'Lobster', 'Patrick Hand', 'Itim', 'Merriweather', 'Libre Baskerville', 'Old Standard TT', 'Dosis', 'Raleway', 'Mulish', 'Cinzel', 'Italianno'];
const FONT_TABLE = {
  'lora regular': 'Lora', signora: 'Great Vibes', quicksand: 'Quicksand', playfairdisplay: 'Playfair Display', baskervillebook: 'Cormorant Garamond', 'scarlet-bradley.regular': 'Great Vibes',
  arial: 'Arimo', mallong: 'Great Vibes', 'times new normal': 'Tinos', 'tf times new normal': 'Tinos', alisheia: 'Great Vibes', 'svn gilroy': 'Montserrat', 'brikeymoura regular': 'Dancing Script', hoatay1: 'Dancing Script',
  belindaavenue: 'Great Vibes', opensans: 'Open Sans', 'times new roman': 'Tinos', 'svn-times new roman 2': 'Tinos', 'utm times': 'Tinos', beezle: 'Dancing Script', 'marmelad regular': 'Nunito', carlytte: 'Great Vibes',
  soulnotedisplay: 'Playfair Display', chillatos: 'Great Vibes', 'helvetica now regular': 'Be Vietnam Pro', 'helvetica now bold': 'Be Vietnam Pro', newyork: 'Playfair Display', 'paris regular': 'Great Vibes',
  'miller banner': 'Cormorant Garamond', '1ftv vip baby doll': 'Dancing Script', lobster: 'Lobster', showcasesans: 'Montserrat', 'blackmango medium': 'Playfair Display', 'fz aghita': 'Great Vibes', 'loving ambros': 'Great Vibes',
  'vip cailyne': 'Great Vibes', 'svn mightiest': 'Playfair Display', 'luxurious script': 'Luxurious Script', hastegi: 'Great Vibes', 'lumios marker': 'Patrick Hand', aquarelle: 'Great Vibes', 'arcittya begatri': 'Great Vibes',
  pecita: 'Dancing Script', 'svn desire': 'Great Vibes', 'nunito light': 'Nunito', montserrat: 'Montserrat', bucthu: 'Patrick Hand', 'utm cafeta': 'Oswald', vlflashback: 'Great Vibes', faugllinbalseyn: 'Great Vibes',
  'high spirited': 'Great Vibes', 'utm edwardian': 'Pinyon Script', edwardianscriptregular: 'Pinyon Script', poppins: 'Be Vietnam Pro', 'moon light': 'Great Vibes', 'shantell sans': 'Patrick Hand', 'katty diona': 'Great Vibes',
  'monsieur la doulaise': 'Great Vibes', siyuansongtichanggui: 'Noto Serif', 'yeseva one': 'Yeseva One', sacramento: 'Great Vibes', 'ebgaramond regular': 'EB Garamond', 'ebgaramond medium': 'EB Garamond', roboto: 'Roboto',
  'vip logate': 'Josefin Sans', 'alton jnl': 'Oswald', 'outer sans light': 'Montserrat', 'svn signatie': 'Great Vibes', 'alexandria signature 400': 'Great Vibes', retrosignature: 'Dancing Script', anisasignature: 'Great Vibes',
  'svn mightiest regular': 'Playfair Display', 'huxley max': 'Oswald', 'the hamstter': 'Dancing Script', 'fz bohemian': 'Great Vibes', 'beyond perfection': 'Great Vibes', clodia: 'Great Vibes', binerka: 'Great Vibes',
  'putroe navisha': 'Great Vibes', ergisa: 'Great Vibes', sunshine: 'Dancing Script', amherst: 'Playfair Display', 'mesdag regular': 'Playfair Display', uvn: 'Montserrat',
};
function mapFont(ff) {
  const first = nfc(ff).split(',')[0].replace(/["']/g, '').trim();
  if (FONT_TABLE[first.toLowerCase()]) return FONT_TABLE[first.toLowerCase()];
  const hit = GOOGLE_OK.find((g) => g.toLowerCase() === first.toLowerCase());
  if (hit) return hit;
  const f = first.toLowerCase();
  if (/__font|system-ui|^arial|helvetica|sans|inter|avo|gotham|futura|alton|svn-?gilroy|gilroy|segoe|tahoma|verdana|utm\s*avo|nunito|quicksand|montserrat/.test(f)) return /quicksand/.test(f) ? 'Quicksand' : 'Montserrat';
  if (/script|vibes|signature|sign|brush|hand|calli|flash|ballet|charm|anisa|love|sweet|bride|beauty|allison|ephesis|alex|tangerine|wedding|swash|sunday|monday|melody|rosa|paris|hello|billion|sacramento|bilbo|mon\s*de|dancing|amsterdam|autography|madina|aquarelle|blacksword|scriptina|valentine|holiday|christmas|qalogre|lovely|aphrodite|feeling|vladimir|vl\s/.test(f)) return /dancing|hand|sweet|melody/.test(f) ? 'Dancing Script' : 'Great Vibes';
  if (/garamond|crimson|cormorant|times|baskerville|cambria|georgia|minion|caslon|noto serif|francisco|book/.test(f)) return 'Cormorant Garamond';
  if (/cafeta|cooper|bodoni|didot|vogue|logate|mightiest|trajan|cinzel|prata|playfair|serif|roman|display|banner|elegant|luxury|classic|royal/.test(f)) return 'Playfair Display';
  return 'Playfair Display';
}

// ---------- hoạ tiết thay ảnh trang trí ----------
function ornFor(it, stats) {
  const cat = (/\/resources\/([^/]+)\//.exec(it.src) || [])[1] || '';
  const a = it.w / Math.max(1, it.h);
  if (/doubleHappiness/i.test(cat)) return 'hy';
  if (/heart/i.test(cat)) return 'heart';
  if (/star/i.test(cat)) return 'sparkle';
  if (/line/i.test(cat) || a > 4) return 'line';
  if (/envelope/i.test(cat)) return 'envelope';
  if (/ring/i.test(cat)) return 'rings';
  if (it.w >= 300 && it.h >= 300 && Math.abs(a - 1) < 0.25) return 'wreath';
  if (it.w >= 330 && a > 1.6) return 'band';
  if (a > 1.6) return 'branch';
  if (a < 0.62) return 'vine';
  if (stats && stats.alpha > 0.55 && it.w > 220 && it.h > 220) return 'frame';
  return 'flower';
}

// góc xoay từ ma trận transform; bản chụp ghi khung bao (đã xoay) → tính lại khung thật
function angleOf(tf) { const m = /matrix\(([^)]+)\)/.exec(tf || ''); if (!m) return 0; const [a, b] = m[1].split(',').map(Number); return Math.round((Math.atan2(b, a) * 180) / Math.PI); }
function unrotate(it, deg) {
  if (!deg || Math.abs(deg) < 1) return it;
  const t = (Math.abs(deg) * Math.PI) / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), D = c * c - s * s;
  if (Math.abs(D) < 0.2) return { ...it, rot: deg };
  const w = (it.w * c - it.h * s) / D, h = (it.h * c - it.w * s) / D;
  if (w <= 0 || h <= 0) return { ...it, rot: deg };
  return { ...it, x: it.x + (it.w - w) / 2, y: it.y + (it.h - h) / 2, w, h, rot: deg };
}

const LOOPS = [[/pulse|heart/, 'pulse'], [/bounce/, 'bounce'], [/float/, 'float'], [/rotate|spin/, 'spin'], [/shake/, 'shake']];
const loopOf = (s) => { const n = String(s || '').split(' ')[0]; if (!n) return ''; const f = LOOPS.find(([re]) => re.test(n)); return f ? f[1] : ''; };

// ---------- gắn dữ liệu chữ ----------
const EV_RE = /^(lễ\s+(vu\s*quy|thành\s*hôn|tân\s*hôn|cưới|báo\s*hỷ|rước\s*dâu|xuất\s*giá)|hôn\s*lễ|tiệc\s*(cưới|mừng|báo\s*hỷ|thành\s*hôn|vu\s*quy|tân\s*hôn|chung\s*vui)?|khai\s*tiệc|tiệc|lễ\s*thành\s*hôn|wedding\s*(ceremony|party|reception)|ceremony|reception)\b/iu;
const kindOf = (s) => (/vu\s*quy|xuất\s*giá|nhà\s*gái/iu.test(s) ? 'vuquy' : /tiệc|reception|party/iu.test(s) ? 'tiec' : /thành\s*hôn|tân\s*hôn|hôn\s*lễ|lễ\s*cưới|rước|ceremony|nhà\s*trai/iu.test(s) ? 'thanhhon' : 'any');
const ADDR_RE = /(\bsố\s*\d|đường|phố|phường|quận|huyện|\bxã\b|tỉnh|\btp\b|thành\s*phố|hà\s*nội|hồ\s*chí\s*minh|đà\s*nẵng|hải\s*phòng|cần\s*thơ|thôn|ngõ|ngách|\bkhu\b|\bấp\b|\btổ\b|\d+\s*\/\s*\d+|\b\d{1,4}\s+[\p{L}]+\s+[\p{L}]+,)/iu;
const PLACE_RE = /^(tại\s*:?\s*)?(tư\s*gia|nhà\s*hàng|trung\s*tâm|khách\s*sạn|sảnh|tttc|nhà\s*văn\s*ho[áa]|hội\s*trường|riverside|white\s*palace|gem\s*center|adora|tầng)/iu;
const WD_RE = /(chủ\s*nhật|thứ\s*(hai|ba|tư|năm|sáu|bảy|bẩy|[2-7])(?![\p{L}\d]))/giu;
const WDE_RE = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;
const MONE = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const VI_DIA = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const tok = (k, src, tt) => `{${k}${!tt && isUp(src) ? '|up' : ''}}`;

function bindTexts(texts, W) {
  // 1. cặp tên ngắn: "A & B" xuất hiện nhiều nhất
  const pairRe = /^([\p{L}][\p{L} ]{0,28}?)\s*(?:&|＆|\band\b|\bvà\b|\+|–|-|♡|♥|❤|\|)\s*([\p{L}][\p{L} ]{0,28})$/iu;
  const cnt = new Map();
  for (const t of texts) {
    const s = norm(t.text).replace(/[\n]/g, ' ');
    if (s.length > 60) continue;
    const m = pairRe.exec(s);
    if (!m) continue;
    const a = m[1].trim(), b = m[2].trim();
    const wa = a.split(/\s+/).length, wb = b.split(/\s+/).length;
    if (wa > 4 || wb > 4 || /^(lễ|tiệc|nhà|save|our|the|we|ngày|tháng)\b/i.test(a)) continue;
    // tên người: mỗi chữ viết hoa đầu (hoặc cả dòng in hoa), không phải câu tiếng Anh
    const nameLike = (x) => x.split(/\s+/).every((w) => /^\p{Lu}/u.test(w)) || isUp(x);
    if (!nameLike(a) || !nameLike(b) || /\b(you|me|i|love|my|forever|always|and|of|to|with)\b/i.test(a + ' ' + b)) continue;
    const k = a.toLocaleLowerCase('vi') + '|' + b.toLocaleLowerCase('vi');
    cnt.set(k, (cnt.get(k) || 0) + 1 + (wa <= 2 && wb <= 2 ? 0.5 : 0));
  }
  // tên đứng riêng từng ô ("Hải Đăng" / "&" / "Như Quỳnh")
  if (!cnt.size) {
    const amp = texts.find((t) => /^\s*(&|＆|và)\s*$/.test(t.text));
    if (amp) {
      const near = texts.filter((t) => t !== amp && Math.abs(t.y - amp.y) < 160 && /^[\p{L} ]{2,30}$/u.test(norm(t.text)) && norm(t.text).split(' ').length <= 4).sort((p, q) => p.y - q.y || p.x - q.x);
      const before = near.filter((t) => t.y < amp.y || (Math.abs(t.y - amp.y) < 8 && t.x < amp.x)).pop(), after = near.find((t) => t.y > amp.y || (Math.abs(t.y - amp.y) < 8 && t.x > amp.x));
      if (before && after) cnt.set(norm(before.text).toLocaleLowerCase('vi') + '|' + norm(after.text).toLocaleLowerCase('vi'), 1);
    }
  }
  const best = [...cnt.entries()].sort((p, q) => q[1] - p[1])[0];
  const [A, B] = best ? best[0].split('|') : ['', ''];
  const lastA = A.split(' ').pop(), lastB = B.split(' ').pop();

  // 2. ô lễ (tên lễ) theo thứ tự trên xuống, trái qua phải
  const evTitles = texts.filter((t) => { const s = norm(t.text); return s.length <= 34 && s.split(' ').length <= 6 && EV_RE.test(s) && !/\d/.test(s); }).sort((p, q) => p.y - q.y || p.x - q.x);
  // gộp tên lễ trùng loại nằm sát nhau (bản gốc lặp lễ ở bìa và ở thân)
  const evs = evTitles.map((t) => kindOf(norm(t.text)));
  const slotOf = (t) => {
    let best = -1, bd = 1e9;
    evTitles.forEach((e, i) => {
      const dy = t.y - e.y; if (dy < -4 || dy > 420) return;
      const cx = t.x + t.w / 2, ex = e.x + e.w / 2;
      const overlap = Math.min(t.x + t.w, e.x + e.w) - Math.max(t.x, e.x);
      if (overlap < Math.min(t.w, e.w) * 0.3 && Math.abs(cx - ex) > 90) return;
      const dist = dy + Math.abs(cx - ex) * 0.5;
      if (dist < bd) { bd = dist; best = i; }
    });
    return best;
  };
  // tiêu đề nhà trai / nhà gái (cột bố mẹ)
  const sides = texts.map((t) => { const s = norm(t.text); return /nhà\s*trai|đằng\s*trai|groom'?s?\b|chú\s*rể/iu.test(s) && s.length < 30 ? { t, side: 'g' } : /nhà\s*gái|đằng\s*gái|bride'?s?\b|cô\s*dâu/iu.test(s) && s.length < 30 ? { t, side: 'b' } : null; }).filter(Boolean);
  const sideOf = (t) => {
    let best = null, bd = 1e9;
    for (const s of sides) {
      const dy = t.y - s.t.y; if (dy < -4 || dy > 320) continue;
      const cx = t.x + t.w / 2, sx = s.t.x + s.t.w / 2;
      if (Math.abs(cx - sx) > 120) continue;
      const d = dy + Math.abs(cx - sx);
      if (d < bd) { bd = d; best = s.side; }
    }
    if (best) return best;
    const cx = t.x + t.w / 2;
    return t.w < W * 0.62 ? (cx < W / 2 ? 'g' : 'b') : '';
  };
  let parentOrder = 0;

  const out = [];
  for (const t of texts) {
    const raw = nfc(t.text).replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').trim();
    const tt = t.st.tt;
    const slot = slotOf(t);
    const pre = slot >= 0 ? `e${slot}` : '';
    let side = null;
    const lines = raw.split('\n');
    let changed = false, drop = false, one = false;
    const res = lines.map((line0) => {
      let line = line0;
      const s = norm(line);
      if (!s) return line;
      // tài khoản ngân hàng / số điện thoại cố định của mẫu → bỏ (khối mừng cưới tự hiện)
      if (/ngân\s*hàng|\bstk\b|số\s*tài\s*khoản|chủ\s*tài\s*khoản|zenbank|\bbank\b/iu.test(s) || /\d{8,}/.test(s.replace(/[ .]/g, '')) && !/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/.test(s)) {
        if (/0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}/.test(s) && !/bank|ngân|tài khoản|stk/i.test(s)) { side = side || sideOf(t); changed = true; return line.replace(/0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}/, side === 'b' ? '{bph}' : '{gph}'); }
        drop = true; return line;
      }
      // tên lễ
      if (evTitles.includes(t) && lines.length === 1) { changed = true; return tok(`e${evTitles.indexOf(t)}n`, s, tt); }
      // khách mời
      if (/^(quý\s*khách|quý\s*vị|bạn\s*và\s*người\s*thương|quý\s*khách\s*và\s*gia\s*đình|bạn\s*bè|guest\s*name|tên\s*khách\s*mời)$/iu.test(s)) { changed = true; return tok('guest', s, tt); }
      // bố mẹ
      const pm = /^(ông\s*bà|ông|bà|bố|mẹ|cụ\s*ông|cụ\s*bà|mr\.?|mrs\.?)(\s*[:.]?\s+)(.+)$/iu.exec(s);
      if (pm && pm[3].split(' ').length <= 5 && !/\d/.test(pm[3])) {
        side = side || sideOf(t);
        if (!side) side = parentOrder++ < 2 ? 'g' : 'b';
        const fa = /^(ông|bố|cụ\s*ông|mr)/iu.test(pm[1]) && !/^ông\s*bà/iu.test(pm[1]);
        if (/^ông\s*bà/iu.test(pm[1])) return line; // "Ông bà X & Y" ít gặp: để nguyên cho người soát
        changed = true;
        return pm[1] + pm[2] + tok(`${side}${fa ? 'fa' : 'mo'}n`, pm[3], tt);
      }
      // đoạn văn dài: thay bằng lời của mình
      const words = s.split(' ').length;
      if (s.length > 64 || words >= 11 || /[一-鿿]/.test(s)) {
        if (/\d{1,2}[:h]\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}/.test(s) && s.length < 90) { /* câu có ngày giờ: để bước dưới thay */ } else {
          changed = true;
          const en = !VI_DIA.test(s) && /[a-z]{3}/i.test(s);
          const kind = /cảm\s*ơn|thank/iu.test(s) ? 'thanks' : /mời|tham\s*dự|chung\s*vui|hiện\s*diện|đến\s*dự|chúc\s*phúc|vinh\s*hạnh|join|celebrate|invite/iu.test(s) ? 'invite' : 'love';
          return `{own:${en ? 'en' + kind : kind}:${s.length}}`;
        }
      }
      // tên đôi, tên riêng
      let l2 = line;
      if (A && B) {
        const both = new RegExp(`(${esc(A)})(\\s*(?:&|＆|\\band\\b|\\bvà\\b|\\+|–|-|♡|♥|❤|\\|)\\s*)(${esc(B)})`, 'iu');
        l2 = l2.replace(both, (m, a, sep, b) => { one = true; return tok('g', a, tt) + sep + tok('b', b, tt); });
        if (l2 === line) {
          const ra = new RegExp(`(^|[^\\p{L}])(${esc(A)})(?![\\p{L}])`, 'iu'), rb = new RegExp(`(^|[^\\p{L}])(${esc(B)})(?![\\p{L}])`, 'iu');
          // tên đầy đủ: 2–5 chữ, kết thúc bằng chữ cuối của tên ngắn
          const fullRe = (last) => new RegExp(`(^|[^\\p{L}])((?:[\\p{Lu}][\\p{L}]*\\s+){1,4}${esc(last)})(?![\\p{L}])`, 'iu');
          if (norm(l2).toLocaleLowerCase('vi') !== A && norm(l2).toLocaleLowerCase('vi') !== B) {
            l2 = l2.replace(fullRe(lastA), (m, p, n) => (n.toLocaleLowerCase('vi') === A || n.split(/\s+/).length < 3 ? m : p + tok('gf', n, tt)));
            l2 = l2.replace(fullRe(lastB), (m, p, n) => (n.toLocaleLowerCase('vi') === B || n.split(/\s+/).length < 3 ? m : p + tok('bf', n, tt)));
          }
          l2 = l2.replace(ra, (m, p, n) => p + tok('g', n, tt)).replace(rb, (m, p, n) => p + tok('b', n, tt));
          if (/^\{[gb]f?(\|up)?\}$/.test(l2.trim())) one = true;
        }
      }
      if (l2 !== line) { changed = true; line = l2; }
      // ngày dd.mm.yyyy (cả kiểu cách quãng "29 . 05 . 2026", "15︱06︱2025")
      line = line.replace(/(?<!\d)(\d{1,2})(\s*[./\-︱|·•]\s*)(\d{1,2})(\s*[./\-︱|·•]\s*)(\d{4})(?!\d)/g, (m, d, s1, mo, s2) => { changed = true; return `{${pre}${d.length === 1 ? 'd' : 'dd'}}${s1}{${pre}${mo.length === 1 ? 'm' : 'mm'}}${s2}{${pre}yyyy}`; });
      line = line.replace(/(?<!\d)(\d{4})(\s*[./\-]\s*)(\d{1,2})(\s*[./\-]\s*)(\d{1,2})(?!\d)/g, (m, y, s1, mo, s2, d) => { changed = true; return `{${pre}yyyy}${s1}{${pre}${mo.length === 1 ? 'm' : 'mm'}}${s2}{${pre}${d.length === 1 ? 'd' : 'dd'}}`; });
      // âm lịch: "tức ngày 15 tháng 03 năm Bính Ngọ"
      line = line.replace(/((?:tức|nhằm|âm\s*lịch|al)[^\d\n]{0,14}?)(\d{1,2})([^\d\n]{1,12}?)(\d{1,2})((?:[^\d\n\p{Lu}]{1,8}?)(?:năm\s+)?)?([\p{Lu}][\p{Ll}]+\s+[\p{Lu}][\p{Ll}]+|[\p{Lu}]+\s+[\p{Lu}]+)?/iu, (m, a, d, b, mo, c, y) => { changed = true; return `${a}{${pre}${d.length === 1 ? 'ld' : 'ldd'}}${b}{${pre}${mo.length === 1 ? 'lm' : 'lmm'}}${c || ''}${y ? tok(pre + 'ly', y, tt) : ''}`; });
      // "ngày 17 tháng 9 năm 2027"
      line = line.replace(/(ngày\s+)(\d{1,2})(\s+tháng\s+)(\d{1,2})((?:\s*,?\s*năm\s+|\s*,\s*|\s+))(\d{4})/iu, (m, a, d, b, mo, c) => { changed = true; return `${a}{${pre}${d.length === 1 ? 'd' : 'dd'}}${b}{${pre}${mo.length === 1 ? 'm' : 'mm'}}${c}{${pre}yyyy}`; });
      // thứ
      line = line.replace(WD_RE, (m) => { changed = true; return tok(pre + (/\d/.test(m) ? 'wdn' : 'wd'), m, tt); });
      line = line.replace(WDE_RE, (m) => { changed = true; return tok(pre + 'wde', m, tt); });
      // tháng / năm đứng riêng ("Tháng 11", "Năm 2026", "November")
      line = line.replace(/^(\s*tháng\s+)(\d{1,2})(\s*(?:[/.,-]|năm)?\s*)(\d{4})?\s*$/iu, (m, a, mo, b, y) => { changed = true; return `${a}{${pre}${mo.length === 1 ? 'm' : 'mm'}}${b || ''}${y ? `{${pre}yyyy}` : ''}`; });
      line = line.replace(/^(\s*năm\s+)(\d{4})\s*$/iu, (m, a) => { changed = true; return `${a}{${pre}yyyy}`; });
      line = line.replace(new RegExp(`\\b(${MONE.join('|')})\\b`, 'i'), (m) => { changed = true; return tok(pre + 'mon', m, tt); });
      // số đứng riêng: năm / ngày
      if (/^\s*(19|20)\d{2}\s*$/.test(line)) { changed = true; line = `{${pre}yyyy}`; }
      else if (/^\s*\d{1,2}\s*$/.test(line) && t.st.fs >= 18) { changed = true; line = `{${pre}${line.trim().length === 1 ? 'd' : 'dd'}}`; }
      // giờ: chỉ thay trong ô lễ (lịch trình trong ngày của mẫu giữ nguyên)
      if (slot >= 0 || /\{[a-z0-9]*(dd|d|wd|wdn)\}/.test(line)) {
        line = line.replace(/(?<![\d:])(\d{1,2})\s*(:|h|H|giờ)\s*(\d{2})(?!\d)/, (m, h, sep) => { changed = true; return sep === ':' ? `{${pre}t}` : /giờ/i.test(sep) ? `{${pre}h} giờ {${pre}min}` : `{${pre}hh}${sep}{${pre}min}`; });
        line = line.replace(/(?<![\d:])(\d{1,2})\s*(h|giờ)(?![\d\p{L}])/iu, (m, h, sep) => { changed = true; return `{${pre}h}${sep === 'h' ? 'h' : ' giờ'}`; });
      }
      // địa điểm / địa chỉ
      const s2 = norm(line);
      if (!/\{/.test(line) && PLACE_RE.test(s2)) { changed = true; const m = /^(tại\s*:?\s*)/iu.exec(s2); return (m ? m[1] : '') + tok(slot >= 0 ? `e${slot}p` : 'pp', s2, tt); }
      if (!/\{/.test(line) && ADDR_RE.test(s2) && s2.length <= 90 && s2.split(' ').length <= 16) {
        side = side || (sides.length ? sideOf(t) : '');
        const near = sides.some((sd) => t.y - sd.t.y >= 0 && t.y - sd.t.y < 260 && Math.abs((t.x + t.w / 2) - (sd.t.x + sd.t.w / 2)) < 120);
        changed = true;
        const m = /^((?:địa\s*chỉ|đ\/c|tại)\s*:?\s*)/iu.exec(s2);
        return (m ? m[1] : '') + tok(near && side ? `${side}ad` : slot >= 0 ? `e${slot}a` : 'pa', s2, tt);
      }
      return line;
    });
    if (drop) continue;
    const text = res.join('\n');
    const lh = typeof t.st.lh === 'number' ? t.st.lh : t.st.fs * 1.3;
    out.push({ ...t, t: text, one: (one || t.h < lh * 1.7) && lines.length === 1 ? 1 : undefined });
  }
  return { items: out, evs, pair: [A, B] };
}

// ---------- một mẫu ----------
function build(snap, prev) {
  const c = snap.canvas;
  if (!c) throw new Error('không phải mẫu canvas');
  const W = R(c.w) || 375;
  const stats = snap.imgStats || {};
  const groups = new Map(c.items.filter((i) => i.t === 'group').map((g) => [g.i, g]));
  const items = [];
  const photoSlots = new Map();
  let snowy = false;
  const colorW = new Map();
  for (const it0 of c.items) {
    if (it0.t === 'group' || it0.t === 'hidden') continue;
    const grp = groups.get(it0.g) || {};
    if (/snow/.test(grp.anim || '') || /snow/.test((it0.box || {}).anim || '')) { snowy = true; continue; }
    const deg = angleOf(grp.tf) + (it0.box && it0.box.tf && it0 !== grp ? angleOf(it0.box.tf) : 0);
    let it = unrotate({ x: it0.x, y: it0.y, w: it0.w, h: it0.h }, deg);
    if (it.y > c.h + 50 || it.y + it.h < -50 || it.x > W + 200 || it.x + it.w < -200) continue;
    const base = { x: R(it.x), y: R(it.y), w: R(it.w), h: R(it.h) };
    if (it.rot) base.rot = it.rot;
    const op = it0.box && it0.box.op !== undefined ? it0.box.op : (grp.op && +grp.op < 1 ? +grp.op : undefined);
    if (op !== undefined && op < 1) base.op = Math.round(op * 100) / 100;
    if (op !== undefined && op < 0.02) continue;
    if (it0.box && it0.box.z) base.z = it0.box.z; else if (grp.z) base.z = grp.z;
    const lp = loopOf((it0.box && it0.box.anim) || grp.anim);
    if (lp) base.anim = lp;
    base._g = it0.g;
    if (it0.t === 'img') {
      const s = stats[it0.src] || null;
      const u = it0.src.split('?')[0];
      const res = /\/resources\//.test(u);
      const photo = !res && (/\.(jpe?g)$/i.test(u) || /\/uploads\//.test(u) || (s && s.alpha < 0.02 && s.sd > 38));
      if (photo) {
        if (!photoSlots.has(u)) photoSlots.set(u, photoSlots.size);
        const p = { k: 'p', ...base, i: photoSlots.get(u) };
        if (it0.box && it0.box.r) p.r = it0.box.r;
        if (it0.box && it0.box.bd) p.bd = it0.box.bd;
        if (it0.box && it0.box.sh) p.sh = it0.box.sh;
        if (it0.pos && it0.pos !== '50% 50%') p.pos = it0.pos;
        items.push(p);
      } else if (s && s.alpha < 0.02 && s.sd < 30 && s.avg) {
        // nền giấy / vân mờ đục → mảng màu trơn
        items.push({ k: 'r', ...base, bg: colorCss(s.avg), ...(it0.box && it0.box.r ? { r: it0.box.r } : {}) });
      } else {
        const n = ornFor(it0, s);
        const small = Math.min(it0.w, it0.h);
        // hoạ tiết lớn (tranh hoa, khung vẽ tay của bản gốc) không vẽ lại được cho giống: bỏ, chỉ giữ chữ Hỷ / đường kẻ / dải hoa
        if (small > 170 && !['hy', 'line', 'band', 'wreath'].includes(n)) continue;
        if (n === 'wreath' && small > 300) continue;
        const col = s && s.avg && rgb(s.avg) && hsl(rgb(s.avg)).l < 0.93 ? colorCss(s.avg) : '';
        const o = { k: 'o', ...base, n, ...(col ? { c: col } : {}) };
        if (!['hy', 'line', 'heart', 'sparkle', 'rings'].includes(n)) o.op = Math.min(o.op === undefined ? 1 : o.op, small > 110 ? 0.45 : 0.7);
        items.push(o);
      }
    } else if (it0.t === 'svg') {
      // hình vẽ vector đơn giản (khung bo góc, đường kẻ, hình học) giữ nguyên; hình phức tạp / có ảnh, chữ → hoạ tiết tự vẽ
      const svg = String(it0.svg || '');
      if (svg.length < 2500 && !/<(image|text|foreignObject|script|use)\b/i.test(svg) && !/\son\w+=/i.test(svg)) {
        items.push({ k: 's', ...base, svg: svg.replace(/\s(id|class|data-[\w-]+)="[^"]*"/g, '').replace(/\s+/g, ' '), c: colorCss(it0.c) });
        continue;
      }
      const a = it0.w / Math.max(1, it0.h);
      items.push({ k: 'o', ...base, n: a > 4 ? 'line' : it0.w > 150 && it0.h > 150 ? 'frame' : a > 1.6 ? 'branch' : 'sparkle', c: colorCss(it0.c) });
    } else if (it0.t === 'box') {
      const b = it0.box;
      const r = { k: 'r', ...base };
      if (b.bg) r.bg = colorCss(b.bg);
      if (b.grad) r.grad = b.grad;
      if (b.bd) r.bd = b.bd.replace(/rgba?\([^)]+\)/, (m) => colorCss(m));
      if (b.r) r.r = b.r;
      if (b.sh) r.sh = b.sh;
      if (r.bg || r.grad || r.bd || r.sh) items.push(r);
    } else if (it0.t === 'text') {
      const st = it0.st;
      const f = mapFont(st.ff);
      const col = colorCss(st.c);
      const o = rgb(st.c);
      if (o) colorW.set(col, (colorW.get(col) || 0) + st.fs * Math.min(40, norm(it0.text).length));
      const t = { k: 't', ...base, text: it0.text, st, f, fs: st.fs, fw: st.fw === '400' ? undefined : st.fw, fi: st.fi || undefined, lh: st.lh === 'normal' ? 'normal' : st.lh, ls: st.ls || undefined, c: col, al: st.al === 'start' || st.al === 'left' ? 'left' : st.al === 'end' ? 'right' : st.al, tt: st.tt || undefined, ts: st.ts || undefined };
      if (it0.box && it0.box.bg) items.push({ k: 'r', ...base, bg: colorCss(it0.box.bg), ...(it0.box.r ? { r: it0.box.r } : {}), ...(it0.box.bd ? { bd: it0.box.bd } : {}) });
      items.push(t);
    } else if (it0.t === 'widget') {
      const cls = it0.cls || '', txt = norm(it0.text), st = it0.st || {};
      const w = { k: 'w', ...base, f: mapFont(st.ff || ''), fs: st.fs, c: colorCss(st.c) };
      if (/count-down/.test(cls) || it0.kind === 'countdown') {
        w.n = 'countdown';
        w.labels = /day/i.test(txt) ? ['Days', 'Hours', 'Minutes', 'Seconds'] : /ngày/i.test(txt) ? ['Ngày', 'Giờ', 'Phút', 'Giây'] : undefined;
      } else if (/calendar/.test(cls) || it0.kind === 'calendar') {
        w.n = 'calendar';
        const toks = txt.split(' ').filter((x) => !/^\d+$/.test(x) && !/^tháng$|^năm$/i.test(x));
        const wk = toks.filter((x) => /^(hai|ba|tư|năm|sáu|bảy|cn|t[2-7]|mon|tue|wed|thu|fri|sat|sun|th[2-7]|chủ)$/i.test(x) || /^(mo|tu|we|th|fr|sa|su)$/i.test(x)).slice(0, 7);
        if (wk.length === 7) { w.wk = wk; w.sunFirst = /^(cn|sun|su|chủ)/i.test(wk[0]); }
        w.head = /tháng/i.test(txt) ? 'vi' : new RegExp(MONE.join('|'), 'i').test(txt) ? 'en' : 'none';
      } else if (it0.kind === 'map') w.n = 'map';
      else if (/rsvp-form|form/.test(cls) || it0.kind === 'form') w.n = /lời\s*chúc|gửi\s*lời|chúc\s*phúc|wish/iu.test(txt) && !/tham\s*dự|xác\s*nhận/iu.test(txt) ? 'wish' : 'rsvp';
      else if (/gift-qr/.test(cls)) { w.n = 'gift'; w.who = /cô\s*dâu|nhà\s*gái|bride/iu.test(txt) ? 'bride' : 'groom'; }
      else if (/carousel/.test(cls) || it0.kind === 'album') { w.n = 'album'; w.per = 1; }
      else if (/signature-guest/.test(cls)) { items.push({ k: 't', ...base, t: '{guest}', f: w.f, fs: st.fs || 20, c: w.c, al: 'center', one: true }); continue; }
      else if (/envelope/.test(cls)) { items.push({ k: 'o', ...base, n: 'envelope' }); continue; }
      else if (/button/.test(cls) || it0.kind === 'button') {
        w.n = 'button'; w.t = it0.text.trim().split('\n')[0];
        w.act = /chỉ\s*đường|bản\s*đồ|map|đường\s*đi/iu.test(txt) ? 'map' : /xác\s*nhận|tham\s*dự|rsvp/iu.test(txt) ? 'rsvp' : /lời\s*chúc|lưu\s*bút/iu.test(txt) ? 'wish' : /quà|mừng\s*cưới|gift/iu.test(txt) ? 'gift' : undefined;
        if (it0.box && it0.box.bg) w.bg = colorCss(it0.box.bg);
        if (it0.box && it0.box.r) w.r = it0.box.r;
      } else continue;
      if (it0.box && it0.box.r && !w.r) w.r = it0.box.r;
      items.push(w);
    }
  }
  // gắn dữ liệu vào chữ
  const texts = items.filter((i) => i.k === 't' && i.text !== undefined);
  const { items: bound, evs, pair } = bindTexts(texts, W);
  const bmap = new Map(bound.map((b) => [b, b]));
  const final = [];
  for (const i of items) {
    if (i.k === 't' && i.text !== undefined) {
      const b = bound.find((x) => x.x === i.x && x.y === i.y && x.text === i.text);
      if (!b) continue;
      const { text, st, ...rest } = b;
      final.push(rest);
    } else final.push(i);
  }
  void bmap;
  // màu
  const colors = [...colorW.entries()].sort((a, b) => b[1] - a[1]);
  const ink = (colors[0] || ['#333'])[0];
  const sat = colors.filter(([cc]) => { const o = rgb(cc.startsWith('#') ? `rgb(${parseInt(cc.slice(1, 3), 16)},${parseInt(cc.slice(3, 5), 16)},${parseInt(cc.slice(5, 7), 16)})` : cc); return o && hsl(o).s > 0.22 && hsl(o).l > 0.15 && hsl(o).l < 0.8; });
  const accent = (sat[0] || colors[1] || colors[0] || ['#a33'])[0];
  const bgBox = final.find((i) => i.k === 'r' && i.bg && i.w >= W * 0.9 && i.y < 60 && i.h > 300);
  const bgc = rgb(c.bg) && rgb(c.bg).a > 0 ? colorCss(c.bg) : bgBox ? bgBox.bg : '#ffffff';
  const fonts = final.filter((i) => i.f && i.k === 't');
  const fBy = (re) => { const m = new Map(); fonts.filter((i) => re.test(i.f)).forEach((i) => m.set(i.f, (m.get(i.f) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; };
  const op = snap.opener || [];
  const ocls = op.map((o) => o.cls).join(' ');
  const opener = /door/.test(ocls) ? 'door' : /slr-/.test(ocls) ? 'card' : /\bse-/.test(ocls) ? 'envelope' : /cover-photo|strip-/.test(ocls) ? 'cover' : 'tap';
  // ô ảnh trùng nhau vị trí với ô album (bản gốc để ảnh xem trước dưới khối album) bỏ đi
  const model = {
    src: snap.slug, W, H: R(c.h), bg: bgc,
    pal: { bg: bgc, ink, accent, muted: ink, gold: accent },
    fTitle: fBy(/Playfair|Cormorant|Garamond|Lora|Prata|Bodoni|Cinzel|Serif|Crimson/) || 'Playfair Display',
    fScript: fBy(/Vibes|Dancing|Script|Brush|Charm|Allura|Ephesis/) || 'Great Vibes',
    fBody: fBy(/Montserrat|Quicksand|Nunito|Roboto|Sans|Inter|Lexend/) || 'Montserrat',
    opener: { kind: opener },
    evs,
    photos: photoSlots.size,
    ...(snowy ? { snow: 'heart' } : {}),
    items: final.map((i) => { const o = { ...i }; delete o._g; Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o; }),
  };
  return { model, pair, accent };
}

const SETS = [
  ['songhy', 8, 'jpg'], ['naudam', 10, 'jpg'], ['thanhdiep-p', 12, 'jpg'], ['longphung', 10, 'jpg'], ['tim', 8, 'jpg'], ['xanhla', 9, 'jpg'],
  ['dodam', 8, 'jpg'], ['nau', 8, 'jpg'], ['songhy2-photo', 9, 'jpg'], ['hoamoc', 8, 'webp'], ['toduyen', 7, 'webp'],
];
const hash = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
function demoFor(slug) {
  const [pre, n, ext] = SETS[hash(slug) % SETS.length];
  const sep = /-p$|-photo$/.test(pre) ? '' : '-';
  const list = Array.from({ length: n }, (_, i) => `/demo/${pre}${sep}${i + 1}.${ext}`);
  return { cover: list[0], photos: list.slice(1, 9) };
}

const triage = (() => { try { return Object.fromEntries(fs.readFileSync(path.join(SNAP, '..', 'triage.tsv'), 'utf8').trim().split('\n').map((l) => { const [s, name] = l.split('\t'); return [s, name]; })); } catch (e) { return {}; } })();
fs.mkdirSync(path.join(ROOT, 'templates', 'zl'), { recursive: true });
const usedNames = new Set(fs.readdirSync(path.join(ROOT, 'templates')).filter((f) => /^zl.*\.js$/.test(f)).map((f) => { try { return (/name:\s*'([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'templates', f), 'utf8')) || [])[1]; } catch (e) { return ''; } }));
for (const slug of SLUGS) {
  try {
    const snap = JSON.parse(fs.readFileSync(path.join(SNAP, slug + '.json'), 'utf8'));
    const id = idOf(slug);
    const { model, pair, accent } = build(snap);
    fs.writeFileSync(path.join(ROOT, 'templates', 'zl', id + '.json'), JSON.stringify(model));
    const jsPath = path.join(ROOT, 'templates', id + '.js');
    if (!fs.existsSync(jsPath) || FORCE) {
      let name = `${hueName(accent)} ${WORDS[hash(slug) % WORDS.length]}`;
      for (let k = 1; usedNames.has(name) && k < 400; k++) name = `${hueName(accent)} ${WORDS[(hash(slug) + k) % WORDS.length]}${k >= WORDS.length ? ` ${Math.floor(k / WORDS.length) + 1}` : ""}`;
      usedNames.add(name);
      const hasHy = model.items.some((i) => i.n === 'hy');
      const group = hasHy || /^Đỏ/.test(name) ? 'truyenthong' : model.items.filter((i) => i.k === 'o').length > 8 ? 'hoa' : 'toigian';
      fs.writeFileSync(jsPath, `// Mẫu dựng theo bố cục ${snap.url} (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/${id}.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: '${id}',
  name: '${name}',
  group: '${group}',
  desc: 'Thiệp cưới một trang tông ${name.split(' ')[0].toLowerCase()}: ảnh cưới, thông tin lễ, lịch tháng, bản đồ, xác nhận tham dự và mừng cưới',
  demo: ${JSON.stringify(demoFor(slug))},
  json: require('./zl/${id}.json'),
});
`);
    }
    console.log(`✓ ${slug} → ${id}  tên đôi gốc: ${pair.join(' & ') || '(không thấy)'}  lễ: ${model.evs.join(',')}  ảnh: ${model.photos}  mở: ${model.opener.kind}  ${model.items.length} phần tử`);
  } catch (e) { console.log(`✗ ${slug}: ${e.message}`); }
}
console.log(`templates/zl-index.js: ${require('./zl-index').write()} mẫu`); // danh sách mẫu nạp sẵn (lib/render.js)
