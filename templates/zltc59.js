// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-59-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc59.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc59',
  name: 'Thư Tay Đỏ',
  group: 'toigian',
  desc: 'Thiệp nền ngà, chữ viết tay và hoa đỏ sẫm: ảnh bìa lớn, cặp ảnh cô dâu chú rể, lịch ngày cưới, các mốc lễ, bản đồ và sổ lưu bút',
  demo: {"cover":"/demo/nau-7.jpg","photos":["/demo/nau-6.jpg","/demo/nau-8.jpg","/demo/nau-5.jpg","/demo/nau-4.jpg","/demo/nau-3.jpg","/demo/nau-2.jpg","/demo/nau-1.jpg"]},
  json: require('./zl/zltc59.json'),
});
