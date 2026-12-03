// Mẫu dựng theo bố cục https://zenlove.me/template/son-duyen (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlsonduyen.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlsonduyen',
  name: 'Đỏ Son',
  group: 'truyenthong',
  desc: 'Thiệp một trang trắng – đỏ son: ảnh bìa tràn khung, lịch tháng tim đỏ, khối Two hearts ảnh viền trắng, hai thẻ lễ, ảnh polaroid xếp chéo và album nền đỏ',
  demo: {"cover":"/demo/longphung-5.jpg","photos":["/demo/longphung-4.jpg","/demo/longphung-6.jpg","/demo/longphung-3.jpg","/demo/longphung-7.jpg","/demo/longphung-2.jpg","/demo/longphung-8.jpg","/demo/longphung-1.jpg","/demo/longphung-9.jpg","/demo/longphung-10.jpg"]},
  json: require('./zl/zlsonduyen.json'),
  css: `
.tpl-zlsonduyen .zl-cal-g .on{color:#fff}`,
});
