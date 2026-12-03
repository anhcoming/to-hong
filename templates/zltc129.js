// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-129-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc129.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc129',
  name: 'Lá Tulip',
  group: 'hoa',
  desc: 'Thiệp cưới nền kem chữ xanh lá, hoạ tiết hoa tulip, hai lễ ghi ngày lớn, chuyện tình, lịch tháng, album và xác nhận tham dự',
  demo: {"cover":"/demo/hoamoc-3.webp","photos":["/demo/hoamoc-2.webp","/demo/hoamoc-4.webp","/demo/hoamoc-1.webp","/demo/hoamoc-5.webp","/demo/hoamoc-6.webp","/demo/hoamoc-7.webp","/demo/hoamoc-8.webp"]},
  json: require('./zl/zltc129.json'),
  css: `
.tpl-zltc129 .zl-wrap{isolation:isolate}
.tpl-zltc129 .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc129 .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc129 .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc129 .zl-ocard .zl-o-guest,.tpl-zltc129 .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc129 .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc129 .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc129 .zl-p{border-radius:0}
`,
});
