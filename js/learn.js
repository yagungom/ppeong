// 따라 하기 (처음 한 번): 방향 고르기 → 뻥 차기 → 세게 차기.  틀은 js/coach.js
//  진짜 차례(고르기·차기)를 그대로 쓰되, 연습이라 키퍼는 늘 다른 쪽으로 뛰고 점수는 안 남음 (game.js 의 lesson)
import { Coach, at, disc, INK } from './coach.js';

export const KEY = 'pk.learned';
const HARD = { touch: 0.2, camera: 0.3 }; // '세게' 로 쳐 주는 세기 (0~1)

export function startLearn(G, opts) {
  const touch = G.input?.kind !== 'camera';
  const hard = HARD[touch ? 'touch' : 'camera']; let shot = 0, best = 0;
  const ready = (dir) => { shot = 0; best = 0; if (G.phase !== 'kick') { G._startAim(); G.chooseAim(dir); } };
  G.lesson = {
    shot(power) { shot++; best = Math.max(best, power); if (coach.step?.id.startsWith('power') && power < hard) G.texts.push({ text: '더 세게!', x: 640, y: 420, life: 0, max: 1.4, color: '#ffffff' }); },
    next() { if (coach.busy) { G._startAim(); if (!coach.step.id.startsWith('aim')) G.chooseAim('right'); } else G.phaseT = 0; }, // 공이 다 날아감: 할 일이 남았으면 한 번 더
  };
  G._startAim();
  const spot = (p) => ({ x: (p.x * G.view.s + G.view.x) / G.VW, y: (p.y * G.view.s + G.view.y) / G.VH });
  const push = (up) => () => { const a = spot(G.ballPos), b = spot({ x: G.ballPos.x, y: G.ballPos.y - up }); return { x: a.x, y: a.y, x2: b.x, y2: b.y }; };
  const ball = (c, x, y, r) => { disc(c, x, y, r, '#fff', 4); disc(c, x, y, r * 0.36, INK, 0); };
  const kick = (big) => (q) => ({ shirt: '#ff6b5e', L: at(q, 0.3, [-58, 74], 0.7, [-80, 10], 1.2, [-70, 30], 1.6, [-58, 74]), R: at(q, 0.3, [58, 74], 0.7, [70, 50], 1.2, [80, 10], 1.6, [58, 74]), lean: at(q, 0.3, 0, 0.7, 0.12, 0.95, big ? -0.2 : -0.12, 1.6, 0), face: q > 0.85 && q < 1.5 ? 'open' : 'smile', kick: at(q, 0.3, [23, -6, 1], 0.7, [40, -14, 1.15], 0.85, [34, big ? -52 : -38, 0.85], 1.2, [30, big ? -58 : -44, 0.8], 1.6, [23, -6, 1]) });
  const fly = (big) => (c, q) => { const k = Math.max(0, q - 0.85) * (big ? 620 : 380); if (k < 420) ball(c, 184 + k * 0.5, 236 - k, 15); };
  const flying = () => G.phase === 'fly' || (G.phase === 'result' && G.phaseT < 1.6);
  const coach = G.coach = new Coach({
    ...opts, key: KEY, input: touch ? 'touch' : 'camera', here: () => touch || G.input.present,
    steps: [
      { id: touch ? 'aim-touch' : 'aim', say: touch ? '풍선을 톡 눌러 고르세요!' : '팔을 옆으로 쭉 뻗어 골라요!', side: 'R', enter() { if (G.phase !== 'aim') G._startAim(); },
        kid: touch ? null : (q) => ({ shirt: '#ff6b5e', R: at(q, 0.2, [58, 74], 0.7, [96, -8], 1.5, [96, -8], 1.85, [58, 74]), look: at(q, 0.2, 0, 0.6, 0.8, 1.5, 0.8, 1.8, 0) }), prop: (c, q) => { disc(c, 256, 112, 24 + (q > 0.7 && q < 1.5 ? 5 : 0), q > 0.7 && q < 1.5 ? '#ffd23f' : '#74c0fc', 5); },
        finger: touch ? () => spot(G.balloons()[2]) : null, done: () => G.phase !== 'aim', help: () => G.chooseAim('right') },
      { id: touch ? 'kick-touch' : 'kick', say: touch ? '공을 위로 쓱 밀어 올려요!' : '발로 공을 뻥 차요!', side: 'R', enter: () => ready('right'), kid: touch ? null : kick(false), prop: fly(false), finger: touch ? push(230) : null, done: () => shot > 0, help: () => G.shoot(0.5), hold: flying },
      { id: touch ? 'power-touch' : 'power', say: touch ? '빨리 밀면 높이 날아가요!' : '세게 차면 높이 날아가요!', side: 'R', loop: touch ? 1.2 : 1.9, enter: () => ready('left'), kid: touch ? null : kick(true), prop: fly(true), finger: touch ? push(380) : null, done: () => best >= hard, help: () => G.shoot(0.9), hold: flying },
    ],
  });
  return coach;
}
