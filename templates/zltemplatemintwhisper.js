// Mẫu dựng theo bố cục https://zenlove.me/template/template-mint-whisper (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zltemplatemintwhisper.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zltemplatemintwhisper',
  name: 'Bạc Hà Dịu',
  group: 'toigian',
  desc: 'Thiệp trắng chữ xanh rêu nhẹ nhàng: ảnh bìa mờ dần, câu chuyện tình yêu, ngày cưới trong khung, địa điểm hai nhà và lịch trình trong ngày',
  demo: {"cover":"/demo/mh-mhat01-10.webp","photos":["/demo/mh-mhat01-9.webp","/demo/mh-mhat01-11.webp","/demo/mh-mhat01-12.webp","/demo/mh-mhat01-7.webp","/demo/mh-mhat01-13.webp","/demo/mh-mhat01-6.webp","/demo/mh-mhat01-14.webp","/demo/mh-mhat01-5.webp","/demo/mh-mhat01-15.webp","/demo/mh-mhat01-4.webp","/demo/mh-mhat01-16.webp","/demo/mh-mhat01-3.webp","/demo/mh-mhat01-17.webp","/demo/mh-mhat01-2.webp","/demo/mh-mhat01-18.webp"]},
  json: require('./zl/zltemplatemintwhisper.json'),
});
