// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-83-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc83.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc83',
  name: 'Xám Ghi',
  group: 'toigian',
  desc: 'Thiệp tông trắng xám kiểu tạp chí: cặp ảnh đầu trang, lịch trên ảnh, đếm ngược, lịch trình lễ, lời ngỏ, album lưới và mừng cưới',
  demo: {"cover":"/demo/mh-mhat01-14.webp","photos":["/demo/mh-mhat01-13.webp","/demo/mh-mhat01-15.webp","/demo/mh-mhat01-12.webp","/demo/mh-mhat01-16.webp","/demo/mh-mhat01-11.webp","/demo/mh-mhat01-17.webp","/demo/mh-mhat01-10.webp","/demo/mh-mhat01-18.webp","/demo/mh-mhat01-9.webp","/demo/mh-mhat01-20.webp","/demo/mh-mhat01-7.webp","/demo/mh-mhat01-21.webp","/demo/mh-mhat01-6.webp","/demo/mh-mhat01-22.webp","/demo/mh-mhat01-5.webp"]},
  json: require('./zl/zltc83.json'),
});
