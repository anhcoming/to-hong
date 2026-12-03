// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-25-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc25.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc25',
  name: 'Hỷ Đỏ Đô',
  group: 'truyenthong',
  desc: 'Nền đỏ đô với các khung kem, chữ Hỷ, ảnh tròn cô dâu chú rể, lịch, bản đồ, đếm ngược và album xếp lớp',
  demo: {"cover":"/demo/songhy-8.jpg","photos":["/demo/songhy-7.jpg","/demo/songhy-6.jpg","/demo/songhy-5.jpg","/demo/songhy-3.jpg","/demo/songhy-2.jpg","/demo/songhy-1.jpg"]},
  json: require('./zl/zltc25.json'),
});
