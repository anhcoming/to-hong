// Mẫu dựng theo bố cục https://zenlove.me/template/xanh-reu-thanh-lich (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlxanhreuthanhlich.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlxanhreuthanhlich',
  name: 'Rêu Cổ Điển',
  group: 'toigian',
  desc: 'Thiệp trắng chữ xanh rêu: ba ảnh bìa, dải đếm ngược trên ảnh, hai khối lễ nền xanh có âm lịch và chỉ đường, câu chuyện tình yêu, album và xác nhận tham dự',
  demo: {"cover":"/demo/mh-mhradiant-13.webp","photos":["/demo/mh-mhradiant-12.webp","/demo/mh-mhradiant-14.webp","/demo/mh-mhradiant-11.webp","/demo/mh-mhradiant-15.webp","/demo/mh-mhradiant-10.webp","/demo/mh-mhradiant-16.webp","/demo/mh-mhradiant-9.webp","/demo/mh-mhradiant-17.webp","/demo/mh-mhradiant-8.webp","/demo/mh-mhradiant-18.webp","/demo/mh-mhradiant-7.webp","/demo/mh-mhradiant-19.webp","/demo/mh-mhradiant-6.webp","/demo/mh-mhradiant-5.webp","/demo/mh-mhradiant-21.webp"]},
  json: require('./zl/zlxanhreuthanhlich.json'),
});
