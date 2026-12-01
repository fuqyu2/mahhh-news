// Crayon drawings for happybirthdaymahhh.com: the family (approved on the Hampton Beach page) and Memorial Hall Library, Andover.
const W = 1600, H = 1200;
// the world around the picture: more sky, a brick sidewalk along the front and more trees, so the drawing can fill any screen shape
const WB = { x0: -450, y0: -900, x1: 2650, y1: 2100 };
let SEASON = 'fall';
let seed = 7;
function R() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const rr = (a, b) => a + (b - a) * R();
const INK = '#2b2622';
// the family's bodies are drawn like their photo-traced heads: solid wax colour, bold diagonal hatching, a heavy dark outline
const BODIES = new Set(['kikiStand', 'kikiLoaf', 'tuxStand', 'tuxLoaf', 'floofyStand', 'floofyLoaf', 'spideyStand', 'spideyLoaf', 'momHood', 'momCoat', 'matt', 'mattArm', 'mattStand', 'mattArmL', 'carlos', 'carlosL', 'carlosR', 'mom', 'momBody', 'momArmL', 'momArmR', 'momArmUp', 'kiki', 'kikiTail', 'tux', 'tuxTail', 'floofy', 'floofyTail', 'spidey', 'spideyTail']);
let BODY = false;
// recording: the bodies are redrawn by the same tool as the photo-traced heads (snap/heads/bodies.py), from the shapes recorded here
let REC = null, REC_OL = 0, REC_SKIP = false;
function flat(p, smooth, closed) {   // the path trace() would draw, as plain points
  const o = [], r = (v) => Math.round(v * 10) / 10, n = p.length, add = (x, y) => o.push([r(x), r(y)]);
  const quad = (a, c, e) => { for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; add(u * u * a[0] + 2 * u * t * c[0] + t * t * e[0], u * u * a[1] + 2 * u * t * c[1] + t * t * e[1]); } };
  if (!smooth || n < 3) { for (const q of p) add(q[0], q[1]); return o; }
  if (closed) { const m = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; let a = m(0); add(a[0], a[1]); for (let i = 1; i <= n; i++) { const e = m(i); quad(a, p[i % n], e); a = e; } }
  else { let a = p[0]; add(a[0], a[1]); for (let i = 1; i < n - 1; i++) { const e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; quad(a, p[i], e); a = e; } add(p[n - 1][0], p[n - 1][1]); }
  return o;
}

function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function trace(ctx, p, smooth, closed) {
  ctx.beginPath();
  if (!smooth) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); if (closed) ctx.closePath(); return; }
  const n = p.length;
  if (closed) {
    const m = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2];
    let s = m(0); ctx.moveTo(s[0], s[1]);
    for (let i = 1; i <= n; i++) { const c = p[i % n], e = m(i); ctx.quadraticCurveTo(c[0], c[1], e[0], e[1]); }
    ctx.closePath();
  } else {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) { const e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; ctx.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); }
    ctx.lineTo(p[n - 1][0], p[n - 1][1]);
  }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.max(0, Math.min(255, r + k)); g = Math.max(0, Math.min(255, g + k)); b = Math.max(0, Math.min(255, b + k)); return `rgb(${r | 0},${g | 0},${b | 0})`; }

// waxy crayon fill: clipped hatching in two passes
function fill(ctx, p, color, o = {}) {
  let { smooth = true, angle = -0.9, gap = 5, w = 6, alpha = 0.62, passes = 2, base = 0.5 } = o;
  if (REC) REC.push({ t: 'f', p: flat(p, smooth, true), c: color, ol: REC_OL });
  if (BODY) { angle = -0.95; gap = 4.2; w = 4; alpha = 0.72; base = Math.max(base, 0.95); passes = 2; }
  const [x0, y0, x1, y1] = bbox(p); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const L = Math.hypot(x1 - x0, y1 - y0) / 2 + 12;
  ctx.save(); trace(ctx, p, smooth, true); ctx.clip();
  if (base) { ctx.globalAlpha = base; ctx.fillStyle = color; ctx.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10); }
  ctx.lineCap = 'round';
  for (let k = 0; k < passes; k++) {
    const a = angle + k * 0.35 + rr(-0.05, 0.05); const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    for (let t = -L; t < L; t += gap * rr(0.7, 1.4)) {
      ctx.strokeStyle = shade(color, BODY ? rr(-38, -10) : rr(-16, 14)); ctx.globalAlpha = alpha * rr(0.55, 1) * (k ? 0.6 : 1); ctx.lineWidth = w * rr(0.6, 1.25);
      ctx.beginPath(); const s0 = -L * rr(0.9, 1.05), s1 = L * rr(0.9, 1.05);
      for (let s = s0; s <= s1; s += 34) { const j = rr(-1.6, 1.6); const x = cx + nx * (t + j) + dx * s, y = cy + ny * (t + j) + dy * s; s === s0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  ctx.restore();
}
// sketchbook line: two loose passes
function line(ctx, p, o = {}) {
  let { smooth = true, closed = false, w = 2.6, color = INK, jit = 1.3, passes = 2, alpha = 0.9 } = o;
  if (REC && !REC_SKIP) REC.push({ t: 'l', p: flat(p, smooth, closed), c: color, w, a: alpha, closed });
  if (BODY && color === INK) { w = Math.max(w * 1.35, 3.2); alpha = 0.95; }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
  for (let k = 0; k < passes; k++) {
    const q = p.map(([x, y]) => [x + rr(-jit, jit), y + rr(-jit, jit)]);
    ctx.globalAlpha = alpha * (k ? 0.55 : 1); ctx.lineWidth = w * rr(0.75, 1.15);
    trace(ctx, q, smooth, closed); ctx.stroke();
  }
  ctx.restore();
}
const ell = (cx, cy, rx, ry, n = 14, j = 0.04, rot = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const k = 1 + rr(-j, j); const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; p.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } return p; };
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

const PAPER = '#fbf7ee';
function draw(C, K, P, only) { // C colour layer, K ink layer, P paper silhouette
  const on = (id) => { if (id === 'queen' && only !== 'queen') return false; if (only && only !== id) return false; BODY = BODIES.has(id); let h = 9; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; seed = h; return true; };
  const sil = (p, smooth) => { if (!P) return; P.save(); P.fillStyle = PAPER; trace(P, p, smooth, true); P.fill(); P.restore(); };
  const S = (p, col, fo = {}, lo = {}) => { sil(p, fo.smooth !== false); for (const X of [C, K]) { X.save(); X.globalCompositeOperation = 'destination-out'; trace(X, p, fo.smooth !== false, true); X.fill(); X.restore(); } REC_OL = lo === null ? 0 : Math.min(1, ((lo.w || 2.6) / 2.6) * ((lo.alpha || 0.9) / 0.9)); fill(C, p, col, fo); REC_OL = 0; if (lo !== null) { REC_SKIP = true; line(K, p, { closed: true, smooth: fo.smooth !== false, ...lo }); REC_SKIP = false; } };
  const HZ = 470;
  if (on('sky')) {
  const bands = [['#7fb2d6', 0, 150], ['#a9cbe0', 150, 280], ['#f3d9a6', 280, 380], ['#f6c08a', 380, HZ + 4]];
  for (const [c, a, b] of bands) fill(C, rect(-10, a - 14, W + 20, b - a + 28), c, { smooth: false, angle: 0.06, gap: 7, w: 11, alpha: 0.5, base: 0.42 });
  }
  const sun = [1190, 318];
  if (on('sun')) {
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + 0.1; line(K, [[sun[0] + Math.cos(a) * 86, sun[1] + Math.sin(a) * 86], [sun[0] + Math.cos(a) * rr(112, 132), sun[1] + Math.sin(a) * rr(112, 132)]], { color: '#e9963a', w: 5, passes: 1, alpha: 0.75 }); }
  S(ell(sun[0], sun[1], 68, 68, 18, 0.02), '#fbd24a', { angle: 0.5, alpha: 0.75, base: 0.7 }, { color: '#d9822b', w: 3 });
  }
  const cloud = (x, y, s) => { const p = [[x - 90 * s, y], [x - 70 * s, y - 26 * s], [x - 30 * s, y - 30 * s], [x - 5 * s, y - 52 * s], [x + 40 * s, y - 44 * s], [x + 62 * s, y - 20 * s], [x + 98 * s, y - 12 * s], [x + 100 * s, y + 6 * s], [x, y + 12 * s]]; S(p, '#ffffff', { angle: 0.1, alpha: 0.8, base: 0.75 }, { w: 2, alpha: 0.55 }); };
  if (on('sky')) { cloud(330, 150, 1.25); cloud(1420, 120, 0.9); }
  if (on('cloud')) cloud(880, 235, 1.15);
  if (on('plane')) { const x = 640, y = 108; S([[x, y], [x + 46, y - 8], [x + 70, y], [x + 46, y + 9]], '#d8453a', { gap: 3, w: 4 }, { w: 2 }); S([[x + 30, y - 4], [x + 40, y - 26], [x + 52, y - 4]], '#d8453a', { gap: 3, w: 4, smooth: false }, { w: 2 }); line(K, [[x, y], [x - 40, y + 6]], { w: 1.4, passes: 1 }); const b = [[x - 40, y - 12], [x - 250, y - 6], [x - 240, y + 12], [x - 252, y + 30], [x - 40, y + 24]]; S(b, '#fff8e6', { smooth: false, gap: 4, alpha: 0.7, base: 0.8 }, { w: 2 }); }
  const vgull = (x, y, s) => line(K, [[x - 22 * s, y - 4 * s], [x - 10 * s, y - 12 * s], [x, y], [x + 10 * s, y - 12 * s], [x + 22 * s, y - 4 * s]], { w: 2.4 });
  if (on('sky')) { vgull(1000, 150, 1); vgull(1060, 190, 0.7); vgull(520, 250, 0.8); }
  if (on('sea')) {
  const sea = [[470, HZ], [W + 10, HZ], [W + 10, 720], [1380, 668], [1120, 610], [880, 560], [680, 520], [540, 492]];
  sil(sea, false);
  fill(C, sea, '#2f8fa3', { smooth: false, angle: 0.03, gap: 5, w: 8, alpha: 0.7, base: 0.6 });
  fill(C, [[470, HZ], [W + 10, HZ], [W + 10, 520], [470, 500]], '#256f8f', { smooth: false, angle: 0, gap: 5, w: 6, alpha: 0.5, base: 0 });
  line(K, [[470, HZ], [W + 5, HZ]], { smooth: false, w: 2 });
  for (let i = 0; i < 9; i++) { const y = 490 + i * 19, x = rr(620, 1300) + i * 20; line(K, [[x, y], [x + 40, y - 5], [x + 90, y + 2], [x + 150, y - 4]], { color: '#ffffff', w: 4, passes: 1, alpha: 0.85 }); }
  // sun glitter
  for (let i = 0; i < 12; i++) { const y = 478 + i * 9; line(K, [[sun[0] - rr(10, 46 + i * 5), y], [sun[0] + rr(10, 46 + i * 5), y]], { color: '#fde9a0', w: 4, passes: 1, alpha: 0.8 }); }
  }
  if (on('sand')) {
  const sand = [[-10, 520], [470, HZ + 8], [540, 492], [680, 520], [880, 560], [1120, 610], [1380, 668], [W + 10, 720], [W + 10, H + 10], [-10, H + 10]];
  sil(sand, false);
  fill(C, sand, '#f0d59a', { smooth: false, angle: 0.35, gap: 6, w: 10, alpha: 0.6, base: 0.62 });
  fill(C, [[-10, 900], [W + 10, 860], [W + 10, H + 10], [-10, H + 10]], '#e5bf7c', { angle: 0.2, gap: 9, w: 9, alpha: 0.35, base: 0 });
  // foam edge
  const foam = [[540, 492], [680, 520], [880, 560], [1120, 610], [1380, 668], [W + 10, 720]];
  line(K, foam, { color: '#ffffff', w: 13, passes: 2, alpha: 0.95 }); line(K, foam.map(([x, y]) => [x, y - 9]), { w: 1.6, passes: 1, alpha: 0.5 });
  fill(C, [[540, 500], [680, 528], [880, 568], [1120, 618], [1380, 676], [W + 10, 728], [W + 10, 760], [1360, 706], [1100, 646], [860, 592], [660, 548]], '#d9b877', { gap: 6, w: 6, alpha: 0.45, base: 0.25 });
  }
  if (on('boardwalk')) {
  fill(C, rect(-10, 502, 500, 26), '#b9b2a6', { smooth: false, angle: 0, gap: 4, w: 5 }); line(K, [[-5, 502], [486, 500]], { smooth: false, w: 2.4 }); line(K, [[-5, 528], [470, 524]], { smooth: false, w: 2 });
  for (let x = 14; x < 470; x += 38) line(K, [[x, 474], [x, 502]], { smooth: false, w: 2, passes: 1 }); line(K, [[-5, 474], [470, 472]], { smooth: false, w: 2.4 });
  // far building
  S(rect(-20, 322, 110, 180), '#e8dcc6', { smooth: false, angle: 1.2 }, { smooth: false }); S([[-20, 322], [40, 280], [100, 322]], '#8c5a44', { smooth: false, gap: 4 }, { smooth: false });
  for (let i = 0; i < 2; i++) S(rect(8 + i * 44, 350, 26, 36), '#9fc4d4', { smooth: false, gap: 3, w: 4 }, { smooth: false, w: 1.8 });
  // Sea Shell Stage: white shell bandstand on a wooden deck
  { const cx = 192, by = 446; const shell = []; for (let i = 0; i <= 16; i++) { const an = Math.PI + i / 16 * Math.PI; shell.push([cx + Math.cos(an) * 128, by + Math.sin(an) * 176]); }
    S(shell, '#fff8e6', { smooth: false, angle: 1.3, gap: 4, alpha: 0.6, base: 0.85 }, { smooth: false, w: 2.6 });
    const inner = []; for (let i = 0; i <= 14; i++) { const an = Math.PI + i / 14 * Math.PI; inner.push([cx + Math.cos(an) * 96, by + Math.sin(an) * 134]); }
    S(inner, '#bfe0e2', { smooth: false, angle: 1.0, gap: 4, alpha: 0.6, base: 0.7 }, { smooth: false, w: 2 });
    for (let i = 1; i < 8; i++) { const an = Math.PI + i / 8 * Math.PI; line(K, [[cx + Math.cos(an) * 20, by - 6 + Math.sin(an) * 20], [cx + Math.cos(an) * 94, by + Math.sin(an) * 130]], { w: 1.8, passes: 1, color: '#2a7f86', alpha: 0.7 }); }
    for (let i = 0; i <= 8; i++) { const an = Math.PI + i / 8 * Math.PI; S(ell(cx + Math.cos(an) * 112, by + Math.sin(an) * 155, 7, 7, 8), ['#f6c95a', '#d8453a', '#2f8fa3'][i % 3], { gap: 2, w: 3 }, { w: 1.4 }); }
    S(rect(52, by, 282, 56), '#b98a5a', { smooth: false, angle: 0.02, gap: 4 }, { smooth: false });
    for (let i = 1; i < 4; i++) line(K, [[54, by + i * 14], [332, by + i * 14]], { smooth: false, w: 1.4, passes: 1, alpha: 0.5 });
  }
  // fry doe shack (orange)
  S(rect(318, 352, 150, 150), '#f08a2c', { smooth: false, angle: 1.25 }, { smooth: false });
  S([[304, 356], [392, 300], [482, 356]], '#c9541e', { smooth: false, gap: 4 }, { smooth: false });
  S(rect(336, 364, 114, 30), '#fff8e6', { smooth: false, gap: 3, w: 4, base: 0.8 }, { smooth: false, w: 2 });
  { K.save(); K.font = 'bold 19px sans-serif'; K.fillStyle = '#c9541e'; let x = 343; for (const ch of 'FRIED DOUGH') { K.fillText(ch, x, 386 + rr(-1.5, 1.5)); x += ch === ' ' ? 7 : 10.2; } K.restore(); }
  S(rect(340, 408, 106, 52), '#5a3a2a', { smooth: false, gap: 4 }, { smooth: false, w: 2 }); S(rect(332, 458, 122, 10), '#fff8e6', { smooth: false, gap: 3 }, { smooth: false, w: 1.8 });
  // lamp posts
  for (const x of [300, 486]) { line(K, [[x, 500], [x, 404]], { smooth: false, w: 3 }); S(ell(x, 398, 9, 9, 8), '#fde9a0', { gap: 2, w: 3 }, { w: 1.6 }); }

  }
  const skin = '#eebf98', skinD = '#d9a47c';
  const face = (x, y, s, o = {}) => { // dots and a smile
    K.save(); K.fillStyle = INK; for (const d of [-1, 1]) { K.beginPath(); K.arc(x + d * 11 * s, y - 2 * s, 2.6 * s, 0, 7); K.fill(); } K.restore();
    if (o.glasses) { for (const d of [-1, 1]) S(ell(x + d * 12 * s, y - 2 * s, 10 * s, 8 * s, 8, 0.02), '#3b3a44', { gap: 2, w: 3, base: 0.8 }, { w: 1.6 }); line(K, [[x - 3 * s, y - 3 * s], [x + 3 * s, y - 3 * s]], { w: 1.6, passes: 1 }); }
    line(K, [[x - 9 * s, y + 10 * s], [x, y + 16 * s], [x + 9 * s, y + 10 * s]], { w: 2, passes: 1 });
    for (const d of [-1, 1]) { C.save(); C.globalAlpha = 0.35; C.fillStyle = '#e9836f'; C.beginPath(); C.arc(x + d * 17 * s, y + 8 * s, 6 * s, 0, 7); C.fill(); C.restore(); }
  };
  const limb = (p, wid, col, lo = {}) => { // tube along a polyline
    const L = [], Rr = []; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; L.push([p[i][0] + nx * wid, p[i][1] + ny * wid]); Rr.unshift([p[i][0] - nx * wid, p[i][1] - ny * wid]); } S(L.concat(Rr), col, { gap: 4, w: 5 }, { w: 2.2, ...lo });
  };

  const taper = (p, w0, w1, col, lo = {}, smooth = false) => { const L = [], Rr = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = w0 + (w1 - w0) * (n > 1 ? i / (n - 1) : 0); L.push([p[i][0] + nx * w, p[i][1] + ny * w]); Rr.unshift([p[i][0] - nx * w, p[i][1] - ny * w]); } S(L.concat(Rr), col, { smooth }, lo === null ? null : { smooth, ...lo }); };
  const arm2 = (a, b, c2, w, col) => { taper([a, b], w, w * 0.86, col); taper([b, c2], w * 0.84, w * 0.68, col); };   // shoulder, elbow, wrist: it bends at a point
  const hand = (x, y, r, ang, col) => { const c0 = Math.cos(ang), s0 = Math.sin(ang), P = (u, v) => [x + (u * c0 - v * s0) * r, y + (u * s0 + v * c0) * r];   // a mitten palm, a thumb, and finger lines
    S([P(-0.75, -0.55), P(0.2, -0.8), P(1.05, -0.5), P(1.3, 0.05), P(1.05, 0.6), P(0.2, 0.8), P(-0.75, 0.55)], col, { smooth: false }, { smooth: false, w: 2 });
    S([P(-0.3, -0.7), P(0.1, -1.35), P(0.55, -1.25), P(0.45, -0.7)], col, { smooth: false }, { smooth: false, w: 1.8 });
    for (const v of [-0.22, 0.2]) line(K, [P(0.55, v), P(1.2, v * 1.1)], { w: 1.3, passes: 1, alpha: 0.7 }); };
  const shoe = (x, y, d, k, col, sole = '#f4f1ea') => { S([[x - 14 * k * d, y - 16 * k], [x + 4 * k * d, y - 18 * k], [x + 34 * k * d, y - 4 * k], [x + 38 * k * d, y + 6 * k], [x - 16 * k * d, y + 6 * k]], col, { smooth: false }, { smooth: false, w: 2 }); S([[x - 17 * k * d, y + 4 * k], [x + 39 * k * d, y + 4 * k], [x + 39 * k * d, y + 11 * k], [x - 17 * k * d, y + 11 * k]], sole, { smooth: false }, { smooth: false, w: 1.6 }); line(K, [[x + 2 * k * d, y - 12 * k], [x + 14 * k * d, y - 6 * k]], { w: 1.4, passes: 1, color: sole }); };
  const JK = '#2f6e46', JKD = '#235639', SHORTS = '#2a7f86';
  const mattTop = (x, y) => {   // his green puffer: square shoulders, a waist, a hem, a zip and quilting, over the grey hoodie
    S([[x - 76, y - 248], [x - 46, y - 274], [x + 46, y - 274], [x + 76, y - 248], [x + 64, y - 168], [x + 70, y - 92], [x - 70, y - 92], [x - 64, y - 168]], JK, { smooth: false }, { smooth: false });
    S([[x - 72, y - 96], [x + 72, y - 96], [x + 70, y - 76], [x - 70, y - 76]], JKD, { smooth: false }, { smooth: false, w: 2 });
    for (const yy of [-214, -176, -136]) line(K, [[x - 66, y + yy], [x + 66, y + yy + 3]], { w: 1.8, passes: 1, alpha: 0.55, color: JKD });
    line(K, [[x, y - 232], [x + 2, y - 78]], { w: 2.6, passes: 1, color: '#173a26' });
    S(rect(x - 30, y - 292, 60, 34), skin, { smooth: false }, { smooth: false, w: 1.8 });
    S([[x - 60, y - 252], [x - 36, y - 284], [x - 8, y - 262], [x, y - 240], [x + 8, y - 262], [x + 36, y - 284], [x + 60, y - 252], [x + 26, y - 236], [x, y - 222], [x - 26, y - 236]], '#a9a7a2', { smooth: false }, { smooth: false, w: 2 });   // hood and collar
    for (const d of [-1, 1]) line(K, [[x + d * 10, y - 238], [x + d * 12, y - 196]], { w: 2, passes: 1, color: '#f4f1ea' });   // drawstrings
  };
  const mattArmDown = (x, y) => { arm2([x - 72, y - 244], [x - 114, y - 172], [x - 98, y - 106], 25, JK); S([[x - 112, y - 114], [x - 82, y - 108], [x - 86, y - 94], [x - 114, y - 100]], JKD, { smooth: false }, { smooth: false, w: 1.8 }); hand(x - 96, y - 84, 15, 1.75, skin); };
  if (on('umbrella')) {
  const ux = 985, uy = 560;
  line(K, [[ux + 4, uy], [ux + 34, 1050]], { smooth: false, w: 6 });
  const cols = ['#d8453a', '#fff8e6', '#2a7f86', '#fff8e6', '#f6c95a', '#fff8e6'];
  const A = [ux, uy - 190]; const rim = (i) => [ux - 330 + i * 110, uy + (i === 0 || i === 6 ? -8 : 0)]; const mid = (i) => { const r = rim(i); return [(A[0] + r[0]) / 2 + (r[0] - ux) * 0.22, (A[1] + r[1]) / 2 - 46]; };
  for (let i = 0; i < 6; i++) { const r0 = rim(i), r1 = rim(i + 1); const p = [A, mid(i), r0, [(r0[0] + r1[0]) / 2, uy + 20], r1, mid(i + 1)]; S(p, cols[i], { smooth: false, angle: 1.0 + i * 0.12, gap: 4, w: 6, alpha: 0.7, base: 0.6 }, { smooth: false, w: 2.4 }); }
  S(ell(ux, uy - 196, 9, 9, 8), '#d8453a', { gap: 2, w: 3 }, { w: 1.6 });
  // umbrella shade on sand
  fill(C, ell(900, 1060, 360, 70, 16, 0.03), '#b98f5e', { angle: 0.1, gap: 6, w: 7, alpha: 0.4, base: 0.12 });

  }
  if (on('dough')) S(ell(1105.8, 683.5, 28, 12.5, 9, 0.08), '#d9a35a', { gap: 3, w: 4 });
  if (on('carlosL')) { const x = 1215, y = 905, s = 0.78; taper([[x - 20 * s, y - 150 * s], [x - 24 * s, y - 76 * s]], 17 * s, 13 * s, skin); taper([[x - 24 * s, y - 76 * s], [x - 26 * s, y - 12 * s]], 12 * s, 10 * s, skin); shoe(x - 28 * s, y - 4 * s, -1, 0.72 * s / 0.78, '#f4f1ea', '#c9c5bb'); }
  if (on('carlosR')) { const x = 1215, y = 905, s = 0.78; taper([[x + 20 * s, y - 150 * s], [x + 26 * s, y - 76 * s]], 17 * s, 13 * s, skin); taper([[x + 26 * s, y - 76 * s], [x + 32 * s, y - 12 * s]], 12 * s, 10 * s, skin); shoe(x + 32 * s, y - 4 * s, 1, 0.72 * s / 0.78, '#f4f1ea', '#c9c5bb'); }
  if (on('carlos')) { const x = 1215, y = 905, s = 0.78, SH = '#2c3958';
    S([[x - 46 * s, y - 192 * s], [x + 46 * s, y - 192 * s], [x + 52 * s, y - 100 * s], [x + 6 * s, y - 98 * s], [x, y - 124 * s], [x - 6 * s, y - 98 * s], [x - 52 * s, y - 100 * s]], '#f6c95a', { smooth: false }, { smooth: false });
    for (const d of [-1, 1]) line(K, [[x + d * 8 * s, y - 108 * s], [x + d * 50 * s, y - 110 * s]], { w: 1.6, passes: 1, alpha: 0.6 });   // cuffs
    S([[x - 58 * s, y - 324 * s], [x - 30 * s, y - 340 * s], [x + 30 * s, y - 340 * s], [x + 58 * s, y - 324 * s], [x + 46 * s, y - 250 * s], [x + 48 * s, y - 186 * s], [x - 48 * s, y - 186 * s], [x - 46 * s, y - 250 * s]], SH, { smooth: false }, { smooth: false });
    for (let i = 0; i < 14; i++) { const px = x + (-36 + (i % 4) * 24 + (Math.floor(i / 4) % 2) * 12) * s, py = y - (316 - Math.floor(i / 4) * 34) * s; if (Math.abs(px - x) < 40 * s) { S(ell(px, py, 3.2 * s, 4.4 * s, 6), '#f4f0e4', { gap: 2, w: 2, base: 1 }, null); line(K, [[px - 2 * s, py - 6 * s], [px, py - 9 * s], [px + 2 * s, py - 6 * s]], { w: 1.2, passes: 1, color: '#6fae5a' }); } }
    for (const d of [-1, 1]) line(K, [[x + d * 34 * s, y - 334 * s], [x + d * 36 * s, y - 190 * s]], { color: '#f6c95a', w: 5, passes: 1, smooth: false });
    taper([[x + 52 * s, y - 320 * s], [x + 70 * s, y - 268 * s]], 17 * s, 15 * s, SH); taper([[x + 68 * s, y - 272 * s], [x + 78 * s, y - 238 * s]], 11 * s, 10 * s, skin); taper([[x + 78 * s, y - 238 * s], [x + 62 * s, y - 204 * s]], 10 * s, 8 * s, skin); hand(x + 60 * s, y - 192 * s, 10 * s, 2.0, skin);
    taper([[x - 52 * s, y - 320 * s], [x - 72 * s, y - 276 * s]], 17 * s, 15 * s, SH); taper([[x - 70 * s, y - 280 * s], [x - 88 * s, y - 258 * s]], 11 * s, 10 * s, skin); taper([[x - 88 * s, y - 258 * s], [x - 120 * s, y - 258 * s]], 10 * s, 8 * s, skin); hand(x - 126 * s, y - 256 * s, 10 * s, 3.1, skin);
    S([[x - 186 * s, y - 272 * s], [x - 94 * s, y - 272 * s], [x - 104 * s, y - 258 * s], [x - 176 * s, y - 258 * s]], '#fff8e6', { smooth: false }, { smooth: false, w: 2 });   // the tray
    S([[x - 18 * s, y - 348 * s], [x + 18 * s, y - 348 * s], [x + 16 * s, y - 326 * s], [x, y - 318 * s], [x - 16 * s, y - 326 * s]], skin, { smooth: false }, { smooth: false, w: 1.6 });   // neck and open collar
  }


    const TR = '#f3ead6', SHIRT = '#f8edcb';
    const momLow = (x, y) => { for (const d of [-1, 1]) { taper([[x + d * 36, y + 124], [x + d * 60, y + 198]], 28, 23, TR); taper([[x + d * 60, y + 198], [x + d * 68, y + 276]], 21, 17, TR); line(K, [[x + d * 50, y + 136], [x + d * 66, y + 270]], { w: 1.4, passes: 1, alpha: 0.4 }); shoe(x + d * 70, y + 290, d, 1, '#b98a5a', '#7a5a3a'); }
      S([[x - 78, y - 58], [x - 34, y - 82], [x + 34, y - 82], [x + 78, y - 58], [x + 66, y + 30], [x + 78, y + 142], [x - 78, y + 142], [x - 66, y + 30]], SHIRT, { smooth: false }, { smooth: false });
      for (let i = 0; i < 7; i++) line(K, [[x - 60 + i * 20, y - 66], [x - 62 + i * 21, y + 134]], { color: '#d9a630', w: 4, passes: 1, alpha: 0.8 });
      S(rect(x - 18, y - 98, 36, 28), skin, { smooth: false }, { smooth: false, w: 1.8 });
      for (const d of [-1, 1]) S([[x + d * 4, y - 76], [x + d * 34, y - 84], [x + d * 26, y - 54]], '#fffaf0', { smooth: false }, { smooth: false, w: 1.8 }); };   // collar
  if (on('mom')) { const x = 850, y = 800;
    momLow(x, y);
    arm2([x - 74, y - 50], [x - 106, y + 30], [x - 66, y + 88], 19, SHIRT); hand(x - 54, y + 98, 14, 0.5, skin);
    arm2([x + 74, y - 50], [x + 108, y + 28], [x + 64, y + 88], 19, SHIRT); hand(x + 52, y + 98, 14, 2.6, skin);
  }
  // winter: her cream fur coat with the hood up (from her photo)
  const FUR = '#efe6d2', FURD = '#cfc3a8';
  const tufts = (pts, n, len) => { for (let i = 0; i < n; i++) { const a = pts[Math.floor(rr(0, pts.length))], an = rr(0, 6.28); line(K, [[a[0], a[1]], [a[0] + Math.cos(an) * len, a[1] + Math.sin(an) * len]], { w: 2.2, passes: 1, alpha: 0.75, color: FURD }); } };
  if (only === 'momHood' && on('momHood')) { const x = 850, y = 800, p = ell(x, y - 186, 122, 126, 22, 0.05); S(p, FUR, {}, { w: 2.6 }); tufts(p, 46, 13); }
  if (only === 'momCoat' && on('momCoat')) { const x = 850, y = 800;
    const body = [[x - 96, y - 62], [x - 40, y - 96], [x + 40, y - 96], [x + 96, y - 62], [x + 92, y + 40], [x + 104, y + 176], [x - 104, y + 176], [x - 92, y + 40]];
    S(body, FUR, { smooth: false }, { smooth: false }); for (const yy of [-22, 36, 96, 150]) line(K, [[x - 94, y + yy], [x + 94, y + yy + 4]], { w: 2, passes: 1, alpha: 0.6, color: FURD });
    line(K, [[x, y - 92], [x + 2, y + 174]], { w: 2.4, passes: 1, color: FURD });
    arm2([x - 84, y - 50], [x - 116, y + 34], [x - 72, y + 88], 27, FUR); arm2([x + 84, y - 50], [x + 118, y + 32], [x + 70, y + 88], 27, FUR);
    for (const d of [-1, 1]) { const c0 = [x + d * 66, y + 90]; S(ell(c0[0], c0[1], 22, 20, 9, 0.12), FUR, {}, { w: 2 }); }
    hand(x - 52, y + 100, 13, 0.5, skin); hand(x + 50, y + 100, 13, 2.6, skin);
    S([[x - 44, y - 98], [x, y - 70], [x + 44, y - 98], [x + 30, y - 58], [x, y - 44], [x - 30, y - 58]], FUR, { smooth: false }, { smooth: false, w: 2 }); tufts(body, 40, 11);
  }

  if (on('momHead')) { const x = 850, y = 800;
    S(ell(x, y - 156, 68, 62, 18, 0.07), '#d9b36a', { gap: 3, w: 5, alpha: 0.75, base: 0.7 }, { w: 2.2 });
    S(ell(x, y - 140, 46, 52, 14, 0.02), skin, { gap: 4 });
    S(ell(x - 4, y - 188, 46, 20, 12, 0.12), '#d9b36a', { gap: 3, w: 5, alpha: 0.75, base: 0.7 }, { w: 2 });
    for (let i = 0; i < 12; i++) { const a = Math.PI * (0.95 + i / 12 * 1.1); const cx = x + Math.cos(a) * 56, cy = y - 158 + Math.sin(a) * 50; line(K, ell(cx, cy, 9, 8, 7, 0.1).slice(0, 6), { w: 1.6, passes: 1, color: '#9a7a3c' }); }
    face(x, y - 136, 1.15); S(ell(x - 48, y - 122, 5, 7, 6), '#d9a630', { gap: 2, w: 3 }, { w: 1.4 }); S(ell(x + 48, y - 122, 5, 7, 6), '#d9a630', { gap: 2, w: 3 }, { w: 1.4 });
  }

  // ---------- cats
  const cat = (x, y, s, o, part) => { // sitting, facing viewer
    const { body, chest, fluffy = 0, flip = 1, patch } = o; const f = fluffy; const T = !part || part === 'tail', B = !part || part === 'body', Hd = !part || part === 'head';
    const fx = (1 + f * 0.3), bodyC = body, legC = chest || body;
    if (part === 'stand') {   // on four legs, side on, head end away from the tail
      const d = -flip, P = (u, v) => [x + d * u * s, y - v * s];
      for (const u of [-44, 38]) { taper([P(u - 8, 58), P(u - 10, 4)], 9 * s, 7.5 * s, bodyC, { w: 1.8 }, false); S([P(u - 20, 6), P(u + 4, 6), P(u + 8, -3), P(u - 20, -3)], legC, { smooth: false }, { smooth: false, w: 1.6 }); }
      S([P(-64, 62), P(-58, 92), P(-20, 100), P(30, 98), P(60, 88), P(66, 60), P(52, 44), P(0, 40), P(-48, 44)], bodyC, {}, { w: 2.6 });
      if (chest) S([P(34, 92), P(62, 84), P(64, 58), P(48, 46), P(30, 60)], chest, {}, { w: 1.6, alpha: 0.5 });
      for (const u of [-30, 52]) { taper([P(u - 8, 56), P(u - 9, 4)], 10 * s, 8 * s, bodyC, { w: 1.8 }, false); S([P(u - 20, 6), P(u + 4, 6), P(u + 8, -3), P(u - 20, -3)], legC, { smooth: false }, { smooth: false, w: 1.6 }); for (const k of [-12, -3]) line(K, [P(u + k, 4), P(u + k, -2)], { w: 1.1, passes: 1, alpha: 0.7 }); }
      return; }
    if (part === 'loaf') {   // tucked up like a loaf of bread
      S([[x - 64 * s * fx, y], [x - 68 * s * fx, y - 34 * s], [x - 44 * s, y - 66 * s], [x, y - 74 * s], [x + 44 * s, y - 66 * s], [x + 68 * s * fx, y - 34 * s], [x + 64 * s * fx, y], [x, y + 5 * s]], bodyC, {}, { w: 2.6 });
      if (chest) S([[x - 24 * s, y - 2 * s], [x - 28 * s, y - 40 * s], [x, y - 60 * s], [x + 28 * s, y - 40 * s], [x + 24 * s, y - 2 * s], [x, y + 2 * s]], chest, {}, { w: 1.6, alpha: 0.5 });
      for (const d of [-1, 1]) S(ell(x + d * 14 * s, y - 1 * s, 13 * s, 7 * s, 8), legC, { gap: 2, w: 3, base: 0.85 }, { w: 1.6 });
      return; }
    const tail = o.curl ? [[x + flip * 46 * s, y - 10 * s], [x + flip * 84 * s, y - 24 * s], [x + flip * 96 * s, y - 64 * s], [x + flip * 84 * s, y - 92 * s], [x + flip * 64 * s, y - 88 * s], [x + flip * 62 * s, y - 70 * s]] : [[x + flip * 40 * s, y - 14 * s], [x + flip * 76 * s * fx, y - 16 * s], [x + flip * 90 * s * fx, y - 2 * s], [x + flip * 66 * s, y + 9 * s], [x + flip * 26 * s, y + 8 * s]]; if (T) { if (f) { taper(tail, 24 * s, 34 * s, o.tail || body, {}, true); S(ell(tail[4][0], tail[4][1], 30 * s, 26 * s, 10, 0.1), o.tail || body, {}, { w: 2.4 }); for (let i = 0; i < 46; i++) { const q = tail[1 + Math.floor(rr(0, 4))], an = rr(0, 6.28), r0 = rr(20, 30) * s; line(K, [[q[0] + Math.cos(an) * r0, q[1] + Math.sin(an) * r0], [q[0] + Math.cos(an) * (r0 + rr(8, 16) * s), q[1] + Math.sin(an) * (r0 + rr(8, 16) * s)]], { w: 2.6, passes: 1, alpha: 0.9, color: o.tail || body }); } } else taper(tail, (11 + f * 8) * s, (6 + f * 5) * s, o.tail || body, {}, true); }
    if (B) S([[x - 62 * s * fx, y + 2 * s], [x - 72 * s * fx, y - 32 * s], [x - 58 * s * fx, y - 74 * s], [x - 32 * s, y - 104 * s], [x, y - 114 * s], [x + 32 * s, y - 104 * s], [x + 58 * s * fx, y - 74 * s], [x + 72 * s * fx, y - 32 * s], [x + 62 * s * fx, y + 2 * s], [x, y + 7 * s]], bodyC, {}, { w: 2.6 });   // a chubby bean
    if (B && o.stripes) for (const d of [-1, 1]) for (const k of [0, 1, 2]) line(K, [[x + d * (66 - k * 4) * s, y - (78 - k * 22) * s], [x + d * (44 - k * 2) * s, y - (70 - k * 22) * s]], { w: 3.2, passes: 1, alpha: 0.75, color: o.stripes });
    if (B && o.bow) { const by = y - 104 * s; for (const d of [-1, 1]) S([[x, by], [x + d * 22 * s, by - 10 * s], [x + d * 22 * s, by + 10 * s]], o.bow, { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.6 }); S(ell(x, by, 5 * s, 5 * s, 6), o.bow, { gap: 2, w: 3 }, { w: 1.4 }); }
    if (B && chest) S([[x - 20 * s, y - 6 * s], [x - 25 * s, y - 68 * s], [x, y - 100 * s], [x + 25 * s, y - 68 * s], [x + 20 * s, y - 6 * s], [x, y]], chest, {}, { w: 1.6, alpha: 0.5 });
    if (B) { for (const d of [-1, 0, 1]) line(K, [[x + d * 13 * s, y - (d ? 62 : 50) * s], [x + d * 13 * s, y - 8 * s]], { w: 1.5, passes: 1, alpha: d ? 0.55 : 0.4 });   // front legs, drawn inside the body
      for (const d of [-1, 1]) { S(ell(x + d * 19 * s, y - 1 * s, 17 * s, 11 * s, 9), legC, { gap: 2, w: 3, base: 0.85 }, { w: 1.8 }); for (const k of [-6, 0, 6]) S(ell(x + d * 19 * s + k * s, y - 6 * s + Math.abs(k) * 0.4 * s, 3 * s, 2.6 * s, 6), '#f2a3ae', { gap: 1, w: 2, base: 0.95 }, null); S(ell(x + d * 19 * s, y + 2 * s, 6 * s, 3.6 * s, 6), '#f2a3ae', { gap: 1, w: 2, base: 0.95 }, null); } }   // stubby paws with pink toe beans
    const hy = y - 142 * s;
    if (Hd) {
    for (const d of [-1, 1]) S([[x + d * 44 * s, hy - 12 * s], [x + d * 40 * s, hy - 62 * s], [x + d * 10 * s, hy - 34 * s]], (patch && patch.ears) || body, { smooth: false, gap: 2, w: 4, base: 0.8 }, { smooth: false });
    S(ell(x, hy, (46 + f * 12) * s, (38 + f * 6) * s, 14, 0.03 + f * 0.04), (patch && patch.head) || body, { gap: 3, w: 5, alpha: 0.8, base: 0.75 });
    if (patch && patch.cap) for (const d of [-1, 1]) S([[x + d * 6 * s, hy - 36 * s], [x + d * 40 * s, hy - 30 * s], [x + d * 44 * s, hy - 4 * s], [x + d * 14 * s, hy - 8 * s]], patch.cap, { gap: 2, w: 4, base: 0.8 }, null);
    if (chest && !(patch && patch.nomuzzle)) S([[x - 22 * s, hy + 30 * s], [x - 26 * s, hy + 6 * s], [x, hy - 22 * s], [x + 26 * s, hy + 6 * s], [x + 22 * s, hy + 30 * s]], chest, { gap: 2, w: 4, base: 0.9 }, null);
    for (const d of [-1, 1]) { S(ell(x + d * 18 * s, hy - 4 * s, 8 * s, 7 * s, 8, 0.02), '#d9c640', { gap: 2, w: 3, base: 0.9 }, { w: 1.6 }); K.save(); K.fillStyle = INK; K.beginPath(); K.ellipse(x + d * 18 * s, hy - 4 * s, 2.6 * s, 5.5 * s, 0, 0, 7); K.fill(); K.restore(); }
    S([[x - 5 * s, hy + 8 * s], [x + 5 * s, hy + 8 * s], [x, hy + 14 * s]], '#e9a0a0', { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.4 });
    line(K, [[x - 8 * s, hy + 20 * s], [x, hy + 15 * s], [x + 8 * s, hy + 20 * s]], { w: 1.6, passes: 1 });
    for (const d of [-1, 1]) for (let i = -1; i <= 1; i++) line(K, [[x + d * 20 * s, hy + 12 * s + i * 4 * s], [x + d * 58 * s, hy + 8 * s + i * 11 * s]], { w: 1.1, passes: 1, alpha: 0.7, color: fluffy ? '#ffffff' : INK });
    if (f) for (let i = 0; i < 0; i++) { const a = rr(0, 6.28); const px = x + Math.cos(a) * 54 * s * 1.3, py = y - 60 * s + Math.sin(a) * 62 * s; line(K, [[px, py], [px + Math.cos(a) * 12 * s, py + Math.sin(a) * 12 * s]], { w: 1.6, passes: 1, alpha: 0.7 }); }
    }
    if (f) { for (let i = 0; i < 120; i++) { const a = rr(0, 6.28), top = R() > 0.5; const ex = top ? (50 + f * 10) * s : 56 * s * (1 + f * 0.3), ey = top ? (40 + f * 6) * s : 64 * s, oy = top ? hy : y - 58 * s; const k = rr(0.8, 1.02); const px = x + Math.cos(a) * ex * k, py = oy + Math.sin(a) * ey * k; if ((top ? !Hd : !B) || py > y + 4 || (top && Math.sin(a) > 0.35) || (!top && Math.abs(Math.cos(a)) < 0.45 && Math.sin(a) < 0.6)) continue; const len = rr(9, 18) * s; line(K, [[px, py], [px + Math.cos(a) * len * 0.6 + rr(-3, 3), py + Math.sin(a) * len * 0.6 + 3], [px + Math.cos(a) * len, py + Math.sin(a) * len + 9]], { w: rr(2.6, 4.6), passes: 1, alpha: 0.9, color: body }); }
      if (Hd) for (const d of [-1, 1]) for (let i = 0; i < 9; i++) line(K, [[x + d * 40 * s, hy + (i - 2) * 5 * s], [x + d * rr(62, 80) * s, hy + (i - 1) * 8 * s + 6]], { w: 3.4, passes: 1, alpha: 0.9, color: body });
      if (Hd) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) line(K, [[x + d * 34 * s, hy - 50 * s], [x + d * (36 + i * 3) * s, hy - rr(70, 84) * s]], { w: 2.2, passes: 1, color: body });
      if (B) for (let i = 0; i < 26; i++) { const px = x + rr(-30, 30) * s, py = y - rr(20, 104) * s; line(K, [[px, py], [px + rr(-5, 5), py + rr(10, 20) * s]], { w: 2.2, passes: 1, alpha: 0.85, color: '#ffffff' }); }
      if (T) for (let i = 0; i < 40; i++) { const t = R(); const tx = x + flip * (40 + t * 62) * s, ty = y - 4 * s - t * t * 62 * s; const a = rr(0, 6.28); line(K, [[tx, ty], [tx + Math.cos(a) * 26 * s, ty + Math.sin(a) * 24 * s]], { w: 3.6, passes: 1, alpha: 0.9, color: body }); } }
  };

  if (on('matt')) { const x = 560, y = 1040;
    // cross-legged: thighs out to the knees, shins folded back, sneakers
    taper([[x + 36, y - 46], [x + 114, y - 6]], 25, 20, skin); taper([[x + 114, y - 6], [x - 20, y + 30]], 19, 15, skin); shoe(x - 44, y + 30, -1, 0.95, '#3a3a3a');
    taper([[x - 36, y - 46], [x - 114, y - 6]], 25, 20, skin); taper([[x - 114, y - 6], [x + 24, y + 26]], 19, 15, skin); shoe(x + 46, y + 24, 1, 0.95, '#3a3a3a');
    S([[x - 68, y - 92], [x + 68, y - 92], [x + 86, y - 44], [x + 100, y - 18], [x + 66, y - 2], [x + 30, y - 26], [x, y - 34], [x - 30, y - 26], [x - 66, y - 2], [x - 100, y - 18], [x - 86, y - 44]], SHORTS, { smooth: false }, { smooth: false });
    mattTop(x, y); mattArmDown(x, y);
  }

  if (on('mattArm')) { const x = 560, y = 1040;
    arm2([x + 70, y - 246], [x + 120, y - 296], [x + 132, y - 364], 25, JK); S([[x + 114, y - 356], [x + 146, y - 362], [x + 148, y - 376], [x + 116, y - 372]], JKD, { smooth: false }, { smooth: false, w: 1.8 }); hand(x + 134, y - 388, 15, -1.45, skin);
  }

  // Kiki (lead) on Mom's lap: long-haired black, white chest
  for (const pt of ['tail', 'body', 'head', 'stand', 'loaf']) if ((pt === 'stand' || pt === 'loaf') ? (only === 'kiki' + (pt === 'stand' ? 'Stand' : 'Loaf') && on(only)) : on('kiki' + (pt === 'body' ? '' : pt === 'tail' ? 'Tail' : 'Head'))) cat(850, 936, 0.92, { body: '#26232a', chest: '#f7f3ea', fluffy: 1.5, flip: -1 }, pt);
  if (on('paper')) { const x = 1070, y = 1085; S([[x, y], [x + 150, y - 22], [x + 168, y + 66], [x + 16, y + 92]], '#f4f0e4', { smooth: false, gap: 4, base: 0.9 }, { smooth: false }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = x + 22 + i * 19 + j * 2.5, py = y + 14 + j * 16 - i * 2.6; (i + j * 3) % 4 === 0 ? S(rect(px, py, 16, 13), '#2b2622', { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.2 }) : line(K, rect(px, py, 16, 13), { closed: true, smooth: false, w: 1.2, passes: 1 }); } for (let i = 0; i < 4; i++) line(K, [[x + 108, y + 2 + i * 15], [x + 152, y - 5 + i * 15]], { w: 1.4, passes: 1, alpha: 0.6 }); }
  // supporting cats
  for (const pt of ['tail', 'body', 'head', 'stand', 'loaf']) if ((pt === 'stand' || pt === 'loaf') ? (only === 'tux' + (pt === 'stand' ? 'Stand' : 'Loaf') && on(only)) : on('tux' + (pt === 'body' ? '' : pt === 'tail' ? 'Tail' : 'Head'))) cat(300, 1090, 0.8, { body: '#26232a', chest: '#f7f3ea', bow: '#26232a' }, pt);                                   // Tux
  for (const pt of ['tail', 'body', 'head', 'stand', 'loaf']) if ((pt === 'stand' || pt === 'loaf') ? (only === 'floofy' + (pt === 'stand' ? 'Stand' : 'Loaf') && on(only)) : on('floofy' + (pt === 'body' ? '' : pt === 'tail' ? 'Tail' : 'Head'))) cat(1390, 1120, 0.78, { body: '#f7f3ea', chest: null, tail: '#77706a', flip: -1, patch: { cap: '#4a4540' } }, pt); // Floofy
  for (const pt of ['tail', 'body', 'head', 'stand', 'loaf']) if ((pt === 'stand' || pt === 'loaf') ? (only === 'spidey' + (pt === 'stand' ? 'Stand' : 'Loaf') && on(only)) : on('spidey' + (pt === 'body' ? '' : pt === 'tail' ? 'Tail' : 'Head'))) cat(1480, 965, 0.6, { body: '#8d8a88', chest: '#f7f3ea', flip: -1, curl: 1, stripes: '#5e5b62' }, pt);                            // Spidey
  if (on('ball')) { const x = 170, y = 930, r = 46; const c = ['#d8453a', '#fff8e6', '#2a7f86', '#f6c95a']; S(ell(x, y, r, r, 16, 0.01), '#fff8e6', { gap: 3, base: 0.9 }); for (let i = 0; i < 4; i += 1) fill(C, [[x, y - r], [x - r + i * 24, y - 10], [x - r + i * 24 + 6, y + r - 6], [x, y + r], [x - r + i * 24 + 24, y + r - 6], [x - r + i * 24 + 22, y - 10]], c[i], { gap: 3, w: 4, alpha: 0.6, base: 0.3 }); line(K, ell(x, y, r, r, 16, 0.01), { closed: true }); }
  if (on('castle')) { const x = 420, y = 900; S(rect(x - 70, y - 50, 140, 60), '#e2b970', { smooth: false, gap: 4 }, { smooth: false }); for (const d of [-56, 56]) { S(rect(x + d - 18, y - 96, 36, 50), '#e2b970', { smooth: false, gap: 4 }, { smooth: false }); S([[x + d - 22, y - 96], [x + d, y - 128], [x + d + 22, y - 96]], '#d9a85a', { smooth: false, gap: 3 }, { smooth: false }); } S(rect(x - 12, y - 30, 24, 40), '#7a5a34', { smooth: false, gap: 3 }, { smooth: false, w: 1.8 }); }
  if (on('drums')) { const x = 195, y = 452; S(ell(x, y - 26, 30, 30, 14, 0.01), '#d8453a', { gap: 3, w: 4 }); S(ell(x, y - 26, 20, 20, 12, 0.01), '#fff8e6', { gap: 3, w: 4, base: 0.9 }, { w: 1.8 }); line(K, [[x + 40, y], [x + 40, y - 66]], { smooth: false, w: 2.2 }); S(ell(x + 40, y - 68, 24, 6, 10, 0.02), '#f6c95a', { gap: 2, w: 3 }, { w: 1.8 }); S(ell(x - 36, y - 40, 16, 8, 10, 0.02), '#fff8e6', { gap: 2, w: 3, base: 0.9 }, { w: 1.8 }); line(K, [[x - 36, y - 34], [x - 36, y]], { smooth: false, w: 2.2 }); }
  if (on('keys')) { const x = 112, y = 452; S(rect(x - 34, y - 48, 68, 16), '#2b2622', { smooth: false, gap: 3, w: 4 }, { smooth: false, w: 2 }); S(rect(x - 30, y - 45, 60, 8), '#fffdf6', { smooth: false, gap: 2, w: 3, base: 0.95 }, { smooth: false, w: 1.2 }); for (let i = 1; i < 8; i++) line(K, [[x - 30 + i * 7.5, y - 45], [x - 30 + i * 7.5, y - 37]], { smooth: false, w: 1, passes: 1 }); line(K, [[x - 24, y - 32], [x + 20, y]], { smooth: false, w: 2.4 }); line(K, [[x + 24, y - 32], [x - 20, y]], { smooth: false, w: 2.4 }); }
  if (on('guitar')) { const x = 278, y = 440; S(ell(x - 4, y - 16, 15, 12, 10, 0.03), '#c9541e', { gap: 2, w: 3 }); S(ell(x + 10, y - 22, 11, 9, 10, 0.03), '#c9541e', { gap: 2, w: 3 }); limb([[x + 14, y - 26], [x + 44, y - 46]], 3, '#7a5a34', { w: 1.6 }); S(rect(x + 42, y - 54, 10, 9), '#2b2622', { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.4 }); S(ell(x - 2, y - 17, 4, 4, 8), '#2b2622', { gap: 1, w: 2 }, null); }
  if (on('queen')) { // Mitzy as a queen: crown and royal robe, for the puzzle
    fill(C, rect(-10, -10, W + 20, H + 20), '#bfe0e2', { smooth: false, angle: 0.5, gap: 8, w: 12, alpha: 0.5, base: 0.5 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const px = 90 + i * 180 + (j % 2) * 90, py = 80 + j * 170; S(ell(px, py, 13, 13, 8, 0.05), '#f6c95a', { gap: 3, w: 4, alpha: 0.7 }, { w: 1.6, alpha: 0.5 }); }
    fill(C, rect(-10, 1040, W + 20, 180), '#c9541e', { smooth: false, angle: 0.05, gap: 6, w: 9 }); line(K, [[-5, 1040], [W + 5, 1040]], { smooth: false, w: 3 });
    const x = 800, y = 1090, s = 3.3, hy = y - 142 * s;
    // robe behind
    S([[x - 150, y - 330], [x + 150, y - 330], [x + 470, y + 20], [x - 470, y + 20]], '#c0392f', { gap: 6, w: 9, angle: 1.2 }, { w: 4 });
    S([[x - 470, y + 20], [x - 440, y - 40], [x + 440, y - 40], [x + 470, y + 20], [x + 440, y + 60], [x - 440, y + 60]], '#fffdf6', { gap: 5, w: 8, base: 0.9 }, { w: 4 });
    for (let i = 0; i < 13; i++) S(ell(x - 400 + i * 66, y + 10 + (i % 2) * 14, 9, 13, 8, 0.05), '#26232a', { gap: 2, w: 4 }, null);
    cat(x, y, s, { body: '#26232a', chest: '#f7f3ea', fluffy: 1.5, flip: -1 });
    // robe over the shoulders, ermine collar
    for (const d of [-1, 1]) S([[x + d * 60, y - 330], [x + d * 250, y - 300], [x + d * 330, y - 30], [x + d * 215, y - 30], [x + d * 150, y - 200]], '#c0392f', { gap: 6, w: 9, angle: 1.0 + d * 0.3 }, { w: 4 });
    S([[x - 250, y - 320], [x - 120, y - 375], [x, y - 350], [x + 120, y - 375], [x + 250, y - 320], [x + 220, y - 250], [x + 110, y - 290], [x, y - 262], [x - 110, y - 290], [x - 220, y - 250]], '#fffdf6', { gap: 5, w: 8, base: 0.92 }, { w: 4 });
    for (let i = 0; i < 8; i++) { const px = x - 205 + i * 58, py = y - 318 + Math.abs(i - 3.5) * 2 + (i % 2) * 12; S(ell(px, py, 8, 12, 8, 0.05), '#26232a', { gap: 2, w: 4 }, null); }
    S(ell(x, y - 300, 30, 30, 12, 0.02), '#f6c95a', { gap: 3, w: 5 }, { w: 3.5 }); S(ell(x, y - 300, 13, 13, 10, 0.02), '#2a7f86', { gap: 2, w: 4 }, { w: 2.4 });
    // crown
    const cy = hy - 150;
    S([[x - 120, cy + 60], [x - 136, cy - 60], [x - 70, cy - 4], [x - 36, cy - 96], [x, cy - 10], [x + 36, cy - 96], [x + 70, cy - 4], [x + 136, cy - 60], [x + 120, cy + 60]], '#f6c95a', { smooth: false, gap: 4, w: 7, angle: 1.3 }, { smooth: false, w: 4.5 });
    S(rect(x - 122, cy + 30, 244, 34), '#e9a630', { smooth: false, gap: 4, w: 6, angle: 0.05 }, { smooth: false, w: 4 });
    for (const [dx, col] of [[-80, '#d8453a'], [0, '#2a7f86'], [80, '#d8453a']]) S(ell(x + dx, cy + 47, 13, 11, 10, 0.03), col, { gap: 2, w: 4 }, { w: 2.6 });
    for (const dx of [-136, -36, 36, 136]) S(ell(x + dx, cy - (Math.abs(dx) > 100 ? 66 : 102), 13, 13, 10, 0.03), '#fffdf6', { gap: 2, w: 4, base: 0.95 }, { w: 2.6 });
  }
  if (on('tower')) { const x = 420, y = 900, d = 0; S(rect(x + d - 18, y - 96, 36, 50), '#e2b970', { smooth: false, gap: 4 }, { smooth: false }); S([[x + d - 22, y - 96], [x + d, y - 128], [x + d + 22, y - 96]], '#d9a85a', { smooth: false, gap: 3 }, { smooth: false }); line(K, [[x, y - 128], [x, y - 164]], { smooth: false, w: 2 }); S([[x, y - 164], [x + 30, y - 154], [x, y - 144]], '#d8453a', { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.6 }); }
  if (on('gull')) { const x = 1060, y = 800; S(ell(x, y - 30, 34, 20, 10, 0.03, -0.15), '#fbfaf4', { gap: 3, base: 0.9 }); S([[x - 34, y - 34], [x - 4, y - 44], [x + 22, y - 30], [x - 8, y - 22]], '#9aa3ab', { gap: 2, w: 4 }, { w: 1.6 }); S(ell(x + 30, y - 52, 13, 12, 8), '#fbfaf4', { gap: 2, base: 0.9 }); S([[x + 40, y - 54], [x + 60, y - 48], [x + 40, y - 46]], '#f0a02c', { smooth: false, gap: 2, w: 3 }, { smooth: false, w: 1.4 }); K.save(); K.fillStyle = INK; K.beginPath(); K.arc(x + 33, y - 55, 2, 0, 7); K.fill(); K.restore(); line(K, [[x - 4, y - 12], [x - 6, y + 4]], { smooth: false, w: 2, color: '#f0a02c' }); line(K, [[x + 8, y - 12], [x + 10, y + 4]], { smooth: false, w: 2, color: '#f0a02c' }); }
  if (on('sand')) for (let i = 0; i < 60; i++) { const x = rr(0, W), y = rr(760, H); line(K, [[x, y], [x + rr(6, 16), y + rr(-2, 2)]], { w: 1.4, passes: 1, alpha: 0.25, color: '#a8834e' }); }

  // ===================== Memorial Hall Library, Andover — parts for the library site =====================
  // Drawn only when asked for by id (never in a full-scene render).
  const ex = (id) => only === id && on(id);
  const brick = '#b4523b', brickD = '#9a4432', trim = '#f4efe2', granite = '#cfcac0', glassC = '#9fb9c9', slate = '#70757e', copper = '#79ae95';
  const arch = (cx, top, bot, w) => { const r = w / 2, p = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; p.push([cx + Math.cos(a) * r, top + r + Math.sin(a) * r]); } p.push([cx + r, bot], [cx - r, bot]); return p; };
  const win = (cx, top, bot, w) => {
    S(arch(cx, top - 9, bot + 9, w + 20), trim, { smooth: false, gap: 3, base: 0.85 }, { smooth: false, w: 2 });
    S(arch(cx, top, bot, w), glassC, { smooth: false, gap: 4, angle: 0.8, base: 0.72 }, { smooth: false, w: 1.8 });
    for (let i = 1; i < 4; i++) { const yy = top + w / 2 + ((bot - top - w / 2) * i) / 4; line(K, [[cx - w / 2 + 2, yy], [cx + w / 2 - 2, yy]], { w: 1.8, passes: 1, color: '#f4efe2', smooth: false }); }
    line(K, [[cx, top + 2], [cx, bot - 2]], { w: 1.8, passes: 1, color: '#f4efe2', smooth: false });
    S([[cx - 9, top - 16], [cx + 9, top - 16], [cx + 6, top + 2], [cx - 6, top + 2]], trim, { smooth: false, gap: 2 }, { smooth: false, w: 1.4 });
  };
  const band = (x, y, w, h, col) => S(rect(x, y, w, h), col || trim, { smooth: false, gap: 3, base: 0.86 }, { smooth: false, w: 1.8 });
  const leaf = (x, y, s, col, rot) => S(ell(x, y, 9 * s, 5 * s, 7, 0.1, rot), col, { gap: 2, w: 3, base: 0.8 }, { w: 1.2, alpha: 0.6 });
  const LEAVES = ['#e08a2e', '#f2b33d', '#d1572f', '#e9a23b', '#c2452a'];
  const sv = (fall, winter, spring, summer) => ({ fall, winter, spring, summer })[SEASON];
  const lawnC = sv('#84a05a', '#eef2f4', '#8fbf5e', '#6f9e48'), tickC = sv('#4f6b32', '#b3c0cc', '#4f7a32', '#3f6a2a');
  const TREE = { summer: ['#5f8f45', '#6fa152', '#4f7d3c', '#7aab58', '#5a8a40'], spring: ['#f7e3ea', '#f1cada', '#fbf4f6', '#ecbccd', '#f5d9e3'] };
  const maple = (x, yb, s) => { // the maple by the library (bare with snow in winter, a magnolia in bloom in spring); trunk base at (x, yb)
    const P = (px, py) => [x + (px - 250) * s, yb + (py - 1070) * s], bark = '#6a4a32';
    limb([P(236, 1070), P(246, 900), P(232, 720), P(250, 560)], 20 * s, bark);
    limb([P(244, 760), P(168, 640), P(130, 560)], 9 * s, bark); limb([P(246, 700), P(330, 600), P(372, 540)], 9 * s, bark);
    if (SEASON === 'winter') {
      const br = [[[250, 560], [244, 450], [262, 340]], [[236, 640], [170, 520], [148, 420]], [[248, 600], [320, 480], [350, 390]], [[168, 640], [96, 600]], [[130, 560], [104, 480]], [[330, 600], [410, 590]], [[372, 540], [392, 460]], [[200, 560], [150, 500]], [[300, 520], [362, 470]]];
      br.forEach((p, i) => limb(p.map(([a, b]) => P(a, b)), (i < 3 ? 7 : 4.5) * s, bark));
      for (const p of [...br, [[244, 760], [168, 640], [130, 560]], [[246, 700], [330, 600], [372, 540]]]) line(K, p.map(([a, b]) => { const q = P(a, b); return [q[0], q[1] - 6 * s]; }), { w: 6 * s, passes: 1, color: '#fbfcfd', alpha: 0.95 });
      return;
    }
    const pal = SEASON === 'fall' ? LEAVES : TREE[SEASON];
    const crown = [[250, 430, 150, 110], [130, 500, 100, 80], [370, 500, 100, 84], [190, 360, 96, 76], [320, 350, 100, 76], [250, 560, 120, 70], [90, 600, 70, 56], [400, 600, 70, 56]];
    crown.forEach(([cx, cy, rx, ry], i) => { const q = P(cx, cy); S(ell(q[0], q[1], rx * s, ry * s, 14, 0.14), pal[i % 4], { gap: 4, alpha: 0.72, base: 0.62, angle: -0.6 + i * 0.3 }, { w: 2, alpha: 0.65 }); });
    if (SEASON === 'spring') for (let i = 0; i < 80; i++) { const q = P(rr(60, 440), rr(290, 650)); S(ell(q[0], q[1], 9 * s, 7 * s, 7, 0.1, rr(0, 3)), i % 3 ? '#fffafc' : '#f2b8cc', { gap: 2, base: 0.9 }, { w: 1, alpha: 0.5 }); }
    else for (let i = 0; i < 40; i++) { const q = P(rr(70, 430), rr(300, 640)); leaf(q[0], q[1], rr(0.8, 1.3) * s, pal[(i + 2) % 5], rr(0, 3)); }
  };
  const evergreen = (x, yb, s) => {
    limb([[x, yb], [x, yb - 170 * s]], 14 * s, '#5a3e2a');
    for (let i = 0; i < 6; i++) { const ty = yb - (110 + i * 92) * s, half = (150 - i * 22) * s;
      S([[x - half, ty], [x, ty - 150 * s], [x + half, ty]], i % 2 ? '#3f6e49' : '#365f40', { smooth: false, gap: 4, base: 0.72 }, { smooth: false, w: 2 });
      if (SEASON === 'winter') S([[x - half * 0.95, ty - 4 * s], [x - half * 0.5, ty - 76 * s], [x, ty - 146 * s], [x + half * 0.5, ty - 76 * s], [x + half * 0.95, ty - 4 * s], [x + half * 0.45, ty - 30 * s], [x, ty - 112 * s], [x - half * 0.45, ty - 30 * s]], '#fbfcfd', { smooth: false, gap: 3, base: 0.92 }, { smooth: false, w: 1.4, alpha: 0.5 });
    }
  };

  if (ex('libSky')) {
    const bands = [['#8dbbd9', 0, 230], ['#a9cbe0', 230, 470], ['#d6e2dc', 470, 680], ['#f1e2c0', 680, 860]];
    for (const [c, a, b] of bands) fill(C, rect(-10, a - 14, W + 20, b - a + 28), c, { smooth: false, angle: 0.06, gap: 7, w: 11, alpha: 0.5, base: 0.42 });
    cloud(250, 170, 1.15); cloud(1360, 130, 0.85); cloud(1080, 250, 0.6);
  }

  // ---------- Pomps Pond, Andover: far shore of pines and maples, the pond with its swim rope and float, the beach house, the sand
  const SHORE = [[-10, 846], [300, 852], [600, 844], [860, 828], [1010, 806], [1070, 784]];   // where the sand meets the water
  const waterC = sv('#4f8fae', '#dde9f1', '#5f9fbb', '#3f8db0'), sandC = sv('#e6cb93', '#eef2f4', '#ead4a2', '#ecd39a'), sandD = sv('#d2b277', '#d9e1e8', '#d8bd86', '#d9ba7c');
  const farTrees = (x0, x1) => {   // the wooded far shore, low on the horizon
    const pal = sv(['#c4562b', '#e0902f', '#9b6a3a', '#d7742e', '#6f7d3a'], ['#8c8f94', '#a3a6aa', '#7d8086', '#b4b7bb', '#93969b'], ['#8fbf5e', '#a8cf72', '#f1cada', '#7fae52', '#b9d88a'], ['#4f7d3c', '#5f8f45', '#3f6a34', '#6fa152', '#466f38']);
    S([[x0, 640], [x0, 600], [x1, 600], [x1, 640]], sv('#7d6a4a', '#e8edf1', '#6f8f4a', '#5b7a3c'), { smooth: false, gap: 5, base: 0.6 }, null);
    for (let x = x0; x < x1; x += rr(34, 60)) {
      const h = rr(60, 118), k = Math.floor(rr(0, 5));
      if (k === 0 || k === 3) S([[x - 26, 634], [x, 634 - h - 20], [x + 26, 634]], SEASON === 'winter' ? '#566b5c' : '#2f5a3d', { smooth: false, gap: 4, base: 0.62 }, { smooth: false, w: 1.4, alpha: 0.5 });
      else S(ell(x, 630 - h / 2, rr(26, 40), h / 2 + 6, 12, 0.16), pal[k], { gap: 4, alpha: 0.7, base: 0.58 }, { w: 1.4, alpha: 0.45 });
      if (SEASON === 'winter' && k !== 0 && k !== 3) for (let i = 0; i < 3; i++) line(K, [[x - 14 + i * 12, 632], [x - 18 + i * 14, 632 - h * rr(0.5, 0.9)]], { w: 1.6, passes: 1, alpha: 0.5, color: '#6b5a48' });
    }
  };
  const water = (x0, x1, y0, y1) => {
    fill(C, rect(x0, y0, x1 - x0, y1 - y0), waterC, { smooth: false, angle: 0.02, gap: 5, w: 8, alpha: 0.7, base: 0.6 });
    if (SEASON === 'winter') {   // frozen over: snow drifts and cracks in the ice
      for (let i = 0; i < Math.round((x1 - x0) / 60); i++) S(ell(rr(x0, x1), rr(y0 + 20, y1 - 10), rr(30, 90), rr(6, 12), 10, 0.2), '#fbfcfd', { gap: 3, base: 0.9 }, null);
      for (let i = 0; i < Math.round((x1 - x0) / 120); i++) { const x = rr(x0, x1), y = rr(y0 + 30, y1 - 20); line(K, [[x, y], [x + rr(20, 50), y + rr(-8, 8)], [x + rr(50, 100), y + rr(-12, 12)]], { w: 1.4, passes: 1, alpha: 0.4, color: '#8aa3b8' }); }
    } else for (let i = 0; i < Math.round((x1 - x0) / 34); i++) { const x = rr(x0, x1), y = rr(y0 + 14, y1 - 10); line(K, [[x, y], [x + 26, y - 3], [x + 56, y + 1]], { color: '#ffffff', w: 3, passes: 1, alpha: 0.55 }); }
  };

  if (ex('libBuilding')) {
    farTrees(-40, W + 40);
    water(-10, W + 10, 628, 880);
    if (SEASON !== 'winter') {
      // the swim area: a rope of red and white buoys, and the swim float
      const rope = []; for (let i = 0; i <= 24; i++) { const u = i / 24; rope.push([330 + u * 720, 772 - Math.sin(u * Math.PI) * 58 + u * 6]); }
      line(K, rope, { w: 2, passes: 1, alpha: 0.8 });
      rope.forEach(([x, y], i) => S(ell(x, y, 7, 5, 8), i % 2 ? '#fbf8ee' : '#d8453a', { gap: 2, base: 0.9 }, { w: 1.2 }));
      S([[640, 690], [744, 690], [752, 706], [632, 706]], '#c9a06a', { smooth: false, gap: 3, base: 0.8 }, { smooth: false, w: 2 });
      for (const x of [652, 690, 728]) line(K, [[x, 692], [x - 4, 704]], { smooth: false, w: 1.2, passes: 1, alpha: 0.5 });
      // two ducks
      if (SEASON !== 'fall') for (const [x, y, k] of [[470, 704, 1], [512, 714, 0.85]]) { S(ell(x, y, 16 * k, 8 * k, 10, 0.05), '#8a6a4a', { gap: 2 }, { w: 1.4 }); S(ell(x + 13 * k, y - 9 * k, 6 * k, 6 * k, 8), '#2f6e46', { gap: 2 }, { w: 1.2 }); S([[x + 18 * k, y - 10 * k], [x + 26 * k, y - 8 * k], [x + 18 * k, y - 6 * k]], '#e9a23b', { smooth: false, gap: 2 }, null); }
      else for (let i = 0; i < 14; i++) leaf(rr(80, 1050), rr(660, 860), rr(0.8, 1.2), LEAVES[i % 5], rr(0, 3));
    }
    // the near land on the right, where the beach house stands
    S([[1060, 880], [1074, 776], [1100, 712], [1180, 694], [W + 10, 684], [W + 10, 880]], sv('#84a05a', '#eef2f4', '#8fbf5e', '#6f9e48'), { smooth: false, gap: 5, base: 0.55 }, null);
    // the beach house: bathhouse and the snack window under a striped awning
    const wall = '#ece4d2', roofC = '#7a5a44', trimW = '#fbf8ee';
    S(rect(1110, 640, 300, 198), wall, { smooth: false, gap: 4, angle: 1.2, base: 0.82 }, { smooth: false });
    for (let y = 656; y < 836; y += 13) line(K, [[1112, y], [1408, y]], { smooth: false, w: 1.1, passes: 1, alpha: 0.25, color: '#8d7f66' });
    S([[1092, 646], [1150, 578], [1372, 578], [1428, 646]], roofC, { smooth: false, gap: 4, base: 0.78 }, { smooth: false });
    for (let i = 0; i < 4; i++) line(K, [[1104 + i * 12, 632 - i * 15], [1416 - i * 12, 632 - i * 15]], { smooth: false, w: 1.2, passes: 1, alpha: 0.4 });
    S(rect(1240, 548, 40, 32), trimW, { smooth: false, gap: 3, base: 0.88 }, { smooth: false, w: 1.8 }); S([[1234, 550], [1260, 532], [1286, 550]], roofC, { smooth: false, gap: 3 }, { smooth: false, w: 1.6 });
    S(ell(1260, 564, 9, 9, 10), '#9fc4d4', { gap: 2, base: 0.8 }, { w: 1.4 });
    band(1170, 598, 180, 20, trimW);
    K.save(); K.fillStyle = '#2f5a4a'; K.font = 'bold 12px Georgia, Gelasio, "Times New Roman", serif'; K.textAlign = 'center'; K.textBaseline = 'middle'; K.fillText('ANDOVER RECREATION', 1260, 609); K.restore();
    for (const [lx, ly] of [[1124, 700], [1396, 668]]) { S(rect(lx - 6, ly - 4, 12, 8), '#3a3a3a', { smooth: false, gap: 2 }, { smooth: false, w: 1.2 }); S([[lx - 8, ly + 4], [lx + 8, ly + 4], [lx + 6, ly + 20], [lx - 6, ly + 20]], '#f3e3a6', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 1.6 }); }
    band(1146, 650, 112, 24, trimW);
    K.save(); K.fillStyle = INK; K.globalAlpha = 0.85; K.font = 'bold 15px Georgia, Gelasio, "Times New Roman", serif'; K.textAlign = 'center'; K.textBaseline = 'middle'; K.fillText('POND VIEW', 1202, 663); K.restore();
    S(rect(1146, 690, 112, 62), '#5d6b72', { smooth: false, gap: 3, base: 0.85 }, { smooth: false, w: 2 });
    S(rect(1140, 750, 124, 10), trimW, { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 1.6 });
    for (let i = 0; i < 6; i++) S([[1138 + i * 21.3, 676], [1159 + i * 21.3, 676], [1163 + i * 21.3, 694], [1142 + i * 21.3, 694]], i % 2 ? '#fbf8ee' : '#d8453a', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 1.2 });
    S(rect(1300, 712, 46, 124), '#2f5a4a', { smooth: false, gap: 3, base: 0.85 }, { smooth: false, w: 2 });
    S(ell(1336, 776, 3, 3, 6), '#d9b44a', { gap: 1 }, null);
    S(rect(1364, 690, 40, 48), '#9fc4d4', { smooth: false, gap: 3, base: 0.75 }, { smooth: false, w: 1.8 });
    line(K, [[1384, 692], [1384, 736]], { smooth: false, w: 1.4, passes: 1, color: '#f4efe2' });
    S([[1314, 694], [1332, 694], [1328, 708], [1318, 708]], '#f3d98a', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 1.3 });
    S(ell(1282, 732, 16, 16, 12), '#f08a2c', { gap: 2, base: 0.85 }, { w: 1.6 }); S(ell(1282, 732, 8, 8, 10), wall, { gap: 2, base: 0.9 }, { w: 1.2 });
    if (SEASON === 'winter') { const SN = '#fbfcfd'; S([[1088, 648], [1148, 574], [1374, 574], [1432, 648], [1414, 640], [1366, 590], [1156, 590], [1106, 640]], SN, { smooth: false, gap: 3, base: 0.93 }, { smooth: false, w: 1.2, alpha: 0.45 });
      line(K, [[1140, 674], [1264, 674]], { smooth: false, w: 5, passes: 1, color: SN, alpha: 0.95 }); }
  }

  if (ex('libGround')) {
    const sand = [...SHORE, [1090, 760], [1120, 850], [W + 10, 866], [W + 10, H + 10], [-10, H + 10]];
    S(sand, sandC, { smooth: false, angle: 0.3, gap: 6, w: 10, alpha: 0.6, base: 0.62 }, null);
    fill(C, [[-10, 1000], [W + 10, 980], [W + 10, H + 10], [-10, H + 10]], sandD, { angle: 0.2, gap: 9, w: 9, alpha: 0.35, base: 0 });
    if (SEASON !== 'winter') line(K, SHORE.concat([[1090, 760]]), { color: '#ffffff', w: 9, passes: 2, alpha: 0.8 });
    else line(K, SHORE.concat([[1090, 760]]), { w: 1.6, passes: 1, alpha: 0.35 });
    for (let i = 0; i < 160; i++) { const x = rr(0, W), y = rr(870, H); K.save(); K.globalAlpha = 0.25; K.fillStyle = SEASON === 'winter' ? '#b3c0cc' : '#a3824e'; K.fillRect(x, y, 2.4, 2.4); K.restore(); }
    groundBits(10, W - 10, 880, H - 10, 40, (x, y) => x > 600 && x < 1000 && y < 1000);
  }

  if (ex('libTrees')) { maple(250, 1070, 1); evergreen(1470, 1050, 1); }


  if (ex('libProps')) {
    // picnic table (where the granite bench was) and two rental boats pulled up on the sand
    { const wood = '#a8794f', woodD = '#8a5f3c';
      for (const [x0, x1] of [[322, 360], [520, 558]]) { line(K, [[x0, 1052], [x0 + 28, 980]], { smooth: false, w: 7, color: woodD }); line(K, [[x1, 1052], [x1 - 28, 980]], { smooth: false, w: 7, color: woodD }); }
      band(290, 1018, 300, 11, woodD); band(300, 968, 280, 18, wood);
      for (let i = 1; i < 4; i++) line(K, [[300 + i * 70, 970], [300 + i * 70, 984]], { smooth: false, w: 1.2, passes: 1, alpha: 0.5 });
      if (SEASON === 'winter') S([[296, 970], [300, 960], [440, 956], [580, 960], [584, 970]], '#fbfcfd', { smooth: false, gap: 2, base: 0.93 }, { smooth: false, w: 1.2, alpha: 0.4 }); }
    { const boat = (x, y, len, col) => { if (SEASON === 'winter') { S([[x, y], [x + len * 0.12, y - 22], [x + len * 0.88, y - 22], [x + len, y]], col, { smooth: false, gap: 3, base: 0.75 }, { smooth: false, w: 2 }); S([[x + 4, y - 18], [x + len * 0.14, y - 32], [x + len * 0.86, y - 30], [x + len - 4, y - 18], [x + len * 0.5, y - 20]], '#fbfcfd', { gap: 3, base: 0.93 }, { w: 1.2, alpha: 0.4 }); return; }
        S([[x, y - 22], [x + len, y - 22], [x + len * 0.86, y], [x + len * 0.14, y]], col, { smooth: false, gap: 3, base: 0.75 }, { smooth: false, w: 2 });
        S([[x + 6, y - 22], [x + len - 6, y - 22], [x + len - 12, y - 16], [x + 12, y - 16]], '#6b4a32', { smooth: false, gap: 2, base: 0.8 }, { smooth: false, w: 1.2 });
        for (const u of [0.35, 0.65]) line(K, [[x + len * u, y - 22], [x + len * u, y - 16]], { smooth: false, w: 3, passes: 1, color: '#c9a06a' }); };
      boat(20, 902, 200, '#3f78b5'); boat(360, 882, 170, '#d8453a'); }
    { // kayak rack between the boats
      const wd2 = '#8a5f3c'; for (const x of [238, 322]) line(K, [[x, 900], [x, 846]], { smooth: false, w: 6, color: wd2 }); for (const y of [856, 878]) line(K, [[230, y], [330, y]], { smooth: false, w: 5, color: wd2 });
      if (SEASON !== 'winter') { S(ell(280, 850, 62, 7, 12), '#f6c95a', { gap: 2, base: 0.85 }, { w: 1.6 }); S(ell(280, 872, 60, 7, 12), '#2a7f86', { gap: 2, base: 0.85 }, { w: 1.6 }); }
      else line(K, [[226, 852], [334, 852]], { w: 5, passes: 1, color: '#fbfcfd' }); }
    { // beach volleyball net by the beach house
      for (const x of [1432, 1588]) { line(K, [[x, 862], [x, 760]], { smooth: false, w: 4 }); }
      if (SEASON !== 'winter') { S(rect(1432, 764, 156, 30), 'rgba(255,255,255,0.01)', { smooth: false, gap: 99 }, null); for (let x = 1440; x < 1588; x += 10) line(K, [[x, 766], [x, 792]], { smooth: false, w: 1, passes: 1, alpha: 0.55 }); for (let y = 766; y <= 792; y += 8.6) line(K, [[1432, y], [1588, y]], { smooth: false, w: 1, passes: 1, alpha: 0.55 }); line(K, [[1432, 764], [1588, 764]], { smooth: false, w: 4, passes: 1, color: '#fbf8ee' }); }
      else line(K, [[1430, 760], [1590, 760]], { smooth: false, w: 4, passes: 1, color: '#fbfcfd' }); }
    { // the carved park sign: POMPS POND
      const wd3 = '#7a5234', x0 = 1030, y0 = 820, w = 180, h = 58; for (const x of [x0 + 24, x0 + w - 24]) line(K, [[x, y0 + h + 40], [x, y0 + h - 4]], { smooth: false, w: 11, color: '#5e3f28' });
      S([[x0, y0 + 8], [x0 + 12, y0], [x0 + w - 12, y0], [x0 + w, y0 + 8], [x0 + w, y0 + h - 8], [x0 + w - 12, y0 + h], [x0 + 12, y0 + h], [x0, y0 + h - 8]], wd3, { smooth: false, gap: 3, angle: 0.05, base: 0.85 }, { smooth: false, w: 2.6 });
      for (let i = 0; i < 5; i++) line(K, [[x0 + 8, y0 + 12 + i * 14], [x0 + w - 8, y0 + 14 + i * 14]], { w: 1, passes: 1, alpha: 0.25, color: '#3a2616' });
      K.save(); K.textAlign = 'center'; K.textBaseline = 'middle'; K.font = 'bold 27px Georgia, Gelasio, "Times New Roman", serif'; K.fillStyle = '#3a2616'; K.fillText('POMPS POND', x0 + w / 2 + 2, y0 + h / 2 + 2); K.fillStyle = '#f3e3b8'; K.fillText('POMPS POND', x0 + w / 2, y0 + h / 2); K.restore();
      if (SEASON === 'winter') S([[x0 - 2, y0 + 6], [x0 + 10, y0 - 10], [x0 + w - 10, y0 - 8], [x0 + w + 2, y0 + 6]], '#fbfcfd', { gap: 2, base: 0.93 }, { w: 1.2, alpha: 0.4 }); }
  }

  if (ex('bear')) { // the lifeguard chair (where the polar bear statue was)
    const wd = '#f4f1ea', SN = '#fbfcfd';
    C.save(); C.globalAlpha = 0.18; C.fillStyle = '#2b2622'; C.beginPath(); C.ellipse(1290, 1066, 90, 10, 0, 0, 7); C.fill(); C.restore();
    for (const [a0, a1] of [[[1236, 1064], [1262, 944]], [[1344, 1064], [1318, 944]]]) S([[a0[0] - 6, a0[1]], [a1[0] - 5, a1[1]], [a1[0] + 5, a1[1]], [a0[0] + 6, a0[1]]], wd, { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 2 });
    for (const y of [1030, 992]) { const k = (1064 - y) / 120; band(1236 + 26 * k - 4, y, 108 - 52 * k + 8, 8, wd); }
    line(K, [[1246, 1030], [1330, 992]], { smooth: false, w: 4, passes: 1, color: '#d9d4c8' }); line(K, [[1334, 1030], [1250, 992]], { smooth: false, w: 4, passes: 1, color: '#d9d4c8' });
    for (const x of [1258, 1322]) S([[x - 4, 944], [x - 1, 850], [x + 5, 850], [x + 4, 944]], wd, { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 1.8 });
    S(rect(1258, 858, 66, 60), wd, { smooth: false, gap: 3, base: 0.9 }, { smooth: false, w: 2 });
    for (let i = 1; i < 4; i++) line(K, [[1260, 858 + i * 15], [1322, 858 + i * 15]], { smooth: false, w: 1.2, passes: 1, alpha: 0.4 });
    K.save(); K.fillStyle = '#d8453a'; K.font = 'bold 13px Georgia, Gelasio, serif'; K.textAlign = 'center'; K.textBaseline = 'middle'; K.fillText('GUARD', 1291, 902); K.restore();
    band(1242, 928, 98, 16, wd);
    S(ell(1356, 1000, 22, 22, 14), '#f08a2c', { gap: 2, base: 0.88 }, { w: 1.8 }); S(ell(1356, 1000, 11, 11, 10), sandC, { gap: 2, base: 0.9 }, { w: 1.4 });
    for (const an of [0.6, 2.2, 3.8, 5.4]) line(K, [[1356 + Math.cos(an) * 12, 1000 + Math.sin(an) * 12], [1356 + Math.cos(an) * 21, 1000 + Math.sin(an) * 21]], { w: 4, passes: 1, color: '#fbf8ee' });
    line(K, [[1340, 972], [1350, 980]], { w: 1.6, passes: 1 });
  }

  // two coffees on Carlos's plate, and one coffee for Mom
  const coffee = (x, y, s) => { S([[x - 10 * s, y - 22 * s], [x + 10 * s, y - 22 * s], [x + 8 * s, y], [x - 8 * s, y]], '#fff8e6', { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 1.6 }); band(x - 10 * s, y - 15 * s, 20 * s, 7 * s, '#d8453a'); line(K, [[x - 3 * s, y - 28 * s], [x + 2 * s, y - 36 * s], [x - 2 * s, y - 44 * s]], { w: 1.4, passes: 1, alpha: 0.5 }); };
  if (ex('cups')) { coffee(1092, 690, 1.1); coffee(1120, 690, 1.1); }
  if (ex('cup')) coffee(800, 600, 1.1);

  // Matt standing (same top half as the approved drawing, legs and shorts for dancing)
  if (ex('mattSk') || ex('mattSkLeg')) { const x = 560, y = 1040, legs = ex('mattSk') ? [-1] : [1];   // Matt on skates: one leg drawn apart so it can lift into an arabesque
    for (const d of legs) { taper([[x + d * 30, y - 20], [x + d * 33, y + 66]], 24, 18, skin); taper([[x + d * 33, y + 66], [x + d * 34, y + 146]], 17, 13, skin); line(K, [[x + d * 22, y + 62], [x + d * 44, y + 64]], { w: 1.4, passes: 1, alpha: 0.6 }); shoe(x + d * 34, y + 158, d, 1, '#3a3a3a'); line(K, [[x + d * 34 - 26, y + 176], [x + d * 34 + 26, y + 176]], { w: 4, passes: 1, color: '#8a8f96' }); }
    if (ex('mattSk')) { S([[x - 68, y - 92], [x + 68, y - 92], [x + 74, y + 36], [x + 10, y + 38], [x, y + 2], [x - 10, y + 38], [x - 74, y + 36]], SHORTS, { smooth: false }, { smooth: false }); mattTop(x, y); }
  }
  if (ex('mattStand')) { const x = 560, y = 1040;
    for (const d of [-1, 1]) { taper([[x + d * 30, y - 20], [x + d * 33, y + 66]], 24, 18, skin); taper([[x + d * 33, y + 66], [x + d * 34, y + 146]], 17, 13, skin); line(K, [[x + d * 22, y + 62], [x + d * 44, y + 64]], { w: 1.4, passes: 1, alpha: 0.6 }); shoe(x + d * 34, y + 158, d, 1, '#3a3a3a'); }
    S([[x - 68, y - 92], [x + 68, y - 92], [x + 74, y + 36], [x + 10, y + 38], [x, y + 2], [x - 10, y + 38], [x - 74, y + 36]], SHORTS, { smooth: false }, { smooth: false });
    mattTop(x, y);
  }


  // show parts: Matt's left arm, and Mom with arms that move (a free arm, a folded arm singing into the mic, an arm held high)
  if (ex('mattArmL')) mattArmDown(560, 1040);
  if (ex('momBody')) momLow(850, 800);

  const momArm = (pts, hd) => { arm2(pts[0], pts[1], pts[2], 19, SHIRT); hand(hd[0], hd[1], 14, Math.atan2(hd[1] - pts[2][1], hd[0] - pts[2][0]), skin); };
  if (ex('momArmL')) momArm([[778, 748], [740, 818], [726, 884]], [724, 896]);
  if (ex('momArmR')) momArm([[922, 748], [990, 792], [918, 738]], [906, 730]);
  if (ex('momArmUp')) momArm([[922, 748], [942, 670], [946, 596]], [946, 584]);

  // ---------- the band: four original 1970s rockers (nobody real), feet at (x, y)
  const rocker = (x, y, o) => {
    const sk = o.skin || skin, pants = o.pants, shirt = o.shirt;
    const arm = (pts, stick) => { const h = pts[pts.length - 1]; if (stick) limb([h, stick], 5, '#c9975a', { w: 1.4 }); limb(pts, 16, o.sleeve || shirt); S(ell(h[0], h[1] + 4, 13, 13, 8), sk, { gap: 3 }); };
    if (o.part === 'armL') return arm(o.armL, o.stickL); if (o.part === 'armR') return arm(o.armR, o.stickR);
    // legs with bell-bottom flares
    for (const d of [-1, 1]) { limb([[x + d * 22, y - 250], [x + d * 26, y - 130], [x + d * 30, y - 40]], 21, pants); S([[x + d * 30 - 24, y - 60], [x + d * 30 + 24, y - 60], [x + d * 30 + 34, y - 8], [x + d * 30 - 34, y - 8]], pants, { smooth: false, gap: 3 }, { smooth: false, w: 2 }); S(ell(x + d * 34, y - 4, 30, 11, 10, 0.04), o.shoes || '#3a2a22', { gap: 3 }); }
    if (o.belt) band(x - 52, y - 262, 104, 14, o.belt);
    S([[x - 64, y - 440], [x - 30, y - 456], [x + 30, y - 456], [x + 64, y - 440], [x + 56, y - 250], [x - 56, y - 250]], shirt, { gap: 4, angle: 1.1 });
    if (o.vest) for (const d of [-1, 1]) { S([[x + d * 62, y - 440], [x + d * 22, y - 452], [x + d * 16, y - 258], [x + d * 56, y - 258]], o.vest, { smooth: false, gap: 3 }, { smooth: false }); for (let i = 0; i < 6; i++) line(K, [[x + d * (20 + i * 7), y - 262], [x + d * (20 + i * 7), y - 236]], { smooth: false, w: 1.6, passes: 1, color: o.vest }); }
    if (o.jacket) for (const d of [-1, 1]) S([[x + d * 66, y - 444], [x + d * 26, y - 456], [x + d * 10, y - 250], [x + d * 60, y - 246]], o.jacket, { smooth: false, gap: 3, base: 0.75 }, { smooth: false });
    S(rect(x - 15, y - 478, 30, 26), sk, { smooth: false, gap: 3 }, { smooth: false, w: 1.8 });
    if (o.hairBack) S(o.hairBack(x, y), o.hair, { gap: 3, w: 5, alpha: 0.8, base: 0.72 }, { w: 2 });
    S(ell(x, y - 520, 42, 50, 14, 0.02), sk, { gap: 4 });
    if (o.hairTop) S(o.hairTop(x, y), o.hair, { gap: 3, w: 5, alpha: 0.8, base: 0.72 }, { w: 2 });
    face(x, y - 524, 1.05, { glasses: o.glasses });
    if (o.scarf) { limb([[x - 30, y - 462], [x + 4, y - 448], [x + 34, y - 462]], 9, o.scarf); limb([[x + 22, y - 452], [x + 40, y - 400], [x + 30, y - 340]], 8, o.scarf); }
    if (o.headband) line(K, [[x - 42, y - 548], [x, y - 556], [x + 42, y - 548]], { w: 6, passes: 1, color: o.headband });
  };
  const elecGuitar = (x, y, rot, s, col) => { // body centre (x, y)
    const tr = (px, py) => [x + (px * Math.cos(rot) - py * Math.sin(rot)) * s, y + (px * Math.sin(rot) + py * Math.cos(rot)) * s];
    limb([tr(20, 0), tr(200, 0)], 7 * s, '#7a5432', { w: 1.6 }); S([tr(196, -12), tr(236, -16), tr(236, 16), tr(196, 12)], '#3a2a22', { smooth: false, gap: 2 }, { smooth: false, w: 1.6 });
    S([tr(-70, -10), tr(-60, -52), tr(-20, -50), tr(0, -30), tr(30, -38), tr(44, -20), tr(40, 22), tr(20, 40), tr(-30, 52), tr(-66, 40)], col, { gap: 3, base: 0.8 }, { w: 2 });
    S(ell(...tr(-22, 0), 12 * s, 10 * s, 8), '#2b2622', { gap: 2 }); for (const k of [-1, 1]) line(K, [tr(-50, k * 4), tr(196, k * 3)], { smooth: false, w: 1, passes: 1, color: '#e9e2cf' });
  };
  // each rocker is three parts: the body (with any guitar), and two arms that swing from the shoulder
  const rk = (id, o, ax) => {
    if (ex(id)) { rocker(400, 1100, o); if (ax) elecGuitar(...ax); }
    if (ex(id + 'ArmL')) rocker(400, 1100, Object.assign({}, o, { part: 'armL' }));
    if (ex(id + 'ArmR')) rocker(400, 1100, Object.assign({}, o, { part: 'armR' }));
  };
  rk('rkSinger', { shirt: '#f4efe2', sleeve: '#f4efe2', pants: '#7b4fa0', shoes: '#2b2622', hair: '#2f241c', scarf: '#d8453a', belt: '#2b2622',
    armL: [[340, 650], [296, 704], [352, 632]], armR: [[460, 650], [500, 720], [520, 790]],
    hairTop: (x, y) => [[x - 46, y - 520], [x - 50, y - 572], [x - 20, y - 594], [x + 24, y - 594], [x + 52, y - 570], [x + 48, y - 520], [x + 36, y - 548], [x, y - 556], [x - 34, y - 548]],
    hairBack: (x, y) => [[x - 52, y - 540], [x - 62, y - 470], [x - 40, y - 452], [x + 40, y - 452], [x + 62, y - 470], [x + 52, y - 540]] });
  rk('rkGuitar', { shirt: '#f6c95a', pants: '#3f78b5', vest: '#8a5a32', headband: '#d8453a', hair: '#6b4a2a',
    armL: [[338, 652], [340, 722], [392, 766]], armR: [[462, 652], [508, 694], [534, 708]],
    hairTop: (x, y) => [[x - 44, y - 520], [x - 46, y - 566], [x, y - 580], [x + 46, y - 566], [x + 44, y - 520], [x, y - 548]],
    hairBack: (x, y) => [[x - 50, y - 540], [x - 60, y - 430], [x - 34, y - 420], [x + 34, y - 420], [x + 60, y - 430], [x + 50, y - 540]] }, [420, 770, -0.45, 1.05, '#d8453a']);
  rk('rkBass', { shirt: '#f08a2c', pants: '#2b2622', jacket: '#2f6b4f', glasses: true, hair: '#4a3020',
    armL: [[336, 652], [338, 724], [396, 772]], armR: [[464, 652], [512, 700], [544, 718]],
    hairTop: (x, y) => { const p = []; for (let i = 0; i < 18; i++) { const a = Math.PI + (i / 17) * Math.PI; p.push([x + Math.cos(a) * 74, y - 524 + Math.sin(a) * 74 + (i % 2) * 8]); } p.push([x + 60, y - 500], [x - 60, y - 500]); return p; } }, [420, 776, -0.38, 1.2, '#e3a23f']);
  rk('rkDrums', { shirt: '#7fb2d6', pants: '#3a3a3a', hair: '#e6c46a',
    armL: [[338, 652], [288, 688], [252, 668]], armR: [[462, 652], [512, 688], [548, 668]], stickL: [186, 634], stickR: [614, 634],
    hairTop: (x, y) => [[x - 48, y - 500], [x - 52, y - 556], [x - 20, y - 580], [x + 24, y - 580], [x + 52, y - 556], [x + 48, y - 500], [x + 30, y - 530], [x, y - 520], [x - 30, y - 530]] });
  if (ex('drumKit')) { // in front of the drummer
    const x = 400, y = 1100;
    S(ell(x, y - 120, 110, 110, 22, 0.01), '#f4efe2', { gap: 3, base: 0.85 }, { w: 2.4 }); S(ell(x, y - 120, 92, 92, 20, 0.01), '#d8453a', { gap: 4, base: 0.7 }, { w: 1.6 });
    for (const d of [-1, 1]) { S(ell(x + d * 120, y - 240, 52, 30, 14, 0.02), '#d8453a', { gap: 3, base: 0.75 }, { w: 2 }); line(K, [[x + d * 120, y - 214], [x + d * 128, y - 20]], { smooth: false, w: 2.4, passes: 1 }); }
    for (const d of [-1, 1]) { line(K, [[x + d * 190, y - 300], [x + d * 196, y - 10]], { smooth: false, w: 2.4, passes: 1 }); S(ell(x + d * 190, y - 304, 62, 10, 12, 0.02, d * 0.12), '#e9c04f', { gap: 2, base: 0.85 }, { w: 1.8 }); }
    for (const d of [-1, 1]) line(K, [[x + d * 70, y - 20], [x + d * 110, y + 6]], { smooth: false, w: 2.4, passes: 1 });
  }

  // ---------- the world around the picture (drawn at half size into the big background behind it)
  function groundBits(x0, x1, y0, y1, n, skip) { // what lies on the lawn this season
    for (let i = 0; i < n; i++) { const x = rr(x0, x1), y = rr(y0, y1); if (skip && skip(x, y)) continue;
      if (SEASON === 'fall') leaf(x, y, rr(0.7, 1.2), LEAVES[i % LEAVES.length], rr(0, 3));
      else if (SEASON === 'spring') S(ell(x, y, 6, 6, 6, 0.1), ['#fffafc', '#f6d24a', '#a68ad6', '#f2b8cc'][i % 4], { gap: 2, base: 0.9 }, { w: 1, alpha: 0.4 });
      else if (SEASON === 'summer') { if (i % 3 === 0) S(ell(x, y, 5, 5, 6, 0.1), '#fffdf6', { gap: 2, base: 0.92 }, { w: 1, alpha: 0.35 }); }
      else if (i % 2 === 0) line(K, [[x - rr(10, 24), y], [x + rr(10, 24), y + rr(-2, 2)]], { w: 2, passes: 1, alpha: 0.35, color: '#a9b9c8' });
    }
  }
  if (ex('worldSky')) {
    const { x0, y0, x1 } = WB, bands = [['#7aaed3', y0, 0], ['#8dbbd9', 0, 230], ['#a9cbe0', 230, 470], ['#d6e2dc', 470, 680], ['#f1e2c0', 680, 860]];
    for (const [c, a, b] of bands) fill(C, rect(x0 - 10, a - 14, x1 - x0 + 20, b - a + 28), c, { smooth: false, angle: 0.06, gap: 7, w: 11, alpha: 0.5, base: 0.42 });
    for (const [x, y, k] of [[-260, -520, 1.2], [420, -760, 0.9], [1150, -400, 1.3], [1900, -660, 1.0], [2380, -200, 1.1], [-300, 140, 0.8], [2150, 300, 0.9], [1800, 60, 0.7], [700, -180, 0.7]]) cloud(x, y, k);
  }
  if (ex('worldGround')) {
    const { x0, x1, y1 } = WB, wide = x1 - x0 + 20;
    farTrees(x0 - 20, x1 + 20);
    water(x0 - 10, x1 + 10, 628, 880);
    S([[W - 40, 880], [W - 40, 684], [x1 + 10, 676], [x1 + 10, 880]], sv('#84a05a', '#eef2f4', '#8fbf5e', '#6f9e48'), { smooth: false, gap: 5, base: 0.55 }, null);
    S([[x0 - 10, 846], [40, 846], [W - 40, 866], [x1 + 10, 870], [x1 + 10, y1 + 10], [x0 - 10, y1 + 10]], sandC, { smooth: false, angle: 0.3, gap: 6, w: 10, alpha: 0.6, base: 0.62 }, null);
    if (SEASON !== 'winter') line(K, [[x0, 846], [40, 846]], { color: '#ffffff', w: 9, passes: 2, alpha: 0.8 });
    for (let i = 0; i < 900; i++) { const x = rr(x0, x1), y = rr(880, y1); if (x > -10 && x < W + 10 && y < H) continue; K.save(); K.globalAlpha = 0.25; K.fillStyle = SEASON === 'winter' ? '#b3c0cc' : '#a3824e'; K.fillRect(x, y, 2.6, 2.6); K.restore(); }
    groundBits(x0, x1, 900, y1, 200, (x, y) => (x > -10 && x < W + 10 && y < H));
    { // the playground swings, just left of the picture
      const pc = '#d8453a'; for (const [a0, a1] of [[[-380, 1060], [-330, 860]], [[-280, 1060], [-330, 860]], [[-140, 1060], [-90, 860]], [[-40, 1060], [-90, 860]]]) line(K, [a0, a1], { smooth: false, w: 7, color: pc });
      line(K, [[-336, 862], [-84, 862]], { smooth: false, w: 7, color: pc });
      for (const x of [-280, -150]) { line(K, [[x - 18, 864], [x - 18, 990]], { smooth: false, w: 1.6 }); line(K, [[x + 18, 864], [x + 18, 990]], { smooth: false, w: 1.6 }); S(rect(x - 24, 988, 48, 8), '#3a3a3a', { smooth: false, gap: 2 }, { smooth: false, w: 1.2 }); } }
  }
  if (ex('worldTrees')) { maple(-180, 1060, 1.0); evergreen(-420, 1050, 0.95); maple(1800, 1072, 0.95); evergreen(2130, 1056, 1.05); maple(2470, 1066, 0.9); }
  // ---------- little drawings on the buttons
  if (ex('icNews')) { const x = 800, y = 600;
    S([[x - 74, y - 54], [x + 64, y - 62], [x + 74, y + 52], [x - 64, y + 60]], '#fbf7ee', { smooth: false, gap: 3, base: 0.95 }, { smooth: false, w: 3 });
    S([[x - 56, y - 42], [x + 50, y - 48], [x + 52, y - 28], [x - 54, y - 22]], '#2b2622', { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 1.6 });
    for (let i = 0; i < 4; i++) line(K, [[x - 54, y - 4 + i * 15], [x + (i % 2 ? -2 : 6), y - 6 + i * 15]], { smooth: false, w: 2.6, passes: 1, alpha: 0.65 });
    S(rect(x + 16, y - 8, 38, 40), '#d8453a', { smooth: false, gap: 2, base: 0.8 }, { smooth: false, w: 1.8 }); }
  if (ex('icPencil')) { const x = 800, y = 600, a = -0.72, Q = (t, w) => [x + t * Math.cos(a) - w * Math.sin(a), y + t * Math.sin(a) + w * Math.cos(a)];
    S([Q(-62, -15), Q(42, -15), Q(42, 15), Q(-62, 15)], '#f6c95a', { smooth: false, gap: 3, base: 0.8 }, { smooth: false, w: 2.6 });
    line(K, [Q(-60, 0), Q(40, 0)], { smooth: false, w: 1.6, passes: 1, alpha: 0.5 });
    S([Q(42, -15), Q(78, 0), Q(42, 15)], '#efcf9e', { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 2.4 });
    S([Q(66, -5), Q(80, 0), Q(66, 5)], '#2b2622', { smooth: false, gap: 2 }, { smooth: false, w: 1.4 });
    S([Q(-74, -15), Q(-62, -15), Q(-62, 15), Q(-74, 15)], '#b9b2a4', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 2 });
    S([Q(-96, -14), Q(-74, -15), Q(-74, 15), Q(-96, 14)], '#e9836f', { smooth: false, gap: 2, base: 0.8 }, { smooth: false, w: 2.4 }); }
  if (ex('icReel')) { const x = 790, y = 596;
    S([[x + 30, y + 40], [x + 130, y + 52], [x + 126, y + 84], [x + 26, y + 72]], '#3a3a3a', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 2 });
    for (let i = 0; i < 5; i++) S(rect(x + 38 + i * 18, y + 50 + i * 2.4, 8, 7), '#fbf7ee', { smooth: false, gap: 2 }, null);
    S(ell(x, y, 60, 60, 18, 0.02), '#cfcac0', { gap: 3, base: 0.85 }, { w: 3 });
    for (let i = 0; i < 5; i++) { const q = i / 5 * 6.283 - 1.57; S(ell(x + Math.cos(q) * 33, y + Math.sin(q) * 33, 13, 13, 10, 0.02), '#2b2622', { gap: 2 }, { w: 1.6 }); }
    S(ell(x, y, 8, 8, 8, 0.02), '#2b2622', { gap: 2 }, { w: 1.4 }); }
  if (ex('icPlay')) { const x = 800, y = 600; S(ell(x, y, 62, 62, 18, 0.02), '#fffdf6', { gap: 3, base: 0.95 }, { w: 3 }); S([[x - 20, y - 32], [x + 34, y], [x - 20, y + 32]], '#d8453a', { smooth: false, gap: 2, base: 0.8 }, { smooth: false, w: 2.4 }); }
  if (ex('partyHat')) { const x = 800, y = 600;   // Mom's party hat: base centre at (800, 600)
    S([[x - 44, y], [x, y - 128], [x + 44, y]], '#f6c95a', { smooth: false, gap: 3, base: 0.8 }, { smooth: false, w: 2.6 });
    for (const [a, b, col] of [[0.18, 0.34, '#d8453a'], [0.5, 0.66, '#2a7f86'], [0.8, 0.92, '#d8453a']]) { const L = (k) => [x - 44 * (1 - k), y - 128 * k], R2 = (k) => [x + 44 * (1 - k), y - 128 * k]; S([L(a), R2(a), R2(b), L(b)], col, { smooth: false, gap: 2, base: 0.8 }, null); }
    for (let i = 0; i < 9; i++) S(ell(x - 40 + i * 10, y + 2, 6, 6, 6, 0.1), i % 2 ? '#fffdf6' : '#d8453a', { gap: 2, base: 0.9 }, { w: 1, alpha: 0.6 });
    S(ell(x, y - 132, 13, 13, 10, 0.1), '#fffdf6', { gap: 2, base: 0.95 }, { w: 1.6 }); }
  if (ex('wreath')) { const x = 800, y = 600; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; S(ell(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 10, 7, 8, 0.1, a + 1.57), i % 2 ? '#2f6b45' : '#3f7e52', { gap: 2, base: 0.75 }, { w: 1.2, alpha: 0.6 }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; S(ell(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 3.5, 3.5, 6, 0.05), '#d8453a', { gap: 1 }, { w: 0.8 }); }
    S([[x - 4, y + 18], [x - 22, y + 10], [x - 20, y + 28]], '#d8453a', { smooth: false, gap: 2 }, { smooth: false, w: 1.4 }); S([[x + 4, y + 18], [x + 22, y + 10], [x + 20, y + 28]], '#d8453a', { smooth: false, gap: 2 }, { smooth: false, w: 1.4 }); }
  if (ex('cake')) { const x = 800, y = 600;   // base centre at (800, 600); the candles' flames are drawn live
    S([[x - 64, y - 4], [x + 64, y - 4], [x + 70, y + 6], [x - 70, y + 6]], '#e9e2cf', { smooth: false, gap: 2, base: 0.9 }, { smooth: false, w: 2 });
    S(rect(x - 54, y - 62, 108, 58), '#fdf3f6', { smooth: false, gap: 3, base: 0.9 }, { smooth: false, w: 2.4 });
    for (let i = 0; i < 7; i++) S(ell(x - 48 + i * 16, y - 62, 9, 7, 8, 0.1), '#f2a7bd', { gap: 2, base: 0.85 }, { w: 1, alpha: 0.6 });
    line(K, [[x - 52, y - 30], [x - 30, y - 36], [x - 8, y - 28], [x + 14, y - 36], [x + 36, y - 28], [x + 52, y - 34]], { w: 3, passes: 1, color: '#f2a7bd' });
    for (let i = 0; i < 5; i++) { const cx = x - 36 + i * 18; S(rect(cx - 3, y - 92, 6, 28), ['#2a7f86', '#f6c95a', '#d8453a', '#3f78b5', '#e9836f'][i], { smooth: false, gap: 1, base: 0.8 }, { smooth: false, w: 1.2 }); line(K, [[cx, y - 92], [cx, y - 98]], { smooth: false, w: 1.4, passes: 1 }); } }
  if (ex('petal')) S(ell(800, 600, 10, 6, 8, 0.1, 0.4), '#f7d3df', { gap: 2, base: 0.9 }, { w: 1, alpha: 0.5 });
  if (ex('petal2')) S(ell(800, 600, 9, 6, 8, 0.1, 1.1), '#fffafc', { gap: 2, base: 0.92 }, { w: 1, alpha: 0.45 });
  // the banner hung across the front of the library: one before she finishes the crossword, one after
  const banner = (l1, l2) => { const x0 = 480, y0 = 360, w = 640, h = 108, font = (s) => `bold ${s}px Georgia, Gelasio, "Times New Roman", serif`;
    S(rect(x0, y0, w, h), '#fff6dc', { smooth: false, gap: 3, base: 0.92 }, { smooth: false, w: 2.6 });
    band(x0 + 8, y0 + 7, w - 16, 7, '#d8453a'); band(x0 + 8, y0 + h - 14, w - 16, 7, '#d8453a');
    for (const gx of [x0 + 13, x0 + w - 13]) S(ell(gx, y0 + 12, 5, 5, 8), '#b9b2a4', { gap: 2, base: 0.9 }, { w: 1.4 });
    for (const d of [-1, 1]) { const cx = x0 + w / 2 + d * (w / 2 - 38), cy = y0 + 70, p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 21; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } S(p, '#f6c95a', { smooth: false, gap: 2, base: 0.85 }, { smooth: false, w: 1.8 }); }
    for (const [txt, size, by, room] of [[l1, 33, y0 + 46, w - 70], [l2, 50, y0 + 89, w - 130]]) {
      let s = size; C.save(); C.font = font(s); while (C.measureText(txt).width > room && s > 18) { s -= 1; C.font = font(s); } C.restore();
      C.save(); C.font = font(s); C.textAlign = 'center'; C.fillStyle = '#c3332a'; C.fillText(txt, x0 + w / 2, by); C.restore();
      K.save(); K.font = font(s); K.textAlign = 'center'; K.lineWidth = 1.3; K.strokeStyle = INK; K.globalAlpha = 0.75; K.strokeText(txt, x0 + w / 2, by); K.restore();
    }
  };
  if (ex('bannerPlay')) banner('DO TODAY\u2019S CROSSWORD', 'WIN A ROCK SHOW!');
  if (ex('bannerSkate')) banner('DO TODAY\u2019S CROSSWORD', 'WIN A SKATING SHOW!');
  if (ex('bannerWon')) banner('YOU DID IT!', 'YOU WON THE SHOW!');
  if (ex('mic')) { const x = 800, y = 600; line(K, [[x, y], [x, y + 46]], { smooth: false, w: 7, color: '#2b2622' }); S(ell(x, y - 8, 12, 15, 10), '#9a9a9a', { gap: 2, base: 0.85 }, { w: 1.8 }); }
  for (const [id, c1, c2] of [['bflyW1', '#f08a2c', '#f6c95a'], ['bflyW2', '#3f78b5', '#9fd0f0'], ['bflyW3', '#d8453a', '#f6b0a0'], ['bflyW4', '#b46bd6', '#e3c4f2']]) if (ex(id)) { const x = 800, y = 600;
    S([[x, y - 6], [x + 20, y - 40], [x + 54, y - 46], [x + 66, y - 22], [x + 52, y + 2], [x + 14, y + 6]], c1, { gap: 3, w: 4, base: 0.8 }, { w: 2.6 });
    S([[x + 2, y + 4], [x + 40, y + 10], [x + 50, y + 34], [x + 30, y + 50], [x + 8, y + 32]], c2, { gap: 3, w: 4, base: 0.8 }, { w: 2.4 });
    S(ell(x + 40, y - 24, 8, 7, 7, 0.1), '#fffdf6', { gap: 2, base: 0.9 }, { w: 1.4 }); S(ell(x + 28, y + 26, 5, 5, 6, 0.1), c1, { gap: 2, base: 0.9 }, { w: 1.2 }); }
  if (ex('bflyB')) { const x = 800, y = 600; S(ell(x, y, 5, 22, 10, 0.06), '#3a2a22', { gap: 2, base: 0.9 }, { w: 1.6 }); S(ell(x, y - 24, 6, 6, 7, 0.05), '#3a2a22', { gap: 2, base: 0.9 }, { w: 1.6 }); for (const d of [-1, 1]) line(K, [[x + d * 2, y - 28], [x + d * 8, y - 40], [x + d * 13, y - 43]], { w: 1.6, passes: 1 }); }
  if (ex('leaf')) leaf(800, 600, 1.6, '#e08a2e', 0.4);
  if (ex('leaf2')) leaf(800, 600, 1.6, '#f2b33d', 1.1);
  if (ex('leaf3')) leaf(800, 600, 1.6, '#d1572f', 2.2);

}

function paper(ctx, w = W, h = H) {
  ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, 0, w, h);
  for (let i = 0, n = Math.round(9000 * w * h / (W * H)); i < n; i++) { ctx.globalAlpha = rr(0.02, 0.06); ctx.fillStyle = R() > 0.5 ? '#8a7a60' : '#ffffff'; ctx.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(1, 3)); }
  ctx.globalAlpha = 1;
}
function tooth(ctx, n, a, w = W, h = H) { // paper showing through the wax
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { ctx.globalAlpha = rr(a * 0.4, a); ctx.beginPath(); ctx.arc(rr(0, w), rr(0, h), rr(0.5, 1.7), 0, 7); ctx.fill(); }
  ctx.restore();
}
function render(make) {
  const out = make(W, H), C = make(W, H), K = make(W, H);
  const o = out.getContext('2d'), c = C.getContext('2d'), k = K.getContext('2d');
  paper(o); draw(c, k); tooth(c, 80000, 0.5); tooth(k, 30000, 0.5);
  o.drawImage(C, 0, 0); o.drawImage(K, 0, 0);
  return { out, C, K };
}
const PARTS = ['sky', 'sun', 'cloud', 'plane', 'sea', 'sand', 'boardwalk', 'castle', 'tower', 'ball', 'umbrella', 'carlosL', 'carlosR', 'carlos', 'dough', 'gull', 'mom', 'momHead', 'matt', 'mattArm', 'kikiTail', 'kiki', 'kikiHead', 'paper', 'tuxTail', 'tux', 'tuxHead', 'floofyTail', 'floofy', 'floofyHead', 'spideyTail', 'spidey', 'spideyHead', 'keys', 'drums', 'guitar'];
const LIB = { windows: [[1202, 690, 752, 112], [1384, 690, 738, 40]], oculus: [1260, 564, 9], door: [1300, 712, 46, 124], porch: [1323, 700], lamps: [[1124, 714], [1396, 682]], cupola: [1260, 548], bench: [300, 980, 280], steps: [644, 842, 312, 59], bear: [1290, 990] };
const ART = { render, W, H, PARTS, PAPER, INK, paper, tooth, drawPart: (id, C, K, P) => draw(C, K, P, id), fill, line, ell, rr, setSeed: (v) => { seed = v; }, LIB, rect, ell, WB, setSeason: (v) => { SEASON = v; }, season: () => SEASON, BODIES: [...BODIES],
  record: (id, C, K) => { REC = []; try { draw(C, K, null, id); } finally { var r = REC; REC = null; } return r; } };
if (typeof module !== 'undefined') module.exports = ART; else window.ART = ART;
