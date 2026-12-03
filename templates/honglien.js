// Mẫu "Hồng Liên" — Song Hỷ đỏ son: bìa nửa đĩa đỏ với chữ 囍, ảnh vòm; các khối nội dung mở đầu bằng dải tiêu đề đỏ
// chạy hết bề ngang trên nền giấy trắng ngà. Màn mở thiệp: tấm thiệp đỏ có con dấu, bấm mở thì dấu vỡ và bung 囍 / tim.
// Bố cục & hiệu ứng dựng theo mẫu "Song Hỷ - Hồng Liên" (zenlove.me); hình (chữ Hỷ, biểu tượng lịch trình) tự vẽ bằng SVG,
// ảnh mẫu là ảnh có sẵn của Cưới Nha.
const { esc } = require('../lib/util');

const base = {
  '--font-title': "'Playfair Display','Times New Roman',serif",
  '--font-script': "'Cormorant Garamond','Times New Roman',serif",
  '--font-body': "Lora,'Times New Roman',serif",
};

const evList = (d) => d.events.filter((e) => e.name || e.place);

// chữ 囍 dựng bằng khối (không phụ thuộc font chữ Hán trên máy khách)
const HY = (cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><rect x="4" y="6" width="92" height="6"/><rect x="22" y="1" width="6" height="22"/><rect x="72" y="1" width="6" height="22"/><rect x="12" y="17" width="26" height="5"/><rect x="62" y="17" width="26" height="5"/><path d="M14 45h6l4 8h-6zM36 45h-6l-4 8h6zM64 45h6l4 8h-6zM86 45h-6l-4 8h6z"/><rect x="4" y="56" width="92" height="6"/></g><g fill="none" stroke="currentColor" stroke-width="5"><rect x="13.5" y="28.5" width="23" height="12"/><rect x="63.5" y="28.5" width="23" height="12"/><rect x="13.5" y="68.5" width="23" height="23"/><rect x="63.5" y="68.5" width="23" height="23"/></g></svg>`;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-10-9.3C.3 8.3 2.2 4 6.3 4c2.3 0 3.9 1.3 5.7 3.4C13.8 5.3 15.4 4 17.7 4 21.8 4 23.7 8.3 22 11.7 19.5 16.4 12 21 12 21z"/></svg>';
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z"/></svg>';

// biểu tượng nét mảnh cho lịch trình (tự vẽ), chọn theo tên mốc
const ICO = {
  guest: '<circle cx="9" cy="5" r="2.4"/><circle cx="16" cy="5.5" r="2.2"/><path d="M6 21v-7.5a3 3 0 0 1 6 0V21M8 21v-4M10 21v-4M13 21l1.2-8a2 2 0 0 1 3.6 0L19 21z"/>',
  photo: '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.4"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/>',
  ring: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M13 5.5l2-2.5 2 2.5-2 2z"/>',
  cake: '<path d="M4 20h16M5 20v-5h14v5M7 15v-4h10v4M9 11V8.5h6V11M12 8.5V6"/><path d="M12 3.2c.9.8.9 1.9 0 2.6-.9-.7-.9-1.8 0-2.6z"/>',
  cheers: '<path d="M6 3h5l-.6 5.5a2 2 0 0 1-3.8 0zM13 3h5l-.6 5.5a2 2 0 0 1-3.8 0zM8.5 10.5V20M15.5 10.5V20M6.5 20h4M13.5 20h4"/>',
  flower: '<circle cx="12" cy="7" r="2.2"/><circle cx="8.2" cy="9.6" r="2.2"/><circle cx="15.8" cy="9.6" r="2.2"/><circle cx="12" cy="11.4" r="1.5"/><path d="M12 13v8M12 17c-2-.2-3.4-1.2-4-3M12 17c2-.2 3.4-1.2 4-3"/>',
};
const icoFor = (name) => {
  const n = (name || '').normalize('NFC').toLowerCase();
  const k = /đón|khách mời|check/.test(n) && !/tiễn/.test(n) ? 'guest' : /ảnh|photo|chụp/.test(n) ? 'photo' : /bánh|cake/.test(n) ? 'cake'
    : /tiệc|nâng ly|khai/.test(n) ? 'cheers' : /tiễn|kết thúc|cảm ơn/.test(n) ? 'flower' : 'ring';
  return `<svg class="hl-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
};

const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const APPLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 7.5c-1.2-1.4-4.6-1.8-6 .8-1.6 3 .3 8.6 2.6 10.4 1.4 1.1 2.4.4 3.4.1 1 .3 2 1 3.4-.1 2.3-1.8 4.2-7.4 2.6-10.4-1.4-2.6-4.8-2.2-6-.8z"/><path d="M12 7.3c0-2 1.2-3.5 3-4"/></svg>';
const CHAIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M7 3h10v8H7zM6 11h12v3H6zM7 14l-1 7M17 14l1 7"/></svg>';

// khung đoạn văn mời / cảm ơn mặc định (lời của Cưới Nha) khi cặp đôi chưa viết lời nhắn
const INVITE_TEXT = 'Từ những ngày đầu bỡ ngỡ đến lúc nắm tay nhau thật chặt, chúng tôi đã cùng đi qua bao mùa thương.\n\nNay chúng tôi quyết định về chung một nhà. Thật vui nếu có quý vị cùng chung vui, chứng kiến và gửi lời chúc phúc trong ngày trọng đại này.';
const THANKS_TEXT = 'Cảm ơn quý vị đã dành thời gian đến chung vui cùng chúng tôi.\nSự hiện diện và lời chúc của quý vị là món quà quý giá nhất trên chặng đường mới của hai đứa.';

// dải tiêu đề đỏ chạy hết bề ngang thiệp
const T = (text) => `<div class="hl-bar"><h2>${esc(text)}</h2></div>`;
const paras = (s) => esc(s).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

module.exports = {
  id: 'honglien',
  name: 'Hồng Liên',
  group: 'truyenthong',
  badge: 'Mới',
  desc: 'Song Hỷ đỏ son: bìa nửa vầng đỏ với chữ Hỷ, ảnh vòm, dải tiêu đề đỏ và con dấu mở thiệp',
  fonts: 'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Playfair+Display:wght@400;500&family=Cormorant+Garamond:wght@400;500;600&family=Crimson+Pro:wght@400;500&display=swap',
  palettes: [
    { id: 'do-son', name: 'Đỏ son', swatch: ['#800000', '#fafafa'], vars: { ...base, '--page': '#ecebea', '--bg': '#fafafa', '--paper': '#fff', '--ink': '#1a1a1a', '--muted': '#999', '--accent': '#800000', '--accent-ink': '#fff', '--gold': '#d6a85a', '--line': '#d4d4d4', '--hl-cream': '#ffeed2', '--hl-on': '#fbeeea', '--hl-hy': '#ecd3cf', '--hl-body': '#4d4c4c', '--hl-op1': '#3d0000', '--hl-op2': '#160000', '--cal-hi': '#800001' } },
    { id: 'xanh-ngoc', name: 'Xanh ngọc', swatch: ['#0f4c4a', '#fafafa'], vars: { ...base, '--page': '#e8ecea', '--bg': '#fafafa', '--paper': '#fff', '--ink': '#1a1a1a', '--muted': '#97a09d', '--accent': '#0f4c4a', '--accent-ink': '#fff', '--gold': '#d6b46a', '--line': '#d2d8d6', '--hl-cream': '#f4ecd6', '--hl-on': '#eef6f3', '--hl-hy': '#c9e0da', '--hl-body': '#475250', '--hl-op1': '#0b3533', '--hl-op2': '#041514', '--cal-hi': '#0f4c4a' } },
  ],
  // xem thử như bản gốc: hai lễ có địa chỉ riêng (nhà trai, nhà gái), lịch trình nhiều mốc, trang phục ba màu
  demo: {
    cover: '/demo/songhy-2.jpg',
    photos: [1, 5, 3, 7, 8, 6].map((n) => `/demo/songhy-${n}.jpg`),
    events: [
      { name: 'Lễ Vu Quy', date: '2026-12-19', time: '10:00', place: 'Nhà Gái', address: '36 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', mapUrl: '' },
      { name: 'Lễ Thành Hôn', date: '2026-12-20', time: '09:30', place: 'Nhà Trai', address: '195 Hai Bà Trưng, Quận 3, TP. Hồ Chí Minh', mapUrl: '' },
      { name: 'Đón khách', date: '2026-12-20', time: '10:00', place: '', address: '', mapUrl: '' },
      { name: 'Làm lễ', date: '2026-12-20', time: '11:00', place: '', address: '', mapUrl: '' },
      { name: 'Khai tiệc', date: '2026-12-20', time: '12:00', place: '', address: '', mapUrl: '' },
      { name: 'Tiễn khách', date: '2026-12-20', time: '13:30', place: '', address: '', mapUrl: '' },
    ],
    show: { dress: true },
    dress: { colors: ['#d9cfbb', '#ffffff', '#7aa7db'], note: '' },
  },
  layout: ['invite', 'gallery', 'calendar', 'events', 'wishes', 'rsvp', 'gift', 'thanks'],

  // dải tiêu đề đỏ chạy hết bề ngang thiệp
  title: (text) => T(text),

  opener(ctx) {
    const burst = [[-120, -150, 'hy'], [110, -170, 'h'], [-60, -210, 's'], [150, -60, 'hy'], [-160, -40, 'h'], [70, -110, 's'], [-90, 40, 'hy'], [130, 60, 'h'], [-30, 120, 's'], [40, -240, 'hy'], [-180, 110, 's'], [180, 150, 'hy'], [0, 190, 'h'], [-140, -230, 's'], [100, 230, 'hy'], [-50, -80, 'h']];
    const fl = [[8, 13, 0, 14], [18, 17, 5, 10], [30, 11, 9, 12], [47, 15, 2, 16], [62, 12, 7, 11], [74, 16, 3, 13], [86, 12, 11, 15], [93, 18, 6, 9], [40, 10, 13, 14], [56, 14, 15, 18]];
    return `
<div class="opener hl-opener" id="opener" data-open-ms="1500">
  <div class="hl-ofl" aria-hidden="true">${fl.map(([x, s, dl, du]) => `<i style="left:${x}%;width:${s}px;height:${s}px;animation-delay:-${dl}s;animation-duration:${du}s">${HY()}</i>`).join('')}</div>
  <div class="hl-ocard">
    <span class="hl-odeco tl">${HY()}</span><span class="hl-odeco br">${HY()}</span>
    <div class="hl-otext">
      <h1 class="hl-onames"><span>${esc(ctx.g)}</span><span class="amp">&amp;</span><span>${esc(ctx.b)}</span></h1>
      <div class="hl-odiv"><i></i><span>❦</span><i></i></div>
      ${ctx.dparts ? `<p class="hl-odate">${+ctx.dparts.d} tháng ${+ctx.dparts.m}, ${ctx.dparts.y}</p>` : ''}
      <p class="hl-oinv">${ctx.guest ? 'Thân mời' : esc(ctx.d.inviteText || 'Trân trọng kính mời')}</p>
      <div class="hl-oguest"><h2>${ctx.guest ? esc(ctx.guest.name) : 'Bạn &amp; người thương'}</h2></div>
      <p class="hl-otxt">đến dự buổi tiệc chung vui cùng gia đình</p>
      <button class="hl-obtn" id="openBtn" type="button">Mở thiệp</button>
    </div>
  </div>
  <div class="hl-oseal" aria-hidden="true"><span class="ring"></span><span class="in">${HY()}</span></div>
  <div class="hl-burst" aria-hidden="true">${burst.map(([x, y, k], i) => `<i class="${k}" style="--x:${x}px;--y:${y}px;--d:${(i % 5) * 40}ms">${k === 'hy' ? HY() : k === 'h' ? HEART : STAR}</i>`).join('')}</div>
</div>`;
  },

  cover(ctx) {
    const { d } = ctx;
    const photo = d.cover || d.photos[0] || '';
    return `
<header class="hl-cover">
  <span class="hl-disc" aria-hidden="true"></span>
  <p class="hl-wel">Welcome to our wedding</p>
  <div class="hl-pair">
    <div><span class="lb">${esc(d.groom.rank || 'Chú rể')}</span><span class="nm">${esc(ctx.g)}</span></div>
    <span class="hl-chy">${HY()}</span>
    <div><span class="lb">${esc(d.bride.rank || 'Cô dâu')}</span><span class="nm">${esc(ctx.b)}</span></div>
  </div>
  <svg class="hl-arc" viewBox="0 0 240 60" aria-hidden="true"><defs><path id="hlArc" d="M52 60 Q120 4 188 60"/></defs><text><textPath href="#hlArc" startOffset="50%" text-anchor="middle">Love never fails</textPath></text></svg>
  <span class="hl-spk l">${STAR}</span><span class="hl-spk r">${STAR}</span>
  <div class="hl-arch">${photo ? `<img src="${esc(photo)}" alt="Ảnh cưới">` : ''}</div>
</header>`;
  },

  sections: {
    invite(ctx) {
      const { d, guest } = ctx;
      const fam = (x) => `<div class="hl-fam"><p class="k">Ông Bà</p>${x.father ? `<p class="n">${esc(x.father.replace(/^Ông\s+/i, ''))}</p>` : ''}${x.mother ? `<p class="n">${esc(x.mother.replace(/^Bà\s+/i, ''))}</p>` : ''}${x.address ? `<p class="a">${esc(x.address)}</p>` : ''}</div>`;
      const hasFam = d.groom.father || d.groom.mother || d.bride.father || d.bride.mother;
      const lead = d.lead ? esc(d.lead).replace(/\n/g, '<br>') : 'Trân trọng báo tin<br>lễ thành hôn của con chúng tôi.';
      return `
  <section class="sec hl-sec hl-invite reveal">
    ${T(d.inviteText || 'Trân trọng kính mời')}
    <p class="hl-guest">${guest ? esc(guest.name) : 'Quý Khách'}</p>
    <div class="hl-msg">${paras(d.message || INVITE_TEXT)}</div>
  </section>
  <section class="sec hl-sec hl-news reveal">
    ${T('Trân trọng báo tin')}
    ${hasFam ? `<div class="hl-fams">${fam(d.groom)}${fam(d.bride)}</div>` : ''}
    <p class="hl-lead">${lead}</p>
    <div class="hl-full">
      <p class="nm">${esc(d.groom.fullName || d.groom.name)}</p><p class="rk">${esc(d.groom.rank || 'Chú rể')}</p>
      <p class="amp">&amp;</p>
      <p class="nm">${esc(d.bride.fullName || d.bride.name)}</p><p class="rk">${esc(d.bride.rank || 'Cô dâu')}</p>
    </div>
  </section>`;
    },

    // lưới 3 cột, hiện 2 hàng; "Xem thêm" mở hết
    gallery(ctx) {
      const ph = ctx.d.photos;
      if (!ctx.d.show.gallery || !ph.length) return '';
      const more = ph.length > 6;
      return `
  <section class="sec hl-sec hl-album reveal">
    ${T('Album cưới')}
    <div class="hl-gwrap${more ? ' is-cut' : ''}">
      <div class="hl-grid">${ph.map((u, i) => `<button class="ph" data-i="${i}" aria-label="Xem ảnh ${i + 1}"><img loading="lazy" src="${esc(u)}" alt=""></button>`).join('')}</div>
    </div>
    ${more ? `<button class="hl-more" type="button" onclick="this.previousElementSibling.classList.remove('is-cut');this.remove()">Xem thêm <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>` : ''}
  </section>`;
    },

    // từng lễ (giờ | thứ - ngày - tháng | năm | âm lịch), rồi lịch tháng + đếm ngược
    calendar(ctx, opts, h) {
      const { d, dparts: p } = ctx;
      const evs = evList(d).filter((e) => e.date && e.place);
      const one = (e) => {
        const q = h.parts(e.date);
        return `<div class="hl-ev">
        <h3>${esc(e.name)}</h3>
        ${e.time ? `<p class="t">${esc(e.time)}</p>` : ''}
        <div class="row"><span>${esc(h.weekday(e.date))}</span><b>${+q.d}</b><span>Tháng ${+q.m}</span></div>
        <p class="y">${q.y}</p>
        <p class="lu">(${esc(h.lunarText(e.date).replace(/^(Nhằm|Tức) /i, 'Tức '))})</p>
      </div>`;
      };
      const u = (k, l) => `<span class="hl-cdu"><small>${l}</small><b data-cd="${k}">0</b></span>`;
      if (!evs.length && !p) return '';
      return `
  <section class="sec hl-sec hl-cal reveal">
    ${T('Thông tin lễ cưới')}
    ${evs.map(one).join('<hr class="hl-hr">')}
    ${p && d.show.calendar ? `
    <div class="hl-month">
      <p class="hl-mdate">${p.d}.${p.m}.${p.y}</p>
      <p class="hl-mwd">${esc(ctx.weekday.replace(/^Thứ /, 'Thứ ').replace('Chủ Nhật', 'Chủ nhật'))}${ctx.time ? `, ${esc(ctx.time)}` : ''}</p>
      <hr class="hl-hr">
      ${h.calGrid(ctx, '')}
      <hr class="hl-hr">
    </div>` : ''}
    ${p && d.show.countdown ? `
    <div class="hl-cd" role="timer">${u('d', 'Ngày')}<i>:</i>${u('h', 'Giờ')}<i>:</i>${u('m', 'Phút')}<i>:</i>${u('s', 'Giây')}</div>
    <p class="hl-cdt">Còn <b data-cd="d">0</b> ngày nữa là đến lễ cưới của ${esc(ctx.g)}, ${esc(ctx.b)}.</p>` : ''}
  </section>`;
    },

    // địa điểm từng nơi (bản đồ + Google / Apple Maps), rồi lịch trình hai bên một trục dọc
    events(ctx) {
      const evs = evList(ctx.d);
      const places = evs.filter((e) => e.address);
      const times = evs.filter((e) => e.time && (!e.date || e.date === ctx.date)); // lịch trình trong ngày cưới
      const venue = (e) => {
        const q = encodeURIComponent(e.address);
        return `<div class="hl-venue">
        <h3>${esc(e.place || e.name)}</h3>
        <p class="a">${esc(e.address)}</p>
        <div class="hl-map"><iframe loading="lazy" title="Bản đồ ${esc(e.place || e.name)}" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${q}&amp;output=embed"></iframe></div>
        <div class="hl-mapbtn"><a target="_blank" rel="noopener" href="${esc(e.mapUrl || `https://www.google.com/maps/search/?api=1&query=${q}`)}">${PIN}Google Map</a><a target="_blank" rel="noopener" href="https://maps.apple.com/?q=${q}">${APPLE}Apple Map</a></div>
      </div>`;
      };
      return `
  ${places.length ? `<section class="sec hl-sec hl-places reveal">
    ${T('Địa điểm tổ chức')}
    ${places.map(venue).join('')}
  </section>` : ''}
  ${times.length > 1 ? `<section class="sec hl-sec hl-tl reveal">
    ${T('Lịch trình ngày cưới')}
    <ol class="hl-line">${times.map((e, i) => `<li class="${i % 2 ? 'l' : 'r'}"><span class="hl-tk"></span>${icoFor(e.name)}<div><p class="t">${esc(e.time)}</p><p class="n">${esc(e.name)}</p></div></li>`).join('')}</ol>
  </section>` : ''}`;
    },

    // lời chúc dạng thẻ; "Viết lời chúc" mở hộp thoại có #wishForm
    wishes(ctx, opts) {
      if (!ctx.d.show.wishes) return '';
      const list = opts.wishes || [];
      return `
  <section class="sec hl-sec hl-wishes reveal">
    ${T('Sổ lưu bút')}
    <div class="wish-list" id="wishList">${list.map((w) => `<div class="wish"><b>${esc(w.name)}</b><p>${esc(w.message)}</p></div>`).join('')}</div>
    <div class="hl-wbtn"><button class="hl-btn" type="button" onclick="document.getElementById('hlWish').showModal()">Viết lời chúc</button></div>
    <dialog class="hl-dlg" id="hlWish"><button class="hl-x" type="button" aria-label="Đóng" onclick="this.closest('dialog').close()">×</button>
      <h3>Gửi lời chúc</h3>
      <form class="form" id="wishForm">
        <label>Tên<input name="name" required maxlength="60" value="${ctx.guest ? esc(ctx.guest.name) : ''}"></label>
        <label>Lời chúc<textarea name="message" required maxlength="500" rows="4" placeholder="Chúc hai bạn trăm năm hạnh phúc!"></textarea></label>
        <button class="btn block" type="submit">Gửi lời chúc</button>
        <p class="form-msg" role="status"></p>
      </form>
    </dialog>
  </section>`;
    },

    rsvp(ctx, opts, h) {
      if (!ctx.d.show.rsvp) return '';
      return `
  <section class="sec hl-sec hl-rsvp reveal">
    ${T('Xác nhận tham dự')}
    <p class="hl-p">Quý khách có thể gửi thông tin tham dự<br>để cô dâu chú rể chuẩn bị chu đáo hơn.</p>
    <button class="hl-btn hl-rbtn" type="button" onclick="document.getElementById('hlRsvp').showModal()">${CHAIR}Xác nhận tham dự</button>
    <dialog class="hl-dlg" id="hlRsvp"><button class="hl-x" type="button" aria-label="Đóng" onclick="this.closest('dialog').close()">×</button>${h.rsvp(ctx).replace('sec s-rsvp reveal', 's-rsvp')}</dialog>
  </section>`;
    },

    // hai thẻ Nhà trai / Nhà gái chuyển qua lại
    gift(ctx, opts, h) {
      const { d } = ctx;
      if (!d.show.gift) return '';
      const gr = h.giftCard(ctx, d.gifts.groom, 'groom'), br = h.giftCard(ctx, d.gifts.bride, 'bride');
      if (!gr && !br) return '';
      const tabs = gr && br;
      return `
  <section class="sec hl-sec hl-gift reveal">
    ${T('Thông tin mừng cưới')}
    <p class="hl-p">Nếu không thể tham dự,<br>quý vị có thể gửi lời chúc qua thông tin bên dưới.<br>Gia đình xin chân thành cảm ơn.</p>
    ${tabs ? `<div class="hl-tabs" role="tablist"><button type="button" class="on" data-t="0">Nhà trai</button><button type="button" data-t="1">Nhà gái</button></div>` : ''}
    <div class="hl-panes gifts">${gr ? `<div class="hl-pane on">${gr}</div>` : ''}${br ? `<div class="hl-pane${gr ? '' : ' on'}">${br}</div>` : ''}</div>
    ${tabs ? `<script>(function(){var s=document.currentScript.parentNode,b=s.querySelectorAll('.hl-tabs button'),p=s.querySelectorAll('.hl-pane');[].forEach.call(b,function(x,i){x.onclick=function(){[].forEach.call(b,function(y,j){y.classList.toggle('on',i===j)});[].forEach.call(p,function(y,j){y.classList.toggle('on',i===j)})}})})()</script>` : ''}
  </section>`;
    },

    thanks(ctx) {
      const ph = ctx.d.photos;
      const photo = ph[ph.length - 1] || ctx.d.cover || '';
      return `
  <section class="hl-thanks">
    ${photo ? `<img src="${esc(photo)}" alt="">` : ''}
    <div class="hl-tbox reveal">${esc(THANKS_TEXT).replace(/\n/g, '<br>')}</div>
  </section>`;
    },
  },

  css: `
.tpl-honglien{background:var(--page)}
.tpl-honglien .card{max-width:430px;background:var(--bg);color:var(--ink);font-family:var(--font-body)}
/* ---------- màn mở thiệp ---------- */
.tpl-honglien .hl-opener{background:radial-gradient(120% 80% at 50% 40%,var(--hl-op1),var(--hl-op2));overflow:hidden;cursor:pointer;font-family:var(--font-body)}
.tpl-honglien .hl-ofl{position:absolute;inset:0;pointer-events:none}
.tpl-honglien .hl-ofl i{position:absolute;bottom:-30px;color:var(--gold);opacity:0;animation:hlFloat 12s linear infinite}
.tpl-honglien .hl-ofl svg,.tpl-honglien .hl-burst svg,.tpl-honglien .hl-odeco svg,.tpl-honglien .hl-oseal svg{display:block;width:100%;height:100%}
@keyframes hlFloat{0%{transform:translateY(0) rotate(0);opacity:0}12%{opacity:.55}100%{transform:translateY(-105vh) rotate(25deg);opacity:0}}
.tpl-honglien .hl-ocard{position:relative;width:min(310px,calc(100vw - 64px));min-height:480px;border-radius:8px;background:var(--accent);border:1px solid rgba(255,238,210,.15);box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden;color:var(--hl-cream);text-align:center;transition:transform .7s ease .55s,opacity .7s ease .55s}
.tpl-honglien .hl-odeco{position:absolute;width:300px;height:300px;color:#fff;opacity:.15;transform:rotate(30deg);pointer-events:none}
.tpl-honglien .hl-odeco.tl{left:-165px;top:-105px}
.tpl-honglien .hl-odeco.br{right:-195px;bottom:-200px}
.tpl-honglien .hl-otext{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;padding:112px 24px 32px}
.tpl-honglien .hl-onames{margin:0;display:flex;flex-direction:column;font-family:var(--font-script);font-weight:500;font-size:26px;line-height:30px}
.tpl-honglien .hl-onames .amp{font-family:var(--font-body);font-size:15px;line-height:15px}
.tpl-honglien .hl-odiv{display:flex;align-items:center;gap:10px;margin:8px 0 10px}
.tpl-honglien .hl-odiv i{width:30px;height:1px;background:linear-gradient(to right,transparent,var(--hl-cream))}
.tpl-honglien .hl-odiv i+span+i{background:linear-gradient(to left,transparent,var(--hl-cream))}
.tpl-honglien .hl-odiv span{font-size:10px;opacity:.7}
.tpl-honglien .hl-odate{margin:0 0 14px;font-size:15px}
.tpl-honglien .hl-oinv{margin:0;font-size:16px;line-height:24px}
.tpl-honglien .hl-oguest{margin:8px 0 7px;padding:7px 16px;border-radius:12px;background:rgba(0,0,0,.12)}
.tpl-honglien .hl-oguest h2{margin:0;font-size:16px;font-weight:600;line-height:18px}
.tpl-honglien .hl-otxt{margin:0;font-size:14px;line-height:19px;max-width:231px}
.tpl-honglien .hl-obtn{margin-top:16px;padding:8px 30px;border:0;border-radius:999px;background:var(--hl-cream);color:var(--accent);font:600 17px/22px var(--font-body);box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer}
.tpl-honglien .hl-oseal{position:absolute;left:50%;top:calc(50% - 240px + 49px);width:57px;height:57px;z-index:3;transform:translate(-50%,-50%);animation:hlPulse 2s ease-in-out infinite;pointer-events:none}
.tpl-honglien .hl-oseal .in{position:absolute;inset:0;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fffaf0,#efe3cc 55%,#cdb894);box-shadow:0 0 0 3px rgba(255,238,210,.18),0 6px 18px rgba(0,0,0,.35);color:var(--accent)}
.tpl-honglien .hl-oseal .in svg{width:33px;height:33px;opacity:.9}
.tpl-honglien .hl-oseal .ring{position:absolute;left:50%;top:50%;width:57px;height:57px;border-radius:50%;border:2px solid var(--hl-cream);opacity:0;transform:translate(-50%,-50%)}
@keyframes hlPulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.04)}}
@keyframes hlBreak{0%{transform:translate(-50%,-50%) scale(1) rotate(0);opacity:1}60%{transform:translate(-50%,-50%) scale(1.18) rotate(15deg);opacity:1;filter:brightness(1.2)}100%{transform:translate(-50%,-50%) scale(0) rotate(15deg);opacity:0;filter:brightness(2)}}
@keyframes hlRing{0%{transform:translate(-50%,-50%) scale(.8);opacity:.8}100%{transform:translate(-50%,-50%) scale(2.5);opacity:0}}
.tpl-honglien .hl-burst{position:absolute;left:50%;top:calc(50% - 240px + 160px);width:0;height:0;z-index:4;pointer-events:none}
.tpl-honglien .hl-burst i{position:absolute;left:-11px;top:-11px;width:22px;height:22px;color:var(--gold);opacity:0}
.tpl-honglien .hl-burst i.h{color:#ff8fa0}
.tpl-honglien .hl-burst i.s{width:13px;height:13px;color:#ffd98a}
@keyframes hlBurst{0%{transform:translate(0,0) scale(.3);opacity:0}15%{opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1) rotate(30deg);opacity:0}}
.tpl-honglien .hl-opener.opening .hl-oseal{animation:hlBreak .8s ease forwards}
.tpl-honglien .hl-opener.opening .hl-oseal .ring{animation:hlRing .8s ease-out forwards}
.tpl-honglien .hl-opener.opening .hl-burst i{animation:hlBurst 1.3s cubic-bezier(.2,.7,.3,1) var(--d) forwards}
.tpl-honglien .hl-opener.opening .hl-ocard{transform:scale(.96);opacity:.0}

/* ---------- bìa ---------- */
.tpl-honglien .hl-cover{position:relative;height:570px;overflow:hidden;text-align:center;color:var(--hl-on)}
.tpl-honglien .hl-disc{position:absolute;left:50%;top:0;width:130%;aspect-ratio:1;border-radius:50%;background:var(--accent);transform:translate(-50%,-50%)}
.tpl-honglien .hl-wel{position:relative;margin:0;padding-top:31px;font:400 11px/16.5px var(--font-script);letter-spacing:.35em;text-transform:uppercase}
.tpl-honglien .hl-pair{position:relative;display:grid;grid-template-columns:1fr 49px 1fr;align-items:end;gap:14px;margin:12px 22px 0}
.tpl-honglien .hl-pair div{display:flex;flex-direction:column;align-items:center}
.tpl-honglien .hl-pair .lb{font:400 11px/14.3px 'Avenir Next','Helvetica Neue',Arial,sans-serif;margin-bottom:4px}
.tpl-honglien .hl-pair .nm{font:400 20px/25px var(--font-title);text-transform:uppercase;white-space:nowrap}
.tpl-honglien .hl-chy{width:49px;height:49px;color:var(--hl-hy)}
.tpl-honglien .hl-chy svg{display:block;width:100%;height:100%}
.tpl-honglien .hl-arc{position:absolute;left:50%;top:104px;width:240px;margin-left:-120px;overflow:visible}
.tpl-honglien .hl-arc text{font:400 12.5px var(--font-script);letter-spacing:3.08px;text-transform:uppercase;fill:var(--hl-on)}
.tpl-honglien .hl-spk{position:absolute;top:166px;width:9px;height:9px;color:var(--hl-on)}
.tpl-honglien .hl-spk svg{display:block;width:100%;height:100%}
.tpl-honglien .hl-spk.l{left:calc(50% - 96px)}
.tpl-honglien .hl-spk.r{left:calc(50% + 87px)}
.tpl-honglien .hl-arch{position:absolute;left:50%;top:156px;width:223px;height:376px;margin-left:-111.5px;border-radius:9999px 9999px 0 0;background:#d9d9d9;overflow:hidden}
.tpl-honglien .hl-arch img{width:100%;height:100%;object-fit:cover}

/* ---------- khối nội dung & dải tiêu đề ---------- */
.tpl-honglien .hl-sec{padding:30px 0}
.tpl-honglien .hl-bar{position:relative;display:flex;justify-content:center;margin:0 0 20px}
.tpl-honglien .hl-bar::before{content:"";position:absolute;left:0;right:0;top:0;height:46px;background:var(--cal-hi);z-index:0}
.tpl-honglien .hl-bar h2{position:relative;margin:0;padding:9px 0;font:400 18px/28px var(--font-body);color:var(--accent-ink)}
.tpl-honglien .hl-p{margin:0 auto;padding:0 32px;font-size:14px;line-height:25px;color:var(--hl-body)}
.tpl-honglien .hl-guest{display:inline-block;margin:0;min-width:187px;padding-bottom:4px;border-bottom:1px dotted #999;font-size:18px;line-height:25px}
.tpl-honglien .hl-msg{padding:22px 32px 0;font-size:14px;line-height:25px;color:var(--hl-body)}
.tpl-honglien .hl-msg p{margin:0 0 25px}
.tpl-honglien .hl-msg p:last-child{margin:0}
.tpl-honglien .hl-fams{display:grid;grid-template-columns:1fr 1fr;margin:4px 32px 0;text-align:center}
.tpl-honglien .hl-fam{padding:0 6px}
.tpl-honglien .hl-fam+.hl-fam{border-left:1px solid var(--line)}
.tpl-honglien .hl-fam p{margin:0}
.tpl-honglien .hl-fam .k{font-size:14px;line-height:22px;color:var(--muted);margin-bottom:6px}
.tpl-honglien .hl-fam .n{font-size:13px;line-height:19.5px;font-weight:700;margin-bottom:6px}
.tpl-honglien .hl-fam .a{font-size:12px;line-height:18px;color:var(--muted)}
.tpl-honglien .hl-lead{margin:40px 49px 0;font-size:12px;line-height:19.2px;letter-spacing:1.7px;text-transform:uppercase;color:var(--hl-body)}
.tpl-honglien .hl-full{margin-top:24px}
.tpl-honglien .hl-full p{margin:0}
.tpl-honglien .hl-full .nm{font:400 35px/52.5px 'Qalogre Regular',var(--font-title);color:#000}
.tpl-honglien .hl-full .rk{font-size:11px;line-height:16.5px;letter-spacing:1.45px;text-transform:uppercase;color:var(--muted)}
.tpl-honglien .hl-full .amp{margin:16px 0 10px;font-size:20px;line-height:20px;color:var(--hl-body)}

/* album */
.tpl-honglien .hl-gwrap{position:relative;padding:0 20px}
.tpl-honglien .hl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tpl-honglien .hl-grid .ph,.tpl-honglien .hl-grid .ph:nth-child(3n+1){grid-column:auto;display:block;aspect-ratio:106/172;padding:0;border:0;border-radius:4px;overflow:hidden;background:rgba(64,64,64,.16);cursor:zoom-in}
.tpl-honglien .hl-grid img{width:100%;height:100%;object-fit:cover}
.tpl-honglien .hl-gwrap.is-cut .hl-grid .ph:nth-child(n+7){display:none}
.tpl-honglien .hl-gwrap.is-cut::after{content:"";position:absolute;left:0;right:0;bottom:0;height:100px;background:linear-gradient(0deg,var(--bg),transparent);pointer-events:none}
.tpl-honglien .hl-more{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:8px 16px;border:0;background:none;font:400 14px/21px var(--font-body);color:var(--hl-body);cursor:pointer}

/* lễ + lịch */
.tpl-honglien .hl-ev{padding:8px 0}
.tpl-honglien .hl-ev h3{margin:0;font-size:14px;font-weight:400;letter-spacing:1.4px;text-transform:uppercase;color:var(--hl-body)}
.tpl-honglien .hl-ev .t{margin:22px 0 10px;font-size:16px;line-height:22.4px;letter-spacing:.96px}
.tpl-honglien .hl-ev .row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;max-width:300px;margin:0 auto}
.tpl-honglien .hl-ev .row span{font-size:13px;letter-spacing:1.3px;text-transform:uppercase;color:var(--hl-body)}
.tpl-honglien .hl-ev .row span:first-child{text-align:right;padding-right:16px}
.tpl-honglien .hl-ev .row span:last-child{text-align:left;padding-left:16px}
.tpl-honglien .hl-ev .row b{min-width:72px;padding:0 14px;border-left:1px solid var(--line);border-right:1px solid var(--line);font-size:56px;line-height:56px;font-weight:400;letter-spacing:2.24px}
.tpl-honglien .hl-ev .y{margin:14px 0 0;font-size:13px;line-height:19.5px;letter-spacing:1.04px;color:var(--muted)}
.tpl-honglien .hl-ev .lu{margin:18px 0 0;font-size:13px;line-height:20.8px;font-style:italic;color:var(--muted)}
.tpl-honglien .hl-hr{width:calc(100% - 64px);margin:22px auto;border:0;border-top:1px solid var(--line)}
.tpl-honglien .hl-month{margin-top:40px}
.tpl-honglien .hl-mdate{margin:0;font-size:20px;line-height:28px;letter-spacing:1px}
.tpl-honglien .hl-mwd{margin:8px 0 0;font-size:14px;line-height:22px;color:var(--hl-body)}
.tpl-honglien .cal{width:auto;padding:0 44px}
.tpl-honglien .cal-grid{row-gap:3px;font-size:14px;color:var(--hl-body)}
.tpl-honglien .cal-grid span{height:40px}
.tpl-honglien .cal-grid .cal-w{height:25px;font-size:14px;font-weight:400;letter-spacing:0;opacity:1;color:var(--ink);margin-bottom:12px}
.tpl-honglien .cal-grid .cal-w:last-of-type{color:var(--cal-hi)}
.tpl-honglien .cal-grid span:nth-child(7n){color:var(--cal-hi)}
.tpl-honglien .cal-grid .cal-on{color:#fff}
.tpl-honglien .cal-on::before{width:40px;height:40px;border-radius:50%;-webkit-mask:none;mask:none;animation:none}
.tpl-honglien .cal-on b{margin:0;font-weight:400}
.tpl-honglien .hl-cd{display:flex;justify-content:center;align-items:flex-end;gap:10px;margin-top:6px;font-family:'Crimson Pro',serif}
.tpl-honglien .hl-cdu{display:flex;flex-direction:column;align-items:center;min-width:38px}
.tpl-honglien .hl-cdu small{font-size:12px;line-height:18px;color:var(--muted)}
.tpl-honglien .hl-cdu b{font-size:24px;line-height:32px;font-weight:400;color:var(--hl-body);font-variant-numeric:tabular-nums}
.tpl-honglien .hl-cd i{font-style:normal;font-size:12px;line-height:28px;color:var(--muted)}
.tpl-honglien .hl-cdt{margin:6px 16px 0;font-size:14px;line-height:25px;color:var(--hl-body)}
.tpl-honglien .hl-cdt b{color:var(--ink)}

/* địa điểm */
.tpl-honglien .hl-venue+.hl-venue{margin-top:30px}
.tpl-honglien .hl-venue h3{margin:6px 0 0;font-size:18px;line-height:28px;font-weight:400;letter-spacing:-.2px}
.tpl-honglien .hl-venue .a{margin:8px 24px 20px;font-size:16px;line-height:24px;color:var(--muted)}
.tpl-honglien .hl-map{height:300px;border-radius:12px;overflow:hidden;background:#f3f3f3}
.tpl-honglien .hl-map iframe{width:100%;height:100%;border:0;display:block}
.tpl-honglien .hl-mapbtn{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:20px 32px 0}
.tpl-honglien .hl-mapbtn a{display:flex;align-items:center;justify-content:center;gap:6px;height:40px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ink);font-size:12px;text-decoration:none}
.tpl-honglien .hl-mapbtn svg{width:16px;height:16px}

/* lịch trình */
.tpl-honglien .hl-line{position:relative;list-style:none;margin:10px auto 0;padding:0 20px;max-width:375px}
.tpl-honglien .hl-line::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--line)}
.tpl-honglien .hl-line li{position:relative;display:flex;align-items:center;gap:8px;width:50%;min-height:68px;font-size:14px;line-height:22px}
.tpl-honglien .hl-line li p{margin:0}
.tpl-honglien .hl-line li .t{color:var(--hl-body)}
.tpl-honglien .hl-line li.r{margin-left:50%;padding-left:24px;text-align:left}
.tpl-honglien .hl-line li.l{flex-direction:row-reverse;padding-right:24px;text-align:right}
.tpl-honglien .hl-tk{position:absolute;top:50%;width:14px;height:1px;background:var(--line)}
.tpl-honglien .hl-line li.r .hl-tk{left:0}
.tpl-honglien .hl-line li.l .hl-tk{right:0}
.tpl-honglien .hl-ico{flex:none;width:26px;height:26px;color:var(--ink)}

/* trang phục (khối chung) */
.tpl-honglien .s-dress{padding:30px 0}
.tpl-honglien .s-dress .x-lead{display:none}
.tpl-honglien .x-dots i{width:36px;height:36px;border:1px solid rgba(0,0,0,.15);box-shadow:none}

/* lưu bút */
.tpl-honglien .wish-list{display:flex;flex-direction:column;gap:8px;max-width:315px;margin:0 auto;text-align:left}
.tpl-honglien .wish{padding:16px;border-radius:8px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.1)}
.tpl-honglien .wish b{display:block;font-size:14px;line-height:22px;color:var(--ink)}
.tpl-honglien .wish p{margin:10px 0 0;font-size:14px;line-height:25px;color:var(--hl-body)}
.tpl-honglien .hl-wbtn{display:flex;justify-content:flex-end;max-width:315px;margin:20px auto 0}
.tpl-honglien .hl-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:13px 24px;border:1px solid #e5e5e5;border-radius:12px;background:#fff;color:var(--ink);font:500 14px/21px var(--font-body);cursor:pointer}
.tpl-honglien .hl-rbtn{margin-top:24px;padding:13px 24px;color:var(--accent);font-weight:400}
.tpl-honglien .hl-rbtn svg{width:16px;height:16px;color:var(--muted)}
.tpl-honglien .hl-dlg{width:min(420px,calc(100% - 32px));max-height:85vh;padding:44px 20px 20px;border:0;border-radius:16px;background:#fff;color:var(--ink);box-shadow:0 25px 50px -12px rgba(0,0,0,.3)}
.tpl-honglien .hl-dlg::backdrop{background:rgba(0,0,0,.5)}
.tpl-honglien .hl-dlg h3{margin:0 0 14px;text-align:center;font-weight:500;font-size:18px}
.tpl-honglien .hl-dlg .s-rsvp{padding:0}
.tpl-honglien .hl-x{position:absolute;z-index:2;top:6px;right:8px;width:32px;height:32px;border:0;background:none;font-size:24px;line-height:1;color:#888;cursor:pointer}
.tpl-honglien .hl-dlg .btn{background:var(--accent);color:var(--accent-ink)}

/* mừng cưới */
.tpl-honglien .hl-tabs{display:inline-flex;margin:24px 0 0;padding:4px;border-radius:999px;background:#ececec}
.tpl-honglien .hl-tabs button{width:92px;height:44px;border:0;border-radius:999px;background:none;font:400 14px var(--font-body);color:var(--muted);cursor:pointer}
.tpl-honglien .hl-tabs button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.tpl-honglien .hl-panes{display:block;margin:30px auto 0;max-width:262px}
.tpl-honglien .hl-pane{display:none}
.tpl-honglien .hl-pane.on{display:block}
.tpl-honglien .hl-pane .gift{margin:0;border-radius:12px;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.12);padding:18px 16px}

/* cảm ơn */
.tpl-honglien .hl-thanks{position:relative;height:620px;overflow:hidden;background:var(--accent)}
.tpl-honglien .hl-thanks>img{width:100%;height:100%;object-fit:cover}
.tpl-honglien .hl-tbox{position:absolute;left:24px;right:24px;bottom:30px;padding:20px;border-radius:4px;background:rgba(48,46,46,.78);color:#fff;font-size:14px;line-height:30px;text-align:left}

@media (min-width:768px){
  .tpl-honglien .card{box-shadow:0 0 40px rgba(0,0,0,.12)}
}
`,
};
