// Ảnh so sánh mẫu zenlove (trái) với mẫu dựng lại (phải), khung 375px, cắt thành từng dải để soát bằng mắt.
// Dùng: node tools/zl-shot.js <slug-zenlove> <id-mẫu> <thư-mục-ra> [cổng-server=3212] [cao-mỗi-dải=1300]
//   → <thư-mục-ra>/<id>-0.png, -1.png … (dải trên cùng là trang đầu SAU khi bấm mở), <id>-open.png (màn mở thiệp hai bên)
// Ảnh chỉ để đối chiếu nội bộ, không đưa vào repo.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const [,, SLUG, ID, OUT, PORT = '3212', BAND = '1300'] = process.argv;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DBG = 9500 + Math.floor(Math.random() * 400);
const W = +(process.env.ZLW || 375), H = +BAND; // ZLW=768 / 1280: kiểm ở máy tính bảng, máy tính
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const open = new Promise((r) => { ws.onopen = r; });
  return { open, send: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }), close: () => ws.close() };
}
const ev = async (c, expr) => { await c.send('Page.bringToFront'); const r = await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
const shot = async (c) => { await c.send('Page.bringToFront'); await sleep(150); return (await c.send('Page.captureScreenshot', { format: 'png' })).result.data; };

(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'zlshot-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${prof}`, `--remote-debugging-port=${DBG}`, 'about:blank'], { stdio: 'ignore' });
  let ok = false;
  for (let i = 0; i < 240 && !ok; i++) { try { await (await fetch(`http://127.0.0.1:${DBG}/json/version`)).json(); ok = true; } catch { await sleep(250); } }
  if (!ok) { console.error('Chrome không lên'); proc.kill(); process.exit(1); }
  const page = async () => { const t = await (await fetch(`http://127.0.0.1:${DBG}/json/new?about:blank`, { method: 'PUT' })).json(); const c = cdp(t.webSocketDebuggerUrl); await c.open; await c.send('Page.enable'); await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 768 }); return c; };
  // --- bản gốc ---
  const a = await page();
  await a.send('Page.navigate', { url: `https://zenlove.me/iframes/${SLUG}` }); await sleep(6000);
  const aOpen = await shot(a);
  await ev(a, `(() => { const b = [...document.querySelectorAll('button,[role=button],div,span')].find((x) => /^(mở thiệp|mở thư|chạm để mở|nhấn để mở|mở)$/i.test((x.innerText || '').trim())); if (b) b.click(); else { const c = document.elementFromPoint(187, 300); c && c.click(); } })()`);
  await sleep(3500);
  await ev(a, `(() => { document.querySelectorAll('body *').forEach((e) => { const s = getComputedStyle(e); if (s.position === 'fixed' && e.getBoundingClientRect().height < 500) e.style.visibility = 'hidden'; }); })()`);
  const aH = await ev(a, `(() => { const k = document.querySelector('.zl-keep-light'); const sc = [...document.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 100); window.__sv = (k && sc.find((e) => e.contains(k))) || sc.sort((p, q) => q.scrollHeight - p.scrollHeight)[0] || document.scrollingElement; return window.__sv.scrollHeight; })()`);
  // --- bản dựng lại ---
  const b = await page();
  await b.send('Page.navigate', { url: `http://localhost:${PORT}/demo/${ID}` }); await sleep(3500);
  const bOpen = await shot(b);
  await ev(b, `(() => { const o = document.getElementById('openBtn'); o && o.click(); })()`); await sleep(1800);
  await ev(b, `(() => { const s = document.createElement('style'); s.textContent = '.reveal{transition:none!important}html{scroll-behavior:auto!important}.demobar,.music-btn{display:none!important}'; document.head.appendChild(s); document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); })()`);
  const bH = await ev(b, 'document.documentElement.scrollHeight');
  const N = Math.ceil(Math.max(aH || 0, bH || 0) / H);
  const comp = await page();
  await comp.send('Emulation.setDeviceMetricsOverride', { width: W * 2 + 12, height: H, deviceScaleFactor: 1, mobile: false });
  const compose = async (l, r, name) => {
    await ev(comp, `(async () => { document.body.style.cssText = 'margin:0;background:#888;display:flex;gap:12px'; document.body.innerHTML = '<img src="data:image/png;base64,${l}"><img src="data:image/png;base64,${r}">'; await Promise.all([...document.images].map((i) => i.decode())); })()`);
    fs.writeFileSync(path.join(OUT, name), Buffer.from(await shot(comp), 'base64'));
  };
  await compose(aOpen, bOpen, `${ID}${W === 375 ? "" : "-w" + W}-open.png`);
  for (let i = 0; i < Math.min(N, 12); i++) {
    const L = (m) => process.env.DEBUG && console.log(i, m, Date.now() % 100000); L("a"); await ev(a, `window.__sv.scrollTop = ${i * H}`); L("b"); await ev(b, `window.scrollTo(0, ${i * H})`); L("s");
    await sleep(2200);
    await compose(await shot(a), await shot(b), `${ID}${W === 375 ? "" : "-w" + W}-${i}.png`);
  }
  console.log(`${OUT}/${ID}-open.png + ${Math.min(N, 12)} dải (gốc cao ${aH}px, bản dựng ${bH}px)`);
  a.close(); b.close(); comp.close(); proc.kill(); await sleep(300); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* */ }
})();
