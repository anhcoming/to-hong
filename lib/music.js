// Nhạc mẫu cho thiệp trong public/music (danh sách: public/music/tracks.json): nhạc cưới phổ biến chủ web tự tải lên (đứng đầu)
// + bản thu phạm vi công cộng / CC0 từ Wikimedia Commons (xem public/music/LICENSES.md). Thiệp chưa chọn nhạc (và chưa tắt nhạc) tự dùng bản hợp với nhóm mẫu.
// Thêm bản mới: tải bản thu có giấy phép Public domain/CC0, chạy tools/music.sh để nén, rồi thêm một dòng vào TRACKS.
const TRACKS = require('../public/music/tracks.json');

// Nhạc mặc định của MỌI thiệp là "Ngày Đầu Tiên" (Đức Phúc) — không còn chia theo nhóm mẫu (mẫu / nhóm mới thêm sau cũng tự dùng bài này).
// Thiệp nào chủ thiệp đã tự chọn bài khác hoặc tắt nhạc thì giữ nguyên lựa chọn đó.
const DEFAULT_ID = 'ngay-dau-tien';
const byId = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
const file = (t) => `/music/${t.id}.mp3`;
const GROUPS = ['truyenthong', 'hoanggia', 'toigian', 'hoa', 'minhhoa', 'chatlieu']; // giữ byGroup cho trình sửa bản cũ còn trong bộ nhớ đệm

function defaultFor() {
  const t = byId[DEFAULT_ID] || TRACKS[0];
  return t ? file(t) : '';
}
// nhạc thiệp thật sự phát: bản đã chọn / tải lên; chưa có thì bản tự chọn theo mẫu; đã tắt nhạc thì không có
function effective(data, group) {
  if (data.music) return data.music;
  return data.musicOff ? '' : defaultFor(group);
}
function options() {
  const def = defaultFor();
  return { tracks: TRACKS.map((t) => ({ ...t, file: file(t) })), def, byGroup: Object.fromEntries(GROUPS.map((g) => [g, def])) };
}

module.exports = { TRACKS, defaultFor, effective, options };
