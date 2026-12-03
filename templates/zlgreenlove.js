// Mẫu dựng theo bố cục https://zenlove.me/template/green-love (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlgreenlove.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlgreenlove',
  name: 'Thảo Nguyên',
  group: 'toigian',
  desc: 'Thiệp một trang trắng – xanh rêu: ảnh bìa tràn khung chữ Wedding, ô cha mẹ hai họ, hai thẻ lễ, album khối xanh và đếm ngược ô vuông',
  demo: {"cover":"/demo/mh-mhsleazy-11.webp","photos":["/demo/mh-mhsleazy-10.webp","/demo/mh-mhsleazy-12.webp","/demo/mh-mhsleazy-9.webp","/demo/mh-mhsleazy-13.webp","/demo/mh-mhsleazy-8.webp","/demo/mh-mhsleazy-7.webp","/demo/mh-mhsleazy-15.webp","/demo/mh-mhsleazy-6.webp","/demo/mh-mhsleazy-16.webp","/demo/mh-mhsleazy-5.webp","/demo/mh-mhsleazy-17.webp","/demo/mh-mhsleazy-18.webp","/demo/mh-mhsleazy-19.webp","/demo/mh-mhsleazy-20.webp","/demo/mh-mhsleazy-1.webp"]},
  json: require('./zl/zlgreenlove.json'),
  css: `
.tpl-zlgreenlove .zl-cd-c b{font-size:1em;font-weight:400}.tpl-zlgreenlove .zl-cd-c small{font-size:1em;margin-top:4px}`,
});
