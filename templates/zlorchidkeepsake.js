// Mẫu dựng theo bố cục https://zenlove.me/template/orchid-keepsake (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlorchidkeepsake.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlorchidkeepsake',
  name: 'Phong Lan Xanh',
  group: 'hoa',
  desc: 'Thiệp một trang trắng – xanh lá úa: ảnh polaroid xếp nghiêng giữa hoạ tiết lá, hai thẻ lễ, lịch tháng trên khối xanh, lịch trình theo lễ, đếm ngược và album trượt',
  demo: {"cover":"/demo/mh-mhds03-16.webp","photos":["/demo/mh-mhds03-15.webp","/demo/mh-mhds03-17.webp","/demo/mh-mhds03-14.webp","/demo/mh-mhds03-18.webp","/demo/mh-mhds03-13.webp","/demo/mh-mhds03-19.webp","/demo/mh-mhds03-12.webp","/demo/mh-mhds03-10.webp","/demo/mh-mhds03-22.webp","/demo/mh-mhds03-9.webp","/demo/mh-mhds03-8.webp","/demo/mh-mhds03-24.webp","/demo/mh-mhds03-7.webp","/demo/mh-mhds03-6.webp","/demo/mh-mhds03-26.webp"]},
  json: require('./zl/zlorchidkeepsake.json'),
  css: `
.tpl-zlorchidkeepsake .zl-cal-g .on{color:#52613b}
.tpl-zlorchidkeepsake .zl-cd-c b{font-weight:400}`,
});
