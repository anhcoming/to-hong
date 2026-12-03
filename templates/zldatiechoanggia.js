// Mẫu dựng theo bố cục https://zenlove.me/template/da-tiec-hoang-gia (chỉ lấy bố cục, màu, kiểu chữ và hiệu ứng;
// ảnh cưới là ảnh của thiệp, hoạ tiết tự vẽ, lời văn của Cưới Nha). Bố cục: templates/zl/zldatiechoanggia.json, máy dựng lib/zl.js.
module.exports = require('../lib/zl').template({
  id: 'zldatiechoanggia',
  name: 'Đêm Nhung',
  group: 'hoanggia',
  desc: 'Thiệp một trang nền nhung đỏ thẫm, chữ vàng kem: khung ảnh hoa văn, lễ thành hôn và tiệc cưới, đếm ngược, lịch trình và sổ lưu bút',
  demo: {"cover":"/demo/mh-mhna02-11.webp","photos":["/demo/mh-mhna02-12.webp","/demo/mh-mhna02-14.webp","/demo/mh-mhna02-16.webp","/demo/mh-mhna02-5.webp","/demo/mh-mhna02-17.webp","/demo/mh-mhna02-18.webp","/demo/mh-mhna02-20.webp","/demo/mh-mhna02-23.webp","/demo/mh-mhna02-24.webp"]},
  json: require('./zl/zldatiechoanggia.json'),
  css: `
.tpl-zldatiechoanggia .zl-obtn,.tpl-zldatiechoanggia .zl-form .btn,.tpl-zldatiechoanggia .zl-btn{color:#3a0808!important}
.tpl-zldatiechoanggia .zl-cd-c b{font-weight:400}.tpl-zldatiechoanggia .zl-cd-c small{font-size:1em;margin-top:2px}
.tpl-zldatiechoanggia .zl-cal-g .on{color:#3a0808}
.tpl-zldatiechoanggia .zl-form .choice{color:#ffdfaf}
.tpl-zldatiechoanggia .zl-wl .wish{background:rgba(255,223,175,.07);border:1px solid rgba(255,223,175,.18);color:#ffdfaf}
.tpl-zldatiechoanggia .zl-gift p{color:#ffdfaf}`,
});
