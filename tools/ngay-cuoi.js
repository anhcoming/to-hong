// Liệt kê ngày hoàng đạo trong một tháng dương lịch để viết bài "Ngày cưới đẹp tháng …" (docs/ke-hoach-seo.md).
// Chạy: node tools/ngay-cuoi.js 2027 1        (thêm --md để in sẵn dạng danh sách Markdown)
// Cách tính (lịch vạn niên phổ biến, CHƯA xét tuổi cô dâu chú rể):
//  - Ngày hoàng đạo: theo tháng âm và địa chi của ngày. Thanh Long khởi tại Tý (tháng 1, 7), Dần (2, 8), Thìn (3, 9),
//    Ngọ (4, 10), Thân (5, 11), Tuất (6, 12); đếm thuận 12 thần, hoàng đạo là Thanh Long, Minh Đường, Kim Quỹ, Kim Đường, Ngọc Đường, Tư Mệnh.
//  - Bỏ ngày Tam nương (3, 7, 13, 18, 22, 27 âm) và Nguyệt kỵ (5, 14, 23 âm).
const L = require('../lib/lunar');

const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const THAN = ['Thanh Long', 'Minh Đường', 'Thiên Hình', 'Chu Tước', 'Kim Quỹ', 'Kim Đường', 'Bạch Hổ', 'Ngọc Đường', 'Thiên Lao', 'Huyền Vũ', 'Tư Mệnh', 'Câu Trần'];
const HOANG_DAO = new Set(['Thanh Long', 'Minh Đường', 'Kim Quỹ', 'Kim Đường', 'Ngọc Đường', 'Tư Mệnh']);
const TAM_NUONG = [3, 7, 13, 18, 22, 27], NGUYET_KY = [5, 14, 23];
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

// thần của ngày: tháng âm m (1–12), chi của ngày
function thanOf(lunarMonth, chi) {
  const start = ((lunarMonth - 1) % 6) * 2; // tháng 1,7 → Tý(0); 2,8 → Dần(2); …
  return THAN[(CHI.indexOf(chi) - start + 12) % 12];
}

function month(year, mon) {
  const days = new Date(year, mon, 0).getDate(), out = [];
  for (let d = 1; d <= days; d++) {
    const l = L.solarToLunar(d, mon, year), cc = L.canChiDay(d, mon, year), chi = cc.split(' ')[1];
    const than = thanOf(l.month, chi), dow = new Date(Date.UTC(year, mon - 1, d)).getUTCDay();
    out.push({
      d, mon, year, thu: THU[dow], weekend: dow === 0 || dow === 6,
      lunarDay: l.day, lunarMonth: l.month, leap: !!l.leap, lunarYear: L.canChiYear(l.year), canChi: cc, than,
      hoangDao: HOANG_DAO.has(than), tamNuong: TAM_NUONG.includes(l.day), nguyetKy: NGUYET_KY.includes(l.day),
    });
  }
  return out;
}
const good = (x) => x.hoangDao && !x.tamNuong && !x.nguyetKy;
const p2 = (n) => String(n).padStart(2, '0');
const lunarStr = (x) => `${x.lunarDay}/${x.lunarMonth}${x.leap ? ' nhuận' : ''} âm lịch`;

if (require.main === module) {
  const [y, m] = process.argv.slice(2).map(Number), md = process.argv.includes('--md');
  if (!y || !m) { console.error('Dùng: node tools/ngay-cuoi.js <năm> <tháng> [--md]'); process.exit(1); }
  for (const x of month(y, m)) {
    if (md) { if (good(x)) console.log(`- **${x.thu}, ${p2(x.d)}/${p2(x.mon)}/${x.year}**${x.weekend ? ' (cuối tuần)' : ''}: ${lunarStr(x)}, ngày ${x.canChi}, hoàng đạo ${x.than}.`); continue; }
    console.log(`${p2(x.d)}/${p2(x.mon)} ${x.thu.padEnd(9)} ${lunarStr(x).padEnd(16)} ${x.canChi.padEnd(10)} ${x.than.padEnd(11)} ${good(x) ? 'TỐT' : x.hoangDao ? '(hoàng đạo nhưng ' + (x.tamNuong ? 'Tam nương' : 'Nguyệt kỵ') + ')' : ''}`);
  }
}
module.exports = { month, good, thanOf };
