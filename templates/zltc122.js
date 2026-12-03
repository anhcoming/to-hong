// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-122-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc122.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc122',
  name: 'Hỷ Nhung Đỏ',
  group: 'truyenthong',
  desc: 'Thiệp trắng đỏ nhung: ảnh bìa có dải Wedding, ba ô ảnh ngày tháng năm, lịch, hai thẻ tiệc và lễ, ảnh cô dâu chú rể khung trắng, album nền đỏ, xác nhận, mừng cưới và lưu bút',
  demo: {"cover":"/demo/mh-mhhb04-10.webp","photos":["/demo/mh-mhhb04-11.webp","/demo/mh-mhhb04-8.webp","/demo/mh-mhhb04-12.webp","/demo/mh-mhhb04-13.webp","/demo/mh-mhhb04-6.webp","/demo/mh-mhhb04-14.webp","/demo/mh-mhhb04-16.webp","/demo/mh-mhhb04-3.webp","/demo/mh-mhhb04-18.webp"]},
  json: require('./zl/zltc122.json'),
});
