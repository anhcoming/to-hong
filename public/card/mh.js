// Tương tác cho mẫu canvas nhập từ mehappy (lib/mh.js): cuộn tới khối, mở popup, hộp ảnh, ẩn/hiện, menu nhanh, video, gợi ý lời chúc.
(function () {
  'use strict';
  var lb = document.getElementById('lightbox');
  function openLb(src) { if (!lb || !src) return; lb.querySelector('img').src = src; lb.hidden = false; }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-mh]');
    if (!el) return;
    var k = el.getAttribute('data-mh');
    if (k === 'nav') { var t = document.getElementById(el.getAttribute('data-to')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (k === 'popup') { var d = document.getElementById(el.getAttribute('data-to')); if (d && d.showModal) d.showModal(); }
    else if (k === 'close') { var dl = el.closest('dialog'); if (dl) dl.close(); }
    else if (k === 'lb') openLb(el.getAttribute('data-src') || (el.querySelector('img') || {}).src);
    else if (k === 'album') { var first = document.querySelector('.ph[data-i]'); if (first) first.click(); else openLb((window.__CARD && window.__CARD.photos || [])[0]); }
    else if (k === 'open') { var b = document.getElementById('openBtn'); if (b) b.click(); }
    else if (k === 'toggle') {
      // tên trong nút chuyển là tên riêng (data-cid) của phần tử; bản cũ dùng id
      var find = function (id) { if (!id) return []; var a = document.querySelectorAll('[data-cid="' + id.replace(/["\\]/g, '') + '"]'); if (a.length) return [].slice.call(a); var x = document.getElementById('mh-' + id) || document.getElementById(id); return x ? [x] : []; };
      (el.getAttribute('data-show') || '').split(',').forEach(function (id) { find(id).forEach(function (x) { x.removeAttribute('data-off'); x.style.display = ''; }); });
      (el.getAttribute('data-hide') || '').split(',').forEach(function (id) { find(id).forEach(function (x) { x.style.display = 'none'; }); });
      setTimeout(fixAll, 30); // khối vừa hiện: tính lại bố cục
    }
    else if (k === 'qa') { var qa = el.closest('.mh-qa'); if (qa) qa.classList.toggle('open'); }
    else if (k === 'yt') { el.innerHTML = '<iframe src="https://www.youtube.com/embed/' + el.getAttribute('data-id') + '?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>'; el.removeAttribute('data-mh'); }
    else if (k === 'sug') { var ta = el.closest('form').querySelector('textarea'); if (ta) { ta.value = el.textContent; ta.focus(); } }
  });
  // ---- chỉnh bố cục sau khi dựng (bản gốc đặt toạ độ cứng theo chữ mẫu ngắn) ----
  var num = function (v) { return parseFloat(v) || 0; };
  // tên đôi dài hơn tên mẫu: thu nhỏ chữ cho vừa một dòng trong ô và không lọt ra ngoài mép khung
  function fitNames() {
    var vw = document.documentElement.clientWidth, rg = document.createRange();
    document.querySelectorAll('.mh-name').forEach(function (el) {
      if (!el.dataset.fs) el.dataset.fs = num(el.style.fontSize) || num(getComputedStyle(el).fontSize);
      var fs0 = +el.dataset.fs, fs = fs0; el.style.fontSize = fs + 'px';
      var c = el.closest('.mh-canvas'); if (!c || !el.offsetWidth) return;
      var cr = c.getBoundingClientRect(), L = Math.max(cr.left, 0), R = Math.min(cr.right, vw);
      // hai tên đặt cạnh nhau trên một hàng (tên chú rể bên trái, cô dâu bên phải): tên bên trái không lấn sang tên bên phải
      var me = el.getBoundingClientRect();
      [].forEach.call(el.parentElement.children, function (o) {
        if (o === el || !o.classList.contains('mh-name') || !o.offsetWidth) return;
        var q = o.getBoundingClientRect();
        if (Math.abs(q.top - me.top) < 14 && q.left > me.left + 10) R = Math.min(R, q.left - 4);
      });
      var minFs = Math.max(fs0 * 0.45, 8.5 / (parseFloat(c.style.zoom) || 1)); // màn hẹp: khung thu theo màn → không thu chữ xuống dưới ~8,5px thật
      for (var i = 0; i < 30 && fs > minFs; i++) {
        rg.selectNodeContents(el); var r = rg.getBoundingClientRect();
        if (!((el.style.width && el.scrollWidth > el.clientWidth + 1) || r.left < L - 1 || r.right > R + 1)) break;
        fs *= 0.94; el.style.fontSize = fs.toFixed(1) + 'px';
      }
      // tên rất dài (thu tới 45% vẫn tràn): cho xuống dòng ở cỡ 60%, phần bên dưới tự đẩy xuống (relayout)
      rg.selectNodeContents(el); var r2 = rg.getBoundingClientRect();
      var still = (el.style.width && el.scrollWidth > el.clientWidth + 1) || r2.left < L - 1 || r2.right > R + 1;
      el.style.whiteSpace = still ? 'normal' : '';
      if (el.dataset.l0 === undefined) { el.dataset.l0 = el.style.left; el.dataset.w0 = el.style.width; }
      el.style.left = el.dataset.l0; el.style.width = el.dataset.w0;
      if (still) {
        el.style.fontSize = Math.max(fs0 * 0.6, minFs).toFixed(1) + 'px';
        // ô của bản gốc thò ra ngoài khung (left âm…) → kéo ô về trong khung để dòng xuống không bị xén mép
        var W = c.offsetWidth, x = num(el.style.left), w = el.offsetWidth;
        if (x < 0) { w += x; x = 0; } if (x + w > W) w = W - x;
        el.style.left = x + 'px'; el.style.width = Math.max(60, w) + 'px';
      }
    });
  }
  // Phần tử "nở" (form xác nhận / lời chúc, ô chữ địa chỉ… của thiệp) cao hơn bản thiết kế → đẩy phần bên dưới xuống,
  // khối dài ra. Tính lại từ toạ độ gốc mỗi lần (đổi cỡ màn hình, nạp font, trình sửa đổi chữ) nên chạy lại không cộng dồn.
  var isForm = function (k) { return k.classList.contains('mh-form'); };
  var grower = function (k) { return isForm(k) || k.classList.contains('mh-bd') || k.classList.contains('mh-cal') || k.dataset.gr === '1'; };
  var trigger = function (k) { return /(^|\s)mh-(btn|t|icon|form|box|cd|cal|map)(\s|$)/.test(k.className) || k.tagName === 'A' || k.tagName === 'BUTTON' || k.tagName === 'FORM'; };
  function heightOf(el) {
    // khối nhóm: bản gốc hay đặt phần con tràn ra ngoài khung nhóm (thẻ lễ cao 300 mà nội dung tới 418) → đo tới đáy phần con thấp nhất,
    // kẻo khối nở ra mà phần bên dưới không được đẩy (nút của thẻ trên đè thẻ dưới)
    if (el.classList.contains('mh-box')) { var m = 0; [].forEach.call(el.children, function (k) { m = Math.max(m, k.offsetTop + heightOf(k)); }); return Math.max(num(el.style.height) ? el.offsetHeight : 0, m); }
    // ô chữ bản gốc đặt chiều cao cố định (1 dòng) nhưng chữ của thiệp xuống 2–3 dòng: đo theo phần chữ thật
    return el.classList.contains('mh-t') ? Math.max(el.offsetHeight, el.scrollHeight) : el.offsetHeight;
  }
  // k nằm dưới g: bắt đầu thấp hơn đầu g quá 20px; hai form đặt gần chồng lên nhau (bản gốc để form xác nhận và lời chúc cùng chỗ) thì form sau tính là ở dưới
  // ô chữ (tên bố mẹ, địa chỉ…) xếp dòng sát nhau, chỉ cách ~20px: dòng bên dưới cách hơn 6px đã tính là ở dưới, kẻo dòng trên xuống dòng đè lên
  var below = function (k, g) { var a = +k.dataset.t0, b = +g.dataset.t0, lim = g.classList.contains('mh-bd') && !isForm(g) ? 6 : 20;
    if (a > b + lim || (isForm(k) && isForm(g) && a > b)) return true;
    // hai ô chữ của thiệp bản gốc đặt trùng một dòng (âm lịch và địa chỉ ở mhda04): ô sau xếp xuống dưới ô trước
    return Math.abs(a - b) <= 4 && k.classList.contains('mh-bd') && g.classList.contains('mh-bd') && !!(g.compareDocumentPosition(k) & 4); };
  // khối nhóm: phần con bắt đầu từ đâu / tới đâu theo toạ độ gốc (data-t0, data-h0 gắn ở lượt dàn trong khối)
  var isBox = function (k) { return k.classList.contains('mh-box') && k.children.length; };
  function visTop(k) {
    if (!isBox(k)) return 0;
    var m = Infinity; [].forEach.call(k.children, function (c) { var t = c.dataset.t0 !== undefined ? +c.dataset.t0 : num(c.style.top); if (!isNaN(t)) m = Math.min(m, t); });
    return m === Infinity ? 0 : Math.max(0, m);
  }
  function relayout(par) {
    if (!par || !(par.classList.contains('mh-s') || par.classList.contains('mh-box'))) return;
    var kids = [].slice.call(par.children);
    kids.forEach(function (k) { if (k.dataset.t0 === undefined) k.dataset.t0 = num(k.style.top); if (k.dataset.h0 === undefined) k.dataset.h0 = num(k.style.height); }); // h0 có sẵn: khối con đã tự nở ở lượt trước, giữ chiều cao gốc
    if (par.dataset.h0 === undefined) par.dataset.h0 = num(par.style.height);
    var sh = kids.map(function () { return 0; }), total = 0, maxBot = 0;
    var gs = kids.filter(grower).sort(function (x, y) { return x.dataset.t0 - y.dataset.t0; });
    gs.forEach(function (g) {
      var gi = kids.indexOf(g), t0g = +g.dataset.t0, gap = isForm(g) || g.dataset.gr === '1' ? 12 : 4;
      var bot = t0g + sh[gi] + heightOf(g), L = g.offsetLeft, R = L + g.offsetWidth, need = 0;
      // khối bên dưới là khối nhóm: tính từ phần con trên cùng của nó (khung nhóm bản gốc hay chồng lên nhóm trên — các thẻ lễ
      // xếp sát nhau mà khung chồng lên nhau, nội dung thì không)
      var gb0 = +g.dataset.h0;
      var layered = function (k) { return gb0 && +k.dataset.t0 + visTop(k) < t0g + gb0 - 2; }; // vốn nằm đè lên khối (xếp lớp có chủ ý): giữ nguyên chỗ
      maxBot = Math.max(maxBot, bot + gap);
      kids.forEach(function (k, i) {
        var t0 = +k.dataset.t0; if (k === g || !below(k, g)) return;
        if (layered(k)) return;
        if (k.offsetLeft >= R || k.offsetLeft + k.offsetWidth <= L) return; // không cùng cột
        if (!isForm(g) && !trigger(k)) return; // chữ dài: chỉ tránh đè nút / chữ / biểu tượng (ảnh trang trí nằm dưới chữ là cố ý)
        need = Math.max(need, bot + gap - (t0 + visTop(k) + sh[i]));
      });
      if (need > 0) { need = Math.ceil(need); total += need; kids.forEach(function (k, i) { if (k !== g && below(k, g) && !layered(k)) sh[i] += need; }); }
    });
    kids.forEach(function (k, i) {
      var t0 = +k.dataset.t0, h0 = +k.dataset.h0;
      k.style.top = (t0 + sh[i]) + 'px';
      var wraps = gs.some(function (g) { var a = +g.dataset.t0; return t0 <= a && t0 + h0 >= a + (+g.dataset.h0 || 20) - 2; });
      // ảnh chụp (object-fit:cover) làm nền cho chữ đặt lên: giãn theo được (chỉ cắt thêm khung, không méo) — chữ trắng không bị đẩy ra ngoài ảnh
      var coverPh = /(^|\s)mh-img(\s|$)/.test(k.className) && (function () { var im = k.tagName === 'IMG' ? k : k.querySelector('img'); return im && getComputedStyle(im).objectFit === 'cover'; })();
      if (!grower(k) && h0 && !sh[i] && wraps && (coverPh || !/(^|\s)mh-(img|icon)(\s|$)/.test(k.className))) k.style.height = (h0 + total) + 'px'; // nền / khung bao trọn các phần nở
      else if (!grower(k) && h0 && !sh[i]) k.style.height = h0 + 'px';
    });
    var h0p = +par.dataset.h0, grew = false;
    if (h0p) { var nh = Math.max(h0p + total, Math.ceil(maxBot)); par.style.height = nh + 'px'; grew = nh > h0p; }
    else grew = total > 0 || maxBot > 0;
    if (par.classList.contains('mh-box') && grew) { par.dataset.gr = '1'; relayout(par.parentElement); }
  }
  function relayoutAll() {
    var pars = [];
    document.querySelectorAll('.mh-form,.mh-bd,.mh-cal').forEach(function (el) { var p = el.parentElement; if (p && pars.indexOf(p) < 0) pars.push(p); });
    var depth = function (e) { var n = 0; while (e) { n++; e = e.parentElement; } return n; };
    pars.sort(function (x, y) { return depth(y) - depth(x); }).forEach(relayout);
  }
  // popup (hộp mừng cưới…) rộng hơn màn điện thoại → thu nhỏ cả popup, không xén mất mã QR bên phải
  function fitPops() {
    var vw = document.documentElement.clientWidth;
    document.querySelectorAll('dialog.mh-pop').forEach(function (d) {
      var c = d.querySelector('.mh-pop-c'); if (!c) return;
      var w = num(c.style.width) || 360, k = Math.min(1, (vw - 24) / w);
      c.style.zoom = k < 1 ? String(k) : ''; d.style.width = Math.floor(w * k) + 'px';
    });
  }
  // ô chữ của thiệp đặt sát / quá mép khung (bản gốc chữ mẫu ngắn nên không chạm mép): chữ dài xuống dòng thì chữ đầu / cuối
  // dòng sát mép, bị xén → thu ô vào trong khung, chừa 8px mỗi bên
  function padEdges() {
    document.querySelectorAll('.mh-canvas').forEach(function (c) {
      var W = c.offsetWidth; if (!W) return;
      c.querySelectorAll('.mh-bd').forEach(function (el) {
        if (el.dataset.e0 === undefined) el.dataset.e0 = el.style.left + '|' + el.style.width;
        var o = el.dataset.e0.split('|'); el.style.left = o[0]; el.style.width = o[1];
        if (!el.style.width || el.classList.contains('mh-name')) return; // tên đôi: fitNames lo
        if (!el.parentElement.classList.contains('mh-s')) { // ô trong khung con: toạ độ theo khung con → chỉ thu bớt bề ngang phần thò ra mép phải màn hình
          var cr = c.getBoundingClientRect(), er = el.getBoundingClientRect(), k = er.width / (el.offsetWidth || 1), over = er.right - (cr.right - 8 * k);
          if (over > 0.5 && k > 0 && el.offsetWidth - over / k >= 60) el.style.width = (el.offsetWidth - over / k) + 'px';
          return;
        }
        var x = num(el.style.left), w = el.offsetWidth, x2 = Math.max(x, 8), r2 = Math.min(x + w, W - 8);
        if (x2 === x && r2 === x + w) return;
        if (r2 - x2 < 60) return;
        el.style.left = x2 + 'px'; el.style.width = (r2 - x2) + 'px';
      });
    });
  }
  // màn hẹp (320px): cả khung thu nhỏ theo màn → chữ nhỏ của bản gốc (9–10px) còn dưới 8px, khó đọc → nâng lên tối thiểu 8px
  function minFont() {
    document.querySelectorAll('.mh-canvas').forEach(function (c) {
      var k = parseFloat(c.style.zoom) || 1;
      c.querySelectorAll('.mh-t').forEach(function (el) {
        if (el.dataset.fs0 === undefined) el.dataset.fs0 = el.style.fontSize || '';
        el.style.fontSize = el.dataset.fs0;
        if (k >= 1 || el.textContent.trim().length < 3) return;
        var fs = parseFloat(getComputedStyle(el).fontSize) || 14;
        if (fs * k < 8) el.style.fontSize = (8 / k).toFixed(1) + 'px';
      });
    });
  }
  // phần tử bản gốc đặt trong khối A nhưng toạ độ rơi xuống khối B bên dưới (chữ trang trí "W.E.L.C.O.M.E" treo giữa hai thẻ lễ):
  // khối B nở ra thì phần tử phải dịch theo đúng chỗ nó nằm trong B, kẻo đè lên nút / chữ của B
  function fixHangers() {
    document.querySelectorAll('.mh-canvas').forEach(function (cv) {
      var secs = [].filter.call(cv.children, function (x) { return x.classList.contains('mh-s'); });
      var oh = secs.map(function (x) { return x.dataset.h0 !== undefined && +x.dataset.h0 ? +x.dataset.h0 : x.offsetHeight; });
      var O = [], N = secs.map(function (x) { return x.offsetTop; }), acc = 0;
      oh.forEach(function (h) { O.push(acc); acc += h; });
      secs.forEach(function (S, i) {
        [].forEach.call(S.children, function (c) {
          if (c.dataset.hang0 === undefined) { var t = c.dataset.t0 !== undefined ? +c.dataset.t0 : num(c.style.top); if (!(t >= oh[i] + 4)) return; c.dataset.hang0 = t; }
          var t0 = +c.dataset.hang0, Y = O[i] + t0, j = -1;
          for (var q = i + 1; q < secs.length; q++) if (Y >= O[q] && Y < O[q] + oh[q]) { j = q; break; }
          if (j < 0) { c.style.top = t0 + 'px'; return; }
          var off = Y - O[j], sh = 0;
          [].forEach.call(secs[j].children, function (k) { var kt = k.dataset.t0 !== undefined ? +k.dataset.t0 : null; if (kt !== null && kt <= off) sh = Math.max(sh, num(k.style.top) - kt); });
          c.style.top = (N[j] + off + sh - N[i]) + 'px';
        });
      });
    });
  }
  // lịch tháng: ô của bản gốc cao vừa 5 hàng → tháng 6 hàng (vd. 8/2026) bị cắt mất hàng cuối. Cho ô cao theo nội dung
  // (không thấp hơn ô gốc); relayout đẩy phần bên dưới xuống như ô chữ dài.
  function growCals() {
    document.querySelectorAll('.mh-cal').forEach(function (c) {
      if (!c.dataset.ch) c.dataset.ch = num(c.style.height) || c.offsetHeight;
      if (c.dataset.h0 === undefined) c.dataset.h0 = c.dataset.ch; // relayout so với ô gốc (phần bên dưới không bị tính là đặt đè lên lịch)
      c.style.height = c.dataset.ch + 'px';
      if (c.scrollHeight > c.clientHeight + 1) c.style.height = Math.ceil(+c.dataset.ch + c.scrollHeight - c.clientHeight) + 'px';
    });
  }
  function fixAll() { try { minFont(); fitPops(); padEdges(); fitNames(); growCals(); relayoutAll(); fixHangers(); } catch (e) { /* bỏ qua */ } }
  var later = function () { setTimeout(fixAll, 30); };
  later();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  window.addEventListener('load', later);
  window.addEventListener('resize', later);
  window.addEventListener('message', later); // trình sửa vừa đổi chữ (tên đôi…)
  var ob = document.getElementById('openBtn'); if (ob) ob.addEventListener('click', function () { setTimeout(fixAll, 60); setTimeout(fixAll, 1500); });
  // bấm nền tối của popup thì đóng
  document.querySelectorAll('dialog.mh-pop').forEach(function (d) { d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); });
})();
