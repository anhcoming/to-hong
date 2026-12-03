// Mẫu dựng theo bố cục https://zenlove.me/template/thanh-lich-la-olive (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlthanhlichlaolive.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlthanhlichlaolive',
  name: 'Be Thanh Lịch',
  group: 'hoa',
  desc: 'Thiệp kem be thanh lịch với nhành lá ô liu: ảnh lồng khung giấy, khối thông tin lễ cưới và tiệc cưới, đếm ngược, lịch, bản đồ và mừng cưới',
  demo: {"cover":"/demo/mh-mhradiant-17.webp","photos":["/demo/mh-mhradiant-16.webp","/demo/mh-mhradiant-18.webp","/demo/mh-mhradiant-15.webp","/demo/mh-mhradiant-19.webp","/demo/mh-mhradiant-14.webp","/demo/mh-mhradiant-13.webp","/demo/mh-mhradiant-21.webp","/demo/mh-mhradiant-12.webp","/demo/mh-mhradiant-22.webp","/demo/mh-mhradiant-11.webp","/demo/mh-mhradiant-23.webp","/demo/mh-mhradiant-10.webp","/demo/mh-mhradiant-9.webp","/demo/mh-mhradiant-25.webp","/demo/mh-mhradiant-8.webp"]},
  json: require('./zl/zlthanhlichlaolive.json'),
});
