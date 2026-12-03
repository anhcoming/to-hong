// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-128-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc128.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc128',
  name: 'Đỏ Thắm',
  group: 'truyenthong',
  desc: 'Thiệp cưới nền đỏ đô, ảnh cưới khung trắng, hai lễ ghi ngày lớn, album ảnh, xác nhận tham dự và đếm ngược',
  demo: {"cover":"/demo/naudam-3.jpg","photos":["/demo/naudam-4.jpg","/demo/naudam-5.jpg","/demo/naudam-6.jpg","/demo/naudam-7.jpg","/demo/naudam-8.jpg","/demo/naudam-9.jpg","/demo/naudam-10.jpg"]},
  json: require('./zl/zltc128.json'),
  css: `
.tpl-zltc128 .zl-wrap{isolation:isolate}
.tpl-zltc128 .zl-op-card{background:radial-gradient(circle at 50% 40%,#5a1414,#2a0808)}
.tpl-zltc128 .zl-ocard{background:#9b1c1c;color:#f3d79b;border:1px solid rgba(243,215,155,.35)}
.tpl-zltc128 .zl-ocard .zl-o-names,.tpl-zltc128 .zl-ocard .zl-o-guest,.tpl-zltc128 .zl-ocard .zl-ohy{color:#f3d79b}
.tpl-zltc128 .zl-ocard .zl-seal{color:#e2bf72}
.tpl-zltc128 .zl-ocard .zl-obtn{background:#f1d49a;color:#4a1212}
.tpl-zltc128 .zl-ocard .zl-o-names{font:400 28px/1.3 'Lora',serif}
.tpl-zltc128 .zl-p{border-radius:0}
`,
});
