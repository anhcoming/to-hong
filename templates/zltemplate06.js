// Mẫu dựng theo bố cục https://zenlove.me/template/template-06 (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltemplate06.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltemplate06',
  name: 'Hỷ Đỏ Trầm',
  group: 'truyenthong',
  desc: 'Thiệp đỏ trầm mở đầu bằng phong thư chữ Hỷ, ô đếm ngược đỏ, phần giới thiệu cô dâu chú rể, lịch trình trong ngày và mã QR mừng cưới hai bên',
  demo: {"cover":"/demo/mh-mhhb04-14.webp","photos":["/demo/mh-mhhb04-13.webp","/demo/mh-mhhb04-12.webp","/demo/mh-mhhb04-16.webp","/demo/mh-mhhb04-11.webp","/demo/mh-mhhb04-10.webp","/demo/mh-mhhb04-18.webp","/demo/mh-mhhb04-8.webp","/demo/mh-mhhb04-6.webp","/demo/mh-mhhb04-3.webp"]},
  css: `
.tpl-zltemplate06 .zl-gift p{display:none}
.tpl-zltemplate06 .zl-gift img{width:100%;padding:3px}
`,
  json: require('./zl/zltemplate06.json'),
});
