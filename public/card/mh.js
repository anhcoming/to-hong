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
      (el.getAttribute('data-show') || '').split(',').forEach(function (id) { var x = id && (document.getElementById('mh-' + id) || document.getElementById(id)); if (x) x.style.display = ''; });
      (el.getAttribute('data-hide') || '').split(',').forEach(function (id) { var x = id && (document.getElementById('mh-' + id) || document.getElementById(id)); if (x) x.style.display = 'none'; });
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
      for (var i = 0; i < 30 && fs > fs0 * 0.45; i++) {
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
        el.style.fontSize = (fs0 * 0.6).toFixed(1) + 'px';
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
  var grower = function (k) { return isForm(k) || k.classList.contains('mh-bd') || k.dataset.gr === '1'; };
  var trigger = function (k) { return /(^|\s)mh-(btn|t|icon|form|box|cd|cal|map)(\s|$)/.test(k.className) || k.tagName === 'A' || k.tagName === 'BUTTON' || k.tagName === 'FORM'; };
  function heightOf(el) {
    if (el.classList.contains('mh-box') && !num(el.style.height)) { var m = 0; [].forEach.call(el.children, function (k) { m = Math.max(m, k.offsetTop + k.offsetHeight); }); return m; }
    return el.offsetHeight;
  }
  // k nằm dưới g: bắt đầu thấp hơn đầu g quá 20px; hai form đặt gần chồng lên nhau (bản gốc để form xác nhận và lời chúc cùng chỗ) thì form sau tính là ở dưới
  var below = function (k, g) { var a = +k.dataset.t0, b = +g.dataset.t0; return a > b + 20 || (isForm(k) && isForm(g) && a > b); };
  function relayout(par) {
    if (!par || !(par.classList.contains('mh-s') || par.classList.contains('mh-box'))) return;
    var kids = [].slice.call(par.children);
    kids.forEach(function (k) { if (k.dataset.t0 === undefined) { k.dataset.t0 = num(k.style.top); k.dataset.h0 = num(k.style.height); } });
    if (par.dataset.h0 === undefined) par.dataset.h0 = num(par.style.height);
    var sh = kids.map(function () { return 0; }), total = 0, maxBot = 0;
    var gs = kids.filter(grower).sort(function (x, y) { return x.dataset.t0 - y.dataset.t0; });
    gs.forEach(function (g) {
      var gi = kids.indexOf(g), t0g = +g.dataset.t0, gap = isForm(g) || g.dataset.gr === '1' ? 12 : 4;
      var bot = t0g + sh[gi] + heightOf(g), L = g.offsetLeft, R = L + g.offsetWidth, need = 0;
      maxBot = Math.max(maxBot, bot + gap);
      kids.forEach(function (k, i) {
        var t0 = +k.dataset.t0; if (k === g || !below(k, g)) return;
        if (k.offsetLeft >= R || k.offsetLeft + k.offsetWidth <= L) return; // không cùng cột
        if (!isForm(g) && !trigger(k)) return; // chữ dài: chỉ tránh đè nút / chữ / biểu tượng (ảnh trang trí nằm dưới chữ là cố ý)
        need = Math.max(need, bot + gap - (t0 + sh[i]));
      });
      if (need > 0) { need = Math.ceil(need); total += need; kids.forEach(function (k, i) { if (k !== g && below(k, g)) sh[i] += need; }); }
    });
    kids.forEach(function (k, i) {
      var t0 = +k.dataset.t0, h0 = +k.dataset.h0;
      k.style.top = (t0 + sh[i]) + 'px';
      if (!grower(k) && h0 && !sh[i] && gs.length && t0 <= +gs[0].dataset.t0 && t0 + h0 > +gs[0].dataset.t0) k.style.height = (h0 + total) + 'px'; // nền / khung bao các phần nở
    });
    var h0p = +par.dataset.h0, grew = false;
    if (h0p) { var nh = Math.max(h0p + total, Math.ceil(maxBot)); par.style.height = nh + 'px'; grew = nh > h0p; }
    else grew = total > 0 || maxBot > 0;
    if (par.classList.contains('mh-box') && grew) { par.dataset.gr = '1'; relayout(par.parentElement); }
  }
  function relayoutAll() {
    var pars = [];
    document.querySelectorAll('.mh-form,.mh-bd').forEach(function (el) { var p = el.parentElement; if (p && pars.indexOf(p) < 0) pars.push(p); });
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
  function fixAll() { try { fitPops(); fitNames(); relayoutAll(); } catch (e) { /* bỏ qua */ } }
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
