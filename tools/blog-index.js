// Ghi lib/blog-data.js: toàn bộ bài content/blog/*.md (nguyên văn) + kích thước ảnh trong bài, gói thành một module JS.
// Vì sao: Vercel không đưa content/blog/*.md (và ảnh public/) vào bản chạy của hàm → /blog trống, bài 404 (21/12).
// require('./blog-data') là đường dẫn cố định nên Vercel gộp được. Chạy lại sau khi thêm / sửa bài: node tools/blog-index.js
// (test/vercel.js báo nếu quên).
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'lib', 'blog-data.js');
function build() {
  const blog = require('../lib/blog');
  const files = fs.readdirSync(blog.DIR).filter((f) => f.endsWith('.md')).sort();
  const posts = {}, sizes = {};
  for (const f of files) {
    const raw = fs.readFileSync(path.join(blog.DIR, f), 'utf8');
    posts[path.basename(f, '.md')] = raw;
    for (const m of raw.matchAll(/!\[[^\]]*\]\((\S+?)(?:\s+"[^"]*")?\)/g)) { const wh = blog.imgSize(m[1]); if (wh) sizes[m[1]] = wh; }
    const im = /^image:\s*(\S+)/m.exec(raw); if (im) { const wh = blog.imgSize(im[1]); if (wh) sizes[im[1]] = wh; }
  }
  return '// Tự sinh bởi tools/blog-index.js — đừng sửa tay. Sửa bài trong content/blog/*.md rồi chạy: node tools/blog-index.js\n'
    + `module.exports = ${JSON.stringify({ posts, sizes }, null, 1)};\n`;
}
const write = () => { const s = build(); fs.writeFileSync(OUT, s); return s; };
if (require.main === module) { write(); console.log(`lib/blog-data.js: ${Object.keys(require(OUT).posts).length} bài`); }
module.exports = { build, write, OUT };
