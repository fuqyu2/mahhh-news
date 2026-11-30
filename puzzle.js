// The jigsaw on the beach: 24 real pieces (6 x 4) cut from puzzle.jpg, dragged with a finger.
// Pieces lift and follow with easing, settle with a little wobble, and snap home with a light magnetic pull.
// Progress is saved in this browser (localStorage) after every placed piece.
(function (G) {
  const COLS = 6, ROWS = 4, KEY = 'puz-ninja-v4', SRC = 'puzzle.jpg?v4';
  let root, stage, img, pieces = [], board = null, drag = null, raf = 0, built = false, toastT = 0;
  const store = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }, set: (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } } };
  const rnd = (a, b) => a + Math.random() * (b - a), ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // edges: 0 flat, 1 tab out, -1 tab in; shared between neighbours so pieces interlock
  function cuts() {
    const h = [], v = [];
    for (let r = 0; r < ROWS - 1; r++) { h.push([]); for (let c = 0; c < COLS; c++) h[r].push(Math.random() < 0.5 ? 1 : -1); }
    for (let r = 0; r < ROWS; r++) { v.push([]); for (let c = 0; c < COLS - 1; c++) v[r].push(Math.random() < 0.5 ? 1 : -1); }
    return { h, v };
  }
  function edge(ctx, x0, y0, x1, y1, t) {   // one side of a piece, with a classic rounded tab
    if (!t) { ctx.lineTo(x1, y1); return; }
    const dx = x1 - x0, dy = y1 - y0, nx = -dy * t, ny = dx * t, P = (u, w) => [x0 + dx * u + nx * w, y0 + dy * u + ny * w];
    const pts = [[0.36, 0], [0.38, 0.06], [0.33, 0.2], [0.5, 0.27], [0.67, 0.2], [0.62, 0.06], [0.64, 0]];
    ctx.lineTo(...P(...pts[0]));
    ctx.bezierCurveTo(...P(0.4, 0.04), ...P(0.29, 0.13), ...P(0.33, 0.2));
    ctx.bezierCurveTo(...P(0.37, 0.3), ...P(0.63, 0.3), ...P(0.67, 0.2));
    ctx.bezierCurveTo(...P(0.71, 0.13), ...P(0.6, 0.04), ...P(0.64, 0));
    ctx.lineTo(x1, y1);
  }
  function shapePath(ctx, w, h, pad, e) {   // e: [top, right, bottom, left]
    ctx.beginPath(); ctx.moveTo(pad, pad);
    edge(ctx, pad, pad, pad + w, pad, e[0]); edge(ctx, pad + w, pad, pad + w, pad + h, e[1]);
    edge(ctx, pad + w, pad + h, pad, pad + h, e[2]); edge(ctx, pad, pad + h, pad, pad, e[3]); ctx.closePath();
  }

  function layoutBoard() {
    const W = stage.clientWidth, H = stage.clientHeight, ar = img.naturalWidth / img.naturalHeight, land = W > H;
    let bw = land ? Math.min(W * 0.56, (H - 60) * ar) : Math.min(W - 24, (H * 0.5) * ar), bh = bw / ar;
    const bx = land ? (W - bw) / 2 : (W - bw) / 2, by = land ? (H - bh) / 2 + 10 : 70;
    board = { x: bx, y: by, w: bw, h: bh, pw: bw / COLS, ph: bh / ROWS };
    const fr = root.querySelector('#puzFrame'); Object.assign(fr.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
  }
  let slots = null, LS = 0.7;
  function makeSlots() {   // loose pieces laid out in tidy rows in the margins: none buried, all on screen
    const W = stage.clientWidth, H = stage.clientHeight, b = board, land = W > H, regions = [];
    if (land) { regions.push([8, 70, b.x - 8, H - 8]); regions.push([b.x + b.w + 8, 172, W - 8, H - 8]); }
    else regions.push([8, b.y + b.h + 14, W - 8, H - 8]);
    for (const k of [0.74, 0.68, 0.62, 0.56, 0.5]) {   // k: how small the loose pieces sit; each gets its tabs' worth of room
      LS = k; const out = [], sx = b.pw * k * 1.32, sy = b.ph * k * 1.32;
      for (const [x0, y0, x1, y1] of regions) {
        const nc = Math.floor((x1 - x0) / sx), nr = Math.floor((y1 - y0) / sy); if (nc < 1 || nr < 1) continue;
        const ox = x0 + (x1 - x0 - nc * sx) / 2 + sx / 2, oy = y0 + (y1 - y0 - nr * sy) / 2 + sy / 2;
        for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) out.push([ox + c * sx, oy + r * sy]);   // piece centres
      }
      if (out.length >= ROWS * COLS) { for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
    }
    return null;
  }
  function scatterSpot(i) {   // a home in the margins around the board (top-left of the piece canvas, so minus its padding)
    if (!slots) slots = makeSlots();
    const pad = Math.ceil(Math.max(board.pw, board.ph) * 0.3);
    if (slots && slots[i]) return [slots[i][0] - board.pw / 2 - pad, slots[i][1] - board.ph / 2 - pad];
    const W = stage.clientWidth, H = stage.clientHeight, b = board, m = b.pw * 0.25;
    return [rnd(m, W - b.pw * 1.5), rnd(Math.min(b.y + b.h + m, H - b.ph * 1.5), H - b.ph * 1.5)];
  }

  function build() {
    stage.querySelectorAll('.pz').forEach((n) => n.remove());
    layoutBoard(); slots = makeSlots();
    const saved = store.get(), cut = (saved && saved.cut) || cuts(), b = board, pad = Math.ceil(Math.max(b.pw, b.ph) * 0.3);
    const sx = img.naturalWidth / b.w, sy = img.naturalHeight / b.h;
    pieces = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, e = [r ? -cut.h[r - 1][c] : 0, c < COLS - 1 ? cut.v[r][c] : 0, r < ROWS - 1 ? cut.h[r][c] : 0, c ? -cut.v[r][c - 1] : 0];
      const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), cw = b.pw + pad * 2, ch = b.ph + pad * 2;
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.className = 'pz'; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      const g = cv.getContext('2d'); g.scale(dpr, dpr);
      g.save(); shapePath(g, b.pw, b.ph, pad, e); g.clip();
      g.drawImage(img, (c * b.pw - pad) * sx, (r * b.ph - pad) * sy, cw * sx, ch * sy, 0, 0, cw, ch); g.restore();
      shapePath(g, b.pw, b.ph, pad, e); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke(); g.lineWidth = 0.8; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke();
      const home = [b.x + c * b.pw - pad, b.y + r * b.ph - pad], done = !!(saved && saved.done && saved.done[i]);
      const at = done ? home.slice() : (saved && saved.lay === 2 && saved.pos && saved.pos[i]) ? [saved.pos[i][0] * stage.clientWidth, saved.pos[i][1] * stage.clientHeight] : scatterSpot(i);
      const p = { i, el: cv, home, x: at[0], y: at[1], tx: at[0], ty: at[1], s: done ? 1 : LS, ts: done ? 1 : LS, rot: 0, trot: 0, done, z: done ? 1 : 10 + i, pad, wob: 0 };
      p.trot = p.done ? 0 : p.rot;
      cv.addEventListener('pointerdown', (ev) => grab(ev, p));
      stage.appendChild(cv); pieces.push(p); place(p);
    }
    store.set(Object.assign(saved || {}, { cut }));
    built = true; count();
  }
  function place(p) { p.el.style.transform = `translate3d(${p.x}px,${p.y}px,0) rotate(${p.rot}rad) scale(${p.s})`; p.el.style.zIndex = p.z; p.el.classList.toggle('lift', p.s > 1.01); p.el.classList.toggle('home', p.done); }

  function grab(ev, p) {
    if (p.done || drag) return; ev.preventDefault();
    try { p.el.setPointerCapture(ev.pointerId); } catch (e) { }
    const top = Math.max(...pieces.map((q) => q.z)); p.z = top + 1;
    drag = { p, id: ev.pointerId, ox: ev.clientX - p.x, oy: ev.clientY - p.y };
    p.ts = 1.08; p.trot = 0; tick();
  }
  function move(ev) {
    if (!drag || ev.pointerId !== drag.id) return; ev.preventDefault();
    const p = drag.p; p.tx = ev.clientX - drag.ox; p.ty = ev.clientY - drag.oy;
    const d = Math.hypot(p.tx - p.home[0], p.ty - p.home[1]), pull = Math.max(0, 1 - d / (board.pw * 0.55));   // light magnetism near home
    p.tx += (p.home[0] - p.tx) * pull * 0.35; p.ty += (p.home[1] - p.ty) * pull * 0.35; tick();
  }
  function drop(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const p = drag.p; drag = null; p.ts = LS;
    if (Math.hypot(p.tx - p.home[0], p.ty - p.home[1]) < board.pw * 0.34) {   // close enough: it clicks into place
      p.done = true; p.ts = 1; p.tx = p.home[0]; p.ty = p.home[1]; p.trot = 0; p.z = 1; p.wob = 1;
      try { G.SFX && G.SFX.step('brick', 0.8); } catch (e) { }
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
    } else { p.trot = rnd(-0.05, 0.05); p.wob = 0.6; }
    save(); tick();
    if (pieces.every((q) => q.done)) setTimeout(finish, 450);
  }
  function tick() { if (!raf) raf = requestAnimationFrame(step); }
  function step() {
    raf = 0; let busy = false;
    for (const p of pieces) {
      const k = drag && drag.p === p ? 0.45 : 0.2;   // eased follow, a little looser when let go
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.s += (p.ts - p.s) * 0.25;
      if (p.wob > 0.01) { p.wob *= 0.86; p.rot = p.trot + Math.sin(performance.now() / 45) * 0.04 * p.wob; } else { p.rot += (p.trot - p.rot) * 0.2; p.wob = 0; }
      if (Math.abs(p.tx - p.x) > 0.3 || Math.abs(p.ty - p.y) > 0.3 || Math.abs(p.ts - p.s) > 0.003 || p.wob || Math.abs(p.trot - p.rot) > 0.002) busy = true; else { p.x = p.tx; p.y = p.ty; }
      place(p);
    }
    if (busy) tick();
  }

  function save() {
    const W = stage.clientWidth, H = stage.clientHeight, s = store.get() || {};
    s.lay = 2; s.done = pieces.map((p) => p.done); s.pos = pieces.map((p) => [p.tx / W, p.ty / H]); store.set(s);
    toast('Progress saved ✓'); count();
  }
  function toast(msg, ms = 1500) { const t = root.querySelector('#puzToast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
  function count() { const n = pieces.filter((p) => p.done).length; root.querySelector('#puzCount').textContent = `${n} of ${pieces.length} pieces`; }
  function finish() {
    const f = root.querySelector('#puzDone'); f.classList.add('on'); try { G.SFX && G.SFX.horn && G.SFX.horn(); } catch (e) { }
    const c = root.querySelector('#puzConf'); c.innerHTML = ''; const cols = ['#ff5a6e', '#ffd84a', '#5ad1ff', '#b98cff', '#ffffff', '#7ce38b'];
    for (let i = 0; i < 90; i++) { const d = document.createElement('i'); d.style.left = rnd(0, 100) + '%'; d.style.background = cols[i % cols.length]; d.style.animationDelay = rnd(0, 0.8) + 's'; d.style.animationDuration = rnd(1.8, 3.2) + 's'; c.appendChild(d); }
  }

  G.PUZZLE = {
    open(r) {
      root = r; stage = r.querySelector('#puzStage');
      const go = () => { const s = store.get(); if (!built) build(); else { layoutBoard(); } if (s && s.done && s.done.some(Boolean) && !s.done.every(Boolean)) toast('Welcome back! Your puzzle is right where you left it.', 3200); if (s && s.done && s.done.every(Boolean)) root.querySelector('#puzDone').classList.add('on'); };
      if (!img) { img = new Image(); img.onload = go; img.src = SRC; root.querySelector('#puzGuide').src = SRC; } else go();
      if (!G.PUZZLE.wired) { G.PUZZLE.wired = 1; window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
        window.addEventListener('resize', () => { if (root && root.classList.contains('on') && img && img.complete) { built = false; build(); } }); }
    },
    reset() { try { localStorage.removeItem(KEY); } catch (e) { } built = false; root.querySelector('#puzDone').classList.remove('on'); build(); },
  };
})(window);
