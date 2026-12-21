// Kiểm thử blog (lib/blog.js, content/blog/*.md): đọc bài, hẹn ngày đăng, trang danh sách / bài viết, sitemap-blog.xml.
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-blog-'));
process.env.BASE_URL = 'http://localhost';
const server = require('../server');
const blog = require('../lib/blog');

(async () => {
  await new Promise((done) => server.listen(0, done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (u) => { const r = await fetch(base + u, { redirect: 'manual' }); return { status: r.status, type: r.headers.get('content-type') || '', text: await r.text() }; };

  // Markdown: tiêu đề, danh sách, trích dẫn, đậm, link; chữ được escape (không chèn được HTML)
  const h = blog.md('## Một tiêu đề\n\nĐoạn **đậm** và *nghiêng* với [link](/mau-thiep).\n\n- a\n- b\n\n1. x\n2. y\n\n> trích\n\n<script>alert(1)</script>\n\n[ngoài](https://example.com)');
  assert.match(h, /<h2 id="mot-tieu-de">Một tiêu đề<\/h2>/);
  assert.match(h, /<p>Đoạn <b>đậm<\/b> và <em>nghiêng<\/em> với <a href="\/mau-thiep">link<\/a>\.<\/p>/);
  assert.match(h, /<ul><li>a<\/li><li>b<\/li><\/ul>/);
  assert.match(h, /<ol><li>x<\/li><li>y<\/li><\/ol>/);
  assert.match(h, /<blockquote><p>trích<\/p><\/blockquote>/);
  assert.doesNotMatch(h, /<script>/);
  assert.match(h, /<a href="https:\/\/example.com" rel="noopener" target="_blank">ngoài<\/a>/);
  // ảnh: một dòng → figure; nhiều dòng liền nhau → một hàng ảnh
  const hi = blog.md('![Mô tả một](/demo/lposter-bac-dembac.jpg "Chú thích")\n\n![a](/demo/lposter-bac-dembac.jpg)\n![b](/demo/lposter-sondo-satindo.jpg)');
  assert.match(hi, /^<figure><img src="\/demo\/lposter-bac-dembac.jpg" alt="Mô tả một" loading="lazy" decoding="async" width="1280" height="720"><figcaption>Chú thích<\/figcaption><\/figure>/);
  assert.match(hi, /<div class="figs"><figure>.*<\/figure><figure>.*<\/figure><\/div>$/);

  // mọi bài đọc được, đủ thông tin, tiêu đề / mô tả vừa độ dài Google hiển thị, không trùng tên
  const all = blog.all();
  assert.ok(all.length >= 1, 'phải có ít nhất một bài');
  for (const p of all) {
    assert.ok(p.title.length <= 70, `${p.slug}: tiêu đề dài ${p.title.length} ký tự (nên ≤ 70)`);
    assert.ok(p.description.length >= 60 && p.description.length <= 170, `${p.slug}: mô tả ${p.description.length} ký tự (nên 60–170)`);
    assert.ok(p.html.includes('<h2'), `${p.slug}: nên có ít nhất một tiêu đề ##`);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', p.image)), `${p.slug}: ảnh ${p.image} không có`);
    const imgs = [...p.html.matchAll(/<img src="([^"]+)" alt="([^"]*)"[^>]*>/g)];
    assert.ok(imgs.length >= 1, `${p.slug}: bài nên có ít nhất một ảnh`);
    for (const [tag, src, alt] of imgs) {
      assert.ok(blog.imgSize(src), `${p.slug}: ảnh ${src} không có hoặc không đọc được`);
      assert.ok(alt.length >= 10, `${p.slug}: ảnh ${src} thiếu mô tả (alt) cho Google`);
      assert.match(tag, / width="\d+" height="\d+"/, `${p.slug}: ảnh ${src} thiếu kích thước`);
    }
  }
  assert.equal(new Set(all.map((p) => p.title)).size, all.length, 'hai bài trùng tiêu đề');

  // hẹn ngày: bài có ngày sau hôm nay chưa hiện
  const last = all.map((p) => p.date).sort().pop();
  const at = (d) => Date.parse(d + 'T00:00:00+07:00');
  assert.equal(blog.published(at('2000-01-01')).length, 0, 'trước mọi ngày đăng: chưa có bài');
  assert.equal(blog.published(at(last)).length, all.length, 'tới ngày bài cuối: đủ bài');
  assert.equal(blog.todayVN(Date.parse('2026-12-01T17:30:00Z')), '2026-12-02', 'ngày tính theo giờ Việt Nam');
  const first = all.map((p) => p.date).sort()[0];
  for (const p of all.filter((x) => x.date > first)) assert.ok(!blog.sitemap(at(first)).includes('/blog/' + p.slug + '<'), 'sitemap lộ bài hẹn ngày ' + p.slug);

  // trang danh sách
  const live = blog.published();
  const isLive = (p) => live.some((x) => x.slug === p.slug);
  let r = await get('/blog');
  assert.equal(r.status, 200);
  assert.match(r.text, /<link rel="canonical" href="https:\/\/cuoinha.com\/blog">/);
  assert.doesNotMatch(r.text, /noindex/);
  for (const p of live) assert.ok(r.text.includes(`href="/blog/${p.slug}"`), 'danh sách thiếu ' + p.slug);
  for (const p of all.filter((x) => !isLive(x))) assert.ok(!r.text.includes(`/blog/${p.slug}"`), 'danh sách lộ bài hẹn ngày ' + p.slug);

  // từng bài: tiêu đề, canonical, dữ liệu có cấu trúc, mọi link nội bộ mở được
  for (const p of all) {
    r = await get('/blog/' + p.slug);
    if (!isLive(p)) { assert.equal(r.status, 404, `${p.slug}: bài hẹn ngày ${p.date} chưa được mở`); continue; }
    assert.equal(r.status, 200, p.slug);
    assert.equal((r.text.match(/<h1>/g) || []).length, 1, `${p.slug}: đúng một H1`);
    assert.ok(r.text.includes(`<link rel="canonical" href="https://cuoinha.com/blog/${p.slug}">`));
    const ld = [...r.text.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(ld.some((x) => x['@type'] === 'BlogPosting' && x.datePublished.startsWith(p.date)), `${p.slug}: thiếu BlogPosting`);
    if (/^## Hỏi nhanh/m.test(fs.readFileSync(path.join(blog.DIR, p.slug + '.md'), 'utf8'))) assert.ok(ld.some((x) => x['@type'] === 'FAQPage' && x.mainEntity.length >= 2), `${p.slug}: mục Hỏi nhanh chưa thành FAQPage (viết **Câu hỏi?** rồi câu trả lời)`);
    if (p.toc.length >= 4) assert.match(r.text, /<details class="toc">/, `${p.slug}: thiếu mục lục`);
    const links = [...new Set([...p.html.matchAll(/href="(\/[^"#]*)"/g)].map((m) => m[1]).concat(p.cta.href))];
    for (const l of links) assert.equal((await get(l)).status, 200, `${p.slug}: link hỏng ${l}`);
    for (const [, src] of r.text.matchAll(/<img[^>]* src="(\/[^"]+)"/g)) assert.equal((await get(src)).status, 200, `${p.slug}: ảnh không tải được ${src}`);
  }
  assert.equal((await get('/blog/khong-co-bai-nay')).status, 404);

  // sitemap-blog.xml + robots.txt trỏ tới
  r = await get('/sitemap-blog.xml');
  assert.equal(r.status, 200);
  assert.match(r.type, /xml/);
  for (const p of live) assert.ok(r.text.includes(`<loc>https://cuoinha.com/blog/${p.slug}</loc>`));
  assert.match((await get('/robots.txt')).text, /^Sitemap: https:\/\/cuoinha\.com\/sitemap-blog\.xml$/m);
  // chân trang có link Blog
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'site.js'), 'utf8').includes('href="/blog"'));
  // Vercel đóng gói thư mục bài viết vào hàm máy chủ
  assert.match(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8')).functions['api/index.js'].includeFiles, /content\/\*\*/);

  console.log(`✓ blog: ${all.length} bài (${live.length} đã đăng, ${all.length - live.length} hẹn ngày)`);
  server.close();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
