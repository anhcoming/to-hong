// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-72-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc72.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc72',
  name: 'Hai Họ',
  group: 'toigian',
  desc: 'Thiệp nền giấy xám với hai khối lễ nhà gái và nhà trai, dòng thời gian các lễ, bản đồ từng nơi, album ghép và mừng cưới',
  demo: {"cover":"/demo/mh-mhhb02-11.webp","photos":["/demo/mh-mhhb02-10.webp","/demo/mh-mhhb02-12.webp","/demo/mh-mhhb02-9.webp","/demo/mh-mhhb02-8.webp","/demo/mh-mhhb02-6.webp","/demo/mh-mhhb02-5.webp","/demo/mh-mhhb02-4.webp","/demo/mh-mhhb02-3.webp","/demo/mh-mhhb02-2.webp","/demo/mh-mhhb02-1.webp"]},
  json: require('./zl/zltc72.json'),
});
