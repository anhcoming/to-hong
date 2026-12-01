// Bộ dữ liệu "khó" để quét lỗi giao diện mọi mẫu thiệp (trang /kiem-tra, chỉ chạy trên máy hoặc tài khoản quản trị).
// Mẫu thường được dựng và soi bằng dữ liệu xem thử đẹp; khách thật nhập tên dài/ngắn, bỏ trống giờ, địa chỉ, bố mẹ,
// tải ảnh dọc/ngang khác tỉ lệ ảnh mẫu → lỗi chỉ lộ ra lúc dùng. Mỗi bộ dưới đây đè lên dữ liệu xem thử của mẫu.
const SETS = {
  // tên, bố mẹ, địa chỉ, nơi tổ chức đều dài; đủ 4 lễ
  dai: {
    name: 'Tên dài',
    apply(d) {
      Object.assign(d.groom, { name: 'Nguyễn Hoàng Minh Khôi', fullName: 'Nguyễn Hoàng Minh Khôi', father: 'Ông Nguyễn Hoàng Trọng Nghĩa', mother: 'Bà Trần Thị Phương Thảo', address: 'Số 128 ngõ 45 đường Nguyễn Văn Huyên, phường Nghĩa Đô, quận Cầu Giấy, Hà Nội' });
      Object.assign(d.bride, { name: 'Phạm Ngọc Phương Uyên', fullName: 'Phạm Ngọc Phương Uyên', father: 'Ông Phạm Văn Quang Trường', mother: 'Bà Lê Thị Thanh Hương', address: 'Thôn Đông Hạ, xã Quỳnh Hồng, huyện Quỳnh Phụ, tỉnh Thái Bình' });
      d.events = [
        { name: 'Lễ Ăn Hỏi', date: d.date, time: '08:30', place: 'Tư gia nhà gái — thôn Đông Hạ', address: 'Thôn Đông Hạ, xã Quỳnh Hồng, huyện Quỳnh Phụ, tỉnh Thái Bình', mapUrl: '' },
        { name: 'Lễ Vu Quy', date: d.date, time: '09:30', place: 'Tư gia nhà gái — thôn Đông Hạ', address: 'Thôn Đông Hạ, xã Quỳnh Hồng, huyện Quỳnh Phụ, tỉnh Thái Bình', mapUrl: '' },
        { name: 'Lễ Thành Hôn', date: d.date, time: '11:00', place: 'Tư gia nhà trai', address: 'Số 128 ngõ 45 đường Nguyễn Văn Huyên, phường Nghĩa Đô, quận Cầu Giấy, Hà Nội', mapUrl: '' },
        { name: 'Tiệc Cưới', date: d.date, time: '18:00', place: 'Trung tâm Hội nghị Tiệc cưới Hoàng Gia Palace — Sảnh Diamond', address: 'Số 1 đường Phạm Văn Đồng, phường Mai Dịch, quận Cầu Giấy, Hà Nội', mapUrl: '' },
      ];
      return d;
    },
  },
  // tên ngắn, thiếu giờ, thiếu nơi tổ chức / địa chỉ, không có bố mẹ, không có tài khoản mừng cưới
  thieu: {
    name: 'Thiếu thông tin',
    apply(d) {
      Object.assign(d.groom, { name: 'An', fullName: 'An', father: '', mother: '', address: '' });
      Object.assign(d.bride, { name: 'Vy', fullName: 'Vy', father: '', mother: '', address: '' });
      d.time = '';
      d.story = '';
      d.events = [{ name: 'Tiệc Cưới', date: d.date, time: '', place: '', address: '', mapUrl: '' }];
      d.gifts.groom = { bin: '', acc: '', holder: '', qr: '' };
      d.gifts.bride = { bin: '', acc: '', holder: '', qr: '' };
      return d;
    },
  },
  // giống thiệp thật của khách: tên viết thường, ảnh lẫn ngang / vuông / dọc khác tỉ lệ ảnh mẫu
  anh: {
    name: 'Ảnh khác tỉ lệ',
    apply(d) {
      Object.assign(d.groom, { name: 'Đức anh', fullName: 'Vũ Đức Anh' });
      Object.assign(d.bride, { name: 'Phạm Nga', fullName: 'Phạm Thị Nga' });
      const pool = ['/demo/kt-ngang.jpg', '/demo/kt-vuong.jpg', '/demo/dodam-1.jpg'];
      d.cover = '/demo/kt-ngang.jpg';
      d.photos = Array.from({ length: Math.max(6, (d.photos || []).length) }, (_, i) => pool[i % pool.length]);
      return d;
    },
  },
  // cực dài: tên 40 ký tự (giới hạn), bố mẹ 80, nơi tổ chức 120, địa chỉ 200, đủ 6 lễ, có lễ khác ngày, câu chuyện dài
  cuc: {
    name: 'Cực dài',
    apply(d) {
      const big = (s, n) => (s + ' ').repeat(Math.ceil(n / (s.length + 1))).slice(0, n).trim();
      Object.assign(d.groom, { name: 'Nguyễn Hoàng Minh Khôi Bảo Long Thiên Ân', fullName: big('Nguyễn Hoàng Minh Khôi Bảo Long', 80), father: big('Ông Nguyễn Hoàng Trọng Nghĩa Đức', 80), mother: big('Bà Trần Thị Phương Thảo Ngọc', 80), address: big('Số 128 ngõ 45 đường Nguyễn Văn Huyên phường Nghĩa Đô', 160) });
      Object.assign(d.bride, { name: 'Phạm Ngọc Phương Uyên Thanh Trúc Mỹ Linh', fullName: big('Phạm Ngọc Phương Uyên Thanh Trúc', 80), father: big('Ông Phạm Văn Quang Trường Sơn', 80), mother: big('Bà Lê Thị Thanh Hương Lan Anh', 80), address: big('Thôn Đông Hạ xã Quỳnh Hồng huyện Quỳnh Phụ tỉnh Thái Bình', 160) });
      const other = d.date ? (() => { const t = new Date(d.date + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); })() : '';
      const ev = (name, date, time) => ({ name, date, time, place: big('Trung tâm Hội nghị Tiệc cưới Hoàng Gia Palace Sảnh Diamond', 120), address: big('Số 1 đường Phạm Văn Đồng phường Mai Dịch quận Cầu Giấy Hà Nội', 200), mapUrl: '' });
      d.events = [ev('Lễ Ăn Hỏi', other, '08:30'), ev('Lễ Vu Quy', d.date, '09:30'), ev('Lễ Thành Hôn', d.date, '11:00'), ev('Lễ Rước Dâu', d.date, '12:00'), ev('Tiệc Cưới Nhà Trai', d.date, '17:00'), ev('Tiệc Cưới Nhà Gái', d.date, '18:30')];
      d.story = big('Chúng mình gặp nhau trong một buổi chiều mưa rất dài và rất đẹp.', 1500);
      d.inviteText = 'Trân trọng kính mời quý khách đến dự buổi tiệc chung vui cùng gia đình';
      return d;
    },
  },
  // không dấu + emoji (khách gõ trên máy không có bộ gõ tiếng Việt)
  khongdau: {
    name: 'Không dấu, emoji',
    apply(d) {
      Object.assign(d.groom, { name: 'Minh 💍', fullName: 'Nguyen Van Minh' });
      Object.assign(d.bride, { name: 'Lan 🌸', fullName: 'Tran Thi Lan' });
      d.events.forEach((e) => { e.name = e.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); });
      return d;
    },
  },
  // không có ảnh nào + một lễ
  khonganh: {
    name: 'Không ảnh, 1 lễ',
    apply(d) {
      d.cover = ''; d.photos = [];
      d.events = d.events.slice(-1);
      return d;
    },
  },
  // đủ 24 ảnh lẫn dọc / ngang / vuông
  du24: {
    name: '24 ảnh',
    apply(d) {
      const pool = ['/demo/kt-ngang.jpg', '/demo/kt-vuong.jpg', '/demo/dodam-1.jpg', '/demo/dodam-3.jpg'];
      d.cover = '/demo/kt-vuong.jpg';
      d.photos = Array.from({ length: 24 }, (_, i) => pool[i % pool.length]);
      return d;
    },
  },
  // tắt mọi khối tắt được
  tat: {
    name: 'Tắt mọi khối',
    apply(d) {
      Object.keys(d.show).forEach((k) => { d.show[k] = false; });
      return d;
    },
  },
  // bật mọi khối, kể cả trang phục, hỏi đáp, liên hệ (có dữ liệu)
  bat: {
    name: 'Bật mọi khối',
    apply(d) {
      Object.keys(d.show).forEach((k) => { d.show[k] = true; });
      d.dress = { colors: ['#b33a3a', '#f2e6d8', '#2f3b52', '#c9a227', '#ffffff'], note: 'Mong mọi người mặc tông đỏ – kem để ảnh chung thật đẹp nhé!' };
      d.qa = [{ q: 'Hai bạn quen nhau thế nào?', a: 'Qua một người bạn chung trong buổi sinh nhật.' }, { q: 'Ai tỏ tình trước?', a: 'Chú rể, sau ba tháng đắn đo.' }, { q: 'Có đỗ xe được không?', a: 'Có bãi xe miễn phí ngay cạnh sảnh.' }];
      d.groom.phone = '0912 345 678'; d.bride.phone = '0987 654 321';
      d.fx = 'sakura';
      return d;
    },
  },
};
module.exports = { SETS };
