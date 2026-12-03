// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-101-premium (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc101p.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc101p',
  name: 'Bạch Đàn Xanh',
  group: 'hoa',
  desc: 'Thiệp trắng lá bạch đàn xanh: ảnh khung vòm cô dâu chú rể, album lưới, đếm ngược trên ảnh, hai thẻ lễ xanh nhạt, xác nhận, mừng cưới và lưu bút',
  demo: {"cover":"/demo/mh-mhnc11-20.webp","photos":["/demo/mh-mhnc11-19.webp","/demo/mh-mhnc11-21.webp","/demo/mh-mhnc11-18.webp","/demo/mh-mhnc11-23.webp","/demo/mh-mhnc11-16.webp","/demo/mh-mhnc11-24.webp","/demo/mh-mhnc11-15.webp","/demo/mh-mhnc11-25.webp","/demo/mh-mhnc11-14.webp","/demo/mh-mhnc11-26.webp","/demo/mh-mhnc11-13.webp","/demo/mh-mhnc11-27.webp","/demo/mh-mhnc11-12.webp","/demo/mh-mhnc11-28.webp","/demo/mh-mhnc11-11.webp"]},
  json: require('./zl/zltc101p.json'),
});
