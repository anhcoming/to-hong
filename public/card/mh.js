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
    });
  }
  // form xác nhận / lời chúc của thiệp cao hơn form của bản gốc → đẩy các phần bên dưới xuống, khối dài ra (không đè nút)
  function grow(el) {
    var par = el.parentElement; if (!par || !(par.classList.contains('mh-s') || par.classList.contains('mh-box'))) return;
    var top = el.offsetTop, bottom = top + el.offsetHeight, kids = [].slice.call(par.children), min = Infinity;
    kids.forEach(function (k) {
      if (k === el) return;
      if (k.dataset.t0 === undefined) { k.dataset.t0 = num(k.style.top); k.dataset.h0 = num(k.style.height); }
      if (+k.dataset.t0 > top + 20) min = Math.min(min, +k.dataset.t0);
    });
    var d = min === Infinity ? 0 : Math.max(0, Math.ceil(bottom + 12 - min));
    kids.forEach(function (k) {
      if (k === el) return;
      var t0 = +k.dataset.t0, h0 = +k.dataset.h0;
      if (t0 > top + 20) k.style.top = (t0 + d) + 'px';
      else if (h0 && t0 + h0 > top) k.style.height = (h0 + d) + 'px'; // nền / khung bao cả form
    });
    if (par.dataset.h0 === undefined) par.dataset.h0 = num(par.style.height);
    // khối cha cũng phải chứa hết form (form dài quá đáy khối thì đè lên khối kế tiếp)
    if (+par.dataset.h0) par.style.height = Math.max(+par.dataset.h0 + d, Math.ceil(bottom + 12)) + 'px';
    if (par.classList.contains('mh-box')) grow(par);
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
  function fixAll() { try { fitPops(); document.querySelectorAll('.mh-form').forEach(grow); fitNames(); } catch (e) { /* bỏ qua */ } }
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
