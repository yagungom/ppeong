// 손맛 효과: 잡기·맞히기·성공 순간에 캔버스 위로 터지는 만화 같은 반응 (여러 게임이 같은 파일을 씀)
//  const juice = new Juice();
//  매 프레임: juice.fit(W, H) · juice.update(dt) → juice.push(ctx) 뒤에 장면 그리기 → juice.draw(ctx)
//  순간마다: juice.hit(x, y, { c: '#ff6b6b', p: 0.6, word: '톡!' })   p = 세기 0~1
//  울림:     juice.wave(x, y) · 큰 성공: juice.cheer()
//  점수로:   juice.fly(x, y, tx, ty, { c, n, land: () => {} })          별이 점수판으로 날아감
//  그림은 모두 도형으로 그 자리에서 그림. 흐림·그림자 효과를 안 써서 느린 폰에서도 가벼움
const TAU = Math.PI * 2;
const MAX_BITS = 110;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const outCubic = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const outBack = (k) => { const q = clamp(k, 0, 1) - 1; return 1 + 2.9 * q * q * q + 1.9 * q * q; }; // 살짝 커졌다 제자리
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export class Juice {
  constructor({ ink = '#1d2440', font = (px) => `900 ${px}px Pretendard, sans-serif` } = {}) {
    this.ink = ink; this.font = font; this.calm = calm();
    this.W = 1280; this.H = 720; this.u = 7.2;
    this.clear();
  }
  clear() { this.bits = []; this.pows = []; this.words = []; this.flies = []; this.kickP = 0; this.kickT = 9; this.kickA = 0; this.stop = 0; }
  // u = 화면 짧은 쪽의 1/100. 모든 크기는 이걸로 재서 폰·TV 에서 같은 느낌
  fit(W, H) { this.W = W; this.H = H; this.u = Math.min(W, H) / 100; }
  get busy() { return this.bits.length + this.pows.length + this.words.length + this.flies.length > 0; }

  // ── 순간 ──
  // 탁! 터지는 별 모양 + 충격파 + 튀는 조각 + 글자. dir(라디안)을 주면 조각이 그쪽으로 쏠림
  hit(x, y, { c = '#ffd23f', p = 0.6, word = '', wc = null, dir = null, r = 0, dy = null, pow = true, k = 0.8, wl = 0.8 } = {}) {
    const u = this.u, R = r || u * (7 + p * 9);
    this.pows.push({ x, y, R, c, t: 0, life: 0.2 + p * 0.1, rot: rand(0, TAU), n: 9 + Math.round(p * 4), pow });
    this.chips(x, y, { c, n: Math.round(7 + p * 11), v: 0.75 + p * 0.75, dir });
    if (word) this.word(word, x, y + (dy ?? -(R + u * 6)), { c: wc || c, size: 6.4 + p * 4.6, life: wl }); // wl = 글자가 떠 있는 시간
    if (k) this.kick(p * k, dir); // k = 화면이 흔들리는 정도 (0이면 안 흔들림)
  }
  // 조각: 별·동그라미·세모가 확 튀었다가 떨어지며 작아짐
  chips(x, y, { c = '#ffd23f', n = 12, v = 1, dir = null, spread = 1.1, up = 26, kinds = 3, s = 1 } = {}) {
    const u = this.u, cols = [].concat(c).concat(['#ffffff', '#ffd23f']);
    for (let i = 0; i < n && this.bits.length < MAX_BITS; i++) {
      const a = dir == null ? (i / n) * TAU + rand(-0.25, 0.25) : dir + rand(-spread, spread), q = rand(90, 190) * v * u;
      this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up * u * v, r: rand(1.1, 2.4) * u * s, c: cols[i % cols.length], k: i % kinds, a: rand(0, TAU), w: rand(-9, 9), t: 0, life: rand(0.45, 0.85) });
    }
  }
  // 울림: 고리가 차례로 퍼져 나감 (종소리·북소리처럼 '댕~' 하는 순간)
  wave(x, y, { r = 0, n = 3, gap = 0.13, grow = 2.6 } = {}) {
    for (let i = 0; i < n; i++) this.pows.push({ x, y, R: r || this.u * 14, t: -i * gap, life: 0.6, n: 0, pow: false, grow, thin: 1.5 });
  }
  // 큰 성공: 양쪽에서 색종이가 뿜어져 나옴
  cheer(n = 60, cols = ['#ff5a5f', '#ffd23f', '#35c48d', '#2f8cff', '#ff9a3c', '#ffffff']) {
    const { W, H, u } = this;
    for (let i = 0; i < n && this.bits.length < MAX_BITS; i++) {
      const left = i % 2 === 0, a = left ? rand(-1.35, -0.75) : Math.PI - rand(-1.35, -0.75);
      const q = rand(0.55, 1.25) * Math.hypot(W * 0.5, H) * 1.5;
      this.bits.push({ x: left ? -u * 2 : W + u * 2, y: H * 0.86, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: rand(1.4, 2.4) * u, c: cols[i % cols.length], k: 3, a: rand(0, TAU), w: rand(-8, 8), t: -rand(0, 0.18), life: rand(1.5, 2.3), drag: 1.9, g: 105 });
    }
  }
  // 글자: 한 자씩 통통 튀어나옴
  word(text, x, y, { c = '#ffd23f', size = 9, life = 0.8 } = {}) {
    if (this.words.length > 5) this.words.shift();
    this.words.push({ s: [...String(text)], x, y, c, px: Math.round(size * this.u), t: 0, life, w: null });
  }
  // 별 몇 개가 (tx, ty) 점수판으로 날아가 톡 꽂힘
  fly(x, y, tx, ty, { c = '#ffd23f', n = 4, land = null, s = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.4, 0.4), q = rand(9, 17) * this.u;
      this.flies.push({ x, y, bx: x + Math.cos(a) * q, by: y + Math.sin(a) * q, tx, ty, c, r: rand(2, 2.8) * this.u * s, t: -i * 0.045, d: 0.52, land: i === 0 ? land : null });
    }
  }
  // 화면이 한 번 쿵 (마구 떨지 않고 짧게 튕겼다 멎음)
  kick(p = 0.5, dir = null) { if (p >= this.kickP * Math.exp(-this.kickT * 9)) { this.kickP = p; this.kickT = 0; this.kickA = dir ?? rand(0, TAU); } }
  // 맞는 순간 잠깐 멈춤. 게임이 time(dt) 로 시간을 받아 쓸 때만 멈춤
  hold(sec) { this.stop = Math.max(this.stop, sec); }
  time(dt) { if (this.stop <= 0) return dt; this.stop -= dt; return 0; }
  // 폰이 짧게 부르르 (손가락으로 놀 때만 부름)
  buzz(ms = 14) { try { navigator.vibrate?.(ms); } catch { /* 진동이 없는 기기 */ } }

  // ── 매 프레임 ──
  update(dt) {
    const u = this.u;
    this.kickT += dt;
    for (const b of this.bits) {
      b.t += dt; if (b.t < 0) continue;
      const d = Math.exp(-dt * (b.drag || 3.2));
      b.vx *= d; b.vy = b.vy * d + (b.g || 210) * u * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    }
    for (const q of this.pows) q.t += dt;
    for (const w of this.words) w.t += dt;
    for (const f of this.flies) {
      f.t += dt; if (f.t < f.d) continue;
      this.pows.push({ x: f.tx, y: f.ty, R: u * 3.4, t: 0, life: 0.2, rot: 0, n: 0, pow: false }); // 꽂히는 자리도 톡
      f.land?.();
    }
    this.bits = this.bits.filter((b) => b.t < b.life && b.y < this.H + 12 * u);
    this.pows = this.pows.filter((q) => q.t < q.life);
    this.words = this.words.filter((w) => w.t < w.life);
    this.flies = this.flies.filter((f) => f.t < f.d);
  }

  // 장면을 그리기 전에: 쿵 하고 밀리는 만큼 (ctx.save() 안에서 부름)
  push(c) {
    const k = this.kickP * Math.exp(-this.kickT * 9);
    if (this.calm || k < 0.015) return;
    const s = Math.cos(this.kickT * 52) * k * this.u * 1.7, z = 1 + k * 0.036;
    c.translate(this.W / 2 + Math.cos(this.kickA) * s, this.H / 2 + Math.sin(this.kickA) * s);
    c.scale(z, z); c.translate(-this.W / 2, -this.H / 2);
  }

  draw(c) {
    if (!this.busy) return;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    for (const q of this.pows) if (q.t >= 0) this._pow(c, q);
    for (const b of this.bits) if (b.t >= 0) this._bit(c, b);
    for (const f of this.flies) if (f.t >= 0) this._fly(c, f);
    for (const w of this.words) this._word(c, w);
    c.restore();
  }

  _pow(c, q) {
    const k = q.t / q.life, u = this.u, out = outCubic(k);
    // 충격파: 굵은 고리가 퍼지며 가늘어짐
    c.globalAlpha = 1 - k * k;
    c.lineWidth = Math.max(0.5, u * (q.thin || 2.2) * (1 - k)); c.strokeStyle = '#fff';
    c.beginPath(); c.arc(q.x, q.y, q.R * (0.7 + out * (q.grow || 1.25)), 0, TAU); c.stroke();
    // 집중선: 바깥으로 갈수록 뾰족한 쐐기
    c.fillStyle = '#fff';
    for (let i = 0; i < q.n; i++) {
      const a = q.rot + (i / q.n) * TAU, r0 = q.R * (0.95 + out * 0.85), r1 = r0 + q.R * (i % 2 ? 0.55 : 0.95) * (1 - k), w = 0.05;
      c.beginPath(); c.moveTo(q.x + Math.cos(a - w) * r0, q.y + Math.sin(a - w) * r0); c.lineTo(q.x + Math.cos(a) * r1, q.y + Math.sin(a) * r1); c.lineTo(q.x + Math.cos(a + w) * r0, q.y + Math.sin(a + w) * r0); c.fill();
    }
    if (!q.pow) return;
    // 만화 터짐: 흰 별 위에 색 별, 테두리는 먹색
    const s = q.R * (k < 0.45 ? outBack(0.35 + k / 0.45 * 0.65) : 1 - (k - 0.45) / 0.55);
    if (s <= 1) return;
    c.globalAlpha = 1;
    this._spike(c, q.x, q.y, s, s * 0.62, q.n, q.rot); c.lineWidth = u * 0.7; c.strokeStyle = this.ink; c.stroke(); c.fillStyle = '#fff'; c.fill();
    this._spike(c, q.x, q.y, s * 0.72, s * 0.44, q.n, q.rot); c.fillStyle = q.c; c.fill();
  }
  _spike(c, x, y, r1, r0, n, rot) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, r = i % 2 ? r0 : r1 * (i % 4 ? 0.86 : 1); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath();
  }
  _star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
  _bit(c, b) {
    const left = 1 - b.t / b.life, r = b.r * Math.min(1, left * 2.4);
    if (r < 0.4) return;
    c.save(); c.globalAlpha = 1; c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.c;
    if (b.k === 3) { c.scale(1, Math.cos(b.t * 9 + b.w)); c.fillRect(-r, -r * 0.6, r * 2, r * 1.2); c.restore(); return; } // 색종이
    if (b.k === 0) this._star(c, r * 1.25);
    else if (b.k === 1) { c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU); }
    else { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.9, r * 0.7); c.lineTo(-r * 0.9, r * 0.7); c.closePath(); }
    c.lineWidth = Math.max(1, this.u * 0.45); c.strokeStyle = this.ink; c.stroke(); c.fill();
    c.restore();
  }
  _at(f, k) { // 바깥으로 튕겼다가 점수판으로 빨려 들어가는 길
    const e = k * k * (3 - 2 * k), i = 1 - e;
    return [i * i * f.x + 2 * i * e * (f.bx * 2 - f.x) + e * e * f.tx, i * i * f.y + 2 * i * e * (f.by * 2 - f.y) + e * e * f.ty];
  }
  _fly(c, f) {
    const k = f.t / f.d, [x, y] = this._at(f, k);
    c.fillStyle = f.c; c.globalAlpha = 0.45;
    for (let i = 1; i < 4; i++) { const [px, py] = this._at(f, Math.max(0, k - i * 0.045)); c.beginPath(); c.arc(px, py, f.r * (0.6 - i * 0.13), 0, TAU); c.fill(); }
    c.globalAlpha = 1; c.save(); c.translate(x, y); c.rotate(k * 7); this._star(c, f.r * (1.25 - k * 0.45));
    c.lineWidth = this.u * 0.5; c.strokeStyle = this.ink; c.stroke(); c.fill(); c.restore();
  }
  _word(c, w) {
    const px = w.px; c.font = this.font(px); c.textAlign = 'center'; c.textBaseline = 'middle';
    w.w ||= w.s.map((ch) => c.measureText(ch).width);
    const total = w.w.reduce((a, b) => a + b, 0), pad = total / 2 + px * 0.25;
    const cx = clamp(w.x, pad, Math.max(pad, this.W - pad)), cy = clamp(w.y, px * 0.8, this.H - px * 0.7); // 화면 밖으로 잘리지 않게
    const off = clamp((w.t - w.life + 0.16) / 0.16, 0, 1);
    let x = cx - total / 2;
    const at = w.s.map((ch, i) => {
      const k = clamp((w.t - i * 0.035) / 0.2, 0, 1), m = x + w.w[i] / 2; x += w.w[i];
      const mid = w.s.length > 1 ? i / (w.s.length - 1) - 0.5 : 0;
      return { ch, x: m, y: cy + Math.abs(mid) * px * 0.16 - outCubic(w.t / w.life) * px * 0.3, s: outBack(k) * (1 - off), r: mid * 0.2 - 0.03, on: k > 0 };
    });
    c.globalAlpha = 1;
    const pass = (f) => { for (const q of at) if (q.on && q.s > 0.02) { c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(q.s, q.s); f(q.ch); c.restore(); } };
    pass((ch) => { c.lineWidth = px * 0.36; c.strokeStyle = this.ink; c.strokeText(ch, 0, px * 0.05); });
    pass((ch) => { c.lineWidth = px * 0.2; c.strokeStyle = '#fff'; c.strokeText(ch, 0, 0); });
    pass((ch) => { c.fillStyle = w.c; c.fillText(ch, 0, 0); });
  }
}
