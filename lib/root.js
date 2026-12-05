// Thư mục gốc dự án (chứa public/, content/, templates/). Chạy thường: lib/.. ; trên Vercel code bị gộp thành một file
// /var/task/server.cjs nên __dirname là chính thư mục gốc (path.join(__dirname, '..') trỏ ra "/" — sai). Thử lần lượt.
const fs = require('fs');
const path = require('path');
const ROOT = [path.join(__dirname, '..'), __dirname, process.cwd()].find((p) => fs.existsSync(path.join(p, 'public'))) || path.join(__dirname, '..');
module.exports = ROOT;
