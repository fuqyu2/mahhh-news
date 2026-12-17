// Tiny deterministic physics for the toys: circles against pegs, segments and a floor, fixed 1/120 s
// steps, a speed cap so nothing tunnels through a wall. A throw or a drop is simulated in full first
// and then played back, so the same seed always gives the same flight (tests rely on this).
import { rng } from './rand.js?v=1';

const DT = 1 / 120;

function collideCircle(b, cx, cy, r, rest, out) {
  const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), min = b.r + r;
  if (d >= min || d === 0) return false;
  const nx = dx / d, ny = dy / d; b.x = cx + nx * min; b.y = cy + ny * min;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; if (out) out(); }
  return true;
}
function collideSeg(b, x1, y1, x2, y2, rest) {
  const ex = x2 - x1, ey = y2 - y1, L2 = ex * ex + ey * ey;
  let t = ((b.x - x1) * ex + (b.y - y1) * ey) / L2; t = Math.max(0, Math.min(1, t));
  return collideCircle(b, x1 + ex * t, y1 + ey * t, 0, rest);
}
const cap = (b, m) => { const s = Math.hypot(b.vx, b.vy); if (s > m) { b.vx *= m / s; b.vy *= m / s; } };

// ---------- Plinko
export const PLINKO = { W: 600, H: 760, slots: [60, 180, 300, 420, 540], ballR: 15, pegR: 7, cupTop: 640, floor: 744 };
export function plinkoPegs() {
  const pegs = [];
  for (let row = 0; row < 8; row++) {
    const y = 150 + row * 62, off = row % 2 ? 0 : 60;
    for (let x = off; x <= 600; x += 120) if (x > 8 && x < 592) pegs.push([x, y]);
    if (row % 2) { pegs.push([4, y]); pegs.push([596, y]); }
  }
  return pegs;
}
export function plinkoCupAt(x, n) { return Math.max(0, Math.min(n - 1, Math.floor(x / (PLINKO.W / n)))); }
// simulate one chip: returns { frames: [[x,y]...] at 60fps, cup, hits: frame indexes of peg taps }
export function plinkoDrop(seed, slot, jitter, nCups = 7) {
  const r = rng(seed); const P = PLINKO, pegs = plinkoPegs();
  const b = { x: P.slots[slot] + (r() - 0.5) * 6, y: 40, vx: 0, vy: 0, r: P.ballR };
  const frames = [], hits = []; let t = 0, still = 0;
  const divs = []; for (let i = 1; i < nCups; i++) divs.push(i * P.W / nCups);
  while (t < 12) {
    b.vy += 1300 * DT; b.x += b.vx * DT; b.y += b.vy * DT;
    for (const [px, py] of pegs) collideCircle(b, px, py, P.pegR, 0.45, () => { b.vx += (r() - 0.5) * 2 * 160 * jitter + (b.x >= px ? 1 : -1) * 30; hits.push(frames.length); });
    for (const x of divs) collideSeg(b, x, P.cupTop, x, P.floor, 0.3);
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > P.W - b.r) { b.x = P.W - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    if (b.y > P.floor - b.r) { b.y = P.floor - b.r; b.vy = -Math.abs(b.vy) * 0.25; b.vx *= 0.8; }
    cap(b, 1100);
    t += DT;
    if (Math.round(t / DT) % 2 === 0) frames.push([b.x, b.y]);
    if (b.y > P.cupTop + 20 && Math.hypot(b.vx, b.vy) < 40) { if (++still > 20) break; } else still = 0;
  }
  return { frames, cup: plinkoCupAt(b.x, nCups), hits };
}

// ---------- Hoop toss (side view)
export const HOOP = { W: 640, H: 700, floor: 640, ballR: 18, start: [118, 520], rimY: 548, depth: 86 };
// basket: { x (centre), w (opening width) }. target: where she tapped. Returns { frames, inBasket, rimHits }
export function hoopThrow(seed, target, basket, wobble) {
  const r = rng(seed); const H = HOOP;
  const tx = target[0] + r.gauss() * wobble, ty = target[1] + r.gauss() * wobble * 0.35;
  const [sx, sy] = H.start, g = 1500;
  const dx = tx - sx, T = 0.85 + Math.abs(dx) / 1400;
  const b = { x: sx, y: sy, vx: dx / T, vy: (ty - sy - 0.5 * g * T * T) / T, r: H.ballR };
  const L = basket.x - basket.w / 2, R = basket.x + basket.w / 2, top = H.rimY, bot = H.floor, inset = 16;
  const frames = [], rimHits = []; let t = 0, inside = false, still = 0;
  while (t < 5) {
    b.vy += g * DT; b.x += b.vx * DT; b.y += b.vy * DT;
    collideCircle(b, L, top, 7, 0.55, () => rimHits.push(frames.length));
    collideCircle(b, R, top, 7, 0.55, () => rimHits.push(frames.length));
    collideSeg(b, L, top, L + inset, bot, 0.3); collideSeg(b, R, top, R - inset, bot, 0.3);
    if (b.y > bot - b.r) { b.y = bot - b.r; b.vy = -Math.abs(b.vy) * 0.42; b.vx *= 0.82; }
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > H.W - b.r) { b.x = H.W - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    cap(b, 1600);
    if (b.y > top + 12 && b.x > L + 4 && b.x < R - 4) inside = true;
    t += DT;
    if (Math.round(t / DT) % 2 === 0) frames.push([b.x, b.y]);
    if (Math.hypot(b.vx, b.vy) < 30 && b.y > bot - b.r - 2) { if (++still > 15) break; } else still = 0;
    if (inside && t > 0.3 && b.y > bot - b.r - 4 && Math.abs(b.vy) < 80) { if (++still > 25) break; }
  }
  return { frames, inBasket: inside && b.x > L && b.x < R, rimHits, aim: [tx, ty] };
}
