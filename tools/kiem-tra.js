#!/usr/bin/env node
// Một lệnh kiểm tra trước khi push (giai đoạn 9 của docs/ke-hoach-ra-loi.md):
//   1. npm test (máy chủ + dữ liệu tạm: đơn hàng, quyền, mẫu nhập, sửa trường…)
//   2. bật máy chủ tạm, mở Chrome ẩn, chạy trang /kiem-tra: quét giao diện 49 mẫu và thử bấm sửa trực tiếp trên thiệp
// Dùng: npm run kiem-tra            (đủ: 4 bộ dữ liệu × 360px + 2 bộ ở 320/412px + thử bấm sửa)
//       npm run kiem-tra -- --nhanh  (bộ "dai" ở 360px + thử bấm sửa bộ "dai")
// Thoát mã 1 nếu có lỗi (trừ các chỗ cố ý trong ALLOW).
const { spawn, execSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');

const ROOT = path.join(__dirname, '..');
const QUICK = process.argv.includes('--nhanh');
// chỗ cố ý của thiết kế (không tính là lỗi)
const ALLOW = [/^catdan\|.*Xé băng keo/];
const RUNS = QUICK
  ? [{ q: 'bo=dai&co=360', name: 'giao diện (dài, 360px)' }, { q: 'bo=dai&co=360&sua=2', name: 'bấm sửa (dài)' }]
  : [
    { q: 'bo=dai,thieu,cuc,khonganh&co=360', name: 'giao diện 4 bộ dữ liệu, 360px' },
    { q: 'bo=dai,cuc&co=320,412', name: 'giao diện 320 / 412px' },
    { q: 'bo=dai,cuc&co=1280', name: 'giao diện máy tính 1280px' },
    { q: 'bo=dai,cuc&co=360&sua=1', name: 'khung xem trước trình sửa' },
    { q: 'bo=dai,thieu,cuc&co=360&sua=2', name: 'bấm sửa trực tiếp' },
  ];

const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
function chromePath() {
  const c = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return process.env.CHROME || c.find((p) => fs.existsSync(p));
}

// Chrome DevTools Protocol qua WebSocket có sẵn của Node (≥ 22)
async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const wait = new Map();
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((ok) => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  return { send, evaluate, close: () => ws.close() };
}

(async () => {
  const t0 = Date.now();
  console.log('▶ npm test');
  try { execSync('npm test', { cwd: ROOT, stdio: 'inherit' }); } catch (e) { console.error('✗ npm test lỗi — dừng'); process.exit(1); }

  const chrome = chromePath();
  if (!chrome) { console.error('✗ Không tìm thấy Chrome (đặt biến CHROME=đường dẫn)'); process.exit(1); }
  const port = await freePort(), dbg = await freePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-kt-'));
  const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, BASE_URL: `http://localhost:${port}` }, stdio: 'ignore' });
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-kt-chrome-'));
  const ch = spawn(chrome, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--no-first-run', '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' });
  const stop = () => { try { srv.kill(); } catch (e) { /* bỏ qua */ } try { ch.kill(); } catch (e) { /* bỏ qua */ } };
  process.on('exit', stop);

  // chờ máy chủ + Chrome sẵn sàng
  for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/version`); if (r.ok) break; } catch (e) { /* chưa lên */ } await sleep(500); }
  let ws = null;
  for (let i = 0; i < 60 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json(); const pg = l.find((x) => x.type === 'page'); if (pg) ws = pg.webSocketDebuggerUrl; } catch (e) { /* chưa lên */ } if (!ws) await sleep(500); }
  if (!ws) { console.error('✗ Không mở được Chrome'); process.exit(1); }
  const c = await cdp(ws);
  await c.send('Page.enable');

  let failed = 0;
  for (const run of RUNS) {
    const url = `http://127.0.0.1:${port}/kiem-tra?${run.q}&tu-chay=1`;
    process.stdout.write(`▶ ${run.name} … `);
    await c.send('Page.navigate', { url });
    await sleep(3000);
    let prog = '';
    for (let i = 0; i < 2400; i++) { prog = await c.evaluate("(document.querySelector('#prog')||{}).textContent||''"); if (/^Xong/.test(prog)) break; await sleep(1500); }
    const res = await c.evaluate(`(function(){var R=window.__ktRes||{},o=[];for(var k in R)R[k].forEach(function(x){if(x.lv==='bad')o.push(k.replace(/^(sua|bam):/,'')+' '+x.msg)});return o})()`) || [];
    const bad = [...new Set(res)].filter((m) => !ALLOW.some((rx) => rx.test(m)));
    console.log(`${prog} — ${bad.length ? bad.length + ' lỗi' : 'sạch'}`);
    bad.slice(0, 40).forEach((m) => console.log('   ✗ ' + m));
    failed += bad.length;
  }
  c.close(); stop();
  const min = Math.round((Date.now() - t0) / 60000);
  if (failed) { console.error(`✗ Còn ${failed} lỗi (${min} phút)`); process.exit(1); }
  console.log(`✓ Kiểm tra đủ: npm test + quét giao diện + bấm sửa đều sạch (${min} phút)`);
  process.exit(0);
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
