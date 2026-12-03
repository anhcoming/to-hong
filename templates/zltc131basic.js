// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-131-basic (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc131basic.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc131basic',
  name: 'Phong Thư Rêu',
  group: 'toigian',
  desc: 'Thiệp cưới nền xám nhạt, khối xanh rêu, ảnh cưới trong phong thư, lịch tháng, hai lễ, xác nhận tham dự, mừng cưới và album',
  demo: {"cover":"/demo/thanhdiep-p5.jpg","photos":["/demo/thanhdiep-p4.jpg","/demo/thanhdiep-p6.jpg","/demo/thanhdiep-p3.jpg","/demo/thanhdiep-p7.jpg","/demo/thanhdiep-p2.jpg","/demo/thanhdiep-p8.jpg","/demo/thanhdiep-p1.jpg","/demo/thanhdiep-p9.jpg","/demo/thanhdiep-p10.jpg","/demo/thanhdiep-p11.jpg","/demo/thanhdiep-p12.jpg"]},
  json: require('./zl/zltc131basic.json'),
  css: `
.tpl-zltc131basic .zl-wrap{isolation:isolate}
.tpl-zltc131basic .zl-op-card{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 80%,#000),color-mix(in srgb,var(--accent) 45%,#000))}
.tpl-zltc131basic .zl-ocard{background:var(--accent);color:#fffaf0;border:1px solid rgba(255,255,255,.25)}
.tpl-zltc131basic .zl-ocard .zl-o-names{font:400 28px/1.3 'Playfair Display',serif;color:#fffaf0}
.tpl-zltc131basic .zl-ocard .zl-o-guest,.tpl-zltc131basic .zl-ocard .zl-ohy{color:#fffaf0}
.tpl-zltc131basic .zl-ocard .zl-seal{color:#f2f0e6}
.tpl-zltc131basic .zl-ocard .zl-obtn{background:#fffaf0;color:var(--accent)}
.tpl-zltc131basic .zl-p{border-radius:0}
`,
});
