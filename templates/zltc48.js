// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-48-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc48.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc48',
  name: 'Bản Tin Ngọt',
  group: 'toigian',
  desc: 'Bố cục kiểu tạp chí: ảnh tràn khung, chữ tiếng Anh in hoa, điểm nhấn đỏ, chữ Hỷ, lịch, đếm ngược và bản đồ',
  demo: {"cover":"/demo/mh-mhsleazy-23.webp","photos":["/demo/mh-mhsleazy-22.webp","/demo/mh-mhsleazy-24.webp","/demo/mh-mhsleazy-21.webp","/demo/mh-mhsleazy-25.webp","/demo/mh-mhsleazy-20.webp","/demo/mh-mhsleazy-26.webp","/demo/mh-mhsleazy-19.webp","/demo/mh-mhsleazy-27.webp","/demo/mh-mhsleazy-18.webp","/demo/mh-mhsleazy-28.webp","/demo/mh-mhsleazy-17.webp","/demo/mh-mhsleazy-29.webp","/demo/mh-mhsleazy-16.webp","/demo/mh-mhsleazy-30.webp","/demo/mh-mhsleazy-15.webp"]},
  json: require('./zl/zltc48.json'),
});
