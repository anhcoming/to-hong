// Giai đoạn 4 (docs/ke-hoach-ra-loi.md, 2.3): mỗi trường dữ liệu trên mỗi mẫu — đang hiện trên thiệp thì đổi giá trị
// phải đổi theo trên thiệp (không có chữ viết cứng trùng giá trị, không mẫu nào "đọc nhầm" trường khác).
// Dữ liệu thử: mỗi trường một giá trị riêng, không chuỗi nào nằm trong chuỗi khác → đếm được chính xác.
const assert = require('assert');
const r = require('../lib/render');
const cd = require('../lib/carddata');

const BASE = {
  'groom.name': 'Khôi Nguyên', 'groom.fullName': 'Trần Đức Thịnh', 'groom.father': 'Ông Lâm Văn Bách', 'groom.mother': 'Bà Đỗ Thị Cúc', 'groom.address': 'Xóm Đồi Thông, Lạng Sơn',
  'bride.name': 'Hải Yến', 'bride.fullName': 'Phan Thu Trang', 'bride.father': 'Ông Vương Đình Sơn', 'bride.mother': 'Bà Hà Thị Mận', 'bride.address': 'Phố Cầu Gỗ, Hội An',
  inviteText: 'Mời bạn ghé chung vui nhé', message: 'Lời nhắn riêng của hai đứa', story: 'Chuyện tình bắt đầu ở Đà Lạt mùa sương',
  'events.0.name': 'Lễ Ăn Hỏi', 'events.0.time': '08:15', 'events.0.place': 'Nhà văn hoá Bến Thủy', 'events.0.address': 'Số 3 đường Lê Lợi, Vinh',
  'events.1.name': 'Lễ Vu Quy', 'events.1.time': '09:45', 'events.1.place': 'Đình làng Kim Liên', 'events.1.address': 'Số 7 Phan Đình Phùng, Huế',
  'events.2.name': 'Tiệc Mừng Tân Hôn', 'events.2.time': '17:20', 'events.2.place': 'Nhà hàng Sen Hồng', 'events.2.address': 'Số 9 Trường Chinh, Đà Nẵng',
};
const MARK = {
  'groom.name': 'Quý Vĩnh', 'groom.fullName': 'Kha Minh Tuấn', 'groom.father': 'Ông Tạ Văn Gấm', 'groom.mother': 'Bà Lò Thị Ngát', 'groom.address': 'Bản Lác, Mai Châu',
  'bride.name': 'Diệp Chi', 'bride.fullName': 'Mạc Tú Linh', 'bride.father': 'Ông Giáp Văn Tề', 'bride.mother': 'Bà Ông Thị Nụ', 'bride.address': 'Ngõ Trạm, Hoàn Kiếm',
  inviteText: 'Rất mong được đón tiếp', message: 'Nhắn gửi mới toanh', story: 'Hai đứa quen nhau qua câu lạc bộ cờ vua',
  'events.0.name': 'Lễ Dạm Ngõ', 'events.0.time': '07:40', 'events.0.place': 'Hội quán Phúc Kiến', 'events.0.address': 'Số 46 Trần Phú, Hội An',
  'events.1.name': 'Lễ Rước Dâu', 'events.1.time': '10:25', 'events.1.place': 'Chùa Cầu Thượng', 'events.1.address': 'Số 12 Nguyễn Thái Học, Huế',
  'events.2.name': 'Tiệc Báo Hỷ', 'events.2.time': '19:05', 'events.2.place': 'Trung tâm Ánh Dương', 'events.2.address': 'Số 88 Hùng Vương, Đà Nẵng',
};
const setP = (o, k, v) => { const ks = k.split('.'); ks.slice(0, -1).forEach((x) => (o = o[x])); o[ks[ks.length - 1]] = v; };
const norm = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
// chữ khách nhìn thấy: bỏ <head>, script, style, thuộc tính
const text = (html) => norm(html.replace(/<head[\s\S]*?<\/head>/, '').replace(/<(script|style|template|noscript)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' '));
// các cách mẫu in một giá trị: bố mẹ có / không "Ông/Bà"; giờ "08:15" / "8:15" / "8 giờ 15" / "8h15"
function forms(k, v) {
  if (/\.time$/.test(k)) { const [h, m] = v.split(':'); return [v, `${+h}:${m}`, `${+h} giờ ${m}`, `${+h}h${m}`, `${h}h${m}`, `${h} giờ ${m}`].map(norm); }
  const f = [norm(v)]; const u = v.replace(/^(Ông|Bà)\s+/, ''); if (u !== v) f.push(norm(u));
  return f;
}
const shown = (t, k, v) => forms(k, v).some((x) => t.includes(x));

function dataFor(tpl) {
  const d = cd.normalize({ ...cd.sample(), ...tpl.demo });
  d.events = [0, 1, 2].map(() => ({ name: '', date: d.date, time: '', place: '', address: '', mapUrl: '' }));
  d.time = '17:20';
  Object.entries(BASE).forEach(([k, v]) => setP(d, k, v));
  d.show.dress = d.show.qa = d.show.contact = false;
  return d;
}
const render = (id, d) => text(r.renderCard({ slug: 'thu', template: id, palette: '', data: cd.normalize(JSON.parse(JSON.stringify(d))) }, { demo: true, guest: null, wishes: [] }));

const ids = Object.keys(r.templates);
const bad = [], hidden = {};
for (const id of ids) {
  const d0 = dataFor(r.templates[id]);
  const t0 = render(id, d0);
  for (const k of Object.keys(BASE)) {
    if (!shown(t0, k, BASE[k])) { (hidden[k] = hidden[k] || []).push(id); continue; }
    const d1 = JSON.parse(JSON.stringify(d0)); setP(d1, k, MARK[k]);
    if (k === 'events.2.time') d1.time = MARK[k]; // giờ tiệc = giờ cưới chính (hai ô luôn đi cùng)
    const t1 = render(id, d1);
    if (!shown(t1, k, MARK[k])) bad.push(`${id}: ${k} đang hiện "${BASE[k]}" nhưng đổi thành "${MARK[k]}" thì thiệp không đổi`);
    else if (forms(k, BASE[k]).some((x) => t1.includes(x)) && !/name$/.test(k)) bad.push(`${id}: ${k} đổi rồi nhưng thiệp vẫn còn giá trị cũ "${BASE[k]}" (chữ viết cứng / trường khác in nhầm)`);
  }
}
if (process.env.SHOW_HIDDEN) Object.entries(hidden).forEach(([k, l]) => console.log(`  ${k} không hiện trên ${l.length} mẫu: ${l.join(', ')}`));
assert.deepEqual(bad, [], '\n' + bad.join('\n'));
console.log(`✓ Sửa trường: ${ids.length} mẫu × ${Object.keys(BASE).length} trường — trường nào đang hiện thì đổi là thiệp đổi theo`);
