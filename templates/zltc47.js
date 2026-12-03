// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-47-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltc47.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltc47',
  name: 'Vòm Kem Sữa',
  group: 'toigian',
  desc: 'Tông kem sữa, ảnh khung vòm và ảnh xếp so le kiểu album, số điện thoại hai bên, lịch, bản đồ và đếm ngược dọc',
  demo: {"cover":"/demo/toduyen-6.webp","photos":["/demo/toduyen-5.webp","/demo/toduyen-7.webp","/demo/toduyen-4.webp","/demo/toduyen-3.webp","/demo/toduyen-2.webp","/demo/toduyen-1.webp"]},
  json: require('./zl/zltc47.json'),
  // đếm ngược của bản gốc xếp dọc ở mép phải
  css: '.tpl-zltc47 .zl-cd{flex-direction:column;gap:6px}',
});
