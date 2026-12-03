// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-132-premium (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc132p.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc132p',
  name: 'Phong Thư Đỏ',
  group: 'truyenthong',
  desc: 'Thiệp cưới nền trắng chữ đỏ đô, ảnh cưới trong phong thư, đếm ngược, hai lễ ghi ngày lớn, lịch tháng, album và xác nhận tham dự',
  demo: {"cover":"/demo/dodam-6.jpg","photos":["/demo/dodam-5.jpg","/demo/dodam-7.jpg","/demo/dodam-4.jpg","/demo/dodam-8.jpg","/demo/dodam-3.jpg","/demo/dodam-2.jpg","/demo/dodam-1.jpg"]},
  json: require('./zl/zltc132p.json'),
  css: `
.tpl-zltc132p .zl-wrap{isolation:isolate}
.tpl-zltc132p .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc132p .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc132p .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc132p .zl-ocard .zl-o-guest,.tpl-zltc132p .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc132p .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc132p .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc132p .zl-p{border-radius:0}
`,
});
