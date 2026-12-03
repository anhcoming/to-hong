// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-10-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc10.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc10',
  name: 'Nhà Có Hỷ',
  group: 'truyenthong',
  desc: 'Thiệp trắng điểm đỏ đô: thẻ treo Nhà Có Hỷ, ô tiệc nền đỏ, lịch tháng, đếm ngược, album, xác nhận tham dự, mừng cưới và lưu bút',
  demo: {"cover":"/demo/songhy-5.jpg","photos":["/demo/songhy-6.jpg","/demo/songhy-3.jpg","/demo/songhy-7.jpg","/demo/songhy-2.jpg","/demo/songhy-8.jpg","/demo/songhy-1.jpg"]},
  json: require('./zl/zltc10.json'),
});
