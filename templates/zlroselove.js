// Mẫu dựng theo bố cục https://zenlove.me/template/rose-love (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlroselove.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlroselove',
  name: 'Hồng Trà',
  group: 'hoa',
  desc: 'Thiệp một trang trắng – hồng trà: ảnh bo vòm, ngày cưới xếp dọc, hai thẻ lễ hồng bo góc lệch, lịch âm dương và album xếp lớp',
  demo: {"cover":"/demo/mh-mhredflow-11.webp","photos":["/demo/mh-mhredflow-10.webp","/demo/mh-mhredflow-12.webp","/demo/mh-mhredflow-9.webp","/demo/mh-mhredflow-13.webp","/demo/mh-mhredflow-8.webp","/demo/mh-mhredflow-14.webp","/demo/mh-mhredflow-15.webp","/demo/mh-mhredflow-16.webp","/demo/mh-mhredflow-17.webp"]},
  json: require('./zl/zlroselove.json'),
  css: `
.tpl-zlroselove .zl-cal-g .w:nth-child(7){color:#c99a9a}`,
});
