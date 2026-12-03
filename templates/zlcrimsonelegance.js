// Mẫu dựng theo bố cục https://zenlove.me/template/crimson-elegance (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlcrimsonelegance.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlcrimsonelegance',
  name: 'Vang Đỏ',
  group: 'toigian',
  desc: 'Thiệp một trang trắng – đỏ rượu vang: bộ ba ảnh mở đầu, đếm ngược trên nền ảnh, hai thẻ lễ đỏ bo góc, lịch tháng và album xếp lớp',
  demo: {"cover":"/demo/mh-mhbustle-17.webp","photos":["/demo/mh-mhbustle-16.webp","/demo/mh-mhbustle-18.webp","/demo/mh-mhbustle-15.webp","/demo/mh-mhbustle-19.webp","/demo/mh-mhbustle-20.webp","/demo/mh-mhbustle-13.webp","/demo/mh-mhbustle-21.webp","/demo/mh-mhbustle-12.webp","/demo/mh-mhbustle-7.webp","/demo/mh-mhbustle-27.webp","/demo/mh-mhbustle-6.webp","/demo/mh-mhbustle-28.webp","/demo/mh-mhbustle-5.webp","/demo/mh-mhbustle-29.webp","/demo/mh-mhbustle-30.webp"]},
  json: require('./zl/zlcrimsonelegance.json'),
  css: `
.tpl-zlcrimsonelegance .zl-cd-c b{font-weight:400}.tpl-zlcrimsonelegance .zl-cd-c small{font-size:1em;margin-top:2px}
.tpl-zlcrimsonelegance .zl-cal-g .w:nth-child(7){color:#ffc300}
.tpl-zlcrimsonelegance .zl-cal-g .on{color:#7d1f2a}`,
});
