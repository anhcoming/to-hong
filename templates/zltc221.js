// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-221-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc221.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc221',
  name: 'Phong Thư Mận',
  group: 'hoa',
  desc: 'Thiệp cưới nền trắng, ảnh cưới trong phong thư màu mận, tem tên hình bầu dục, đếm ngược, hai lễ trên thẻ đỏ mận, lịch tháng, album và xác nhận tham dự',
  demo: {"cover":"/demo/mh-mhmn01-43.webp","photos":["/demo/mh-mhmn01-42.webp","/demo/mh-mhmn01-44.webp","/demo/mh-mhmn01-41.webp","/demo/mh-mhmn01-45.webp","/demo/mh-mhmn01-40.webp","/demo/mh-mhmn01-46.webp","/demo/mh-mhmn01-39.webp","/demo/mh-mhmn01-47.webp","/demo/mh-mhmn01-38.webp","/demo/mh-mhmn01-48.webp","/demo/mh-mhmn01-37.webp","/demo/mh-mhmn01-49.webp","/demo/mh-mhmn01-36.webp","/demo/mh-mhmn01-50.webp","/demo/mh-mhmn01-35.webp"]},
  json: require('./zl/zltc221.json'),
  css: `
.tpl-zltc221 .zl-wrap{isolation:isolate}
.tpl-zltc221 .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc221 .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc221 .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc221 .zl-ocard .zl-o-guest,.tpl-zltc221 .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc221 .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc221 .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc221 .zl-p{border-radius:0}
`,
});
