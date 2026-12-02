// Kiểm thử nhanh toàn bộ luồng chính trên một kho dữ liệu tạm.
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'thiep-test-'));
process.env.BASE_URL = 'http://localhost';
process.env.ALLOW_EMAIL_SIGNUP = '1'; // bài kiểm thử tạo tài khoản bằng email (ngoài thực tế đã đóng khi có Google / Facebook)
process.env.ADMIN_PASSWORD = 'mat-khau-quan-tri';
process.env.SEPAY_API_KEY = 'khoa-sepay-thu';
const server = require('../server');
const config = require('../config.json'); // giá thiệp đọc từ cấu hình (đổi giá không phải sửa bài kiểm thử)

let base;
const jar = {};
async function call(who, method, url, body, extra = {}) {
  const headers = { ...extra };
  if (jar[who]) headers.cookie = jar[who];
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  // gộp cookie theo tên (một phản hồi có thể đặt nhiều cookie, vd. phiên quản trị + cn_me)
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')].filter(Boolean);
  if (sc.length) {
    const m = new Map((jar[who] || '').split('; ').filter(Boolean).map((p) => [p.split('=')[0], p]));
    sc.forEach((c) => { const p = c.split(';')[0], k = p.split('=')[0]; if (/max-age=0/i.test(c) || p === k + '=') m.delete(k); else m.set(k, p); });
    jar[who] = [...m.values()].join('; ');
  }
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  base = `http://127.0.0.1:${server.address().port}`;
  let r;

  // trang tĩnh + mẫu
  assert.equal((await call('x', 'GET', '/')).status, 200);
  r = await call('x', 'GET', '/demo/dodam');
  assert.equal(r.status, 200);
  assert.match(r.text, /Gia Huy/);
  assert.match(r.text, /Bính Ngọ/, 'phải có âm lịch');
  assert.match(r.text, /class="cal-grid"/, 'phải có lịch tháng');
  assert.match(r.text, /class="dd-tl"/, 'lịch trình dạng dòng thời gian');
  // mọi mẫu × mọi bảng màu phải dựng được, có nút mở thiệp, nhóm hợp lệ
  const meta = (await call('x', 'GET', '/api/meta')).json;
  const groupIds = meta.templateGroups.map((g) => g.id);
  for (const t of meta.templates) {
    assert.ok(groupIds.includes(t.group), `mẫu ${t.id}: nhóm "${t.group}" không tồn tại`);
    for (const p of t.palettes) {
      r = await call('x', 'GET', `/demo/${t.id}?palette=${p.id}`);
      assert.equal(r.status, 200, `mẫu ${t.id}/${p.id}`);
      assert.match(r.text, /id="openBtn"/, `mẫu ${t.id}: thiếu nút mở thiệp`);
      // mẫu có thể xem thử bằng tên riêng (demo.groom) cho giống trang gốc
      const demoName = (require(`../templates/${t.id}`).demo?.groom || {}).name || 'Gia Huy';
      assert.ok(r.text.includes(demoName), `mẫu ${t.id}: thiếu tên`);
    }
  }
  assert.equal((await call('x', 'GET', '/demo/dodam-1.jpg')).status, 200, 'ảnh mẫu phải tải được');
  // dạng URL Vercel gửi tới hàm sau khi rewrite (vercel.json)
  r = await call('x', 'GET', '/api/index.js?palette=dem&__p=%2Fapi%2Fmeta&path=api%2Fmeta');
  assert.equal(r.status, 200, 'URL rewrite của Vercel phải về đúng đường dẫn gốc');
  assert.ok(r.json.templates, 'URL rewrite của Vercel phải trả /api/meta');
  assert.equal((await call('x', 'GET', '/../server.js')).status, 404);
  r = await call('x', 'GET', '/mau-thiep');
  assert.equal(r.status, 200, 'trang bộ sưu tập mẫu');
  assert.match(r.text, /id="fStyle"/);

  // tài khoản người dùng đều là khách; quản trị vào bằng mật khẩu riêng (phiên 'qt' tách khỏi tài khoản)
  r = await call('admin', 'POST', '/api/auth/register', { email: 'admin@test.vn', password: '123456', name: 'Admin' });
  assert.equal(r.json.user.isAdmin, undefined, 'tài khoản đầu tiên không còn là quản trị');
  assert.equal((await call('qt', 'GET', '/api/admin/overview')).status, 403);
  assert.equal((await call('qt', 'POST', '/api/admin/login', { password: 'sai' })).status, 401);
  assert.equal((await call('qt', 'POST', '/api/admin/login', { password: 'mat-khau-quan-tri' })).status, 200);
  assert.equal((await call('qt', 'GET', '/api/admin/session')).json.admin, true);
  r = await call('u', 'POST', '/api/auth/register', { email: 'cuoi@test.vn', password: '123456' });
  assert.equal((await call('u', 'POST', '/api/auth/register', { email: 'cuoi@test.vn', password: '123456' })).status, 409);
  assert.equal((await call('anon', 'GET', '/api/cards')).status, 401);
  assert.equal((await call('u2', 'POST', '/api/auth/login', { email: 'cuoi@test.vn', password: 'sai' })).status, 401);

  // tạo + sửa thiệp
  r = await call('u', 'POST', '/api/cards', { template: 'dodam' });
  const id = r.json.card.id;
  assert.equal((await call('u', 'POST', `/api/cards/${id}/publish`, {})).status, 400, 'chưa có tên thì không được phát hành');
  const data = r.json.card.data;
  data.groom.name = 'Tuấn <script>';
  data.bride.name = 'Lan';
  data.date = '2026-12-20';
  data.cover = 'javascript:alert(1)';
  r = await call('u', 'PUT', `/api/cards/${id}`, { data, slug: 'tuan-lan' });
  assert.equal(r.json.card.slug, 'tuan-lan');
  assert.equal(r.json.card.data.cover, '', 'link ảnh nguy hiểm bị loại');
  assert.equal((await call('admin', 'GET', `/api/cards/${id}`)).status, 404, 'người khác không xem được thiệp');

  // nháp: khách chưa mở được, chủ thiệp xem trước được
  assert.equal((await call('anon', 'GET', '/t/tuan-lan')).status, 404);
  r = await call('u', 'GET', '/t/tuan-lan?preview=1');
  assert.equal(r.status, 200);
  assert.ok(!r.text.includes('Tuấn <script>'), 'tên phải được escape');

  // phát hành + khách mời
  r = await call('u', 'POST', `/api/cards/${id}/publish`, {});
  assert.equal(r.json.card.status, 'published');
  r = await call('u', 'POST', `/api/cards/${id}/guests`, { names: 'Anh Hùng\nChị Mai' });
  assert.equal(r.json.added, 2);
  const tooMany = Array.from({ length: 30 }, (_, i) => 'Khách số ' + i).join('\n');
  assert.equal((await call('u', 'POST', `/api/cards/${id}/guests`, { names: tooMany })).status, 200, 'danh sách khách (sổ tay) không giới hạn');
  r = await call('u', 'GET', `/api/cards/${id}/guests`);
  const guest = r.json.guests[0];
  const lateGuest = r.json.guests[25];
  assert.equal(guest.locked, true, 'bản xem thử (chưa trả tiền): chưa có link tên riêng từng khách');
  assert.equal(lateGuest.locked, true);
  r = await call('anon', 'GET', `/t/tuan-lan/${guest.code}`);
  assert.equal(r.status, 200, 'bản xem thử không bao giờ bị khoá link');
  assert.ok(!r.text.includes('Kính mời Anh Hùng') && !/class="[^"]*guest[^"]*"[^>]*>\s*Anh Hùng/.test(r.text), 'bản xem thử → lời mời chung');
  assert.match(r.text, /Bản xem thử/);

  // khách xác nhận + chúc
  assert.equal((await call('anon', 'POST', '/api/public/tuan-lan/rsvp', { name: 'Anh Hùng', attending: 'yes', count: 2, side: 'trai', g: guest.code })).status, 200);
  assert.equal((await call('anon', 'POST', '/api/public/tuan-lan/wish', { name: 'Mai', message: 'Hạnh phúc nhé!' })).status, 200);
  assert.equal((await call('anon', 'POST', '/api/public/tuan-lan/wish', { name: '', message: '' })).status, 400);
  r = await call('u', 'GET', `/api/cards/${id}/responses`);
  assert.equal(r.json.rsvps.length, 1);
  assert.equal(r.json.wishes.length, 1);
  r = await call('u', 'GET', `/api/cards/${id}/rsvps.csv`);
  assert.match(r.text, /Anh Hùng/);
  r = await call('u', 'GET', '/api/cards');
  assert.equal(r.json.cards[0].rsvpYes, 2);
  assert.equal(r.json.cards[0].views, 1);
  // xác nhận ghi ngược vào danh sách khách của sổ tay
  r = await call('u', 'GET', '/api/wedding/guests');
  const hung = r.json.guests.find((g) => g.name === 'Anh Hùng');
  assert.equal(hung.rsvp.attending, 'yes');
  assert.equal(hung.count, 2);
  await call('anon', 'POST', '/api/public/tuan-lan/rsvp', { name: 'Bác Tư', attending: 'yes', count: 3, side: 'gai' });
  r = await call('u', 'GET', '/api/wedding/guests');
  assert.equal(r.json.guests.find((g) => g.name === 'Bác Tư').group, 'Tự xác nhận qua thiệp', 'khách xác nhận qua link chung được thêm vào danh sách');
  assert.equal(r.json.stats.yesPeople, 5);

  // thanh toán
  assert.equal((await call('u', 'POST', `/api/cards/${id}/order`, { coupon: 'CHAOMUNG' })).status, 400, 'không còn mã CHAOMUNG công khai');
  await call('qt', 'PUT', '/api/admin/settings', { coupons: { GIAMRIENG: '30000' } }); // mã riêng do quản trị tạo
  r = await call('u', 'POST', `/api/cards/${id}/order`, { coupon: 'giamrieng' });
  const order = r.json.order;
  assert.equal(order.amount, config.price - 30000);
  assert.match(order.qr, /img\.vietqr\.io/);
  assert.equal((await call('anon', 'POST', `/api/orders/${order.code}/claim`)).status, 401, 'người ngoài không báo chuyển khoản hộ được');
  r = await call('u', 'POST', `/api/orders/${order.code}/claim`);
  assert.ok(r.json.order.claimedAt);
  assert.equal((await call('u', 'GET', '/api/admin/overview')).status, 403);
  r = await call('qt', 'GET', '/api/admin/overview');
  const oid = r.json.orders[0].id;
  assert.equal((await call('qt', 'POST', `/api/admin/orders/${oid}/confirm`)).status, 200);
  r = await call('u', 'GET', `/api/cards/${id}`);
  assert.equal(r.json.card.paid, true);
  r = await call('anon', 'GET', `/t/tuan-lan/${lateGuest.code}`);
  assert.ok(r.text.includes(lateGuest.name), 'đã kích hoạt thì mọi khách có link riêng');
  r = await call('anon', 'GET', '/t/tuan-lan');
  assert.ok(!r.text.includes('Bản dùng thử'));

  // màn hình LED
  assert.equal((await call('x', 'GET', '/led/demo?ratio=9:16&effect=hoa')).status, 200);
  assert.equal((await call('x', 'GET', '/led/led.js')).status, 200, 'file JS của màn LED phải tải được');
  assert.equal((await call('anon', 'GET', '/led/tuan-lan')).status, 404, 'chưa tạo màn LED');
  r = await call('u', 'PUT', `/api/cards/${id}`, { led: {} });
  assert.equal(r.json.card.ledConfig.kicker, 'Lễ Thành Hôn');
  assert.equal(r.json.card.led.created, true);
  r = await call('u', 'PUT', `/api/cards/${id}`, { led: { ratio: '9:16', effect: 'xau', density: 99, paid: true } });
  assert.equal(r.json.card.ledConfig.ratio, '9:16');
  assert.equal(r.json.card.ledConfig.effect, 'dembac', 'hiệu ứng lạ bị thay bằng mặc định');
  assert.equal(r.json.card.ledConfig.density, 3);
  assert.equal(r.json.card.led.paid, false, 'không tự kích hoạt được qua API sửa');
  assert.equal((await call('anon', 'GET', '/led/tuan-lan')).status, 403, 'chưa kích hoạt: link trình chiếu khoá');
  r = await call('u', 'GET', '/led/tuan-lan?preview=1', undefined, { 'sec-fetch-dest': 'iframe' });
  assert.equal(r.status, 200);
  assert.match(r.text, /class="wmt"/, 'bản dùng thử: chữ chìm phủ khắp màn');
  assert.match(r.text, /class="wmt" aria-hidden="true" style="opacity:\.07"/, 'đang sửa / xem trước: chữ chìm mờ hơn');
  // màn mẫu không chữ chìm, kể cả khi tự điền tên (27/11, chủ web chọn); trang chống nhúng khung
  r = await call('anon', 'GET', '/led/demo?groom=A&bride=B');
  assert.ok(!r.text.includes('class="wmt"'), 'demo màn LED có tên riêng không chữ chìm');
  assert.ok(!(await call('anon', 'GET', '/led/demo')).text.includes('class="wmt"'), 'demo mặc định không chữ chìm');
  assert.match((await call('anon', 'GET', '/video/demo?groom=A')).text, /"trial":false/, 'demo slide có tên riêng không phải bản xem thử');
  r = await call('anon', 'GET', '/led/tuan-lan?xem=1');
  assert.equal(r.status, 200, 'link xem thử gửi vợ/chồng mở được');
  assert.match(r.text, /class="wmt"/, 'link xem thử luôn có chữ chìm');
  assert.ok(!r.text.includes('style="opacity:.07"'), 'link xem thử giữ chữ chìm đậm như cũ');
  assert.match(r.text, /"review":true/, 'link xem thử không phủ lớp cần kích hoạt');
  assert.ok(!r.text.includes('Tuấn <script>'), 'tên trên màn LED phải được escape');
  assert.equal((await call('u', 'POST', `/api/cards/${id}/order`, { product: 'led', coupon: 'GIAMRIENG' })).status, 400, 'mã giảm giá chỉ cho thiệp');
  r = await call('u', 'POST', `/api/cards/${id}/order`, { product: 'led' });
  assert.equal(r.json.order.amount, 69000);
  assert.match(r.json.order.code, /^LD/);
  r = await call('qt', 'GET', '/api/admin/overview');
  const ledOrder = r.json.orders.find((o) => o.product === 'led');
  await call('qt', 'POST', `/api/admin/orders/${ledOrder.id}/confirm`);
  r = await call('u', 'GET', `/api/cards/${id}`);
  assert.equal(r.json.card.led.paid, true);
  assert.ok(!(await call('anon', 'GET', '/led/tuan-lan')).text.includes('Bản dùng thử'));
  assert.equal((await call('u', 'POST', `/api/cards/${id}/order`, { product: 'led' })).status, 400, 'đã kích hoạt thì không tạo đơn nữa');
  for (const p of ['/man-hinh-led-dam-cuoi', `/sua-led/${id}`]) assert.equal((await call('u', 'GET', p)).status, 200, p);

  // video dạm ngõ
  for (const p of ['/video/demo', '/video/demo?template=dao&photo=1', '/video/engine.js', '/js/lunar.js', '/video-dam-ngo', `/sua-video/${id}`]) {
    assert.equal((await call('u', 'GET', p)).status, 200, p);
  }
  assert.match((await call('x', 'GET', '/js/lunar.js')).text, /window\.Lunar/);
  r = await call('u', 'PUT', `/api/cards/${id}`, { video: {} });
  const vc = r.json.card.videoConfig;
  assert.equal(vc.event.kind, 'Lễ Dạm Ngõ');
  assert.equal(vc.scenes.length, 3);
  assert.ok(vc.scenes[0].lines.some((l) => l.text === '{chu_re}'), 'nội dung mặc định dùng biến');
  vc.scenes[0].lines[0] = { text: 'Lễ Ăn Hỏi', font: 'kieu-la', size: 9999, color: 'red', tone: 'x' };
  vc.template = 'dao';
  vc.event.date = '2026-11-22';
  r = await call('u', 'PUT', `/api/cards/${id}`, { video: { ...vc, paid: true, mp4: '/uploads/x.mp4' } });
  const l0 = r.json.card.videoConfig.scenes[0].lines[0];
  assert.deepEqual([l0.font, l0.size, l0.color, l0.tone], ['serif', 220, '', 'main'], 'dòng chữ được lọc');
  assert.equal(r.json.card.videoConfig.template, 'dao');
  assert.equal(r.json.card.video.paid, false);
  assert.equal(r.json.card.video.mp4, null, 'không tự gán file MP4 qua API sửa');
  assert.equal((await call('anon', 'GET', '/video/tuan-lan')).status, 403, 'video chưa kích hoạt: link chiếu khoá');
  assert.equal((await call('u', 'POST', `/api/cards/${id}/video/export`)).status, 402, 'chưa kích hoạt thì không xuất MP4');
  r = await call('u', 'POST', `/api/cards/${id}/order`, { product: 'video' });
  assert.equal(r.json.order.amount, 69000);
  assert.match(r.json.order.code, /^VD/);
  // SePay báo tiền về → tự kích hoạt
  const vcode = r.json.order.code;
  const sepay = async (body, key = 'khoa-sepay-thu') => {
    const res = await fetch(base + '/api/pay/sepay', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Apikey ${key}` }, body: JSON.stringify(body) });
    return { status: res.status, json: await res.json() };
  };
  const spaced = vcode.slice(0, 4).toLowerCase() + '-' + vcode.slice(4).toLowerCase();
  assert.equal((await sepay({ id: 1, transferType: 'in', transferAmount: 69000, content: vcode }, 'sai')).status, 401, 'sai khoá SePay');
  assert.equal((await call('anon', 'GET', `/api/orders/${vcode}`)).status, 401, 'người ngoài không xem được đơn');
  assert.equal((await sepay({ id: 2, transferType: 'out', transferAmount: 69000, content: vcode })).json.skipped, true, 'bỏ qua tiền ra');
  assert.equal((await sepay({ id: 3, transferType: 'in', transferAmount: 50000, content: 'chuyen tien linh tinh' })).json.result, 'unmatched');
  assert.equal((await sepay({ id: 4, transferType: 'in', transferAmount: 20000, content: `MBVCB.123.${spaced}.CT tu 0123` })).json.result, 'underpaid');
  r = await call('u', 'GET', `/api/orders/${vcode}`);
  assert.equal(r.json.order.status, 'pending');
  assert.match(r.json.order.bankNote, /thiếu 49\.000đ/);
  assert.equal((await call('u', 'GET', `/api/cards/${id}`)).json.card.video.paid, false, 'thiếu tiền thì chưa kích hoạt');
  assert.equal((await sepay({ id: 5, transferType: 'in', transferAmount: 69000, content: `ND ${spaced} chuyen khoan` })).json.result, 'paid');
  assert.equal((await sepay({ id: 5, transferType: 'in', transferAmount: 69000, content: vcode })).json.duplicate, true, 'SePay gửi lại cùng giao dịch');
  r = await call('u', 'GET', `/api/orders/${vcode}`);
  assert.equal(r.json.order.status, 'paid');
  assert.equal(r.json.order.paidVia, 'sepay');
  assert.equal((await sepay({ id: 6, transferType: 'in', transferAmount: 69000, content: vcode })).json.result, 'already-paid', 'trả hai lần');
  r = await call('qt', 'GET', '/api/admin/orders?q=' + vcode);
  assert.deepEqual(r.json.orders[0].sepay.map((t) => [t.result, t.amount]), [['already-paid', 69000], ['paid', 69000], ['underpaid', 20000]], 'cột SePay: giao dịch khớp đơn, mới nhất trước');
  assert.equal(r.json.orders[0].site.slug, 'tuan-lan', 'đơn kèm đường dẫn thiệp web');
  r = await call('u', 'GET', `/api/cards/${id}`);
  assert.equal(r.json.card.video.paid, true);
  assert.equal(r.json.card.led.paid, true, 'kích hoạt video không ảnh hưởng màn LED');
  r = await call('anon', 'GET', '/video/tuan-lan');
  assert.equal(r.status, 200, 'kích hoạt xong: link chiếu mở được');
  assert.ok(!r.text.includes('Tuấn <script>'), 'tên trong video phải được escape');
  assert.match(r.text, /"trial":false/);
  // đã chiếu thật (đã chốt): "Khôi phục mặc định" bị chặn như mọi lần sửa khác (trước đây vẫn ghi đè chữ của slide đã chốt)
  r = await call('u', 'POST', `/api/cards/${id}/video/reset`);
  assert.equal(r.status, 409, 'slide đã chốt: không khôi phục mặc định được');

  // xuất MP4 thật (cần ffmpeg)
  const { execFileSync } = require('child_process');
  const webm = path.join(process.env.DATA_DIR, 'in.webm');
  let haveFfmpeg = true;
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=320x180:d=1:r=30', '-c:v', 'libvpx', webm]); } catch { haveFfmpeg = false; }
  if (haveFfmpeg) {
    const res = await fetch(`${base}/api/cards/${id}/video/export?loops=2`, { method: 'POST', headers: { cookie: jar.u, 'content-type': 'video/webm' }, body: fs.readFileSync(webm) });
    const out = await res.json();
    assert.equal(res.status, 200, JSON.stringify(out));
    assert.match(out.url, /^\/uploads\/.+\.mp4$/);
    const mp4 = await fetch(base + out.url);
    assert.equal(mp4.headers.get('content-type'), 'video/mp4');
    const probe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,codec_name:format=duration', '-of', 'csv=p=0', path.join(process.env.DATA_DIR, 'uploads', path.basename(out.url))]).toString();
    assert.match(probe, /h264,1920,1080/);
    assert.ok(parseFloat(probe.trim().split(/\s+/).pop()) >= 1.9, 'lặp 2 vòng ≈ 2 giây: ' + probe);
    // luồng H.264 thô (đường xuất nhanh bằng WebCodecs của trình duyệt)
    const raw = path.join(process.env.DATA_DIR, 'in.h264');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=640x360:d=1:r=30', '-c:v', 'libx264', '-f', 'h264', raw]);
    const res2 = await fetch(`${base}/api/cards/${id}/video/export`, { method: 'POST', headers: { cookie: jar.u, 'content-type': 'video/h264' }, body: fs.readFileSync(raw) });
    const out2 = await res2.json();
    assert.equal(res2.status, 200, JSON.stringify(out2));
    assert.ok(!fs.existsSync(path.join(process.env.DATA_DIR, 'uploads', path.basename(out.url))), 'bản MP4 cũ được dọn');
    const probe2 = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,codec_name:format=duration', '-of', 'csv=p=0', path.join(process.env.DATA_DIR, 'uploads', path.basename(out2.url))]).toString();
    assert.match(probe2, /h264,1920,1080/);
    assert.ok(Math.abs(parseFloat(probe2.trim().split(/\s+/).pop()) - 1) < 0.1, 'h264 thô 30 khung = 1 giây: ' + probe2);
    console.log('  ✓ xuất MP4 Full HD qua ffmpeg (WebM và H.264 thô)');
  } else console.log('  (bỏ qua kiểm thử xuất MP4 — máy không có ffmpeg)');

  // sổ tay cưới
  for (const p of ['/so-tay', '/so-tay-cuoi', '/tham-gia/abc', '/manifest.webmanifest', '/sw.js']) assert.equal((await call('u', 'GET', p)).status, 200, p);
  r = await call('u', 'GET', '/api/wedding');
  assert.equal(r.json.wedding.couple.bride.name, 'Lan', 'thiệp cũ đồng bộ thông tin đôi vào sổ tay');
  assert.equal(r.json.wedding.date, '2026-12-20');
  assert.equal(r.json.cards.length, 1);
  r = await call('u', 'GET', '/api/wedding/tasks');
  assert.ok(r.json.tasks.some((t) => /tráp ăn hỏi \(số lẻ/.test(t.title)), 'miền Bắc: tráp số lẻ');
  assert.ok(!r.json.tasks.some((t) => /mâm quả/.test(t.title)));
  assert.equal(r.json.tasks.find((t) => t.offset === 0 && t.title === 'Tiệc cưới').due, '2026-12-20');
  assert.ok(r.json.tasks.some((t) => t.cta === 'card'), 'có bước gắn nút làm thiệp');
  const t1 = r.json.tasks[0];
  r = await call('u', 'PUT', `/api/tasks/${t1.id}`, { done: true });
  assert.equal(r.json.task.done, true);
  r = await call('u', 'POST', '/api/wedding/tasks', { title: 'Đặt bánh cưới', category: 'Tiệc cưới', offset: -20 });
  const custom = r.json.task;
  assert.equal(custom.due, '2026-11-30');
  r = await call('u', 'PUT', '/api/wedding', { region: 'nam' });
  r = await call('u', 'GET', '/api/wedding/tasks');
  assert.ok(r.json.tasks.some((t) => /mâm quả đám hỏi/.test(t.title)), 'đổi sang miền Nam: mâm quả số chẵn');
  assert.ok(!r.json.tasks.some((t) => /tráp ăn hỏi \(số lẻ/.test(t.title)));
  assert.ok(r.json.tasks.some((t) => t.id === custom.id) && r.json.tasks.some((t) => t.id === t1.id && t.done), 'giữ việc tự thêm và việc đã xong');
  // việc gắn theo từng lễ: ăn hỏi tính hạn theo ngày ăn hỏi
  r = await call('u', 'GET', '/api/wedding/tasks');
  const mq = r.json.tasks.find((t) => /mâm quả đám hỏi/.test(t.title));
  assert.equal(mq.event, 'anhoi');
  assert.equal(mq.due, null, 'chưa chọn ngày đám hỏi thì chưa có hạn chót');
  r = await call('u', 'PUT', '/api/wedding', { anhoi: '2026-11-15' });
  assert.equal(r.json.wedding.eventNames.anhoi, 'Lễ đám hỏi', 'miền Nam gọi là đám hỏi');
  r = await call('u', 'GET', '/api/wedding/tasks');
  assert.equal(r.json.tasks.find((t) => t.id === mq.id).due, '2026-10-16', 'trước đám hỏi 30 ngày');
  assert.ok(r.json.tasks.some((t) => /hoa cưới/.test(t.title)) && r.json.tasks.some((t) => /xe cưới/i.test(t.title)), 'có gợi ý hoa cưới, xe cưới');
  const xe = r.json.tasks.find((t) => /xe cưới/i.test(t.title));
  await call('u', 'DELETE', `/api/tasks/${xe.id}`);
  await call('u', 'POST', '/api/wedding/tasks/reseed');
  r = await call('u', 'GET', '/api/wedding/tasks');
  assert.ok(r.json.tasks.some((t) => /xe cưới/i.test(t.title)), 'khôi phục gợi ý đã xoá');
  assert.ok(r.json.tasks.some((t) => t.id === custom.id), 'khôi phục vẫn giữ việc tự thêm');
  r = await call('u', 'POST', '/api/wedding/tasks', { title: 'Mua quà cho nhà gái', event: 'anhoi', offset: -5 });
  assert.equal(r.json.task.due, '2026-11-10');

  r = await call('u', 'GET', '/api/wedding/budget');
  assert.ok(r.json.items.length > 10);
  const it = r.json.items[0];
  r = await call('u', 'PUT', `/api/budget/${it.id}`, { estimate: '120.000.000', actual: 115000000, paid: '50,000,000' });
  assert.deepEqual([r.json.item.estimate, r.json.item.actual, r.json.item.paid], [120000000, 115000000, 50000000]);
  r = await call('u', 'PUT', '/api/wedding', { budgetTotal: '300.000.000', couple: { groom: { name: 'Tuấn Anh' } } });
  assert.equal(r.json.wedding.budgetTotal, 300000000);
  assert.equal(r.json.stats.actual, 115000000);
  r = await call('u', 'GET', `/api/cards/${id}`);
  assert.notEqual(r.json.card.data.groom.name, 'Tuấn Anh', 'thiệp đã kích hoạt = đã chốt: sửa ở sổ tay không đổi thiệp');
  r = await call('u', 'PUT', `/api/guests/${hung.id}`, { gift: '2.000.000', group: 'Đồng nghiệp' });
  assert.equal(r.json.guest.gift, 2000000);
  r = await call('u', 'GET', '/api/wedding/guests.csv');
  assert.match(r.text, /Đồng nghiệp/);
  // mời người yêu cùng sửa
  r = await call('u', 'GET', '/api/wedding/invite');
  const code = r.json.url.split('/').pop();
  await call('p', 'POST', '/api/auth/register', { email: 'nguoiyeu@test.vn', password: '123456' });
  assert.equal((await call('p', 'GET', `/api/cards/${id}`)).status, 404, 'chưa tham gia thì không xem được thiệp');
  r = await call('p', 'GET', `/api/join/${code}`);
  assert.match(r.json.names, /Tuấn Anh/);
  assert.equal((await call('p', 'POST', `/api/join/${code}`)).status, 200);
  r = await call('p', 'GET', '/api/wedding');
  assert.equal(r.json.members.length, 2);
  assert.equal(r.json.wedding.isOwner, false);
  assert.equal((await call('p', 'GET', `/api/cards/${id}`)).status, 200, 'thành viên sửa được thiệp chung');
  r = await call('p', 'GET', '/api/cards');
  assert.ok(r.json.cards.some((c) => c.id === id));
  r = await call('p', 'PUT', `/api/tasks/${custom.id}`, { assignee: r.json.cards[0].ownerId });
  assert.ok(r.json.task.assignee, 'giao việc cho thành viên');
  assert.equal((await call('p', 'DELETE', `/api/wedding/members/${r.json.task.assignee}`)).status, 403, 'thành viên thường không xoá được người khác');
  assert.equal((await call('u', 'DELETE', `/api/wedding/members/${r.json.task.assignee}`)).status, 400, 'không xoá được người tạo');
  const pid = (await call('p', 'GET', '/api/me')).json.user.id;
  assert.equal((await call('u', 'DELETE', `/api/wedding/members/${pid}`)).status, 200);
  assert.equal((await call('p', 'GET', `/api/cards/${id}`)).status, 404, 'bị xoá khỏi sổ tay thì mất quyền');
  r = await call('p', 'GET', '/api/wedding');
  assert.equal(r.json.members.length, 1, 'tự có sổ tay riêng');
  assert.equal((await call('p', 'PUT', `/api/budget/${it.id}`, { estimate: 1 })).status, 404, 'không sửa được ngân sách nhà khác');

  // khách chưa đăng nhập: "Dùng mẫu" → thiệp nháp gắn cookie, sửa chữ được; việc cần tài khoản thì 401; đăng nhập xong nháp về tài khoản
  r = await call('g', 'POST', '/api/cards', { template: 'dodam' });
  assert.equal(r.status, 200, 'khách tạo được thiệp nháp');
  assert.equal(r.json.card.guest, true);
  assert.match(jar.g, /^gid=[a-f0-9]{32}$/, 'đặt cookie khách');
  const gcard = r.json.card.id, gslug = r.json.card.slug;
  r = await call('g', 'POST', '/api/cards', { template: 'phuonghoang' });
  assert.equal(r.json.card.id, gcard, 'chọn mẫu khác vẫn là thiệp nháp đó');
  assert.equal(r.json.card.template, 'phuonghoang');
  const gdata = r.json.card.data;
  gdata.groom.name = 'Khách Rể'; gdata.bride.name = 'Khách Dâu'; gdata.date = '2027-01-09';
  r = await call('g', 'PUT', `/api/cards/${gcard}`, { data: gdata });
  assert.equal(r.status, 200, 'khách sửa chữ được');
  r = await call('g', 'GET', `/t/${gslug}?preview=1&edit=1`);
  assert.equal(r.status, 200, 'khách xem trước thiệp nháp của mình');
  assert.match(r.text, /Khách Rể/);
  assert.equal((await call('anon', 'GET', `/api/cards/${gcard}`)).status, 401, 'người khác không đọc được thiệp nháp');
  assert.equal((await call('u', 'GET', `/api/cards/${gcard}`)).status, 404, 'tài khoản khác cũng không');
  assert.equal((await call('anon', 'GET', `/t/${gslug}?preview=1`)).status, 404, 'thiệp nháp chưa phát hành');
  assert.equal((await call('g', 'POST', `/api/cards/${gcard}/publish`, {})).status, 401, 'phát hành cần đăng nhập');
  assert.equal((await call('g', 'GET', `/api/cards/${gcard}/guests`)).status, 401, 'khách mời cần đăng nhập');
  assert.equal((await call('g', 'PUT', `/api/cards/${gcard}`, { slug: 'khach-dat-ten' })).status, 401, 'đường dẫn riêng cần đăng nhập');
  assert.equal((await call('g', 'PUT', `/api/cards/${gcard}`, { data: { ...gdata, cover: 'https://example.com/a.jpg' } })).status, 401, 'khách không gắn được ảnh ngoài');
  assert.equal((await call('g', 'GET', '/api/cards')).status, 401);
  r = await call('g', 'POST', '/api/auth/register', { email: 'khach@test.vn', password: '123456' });
  assert.equal(r.status, 200);
  r = await call('g', 'GET', '/api/cards');
  assert.equal(r.json.cards.length, 1, 'đăng ký xong thiệp nháp về tài khoản');
  assert.equal(r.json.cards[0].id, gcard);
  assert.equal(r.json.cards[0].guest, false);
  assert.equal((await call('g', 'POST', `/api/cards/${gcard}/publish`, {})).status, 200, 'giờ phát hành được');
  r = await call('g', 'GET', '/api/wedding');
  assert.equal(r.json.wedding.couple.groom.name, 'Khách Rể', 'sổ tay mới lấy tên đôi từ thiệp nháp');

  // thống kê truy cập: trang giới thiệu gửi lượt về, quản trị xem tổng hợp
  const beacon = (o, ua = 'Mozilla/5.0 (iPhone) Zalo') => fetch(base + '/api/t', { method: 'POST', headers: { 'user-agent': ua }, body: JSON.stringify(o) }).then((x) => x.status);
  assert.equal(await beacon({ p: '/', v: 1, n: 1, r: '', m: 1 }), 204);
  assert.equal(await beacon({ p: '/mau-thiep/', v: 0 }), 204);
  assert.equal(await beacon({ u: 'thiep:dodam' }), 204);
  assert.equal(await beacon({ u: 'thiep:<script>' }), 204, 'khoá lạ bị bỏ qua, không lỗi');
  assert.equal(await beacon({ p: '/', v: 1 }, 'Googlebot/2.1'), 204, 'bot không được tính');
  const viewsBefore = ((await call('qt', 'GET', '/api/admin/traffic')).json.templates.find((x) => x.key === 'thiep:dodam') || { views: 0 }).views;
  await fetch(base + '/demo/dodam', { headers: { 'user-agent': 'Mozilla/5.0' } });
  await fetch(base + '/demo/dodam?preview=1', { headers: { 'user-agent': 'Mozilla/5.0' } });
  assert.equal((await call('u', 'GET', '/api/admin/traffic')).status, 403, 'chỉ quản trị xem được thống kê');
  r = await call('qt', 'GET', '/api/admin/traffic?days=7');
  assert.equal(r.status, 200);
  assert.equal(r.json.series.length, 7);
  assert.deepEqual([r.json.today.visitors, r.json.today.fresh, r.json.today.pv], [1, 1, 2]);
  assert.deepEqual(r.json.refs, [{ key: 'Zalo', n: 1 }]);
  assert.ok(r.json.pages.some((x) => x.key === 'Mẫu thiệp' && x.n === 1));
  const td = r.json.templates.find((x) => x.key === 'thiep:dodam');
  assert.equal(td.uses, 1, 'đếm lượt bấm Dùng mẫu');
  assert.equal(td.views, viewsBefore + 1, 'đếm lượt mở xem thử, bỏ ảnh xem trước');
  assert.ok(td.name);

  // máy của chủ web (cookie cn_me, có từ lúc vào /admin) không được tính
  assert.match(jar.qt, /cn_me=1/, 'vào trang quản trị → máy được đánh dấu');
  const sess = await fetch(base + '/api/admin/session', { headers: { cookie: jar.qt.split('; ').filter((p) => !p.startsWith('cn_me=')).join('; ') } });
  assert.match(String(sess.headers.get('set-cookie')), /cn_me=1/, 'vào trang quản trị → máy được đánh dấu');
  const meBeacon = (o) => fetch(base + '/api/t', { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0', cookie: 'cn_me=1' }, body: JSON.stringify(o) }).then((x) => x.status);
  assert.equal(await meBeacon({ p: '/', v: 1, n: 1 }), 204);
  assert.equal(await meBeacon({ u: 'thiep:dodam' }), 204);
  await fetch(base + '/demo/dodam', { headers: { 'user-agent': 'Mozilla/5.0', cookie: 'cn_me=1' } });
  r = await call('qt', 'GET', '/api/admin/traffic?days=7');
  assert.deepEqual([r.json.today.visitors, r.json.today.pv], [1, 2], 'lượt vào từ máy chủ web không cộng');
  const td2 = r.json.templates.find((x) => x.key === 'thiep:dodam');
  assert.deepEqual([td2.views, td2.uses], [td.views, td.uses], 'xem thử / dùng mẫu từ máy chủ web không cộng');
  assert.ok(r.json.exclude && r.json.exclude.accounts.includes('anhcoming'));

  // nút "Tạo màn LED" / "Dùng mẫu" video: chuyển thẳng tới trình sửa, không ghé "Thiệp của tôi"
  let rr = await fetch(base + '/tao-led?palette=dem&effect=sao', { redirect: 'manual' });
  assert.equal(rr.status, 302);
  assert.match(rr.headers.get('location'), /^\/sua-led\/[\w-]+\?palette=dem&effect=sao&tao=1$/, 'chưa đăng nhập → vẫn vào trình sửa LED (bản nháp), lấy link chiếu mới cần đăng nhập');
  rr = await fetch(base + '/tao-video?mau=polaroid', { redirect: 'manual' });
  assert.equal(rr.headers.get('location'), '/dang-nhap?next=' + encodeURIComponent('/tao-video?mau=polaroid'), 'video: chưa đăng nhập → đăng nhập rồi quay lại');
  rr = await fetch(base + '/tao-led?palette=dem&effect=sao', { redirect: 'manual', headers: { cookie: jar.u } });
  assert.match(rr.headers.get('location'), /^\/sua-led\/[\w-]+\?palette=dem&effect=sao&tao=1$/, 'đã đăng nhập → thẳng trình sửa LED');
  rr = await fetch(base + '/tao-video?mau=polaroid&x=<b>', { redirect: 'manual', headers: { cookie: jar.u } });
  assert.match(rr.headers.get('location'), /^\/sua-video\/[\w-]+\?mau=polaroid$/, 'thẳng trình sửa video, bỏ tham số lạ');

  // mỗi tài khoản một thiệp: "Dùng mẫu" khác → đổi mẫu thiệp sẵn có (kể cả đã kích hoạt: chỉ chốt tên + ngày)
  const tpl0 = (await call('u', 'GET', `/api/cards/${id}`)).json.card.template, tpl1 = tpl0 === 'songhy' ? 'dodam' : 'songhy';
  assert.ok((await call('u', 'GET', `/api/cards/${id}`)).json.card.paid, 'thiệp này đã kích hoạt');
  r = await call('u', 'POST', '/api/cards', { template: tpl1 });
  // "Thử ngay" khi thiệp nào cũng đã kích hoạt → coi như mua thêm: tạo thiệp mới, thiệp đã kích hoạt giữ nguyên mẫu
  assert.deepEqual([r.status, r.json.card.id !== id, r.json.card.paid, r.json.card.template], [200, true, false, tpl1], 'thiệp đã kích hoạt: "Dùng mẫu" tạo thiệp mới');
  assert.equal((await call('u', 'GET', `/api/cards/${id}`)).json.card.template, tpl0, 'thiệp đã kích hoạt không bị đổi mẫu');
  assert.equal((await call('u', 'DELETE', `/api/cards/${r.json.card.id}`)).status, 200, 'xoá thiệp vừa tạo để thử tiếp');
  r = await call('u', 'POST', '/api/cards', { template: tpl1, target: id });
  assert.deepEqual([r.status, r.json.card.id, r.json.card.template, r.json.card.paid], [200, id, tpl1, true], 'chọn thiệp: đổi mẫu thiệp đã kích hoạt, không tạo thiệp thứ hai');
  assert.equal((await call('u', 'PUT', `/api/cards/${id}`, { template: tpl0 })).status, 200, 'trình sửa: thiệp đã kích hoạt lưu mẫu khác được');
  assert.equal((await call('u', 'POST', `/api/cards/${id}/duplicate`, {})).status, 400, 'không nhân bản thiệp');
  assert.equal((await call('u', 'GET', '/api/cards')).json.cards.filter((c) => c.ownerId).length, 1);
  // kiểu Shopee: thiệp thứ hai là món riêng — tự tạo, chưa kích hoạt (trả riêng), dùng chung hạn dùng thử với thiệp đầu
  r = await call('u', 'POST', '/api/cards', { new: true, template: tpl1 });
  const n2 = r.json.card;
  assert.deepEqual([r.status, n2.paid, n2.template, n2.title], [200, false, tpl1, 'Thiệp 2'], 'tạo thiệp mới: thiệp riêng, chưa kích hoạt');
  assert.ok(n2.trialEndsAt <= (await call('u', 'GET', `/api/cards/${id}`)).json.card.createdAt + 8 * 864e5, 'không được thêm hạn dùng thử');
  r = await call('u', 'POST', '/api/cards', { template: tpl0 });
  assert.deepEqual([r.status, r.json.card.id, r.json.card.template], [200, n2.id, tpl0], 'còn thiệp chưa kích hoạt → "Dùng mẫu" đổi mẫu thiệp đó, không hỏi');
  r = await call('u', 'POST', '/api/cards', { template: tpl0, target: n2.id });
  assert.deepEqual([r.json.card.id, r.json.card.template], [n2.id, tpl0], 'đổi mẫu đúng thiệp đã chọn');
  assert.equal((await call('u', 'GET', `/api/cards/${id}`)).json.card.paid, true, 'thiệp đầu vẫn đã kích hoạt');

  // "Chọn cùng người ấy" đã bỏ (01/12/2026): link cũ chuyển về trang mẫu thiệp, API không còn
  r = await fetch(base + '/chon/abc123', { redirect: 'manual' });
  assert.deepEqual([r.status, r.headers.get('location')], [302, '/mau-thiep'], 'link /chon cũ → trang mẫu thiệp');
  assert.equal((await call('x', 'POST', '/api/chon', { likes: ['dodam'] })).status, 404, 'API chọn cùng nhau đã bỏ');
  r = await fetch(base + '/gio-hang', { redirect: 'manual' });
  assert.equal(r.headers.get('location'), '/thiep-cua-toi', 'giỏ hàng cũ → Đám cưới của tôi');
  r = await call('x', 'GET', '/demo/dodam?groom=Hùng&bride=Dương&date=2026-12-28');
  assert.ok(r.text.includes('Hùng') && r.text.includes('Dương'), 'xem thử mẫu hiện tên khách gõ');

  console.log('✓ Tất cả kiểm thử đều qua');
  server.close();
  process.exit(0);
})().catch((e) => { console.error('✗', e); process.exit(1); });
