// Mẫu dựng theo bố cục https://zenlove.me/template/ngay-thanh-doi (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zlngaythanhdoi.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zlngaythanhdoi',
  name: 'Sổ Tay Cưới',
  group: 'minhhoa',
  desc: 'Thiệp một trang trắng chữ viết tay: ảnh bìa tối với hai nút sự kiện và mừng cưới, chuỗi ảnh bo góc, chú rể cô dâu trên nền ảnh mờ, album ghép, lịch tháng và thẻ sự kiện xám',
  demo: {"cover":"/demo/nau-5.jpg","photos":["/demo/nau-4.jpg","/demo/nau-6.jpg","/demo/nau-3.jpg","/demo/nau-7.jpg","/demo/nau-2.jpg","/demo/nau-8.jpg","/demo/nau-1.jpg"]},
  json: require('./zl/zlngaythanhdoi.json'),
  css: `
.tpl-zlngaythanhdoi .zl-cd-c b{font-size:1em;font-weight:400}.tpl-zlngaythanhdoi .zl-cd-c small{font-size:1em;margin-top:2px}
.tpl-zlngaythanhdoi .zl-cal-g .w:nth-child(7){color:#ff5757}`,
});
