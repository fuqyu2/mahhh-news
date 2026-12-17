// All the drawing. Every character is a die-cut cardboard standee: flat chunky shapes, thick navy
// outlines, a white die-cut border and a little coloured plastic base. Functions return SVG strings.
export const C = {
  cream: '#fbf1dc', card: '#f6e7c6', tomato: '#e0533d', tomatoD: '#c9442f', mustard: '#e9b23a', mustardL: '#f3cf6b',
  teal: '#2f8f8a', tealL: '#bfe3d8', pink: '#f2a3a6', navy: '#1f2d4d', white: '#fffaf0', fur: '#262838',
  grey: '#a3a3b2', greyD: '#6f6f80', brown: '#7a4e2f', skin: '#f5cdb0', skinT: '#d9a07a',
};
const N = C.navy;
const r1 = (v) => Math.round(v * 10) / 10;

// ---------- geometry helpers
export function ellPts(cx, cy, rx, ry, n = 28, a0 = 0, a1 = Math.PI * 2) {
  const out = []; const closed = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const m = closed ? n : n + 1;
  for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return out;
}
export function smooth(pts, closed = true) {
  const n = pts.length; if (n < 3) return poly(pts, closed);
  const g = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export const poly = (pts, closed = true) => 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L') + (closed ? 'Z' : '');
// resample a closed outline at an even spacing
function resample(pts, step) {
  const out = []; const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  return out;
}
// long fur: soft pointed tufts all the way round an outline
export function fur(pts, amp = 8, step = 14, seed = 1) {
  const p = resample(pts, step); const n = p.length;
  let area = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const o = area > 0 ? 1 : -1; let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const nx = (o * dy) / L, ny = (-o * dx) / L, k = amp * (0.7 + rnd() * 0.6);
    const tip = [a[0] + dx * 0.62 + nx * k, a[1] + dy * 0.62 + ny * k];
    d += `Q${r1(tip[0])} ${r1(tip[1])} ${r1(b[0])} ${r1(b[1])}`;
  }
  return d + 'Z';
}
export const limb = (spine, widths) => smooth(along(spine, widths));
// a shape that follows a spine with a width at each point (tails, arms)
export function along(spine, widths) {
  const L = [], R = [];
  for (let i = 0; i < spine.length; i++) {
    const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = widths[i] / 2;
    L.push([spine[i][0] - (dy / l) * w, spine[i][1] + (dx / l) * w]); R.push([spine[i][0] + (dy / l) * w, spine[i][1] - (dx / l) * w]);
  }
  return L.concat(R.reverse());
}
const path = (d, fill, sw = 4, extra = '') => `<path d="${d}" fill="${fill}" stroke="${N}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const line = (d, sw = 3, col = N, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const circ = (x, y, r, fill, sw = 0, extra = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${sw ? `stroke="${N}" stroke-width="${sw}"` : ''} ${extra}/>`;

// ---------- the standee wrapper
const STANDEE_CSS = `<style>.cut *{fill:#fffaf0!important;stroke:#fffaf0!important;stroke-width:15px!important;stroke-linejoin:round}.sh *{fill:${N}!important;stroke:${N}!important;stroke-width:15px!important;stroke-linejoin:round}</style>`;
// body: the character's markup, drawn with its feet at y=0. box: [x, y, w, h] of the art. base: colour of the stand.
export function standee(body, box, base = C.tomato, opts = {}) {
  const [x, y, w, h] = box; const pad = 12;
  const bw = Math.min(w * 0.62, 120), stand = base ? `<path d="M${-bw / 2} 2 L${bw / 2} 2 L${bw / 2 + 8} 16 L${-bw / 2 - 8} 16Z" fill="${base}" stroke="${N}" stroke-width="4" stroke-linejoin="round"/><path d="M${-bw / 2 + 6} 7 L${bw / 2 - 6} 7" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>` : '';
  const vb = `${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2 + (base ? 18 : 0)}`;
  const cls = opts.cls ? ` class="${opts.cls}"` : '';
  return `<svg${cls} viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${STANDEE_CSS}<g class="sh" opacity=".18" transform="translate(4 5)">${body}</g><g class="cut">${body}</g><g class="art">${body}</g>${stand}</svg>`;
}

// ---------- the cast
// Mitzy ("Kiki Underpants"): long-haired tuxedo, white bib and mittens, a plume of a tail bigger than she is.
export function mitzyBody(o = {}) {
  const outfit = o.outfit || null;
  const tail = along([[30, -10], [66, -18], [96, -50], [108, -100], [100, -150], [76, -186], [48, -196], [30, -186]], [26, 44, 58, 66, 64, 54, 38, 18]);
  let s = '';
  s += path(fur(tail, 11, 15, 3), C.fur, 4);
  s += line('M60 -20 C96 -56 104 -110 92 -150 C84 -172 64 -186 44 -188', 3, '#4a4d63') + line('M78 -40 C92 -70 96 -100 92 -126', 2.5, '#4a4d63');
  const body = ellPts(-4, -58, 52, 60, 30);
  s += path(fur(body, 9, 15, 5), C.fur, 4);
  // white bib down the chest
  s += path(fur([[-24, -96], [-4, -108], [16, -96], [22, -60], [12, -24], [-4, -14], [-20, -24], [-30, -60]], 6, 12, 7), C.white, 3);
  // mittens
  for (const x of [-26, 14]) s += path(smooth(ellPts(x, -6, 17, 10, 12)), C.white, 3.5) + line(`M${x - 5} -12 L${x - 5} -3 M${x + 5} -12 L${x + 5} -3`, 2.2, '#c9c0ad');
  // head with a ruff
  s += path(fur(ellPts(-4, -136, 48, 42, 26), 8, 13, 11), C.fur, 4);
  for (const d of [-1, 1]) s += path(`M${-4 + d * 20} -166 L${-4 + d * 40} -206 L${-4 + d * 44} -158Z`, C.fur, 4) + path(`M${-4 + d * 26} -168 L${-4 + d * 38} -194 L${-4 + d * 39} -166Z`, C.pink, 0, 'stroke-width="0"');
  for (const d of [-1, 1]) s += line(`M${-4 + d * 38} -196 l${d * 4} -12 M${-4 + d * 40} -194 l${d * 10} -6`, 2.5, C.fur);
  // white muzzle and chin
  s += path(smooth([[-22, -120], [-4, -132], [14, -120], [12, -104], [-4, -98], [-20, -104]]), C.white, 3);
  // face: two eyes, a nose, a line
  for (const d of [-1, 1]) s += circ(-4 + d * 17, -142, 8.5, C.mustard, 3) + `<ellipse cx="${-4 + d * 17}" cy="-142" rx="2.6" ry="6" fill="${N}"/>`;
  s += path('M-10 -124 L2 -124 L-4 -117Z', C.pink, 2.5);
  s += line('M-12 -110 Q-8 -106 -4 -110 Q0 -106 4 -110', 2.5);
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) s += line(`M${-4 + d * 16} ${-116 + k * 4} L${-4 + d * 46} ${-120 + k * 9}`, 1.6, '#e8e0cf');
  if (outfit) s += outfitArt(outfit);
  return s;
}
export function outfitArt(id) {
  switch (id) {
    case 'shades': return path('M-38 -150 h26 a5 5 0 0 1 5 5 v6 a14 14 0 0 1 -28 0 v-6 a5 5 0 0 1 -3 -5z', C.pink, 3) + path('M5 -150 h26 a3 3 0 0 1 3 5 v6 a14 14 0 0 1 -28 0 v-6 a5 5 0 0 1 -1 -5z', C.pink, 3) + line('M-12 -146 Q-4 -152 4 -146', 3) + line('M-28 -144 l6 -4 M15 -144 l6 -4', 2.5, '#fff');
    case 'sunhat': return path('M-64 -168 Q-4 -150 56 -168 Q48 -156 -4 -152 Q-56 -156 -64 -168Z', C.mustardL, 3.5) + path('M-34 -170 Q-30 -204 -4 -206 Q22 -204 26 -170Z', C.mustardL, 3.5) + path('M-33 -176 Q-4 -168 25 -176 L26 -168 Q-4 -160 -34 -168Z', C.tomato, 3) + circ(22, -180, 7, C.pink, 2.5);
    case 'pearls': return [-26, -16, -6, 4, 14].map((x, i) => circ(x - 2, -96 + Math.abs(i - 2) * -3, 6, C.white, 2.5)).join('');
    case 'bow': return path('M18 -176 L40 -188 L40 -164Z', C.tomato, 3) + path('M18 -176 L-2 -190 L-2 -164Z', C.tomato, 3) + circ(18, -176, 6, C.tomatoD, 3);
    case 'soxcap': return path('M-46 -164 Q-44 -206 -4 -206 Q36 -206 38 -164Z', N, 3.5) + path('M30 -168 Q60 -172 72 -160 Q52 -154 28 -160Z', N, 3.5) + `<text x="-4" y="-176" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="26" fill="${C.tomato}" stroke="#fff" stroke-width="1">B</text>`;
    case 'lobsterbib': return path('M-30 -100 Q-4 -92 22 -100 L18 -40 Q-4 -30 -26 -40Z', C.white, 3) + path('M-12 -84 q8 -8 16 0 q4 14 -8 22 q-12 -8 -8 -22z', C.tomato, 2.5) + line('M-10 -86 l-6 -8 M2 -86 l6 -8', 2.5, C.tomato);
    default: return '';
  }
}
export const mitzy = (o = {}) => standee(mitzyBody(o), [-70, -218, 212, 232], o.base || C.tomato, o);

// Tux: sleek short-hair tuxedo, thin tail, a little red bow tie. Must never read as Mitzy.
export function tuxBody(o = {}) {
  const pose = o.pose || 'sit';
  let s = '';
  if (pose === 'sit') {
    s += line('M28 -10 C70 -14 78 -60 60 -96 C54 -108 64 -118 72 -112', 7, C.fur);
    s += path(smooth([[-34, -4], [-40, -50], [-26, -92], [0, -106], [24, -92], [34, -50], [30, -4], [0, 2]]), C.fur, 4);
    s += path('M-10 -94 L10 -94 L14 -40 L0 -20 L-14 -40Z', C.white, 3);
    for (const x of [-18, 14]) s += path(smooth(ellPts(x, -4, 12, 7, 10)), C.white, 3);
    s += path(smooth(ellPts(0, -126, 34, 30, 20)), C.fur, 4);
    for (const d of [-1, 1]) s += path(`M${d * 12} -150 L${d * 30} -184 L${d * 32} -140Z`, C.fur, 4) + path(`M${d * 17} -152 L${d * 28} -174 L${d * 28} -148Z`, C.pink, 0);
    s += path(smooth([[-14, -114], [0, -122], [14, -114], [10, -102], [-10, -102]]), C.white, 3);
    // sly half-shut eyes
    for (const d of [-1, 1]) s += circ(d * 13, -130, 6.5, C.mustard, 3) + `<rect x="${d * 13 - 7}" y="-138" width="14" height="7" fill="${C.fur}"/>` + line(`M${d * 13 - 8} -131 L${d * 13 + 8} -131`, 3) + `<ellipse cx="${d * 13}" cy="-128" rx="2" ry="3" fill="${N}"/>`;
    s += path('M-5 -117 L5 -117 L0 -112Z', C.pink, 2);
    s += line('M-6 -106 Q0 -103 7 -108', 2.5);
    s += path('M0 -96 L-16 -104 L-16 -86Z', C.tomato, 3) + path('M0 -96 L16 -104 L16 -86Z', C.tomato, 3) + circ(0, -96, 4.5, C.tomatoD, 2.5);
  } else {   // 'reach' / 'run': on all fours, side on, facing left
    const up = pose === 'reach';
    s += line('M46 -46 C78 -60 84 -96 70 -118 C64 -126 72 -134 80 -128', 7, C.fur);
    s += path(smooth([[-46, -44], [-30, -60], [10, -62], [46, -54], [52, -36], [36, -24], [-34, -24]]), C.fur, 4);
    for (const x of [32, 44]) s += path(`M${x - 6} -30 L${x - 8} -2 L${x + 6} -2 L${x + 6} -30Z`, C.fur, 3.5);
    s += path(`M-34 -30 L-38 -2 L-24 -2 L-22 -30Z`, C.fur, 3.5);
    s += up ? path('M-40 -46 L-78 -70 L-84 -60 L-46 -34Z', C.fur, 3.5) + path(smooth(ellPts(-84, -68, 10, 8, 10)), C.white, 3) : path('M-30 -30 L-48 -4 L-36 0 L-20 -28Z', C.fur, 3.5);
    s += path('M-30 -54 L-12 -56 L-16 -30 L-30 -30Z', C.white, 2.5);
    s += path(smooth(ellPts(-50, -76, 26, 23, 16)), C.fur, 4);
    for (const d of [-1, 1]) s += path(`M${-50 + d * 10} -94 L${-50 + d * 22} -120 L${-50 + d * 26} -86Z`, C.fur, 4);
    s += path(smooth([[-70, -68], [-60, -74], [-48, -66], [-54, -58], [-68, -60]]), C.white, 2.5);
    s += circ(-58, -80, 5.5, C.mustard, 2.5) + `<ellipse cx="-59" cy="-80" rx="1.8" ry="3.4" fill="${N}"/>` + circ(-40, -80, 5.5, C.mustard, 2.5) + `<ellipse cx="-41" cy="-80" rx="1.8" ry="3.4" fill="${N}"/>`;
    s += path('M-70 -70 L-64 -70 L-67 -66Z', C.pink, 2);
    s += path('M-36 -58 L-48 -64 L-48 -50Z', C.tomato, 2.5) + path('M-36 -58 L-24 -64 L-24 -50Z', C.tomato, 2.5);
  }
  return s;
}
export const tux = (o = {}) => o.pose && o.pose !== 'sit' ? standee(tuxBody(o), [-100, -140, 190, 142], o.base || C.teal, o) : standee(tuxBody(o), [-44, -190, 130, 194], o.base || C.teal, o);

// Floofy: a white cloud of a cat.
export function floofyBody() {
  let s = path(fur(along([[30, -10], [64, -24], [76, -58], [66, -84]], [26, 34, 34, 24]), 8, 12, 4), C.white, 4);
  s += path(fur(ellPts(0, -54, 54, 50, 26), 10, 13, 9), C.white, 4);
  s += path(fur(ellPts(0, -118, 44, 38, 24), 9, 12, 13), C.white, 4);
  for (const d of [-1, 1]) s += path(`M${d * 18} -146 L${d * 36} -178 L${d * 40} -136Z`, C.white, 4) + path(`M${d * 23} -148 L${d * 33} -168 L${d * 35} -144Z`, C.pink, 0);
  s += path(smooth([[-30, -132], [-10, -150], [12, -150], [30, -132], [16, -136], [0, -140], [-16, -136]]), C.grey, 3);
  for (const d of [-1, 1]) s += circ(d * 15, -120, 4.5, N);
  s += path('M-5 -108 L5 -108 L0 -102Z', C.pink, 2) + line('M-7 -96 Q0 -91 7 -96', 2.5);
  for (const x of [-18, 14]) s += path(smooth(ellPts(x, -4, 14, 8, 10)), C.white, 3);
  return s;
}
export const floofy = (o = {}) => standee(floofyBody(o), [-64, -186, 150, 190], o.base || C.mustard, o);

// Spidey: grey tabby, bold stripes, white chest, curly tail.
export function spideyBody(o = {}) {
  let s = path(limb([[26, -8], [62, -16], [76, -48], [60, -74], [44, -62]], [16, 18, 18, 16, 12]), C.grey, 4);
  for (const [x, y] of [[54, -14], [72, -36], [70, -62]]) s += line(`M${x - 7} ${y - 5} L${x + 7} ${y + 5}`, 4.5);
  s += path(smooth([[-36, -4], [-44, -52], [-28, -94], [0, -106], [28, -94], [40, -52], [34, -4], [0, 2]]), C.grey, 4);
  for (const d of [-1, 1]) for (const k of [0, 1, 2]) s += line(`M${d * (42 - k * 3)} ${-76 + k * 22} Q${d * 30} ${-70 + k * 22} ${d * 22} ${-76 + k * 22}`, 5);
  s += path('M-14 -92 L14 -92 L16 -40 L0 -18 L-16 -40Z', C.white, 3);
  for (const x of [-18, 14]) s += path(smooth(ellPts(x, -4, 13, 7, 10)), C.white, 3);
  s += path(smooth(ellPts(0, -128, 38, 32, 20)), C.grey, 4);
  for (const d of [-1, 1]) s += path(`M${d * 14} -154 L${d * 32} -188 L${d * 36} -142Z`, C.grey, 4) + path(`M${d * 19} -156 L${d * 30} -178 L${d * 31} -150Z`, C.pink, 0);
  s += line('M-10 -158 L-8 -146 M0 -160 L0 -147 M10 -158 L8 -146', 4.5);
  for (const d of [-1, 1]) s += line(`M${d * 38} -130 L${d * 26} -128 M${d * 38} -120 L${d * 28} -120`, 4);
  for (const d of [-1, 1]) s += circ(d * 14, -130, 7, C.mustardL, 3) + circ(d * 14, -130, 3, N);
  s += path(smooth([[-12, -116], [0, -122], [12, -116], [8, -104], [-8, -104]]), C.white, 2.5);
  s += path('M-5 -118 L5 -118 L0 -112Z', C.pink, 2) + line('M-6 -106 Q0 -102 6 -106', 2.5);
  return s;
}
export const spidey = (o = {}) => standee(spideyBody(o), [-52, -192, 140, 196], o.base || C.mustard, o);

// The hint duck: a mallard.
export function duckBody() {
  let s = path(smooth([[-62, -44], [-40, -70], [10, -74], [46, -60], [60, -36], [40, -14], [-30, -12], [-58, -24]]), '#d8d2c2', 4);
  s += path('M-62 -44 L-82 -56 L-78 -34 L-58 -30Z', N, 3);
  s += path('M-74 -48 q-8 -10 2 -14', 'none', 3) + line('M-76 -50 q-6 -10 4 -12', 3, C.white);
  s += path(smooth([[30, -66], [58, -64], [64, -36], [44, -24], [26, -40]]), '#a5523a', 3.5);
  s += path(smooth([[-36, -52], [-4, -62], [24, -50], [10, -30], [-26, -30]]), '#bdb5a3', 3.5);
  s += path('M-8 -44 L14 -44 L16 -36 L-6 -36Z', '#3f6fb0', 2.5);
  s += path(smooth([[26, -66], [24, -100], [36, -122], [58, -124], [70, -108], [64, -86], [52, -70], [48, -62]]), C.teal, 4);
  s += path('M28 -68 Q42 -58 54 -66 L52 -74 Q40 -68 30 -76Z', C.white, 2.5);
  s += path('M66 -106 Q92 -106 96 -98 Q88 -90 64 -94Z', C.mustard, 3.5);
  s += circ(54, -108, 4.5, N) + circ(55.5, -109.5, 1.4, '#fff');
  for (const x of [-10, 14]) s += line(`M${x} -14 L${x} -2`, 4, C.mustard) + path(`M${x - 12} 0 L${x + 10} 0 L${x} -6Z`, C.mustard, 2.5);
  return s;
}
export const duck = (o = {}) => standee(duckBody(o), [-88, -130, 190, 134], o.base === undefined ? C.teal : o.base, o);

// People: two dots and a line for a face. Mom is blond.
function person({ skin, hair, hairBack, top, topDark, legs, shoes, extra = '', face = '', arms = '' }) {
  let s = '';
  if (hairBack) s += path(hairBack, hair, 4);
  s += path('M-30 -88 L-34 -6 L-14 -6 L-10 -70 L10 -70 L14 -6 L34 -6 L30 -88Z', legs, 4);
  s += path('M-36 -6 L-10 -6 L-8 4 L-40 4Z', shoes, 3.5) + path('M10 -6 L36 -6 L40 4 L8 4Z', shoes, 3.5);
  s += path(smooth([[-44, -170], [-20, -182], [20, -182], [44, -170], [46, -120], [40, -82], [-40, -82], [-46, -120]]), top, 4);
  s += arms;
  s += path('M-12 -186 L12 -186 L10 -176 L-10 -176Z', skin, 3);
  s += path(smooth(ellPts(0, -214, 30, 34, 20)), skin, 4);
  s += face;
  s += extra;
  return s;
}
const eyesSmile = (y = -214, dx = 11) => circ(-dx, y, 3.6, N) + circ(dx, y, 3.6, N) + line(`M-9 ${y + 16} Q0 ${y + 23} 9 ${y + 16}`, 3) + circ(-19, y + 10, 6, C.pink, 0, 'opacity=".75"') + circ(19, y + 10, 6, C.pink, 0, 'opacity=".75"');
export function momBody() {
  const HAIR = '#efc85c';
  const arms = path(limb([[-42, -166], [-58, -126], [-44, -92]], [20, 18, 16]), C.teal, 4) + circ(-42, -88, 9, C.skin, 3.5)
    + path(limb([[42, -166], [58, -126], [40, -100]], [20, 18, 16]), C.teal, 4) + circ(36, -100, 9, C.skin, 3.5);
  const top = path(smooth([[-44, -170], [-20, -182], [20, -182], [44, -170], [46, -120], [40, -82], [-40, -82], [-46, -120]]), C.teal, 4)
    + path('M-16 -180 L16 -180 L14 -84 L-14 -84Z', C.cream, 3) + [-150, -130, -110].map((y) => line(`M-14 ${y} L14 ${y}`, 3.5, C.mustard)).join('')
    + path('M-2 -182 L-16 -170 L-4 -164Z', C.white, 2.5) + path('M2 -182 L16 -170 L4 -164Z', C.white, 2.5);
  let s = person({ skin: C.skin, hair: HAIR, hairBack: smooth([[-36, -232], [-40, -196], [-34, -180], [34, -180], [40, -196], [36, -232]]), top: C.teal, legs: '#3c4a6e', shoes: C.tomatoD, arms,
    face: eyesSmile(-210, 11), extra: path(smooth([[-34, -206], [-38, -236], [-20, -252], [10, -254], [32, -244], [38, -220], [36, -200], [28, -222], [12, -228], [-6, -226], [-22, -224], [-30, -214]]), HAIR, 4) + line('M-14 -238 Q-4 -230 8 -240', 2.5, '#c99a32') + circ(-31, -198, 3.5, C.mustard, 2) + circ(31, -198, 3.5, C.mustard, 2) });
  s += top;   // over the plain top, so the stripes show
  s += path(limb([[-42, -166], [-58, -126], [-44, -92]], [20, 18, 16]), C.teal, 4) + circ(-42, -88, 9, C.skin, 3.5) + path(limb([[42, -166], [58, -126], [40, -100]], [20, 18, 16]), C.teal, 4) + circ(36, -100, 9, C.skin, 3.5);
  return s;
}
export const mom = (o = {}) => standee(momBody(o), [-64, -258, 128, 264], o.base || C.pink, o);

export function mattBody() {
  const HAIR = '#6b4a2a', JK = '#3f7f5a';
  const arms = path(limb([[-42, -166], [-56, -124], [-48, -92]], [22, 20, 18]), JK, 4) + circ(-48, -86, 9, C.skin, 3.5) + path(limb([[42, -166], [56, -124], [48, -92]], [22, 20, 18]), JK, 4) + circ(48, -86, 9, C.skin, 3.5);
  let s = person({ skin: C.skin, hair: HAIR, top: JK, legs: '#4d5a7a', shoes: '#3a3a44', arms, face: eyesSmile(-212, 11),
    extra: path(smooth([[-30, -218], [-32, -238], [-18, -252], [8, -254], [28, -246], [32, -226], [26, -230], [8, -236], [-12, -234], [-24, -228]]), HAIR, 4) + path(smooth(ellPts(-30, -212, 5, 8, 8)), C.skin, 3) + path(smooth(ellPts(30, -212, 5, 8, 8)), C.skin, 3) });
  s += path('M-22 -182 L0 -164 L22 -182 L14 -172 L0 -160 L-14 -172Z', '#a9a7a2', 3) + line('M0 -164 L0 -86', 3, '#173a26') + [-150, -122].map((y) => line(`M-38 ${y} L38 ${y + 2}`, 2.5, '#2d6046')).join('');
  return s;
}
export const matt = (o = {}) => standee(mattBody(o), [-66, -258, 132, 264], o.base || C.mustard, o);

// Carlos: runs the toy games. Carnival apron and a straw boater.
export function carlosBody(o = {}) {
  const HAIR = '#3b2a20', SH = '#2c3958';
  const chalk = o.point ? path(limb([[42, -166], [66, -184], [84, -206]], [20, 18, 16]), SH, 4) + circ(88, -210, 9, C.skinT, 3.5) + path('M90 -222 L98 -228 L102 -222 L94 -216Z', C.white, 2) : path(limb([[42, -166], [56, -124], [48, -92]], [20, 18, 16]), SH, 4) + circ(48, -86, 9, C.skinT, 3.5);
  const arms = path(limb([[-42, -166], [-56, -124], [-48, -92]], [20, 18, 16]), SH, 4) + circ(-48, -86, 9, C.skinT, 3.5) + chalk;
  let s = person({ skin: C.skinT, hair: HAIR, top: SH, legs: '#2b2f3f', shoes: '#f4f1ea', arms, face: circ(-11, -216, 3.6, N) + circ(11, -216, 3.6, N),
    extra: path('M-16 -202 Q0 -210 16 -202 Q12 -196 0 -199 Q-12 -196 -16 -202Z', HAIR, 2.5) + path('M-20 -198 Q-22 -184 0 -180 Q22 -184 20 -198 Q12 -188 0 -190 Q-12 -188 -20 -198Z', HAIR, 2.5) + line('M-8 -194 Q0 -190 8 -194', 2.5, '#fff')
      + path(smooth([[-30, -222], [-34, -244], [-18, -262], [12, -266], [30, -256], [32, -232], [26, -240], [10, -246], [-10, -244], [-24, -236]]), HAIR, 4) });
  // apron: red and cream carnival stripes
  let ap = ''; const xs = [-30, -18, -6, 6, 18];
  ap += path('M-30 -150 L30 -150 L34 -76 L-34 -76Z', C.cream, 3.5);
  for (const x of xs) if ((x / 12) % 2 === 0 || x === -30 || x === -6 || x === 18) ap += `<path d="M${x} -150 L${x + 12} -150 L${x + 13} -76 L${x - 1} -76Z" fill="${C.tomato}"/>`;
  ap += path('M-30 -150 L30 -150 L34 -76 L-34 -76Z', 'none', 3.5) + path('M-20 -118 L20 -118 L20 -98 L-20 -98Z', C.white, 3) + line('M-30 -150 L-24 -178 M30 -150 L24 -178', 3);
  s += ap;
  // boater hat, tipped
  s += `<g transform="rotate(-8 0 -250)">` + path('M-46 -244 Q0 -236 46 -244 Q40 -232 0 -230 Q-40 -232 -46 -244Z', C.mustardL, 3.5) + path('M-26 -246 L-24 -270 Q0 -276 24 -270 L26 -246Z', C.mustardL, 3.5) + path('M-25 -256 L25 -256 L25 -248 L-25 -248Z', C.tomato, 2.5) + `</g>`;
  return s;
}
export const carlos = (o = {}) => standee(carlosBody(o), [-70, -284, 180, 290], o.base || C.teal, o);

// ---------- props
export const treat = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-14 0 Q-4 -10 8 -4 L16 -10 L14 0 L16 10 L8 4 Q-4 10 -14 0Z', '#b8732f', 3)}${circ(-6, -1, 1.8, N)}</g>`;
export function dishSvg(n, max) {
  let s = `<svg viewBox="-80 -46 160 76" aria-hidden="true">`;
  const spots = [[-26, -14], [0, -20], [26, -14], [-13, -30], [13, -30]].slice(0, max);
  spots.forEach((p, i) => { s += `<g class="treat${i < n ? '' : ' gone'}" data-i="${i}">${treat(p[0], p[1], 1.25)}</g>`; });
  s += path('M-66 -6 Q-62 26 0 28 Q62 26 66 -6Z', C.teal, 4.5) + path('M-70 -8 L70 -8', 'none', 5) + `<text x="0" y="16" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="17" fill="${C.cream}">KIKI</text></svg>`;
  return s;
}
export const pawPath = 'M0 6 C-14 6 -18 18 -10 24 C-4 28 4 28 10 24 C18 18 14 6 0 6Z M-17 -4 a6.5 8 -15 1 0 1 0Z M-6 -12 a6.5 8.5 0 1 0 1 0Z M7 -12 a6.5 8.5 0 1 0 1 0Z M18 -3 a6.5 8 15 1 0 1 0Z';
export function pawStamp(kind = 'gold') {
  const col = kind === 'gold' ? C.mustard : N;
  const ring = kind === 'gold' ? '#b8860b' : N;
  return `<svg viewBox="-34 -34 68 68" aria-hidden="true"><circle r="29" fill="${kind === 'gold' ? '#fff3c4' : C.cream}" stroke="${ring}" stroke-width="4" stroke-dasharray="${kind === 'gold' ? '0' : '6 4'}"/><g transform="translate(0 -4)"><path d="M0 6 C-14 6 -18 18 -10 24 C-4 28 4 28 10 24 C18 18 14 6 0 6Z" fill="${col}" stroke="${ring}" stroke-width="2"/>${[[-16, -2, -15], [-6, -11, 0], [7, -11, 0], [17, -2, 15]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8" transform="rotate(${a} ${x} ${y})" fill="${col}" stroke="${ring}" stroke-width="2"/>`).join('')}</g></svg>`;
}
export const speaker = (on) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18 H16 L27 9 V39 L16 30 H8Z" fill="${C.cream}" stroke="${N}" stroke-width="3.5" stroke-linejoin="round"/>${on ? line('M32 17 Q37 24 32 31 M36 12 Q45 24 36 36', 3.5) : line('M33 18 L44 30 M44 18 L33 30', 3.5, C.tomatoD)}</svg>`;

// little square icons for the board, one per kind of puzzle
export function icon(kind) {
  const W = (inner) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
  switch (kind) {
    case 'riddle': return W(path('M8 6 H40 V42 H8Z', C.cream, 3) + `<text x="24" y="36" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="30" fill="${C.tomatoD}">?</text>`);
    case 'jumble': return W(['M4 14 H22 V32 H4Z', 'M26 14 H44 V32 H26Z'].map((d) => path(d, C.mustardL, 3)).join('') + `<text x="13" y="29" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="15" fill="${N}">K</text><text x="35" y="29" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="15" fill="${N}">I</text>`);
    case 'plinko': return W(path('M6 4 H42 V44 H6Z', C.cream, 3) + [[14, 14], [24, 14], [34, 14], [19, 22], [29, 22], [14, 30], [24, 30], [34, 30]].map(([x, y]) => circ(x, y, 2.6, N)).join('') + circ(24, 9, 4.5, C.tomato, 2) + line('M6 37 H42 M18 37 V44 M30 37 V44', 2.5));
    case 'mini': return W(path('M8 8 H40 V40 H8Z', C.white, 3) + line('M18.7 8 V40 M29.3 8 V40 M8 18.7 H40 M8 29.3 H40', 2) + path('M29.3 8 H40 V18.7 H29.3Z', N, 0) + path('M8 29.3 H18.7 V40 H8Z', N, 0));
    case 'maze': return W(path('M6 6 H42 V42 H6Z', C.tealL, 3) + line('M6 16 H32 M16 26 H42 M6 34 H30 M16 6 V16 M30 26 V34', 3.5) + circ(37, 38, 3.5, C.tomato));
    case 'hidden': return W(circ(20, 20, 12, C.white, 3.5) + line('M29 29 L41 41', 6) + line('M15 17 Q20 12 25 17', 2.5, C.tealL));
    case 'hoop': return W(path('M10 26 L38 26 L34 44 L14 44Z', C.mustardL, 3) + line('M12 33 H36 M14 39 H34', 2) + circ(26, 12, 7, C.tomato, 2.5) + line('M8 20 Q14 6 20 10', 2, N, 'stroke-dasharray="3 3"'));
    case 'big': return W(path('M6 6 H42 V42 H6Z', C.white, 3) + line('M15 6 V42 M24 6 V42 M33 6 V42 M6 15 H42 M6 24 H42 M6 33 H42', 1.6) + path('M33 6 H42 V15 H33Z M6 33 H15 V42 H6Z M24 24 H33 V33 H24Z', N, 0) + path('M26 30 L44 30 L44 46 L26 46Z', C.pink, 2.5) + line('M29 35 H40 M29 40 H37', 2));
    case 'fries': return W(path('M12 22 L36 22 L32 44 L16 44Z', C.tomato, 3) + [15, 20, 25, 30].map((x) => path(`M${x} 22 L${x + 1} 6 L${x + 5} 6 L${x + 5} 22Z`, C.mustard, 2)).join(''));
    case 'duck': return W(`<g transform="translate(24 40) scale(.3)">${duckBody()}</g>`);
    case 'radio': return W(path('M6 14 H42 V40 H6Z', C.tomato, 3) + circ(16, 27, 7, C.cream, 2.5) + path('M28 20 H38 V34 H28Z', C.cream, 2.5) + line('M12 14 L30 4', 2.5));
    case 'ticket': return W(path('M6 12 H42 V20 A4 4 0 0 0 42 28 V36 H6 V28 A4 4 0 0 0 6 20Z', C.mustardL, 3) + line('M16 14 V34', 2, N, 'stroke-dasharray="3 3"') + `<text x="29" y="29" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="11" fill="${N}">WIN</text>`);
    case 'lock': return W(path('M14 22 H34 V40 H14Z', C.cream, 3) + line('M18 22 V16 A6 6 0 0 1 30 16 V22', 3));
    default: return W(circ(24, 24, 14, C.cream, 3));
  }
}

// a halftone dot pattern, for pictures only (never text, grids or buttons)
export const halftone = (id, col, op = 0.35, size = 7) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.24}" fill="${col}" fill-opacity="${op}"/></pattern>`;

// Tux, asleep (for the Plinko cup and the maze)
export const tuxAsleep = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -70 140 100"><ellipse rx="44" ry="25" fill="${C.fur}" stroke="${N}" stroke-width="4"/><path d="M34 0 q26 -6 16 -28" stroke="${C.fur}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="-30" cy="-16" r="19" fill="${C.fur}" stroke="${N}" stroke-width="4"/><path d="M-43 -29 l4 -15 l9 11 M-23 -31 l4 -13 l7 11" fill="${C.fur}" stroke="${N}" stroke-width="3"/><path d="M-38 -17 q3 3 7 0 M-27 -17 q3 3 7 0" stroke="${C.cream}" stroke-width="2.5" fill="none"/><path d="M-36 -2 L-24 -2 L-30 6Z" fill="${C.tomato}" stroke="${N}" stroke-width="2"/><text x="4" y="-30" font-family="Georgia,serif" font-weight="bold" font-size="26" fill="${N}">z</text><text x="20" y="-48" font-family="Georgia,serif" font-weight="bold" font-size="20" fill="${N}">z</text></svg>`;
