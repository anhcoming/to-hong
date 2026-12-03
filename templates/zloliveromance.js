// Mẫu dựng theo bố cục https://zenlove.me/template/olive-romance (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zloliveromance.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zloliveromance',
  name: 'Lá Ô Liu',
  group: 'toigian',
  desc: 'Thiệp một trang trắng – xanh ô liu: ảnh bìa tràn khung, đếm ngược ô xanh, khối mời có hai ảnh, hai thẻ lễ, lịch âm dương và album xếp lớp',
  demo: {"cover":"/demo/mh-mhnc11-19.webp","photos":["/demo/mh-mhnc11-18.webp","/demo/mh-mhnc11-20.webp","/demo/mh-mhnc11-21.webp","/demo/mh-mhnc11-16.webp","/demo/mh-mhnc11-15.webp","/demo/mh-mhnc11-23.webp","/demo/mh-mhnc11-14.webp","/demo/mh-mhnc11-24.webp","/demo/mh-mhnc11-13.webp","/demo/mh-mhnc11-25.webp","/demo/mh-mhnc11-12.webp","/demo/mh-mhnc11-26.webp","/demo/mh-mhnc11-11.webp","/demo/mh-mhnc11-27.webp","/demo/mh-mhnc11-10.webp"]},
  json: require('./zl/zloliveromance.json'),
  css: `
.tpl-zloliveromance .zl-cd-c b{font-size:1em;font-weight:400}.tpl-zloliveromance .zl-cd-c small{font-size:1em;margin-top:4px}
.tpl-zloliveromance .zl-cal-g .w:nth-child(7){color:#5d733f}`,
});
