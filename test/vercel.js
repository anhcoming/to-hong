// Kiểm tra code chạy được khi Vercel gộp thành một file (/var/task/server.cjs): __dirname khi đó là thư mục gốc,
// nên trong lib/ không được dò file theo path.join(__dirname, '..', …) (dùng lib/root.js), và mẫu zl phải nạp
// qua danh sách cố định templates/zl-index.js (lỗi 05/12: /api/meta 500 "templateList is not a function").
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const zl = fs.readdirSync(path.join(ROOT, 'templates')).filter((f) => /^zl\w+\.js$/.test(f) && f !== 'zl-index.js');
const idx = fs.readFileSync(path.join(ROOT, 'templates', 'zl-index.js'), 'utf8');
zl.forEach((f) => assert.ok(idx.includes(`require('./${f.replace(/\.js$/, '')}')`), `templates/zl-index.js thiếu ${f} — chạy node tools/zl-index.js`));
for (const f of fs.readdirSync(path.join(ROOT, 'lib')).filter((x) => x.endsWith('.js') && !['root.js', 'env.js', 'db.js'].includes(x))) {
  const src = fs.readFileSync(path.join(ROOT, 'lib', f), 'utf8');
  assert.ok(!/path\.join\(__dirname,\s*'\.\.'/.test(src), `lib/${f}: không dùng path.join(__dirname, '..') — Vercel gộp code nên sai chỗ, dùng require('./root')`);
  assert.ok(!/readdirSync\([^)]*__dirname/.test(src), `lib/${f}: không dò thư mục theo __dirname lúc chạy`);
}
// bài blog phải gói sẵn trong lib/blog-data.js (Vercel không có content/blog/*.md lúc chạy) — quên chạy thì /blog trên web trống
assert.ok(fs.readFileSync(path.join(ROOT, 'lib', 'blog-data.js'), 'utf8') === require('../tools/blog-index').build(), 'lib/blog-data.js cũ — chạy: node tools/blog-index.js');
console.log(`vercel: OK (${zl.length} mẫu zl trong danh sách cố định)`);
