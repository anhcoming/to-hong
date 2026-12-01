// Mẫu nhập (lib/mh.js): không để lọt chữ / ngày / giờ / tên của bộ mẫu gốc lên thiệp thật.
// Giai đoạn 3 của docs/ke-hoach-ra-loi.md — các lỗi kiểu "Timeline viết cứng 10:00 Đón khách…".
const assert = require('assert');
const mh = require('../lib/mh');
const r = require('../lib/render');
const cd = require('../lib/carddata');
const { SETS } = require('../lib/kiemtra');

const d = cd.sample(); // ngày 2026-12-20 (Chủ Nhật), giờ 18:00
const f = (t, ev = null) => mh.fixedDateTime(t, { d }, ev);
// chữ chỉ gồm ngày / giờ / thứ
assert.equal(f('CHỦ NHẬT  - 11:00'.normalize('NFD').normalize('NFC')), 'CHỦ NHẬT  - 18:00', 'thứ + giờ ngoài khối lễ → giờ cưới chính');
assert.equal(f('Vào Chủ Nhật - 11:45', 0), 'Vào Chủ Nhật - 08:00', 'trong khối lễ 1 → giờ lễ 1');
assert.equal(f('16:00 Thứ 6, ngày 18-12-2026', 0), '08:00 Chủ Nhật, ngày 20-12-2026', 'thứ viết số, ngày gạch ngang');
assert.equal(f('11 Giờ - 20.07.2026', 1), '10 Giờ - 20.12.2026', '"11 Giờ"');
assert.equal(f('18:00︱15︱06 ︱2025'), '18:00︱20︱12︱2026', 'dấu ︱');
assert.equal(f('01/01/2023 - 13/09/2025'), '', 'mốc chuyện tình nhiều ngày ngoài khối lễ: ẩn');
assert.equal(f('21/09/2026 Nhà Gái - 22/09/2026 Nhà Trai'), '', 'hai ngày ngoài khối lễ: ẩn');
// tên mục + giờ
assert.equal(f('KHAI TIỆC 18:30'), 'KHAI TIỆC 18:00', 'khai tiệc = giờ tiệc');
assert.equal(f('Lễ Vu Quy - 07:00'), 'Lễ Vu Quy - 08:00', 'tên lễ khớp → giờ lễ đó');
assert.equal(f('ĐÓN KHÁCH<br>17:30'), '', 'không có giờ đón khách → ẩn, không bịa');
// câu văn: không đụng
assert.equal(f('Hãy đến lúc 10:00'), undefined);
assert.equal(f('Trân trọng kính mời'), undefined);

// dựng thật: không còn tên "Gia Huy / Bảo Ngọc" (kể cả viết hoa), không còn đoạn giới thiệu mẫu khi chưa có câu chuyện
const mhIds = Object.values(r.templates).filter((t) => (t.layout || [])[0] === 'canvas').map((t) => t.id);
for (const id of mhIds) {
  const t = r.templates[id];
  for (const bo of ['dai', 'thieu']) {
    let data = cd.normalize({ ...cd.sample(), ...t.demo });
    data = cd.normalize(SETS[bo].apply(JSON.parse(JSON.stringify(data))));
    if (bo === 'dai') data.story = 'Câu chuyện thật của hai bạn.'; // câu chuyện xem thử của mẫu là dữ liệu xem thử, không phải chữ cứng
    const html = r.renderCard({ slug: 'd', template: id, palette: '', data }, { demo: true, guest: null, wishes: [] }).normalize('NFC');
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    assert.ok(!/gia huy|bảo ngọc/i.test(text), `${id} (${bo}): còn tên mẫu Gia Huy / Bảo Ngọc`);
    if (bo === 'thieu') {
      const times = [...new Set((text.match(/\b\d{1,2}\s*:\s*\d{2}\b/g) || []))];
      assert.deepEqual(times, [], `${id} (thiếu giờ): còn giờ viết cứng ${times.join(', ')}`);
    }
  }
}
// lời mời tự đặt thay vào chữ mẫu: là chữ của thiệp (mh-bd) → dài hơn chữ mẫu thì đẩy phần dưới, không đè nút
{
  let data = cd.normalize({ ...cd.sample(), ...r.templates.mhpasiona.demo });
  data = cd.normalize(SETS.cuc.apply(JSON.parse(JSON.stringify(data))));
  const html = r.renderCard({ slug: 'd', template: 'mhpasiona', palette: '', data }, { demo: true, guest: null, wishes: [] }).normalize('NFC');
  const m = /<div class="mh-t([^"]*)"[^>]*>TRÂN TRỌNG KÍNH MỜI QUÝ KHÁCH/.exec(html);
  assert.ok(m && /mh-bd/.test(m[1]), 'lời mời dài thay vào chữ mẫu phải có lớp mh-bd');
}
console.log(`✓ Mẫu nhập: không lọt chữ / ngày / giờ / tên của bộ mẫu (${mhIds.length} mẫu)`);
