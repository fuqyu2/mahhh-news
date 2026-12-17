// Maze: Kiki walks by herself to the next fork, then big arrows ask which way. A dead end costs a
// treat and walks her back to the fork. Empty dish = back to the couch.
import { h, onTap, wait } from '../input.js?v=1';
import * as A from '../art.js?v=1';

const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const ARROW = { up: 'M30 6 L54 34 H40 V56 H20 V34 H6Z', down: 'M30 54 L54 26 H40 V4 H20 V26 H6Z', left: 'M6 30 L34 6 V20 H56 V40 H34 V54Z', right: 'M54 30 L26 6 V20 H4 V40 H26 V54Z' };

export function analyse(map) {   // also used by tools/validate.mjs
  const R = map.length, Cn = map[0].length; let S, G;
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) { if (map[r][c] === 'S') S = [r, c]; if (map[r][c] === 'G') G = [r, c]; }
  const open = (r, c) => r >= 0 && c >= 0 && r < R && c < Cn && map[r][c] !== '#';
  const nbrs = (r, c) => Object.entries(DIRS).filter(([, [a, b]]) => open(r + a, c + b)).map(([d, [a, b]]) => ({ d, r: r + a, c: c + b }));
  // distance to the goal from every cell
  const dist = {}; const q = [G]; dist[G] = 0;
  while (q.length) { const [r, c] = q.shift(); for (const n of nbrs(r, c)) if (dist[[n.r, n.c]] === undefined) { dist[[n.r, n.c]] = dist[[r, c]] + 1; q.push([n.r, n.c]); } }
  return { R, C: Cn, S, G, open, nbrs, dist, solvable: dist[S] !== undefined };
}

export function mount(body, sq, ctx) {
  const M = analyse(sq.map);
  const U = 100;
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : null;
  const fresh = () => ({ v: 1, pos: M.S, prev: null, tried: {} });
  if (!p) p = fresh();
  let busy = false, destroyed = false, arrows = [];

  // ---------- drawing
  let svg = `<svg viewBox="0 0 ${M.C * U} ${M.R * U}" class="maze-svg" aria-hidden="true"><defs>${A.halftone('mzdots', A.C.navy, 0.18, 14)}</defs>`;
  svg += `<rect width="${M.C * U}" height="${M.R * U}" fill="${A.C.cream}"/>`;
  for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) if (!M.open(r, c)) svg += `<rect x="${c * U}" y="${r * U}" width="${U + 0.5}" height="${U + 0.5}" fill="${A.C.teal}"/><rect x="${c * U}" y="${r * U}" width="${U + 0.5}" height="${U + 0.5}" fill="url(#mzdots)"/>`;
  let edges = '';
  for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) if (M.open(r, c)) {
    if (!M.open(r - 1, c)) edges += `M${c * U} ${r * U}H${(c + 1) * U}`;
    if (!M.open(r + 1, c)) edges += `M${c * U} ${(r + 1) * U}H${(c + 1) * U}`;
    if (!M.open(r, c - 1)) edges += `M${c * U} ${r * U}V${(r + 1) * U}`;
    if (!M.open(r, c + 1)) edges += `M${(c + 1) * U} ${r * U}V${(r + 1) * U}`;
  }
  svg += `<path d="${edges}" stroke="${A.C.navy}" stroke-width="7" stroke-linecap="square" fill="none"/>`;
  svg += `<rect x="3" y="3" width="${M.C * U - 6}" height="${M.R * U - 6}" fill="none" stroke="${A.C.navy}" stroke-width="7"/>`;
  // the couch at the start
  const [sr, sc] = M.S;
  svg += `<g transform="translate(${sc * U + 50} ${sr * U + 78})"><path d="M-44 -30 h88 v34 h-88z" fill="${A.C.tomato}" stroke="${A.C.navy}" stroke-width="5"/><path d="M-48 -44 h18 v52 h-18z M30 -44 h18 v52 h-18z" fill="${A.C.tomatoD}" stroke="${A.C.navy}" stroke-width="5"/><path d="M-30 -56 h60 v26 h-60z" fill="${A.C.tomato}" stroke="${A.C.navy}" stroke-width="5"/></g>`;
  // the dish, and the X
  const [gr, gc] = M.G;
  svg += `<g transform="translate(${gc * U + 50} ${gr * U + 62}) scale(.62)">${A.dishSvg(3, 3).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`;
  svg += `<g transform="translate(${gc * U + 50} ${gr * U + 18})"><rect x="-16" y="-16" width="32" height="32" rx="5" fill="${A.C.mustardL}" stroke="${A.C.navy}" stroke-width="4"/><text y="10" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="28" fill="${A.C.navy}">${sq.letter || 'X'}</text></g>`;
  // Tux asleep in a dead end
  if (sq.tuxAt) { const [tr, tc] = sq.tuxAt; svg += `<g transform="translate(${tc * U + 50} ${tr * U + 70})"><ellipse rx="38" ry="22" fill="${A.C.fur}" stroke="${A.C.navy}" stroke-width="4"/><path d="M28 0 q22 -6 14 -24" stroke="${A.C.fur}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-26" cy="-14" r="17" fill="${A.C.fur}" stroke="${A.C.navy}" stroke-width="4"/><path d="M-38 -26 l4 -14 l8 10 M-20 -28 l4 -12 l6 10" fill="${A.C.fur}" stroke="${A.C.navy}" stroke-width="3"/><path d="M-33 -15 q3 2 6 0 M-23 -15 q3 2 6 0" stroke="${A.C.cream}" stroke-width="2.5" fill="none"/><text x="2" y="-30" font-family="Georgia,serif" font-weight="bold" font-size="26" fill="${A.C.navy}">z</text><text x="16" y="-46" font-family="Georgia,serif" font-weight="bold" font-size="20" fill="${A.C.navy}">z</text></g>`; }
  svg += '</svg>';

  const board = h('div', { class: 'maze-board', style: `aspect-ratio:${M.C}/${M.R}` });
  board.innerHTML = svg;
  const kiki = h('div', { class: 'maze-kiki', html: A.mitzy({ base: null }) });
  board.append(kiki);
  const caption = h('div', { class: 'maze-caption', text: sq.intro });
  const holder = h('div', { class: 'maze-holder' }, board);
  body.append(h('div', { class: 'maze-wrap' }, caption, holder));
  const ro = new ResizeObserver(fit); ro.observe(holder);
  function fit() { const w = holder.clientWidth, hh = holder.clientHeight; if (!w || !hh) return; const s = Math.min(w / M.C, hh / M.R); board.style.width = Math.floor(s * M.C) + 'px'; board.style.height = Math.floor(s * M.R) + 'px'; }

  const pct = (r, c) => [((c + 0.5) / M.C) * 100, ((r + 0.5) / M.R) * 100];
  function putKiki([r, c], ms = 0) {
    kiki.style.transitionDuration = ms + 'ms';
    const [x, y] = pct(r, c); kiki.style.left = x + '%'; kiki.style.top = y + '%';
  }
  putKiki(p.pos);

  const key = ([r, c]) => r + ',' + c;
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  const options = (pos, prev) => M.nbrs(pos[0], pos[1]).filter((n) => !same([n.r, n.c], prev) && !(p.tried[key(pos)] || []).includes(n.d));
  const best = (pos, opts) => opts.reduce((a, b) => (M.dist[[a.r, a.c]] <= M.dist[[b.r, b.c]] ? a : b));

  async function step(to, ms) { putKiki(to, ms); await wait(ms + 20); if (destroyed) throw new Error('gone'); }

  // walk from pos in direction d until a fork, a dead end or the dish
  async function walk(d) {
    busy = true; clearArrows();
    const start = p.pos; const route = [p.pos];
    let prev = p.pos, cur = [p.pos[0] + DIRS[d][0], p.pos[1] + DIRS[d][1]];
    const ms = ctx.tune.maze.walkMsPerCell;
    for (;;) {
      route.push(cur); await step(cur, ms); ctx.sfx.tick();
      if (same(cur, M.G)) { p.pos = cur; p.prev = prev; save(); await win(); return; }
      const opts = M.nbrs(cur[0], cur[1]).filter((n) => !same([n.r, n.c], prev));
      if (opts.length === 1) { prev = cur; cur = [opts[0].r, opts[0].c]; continue; }
      if (opts.length === 0) {   // dead end
        (p.tried[key(start)] ||= []).push(d); p.pos = start; save();
        kiki.animate([{ transform: 'translate(-50%,-80%) rotate(0)' }, { transform: 'translate(-50%,-80%) rotate(-8deg)' }, { transform: 'translate(-50%,-80%) rotate(8deg)' }, { transform: 'translate(-50%,-80%) rotate(0)' }], { duration: 500 });
        await wait(300);
        const res = await ctx.wrong(kiki, { text: 'Kiki is back on the couch. Same maze, fresh start.' });
        if (res === 'reset') { p = fresh(); save(); putKiki(p.pos, 0); busy = false; await atCell(); return; }
        for (let i = route.length - 2; i >= 0; i--) await step(route[i], ms * 0.6);
        busy = false; await atCell(); return;
      }
      // a fork
      p.pos = cur; p.prev = prev; save(); busy = false; await atCell(); return;
    }
  }

  async function atCell() {
    const opts = options(p.pos, p.prev);
    if (same(p.pos, M.S) && !p.prev && opts.length === 1) { await walk(opts[0].d); return; }
    showArrows(opts);
  }
  function clearArrows() { arrows.forEach((a) => a.remove()); arrows = []; }
  function showArrows(opts) {
    clearArrows();
    const good = opts.length ? best(p.pos, opts) : null;
    for (const o of opts) {
      const [x, y] = pct(o.r, o.c);
      const b = h('button', { class: 'maze-arrow', type: 'button', 'aria-label': 'Go ' + o.d, style: `left:${x}%;top:${y}%;width:${100 / M.C * 1.05}%;height:${100 / M.R * 1.05}%` });
      b.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="${ARROW[o.d]}" fill="${A.C.tomato}" stroke="${A.C.navy}" stroke-width="4" stroke-linejoin="round"/></svg>`;
      if (ctx.mercy() && o === good) b.classList.add('paw');
      b.dataset.d = o.d; b.dataset.good = o === good ? '1' : '';
      onTap(b, () => { if (!busy) { ctx.clearBubble(); walk(o.d); } });
      board.append(b); arrows.push(b);
    }
  }

  async function win() {
    clearArrows(); ctx.sfx.thump();
    kiki.animate([{ transform: 'translate(-50%,-80%)' }, { transform: 'translate(-50%,-100%)' }, { transform: 'translate(-50%,-80%)' }], { duration: 500, iterations: 2 });
    await wait(1000);
    ctx.solved({ message: 'Kiki made it to her dish. X marks the spot!' });
  }
  function save() { ctx.save(p); }

  setTimeout(() => { fit(); atCell(); }, 60);

  return {
    destroy() { destroyed = true; ro.disconnect(); },
    hintKey: () => key(p.pos),
    hint(tier) {
      if (busy) return { text: 'Let her finish walking first.' };
      if (tier === 1) return { text: 'Her dish is down in the bottom corner. Pick the arrow that heads toward it.' };
      if (tier === 2) return { text: 'Not every way that looks close gets there. The long way round is sometimes right.' };
      const g = arrows.find((a) => a.dataset.good); if (g) { g.classList.add('paw'); g.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.25)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 500, iterations: 3 }); }
      return { text: 'This way! Follow the paw prints.' };
    },
    demo: () => ({ text: 'Kiki walks by herself. When the path splits, tap the arrow for the way she should go.', el: () => arrows[0] }),
    async solve() {
      busy = true; clearArrows(); p = fresh(); putKiki(p.pos, 0);
      // walk the shortest route
      let cur = M.S;
      while (!same(cur, M.G)) { const n = M.nbrs(cur[0], cur[1]).reduce((a, b) => (M.dist[[a.r, a.c]] <= M.dist[[b.r, b.c]] ? a : b)); cur = [n.r, n.c]; await step(cur, 70); }
      p.pos = cur; save(); await win();
    },
  };
}
