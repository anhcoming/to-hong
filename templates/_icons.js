// Hình cho từng mốc lịch trình: chọn theo tên mốc (đón khách, làm lễ, bánh, nâng ly…), mỗi mẫu ghép loại mốc với bộ hình riêng.
// Mốc không khớp loại nào (hoặc mẫu không có hình cho loại đó) thì lấy lần lượt trong bộ hình, tránh trùng hình mốc ngay trên.
// Trước đây các mẫu gắn cứng 3 hình cho 3 mốc nên thiệp có nhiều mốc thì mốc thứ 4 trở đi trống.
const KINDS = [
  ['cake', /bánh/i],
  ['drink', /rượu|giao bôi|nâng ly|cụng ly|chúc mừng|từng bàn/i],
  ['music', /nhạc|văn nghệ|giao lưu|khiêu vũ|nhảy|hát|múa/i],
  ['end', /kết thúc|tiễn|cảm ơn|chào khách/i],
  ['feast', /khai tiệc|tiệc|dùng bữa|ăn uống|món/i],
  ['welcome', /đón khách|đón tiếp|rước dâu|đón dâu|chụp ảnh|quà|mừng cưới/i],
  ['vow', /thành hôn|vu quy|trao nhẫn|nghi thức|lễ/i],
];
const STRONG = ['cake', 'drink', 'music'];

// list: bộ hình của mẫu; map: { loại: hình }; evs: các mốc (có .name)
function pickIcons(evs, list, map) {
  let prev = '', nxt = 0;
  return evs.map((e) => {
    const k = KINDS.find(([, re]) => re.test(e.name || ''));
    let ic;
    if (k && map[k[0]]) {
      ic = map[k[0]];
      // bánh / rượu / nhạc: luôn đúng hình; loại chung chung (đón khách, làm lễ, tiệc, kết thúc) trùng mốc trên thì đổi hình kế
      if (ic === prev && !STRONG.includes(k[0]) && list.length > 1) ic = list[(list.indexOf(ic) + 1) % list.length];
    } else { ic = list[nxt++ % list.length]; if (ic === prev && list.length > 1) ic = list[nxt++ % list.length]; }
    prev = ic;
    return ic;
  });
}

module.exports = { pickIcons };
