// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-127-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc127.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc127',
  name: 'Thảm Đỏ',
  group: 'hoanggia',
  desc: 'Thiệp nền đỏ rượu sẫm sang trọng: ảnh bìa are getting married, ảnh khung trắng, thẻ tiệc và lễ màu kem, lịch tháng, album, xác nhận, mừng cưới và lưu bút',
  demo: {"cover":"/demo/mh-mhna02-14.webp","photos":["/demo/mh-mhna02-12.webp","/demo/mh-mhna02-16.webp","/demo/mh-mhna02-11.webp","/demo/mh-mhna02-17.webp","/demo/mh-mhna02-18.webp","/demo/mh-mhna02-20.webp","/demo/mh-mhna02-5.webp","/demo/mh-mhna02-23.webp","/demo/mh-mhna02-24.webp"]},
  json: require('./zl/zltc127.json'),
});
