// Chụp ảnh minh hoạ cho bài blog từ chính sản phẩm (thiệp mẫu) → public/blog/<tên>.jpg
// Chạy: node server.js (cổng 3210) ở một cửa sổ khác, rồi: node tools/blog-images.js [địa chỉ máy chủ]
// Cần Playwright + Chromium. Thêm ảnh mới: thêm một dòng vào SHOTS rồi chạy lại.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://localhost:3210';
const OUT = path.join(__dirname, '..', 'public', 'blog');

// { name, url, sel (phần cần chụp; bỏ trống = cả màn hình), wait (ms), viewport }
const PHONE = { width: 390, height: 780 };
const SHOTS = [
  { name: 'thiep-phong-bi-ten-khach', url: '/demo/dodam', viewport: PHONE },
  { name: 'thiep-trang-bia', url: '/demo/dodam?preview=1', viewport: PHONE },
  { name: 'thiep-loi-moi', url: '/demo/dodam?preview=1', sel: '.dd-invite' },
  { name: 'thiep-lich-am', url: '/demo/dodam?preview=1', sel: '.dd-calwrap' },
  { name: 'thiep-loi-chuc', url: '/demo/dodam?preview=1', sel: '.s-wishes' },
  { name: 'thiep-truyen-thong-bia', url: '/demo/songhy?preview=1', viewport: PHONE },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const s of SHOTS) {
    const page = await browser.newPage({ viewport: s.viewport || { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto(BASE + s.url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    // ẩn nút của trang xem mẫu (Thử ngay, ✕ thoát, nút nhạc, thông báo) — ảnh chỉ còn thiệp
    await page.addStyleTag({ content: '.demobar,.pv-x,#musicBtn,#toast{display:none!important}' });
    const file = path.join(OUT, s.name + '.jpg');
    if (s.sel) {
      const el = await page.$(s.sel);
      if (!el) throw new Error(`${s.name}: không thấy ${s.sel}`);
      await el.scrollIntoViewIfNeeded();
      // khối có hiệu ứng hiện dần (.reveal): bật sẵn trạng thái đã hiện
      await page.evaluate((sel) => document.querySelectorAll(sel + ', ' + sel + ' .reveal').forEach((x) => x.classList.add('in', 'show', 'visible', 'on')), s.sel);
      await page.waitForTimeout(s.wait || 1500);
      await el.screenshot({ path: file, type: 'jpeg', quality: 82 });
    } else {
      await page.waitForTimeout(s.wait || 2500);
      await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
    }
    console.log('✓', path.relative(process.cwd(), file), Math.round(fs.statSync(file).size / 1024) + ' KB');
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
