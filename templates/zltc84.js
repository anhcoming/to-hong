// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-84-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc84.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc84',
  name: 'Chữ Lồng Đỏ',
  group: 'truyenthong',
  desc: 'Thiệp nền trắng với chữ lồng tên hai bạn, khối lễ nhà gái và nhà trai có nút chỉ đường đỏ, lễ thành hôn, album và mừng cưới',
  demo: {"cover":"/demo/mh-mhds01-16.webp","photos":["/demo/mh-mhds01-15.webp","/demo/mh-mhds01-17.webp","/demo/mh-mhds01-14.webp","/demo/mh-mhds01-18.webp","/demo/mh-mhds01-10.webp","/demo/mh-mhds01-9.webp","/demo/mh-mhds01-7.webp","/demo/mh-mhds01-5.webp","/demo/mh-mhds01-2.webp"]},
  json: require('./zl/zltc84.json'),
});
