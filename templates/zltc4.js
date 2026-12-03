// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-4 (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc4.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc4',
  name: 'Phong Thư Hồng',
  group: 'toigian',
  desc: 'Mở bằng phong thư hồng, ảnh tràn khung từng trang, lời mời theo tên khách, câu chuyện tình yêu và sao lấp lánh',
  demo: {"cover":"/demo/tim-5.jpg","photos":["/demo/tim-4.jpg","/demo/tim-6.jpg","/demo/tim-3.jpg","/demo/tim-7.jpg","/demo/tim-2.jpg","/demo/tim-8.jpg","/demo/tim-1.jpg"]},
  json: require('./zl/zltc4.json'),
});
