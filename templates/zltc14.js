// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-14-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc14.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc14',
  name: 'Biển Hẹn',
  group: 'toigian',
  desc: 'Thiệp cưới tối giản nền trắng chữ mảnh, nhiều ảnh cưới khổ lớn, lời thơ ngắn, đếm ngược, bản đồ, lời chúc và mừng cưới',
  demo: {"cover":"/demo/mh-mhradiant-19.webp","photos":["/demo/mh-mhradiant-18.webp","/demo/mh-mhradiant-17.webp","/demo/mh-mhradiant-21.webp","/demo/mh-mhradiant-16.webp","/demo/mh-mhradiant-22.webp","/demo/mh-mhradiant-15.webp","/demo/mh-mhradiant-23.webp","/demo/mh-mhradiant-14.webp","/demo/mh-mhradiant-13.webp","/demo/mh-mhradiant-25.webp","/demo/mh-mhradiant-12.webp","/demo/mh-mhradiant-11.webp","/demo/mh-mhradiant-27.webp","/demo/mh-mhradiant-10.webp","/demo/mh-mhradiant-28.webp"]},
  json: require('./zl/zltc14.json'),
  css: `
.tpl-zltc14 .zl-wrap{isolation:isolate}
.tpl-zltc14 .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc14 .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc14 .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc14 .zl-ocard .zl-o-guest,.tpl-zltc14 .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc14 .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc14 .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc14 .zl-p{border-radius:0}
`,
});
