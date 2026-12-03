// Mẫu dựng theo bố cục https://zenlove.me/template/thiep-cuoi-xanh-trend-19-pre (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltcxanhtrend19.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltcxanhtrend19',
  name: 'Ô Cửa Xanh',
  group: 'hoa',
  desc: 'Thiệp xanh lá dịu với vòm cổng trắng, hai hộp địa chỉ nhà trai – nhà gái, đếm ngược trên ảnh lớn và album ảnh dạng lưới',
  demo: {"cover":"/demo/mh-mhpasiona-5.webp","photos":["/demo/mh-mhpasiona-4.webp","/demo/mh-mhpasiona-6.webp","/demo/mh-mhpasiona-7.webp","/demo/mh-mhpasiona-8.webp","/demo/mh-mhpasiona-1.webp","/demo/mh-mhpasiona-9.webp","/demo/mh-mhpasiona-10.webp","/demo/mh-mhpasiona-11.webp","/demo/mh-mhpasiona-17.webp","/demo/mh-mhpasiona-18.webp"]},
  css: `
.tpl-zltcxanhtrend19 .zl-cd{flex-direction:column;gap:4px;text-shadow:0 1px 4px rgba(0,0,0,.45)}
.tpl-zltcxanhtrend19 .zl-cal{text-shadow:0 1px 4px rgba(0,0,0,.5)}
`,
  json: require('./zl/zltcxanhtrend19.json'),
});
