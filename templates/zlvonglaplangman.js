// Mẫu dựng theo bố cục https://zenlove.me/template/vong-lap-lang-man (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlvonglaplangman.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlvonglaplangman',
  name: 'Ảnh Ghép Hồng',
  group: 'toigian',
  desc: 'Thiệp trắng điểm hồng kiểu tạp chí: ảnh ghép xiên, thẻ nhạc, chuỗi ảnh xen lời ngắn, lịch trình trong ngày, bản đồ và xác nhận tham dự',
  demo: {"cover":"/demo/xanhla-6.jpg","photos":["/demo/xanhla-5.jpg","/demo/xanhla-7.jpg","/demo/xanhla-4.jpg","/demo/xanhla-8.jpg","/demo/xanhla-3.jpg","/demo/xanhla-9.jpg","/demo/xanhla-2.jpg","/demo/xanhla-1.jpg"]},
  json: require('./zl/zlvonglaplangman.json'),
});
