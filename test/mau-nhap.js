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
    if (bo === 'dai') { // mọi lễ cùng ngày cưới: không còn ngày / thứ của bộ mẫu (cho phép hạn xác nhận = trước 7 ngày)
      const [Y, M, D] = data.date.split('-'), dl = new Date(Date.UTC(+Y, +M - 1, +D) - 7 * 864e5).toISOString().slice(0, 10).split('-');
      const okDate = new RegExp(`^(${D}|${dl[2]})[./\\-︱](${M}|${dl[1]})[./\\-︱]${Y}$|^${D}thg${M},?${Y}$`);
      const wdOk = ['chủ nhật', 'thứ hai', 'thứ ba', 'thứ tư', 'thứ năm', 'thứ sáu', 'thứ bảy'][new Date(data.date + 'T00:00:00Z').getUTCDay()];
      const dates = [...new Set((text.match(/\b\d{1,2}\s*[./\-︱]\s*\d{1,2}\s*[./\-︱]\s*\d{4}\b|\b\d{1,2}\s*thg\s*\d{1,2},?\s*\d{4}/g) || []).map((x) => x.replace(/\s+/g, '')))].filter((x) => !okDate.test(x));
      assert.deepEqual(dates, [], `${id} (dai): còn ngày của bộ mẫu ${dates.join(', ')}`);
      const num = { 2: 'hai', 3: 'ba', 4: 'tư', 5: 'năm', 6: 'sáu', 7: 'bảy' };
      const wds = [...new Set((text.match(/thứ\s+(hai|ba|tư|năm|sáu|bảy|[2-7])(?![\p{L}\d])/giu) || []).map((x) => x.toLowerCase().replace(/\s+/g, ' ').replace(/[2-7]$/, (n) => num[n])))].filter((x) => x !== wdOk);
      assert.deepEqual(wds, [], `${id} (dai): còn thứ của bộ mẫu ${wds.join(', ')}`);
    }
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
// tắt "Mừng cưới": không còn mã QR, nút / chữ mời gửi quà (lời chúc mừng cưới thì vẫn giữ)
for (const id of mhIds) {
  const data = cd.normalize({ ...cd.sample(), ...r.templates[id].demo }); data.show.gift = false;
  const h = r.renderCard({ slug: 'd', template: id, palette: '', data }, { demo: true, guest: null, wishes: [] }).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  const txt = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(!/vietqr|qr_only/.test(h), `${id}: tắt mừng cưới mà vẫn còn mã QR`);
  const left = (txt.match(/[^.!]{0,30}mừng cưới[^.!]{0,20}/gi) || []).filter((x) => !/lời chúc/i.test(x));
  assert.deepEqual(left, [], `${id}: tắt mừng cưới mà còn chữ ${left.join(' | ')}`);
}
console.log(`✓ Mẫu nhập: không lọt chữ / ngày / giờ / tên của bộ mẫu (${mhIds.length} mẫu)`);
