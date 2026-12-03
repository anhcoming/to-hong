// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-126-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc126.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc126',
  name: 'Tân Hôn',
  group: 'toigian',
  desc: 'Thiệp trắng điểm đỏ rượu: ảnh bìa lớn, chữ Just Married trên ảnh, ảnh khung trắng xếp nghiêng, hai thẻ tiệc và lễ nền đỏ, album, xác nhận, mừng cưới và lưu bút',
  demo: {"cover":"/demo/songhy2-photo3.jpg","photos":["/demo/songhy2-photo2.jpg","/demo/songhy2-photo4.jpg","/demo/songhy2-photo1.jpg","/demo/songhy2-photo5.jpg","/demo/songhy2-photo6.jpg","/demo/songhy2-photo7.jpg","/demo/songhy2-photo8.jpg","/demo/songhy2-photo9.jpg"]},
  json: require('./zl/zltc126.json'),
});
