// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-35-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc35.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc35',
  name: 'Én Báo Hỷ',
  group: 'minhhoa',
  desc: 'Nền kem với chữ Hỷ đỏ, ảnh tròn, biển gỗ mời vào, khung vẽ tay, vệt cọ dưới tiêu đề và dòng thời gian các lễ',
  demo: {"cover":"/demo/longphung-9.jpg","photos":["/demo/longphung-8.jpg","/demo/longphung-10.jpg","/demo/longphung-7.jpg","/demo/longphung-6.jpg","/demo/longphung-5.jpg","/demo/longphung-4.jpg","/demo/longphung-3.jpg","/demo/longphung-2.jpg","/demo/longphung-1.jpg"]},
  json: require('./zl/zltc35.json'),
});
