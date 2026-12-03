// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-222-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc222.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc222',
  name: 'Thư Ô Liu',
  group: 'hoa',
  desc: 'Phong thư xanh ô liu đóng dấu sáp, ảnh khung polaroid, hai thẻ lễ có nút chỉ đường, lịch, đếm ngược và album lưới',
  demo: {"cover":"/demo/mh-mhhb02-4.webp","photos":["/demo/mh-mhhb02-3.webp","/demo/mh-mhhb02-5.webp","/demo/mh-mhhb02-2.webp","/demo/mh-mhhb02-6.webp","/demo/mh-mhhb02-1.webp","/demo/mh-mhhb02-8.webp","/demo/mh-mhhb02-9.webp","/demo/mh-mhhb02-10.webp","/demo/mh-mhhb02-11.webp","/demo/mh-mhhb02-12.webp"]},
  json: require('./zl/zltc222.json'),
});
