// Nền SEO: robots.txt, sitemap.xml và trang riêng cho từng nhóm mẫu thiệp (/mau-thiep/<phong-cach>).
// Trang nhóm mẫu = public/templates.html (trang /mau-thiep) thay tiêu đề, mô tả, canonical, H1 và thêm đoạn giới thiệu riêng
// → mỗi phong cách là một trang Google lập chỉ mục được ("mẫu thiệp cưới truyền thống", "thiệp cưới tối giản"…).
// Lưới mẫu vẫn do JS của trang vẽ (lọc sẵn theo window.CN_STYLE).
const fs = require('fs');
const path = require('path');
const { groups, templateList } = require('./render');

// Địa chỉ chính thức — các trang tĩnh trong public/ cũng ghi cứng canonical về đây
const SITE = 'https://cuoinha.com';

// slug trên URL ↔ nhóm mẫu (lib/render.js → groups). Đổi slug thì sửa cả SLUGS trong public/templates.html.
const STYLES = [
  {
    slug: 'truyen-thong', group: 'truyenthong',
    title: 'Mẫu thiệp cưới truyền thống — chữ Hỷ, rồng phượng, màu đỏ',
    h1: 'Mẫu thiệp cưới truyền thống',
    desc: 'Mẫu thiệp cưới online truyền thống: chữ Song Hỷ, rồng phượng, hoa văn cổ, màu đỏ may mắn, có ngày âm lịch. Xem trước như khách mời nhìn thấy, gửi qua Zalo có tên từng khách.',
    intro: 'Thiệp cưới truyền thống giữ nét trang trọng của lễ cưới Việt: chữ Song Hỷ, rồng phượng, hoa văn cổ trên nền đỏ hoặc xanh, kèm ngày âm lịch cho ông bà, bố mẹ dễ xem. Hợp với lễ ăn hỏi, lễ thành hôn và tiệc cưới tại nhà hàng.',
  },
  {
    slug: 'toi-gian', group: 'toigian',
    title: 'Mẫu thiệp cưới tối giản, hiện đại — tông trắng, kem, pastel',
    h1: 'Mẫu thiệp cưới tối giản',
    desc: 'Mẫu thiệp cưới online tối giản, hiện đại: nền trắng, kem, pastel, chữ thanh lịch, ảnh cưới làm điểm nhấn. Xem trước miễn phí, gửi qua Zalo có tên riêng từng khách mời.',
    intro: 'Thiệp cưới tối giản dành cho các cặp đôi thích sự nhẹ nhàng: bố cục thoáng, chữ thanh mảnh, màu trung tính để ảnh cưới nổi bật. Phong cách Hàn Quốc, tạp chí, trắng đen hay pastel đều có sẵn, chỉ việc thay ảnh và tên.',
  },
  {
    slug: 'hoa-la', group: 'hoa',
    title: 'Mẫu thiệp cưới hoa lá, thiên nhiên — hoa màu nước, lá xanh',
    h1: 'Mẫu thiệp cưới hoa lá & thiên nhiên',
    desc: 'Mẫu thiệp cưới online hoa lá: hoa màu nước, mẫu đơn, sen, cúc dại, lá xanh. Thiệp có nhạc nền, bản đồ, xác nhận tham dự và mã QR mừng cưới. Xem trước miễn phí.',
    intro: 'Thiệp cưới hoa lá mang không khí tươi mát của tiệc cưới ngoài trời: hoa màu nước, mẫu đơn, sen, cúc dại và lá xanh viền quanh ảnh cưới. Phù hợp đám cưới mùa xuân, tiệc sân vườn hoặc các cặp đôi yêu thiên nhiên.',
  },
  {
    slug: 'hoang-gia', group: 'hoanggia',
    title: 'Mẫu thiệp cưới sang trọng, hoàng gia — nhũ vàng, baroque',
    h1: 'Mẫu thiệp cưới sang trọng, hoàng gia',
    desc: 'Mẫu thiệp cưới online sang trọng phong cách hoàng gia: nhũ vàng, khung baroque, phượng hoàng, ngọc trai, vân đá. Có tên riêng từng khách, gửi qua Zalo trong 5 phút.',
    intro: 'Thiệp cưới hoàng gia dành cho tiệc cưới trang trọng, sang trọng: viền nhũ vàng, khung baroque, phượng hoàng, ngọc trai và nền vân đá. Hợp với tiệc cưới khách sạn, trung tâm hội nghị và các cặp đôi muốn tấm thiệp thật nổi bật.',
  },
  {
    slug: 'chat-lieu', group: 'chatlieu',
    title: 'Mẫu thiệp cưới giấy, phong bì, vintage — chất liệu thật',
    h1: 'Mẫu thiệp cưới chất liệu giấy, phong bì',
    desc: 'Mẫu thiệp cưới online giả chất liệu thật: phong bì dấu sáp, giấy kraft, ren, lụa, cắt dán vintage. Khách mời mở phong bì như thiệp giấy. Xem trước miễn phí.',
    intro: 'Thiệp cưới chất liệu tái hiện cảm giác cầm tấm thiệp giấy: phong bì dấu sáp, giấy kraft, ren, lụa và kiểu cắt dán vintage. Khách mời chạm để mở phong bì, ảnh cưới trượt ra như thiệp thật.',
  },
  {
    slug: 'de-thuong', group: 'minhhoa',
    title: 'Mẫu thiệp cưới dễ thương, minh hoạ — cô dâu chú rể hoạt hình',
    h1: 'Mẫu thiệp cưới dễ thương',
    desc: 'Mẫu thiệp cưới online dễ thương: minh hoạ cô dâu chú rể, màu sắc tươi vui, lồng đèn, chữ viết tay. Có nhạc nền, lịch cưới, xác nhận tham dự. Xem trước miễn phí.',
    intro: 'Thiệp cưới dễ thương với hình minh hoạ cô dâu chú rể, màu sắc tươi vui và chữ viết tay. Dành cho các cặp đôi trẻ, cá tính hoặc khi không muốn dùng ảnh cưới trên thiệp.',
  },
];
const bySlug = Object.fromEntries(STYLES.map((s) => [s.slug, s]));

// Trang công khai cho Google (trang tĩnh trong public/ + trang nhóm mẫu). Trang cá nhân (thiệp /t/, trình sửa…) đã có noindex.
const PAGES = ['/', '/mau-thiep', ...STYLES.map((s) => '/mau-thiep/' + s.slug), '/man-hinh-led-dam-cuoi', '/slide-cuoi', '/video-dam-ngo', '/video', '/so-tay-cuoi', '/goi-y', '/dieu-khoan', '/chinh-sach-bao-mat', '/hoan-tien'];

function robotsTxt() {
  return [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /kiem-tra',
    '',
    `Sitemap: ${SITE}/sitemap.xml`,
    '',
  ].join('\n');
}

function sitemapXml() {
  const prio = (p) => (p === '/' ? '1.0' : /^\/(mau-thiep|man-hinh-led-dam-cuoi|slide-cuoi|video-dam-ngo)$/.test(p) ? '0.9' : p.startsWith('/mau-thiep/') ? '0.8' : /^\/(dieu-khoan|chinh-sach-bao-mat|hoan-tien)$/.test(p) ? '0.3' : '0.6');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + PAGES.map((p) => `  <url><loc>${SITE}${p}</loc><priority>${prio(p)}</priority></url>`).join('\n')
    + '\n</urlset>\n';
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let baseHtml = null;
const TPL_FILE = path.join(__dirname, '..', 'public', 'templates.html');

// HTML trang nhóm mẫu; null nếu slug không có
function stylePage(slug) {
  const s = bySlug[slug];
  if (!s) return null;
  if (!baseHtml || process.env.NODE_ENV !== 'production') baseHtml = fs.readFileSync(TPL_FILE, 'utf8');
  const group = groups.find((g) => g.id === s.group);
  const list = templateList().filter((t) => t.group === s.group);
  const url = `${SITE}/mau-thiep/${s.slug}`;
  const title = `${s.title} | Cưới Nha`;
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Cưới Nha', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Mẫu thiệp cưới', item: SITE + '/mau-thiep' },
    { '@type': 'ListItem', position: 3, name: group ? group.name : s.h1, item: url },
  ] };
  const rep = (html, re, to) => { if (!re.test(html)) throw new Error('seo: templates.html thiếu ' + re); return html.replace(re, to); };
  let h = baseHtml;
  h = rep(h, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = rep(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(s.desc)}">`);
  h = rep(h, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(s.h1)} — Cưới Nha">`);
  h = rep(h, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(s.desc)}">`);
  h = rep(h, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  if (list[0]) h = rep(h, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${SITE}/demo/cover-${list[0].id}-${list[0].palettes[0].id}.jpg">`);
  h = rep(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  h = rep(h, /<script type="application\/ld\+json">[^<]*<\/script>/, `<script type="application/ld+json">${JSON.stringify(crumbs)}</script>`);
  h = rep(h, /<h1>[^<]*<\/h1><p>[^<]*<\/p>/, `<h1>${esc(s.h1)}</h1><p>${list.length} mẫu — bấm vào mẫu để xem trước, ưng thì bấm Dùng mẫu</p>`);
  // đoạn giới thiệu riêng của nhóm (thay đoạn chung của /mau-thiep) + lọc sẵn lưới theo nhóm
  h = rep(h, /<div class="seo-txt" id="seoTxt">[\s\S]*?<!-- \/seo-txt -->/, `<div class="seo-txt" id="seoTxt"><h2>${esc(s.h1)} online</h2><p>${esc(s.intro)}</p>`
    + (list.length ? `<p>Các mẫu trong nhóm: ${list.map((t) => esc(t.name)).join(', ')}.</p>` : '')
    + `<p>Mỗi thiệp có tên riêng từng khách mời, nhạc nền, bản đồ đường đi, xác nhận tham dự và mã QR mừng cưới. Làm và xem thử miễn phí, gửi cho khách qua Zalo, Messenger.</p>`
    + `<!-- /seo-txt -->`);
  h = rep(h, /<script src="\/js\/site\.js"><\/script>/, `<script>window.CN_STYLE=${JSON.stringify(s.group)};</script><script src="/js/site.js"></script>`);
  return h;
}

module.exports = { SITE, STYLES, PAGES, robotsTxt, sitemapXml, stylePage };
