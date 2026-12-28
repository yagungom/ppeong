// '이렇게 놀아요' 그림 도구: 몸을 움직여 보여 주는 어린이 + 자주 쓰는 그림 (js/guide-scenes.js 가 씀)
// 좌표는 모두 800x500 무대 기준. 어린이의 손은 '가슴 가운데에서 얼마나 떨어졌나'로 적으면 팔꿈치는 알아서 굽음
export const W = 800, H = 500, INK = '#1b1f3b';
export const SANS = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (k) => k * k * (3 - 2 * k);
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);

// 시간표: at(t, 0, 값, 0.5, 값, ...) → 그 시각의 값 (사이는 부드럽게). 값은 숫자나 [x, y]
export function at(t, ...ks) {
  if (t <= ks[0]) return ks[1];
  for (let i = 2; i < ks.length; i += 2) if (t < ks[i]) return mix(ks[i - 1], ks[i + 1], smooth((t - ks[i - 2]) / (ks[i] - ks[i - 2])));
  return ks[ks.length - 1];
}
// a 초에 '뿅' 나타나는 크기 (살짝 커졌다 제자리)
export const pop = (t, a, d = 0.28) => { const k = clamp((t - a) / d); return k <= 0 ? 0 : k < 0.7 ? smooth(k / 0.7) * 1.18 : 1.18 - 0.18 * smooth((k - 0.7) / 0.3); };
export const within = (t, a, b) => t >= a && t < b;

export function disc(c, x, y, r, fill, line = 5) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
export function box(c, x, y, w, h, r, fill, line = 5) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
function limb(c, pts, w, color) {
  c.lineCap = c.lineJoin = 'round';
  for (const [lw, st] of [[w + 9, INK], [w, color]]) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = lw; c.strokeStyle = st; c.stroke(); }
}
// 굵은 테두리 글자
export function word(c, s, x, y, size, fill = '#fff', k = 1, line = 0.24) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.font = `900 ${size}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (line) { c.lineWidth = size * line; c.strokeStyle = INK; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
}
// 말풍선 (꼬리는 tx, ty 쪽)
export function bubble(c, s, x, y, size, k, tx, ty, fill = '#fff') {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.font = `900 ${size}px ${SANS}`;
  const w = c.measureText(s).width + size * 1.1, h = size * 1.75, a = Math.atan2(ty - y, tx - x), ex = Math.cos(a) * w * 0.3, ey = Math.sin(a) * h * 0.3;
  const len = Math.min(Math.hypot(tx - x, ty - y), h * 1.05);
  const tail = () => { c.beginPath(); c.moveTo(ex - Math.sin(a) * size * 0.32, ey + Math.cos(a) * size * 0.32); c.lineTo(Math.cos(a) * len, Math.sin(a) * len); c.lineTo(ex + Math.sin(a) * size * 0.32, ey - Math.cos(a) * size * 0.32); };
  c.lineJoin = 'round'; tail(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  box(c, -w / 2, -h / 2, w, h, h * 0.42, fill, 5);
  tail(); c.fillStyle = fill; c.fill();
  c.restore(); word(c, s, x, y + size * 0.04, size, INK, k, 0);
}
export function star(c, x, y, r, fill = '#ffd23f', rot = 0, line = 5) {
  if (r <= 0) return;
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.lineJoin = 'round'; if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } c.fillStyle = fill; c.fill();
}
// 톡! 하고 퍼지는 별가루. a = 터진 시각
export function spark(c, t, a, x, y, size = 1, colors = ['#ffd23f', '#fff', '#ff8fab', '#8ce99a']) {
  const k = (t - a) / 0.55; if (k < 0 || k >= 1) return;
  const e = 1 - (1 - k) ** 3;
  c.save(); c.globalAlpha *= 1 - k * k;
  for (let i = 0; i < 10; i++) { const g = i * 0.628 + 0.3, d = (26 + e * 62) * size; star(c, x + Math.cos(g) * d, y + Math.sin(g) * d, (i % 2 ? 8 : 13) * size * (1 - k * 0.6), colors[i % 4], k * 2 + i, 3); }
  c.restore();
}
export function score(c, t, a, s, x, y, size = 42, fill = '#ffd23f') { const k = (t - a) / 0.9; if (k < 0 || k >= 1) return; c.save(); c.globalAlpha *= clamp((1 - k) * 3); word(c, s, x, y - k * 46, size, fill, pop(t, a)); c.restore(); }
export function heart(c, x, y, r, fill = '#ff4d5e') { c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r * 0.9); c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); }
// 하면 안 되는 것 / 맞은 것 표시
export function cross(c, x, y, r, k = 1) { if (k <= 0) return; limb(c, [[x - r * k, y - r * k], [x + r * k, y + r * k]], r * 0.42, '#ff4d5e'); limb(c, [[x + r * k, y - r * k], [x - r * k, y + r * k]], r * 0.42, '#ff4d5e'); c.lineWidth = r * 0.42; c.strokeStyle = '#ff4d5e'; c.beginPath(); c.moveTo(x - r * k, y - r * k); c.lineTo(x + r * k, y + r * k); c.stroke(); }

const HAIR = { boy: '#4a2f27', girl: '#6b3f2a', dad: '#2b2433' };
const SKIN = '#ffd9b8';
const REST = { L: [-58, 74], R: [58, 74] };

// 어린이 한 명. x,y = 발이 닿는 곳, s = 크기
//  L·R = 화면 왼쪽·오른쪽 손 [가로, 세로] (가슴 가운데 기준, 위로는 음수), lean = 기울기, look = 눈 방향(-1~1)
//  kick = [가로, 세로, 커짐] 오른발, face = smile·open·oh·shut, back = 뒷모습, palm = 손바닥 크기, crossed = 가슴 앞에서 두 팔 X자(0~1), hold(c) = 손에 든 것 {L, R}
export function kid(c, { x, y, s = 1, who = 'boy', shirt = '#ff6b5e', pants = '#3b5bdb', L = REST.L, R = REST.R, lean = 0, look = 0, tilt = 0, kick = null, step = 0, face = 'smile', back = false, hold = {}, shade = true, palm = 1, crossed = 0 }) {
  const grow = who === 'dad' ? 1.16 : 1;
  c.save(); c.translate(x, y);
  if (shade) { c.fillStyle = 'rgba(20,25,60,.18)'; c.beginPath(); c.ellipse(0, 4, 62 * s, 13 * s, 0, 0, 7); c.fill(); }
  c.scale(s * grow, s * grow);
  // 다리 (발은 땅에 붙이고 몸만 기울임)
  const hip = -62, bob = Math.abs(Math.sin(step)) * -5;
  const sx = Math.sin(lean) * 74;
  const feet = [[-23, step ? Math.min(0, Math.sin(step) * 13) - 6 : -6, 1], kick || [23, step ? Math.min(0, -Math.sin(step) * 13) - 6 : -6, 1]];
  const leg = (i) => {
    const f = feet[i], hx = (i ? 17 : -17) + sx * 0.12, kx = (hx + f[0]) / 2 + (i ? 4 : -4);
    limb(c, [[hx, hip], [kx, (hip + f[1]) / 2], [f[0], f[1] - 6]], 21, pants);
    c.save(); c.translate(f[0] + (i ? 4 : -4), f[1]); c.scale(f[2], f[2]); c.beginPath(); c.ellipse(0, 0, 18, 12, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.restore();
  };
  leg(0); if (!kick || back) leg(1);
  c.translate(0, hip + bob); c.rotate(lean); c.translate(0, -hip);
  // 몸통
  c.beginPath(); c.moveTo(-31, -134); c.quadraticCurveTo(-39, -96, -36, -56); c.quadraticCurveTo(0, -46, 36, -56); c.quadraticCurveTo(39, -96, 31, -134); c.closePath();
  c.fillStyle = shirt; c.fill(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
  if (kick && !back) leg(1);
  const chest = [0, -122];
  // 머리
  const head = () => {
    c.save(); c.translate(look * 3, -182); c.rotate(tilt);
    const h = HAIR[who];
    if (who === 'girl') for (const q of [-1, 1]) disc(c, q * 56, 6, 19, h);
    if (!back) for (const q of [-1, 1]) disc(c, q * 51, 8, 11, SKIN);
    c.beginPath(); c.ellipse(0, 0, 53, 49, 0, 0, 7); c.fillStyle = back ? h : SKIN; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    if (back) { c.beginPath(); c.moveTo(-14, -47); c.quadraticCurveTo(0, -66, 16, -56); c.quadraticCurveTo(8, -50, 12, -44); c.fillStyle = h; c.fill(); c.stroke(); c.restore(); return; }
    // 앞머리
    c.beginPath(); c.moveTo(-52, 0); c.bezierCurveTo(-58, -52, -28, -66, 2, -62); c.bezierCurveTo(36, -64, 58, -44, 52, 0);
    if (who === 'girl') { c.quadraticCurveTo(42, -22, 26, -24); c.quadraticCurveTo(-10, -20, -34, -26); c.quadraticCurveTo(-46, -16, -52, 0); }
    else if (who === 'dad') { c.quadraticCurveTo(46, -26, 30, -34); c.quadraticCurveTo(-6, -34, -30, -26); c.quadraticCurveTo(-46, -20, -52, 0); }
    else { c.quadraticCurveTo(44, -20, 34, -30); c.lineTo(20, -18); c.lineTo(8, -31); c.lineTo(-8, -17); c.lineTo(-20, -30); c.lineTo(-34, -16); c.quadraticCurveTo(-46, -16, -52, 0); }
    c.closePath(); c.fillStyle = h; c.fill(); c.stroke();
    // 얼굴
    const ex = look * 11;
    c.fillStyle = '#ff9d9d'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * 33 + ex * 0.6, 17, 8.5, 5.5, 0, 0, 7); c.fill(); }
    c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = INK;
    for (const q of [-1, 1]) {
      const X = q * 20 + ex;
      if (face === 'shut' || face === 'open') { c.beginPath(); if (face === 'open') c.arc(X, 5, 7.5, Math.PI * 1.1, Math.PI * 1.9); else c.arc(X, 0, 7, 0.3, Math.PI - 0.3); c.stroke(); } else { c.fillStyle = INK; c.beginPath(); c.ellipse(X, 2, 5.6, 7.6, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X + 1.8, -1, 2.2, 0, 7); c.fill(); }
    }
    if (who === 'dad') { c.lineWidth = 5; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 13 + ex, -13); c.lineTo(q * 28 + ex, -13); c.stroke(); } }
    const my = 20, mx = ex * 0.9;
    c.lineWidth = 4;
    if (face === 'open') { c.beginPath(); c.moveTo(mx - 13, my - 2); c.quadraticCurveTo(mx, my + 1, mx + 13, my - 2); c.quadraticCurveTo(mx + 9, my + 16, mx, my + 16); c.quadraticCurveTo(mx - 9, my + 16, mx - 13, my - 2); c.closePath(); c.fillStyle = '#c92a3f'; c.fill(); c.stroke(); }
    else if (face === 'oh') { c.beginPath(); c.ellipse(mx, my + 4, 6.5, 8.5, 0, 0, 7); c.fillStyle = '#c92a3f'; c.fill(); c.stroke(); }
    else { c.beginPath(); c.arc(mx, my - 5, 10, 0.35, Math.PI - 0.35); c.stroke(); }
    c.restore();
  };
  // 팔: 어깨에서 손까지, 팔꿈치는 바깥 아래로 굽음
  const arm = (side, to) => {
    const q = side === 'L' ? -1 : 1, S = [q * 31, chest[1] + 4]; let hx = chest[0] + to[0], hy = chest[1] + to[1];
    const dx = hx - S[0], dy = hy - S[1], d0 = Math.hypot(dx, dy) || 1, seg = 46, d = Math.min(d0, seg * 2 - 1);
    hx = S[0] + dx / d0 * d; hy = S[1] + dy / d0 * d;
    const h = Math.sqrt(seg * seg - d * d / 4), nx = -dy / d0, ny = dx / d0;
    const a = [(S[0] + hx) / 2 + nx * h, (S[1] + hy) / 2 + ny * h], b = [(S[0] + hx) / 2 - nx * h, (S[1] + hy) / 2 - ny * h];
    const v = (p) => p[0] * q + p[1] * 0.55; // 바깥·아래쪽 팔꿈치
    let E = v(a) > v(b) ? a : b;
    if (crossed) { E = [q * 52, -84]; hx = q * (58 - 92 * crossed); hy = chest[1] + 74 - 84 * crossed; }
    limb(c, [S, E, [hx, hy]], 17, SKIN);
    limb(c, [S, [S[0] + (E[0] - S[0]) * 0.5, S[1] + (E[1] - S[1]) * 0.5]], 21, shirt);
    c.save(); c.translate(hx, hy); c.rotate(Math.atan2(hy - E[1], hx - E[0]));
    hold[side + 'under']?.(c); disc(c, 5, 0, 13 * palm, SKIN, 5); hold[side]?.(c); c.restore();
  };
  if (back) { arm('L', L); arm('R', R); head(); } else { head(); arm('L', L); arm('R', R); }
  c.restore();
}
// 화면 자리 → 손 값
export const reach = (k, x, y) => { const g = (k.s || 1) * (k.who === 'dad' ? 1.16 : 1); return [(x - k.x) / g, (y - k.y) / g + 122]; };

// 화면을 누르는 손가락. press 0~1
export function finger(c, x, y, press = 0, s = 1) {
  c.save(); c.translate(x, y); if (press > 0.2) { c.globalAlpha = 0.9; c.lineWidth = 6; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, 16 + press * 22, 0, 7); c.stroke(); c.globalAlpha = 1; }
  c.translate((1 - press) * 20, (1 - press) * 24); c.rotate(-0.42); c.scale(s, s);
  c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; c.fillStyle = SKIN;
  c.beginPath(); c.moveTo(-14, 14); c.bezierCurveTo(-14, -8, 14, -8, 14, 14); c.lineTo(14, 58); c.bezierCurveTo(30, 48, 40, 58, 36, 66); c.bezierCurveTo(52, 60, 58, 70, 54, 78); c.bezierCurveTo(66, 76, 70, 86, 68, 98); c.lineTo(66, 128); c.bezierCurveTo(62, 152, 4, 154, -8, 134); c.lineTo(-34, 100); c.bezierCurveTo(-44, 84, -28, 74, -14, 88); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(14, 58); c.lineTo(14, 80); c.moveTo(36, 68); c.lineTo(35, 86); c.moveTo(54, 80); c.lineTo(52, 94); c.stroke();
  c.restore();
}
// 폰 화면 안에 그리기: inside(c) 는 0,0~w,h 안에 그림
export function phone(c, inside, { x = 400, y = 246, w = 560, h = 330, bg = '#5cc0ff', wall = '#ffd23f' } = {}) {
  c.fillStyle = wall; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.3; c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i % 8) * 110 + (i >> 3) % 2 * 55, (i >> 3) * 110 + 20, 14, 0, 7); c.fill(); } c.restore();
  c.save(); c.translate(x - w / 2, y - h / 2);
  c.fillStyle = 'rgba(20,25,60,.22)'; c.beginPath(); c.roundRect(-18, -8, w + 36, h + 36, 40); c.fill();
  box(c, -20, -18, w + 40, h + 36, 40, '#2b2f55', 5);
  c.save(); c.beginPath(); c.roundRect(0, 0, w, h, 22); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, w, h); inside(c, w, h); c.restore();
  c.restore();
}
