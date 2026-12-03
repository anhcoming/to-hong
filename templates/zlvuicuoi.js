// Mẫu dựng theo bố cục https://zenlove.me/template/vui-cuoi (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlvuicuoi.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlvuicuoi',
  name: 'Chữ Viết Tay',
  group: 'toigian',
  desc: 'Thiệp nền hồng kem mở bằng phong thư sáp: chữ viết tay vui nhộn trên ảnh lớn, giới thiệu cô dâu chú rể, đếm ngược, lịch đỏ, lịch trình, bản đồ và xác nhận tham dự',
  demo: {"cover":"/demo/mh-mhds03-19.webp","photos":["/demo/mh-mhds03-18.webp","/demo/mh-mhds03-17.webp","/demo/mh-mhds03-16.webp","/demo/mh-mhds03-22.webp","/demo/mh-mhds03-15.webp","/demo/mh-mhds03-14.webp","/demo/mh-mhds03-24.webp","/demo/mh-mhds03-13.webp","/demo/mh-mhds03-12.webp","/demo/mh-mhds03-26.webp","/demo/mh-mhds03-10.webp","/demo/mh-mhds03-28.webp","/demo/mh-mhds03-9.webp","/demo/mh-mhds03-8.webp","/demo/mh-mhds03-7.webp"]},
  json: require('./zl/zlvuicuoi.json'),
});
