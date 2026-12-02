// Màn mở đầu "phong bì dán kín" dùng chung cho các mẫu bìa phong bì (Oải Hương, Mẫu Đơn, Vòm Lá — giống Hoa Khô / naudam.js):
// lớp #opener trong suốt phủ màn hình (hoa rơi + bắt chạm), trang bìa bên dưới ở trạng thái "đóng" nhờ body:has(#opener…):
//   nắp (phần trên ảnh nền phong bì) lật úp xuống, tấm giấy nổi đè lên, ren lật ló ra mép chữ V, dấu sáp đè mũi nắp,
//   ảnh nằm trong phong bì, dưới phong bì là "Thân mời / tên khách", tên đôi + phần thiệp bên dưới + nền trang trí ẩn.
// Chạm → dấu sáp trượt về chỗ dấu in trên thân, nắp lật lên, ảnh trượt ra, mọi thứ hiện dần; card.js gỡ lớp phủ sau data-open-ms.
// Trình duyệt không có :has, tắt hiệu ứng, hay khung xem trước của trình sửa (.is-preview): phong bì mở sẵn như trước.
const { esc } = require('../lib/util');
const { inviteWord } = require('../lib/carddata');

const CLOSED = 'body:not(.is-preview):has(#opener:not(.opening):not(.gone))';
const OPEN = 'body:has(#opener.opening)';

// lớp phủ màn mở (thay thẻ mở thiệp cũ); extra = hoa rơi của mẫu
const opener = (extra = '', cls = '') => `
<div class="opener pb-opener ${cls}" id="opener" data-open-ms="2300">
  <button class="pb-otap" id="openBtn" aria-label="Mở thiệp"></button>
  ${extra}
</div>`;

// trong khung phong bì: lót nâu sau nắp mở (đặt TRƯỚC ảnh nền phong bì) …
const backing = () => '<span class="pb-lb" aria-hidden="true"></span>';
// … nắp gập + dấu sáp (đặt SAU ảnh thân phong bì)
const flap = (front, lace = true) => `<span class="pb-flap" aria-hidden="true">${lace ? '<i class="pb-flb"></i>' : ''}<i class="pb-in"></i>${lace ? '<i class="pb-laces"><i class="pb-lace l"></i><i class="pb-lace r"></i></i>' : ''}<i class="pb-lid"><i></i></i></span>
    <img class="pb-seal" src="${front}" alt="">`;

// dòng "Thân mời / tên khách" (đặt trong khối tên đôi, nằm đè chỗ tên đôi khi phong bì còn dán)
function gate(ctx) {
  const n = ctx.guest ? (Math.max(8, [...ctx.guest.name].length) * 0.47).toFixed(2) : 0;
  return `<div class="pb-cgate"><div class="pb-oto">${ctx.guest ? `<small>${esc(inviteWord(ctx.d, 'Thân mời'))}</small><b style="--n:${n}">${esc(ctx.guest.name)}</b>` : '<small>Trân trọng kính mời</small>'}</div></div>`; // div, không phải p: tránh kiểu chữ "khối tên đôi p" của mẫu
}

/*
 o = {
   id, cover: '.mn-cover', box: '.mn-env>div' (khung chứa ảnh phong bì, position:relative), back: '.mn-env-back',
   names: '.mn-names', hide: ['.mn-cbg1'] (nền trang trí ẩn ở màn đầu), stay: ['.mn-env-fl'] (đi theo ảnh: ẩn rồi hiện sau),
   photo: '.mn-env-photo>div', photoRot: '-12.31deg',
   backUrl, frontUrl, hingeB (% cao khung: bản lề nắp), frontTop (% cao khung), z (z-index thân phong bì),
   s (độ dài nắp gập so với nắp mở), seal: [cx, cy, rx, ry] (% ảnh thân), lace: { y0, x1, ox, ang, lid:[x1,y], flbY, tipX } | null,
   paper: ['#5a3f2f', '#4f3628'] (màu giấy lót sau ren), flapTop / backClip (ảnh nền phong bì không bắt đầu từ đỉnh khung),
   lid: 'polygon(…)' (mặt nắp khi không có ren), sealShift (% hạ dấu sáp), title: "font chữ tên khách", ink, muted, lidPos: '18% 70%'
 }
*/
function css(o) {
  const T = `.tpl-${o.id}`;
  const L = o.lace;
  const hide = (o.hide || []).join(',');
  const stay = (o.stay || []).map((s) => `${CLOSED} ${s}`).join(',');
  const stayOpen = (o.stay || []).map((s) => `${OPEN} ${s}`).join(',');
  const r = (v) => +(+v).toFixed(2);
  const lb = L ? `polygon(${L.tipX}% ${r(4.2 * o.hingeB / 100)}%,${r(100 - L.tipX)}% ${r(4.2 * o.hingeB / 100)}%,100% ${r(Math.min(L.flbY, 99) * o.hingeB / 100)}%,100% ${r(o.hingeB + 0.85)}%,0 ${r(o.hingeB + 0.85)}%,0 ${r(Math.min(L.flbY, 99) * o.hingeB / 100)}%)` : '';
  return `
/* ==== phong bì dán kín (templates/_phongbi.js) ==== */
${T} .pb-opener{display:block;background:none;padding:0;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .6s ease,visibility .6s}
${T} .pb-otap{position:absolute;inset:0;z-index:2;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
${T} ${o.names}{position:relative}
${T} .pb-cgate{position:absolute;left:50%;top:0;width:min(100vw - 24px,360px);translate:-50% 0;display:none;flex-direction:column;align-items:center;transition:opacity .4s ease}
${CLOSED} .pb-cgate{display:flex}
${OPEN} .pb-cgate{opacity:0}
${T} .pb-oto{display:flex;text-transform:none;letter-spacing:normal;flex-direction:column;align-items:center;gap:6px;margin:0;color:${o.ink || 'var(--ink)'};text-align:center}
${T} .pb-oto small{font-family:'Playfair Display',serif;font-weight:600;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:${o.muted || 'var(--muted)'}}
${T} .pb-oto b{max-width:100%;font-family:${o.title || 'var(--font-title)'};font-weight:400;font-size:max(20px,min(34px,calc(min(100vw - 26px,352px) / var(--n,10))));line-height:1.15;text-wrap:balance}
${CLOSED} ${o.names}>:not(.pb-cgate){opacity:0}
${OPEN} ${o.names}>:not(.pb-cgate){transition:opacity .8s ease 1.5s}
${CLOSED} .card>:not(${o.cover}){opacity:0}
${OPEN} .card>:not(${o.cover}){transition:opacity .8s ease 1.6s}
body:not(.is-preview) ${o.cover}{min-height:100svh;justify-content:center}
${hide ? `${(o.hide || []).map((s) => `${CLOSED} ${s}`).join(',')}{opacity:0}\n${(o.hide || []).map((s) => `${OPEN} ${s}`).join(',')}{transition:opacity 1s ease 1.4s}` : ''}
${stay ? `${stay}{opacity:0}\n${stayOpen}{transition:opacity .7s ease 1.05s}` : ''} /* hoa trong phong bì hiện cùng lúc ảnh trượt ra */
${T} ${o.box}{perspective:900px}
${CLOSED} ${o.box}{animation:pbBob 3.2s ease-in-out infinite}
@keyframes pbBob{0%,100%{transform:translateY(0) rotate(0)}30%{transform:translateY(-10px) rotate(-1deg)}70%{transform:translateY(-4px) rotate(.8deg)}}
@media (prefers-reduced-motion:reduce){${T} ${o.box}{animation:none!important}}
/* nắp: phần trên ảnh nền phong bì, bản lề ở mép dưới; đóng = lật úp xuống thân */
${T} .pb-flap{position:absolute;left:0;top:${o.flapTop || 0}%;z-index:${o.z};width:100%;height:${r(o.hingeB - (o.flapTop || 0))}%;transform-origin:50% 100%;opacity:0;pointer-events:none;filter:drop-shadow(0 -2px 1.5px rgba(0,0,0,.35)) drop-shadow(0 -7px 8px rgba(0,0,0,.28))}
${T} .pb-flap i{position:absolute;inset:0;display:block}
${T} .pb-in,${T} .pb-lace{background:url('${o.backUrl}') center top/100% auto no-repeat}
${CLOSED} .pb-flap{opacity:1;transform:rotateX(180deg) scaleY(${o.s})}
${CLOSED} ${o.back}{clip-path:inset(${o.backClip !== undefined ? o.backClip : r(o.hingeB - 0.15)}% 0 0 0)}
${OPEN} ${o.back}{clip-path:inset(0 0 0 0);transition:clip-path 0s linear 1.04s}
${OPEN} .pb-flap{opacity:1;transform:rotateX(0) scaleY(1);filter:none;transition:transform .8s cubic-bezier(.45,.05,.35,1) .25s,filter .8s ease .25s;animation:pbFlapOff .01s linear 1.05s forwards}
@keyframes pbFlapOff{to{opacity:0}}
/* mặt ngoài nắp: tấm giấy (vân giấy của thân) đè lên, đổ bóng xuống thân */
${T} .pb-lid{filter:drop-shadow(0 -3px 2.5px rgba(0,0,0,.45))}
${T} .pb-lid>i{clip-path:${L ? `polygon(${L.lid[0]}% 100%,${r(100 - L.lid[0])}% 100%,50.6% ${L.lid[1]}%,49.4% ${L.lid[1]}%)` : (o.lid || 'polygon(0 100%,100% 100%,50.6% 1%,49.4% 1%)')};background:linear-gradient(to top,rgba(255,236,214,.13),rgba(255,236,214,.03) 55%,rgba(0,0,0,.1)),url('${o.frontUrl}') ${o.lidPos || '18% 70%'}/260% auto}
${CLOSED} .pb-in{opacity:0}
${OPEN} .pb-in{opacity:1;transition:opacity .2s linear .5s}
${OPEN} .pb-lid{opacity:0;transition:opacity .2s linear .5s}
${L ? `/* ren lật theo đường giữa dải ren: mép lượn sóng quay ra ngoài; lót giấy sau ren (lỗ ren không lộ nền) */
${T} .pb-flb{background:linear-gradient(${o.paper[0]},${o.paper[1]});clip-path:polygon(${L.tipX}% 4.2%,${r(100 - L.tipX)}% 4.2%,100% ${r(Math.min(L.flbY, 99))}%,100% 100%,0 100%,0 ${r(Math.min(L.flbY, 99))}%)}
${T} .pb-laces{overflow:hidden}
${T} .pb-lace{opacity:0}
${T} .pb-lace.l{clip-path:polygon(0 0,50% 0,50% ${L.y0}%,${L.x1}% 100%,0 100%);transform-origin:${L.ox}% 46.5%;transform:rotate(${L.ang}deg) scaleY(-1) rotate(${-L.ang}deg)}
${T} .pb-lace.r{clip-path:polygon(100% 0,50% 0,50% ${L.y0}%,${r(100 - L.x1)}% 100%,100% 100%);transform-origin:${r(100 - L.ox)}% 46.5%;transform:rotate(${-L.ang}deg) scaleY(-1) rotate(${L.ang}deg)}
${CLOSED} .pb-flb{opacity:0}
${CLOSED} .pb-lace{opacity:1}
${OPEN} .pb-flb{opacity:1;transition:opacity .2s linear .5s}
${OPEN} .pb-lace{opacity:0;transition:opacity .2s linear .5s}
${T} .pb-lb{position:absolute;inset:0;z-index:1;background:linear-gradient(${o.paper[0]},${o.paper[1]});clip-path:${lb}}
${CLOSED} .pb-lb{visibility:hidden}
${OPEN} .pb-lb{visibility:visible;transition:visibility 0s linear 1.04s}` : `${T} .pb-lb,${T} .pb-laces,${T} .pb-flb{display:none}`}
/* dấu sáp: bản sao vùng dấu của ảnh thân, hạ thấp một chút đè mũi nắp; mở thì trượt về đúng chỗ dấu in trên thân */
${T} .pb-seal{position:absolute;left:0;top:${o.frontTop}%;z-index:${o.z};width:100%;max-width:none;clip-path:ellipse(${o.seal[2]}% ${o.seal[3]}% at ${o.seal[0]}% ${o.seal[1]}%);opacity:0;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}
${CLOSED} .pb-seal{opacity:1;translate:0 ${o.sealShift || 5}%;animation:pbSeal 2.2s ease-in-out infinite}
@keyframes pbSeal{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
${OPEN} .pb-seal{opacity:1;translate:0 0;transition:translate .5s ease-out}
/* ảnh nằm trong phong bì, trượt ra sau khi nắp mở */
${CLOSED} ${o.photo}{transform:translateY(38%) scale(.88) rotate(${o.photoRot || '0deg'});opacity:0}
${OPEN} ${o.photo}{transition:transform .95s cubic-bezier(.2,.8,.25,1.05) 1.05s,opacity .01s linear 1.05s}
`;
}

module.exports = { opener, backing, flap, gate, css, CLOSED, OPEN };
