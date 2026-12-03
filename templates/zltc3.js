// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-3 (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc3.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc3',
  name: 'Trang Nhật Ký',
  group: 'toigian',
  desc: 'Ảnh lớn kèm chữ viết tay nghiêng, trang nhật ký tình yêu, ngày cưới kẻ chỉ, dòng thời gian ba lễ và đếm ngược trên ảnh',
  demo: {"cover":"/demo/mh-mhtd03-12.webp","photos":["/demo/mh-mhtd03-11.webp","/demo/mh-mhtd03-13.webp","/demo/mh-mhtd03-10.webp","/demo/mh-mhtd03-14.webp","/demo/mh-mhtd03-15.webp","/demo/mh-mhtd03-16.webp","/demo/mh-mhtd03-18.webp","/demo/mh-mhtd03-19.webp","/demo/mh-mhtd03-20.webp","/demo/mh-mhtd03-21.webp","/demo/mh-mhtd03-22.webp","/demo/mh-mhtd03-1.webp","/demo/mh-mhtd03-23.webp","/demo/mh-mhtd03-24.webp"]},
  json: require('./zl/zltc3.json'),
});
