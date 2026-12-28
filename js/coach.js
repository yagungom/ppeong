// 따라 하기 틀 — 처음 할 때 한 번, 직접 해 보면서 배우는 짧은 연습 (모든 무브잼 게임이 똑같은 파일을 씀)
//  원본은 appagames/tools/coach/coach.js. 고칠 때는 원본을 고치고 node tools/coach/sync.mjs 로 모든 게임에 복사
//  글을 못 읽어도 되게 목소리 + 똑같이 움직이는 어린이(카메라)나 손가락(폰)으로 보여 줌.
//  해낼 때까지 기다려 주고, HELP 초 동안 못 하면 대신 해 주고 넘어감. 무엇을 따라 할지는 게임마다 js/learn.js 에 적음
import { kid, finger, at, box, star, clamp, INK } from './guide-kid.js';

const HELP = 24;            // 이만큼(초) 해도 안 되면 저절로 넘어감
const AGAIN = 7;            // 못 하고 있으면 이만큼마다 다시 말해 줌
const INTRO = 2, GOOD = 1.6, END = 2.6;
const DIR = 'assets/voice/coach/';
const LINES = { try: '먼저 따라 해 봐요!', good: '잘했어요!', ready: '준비 끝! 이제 출발!', come: '화면 안으로 들어와 줘!' };

// 소리: 아이폰은 한 번이라도 누를 때 튼 소리 통만 나중에 저절로 틀 수 있어서, 하나를 처음 누를 때 미리 열어 두고 계속 씀
const player = new Audio();
let opened = false;
const open = () => { if (opened || !player.paused) return; opened = true; player.src = DIR + 'silent.mp3'; player.play().catch((e) => { if (e?.name === 'NotAllowedError') opened = false; }); };
for (const type of ['pointerup', 'keydown']) addEventListener(type, open, { capture: true, passive: true });
function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find((x) => /^ko/i.test(x.lang));
    u.lang = 'ko-KR'; if (v) u.voice = v; u.pitch = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { /* 소리가 안 나와도 그림으로 알 수 있음 */ }
}

// 해 봤는지 기억 (카메라와 폰은 노는 법이 달라서 따로)
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
export const learned = (key, input) => Boolean(read(key)[input]);
const remember = (key, input) => { try { localStorage.setItem(key, JSON.stringify({ ...read(key), [input]: true })); } catch { /* 저장이 막힌 브라우저 */ } };
// 하는 법에서 [따라 하기]를 누르면 다음 판을 연습부터 (한 번만)
let asked = false;
export const askPractice = () => { asked = true; };
export const wantsPractice = (key, input) => asked || !learned(key, input);

export class Coach {
  // host: 놀이 화면을 담은 요소, key: 기억할 이름, input: 'camera'|'touch', steps: 할 일들
  // low: 글을 아래에 (위쪽에 문제 카드가 있는 놀이)
  // here(): 카메라에 사람이 보이나, mute(): 소리를 껐나, onDone(): 끝나면 진짜 놀이 시작
  // beside: 놀이가 스스로 차례를 이끌고 말도 해 주는 게임용. 진짜 놀이 옆에서 어린이·손가락 그림만 보여 줌 (글·별·칭찬·건너뛰기 없음)
  //         단계마다 now() 가 참일 때만 보이고, 건너뛴 단계는 done() 으로 넘어감. voice: true 면 단계가 보일 때 say 를 읽어 줌
  constructor({ host, key, input, steps, here = () => true, mute = () => false, low = false, beside = false, voice = false, onDone = () => {} }) {
    Object.assign(this, { host, key, input, steps, here, mute, low, beside, voice, onDone });
    this.i = beside ? 0 : -1; this.gap = beside ? 0 : INTRO; this.t = 0; this.ask = 0; this.away = 0; this.held = 0; this.over = false;
    const make = (tag, cls, to) => { const e = document.createElement(tag); e.className = cls; to.append(e); return e; };
    this.el = make('div', `coach${low ? ' low' : ''}${beside ? ' beside' : ''}`, host);
    this.stars = make('canvas', 'coach-stars', this.el); this.text = make('p', 'coach-text', this.el); this.text.setAttribute('aria-live', 'polite');
    this.card = make('canvas', 'coach-card', this.el); this.hand = make('canvas', 'coach-hand', this.el);
    this.skip = make('button', 'btn coach-skip', this.el); this.skip.type = 'button'; this.skip.textContent = '건너뛰기';
    this.skip.addEventListener('click', (e) => { e.stopPropagation(); this.finish(); });
    this.stamps = []; asked = false;
    if (beside) { for (const e of [this.stars, this.text, this.skip]) e.hidden = true; this.fit(); } else { this.say('try'); this.write(LINES.try); }
  }

  get step() { return this.steps[this.i]; }
  get busy() { return this.gap <= 0 && !this.over; }

  say(id, text = LINES[id]) {
    if (this.mute()) return;
    player.pause(); player.muted = false; player.src = DIR + id + '.mp3';
    player.play().catch((e) => { if (e?.name !== 'AbortError' && !this.over) speak(text); });
  }
  write(s, now = false) { if (this.shown === s) return; this.shown = s; this.text.textContent = s; this.text.classList.toggle('now', now); this.fit(); }
  prompt() { const s = this.step; this.ask = this.t + AGAIN; this.say(s.id, s.say); }

  next() {
    this.i++; this.t = 0; this.gap = 0; this.away = 0;
    if (!this.step) { this.finish(); return; }
    this.step.enter?.(); this.write(this.step.show || this.step.say, true); this.prompt();
  }
  // quick: 바로 다음 동작으로 이어지는 것 (칭찬 없이). own: 놀이가 스스로 말해 주는 것 (칭찬 목소리만 빼고, hold 로 다 들을 때까지 기다림)
  win() {
    const s = this.step;
    this.stamps[this.i] = 0; this.held = 0; const last = this.i === this.steps.length - 1; s.leave?.();
    this.gap = last ? END : s.quick ? 0.6 : GOOD; if (last || !(s.quick || s.own)) this.say(last ? 'ready' : 'good'); this.write(last ? LINES.ready : s.own ? '' : LINES.good);
  }
  finish() {
    if (this.over) return; this.over = true; if (!this.beside) { player.pause(); try { speechSynthesis.cancel(); } catch { /* 없음 */ } }
    this.el.remove(); remember(this.key, this.input); this.onDone();
  }
  // 놀이를 그만두고 나갈 때 (해 본 것으로 치지 않음)
  close() { if (this.over) return; this.over = true; player.pause(); try { speechSynthesis.cancel(); } catch { /* 없음 */ } this.el.remove(); }

  // 놀이 화면이 움직일 때마다 부름 (멈춤 화면에서는 안 부르면 같이 멈춤)
  update(dt) {
    if (this.over) return;
    if (this.beside) { this.follow(dt); return; }
    for (let i = 0; i < this.stamps.length; i++) this.stamps[i] += dt;
    if (this.gap > 0) {
      this.gap -= dt; if (this.gap <= 0 && (this.held += dt) < (this.step?.holdMax || 7) && this.step?.hold?.()) this.gap = 0.001; // 해낸 장면(날아가는 공 등)이 끝날 때까지 조금 더
      if (this.gap <= 0) this.next(); if (!this.over) this.draw(); return; }
    // 화면 밖으로 나가면 돌아올 때까지 기다림
    if (!this.here()) { this.away += dt; if (this.away > 1.5 && !this.called) { this.called = true; this.say('come'); this.write(LINES.come); } } else {
      if (this.called) { this.called = false; this.write(this.step.show || this.step.say, true); }
      this.away = 0; this.t += dt; const s = this.step;
      s.tick?.(dt, this.t);
      if (s.done()) this.win(); else if (this.t > HELP) { s.help?.(); this.win(); } else if (this.t > this.ask) this.prompt();
    }
    this.draw();
  }

  follow(dt) {
    while (this.step?.done()) { this.i++; this.t = 0; this.told = false; }
    if (!this.step) { this.finish(); return; }
    this.on = this.here() && (!this.step.now || this.step.now());
    if (this.on) { this.t += dt; if (this.voice && !this.told) { this.told = true; this.say(this.step.id, this.step.say); } } else this.t = 0;
    this.draw();
  }

  // ── 그리기 ──
  fit() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight; this.w = w; this.h = h;
    this.u = Math.min(w, h) / 100; this.tall = h > w; this.el.classList.toggle('tall', this.tall);
    const card = this.low && this.input === 'camera' ? 2 * (Math.min(h * 0.4, w * 0.42) * 1.08 + this.u * 5) : 0; // 아래에 쓸 때는 어린이 그림 옆으로
    const room = card ? w - card : this.tall ? w * 0.94 : w - Math.max(this.u * 64, 260), size = Math.min(this.u * (this.tall ? 8.5 : 8), room / Math.max(6, [...(this.shown || '')].length * 0.88));
    this.el.style.setProperty('--u', this.u.toFixed(2) + 'px'); this.el.style.setProperty('--size', size.toFixed(1) + 'px');
  }
  paint(cv, w, h) { const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.setProperty('width', w + 'px'); cv.style.setProperty('height', h + 'px'); } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); return c; }
  draw() {
    if (this.host.clientWidth !== this.w || this.host.clientHeight !== this.h) this.fit();
    const u = this.u, n = this.steps.length, r = Math.max(u * 2.9, 13), busy = this.busy && !this.called && (!this.beside || this.on), s = this.step;
    // 해낼 때마다 노랗게 차는 별
    const g = this.paint(this.stars, r * 2.5 * n + r * 0.4, r * 2.9);
    for (let i = 0; i < n; i++) { const a = this.stamps[i], on = a != null, k = on ? clamp(a / 0.35) : 1; star(g, r * (1.45 + i * 2.5), r * 1.5, r * (on ? 0.5 + 0.5 * k + Math.sin(k * Math.PI) * 0.35 : 0.9), on ? '#ffd23f' : 'rgba(255,255,255,.55)', 0, r * 0.2); }
    const show = (e, on) => { if (e.hidden === on) e.hidden = !on; };
    // 카메라: 옆에서 똑같이 움직이는 어린이
    const pose = busy && s.kid; show(this.card, Boolean(pose));
    if (pose) {
      const h = Math.min(this.h * 0.4, this.w * 0.42), k = h / 270, q = this.t % (s.loop || 1.9), c = this.paint(this.card, 290 * k, h);
      this.card.classList.toggle('right', s.side === 'R'); this.card.classList.toggle('mid', s.side === 'M'); c.scale(k, k);
      box(c, 3, 3, 284, 264, 34, '#fff', 6); c.save(); c.beginPath(); c.roundRect(6, 6, 278, 258, 31); c.clip();
      s.back?.(c, q); kid(c, { x: 145, y: 252, s: 0.98, ...s.kid(q) }); s.prop?.(c, q); c.restore();
    }
    // 폰: 눌러야 할 자리에서 움직이는 손가락. x, y = 놀이 화면에서의 자리(0~1), x2·y2 가 있으면 끌기, press = 누른 정도(0~1)를 직접 정하기
    const f = busy && s.finger ? s.finger() : null; show(this.hand, Boolean(f));
    if (f) {
      const z = Math.max(0.42, Math.min(1, u * 0.135)), W = 200 * z, H = 250 * z, q = this.t % (s.loop || (f.x2 == null ? 1.1 : 1.8)), L = s.loop || 1.8;
      const press = f.press != null ? f.press : f.x2 == null ? at(q, 0, 0, 0.3, 1, 0.55, 1, 0.85, 0) : at(q, 0, 0, 0.2, 1, L - 0.35, 1, L - 0.1, 0), go = f.x2 == null ? 0 : at(q, 0.3, 0, L - 0.5, 1);
      const x = (f.x + ((f.x2 ?? f.x) - f.x) * go) * this.w, y = (f.y + ((f.y2 ?? f.y) - f.y) * go) * this.h, c = this.paint(this.hand, W, H);
      c.scale(z, z); finger(c, 50, 50, press);
      this.hand.style.setProperty('transform', `translate(${(x - 50 * z).toFixed(1)}px, ${(y - 50 * z).toFixed(1)}px)`);
    }
  }
}
export { at, INK };
export * from './guide-kid.js';
