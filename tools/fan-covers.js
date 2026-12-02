// Chụp ảnh bìa cho quạt thiệp đầu trang chủ: thiệp dựng bằng chính bộ ảnh polaroid bay vào khung (public/demo/fan-1..4.jpg,
// tham số ?anh=fan của /demo/<mẫu>) → public/demo/fan-<mẫu>.jpg, cùng khung 390×693 như ảnh bìa mẫu (tools/previews.js).
// Chạy lại khi đổi mẫu trong quạt (public/index.html, #fan) hoặc đổi bộ ảnh:  node tools/fan-covers.js [http://localhost:3210]
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const [,, BASE = 'http://localhost:3210', ONLY] = process.argv; // ONLY: "mẫu:màu,mẫu:màu" để chụp thử mẫu khác
const FAN = [['anhdo', 'do-do', 1], ['hanthu', 'nau-kem', 2], ['bienxanh', 'xanh-bien', 3], ['rongngoc', 'xanh-reu', 1], ['dentrang', 'den-trang', 2]]; // [mẫu, màu, ảnh bìa thứ mấy] // mẫu có màn đầu là thiệp chính (ảnh + tên), không phải phong bì // cùng danh sách với #fan
const LIST = ONLY ? ONLY.split(',').map((x) => x.split(':')) : FAN;
const W = 390, H = 693, DPR = 1.5, PORT = 9412;
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome — đặt biến CHROME=đường dẫn'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'public', 'demo');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fan-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${prof}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  const done = async (code) => { try { proc.kill(); } catch (e) { /* đã tắt */ } await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { /* bỏ qua */ } process.exit(code); };
  let targets;
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(200); } }
  if (!targets) { console.error('Chrome không lên'); return done(1); }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = {};
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  for (const [tpl, pal, bia = 1] of LIST) {
    await send('Page.navigate', { url: `${BASE}/demo/${tpl}?palette=${pal}&preview=1&anh=fan&bia=${bia}` });
    await sleep(2200);
    await send('Runtime.evaluate', { expression: `(async()=>{document.querySelectorAll('.pv-x').forEach(e=>e.remove());document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in'));await document.fonts.ready;await Promise.all([...document.images].map(i=>i.complete?null:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,4000)})));await new Promise(r=>setTimeout(r,800));})()`, awaitPromise: true });
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
    const file = path.join(OUT, `fan-${tpl}.jpg`);
    fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
    console.log(`✓ ${tpl}: ${Math.round(fs.statSync(file).size / 1024)}KB`);
  }
  done(0);
})();
