// 공통 화면 효과 (아빠표 게임 9개가 같은 파일을 씀 — 고칠 땐 모든 저장소에 똑같이)
//  ✨ 별가루: 버튼을 누르면 누른 자리에서 반짝 (React Bits 'Click Spark'를 바닐라 JS로 옮김)
//  🔢 점수 올라가기: 결과 화면이 열릴 때 data-countup 붙은 칸의 숫자가 0부터 올라감 ('Count Up')
//  🔄 돌아가는 글자: data-rotate="문구1|문구2" 를 붙이면 원래 문구와 번갈아 한 글자씩 바뀜 ('Rotating Text')
//  🏠 게임 목록: data-portal 붙은 버튼 → 아빠표 게임 포털로
//
// 원칙: 카메라 인식 성능 때문에 게임하는 동안(body[data-screen] = play·lobby 등)에는 아무 효과도 안 냄.
//       첫 화면·결과 화면에서만. 움직임 줄이기 설정(prefers-reduced-motion)이면 효과 끔.
// 보안: 외부 파일 없음, innerHTML 안 씀(글자는 textContent로만), 인라인 스타일 속성 대신 CSSOM.
// 설정(선택): <html data-fx-quiet="play lobby"> 로 효과를 끌 화면 이름을 바꿀 수 있음.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const QUIET = (document.documentElement.dataset.fxQuiet || 'play lobby countdown loading').split(/\s+/);
const quiet = () => reduce.matches || QUIET.includes(document.body?.dataset.screen || '');
const visible = (el) => el.isConnected && el.getClientRects().length > 0;

// ───────── ✨ 별가루 (Click Spark) ─────────
const SPARK = { count: 9, radius: 34, size: 16, width: 3.5, ms: 420, colors: ['#ffd54a', '#ff8fb8', '#7fd6ff', '#ffffff'] };
let cv = null, cx = null, sparks = [], raf = 0;

function ensureCanvas() {
  if (cv) return;
  cv = document.createElement('canvas');
  cv.className = 'fx-spark';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  cx = cv.getContext('2d');
}
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function drawSparks(now) {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  sparks = sparks.filter((s) => now - s.t0 < SPARK.ms);
  for (const s of sparks) {
    const k = (now - s.t0) / SPARK.ms;
    const e = k * (2 - k);                       // ease-out
    const dist = e * SPARK.radius * s.scale;
    const len = SPARK.size * s.scale * (1 - e);
    cx.globalAlpha = 1 - k * 0.6;
    cx.strokeStyle = s.color;
    cx.lineWidth = SPARK.width * s.scale;
    cx.lineCap = 'round';
    cx.beginPath();
    cx.moveTo(s.x + dist * Math.cos(s.a), s.y + dist * Math.sin(s.a));
    cx.lineTo(s.x + (dist + len) * Math.cos(s.a), s.y + (dist + len) * Math.sin(s.a));
    cx.stroke();
  }
  cx.globalAlpha = 1;
  if (sparks.length) raf = requestAnimationFrame(drawSparks);
  else { raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
}
function burst(x, y, scale = 1) {
  ensureCanvas(); fitCanvas();
  const t0 = performance.now();
  const turn = Math.random() * Math.PI;
  for (let i = 0; i < SPARK.count; i++) {
    sparks.push({ x, y, t0, scale, a: turn + (2 * Math.PI * i) / SPARK.count, color: SPARK.colors[i % SPARK.colors.length] });
  }
  if (!raf) raf = requestAnimationFrame(drawSparks);
}
document.addEventListener('pointerdown', (e) => {
  if (quiet() || e.button > 0) return;
  const b = e.target.closest?.('button, .btn, [role="radio"], [role="tab"], .chip, a[href]');
  if (!b || b.disabled || b.closest('[data-nofx]')) return;
  // 화면 크기가 커지면(TV) 별가루도 조금 크게
  burst(e.clientX, e.clientY, Math.max(0.8, Math.min(1.6, Math.min(innerWidth, innerHeight) / 500)));
}, { passive: true, capture: true });

// ───────── 🔢 점수 올라가기 (Count Up) ─────────
// 숫자 모양(쉼표·소수점 자리)은 그대로 두고 0부터 올라감. "1:23.4" 처럼 시계 모양 숫자는 그대로 둠.
const NUM = /\d[\d,]*(?:\.\d+)?/g;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

function fmt(v, dec, comma) {
  let s = v.toFixed(dec);
  if (comma) { const [i, d] = s.split('.'); s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : ''); }
  return s;
}
export function countUp(el, ms = 1100) {
  if (!el) return;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const jobs = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.data, parts = [];
    let last = 0, any = false;
    for (const m of text.matchAll(NUM)) {
      const before = text[m.index - 1], after = text[m.index + m[0].length];
      if (before === ':' || after === ':' || before === '.') continue;
      const raw = m[0].replace(/,$/, '');
      const dec = (raw.split('.')[1] || '').length;
      const to = Number(raw.replace(/,/g, ''));
      if (!Number.isFinite(to) || to === 0) continue;
      parts.push(text.slice(last, m.index), { to, dec, comma: raw.includes(',') || to >= 10000 });
      last = m.index + raw.length; any = true;
    }
    if (!any) continue;
    parts.push(text.slice(last));
    jobs.push({ n, final: text, parts, shown: text });
  }
  if (!jobs.length) return;
  if (reduce.matches) return;
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms), e = easeOut(k);
    let alive = false;
    for (const j of jobs) {
      if (j.n.data !== j.shown) continue;        // 게임이 그새 글자를 바꿨으면 손대지 않음
      j.shown = k >= 1 ? j.final : j.parts.map((p) => (typeof p === 'string' ? p : fmt(p.to * e, p.dec, p.comma))).join('');
      j.n.data = j.shown;
      alive = true;
    }
    if (k < 1 && alive) requestAnimationFrame(step);
  };
  el.classList.remove('fx-pop'); void el.offsetWidth; el.classList.add('fx-pop');
  step(t0);
  requestAnimationFrame(step);
}
// 화면이 바뀔 때(body[data-screen]) 새로 보이는 data-countup 칸을 올림. 같은 글자는 한 번만(랭킹 갔다 와도 다시 안 셈)
function runCountUps() {
  for (const el of document.querySelectorAll('[data-countup]')) {
    if (!visible(el)) continue;
    const t = el.textContent;
    if (el.fxCounted === t) continue;
    el.fxCounted = t;
    countUp(el);
  }
}

// ───────── 🔄 돌아가는 글자 (Rotating Text) ─────────
// 원래 문구(굵은 글씨·줄바꿈 그대로) + data-rotate 문구들을 번갈아 보여 줌. *별표*로 감싼 부분은 굵게.
const ROT_MS = 3200, STAGGER = 28;

function phraseFrag(str) {
  const f = document.createDocumentFragment();
  str.split(/(\*[^*]+\*|\n)/).forEach((p) => {
    if (!p) return;
    if (p === '\n') f.append(document.createElement('br'));
    else if (p.startsWith('*') && p.endsWith('*') && p.length > 2) { const b = document.createElement('b'); b.textContent = p.slice(1, -1); f.append(b); }
    else f.append(document.createTextNode(p));
  });
  return f;
}
// 글자마다 span으로 감싸 차례로 올라오게. 낱말은 줄이 안 끊기게 묶음
function splitChars(root) {
  let i = 0;
  const walk = (node) => {
    for (const c of [...node.childNodes]) {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const w of c.data.split(/(\s+)/)) {
          if (!w) continue;
          if (/^\s+$/.test(w)) { f.append(document.createTextNode(w)); continue; }
          const word = document.createElement('span'); word.className = 'fx-w';
          for (const ch of Array.from(w)) {
            const s = document.createElement('span'); s.className = 'fx-ch'; s.textContent = ch;
            s.style.animationDelay = `${i++ * STAGGER}ms`;
            word.append(s);
          }
          f.append(word);
        }
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
    }
  };
  walk(root);
  return i;
}
function setupRotate(el) {
  if (el.fxRot) return;
  const extra = (el.dataset.rotate || '').split('|').map((s) => s.trim()).filter(Boolean);
  if (!extra.length) return;
  const first = document.createDocumentFragment();
  for (const c of el.childNodes) first.append(c.cloneNode(true));
  const slides = [first, ...extra.map((s) => phraseFrag(s.replace(/\\n/g, '\n')))];
  el.fxRot = { i: 0, slides };
  el.classList.add('fx-rot');
  setInterval(() => {
    if (quiet() || !visible(el) || document.hidden) return;
    const r = el.fxRot;
    r.i = (r.i + 1) % r.slides.length;
    const box = document.createElement('span'); box.className = 'fx-rot-in';
    box.append(r.slides[r.i].cloneNode(true));
    splitChars(box);
    const old = [...el.childNodes];
    const out = document.createElement('span'); out.className = 'fx-rot-out';
    out.append(...old);
    el.replaceChildren(out, box);
    setTimeout(() => { if (out.isConnected) out.remove(); }, 380);
  }, el.dataset.rotateMs ? Math.max(1500, Number(el.dataset.rotateMs)) : ROT_MS);
}

// ───────── 🏠 게임 목록(아빠표 게임 포털)으로 돌아가기 ─────────
// data-portal 붙은 버튼을 누르면 포털로. 주소를 바꾸려면 data-portal="주소"
// 포털 안(/play/<게임>/)에서 열렸으면 같은 주소의 첫 화면으로 (앱에서 주소 바가 안 뜨게)
const PORTAL = location.pathname.startsWith('/play/') ? '/' : 'https://movejam.app/';
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-portal]');
  if (!b) return;
  const url = b.dataset.portal && /^https:\/\//.test(b.dataset.portal) ? b.dataset.portal : PORTAL;
  setTimeout(() => location.assign(url), reduce.matches ? 0 : 160);   // 별가루가 잠깐 보이게
});

// ───────── 시작 ─────────
function init() {
  document.querySelectorAll('[data-rotate]').forEach(setupRotate);
  runCountUps();
  new MutationObserver(() => requestAnimationFrame(runCountUps))
    .observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();

export const fx = { countUp, burst };
