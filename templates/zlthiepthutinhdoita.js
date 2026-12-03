// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-thu-tinh-doi-ta (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlthiepthutinhdoita.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlthiepthutinhdoita',
  name: 'Chuyện Đôi Ta',
  group: 'toigian',
  desc: 'Thiệp trắng nhẹ nhàng mở bằng cánh cửa: Save the Date, lời mời ngắn, chuỗi ảnh dọc, lịch, lịch trình trong ngày và bản đồ',
  demo: {"cover":"/demo/mh-mhda05-19.webp","photos":["/demo/mh-mhda05-20.webp","/demo/mh-mhda05-17.webp","/demo/mh-mhda05-21.webp","/demo/mh-mhda05-16.webp","/demo/mh-mhda05-22.webp","/demo/mh-mhda05-15.webp","/demo/mh-mhda05-23.webp","/demo/mh-mhda05-24.webp","/demo/mh-mhda05-13.webp","/demo/mh-mhda05-25.webp","/demo/mh-mhda05-12.webp","/demo/mh-mhda05-26.webp","/demo/mh-mhda05-11.webp","/demo/mh-mhda05-9.webp","/demo/mh-mhda05-8.webp"]},
  json: require('./zl/zlthiepthutinhdoita.json'),
});
