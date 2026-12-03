// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-20-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc20.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc20',
  name: 'Phong Thư Xanh',
  group: 'truyenthong',
  desc: 'Thiệp cưới nền kem chữ xanh rêu, mở đầu bằng phong thư xanh, ảnh cưới lớn, chuyện tình, lịch, lịch trình, đếm ngược, album, xác nhận và mừng cưới',
  demo: {"cover":"/demo/mh-mhda04-1.webp","photos":["/demo/mh-mhda04-6.webp","/demo/mh-mhda04-8.webp","/demo/mh-mhda04-10.webp","/demo/mh-mhda04-11.webp","/demo/mh-mhda04-13.webp","/demo/mh-mhda04-15.webp","/demo/mh-mhda04-16.webp","/demo/mh-mhda04-17.webp","/demo/mh-mhda04-18.webp","/demo/mh-mhda04-19.webp","/demo/mh-mhda04-22.webp","/demo/mh-mhda04-23.webp"]},
  json: require('./zl/zltc20.json'),
  css: `
.tpl-zltc20 .zl-wrap{isolation:isolate}
.tpl-zltc20 .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc20 .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc20 .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc20 .zl-ocard .zl-o-guest,.tpl-zltc20 .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc20 .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc20 .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc20 .zl-p{border-radius:0}
`,
});
