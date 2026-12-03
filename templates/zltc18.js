// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-18-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc18.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc18',
  name: 'Thư Mời Đỏ Đô',
  group: 'truyenthong',
  desc: 'Thiệp cưới nền trắng khối đỏ đô, thư mời ghi rõ từng lễ, lịch tháng, nhiều ảnh cưới, đếm ngược, xác nhận tham dự, hộp mừng cưới và lời chúc',
  demo: {"cover":"/demo/mh-mhda01-4.webp","photos":["/demo/mh-mhda01-3.webp","/demo/mh-mhda01-5.webp","/demo/mh-mhda01-2.webp","/demo/mh-mhda01-1.webp"]},
  json: require('./zl/zltc18.json'),
  css: `
.tpl-zltc18 .zl-wrap{isolation:isolate}
.tpl-zltc18 .zl-cd{flex-direction:column}
.tpl-zltc18 .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc18 .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc18 .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc18 .zl-ocard .zl-o-guest,.tpl-zltc18 .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc18 .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc18 .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc18 .zl-p{border-radius:0}
`,
});
