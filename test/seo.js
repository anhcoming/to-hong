// Kiểm thử nền SEO (lib/seo.js): robots.txt, sitemap.xml, trang từng phong cách mẫu /mau-thiep/<slug>.
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-seo-'));
process.env.BASE_URL = 'http://localhost';
const server = require('../server');
const seo = require('../lib/seo');
const { groups, templateList } = require('../lib/render');

(async () => {
  await new Promise((done) => server.listen(0, done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (u) => { const r = await fetch(base + u, { redirect: 'manual' }); return { status: r.status, type: r.headers.get('content-type') || '', loc: r.headers.get('location'), text: await r.text() }; };
  let r;

  // robots.txt: chặn API / quản trị, trỏ sitemap; không chặn trang công khai
  r = await get('/robots.txt');
  assert.equal(r.status, 200);
  assert.match(r.type, /text\/plain/);
  assert.match(r.text, /^User-agent: \*$/m);
  assert.match(r.text, /^Disallow: \/api\/$/m);
  assert.match(r.text, /^Disallow: \/admin$/m);
  assert.match(r.text, /^Sitemap: https:\/\/cuoinha\.com\/sitemap\.xml$/m);
  assert.doesNotMatch(r.text, /Disallow: \/(mau-thiep|man-hinh|slide|video)/);

  // sitemap.xml: XML hợp lệ, đủ trang công khai + mọi trang phong cách, không có trang riêng tư
  r = await get('/sitemap.xml');
  assert.equal(r.status, 200);
  assert.match(r.type, /xml/);
  assert.match(r.text, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, 'sitemap: không trùng địa chỉ');
  for (const p of ['/', '/mau-thiep', '/man-hinh-led-dam-cuoi', '/slide-cuoi', '/video-dam-ngo', '/so-tay-cuoi']) assert.ok(locs.includes('https://cuoinha.com' + p), 'sitemap thiếu ' + p);
  for (const s of seo.STYLES) assert.ok(locs.includes('https://cuoinha.com/mau-thiep/' + s.slug), 'sitemap thiếu phong cách ' + s.slug);
  assert.ok(!locs.some((l) => /\/(t|sua|admin|api|thiep-cua-toi|dang-nhap)(\/|$)/.test(l.replace('https://cuoinha.com', ''))), 'sitemap có trang riêng tư');
  // mọi trang trong sitemap phải mở được (200) trên máy chủ
  for (const l of locs) assert.equal((await get(l.replace('https://cuoinha.com', ''))).status, 200, 'trang trong sitemap lỗi: ' + l);

  // mỗi nhóm mẫu có đúng một trang phong cách, slug ở JS trang mẫu khớp lib/seo.js
  assert.deepEqual(seo.STYLES.map((s) => s.group).sort(), groups.map((g) => g.id).sort(), 'mỗi nhóm mẫu phải có trang phong cách');
  const tplHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'templates.html'), 'utf8');
  const slugsJs = JSON.parse(('{' + /const SLUGS = \{([^}]*)\}/.exec(tplHtml)[1] + '}').replace(/(\w+):/g, '"$1":').replace(/'/g, '"'));
  assert.deepEqual(slugsJs, Object.fromEntries(seo.STYLES.map((s) => [s.group, s.slug])), 'SLUGS trong templates.html lệch lib/seo.js');
  for (const s of seo.STYLES) assert.ok(tplHtml.includes(`href="/mau-thiep/${s.slug}"`), 'trang /mau-thiep thiếu link ' + s.slug);

  // trang phong cách: tiêu đề, mô tả, canonical, H1, đoạn giới thiệu, tên mẫu, lọc sẵn — riêng cho từng nhóm
  const titles = new Set();
  for (const s of seo.STYLES) {
    r = await get('/mau-thiep/' + s.slug);
    assert.equal(r.status, 200, s.slug);
    assert.match(r.type, /text\/html/);
    const one = (re) => { const m = r.text.match(new RegExp(re.source, 'g')) || []; assert.equal(m.length, 1, `${s.slug}: phải có đúng 1 ${re}`); return m[0]; };
    const title = one(/<title>[^<]*<\/title>/);
    assert.ok(title.includes(s.title), s.slug + ': tiêu đề');
    titles.add(title);
    assert.ok(one(/<meta name="description" content="[^"]*">/).includes(s.desc.slice(0, 40)), s.slug + ': mô tả');
    assert.equal(one(/<link rel="canonical" href="[^"]*">/), `<link rel="canonical" href="https://cuoinha.com/mau-thiep/${s.slug}">`);
    assert.ok(one(/<meta property="og:url" content="[^"]*">/).includes('/mau-thiep/' + s.slug));
    assert.ok(one(/<h1>[^<]*<\/h1>/).includes(s.h1.replace(/&/g, "&amp;")), s.slug + ": H1");
    assert.ok(r.text.includes(s.intro.replace(/&/g, "&amp;")), s.slug + ": đoạn giới thiệu");
    assert.ok(r.text.includes(`window.CN_STYLE=${JSON.stringify(s.group)}`), s.slug + ': lọc sẵn nhóm');
    for (const t of templateList().filter((x) => x.group === s.group)) assert.ok(r.text.includes(t.name), `${s.slug}: thiếu tên mẫu ${t.name}`);
    const ld = JSON.parse(one(/<script type="application\/ld\+json">[^<]*<\/script>/).replace(/^<script[^>]*>|<\/script>$/g, ''));
    assert.equal(ld.itemListElement.length, 3);
    assert.equal(ld.itemListElement[2].item, `https://cuoinha.com/mau-thiep/${s.slug}`);
    assert.doesNotMatch(r.text, /name="robots" content="noindex/, s.slug + ': không được noindex');
    // HTML không vỡ: đoạn giới thiệu đóng thẻ đúng (div mở = đóng trong khối .seo)
    const block = /<section class="seo">[\s\S]*?<\/section>/.exec(r.text)[0];
    assert.equal((block.match(/<div/g) || []).length, (block.match(/<\/div>/g) || []).length, s.slug + ': khối giới thiệu lệch thẻ div');
  }
  assert.equal(titles.size, seo.STYLES.length, 'mỗi trang phong cách một tiêu đề riêng');

  // slug lạ → về trang tất cả mẫu; trang tĩnh /mau-thiep vẫn như cũ (canonical riêng, không bị gắn nhóm)
  r = await get('/mau-thiep/khong-co');
  assert.equal(r.status, 302);
  assert.equal(r.loc, '/mau-thiep');
  r = await get('/mau-thiep');
  assert.equal(r.status, 200);
  assert.match(r.text, /<link rel="canonical" href="https:\/\/cuoinha.com\/mau-thiep">/);
  assert.doesNotMatch(r.text, /window\.CN_STYLE=/);

  console.log('✓ seo: robots.txt, sitemap.xml, ' + seo.STYLES.length + ' trang phong cách');
  server.close();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
