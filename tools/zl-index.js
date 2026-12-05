// Ghi templates/zl-index.js: danh sách mẫu zl*.js bằng require cố định.
// Không dò thư mục lúc chạy: Vercel gộp code thành một file (/var/task/server.cjs), __dirname đổi chỗ nên
// readdirSync(__dirname + '/../templates') hỏng → nạp mẫu vỡ, /api/meta lỗi "templateList is not a function" (05/12).
// Chạy lại sau khi thêm / xoá mẫu zl (tools/zl-build.js tự gọi). Dùng: node tools/zl-index.js
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'templates');
function write() {
  const files = fs.readdirSync(DIR).filter((f) => /^zl\w+\.js$/.test(f) && f !== 'zl-index.js').sort();
  const body = '// Tự sinh bởi tools/zl-index.js — đừng sửa tay. Mẫu dựng theo bố cục zenlove (máy dựng lib/zl.js).\n'
    + '// require cố định (không dò thư mục) để Vercel gộp được vào bản chạy.\nmodule.exports = [\n'
    + files.map((f) => `  require('./${f.replace(/\.js$/, '')}'),\n`).join('') + '];\n';
  fs.writeFileSync(path.join(DIR, 'zl-index.js'), body);
  return files.length;
}
if (require.main === module) console.log(`templates/zl-index.js: ${write()} mẫu`);
module.exports = { write };
