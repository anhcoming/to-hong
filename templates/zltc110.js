// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-110-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc110.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc110',
  name: 'Ngôi Sao Nhỏ',
  group: 'minhhoa',
  desc: 'Thiệp kem chữ viết tay nâu: ảnh xếp nghiêng như album dán, sao lấp lánh, phong bì, dòng thời gian các lễ, đếm ngược, bản đồ, xác nhận, mừng cưới và lưu bút',
  demo: {"cover":"/demo/mh-mhat01-16.webp","photos":["/demo/mh-mhat01-15.webp","/demo/mh-mhat01-17.webp","/demo/mh-mhat01-14.webp","/demo/mh-mhat01-18.webp","/demo/mh-mhat01-13.webp","/demo/mh-mhat01-12.webp","/demo/mh-mhat01-20.webp","/demo/mh-mhat01-11.webp","/demo/mh-mhat01-21.webp","/demo/mh-mhat01-10.webp","/demo/mh-mhat01-22.webp","/demo/mh-mhat01-9.webp","/demo/mh-mhat01-23.webp","/demo/mh-mhat01-24.webp","/demo/mh-mhat01-7.webp"]},
  json: require('./zl/zltc110.json'),
});
