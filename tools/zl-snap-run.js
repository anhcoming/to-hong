// Chụp bố cục hàng loạt mẫu zenlove bằng Chrome ẩn (không cần tiện ích / quyền mạng nội bộ).
// Dùng: node tools/zl-snap-run.js <danh-sách-slug.txt> <thư-mục-ra> [song-song=3]
// Mẫu đã có file <slug>.json trong thư mục ra thì bỏ qua (chạy lại được khi đứt giữa chừng).
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const [,, LIST, OUTDIR, PAR = '3'] = process.argv;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9433;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SNAP = fs.readFileSync(path.join(__dirname, 'zl-snap.js'), 'utf8');
fs.mkdirSync(OUTDIR, { recursive: true });
// STATS=1: không chụp lại, chỉ bổ sung imgStats (độ trong suốt, màu trung bình) cho các bản chụp đã có
const STATS = process.env.STATS === '1';
const slugs = fs.readFileSync(LIST, 'utf8').split(/\s+/).filter(Boolean).filter((s) => {
  const f = path.join(OUTDIR, s + '.json');
  if (!STATS) return !fs.existsSync(f);
  return fs.existsSync(f) && !JSON.parse(fs.readFileSync(f, 'utf8')).imgStats;
});
const imgUrls = (j) => [...new Set([...(j.canvas ? j.canvas.items : []).filter((i) => i.t === 'img').map((i) => i.src), ...(j.opener || []).map((o) => o.img).filter(Boolean)])];

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const open = new Promise((r) => { ws.onopen = r; });
  return { open, send: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }), close: () => ws.close() };
}

(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'zlsnap-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion', `--user-data-dir=${prof}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let ok = false;
  for (let i = 0; i < 240 && !ok; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ok = true; } catch { await sleep(250); } }
  if (!ok) { console.error('Chrome không lên'); proc.kill(); process.exit(1); }
  const queue = [...slugs]; let n = 0;
  async function worker(k) {
    const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const c = cdp(t.webSocketDebuggerUrl); await c.open;
    await c.send('Emulation.setDeviceMetricsOverride', { width: 400, height: 800, deviceScaleFactor: 1, mobile: true });
    await c.send('Page.enable'); await c.send('Page.bringToFront'); await c.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await c.send('Page.navigate', { url: 'https://zenlove.me/templates' }); await sleep(5000);
    await c.send('Runtime.evaluate', { expression: SNAP });
    while (queue.length) {
      const slug = queue.shift();
      if (STATS) {
        try {
          const f = path.join(OUTDIR, slug + '.json'), j = JSON.parse(fs.readFileSync(f, 'utf8'));
          const r = await c.send('Runtime.evaluate', { expression: `__zlImgStats(${JSON.stringify(imgUrls(j))})`, awaitPromise: true, returnByValue: true, timeout: 120000 });
          j.imgStats = JSON.parse(r.result.result.value); fs.writeFileSync(f, JSON.stringify(j));
          console.log(`${++n}/${slugs.length} ✓ stats ${slug} ${Object.keys(j.imgStats).length}`);
        } catch (e) { console.log(`✗ ${slug} ${e.message}`); }
        continue;
      }
      try {
        const r = await c.send('Runtime.evaluate', { expression: `__zlSnap(${JSON.stringify(slug)})`, awaitPromise: true, returnByValue: true, timeout: 120000 });
        const v = r.result && r.result.result && r.result.result.value;
        if (!v) throw new Error(JSON.stringify(r.result && (r.result.exceptionDetails || r.result)).slice(0, 300));
        fs.writeFileSync(path.join(OUTDIR, slug + '.json'), v);
        const j = JSON.parse(v);
        console.log(`${++n}/${slugs.length} ✓ ${slug} ${j.kind} ${j.canvas ? j.canvas.items.length + ' items h=' + j.canvas.h : (j.sections || []).length + ' sections'}`);
      } catch (e) { console.log(`✗ ${slug} ${e.message}`); }
    }
    c.close();
  }
  await Promise.all(Array.from({ length: +PAR }, (_, k) => worker(k)));
  proc.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* */ }
})();
