// Nhận bản chụp bố cục mẫu zenlove (tools/zl-snap.js chạy trong trình duyệt POST về đây) và ghi ra thư mục.
// Dùng: node tools/zl-recv.js <thư-mục-ra> [cổng=3399]
const http = require('http');
const fs = require('fs');
const path = require('path');

const out = path.resolve(process.argv[2] || 'zl-snap');
const port = +(process.argv[3] || 3399);
fs.mkdirSync(out, { recursive: true });

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') { res.end(); return; }
  // GET /snap.js trả về tools/zl-snap.js để trang zenlove nạp: (0,eval)(await (await fetch('http://127.0.0.1:3399/snap.js')).text())
  if (req.method === 'GET' && req.url === '/snap.js') { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(path.join(__dirname, 'zl-snap.js'))); return; }
  const slug = decodeURIComponent((req.url || '/').slice(1)).replace(/[^\w.-]/g, '');
  if (req.method !== 'POST' || !slug) { res.statusCode = 404; res.end(); return; }
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 20e6) req.destroy(); });
  req.on('end', () => {
    fs.writeFileSync(path.join(out, slug.endsWith('.json') ? slug : `${slug}.json`), body);
    console.log('✓', slug, Math.round(body.length / 1024) + 'KB');
    res.end('ok');
  });
}).listen(port, '127.0.0.1', () => console.log(`zl-recv: http://127.0.0.1:${port} → ${out}`));
