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
};
module.exports = { SETS };
