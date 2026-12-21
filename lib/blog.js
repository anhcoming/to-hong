// Blog: mỗi bài là một tệp content/blog/<slug>.md (đầu tệp là khối thông tin --- ... ---, sau đó nội dung Markdown đơn giản).
// Bài có `date` sau hôm nay (giờ VN) chưa hiện — viết sẵn nhiều bài, đặt ngày đăng giãn đều, tới ngày tự lên (trang /blog, sitemap).
//
//   ---
//   title: Tiêu đề bài (≤ 65 ký tự cho đẹp trên Google)
//   description: Mô tả ngắn hiện dưới tiêu đề trên Google (≤ 160 ký tự)
//   date: 2026-12-02
//   image: /demo/cover-dodam-do-ruou.jpg      (tuỳ chọn — ảnh chia sẻ)
//   cta: /man-hinh-led-dam-cuoi | Xem mẫu màn hình LED   (tuỳ chọn — nút cuối bài, mặc định: tạo thiệp)
//   topic: thiep, tiec                         (tuỳ chọn — chủ đề, để chọn "Đọc tiếp" cùng chủ đề: thiep, tiec, le, ngay, ke-hoach)
//   updated: 2026-12-21                        (tuỳ chọn — ngày sửa lớn gần nhất)
//   ---
//
// Mục "## Hỏi nhanh, đáp gọn" (dòng **Câu hỏi?** rồi câu trả lời) tự thành dữ liệu FAQPage; các ## tự thành mục lục đầu bài.
// Markdown hỗ trợ: ## / ### tiêu đề, đoạn văn, danh sách - và 1., > trích dẫn, **đậm**, *nghiêng*, [chữ](link),
// ảnh: một dòng riêng ![mô tả ảnh](/blog/anh.jpg "chú thích") — nhiều dòng ảnh liền nhau thành một hàng ảnh cạnh nhau.
// Ảnh minh hoạ chụp từ thiệp mẫu: tools/blog-images.js → public/blog/.
const fs = require('fs');
const path = require('path');

const SITE = 'https://cuoinha.com';
const DIR = path.join(require('./root'), 'content', 'blog'); // không dùng __dirname: trên Vercel code bị gộp, xem lib/root.js

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ngày hôm nay theo giờ Việt Nam (YYYY-MM-DD)
const todayVN = (now = Date.now()) => new Date(now + 7 * 36e5).toISOString().slice(0, 10);
const viDate = (d) => d.split('-').reverse().join('/');

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const ext = /^https?:\/\//.test(u) && !u.startsWith(SITE);
      return `<a href="${u}"${ext ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`;
    });
}

// Kích thước ảnh (JPEG / PNG trong public/) → width/height cho thẻ img, trang không bị giật khi ảnh tải xong
const PUBLIC = path.join(require('./root'), 'public');
const sizes = new Map();
function imgSize(src) {
  if (sizes.has(src)) return sizes.get(src);
  let wh = null;
  try {
    const b = fs.readFileSync(path.join(PUBLIC, path.normalize(src).replace(/^(\.\.[/\\])+/, '')));
    if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') wh = [b.readUInt32BE(16), b.readUInt32BE(20)];
    else if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i < b.length - 9;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { wh = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
        i += 2 + len;
      }
    }
  } catch { /* ảnh không có: test/blog.js báo */ }
  // trên Vercel ảnh trong public/ không nằm cạnh code chạy → lấy kích thước đã ghi sẵn trong lib/blog-data.js
  if (!wh && !fs.existsSync(DIR)) wh = (bundled().sizes || {})[src] || null;
  sizes.set(src, wh);
  return wh;
}
const IMG_LINE = /^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/;
function figure(alt, src, cap) {
  const wh = imgSize(src);
  return `<figure><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async"${wh ? ` width="${wh[0]}" height="${wh[1]}"` : ''}>${cap ? `<figcaption>${inline(cap)}</figcaption>` : ''}</figure>`;
}

// Markdown → HTML (đủ cho bài blog; không nhận HTML thô)
function md(src) {
  const out = [];
  let list = null, para = [], quote = [], figs = [];
  const flushP = () => { if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); para = []; };
  const flushL = () => { if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; };
  const flushQ = () => { if (quote.length) out.push(`<blockquote><p>${quote.map(inline).join('<br>')}</p></blockquote>`); quote = []; };
  const flushF = () => { if (figs.length) out.push(figs.length > 1 ? `<div class="figs">${figs.join('')}</div>` : figs[0]); figs = []; };
  const flush = () => { flushP(); flushL(); flushQ(); flushF(); };
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flush(); continue; }
    if ((m = IMG_LINE.exec(line.trim()))) { flushP(); flushL(); flushQ(); figs.push(figure(m[1], m[2], m[3])); continue; }
    flushF();
    if ((m = /^(#{2,3})\s+(.+)$/.exec(line))) {
      flush();
      const id = slugify(m[2]);
      out.push(`<h${m[1].length} id="${id}">${inline(m[2])}</h${m[1].length}>`);
    } else if ((m = /^>\s?(.*)$/.exec(line))) { flushP(); flushL(); quote.push(m[1]); }
    else if ((m = /^(?:[-*]|(\d+)\.)\s+(.+)$/.exec(line))) {
      flushP(); flushQ();
      const tag = m[1] ? 'ol' : 'ul';
      if (list && list.tag !== tag) flushL();
      list = list || { tag, items: [] };
      list.items.push(m[2]);
    } else if (list && /^\s{2,}\S/.test(raw)) list.items[list.items.length - 1] += ' ' + line.trim(); // dòng nối của mục danh sách
    else { flushL(); flushQ(); para.push(line.trim()); }
  }
  flush();
  return out.join('\n');
}

function slugify(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

// Bài viết gói sẵn trong lib/blog-data.js (tools/blog-index.js sinh ra): Vercel không đưa content/blog/*.md vào bản chạy
// (includeFiles không ăn, readdir trả rỗng → /blog trống, bài 404 — 21/12). Chạy máy thường vẫn đọc thẳng thư mục.
let pack = null;
const bundled = () => (pack || (pack = require('./blog-data')));
function parse(raw, slug) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error('blog: thiếu khối --- ở đầu ' + slug + '.md');
  const meta = {};
  for (const l of m[1].split(/\r?\n/)) { const k = /^(\w+):\s*(.*)$/.exec(l); if (k) meta[k[1]] = k[2].trim(); }
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('blog: tên tệp chỉ gồm chữ thường không dấu, số, gạch nối: ' + slug);
  if (!meta.title || !meta.description || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) throw new Error('blog: ' + slug + ' thiếu title / description / date (YYYY-MM-DD)');
  const [ctaHref, ctaText] = (meta.cta || '').split('|').map((x) => x.trim());
  const words = m[2].split(/\s+/).filter(Boolean).length;
  // ảnh đầu bài thường là phần lớn nhất trên màn hình đầu (LCP): tải ngay, ưu tiên cao; các ảnh sau vẫn tải lười
  const body = md(m[2]).replace('loading="lazy" decoding="async"', 'fetchpriority="high" decoding="async"');
  return {
    slug, topics: (meta.topic || '').split(',').map((t) => t.trim()).filter(Boolean), title: meta.title, description: meta.description, date: meta.date, updated: meta.updated || meta.date,
    image: meta.image || '/demo/cover-dodam-do-ruou.jpg',
    cta: ctaHref ? { href: ctaHref, text: ctaText || 'Xem ngay' } : { href: '/mau-thiep', text: 'Xem mẫu thiệp cưới' },
    minutes: Math.max(1, Math.round(words / 220)),
    words, html: body, toc: [...body.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map((x) => ({ id: x[1], text: x[2].replace(/<[^>]+>/g, '') })), faq: faqOf(m[2]),
  };
}

// Mục "## Hỏi nhanh, đáp gọn": mỗi cặp là một dòng **Câu hỏi?** rồi câu trả lời ngay dưới → dữ liệu FAQPage cho Google
const plain = (t) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
function faqOf(src) {
  const sec = /^##\s+Hỏi nhanh[^\n]*\n([\s\S]*?)(?=^##\s(?!#)|(?![\s\S]))/m.exec(src);
  if (!sec) return [];
  const out = [];
  for (const l of sec[1].split(/\r?\n/)) {
    const m = /^(?:[-*]\s+)?\*\*(.+?\?)\*\*\s*(.*)$/.exec(l.trim()) || /^###\s+(.+\?)()$/.exec(l.trim()); // "**Hỏi?**" rồi trả lời dòng dưới, "- **Hỏi?** trả lời", hoặc "### Hỏi?"
    if (m) out.push({ q: plain(m[1]), a: plain(m[2]) });
    else if (out.length && l.trim()) out[out.length - 1].a = plain(out[out.length - 1].a + ' ' + l);
  }
  return out.filter((f) => f.a);
}
// Bài liên quan: cùng chủ đề trước (chung từ khoá trong tên tệp, bỏ các từ bài nào cũng có), rồi tới bài mới nhất
const COMMON = new Set(['cuoi', 'dam', 'la', 'gi', 'bao', 'nhieu', 'tien', 'a', 'den', 'z', 'nhung', 'gom', 'tu', 'cach', 'hay', 'chuan', 'bi']);
const keys = (slug) => slug.split('-').filter((w) => !COMMON.has(w) && !/^\d+$/.test(w));
function related(p, posts, n = 4) {
  const mine = new Set(keys(p.slug));
  return posts.filter((x) => x.slug !== p.slug).map((x, i) => ({ x, i, score: 2 * x.topics.filter((t) => p.topics.includes(t)).length + keys(x.slug).filter((w) => mine.has(w)).length }))
    .sort((a, b) => b.score - a.score || a.i - b.i).slice(0, n).map((r) => r.x);
}

let cache = null;
function all() {
  if (!cache || process.env.NODE_ENV !== 'production') {
    const src = fs.existsSync(DIR)
      ? fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => [path.basename(f, '.md'), fs.readFileSync(path.join(DIR, f), 'utf8')])
      : Object.entries(bundled().posts || {});
    cache = src.map(([slug, raw]) => parse(raw, slug)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
  }
  return cache;
}
// bài đã tới ngày đăng, mới nhất trước
const published = (now) => all().filter((p) => p.date <= todayVN(now));
const find = (slug, now) => published(now).find((p) => p.slug === slug) || null;

// ---------- giao diện (dùng chung khung trang pháp lý: /css/site.css .legal) ----------
const CSS = `<style>
.legal .blog-list{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:14px}
.blog-list li{border:1px solid var(--line);border-radius:16px;background:var(--card);transition:border-color .2s}
.blog-list li:hover{border-color:rgba(214,69,93,.45)}
.legal .blog-list a{display:block;padding:18px 20px;text-decoration:none;color:inherit}
.legal .blog-list h2{margin:0 0 6px;font-size:19px;line-height:1.4;color:var(--ink)}
.blog-list p{margin:0;color:var(--muted);font-size:15px;line-height:1.6}
.blog-list small,.legal .upd{color:var(--muted);font-size:13.5px}
.legal blockquote{margin:16px 0;padding:12px 16px;border-left:3px solid var(--red);background:var(--card);border-radius:0 12px 12px 0}
.legal blockquote p{margin:0}
.legal ol{margin:0 0 14px;padding-left:22px}
.post-cta{margin:36px 0 10px;padding:22px;border-radius:18px;background:var(--card);border:1px solid var(--line);text-align:center}
.post-cta p{margin:0 0 14px}
.post-more{margin:14px 0 0;padding:0;list-style:none}
.post-more li{margin:0}
.crumb{font-size:14px;color:var(--muted)}.crumb a{color:var(--muted)}
.legal figure{margin:22px 0;text-align:center}
.legal figure img{display:block;margin:0 auto;max-width:100%;max-height:560px;width:auto;height:auto;border-radius:14px;box-shadow:0 10px 30px rgba(120,40,50,.14)}
.legal figcaption{margin-top:10px;color:var(--muted);font-size:14px;line-height:1.5}
.legal .figs{display:flex;gap:14px;justify-content:center;align-items:flex-start;margin:22px 0}
.legal .figs figure{margin:0;flex:1 1 0;min-width:0}
.legal .figs figure img{max-height:460px}
.legal .blog-list a{display:flex;gap:16px;align-items:center}
.blog-list .th{flex:none;width:92px;height:122px;border-radius:12px;object-fit:cover;object-position:top;background:var(--bg2)}
.blog-list .tx{min-width:0}
.toc{margin:18px 0 6px;padding:14px 18px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.toc summary{cursor:pointer;font-weight:700;color:var(--ink)}
.legal .toc ol{margin:10px 0 0;padding-left:20px}.toc li{margin:4px 0;font-size:15.5px}
.legal .post-more{display:grid;gap:10px}
.post-more a{display:flex;gap:12px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--card);text-decoration:none;color:var(--ink);font-weight:600;line-height:1.45}
.post-more a:hover{border-color:rgba(214,69,93,.45)}
.post-more img{flex:none;width:56px;height:56px;border-radius:10px;object-fit:cover;object-position:top;background:var(--bg2)}
.legal h2[id],.legal h3[id]{scroll-margin-top:84px}
@media (max-width:520px){.blog-list .th{width:74px;height:98px}.legal .blog-list h2{font-size:17px}}
</style>`;

function page({ title, description, url, image, ld, body, type = 'website', head = '' }) {
  const wh = imgSize(image);
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<script src="/js/theme.js"></script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="#fffafa">
<meta property="og:url" content="${url}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Cưới Nha">
<meta property="og:locale" content="vi_VN">
<meta property="og:image" content="${SITE}${esc(image)}">${wh ? `\n<meta property="og:image:width" content="${wh[0]}">\n<meta property="og:image:height" content="${wh[1]}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="max-image-preview:large">${head}
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
<link rel="canonical" href="${url}">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&amp;family=Dancing+Script:wght@600;700&amp;display=swap">
<link rel="stylesheet" href="/css/site.css">
${CSS}
</head>
<body data-page="blog" data-solid>
<header id="nav"></header>
<main class="legal"><article class="lw">
${body}
</article></main>
<footer id="foot"></footer>
<script src="/js/site.js"></script>
</body>
</html>`;
}

const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

function indexPage(now) {
  const posts = published(now);
  const url = SITE + '/blog';
  return page({
    title: 'Blog cưới — kinh nghiệm thiệp cưới, lời mời, tiệc cưới | Cưới Nha',
    description: 'Kinh nghiệm chuẩn bị đám cưới: cách gửi thiệp cưới qua Zalo, mẫu lời mời đám cưới, màn hình LED tiệc cưới, slide ảnh cưới và các mẹo nhỏ cho cô dâu chú rể.',
    url, image: '/demo/cover-dodam-do-ruou.jpg',
    ld: [crumbs([['Cưới Nha', SITE + '/'], ['Blog', url]]), { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog Cưới Nha', url, inLanguage: 'vi', blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${url}/${p.slug}`, datePublished: p.date })) }],
    body: `  <span class="eyebrow">Cưới Nha</span>
  <h1>Blog cưới</h1>
  <p class="intro">Kinh nghiệm nhỏ cho cô dâu chú rể: gửi thiệp, viết lời mời, chuẩn bị màn hình tiệc cưới và những việc dễ quên trước ngày cưới.</p>
  ${posts.length ? `<ul class="blog-list">${posts.map((p, i) => `<li><a href="/blog/${p.slug}"><img class="th" src="${esc(p.image)}" alt="" width="92" height="122"${i < 4 ? '' : ' loading="lazy"'} decoding="async"><div class="tx"><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><small>${viDate(p.date)} · ${p.minutes} phút đọc</small></div></a></li>`).join('')}</ul>` : '<p>Bài viết đầu tiên sắp lên — bạn quay lại sau nhé.</p>'}`,
  });
}

function postPage(p, now) {
  const url = `${SITE}/blog/${p.slug}`;
  const more = related(p, published(now));
  const wh = imgSize(p.image);
  return page({
    title: `${p.title} | Cưới Nha`, description: p.description, url, image: p.image, type: 'article',
    head: `\n<meta property="article:published_time" content="${p.date}T08:00:00+07:00">\n<meta property="article:modified_time" content="${p.updated}T08:00:00+07:00">\n<link rel="preload" as="image" href="${esc(p.image)}" fetchpriority="high">`,
    ld: [
      crumbs([['Cưới Nha', SITE + '/'], ['Blog', SITE + '/blog'], [p.title, url]]),
      { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, image: wh ? { '@type': 'ImageObject', url: SITE + p.image, width: wh[0], height: wh[1] } : SITE + p.image, datePublished: p.date + 'T08:00:00+07:00', dateModified: p.updated + 'T08:00:00+07:00', wordCount: p.words, inLanguage: 'vi', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Cưới Nha', url: SITE + '/' }, publisher: { '@id': SITE + '/#org' } },
      ...(p.faq.length >= 2 ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
    ],
    body: `  <p class="crumb"><a href="/blog">Blog cưới</a></p>
  <h1>${esc(p.title)}</h1>
  <p class="upd">${viDate(p.date)}${p.updated !== p.date ? ` · cập nhật ${viDate(p.updated)}` : ''} · ${p.minutes} phút đọc</p>
${p.toc.length >= 4 ? `  <details class="toc"><summary>Trong bài này</summary><ol>${p.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></details>\n` : ''}${p.html}
  <div class="post-cta"><p>Làm thiệp cưới online có tên từng khách, gửi qua Zalo trong 5 phút — xem thử miễn phí.</p><a class="btn btn-main" href="${esc(p.cta.href)}">${esc(p.cta.text)}</a></div>
  ${more.length ? `<h2>Đọc tiếp</h2><ul class="post-more">${more.map((x) => `<li><a href="/blog/${x.slug}"><img src="${esc(x.image)}" alt="" width="56" height="56" loading="lazy" decoding="async"><span>${esc(x.title)}</span></a></li>`).join('')}</ul>` : ''}`,
  });
}

function sitemap(now) {
  const posts = published(now);
  const urls = [`  <url><loc>${SITE}/blog</loc>${posts[0] ? `<lastmod>${posts[0].date}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    ...posts.map((p) => `  <url><loc>${SITE}/blog/${p.slug}</loc><lastmod>${p.updated}</lastmod><priority>0.6</priority></url>`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

module.exports = { DIR, all, published, find, indexPage, postPage, sitemap, md, slugify, todayVN, imgSize, faqOf, related };
