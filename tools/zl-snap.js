// Chụp bố cục mẫu thiệp zenlove.me từ trang đã hiện (dữ liệu mẫu của zenlove được mã hoá nên chỉ đọc DOM).
// Chạy trong trình duyệt ở một trang bất kỳ của zenlove.me (cùng nguồn với /iframes/<slug>):
//   dán file này, rồi  await __zlRun(['slug-1','slug-2'], 'http://127.0.0.1:3399')
// Mỗi mẫu được mở trong khung 375px, chụp màn mở thiệp, bấm mở, cuộn hết trang cho hiệu ứng chạy xong rồi ghi lại
// mọi phần tử của khung canvas (toạ độ, chữ, kiểu chữ, ảnh, khung, hiệu ứng) và POST về tools/zl-recv.js.
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = (n) => Math.round(n * 10) / 10;
  const urlOf = (bg) => { const m = /url\(["']?([^"')]+)["']?\)/.exec(bg || ''); return m ? m[1] : ''; };

  function styleOf(w, el) {
    const s = w.getComputedStyle(el);
    return {
      ff: s.fontFamily, fs: R(parseFloat(s.fontSize)), fw: s.fontWeight, fi: s.fontStyle === 'italic' ? 1 : 0,
      lh: s.lineHeight === 'normal' ? 'normal' : R(parseFloat(s.lineHeight)), ls: s.letterSpacing === 'normal' ? 0 : R(parseFloat(s.letterSpacing)),
      c: s.color, al: s.textAlign, tt: s.textTransform === 'none' ? '' : s.textTransform,
      ts: s.textShadow === 'none' ? '' : s.textShadow, stroke: s.webkitTextStrokeWidth && s.webkitTextStrokeWidth !== '0px' ? `${s.webkitTextStrokeWidth} ${s.webkitTextStrokeColor}` : '',
      deco: s.textDecorationLine === 'none' ? '' : s.textDecorationLine, ws: s.whiteSpace,
    };
  }
  function boxOf(w, el) {
    const s = w.getComputedStyle(el);
    const o = {};
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') o.bg = s.backgroundColor;
    if (s.backgroundImage !== 'none' && !s.backgroundImage.includes('url(')) o.grad = s.backgroundImage;
    if (s.borderTopWidth !== '0px' && s.borderTopStyle !== 'none') o.bd = `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`;
    if (s.borderRadius !== '0px') o.r = s.borderRadius;
    if (s.boxShadow !== 'none') o.sh = s.boxShadow;
    if (s.opacity !== '1') o.op = +s.opacity;
    if (s.transform !== 'none') o.tf = s.transform;
    if (s.filter !== 'none') o.filter = s.filter;
    if (s.mixBlendMode !== 'normal') o.blend = s.mixBlendMode;
    if (s.clipPath !== 'none') o.clip = s.clipPath;
    if (s.maskImage && s.maskImage !== 'none') o.mask = urlOf(s.maskImage) || s.maskImage.slice(0, 200);
    if (s.animationName !== 'none') o.anim = `${s.animationName} ${s.animationDuration} ${s.animationDelay} ${s.animationIterationCount} ${s.animationTimingFunction}`;
    if (s.zIndex !== 'auto') o.z = +s.zIndex;
    return o;
  }
  const WIDGET = (el) => {
    if (el.querySelector('iframe')) return 'map';
    if (el.querySelector('input,textarea,select')) return 'form';
    const t = (el.innerText || '').normalize('NFC').toLowerCase();
    if (/(ngày|days?)\s*[\s\S]{0,40}(giờ|hours?)[\s\S]{0,40}(phút|min)/.test(t)) return 'countdown';
    if (/\b(t2|mon)\b[\s\S]*\b(cn|sun)\b/.test(t) || el.querySelectorAll('[class*=calendar],[class*=Calendar]').length) return 'calendar';
    if (el.querySelectorAll('img').length > 2 || el.querySelector('[class*=swiper],[class*=gallery],[class*=album],[class*=Gallery]')) return 'album';
    if (el.querySelector('button') || /^(button|a)$/i.test(el.tagName)) return 'button';
    return '';
  };

  function snapCanvas(w, box) {
    const top = box.getBoundingClientRect().top, left = box.getBoundingClientRect().left;
    const items = [];
    const rel = (el) => { const r = el.getBoundingClientRect(); return { x: R(r.left - left), y: R(r.top - top), w: R(r.width), h: R(r.height) }; };
    const visit = (el, depth, group) => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const s = w.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') return;
      const kind = depth > 0 ? '' : WIDGET(el);
      if (kind) {
        items.push({ t: 'widget', kind, ...rel(el), text: (el.innerText || '').trim().slice(0, 600), cls: String(el.className).slice(0, 200), box: boxOf(w, el), st: styleOf(w, el.querySelector('*') || el), imgs: [...el.querySelectorAll('img')].map((i) => i.currentSrc || i.src).slice(0, 30), g: group });
        return;
      }
      const b = boxOf(w, el);
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const img = el.tagName === 'IMG' ? (el.currentSrc || el.src) : urlOf(s.backgroundImage);
      if (el.tagName === 'svg' || el.tagName === 'SVG') { items.push({ t: 'svg', ...rel(el), svg: el.outerHTML.slice(0, 4000), box: b, c: s.color, g: group }); return; }
      if (img) items.push({ t: 'img', ...rel(el), src: img, fit: s.objectFit || s.backgroundSize, pos: s.objectPosition || s.backgroundPosition, nat: el.naturalWidth ? [el.naturalWidth, el.naturalHeight] : null, box: b, g: group });
      else if (b.bg || b.bd || b.sh || b.grad) items.push({ t: 'box', ...rel(el), box: b, g: group });
      if (own) {
        // chữ: lấy cả khối (giữ xuống dòng), kiểu chữ của phần tử chứa chữ đầu tiên
        items.push({ t: 'text', ...rel(el), text: (el.innerText || el.textContent || '').normalize('NFC'), html: el.innerHTML.length < 1500 ? el.innerHTML : '', st: styleOf(w, el), box: b, g: group });
        return;
      }
      for (const k of el.children) visit(k, depth + 1, group);
    };
    [...box.children].forEach((el, i) => {
      const s = w.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const meta = { i, ...rel(el), z: s.zIndex === 'auto' ? 0 : +s.zIndex, anim: s.animationName !== 'none' ? `${s.animationName} ${s.animationDuration} ${s.animationDelay}` : '', tf: s.transform !== 'none' ? s.transform : '', op: s.opacity, cls: String(el.className).slice(0, 120) };
      if (r.width < 1 || r.height < 1) { items.push({ t: 'hidden', ...meta, text: (el.innerText || '').trim().slice(0, 200) }); return; }
      items.push({ t: 'group', ...meta });
      visit(el, 0, i);
    });
    const bs = w.getComputedStyle(box);
    return { w: R(box.getBoundingClientRect().width), h: R(box.scrollHeight), bg: bs.backgroundColor, bgImg: urlOf(bs.backgroundImage), items };
  }

  // màn mở thiệp: tóm tắt các lớp (tên lớp, chữ, màu, ảnh) để chọn kiểu mở tương ứng
  function snapOpener(w, D) {
    const out = [];
    D.querySelectorAll('body *').forEach((el) => {
      const s = w.getComputedStyle(el); const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || s.display === 'none' || s.visibility === 'hidden') return;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
      const img = el.tagName === 'IMG' ? (el.currentSrc || el.src) : urlOf(s.backgroundImage);
      if (!own && !img && s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none') return;
      out.push({ tag: el.tagName, cls: String(el.className.baseVal ?? el.className).slice(0, 90), x: R(r.left), y: R(r.top), w: R(r.width), h: R(r.height), text: own.slice(0, 80), img, bg: s.backgroundColor, grad: s.backgroundImage.includes('url(') ? '' : (s.backgroundImage === 'none' ? '' : s.backgroundImage.slice(0, 200)), r: s.borderRadius, anim: s.animationName !== 'none' ? s.animationName : '', st: own ? styleOf(w, el) : undefined });
    });
    return out.slice(0, 200);
  }

  async function snapOne(slug, F) {
    F.src = `/iframes/${slug}`;
    await new Promise((r) => { F.onload = r; setTimeout(r, 15000); });
    await sleep(3500);
    const w = F.contentWindow, D = w.document;
    const opener = snapOpener(w, D);
    // bấm mở thiệp (nút "Mở thiệp" của khung FORM, hoặc lớp chạm của canvas)
    const btn = [...D.querySelectorAll('button,[role=button],div,span')].find((x) => /^(mở thiệp|mở thư|chạm để mở|nhấn để mở|mở)$/i.test((x.innerText || '').trim()));
    if (btn) btn.click(); else { const c = D.elementFromPoint(187, 300); c && c.click(); }
    await sleep(3500);
    const keep = D.querySelector('.zl-keep-light');
    const scrollers = [...D.querySelectorAll('*')].filter((e) => { const s = w.getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 100; });
    const sv = (keep && scrollers.find((e) => e.contains(keep))) || scrollers.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || D.scrollingElement;
    // tắt các lớp nổi của nền tảng (lời chúc chạy, nút RSVP / quà / thả tim)
    D.querySelectorAll('body *').forEach((e) => { const s = w.getComputedStyle(e); if (s.position === 'fixed' && !e.contains(sv) && e.getBoundingClientRect().height < 500) e.setAttribute('data-zl-fixed', String(e.className).slice(0, 60)); });
    for (let y = 0; y <= sv.scrollHeight; y += 300) { sv.scrollTop = y; await sleep(160); }
    await sleep(1800);
    sv.scrollTop = 0; await sleep(400);
    const form = !!D.querySelector('[class*=mc-],[class*=slr-ui]');
    let canvas = null;
    if (!form) {
      // khung canvas: phần tử có nhiều con nhất trong .zl-keep-light và các con của nó
      const cands = keep ? [keep, ...keep.children] : [sv.firstElementChild, sv.firstElementChild && sv.firstElementChild.firstElementChild].filter(Boolean);
      const box = cands.sort((a, b) => b.children.length - a.children.length)[0];
      if (box) canvas = snapCanvas(w, box);
    }
    // khung FORM: lưu danh sách khối + chữ để dựng tay theo templates/honglien.js
    const sections = form ? [...D.querySelectorAll('section,[class*=mc-section],[class*=mc-cover]')].slice(0, 60).map((s) => ({ cls: String(s.className).slice(0, 80), y: R(s.getBoundingClientRect().top - sv.getBoundingClientRect().top + sv.scrollTop), h: R(s.getBoundingClientRect().height), text: (s.innerText || '').trim().slice(0, 400) })) : null;
    const fonts = [...new Set([...D.querySelectorAll('body *')].map((e) => w.getComputedStyle(e).fontFamily))].slice(0, 40);
    const fixed = [...D.querySelectorAll('[data-zl-fixed]')].map((e) => e.getAttribute('data-zl-fixed'));
    const keyframes = [];
    for (const ss of D.styleSheets) { try { for (const r of ss.cssRules) if (r.type === 7 && !/^(spin|ping|pulse|bounce|ant|swiper)/.test(r.name)) keyframes.push(r.cssText.slice(0, 900)); } catch (e) { /* stylesheet khác nguồn */ } }
    return { slug, url: `https://zenlove.me/template/${slug}`, title: D.title, kind: form ? 'form' : 'canvas', snappedAt: new Date().toISOString(), opener, canvas, sections, fonts, fixed, keyframes: keyframes.slice(0, 160) };
  }

  // số đo ảnh (chỉ để phân loại, không lưu ảnh): tỉ lệ điểm trong suốt (ảnh trang trí PNG) và màu trung bình phần đục
  window.__zlImgStats = async (urls) => {
    const one = (u) => new Promise((res) => {
      const im = new Image(); im.crossOrigin = 'anonymous';
      const t = setTimeout(() => res(null), 12000);
      im.onload = () => {
        clearTimeout(t);
        try {
          const N = 40, c = document.createElement('canvas'); c.width = N; c.height = N;
          const g = c.getContext('2d'); g.drawImage(im, 0, 0, N, N);
          const px = g.getImageData(0, 0, N, N).data;
          let tr = 0, n = 0, r = 0, gg = 0, b = 0, v = 0; const lum = [];
          for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 200) { tr++; continue; }
            n++; r += px[i]; gg += px[i + 1]; b += px[i + 2]; lum.push(0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]);
          }
          const m = lum.reduce((a, x) => a + x, 0) / (lum.length || 1); v = Math.sqrt(lum.reduce((a, x) => a + (x - m) * (x - m), 0) / (lum.length || 1));
          res({ alpha: Math.round(tr / (N * N) * 100) / 100, avg: n ? `rgb(${Math.round(r / n)},${Math.round(gg / n)},${Math.round(b / n)})` : '', sd: Math.round(v), nat: [im.naturalWidth, im.naturalHeight] });
        } catch (e) { res({ err: 'taint' }); }
      };
      im.onerror = () => { clearTimeout(t); res(null); };
      im.src = u;
    });
    const out = {};
    for (let i = 0; i < urls.length; i += 8) { const part = urls.slice(i, i + 8); const rs = await Promise.all(part.map(one)); part.forEach((u, k) => { out[u] = rs[k]; }); }
    return JSON.stringify(out);
  };
  // dùng từ tools/zl-snap-run.js (Chrome ẩn): trả thẳng bản chụp
  window.__zlSnap = async (slug) => {
    let F = document.getElementById('ZLF');
    if (!F) { document.body.innerHTML = '<iframe id="ZLF" style="width:375px;height:740px;border:0;display:block"></iframe>'; document.body.style.margin = '0'; F = document.getElementById('ZLF'); }
    return JSON.stringify(await snapOne(slug, F));
  };
  window.__zlRun = async (slugs, sink) => {
    let F = document.getElementById('ZLF');
    if (!F) {
      document.body.innerHTML = '<iframe id="ZLF" style="width:375px;height:740px;border:0;background:#fff;display:block"></iframe><pre id="ZLLOG" style="color:#fff;font:12px monospace"></pre>';
      document.body.style.cssText = 'margin:0;background:#333';
      F = document.getElementById('ZLF');
    }
    const log = (m) => { document.getElementById('ZLLOG').textContent += m + '\n'; };
    const done = [];
    for (const slug of slugs) {
      try {
        const snap = await snapOne(slug, F);
        await fetch(`${sink}/${slug}`, { method: 'POST', body: JSON.stringify(snap) });
        done.push(slug); log('✓ ' + slug + ' ' + snap.kind + ' ' + (snap.canvas ? snap.canvas.items.length : (snap.sections || []).length));
      } catch (e) { log('✗ ' + slug + ' ' + e.message); }
    }
    return done.length + '/' + slugs.length;
  };
})();
