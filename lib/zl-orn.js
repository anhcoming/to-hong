// Hoạ tiết tự vẽ thay cho ảnh trang trí của mẫu gốc (zenlove): hoa, cành lá, dây leo, khung, vòng hoa, đường kẻ, chữ Hỷ, tim, sao.
// Mỗi hoạ tiết là SVG một màu (currentColor), giãn theo khung của ô ảnh gốc (preserveAspectRatio="none" chỉ cho kẻ / khung).
const LEAF = (x, y, r, s = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C6-7 18-8 26-2C18 4 6 5 0 0z"/>`;
const BLOOM = (x, y, s = 1, o = 1) => {
  const p = [0, 72, 144, 216, 288].map((a) => `<ellipse rx="7" ry="11" cy="-10" transform="rotate(${a})"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${p}<circle r="4.5" fill="#fff" fill-opacity=".55"/><circle r="2.2"/></g>`;
};
const BUD = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-5-6-4-14 0-18C4-14 5-6 0 0z"/><path d="M0 0v10" stroke="currentColor" stroke-width="1.2" fill="none"/></g>`;

const ORN = {
  // bông hoa có lá (ô gần vuông)
  flower: () => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor">${LEAF(50, 55, 150, 1.3)}${LEAF(50, 55, 20, 1.3)}${LEAF(48, 60, 95, 1)}${BLOOM(50, 46, 1.6)}${BLOOM(24, 30, 0.8, 0.8)}${BLOOM(78, 70, 0.7, 0.75)}${BUD(76, 26, 35)}${BUD(22, 74, -140)}</g></svg>`,
  // cành ngang: thân cong, lá hai bên, vài bông nhỏ (ô ngang)
  branch: () => `<svg viewBox="0 0 200 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M6 60C50 30 110 70 194 22" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor">${[[30, 48, -40], [52, 44, 150], [74, 50, -30], [98, 52, 160], [120, 46, -50], [142, 40, 140], [164, 34, -40], [182, 28, 150]].map(([x, y, r]) => LEAF(x, y, r, 0.8)).join('')}${BLOOM(110, 50, 0.9)}${BLOOM(60, 46, 0.6, 0.8)}${BLOOM(170, 30, 0.55, 0.8)}</g></svg>`,
  // dây leo dọc (ô đứng)
  vine: () => `<svg viewBox="0 0 80 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M40 4C10 50 70 100 40 196" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor">${[[34, 26, 200], [44, 44, -20], [50, 70, 200], [52, 92, -10], [44, 118, 210], [38, 140, -30], [34, 164, 190], [38, 184, -20]].map(([x, y, r]) => LEAF(x, y, r, 0.75)).join('')}${BLOOM(48, 80, 0.75)}${BLOOM(36, 152, 0.6, 0.85)}</g></svg>`,
  // đường kẻ mảnh có hoa văn giữa
  line: () => `<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 10H128M172 10H296"/><path d="M150 3l7 7-7 7-7-7z"/></g><g fill="currentColor"><circle cx="134" cy="10" r="2"/><circle cx="166" cy="10" r="2"/></g></svg>`,
  // khung chữ nhật đôi, góc cuộn
  frame: () => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"><rect x="2" y="2" width="96" height="96" stroke-width="1.4" vector-effect="non-scaling-stroke"/><rect x="5" y="5" width="90" height="90" stroke-width=".8" vector-effect="non-scaling-stroke"/></g></svg>`,
  // vòng hoa lá (ô vuông lớn — khung ảnh tròn)
  wreath: () => `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" stroke-width="1.5"/><g fill="currentColor">${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, x = 100 + 86 * Math.cos(a), y = 100 + 86 * Math.sin(a); return LEAF(x.toFixed(1), y.toFixed(1), ((a * 180) / Math.PI + 100 + (i % 2) * 140).toFixed(0), 0.7); }).join('')}${BLOOM(100, 14, 0.9)}${BLOOM(30, 150, 0.7, 0.85)}${BLOOM(170, 150, 0.7, 0.85)}</g></svg>`,
  // dải hoa ngang lớn (viền đầu / cuối trang)
  band: () => `<svg viewBox="0 0 375 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="currentColor">${[[20, 90, 0.9], [70, 70, 1.2], [130, 96, 0.8], [190, 74, 1.4], [250, 94, 0.9], [310, 70, 1.2], [360, 92, 0.9]].map(([x, y, s]) => BLOOM(x, y, s, 0.85)).join('')}${[[40, 84, -30], [100, 86, 200], [160, 88, -20], [220, 86, 190], [280, 84, -40], [336, 84, 210]].map(([x, y, r]) => LEAF(x, y, r, 1.1)).join('')}</g></svg>`,
  hy: () => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><rect x="4" y="6" width="92" height="6"/><rect x="22" y="1" width="6" height="22"/><rect x="72" y="1" width="6" height="22"/><rect x="12" y="17" width="26" height="5"/><rect x="62" y="17" width="26" height="5"/><path d="M14 45h6l4 8h-6zM36 45h-6l-4 8h6zM64 45h6l4 8h-6zM86 45h-6l-4 8h6z"/><rect x="4" y="56" width="92" height="6"/></g><g fill="none" stroke="currentColor" stroke-width="5"><rect x="13.5" y="28.5" width="23" height="12"/><rect x="63.5" y="28.5" width="23" height="12"/><rect x="13.5" y="68.5" width="23" height="23"/><rect x="63.5" y="68.5" width="23" height="23"/></g></svg>`,
  heart: () => '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-10-9.3C.3 8.3 2.2 4 6.3 4c2.3 0 3.9 1.3 5.7 3.4C13.8 5.3 15.4 4 17.7 4 21.8 4 23.7 8.3 22 11.7 19.5 16.4 12 21 12 21z"/></svg>',
  sparkle: () => '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z"/></svg>',
  // nhẫn cưới đôi (biểu tượng nhỏ)
  rings: () => '<svg viewBox="0 0 48 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="18" cy="18" r="11"/><circle cx="30" cy="18" r="11"/></g><path fill="currentColor" d="M15 4l3-4 3 4-3 3z"/></svg>',
  // phong bì
  envelope: () => '<svg viewBox="0 0 120 80" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="118" height="78" rx="4" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.5"/><path d="M2 3l58 44 58-44" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  // con dấu sáp tròn (màn mở thiệp)
  seal: (txt = '') => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 3c6 0 9 5 14 6s11-2 15 2 1 10 4 14 9 6 9 12-5 9-6 14 2 11-2 15-10 1-14 4-6 9-12 9-9-5-14-6-11 2-15-2-1-10-4-14-9-6-9-12 5-9 6-14-2-11 2-15 10-1 14-4 6-9 12-9z" transform="translate(0 2) scale(.96)"/><circle cx="50" cy="51" r="30" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/><text x="50" y="59" text-anchor="middle" font-family="'Great Vibes',cursive" font-size="26" fill="#fff" fill-opacity=".92">${txt}</text></svg>`,
};

module.exports = { ORN };
