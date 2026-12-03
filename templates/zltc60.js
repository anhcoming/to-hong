// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-60-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc60.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc60',
  name: 'Tim Son',
  group: 'toigian',
  desc: 'Thiệp nền trắng điểm tim đỏ son: ảnh bìa phủ mờ, dải chữ mời trên ảnh, lịch tháng, đếm ngược, bản đồ tiệc và sổ lưu bút',
  demo: {"cover":"/demo/mh-mhredflow-12.webp","photos":["/demo/mh-mhredflow-11.webp","/demo/mh-mhredflow-13.webp","/demo/mh-mhredflow-10.webp","/demo/mh-mhredflow-14.webp","/demo/mh-mhredflow-9.webp","/demo/mh-mhredflow-15.webp","/demo/mh-mhredflow-8.webp","/demo/mh-mhredflow-16.webp","/demo/mh-mhredflow-17.webp"]},
  json: require('./zl/zltc60.json'),
});
