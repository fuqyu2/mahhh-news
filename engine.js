// Living drawing engine. Pure canvas logic: make(w,h) supplies canvases, sfx(name) plays sounds.
(function (G) {
  const A = (typeof module !== 'undefined') ? require('./art.js') : G.ART;
  const { W, H, PARTS, PAPER, INK } = A;
  const HZ = 470, SA = [540, 492], SB = [1600, 720];
  const SL = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), SD = [(SB[0] - SA[0]) / SL, (SB[1] - SA[1]) / SL], SN = [-SD[1], SD[0]];
  const NB = 30, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const BOTTOM = { mom: 1, matt: 1, carlos: 1, kiki: 1, tux: 1, floofy: 1, spidey: 1, gull: 1, castle: 1 };
  const CH = { carlosL: ['carlos', 1201, 788], carlosR: ['carlos', 1229, 788], momHead: ['mom', 850, 712], mattArm: ['matt', 624, 794], kikiTail: ['kiki', 813, 930], kikiHead: ['kiki', 850, 835], tuxTail: ['tux', 332, 1085], tuxHead: ['tux', 300, 1002], floofyTail: ['floofy', 1359, 1115], floofyHead: ['floofy', 1390, 1034], spideyTail: ['spidey', 1456, 961], spideyHead: ['spidey', 1480, 899], tower: ['castle', 420, 910] };
  const CRAY = ['#d8453a', '#f6c95a', '#2a7f86', '#f08a2c', '#3f78b5', '#e9836f', '#ffffff'];

  function Engine(make, opt = {}) {
    const E = this; E.sfx = opt.sfx || (() => { }); E.banners = opt.banners || []; E.onOpenPaper = opt.onOpenPaper || (() => { }); E.onFinale = opt.onFinale || (() => { });
    E.calm = !!opt.calm; E.make = make; E.found = {}; E.lastTouch = 0; E.hintOn = null; E.hintN = 0; E.pointAt = null;
    E.t = 0; E.s = {}; E.tw = []; E.fx = []; E.rockets = []; E.ptr = null; E.mode = null;
    E.night = 0; E.isNight = false; E.fwCount = 0; E.finaleDone = false;
    E.wave = null; E.nextWave = 1e9; E.raid = null; E.nextRaid = 1e9; E.planeOn = null; E.nextPlane = 1e9; E.cloudOn = null; E.nextCloud = 1e9; E.rain = 0; E.rainbow = 0; E.nextHum = 1e9; E.bannerI = 0; E.volley = null; E.allAwake = false;
    E.wall = new Array(NB).fill(0);
    // ---- build sprites
    const sc = [make(W, H), make(W, H), make(W, H)], small = make(200, 150), sx = small.getContext('2d');
    for (const id of PARTS) {
      const cx = sc.map((c) => { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); return x; });
      A.drawPart(id, cx[0], cx[1], cx[2]);
      sx.clearRect(0, 0, 200, 150); sx.drawImage(sc[0], 0, 0, 200, 150); sx.drawImage(sc[1], 0, 0, 200, 150);
      const d = sx.getImageData(0, 0, 200, 150).data; let x0 = 200, y0 = 150, x1 = -1, y1 = -1;
      for (let y = 0; y < 150; y++) for (let x = 0; x < 200; x++) if (d[(y * 200 + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const bx = clamp(x0 * 8 - 14, 0, W), by = clamp(y0 * 8 - 14, 0, H), bw = clamp((x1 + 1) * 8 + 14, 0, W) - bx, bh = clamp((y1 + 1) * 8 + 14, 0, H) - by;
      const crop = (src) => { const c = make(bw, bh); c.getContext('2d').drawImage(src, bx, by, bw, bh, 0, 0, bw, bh); return c; };
      const sp = { id, x: bx, y: by, w: bw, h: bh, C: crop(sc[0]), K: crop(sc[1]), P: crop(sc[2]), V: make(bw, bh), M: make(bw, bh), awake: false, ox: 0, oy: 0, rot: 0, sx: 1, sy: 1, sc: 1, vis: true, alpha: 1, pop: 0, ph: Math.random() * 6 };
      A.setSeed(bx * 7 + by); const area = bw * bh / (W * H);
      A.tooth(sp.C.getContext('2d'), Math.round(80000 * area), 0.5, bw, bh); A.tooth(sp.K.getContext('2d'), Math.round(30000 * area), 0.5, bw, bh);
      // coverage grid from the colour layer
      const gw = Math.max(3, Math.min(14, Math.round(bw / 46))), gh = Math.max(3, Math.min(14, Math.round(bh / 46)));
      const g = make(gw, gh), gx = g.getContext('2d'); gx.drawImage(sp.C, 0, 0, gw, gh); const gd = gx.getImageData(0, 0, gw, gh).data;
      sp.gw = gw; sp.gh = gh; sp.cell = []; sp.tot = 0; sp.seen = 0;
      for (let i = 0; i < gw * gh; i++) { const on = gd[i * 4 + 3] > 50; sp.cell.push(on ? 1 : 0); if (on) sp.tot++; }
      if (CH[id]) { sp.parent = CH[id][0]; sp.px = CH[id][1] - bx; sp.py = CH[id][2] - by; }
      E.s[id] = sp;
    }
    E.s.cloud.vis = false; E.s.plane.vis = false; for (const k of ['keys', 'drums', 'guitar']) { E.s[k].vis = false; E.s[k].awake = true; }
    E.songLen = opt.songLen || 60; E.bandOn = null;
    E.order = ['sky', '#dusk', 'sun', 'cloud', 'plane', 'sea', 'sand', '#sand', 'boardwalk', 'castle', 'tower', 'ball', 'umbrella', 'carlosL', 'carlosR', 'carlos', 'dough', 'gull', 'mom', 'momHead', 'matt', 'mattArm', 'kikiTail', 'kiki', 'kikiHead', 'paper', '#hole', 'tuxTail', 'tux', 'tuxHead', 'floofyTail', 'floofy', 'floofyHead', 'spideyTail', 'spidey', 'spideyHead', 'keys', 'drums', 'guitar'];
    E.colorable = PARTS.filter((p) => !['cloud', 'plane', 'keys', 'drums', 'guitar'].includes(p)); E.base = E.colorable.filter((p) => !CH[p]);
    E.kids = {}; for (const k in CH) (E.kids[CH[k][0]] = E.kids[CH[k][0]] || []).push(k);
    E.intro = { t0: 0.9 }; E.ghost = null; E.touched = false; E.lookUp = 0; E.mattWave = 0; E.arc = 1e9; E.autoFw = 0; E.hole = null; E.glare = 30;
    E.paperC = make(W, H); A.setSeed(3); A.paper(E.paperC.getContext('2d'));
    E.D = make(W, H); E.Dx = E.D.getContext('2d');
    E.sunHome = [E.s.sun.x, E.s.sun.y]; E.ballHome = [E.s.ball.x, E.s.ball.y];
  }
  const P = Engine.prototype;
  P.tween = function (o, k, to, dur, done, delay = 0) { this.tw.push({ o, k, from: null, to, t0: this.t + delay, dur, done }); };
  P.wake = function (sp, quiet) {
    if (sp.awake) return; sp.awake = true; const v = sp.V.getContext('2d'); v.clearRect(0, 0, sp.w, sp.h); v.drawImage(sp.C, 0, 0); sp.pop = this.t;
    if (!quiet) this.sfx(sp.id === 'kiki' ? 'purr' : sp.id === 'gull' ? 'gull' : 'pop');
    const E = this, t = E.t; for (const k of (E.kids[sp.id] || [])) E.wake(E.s[k], true); if (sp.parent) return;
    if (sp.id === 'sand' || sp.id === 'sea') { if (E.s.sand.awake && E.s.sea.awake) E.nextWave = t + 9; }
    if (sp.id === 'gull' || sp.id === 'carlos' || sp.id === 'dough') { if (E.s.gull.awake && E.s.carlos.awake && E.s.dough.awake) E.nextRaid = t + 14; }
    if (sp.id === 'sky') { E.nextPlane = t + 6; E.nextCloud = t + 22; }
    if (sp.id === 'mom' || sp.id === 'kiki') { if (E.s.mom.awake && E.s.kiki.awake) E.nextHum = t + 3; }
    if (!E.allAwake && E.base.every((id) => E.s[id].awake)) { E.allAwake = true; E.arc = t; E.nextPlane = t + 6; E.nextRaid = t + 30; E.nextCloud = t + 60; E.nextWave = t + 85; E.mattWave = t; if (!quiet) E.sfx('victory'); for (let i = 0; i < 40; i++) E.fx.push({ k: 'conf', x: Math.random() * W, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, c: CRAY[i % 6], t0: t, life: 6, r: Math.random() * 6 }); }
  };
  P.wakeAll = function () { this.touched = true; this.intro = null; this.ghost = null; for (const id of this.base) this.wake(this.s[id], true); };
  // ---- colouring
  P.rub = function (x0, y0, x1, y1) {
    let hit = false;
    for (const id of this.colorable) {
      const sp = this.s[id]; if (sp.awake || !sp.vis) continue; const lx = x1 - sp.x, ly = y1 - sp.y; if (lx < -40 || ly < -40 || lx > sp.w + 40 || ly > sp.h + 40) continue;
      hit = true; const m = sp.M.getContext('2d'); m.lineCap = 'round'; m.strokeStyle = '#000';
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      for (let i = -4; i <= 4; i++) { const o = i * 8.5 + (Math.random() - 0.5) * 7; if (Math.random() < 0.12) continue; m.globalAlpha = 0.4 + Math.random() * 0.5; m.lineWidth = 5 + Math.random() * 8; m.beginPath(); m.moveTo(x0 - sp.x + nx * o, y0 - sp.y + ny * o); m.lineTo(lx + nx * o, ly + ny * o); m.stroke(); }
      const v = sp.V.getContext('2d'); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, sp.w, sp.h); v.drawImage(sp.C, 0, 0); v.globalCompositeOperation = 'destination-in'; v.drawImage(sp.M, 0, 0); v.globalCompositeOperation = 'source-over';
      const steps = Math.ceil(L / 20) + 1;
      for (let s = 0; s <= steps; s++) for (const [ax, ay] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]]) { const px = x0 + dx * s / steps + ax - sp.x, py = y0 + dy * s / steps + ay - sp.y; const gx = Math.floor(px / sp.w * sp.gw), gy = Math.floor(py / sp.h * sp.gh); if (gx < 0 || gy < 0 || gx >= sp.gw || gy >= sp.gh) continue; const i = gy * sp.gw + gx; if (sp.cell[i] === 1) { sp.cell[i] = 2; sp.seen++; } }
      if (sp.seen / sp.tot >= 0.33) this.wake(sp);
    }
    return hit;
  };
  P.hit = function (id, x, y, pad = 0) { const sp = this.s[id]; if (!sp.vis) return false; const cx = sp.x + sp.ox, cy = sp.y + sp.oy; return x > cx - pad && y > cy - pad && x < cx + sp.w + pad && y < cy + sp.h + pad; };
  const shoreDist = (x, y) => (x - SA[0]) * SN[0] + (y - SA[1]) * SN[1], shoreU = (x, y) => ((x - SA[0]) * SD[0] + (y - SA[1]) * SD[1]) / SL;
  // ---- pointer
  P.down = function (x, y) {
    const E = this, S = E.s; E.ptr = { x, y, x0: x, y0: y, moved: 0 }; E.mode = null; E.touched = true; E.intro = null; E.ghost = null; E.lastTouch = E.t; E.hintOn = null;
    if (E.isNight && E.hit2(240, 130, 90, x, y)) { E.dawn(); return; }
    if (S.plane.vis && E.hit('plane', x, y, 20)) { E.loop(); return; }
    if (S.cloud.vis && E.hit('cloud', x, y, 10)) { E.mode = 'cloud'; return; }
    if (S.sun.awake && S.sky.awake && !E.isNight && E.hit('sun', x, y)) { E.mode = 'sun'; E.found.sun = 1; E.sfx('pluck'); return; }
    if (S.boardwalk.awake && x > 50 && x < 336 && y > 268 && y < 506) { E.act('band'); return; }
    if (S.gull.awake && E.hit('gull', x, y, 34)) { E.found.gull = 1; E.tapGull(); return; }
    if (S.ball.awake && E.hit('ball', x, y, 30)) { E.found.ball = 1; E.tapBall(); return; }
    if (S.paper.awake && E.hit('paper', x, y, 24)) { E.found.paper = 1; E.sfx('paper'); E.onOpenPaper(); return; }
    if (S.kiki.awake && E.hit('kiki', x, y, 10)) { E.found.kiki = 1; E.mode = 'pet'; E.s.kiki.petT = E.t; E.sfx('purr'); E.fx.push({ k: 'heart', x: x, y: y - 30, t0: E.t, life: 1.6 }); return; }
    for (const id of ['tux', 'floofy', 'spidey', 'carlos', 'matt', 'mom']) if (S[id].awake && E.hit(id, x, y, id === 'mom' || id === 'matt' || id === 'carlos' ? -20 : 34) && !(id === 'mom' && !S.kiki.awake)) { if (E.colorable.some((b) => !S[b].awake && E.hit(b, x, y))) break; E.found[id] = 1; if (id === 'tux') E.tuxBat(); else if (id === 'floofy') E.dig(); else if (id === 'spidey') E.climb(); else { E.hop(id); E.sfx('hum'); if (id === 'matt') E.mattWave = E.t; } return; }
    if (E.colorable.some((id) => !S[id].awake && E.hit(id, x, y, 30))) { E.mode = 'color'; E.rub(x, y, x + 0.1, y + 0.1); return; }
    if (E.isNight && y < HZ - 10) { E.mode = 'fw'; E.path = [[x, y]]; return; }
    if (S.sea.awake && y > HZ + 6 && shoreDist(x, y) < -12 && x > 500) { E.found.sea = 1; if (!E.wave) E.startWave(); return; }
    if (S.sand.awake && shoreDist(x, y) > 24 && y > 540) { E.mode = 'sand'; return; }
  };
  P.hit2 = (cx, cy, r, x, y) => Math.hypot(x - cx, y - cy) < r;
  P.move = function (x, y) {
    const E = this, p = E.ptr; if (!p) return; E.lastTouch = E.t; const px = p.x, py = p.y; p.moved += Math.hypot(x - px, y - py); p.x = x; p.y = y;
    if (E.mode === 'color') E.rub(px, py, x, y);
    else if (E.mode === 'sun') { const s = E.s.sun; s.ox = clamp(s.ox + x - px, 600 - s.x, 1500 - s.x - s.w); s.oy = clamp(s.oy + y - py, 90 - s.y, 640 - s.y); }
    else if (E.mode === 'pet') { if (p.moved > 30 && E.t - (E.lastPurr || 0) > 0.9) { E.lastPurr = E.t; E.sfx('purr'); E.s.kiki.petT = E.t; E.fx.push({ k: 'heart', x: E.s.kiki.x + E.s.kiki.w / 2 + (Math.random() - 0.5) * 120, y: E.s.kiki.y + 40, t0: E.t, life: 1.6 }); } }
    else if (E.mode === 'cloud') { if (p.moved > 40) { E.s.cloud.alpha = Math.max(0, E.s.cloud.alpha - Math.hypot(x - px, y - py) / 260); if (E.s.cloud.alpha <= 0) { E.s.cloud.vis = false; E.cloudOn = null; E.nextCloud = E.t + 40; E.sfx('whoosh'); E.mode = null; } } }
    else if (E.mode === 'fw') E.path.push([x, y]);
    else if (E.mode === 'sand') {
      const d = E.Dx; d.lineCap = 'round'; d.strokeStyle = '#a97c45'; d.globalAlpha = 0.85; d.lineWidth = 9; d.beginPath(); d.moveTo(px, py); d.lineTo(x, y); d.stroke();
      const b = Math.floor(shoreU(x, y) * NB); if (b >= 0 && b < NB) E.wall[b] += Math.hypot(x - px, y - py);
    }
  };
  P.up = function () {
    const E = this, p = E.ptr; if (!p) return;
    if (E.mode === 'cloud' && p.moved <= 40 && E.s.cloud.vis) E.startRain();
    if (E.mode === 'fw' && (E.path.length < 4 || p.moved < 16)) { const ty = Math.min(p.y, HZ - 120); E.path = []; for (let i = 0; i <= 22; i++) E.path.push([p.x + Math.sin(i / 4) * 14, HZ - 10 + (ty - HZ + 10) * i / 22]); }
    if (E.mode === 'fw' && E.path.length > 1) { E.rockets.push({ path: E.path, t0: E.t, dur: clamp(E.path.length * 0.012, 0.35, 0.9), c: CRAY[Math.floor(Math.random() * 6)] }); E.sfx('whoosh2'); }
    if (E.mode === 'sun') { const s = E.s.sun; if (p.moved < 16) E.autoSet(); else if (s.y + s.oy + s.h / 2 > HZ + 30) E.dusk(); }
    E.ptr = null; E.mode = null;
  };
  // ---- little actions
  P.hop = function (id, h = 46, delay = 0) { const sp = this.s[id]; if (sp.hopping) return; sp.hopping = true; const b = sp.oy; this.tween(sp, 'oy', b - h, 0.16, () => this.tween(sp, 'oy', b, 0.22, () => { sp.hopping = false; }), delay); };
  P.autoSet = function () { const E = this, s = E.s.sun; if (E.isNight || E.setting) return; E.setting = true; E.sfx('pluck'); E.tween(s, 'oy', HZ + 50 - (s.y + s.h / 2), 3.2, () => { E.setting = false; if (!E.isNight) E.dusk(); }); };
  P.colorRest = function () { const E = this; E.base.filter((id) => !E.s[id].awake).forEach((id, i) => E.fx.push({ k: 'timer', t0: E.t + i * 0.16, fn: () => E.wake(E.s[id]) })); };
  P.act = function (id) {
    const E = this, S = E.s; E.touched = true; E.intro = null; E.ghost = null; E.lastTouch = E.t; E.hintOn = null; E.found[id] = 1;
    if (S[id] && !S[id].awake && E.base.includes(id)) E.wake(S[id]); if (id === 'gull') for (const k of ['carlos', 'dough']) if (!S[k].awake) E.wake(S[k], true);
    E.pointAt = E.calm ? null : { id, t0: E.t };
    if (id === 'sun') { if (!S.sky.awake) E.wake(S.sky, true); if (E.isNight) E.dawn(); else E.autoSet(); }
    else if (id === 'sea') { if (!S.sand.awake) E.wake(S.sand, true); if (!E.wave) E.startWave(); }
    else if (id === 'plane') { if (E.planeOn) E.loop(); else E.startPlane(); }
    else if (id === 'cloud') { if (S.cloud.vis && E.cloudOn) E.startRain(); else { E.startCloud(); S.cloud.ox = 0; E.fx.push({ k: 'timer', t0: E.t + 1.6, fn: () => { if (S.cloud.vis) E.startRain(); } }); } }
    else if (id === 'gull') { if (!E.raid) E.startRaid(); }
    else if (id === 'ball') E.tapBall();
    else if (id === 'kiki') E.cheer('KIKI');
    else if (id === 'tux') E.tuxBat(); else if (id === 'floofy') E.dig(); else if (id === 'spidey') E.climb();
    else if (id === 'paper') { E.sfx('paper'); E.onOpenPaper(); }
    else if (id === 'band') { if (!S.boardwalk.awake) E.wake(S.boardwalk, true); for (const k of ['tux', 'floofy', 'spidey']) if (!S[k].awake) E.wake(S[k], true); E.band(); }
    else if (id === 'fireworks') { if (!E.isNight) { if (!S.sky.awake) E.wake(S.sky, true); if (!S.sun.awake) E.wake(S.sun, true); E.autoSet(); } else { const x = 300 + Math.random() * 1000, path = []; for (let i = 0; i <= 22; i++) path.push([x + Math.sin(i / 4) * 14, HZ - 10 - i * 13]); E.rockets.push({ path, t0: E.t, dur: 0.7, c: CRAY[Math.floor(Math.random() * 6)] }); E.sfx('whoosh2'); } }
  };
  P.snapshot = function () { const E = this, cv = E.make(W, H), c = cv.getContext('2d'); c.drawImage(E.paperC, 0, 0); for (const id of E.order) { if (id[0] === '#' || ['cloud', 'plane', 'keys', 'drums', 'guitar'].includes(id)) continue; const s = E.s[id]; c.drawImage(s.P, s.x, s.y); c.drawImage(s.C, s.x, s.y); c.drawImage(s.K, s.x, s.y); } return cv; };
  P.icon = function (ids, size) { const E = this; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const id of ids) { const s = E.s[id]; x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + s.w); y1 = Math.max(y1, s.y + s.h); } const k = Math.min(size / (x1 - x0), size / (y1 - y0)), cv = E.make(size, size), c = cv.getContext('2d'); c.translate((size - (x1 - x0) * k) / 2, (size - (y1 - y0) * k) / 2); for (const id of ids) { const s = E.s[id]; c.drawImage(s.C, (s.x - x0) * k, (s.y - y0) * k, s.w * k, s.h * k); c.drawImage(s.K, (s.x - x0) * k, (s.y - y0) * k, s.w * k, s.h * k); } return cv; };
  P.band = function () {
    const E = this, S = E.s; if (E.bandOn) return; const spots = { floofy: [112, 452, 'keys'], spidey: [196, 440, 'drums'], tux: [270, 452, 'guitar'] };
    if (['tux', 'floofy', 'spidey'].some((k) => S[k].busy)) { E.fx.push({ k: 'timer', t0: E.t + 1.2, fn: () => E.band() }); return; }
    E.bandOn = { t0: E.t + 1.8, end: E.t + 1.8 + E.songLen }; E.sfx('meow');
    for (const id in spots) { const c = S[id], [tx, ty, prop] = spots[id]; c.busy = true; c.run = true; c.onStage = true; E.tween(c, 'sc', 0.55, 1.6); E.tween(c, 'oy', ty - (c.y + c.h), 1.6); E.tween(c, 'ox', tx - (c.x + c.w / 2), 1.6, () => { c.run = false; S[prop].vis = true; S[prop].pop = E.t; }); }
    E.fx.push({ k: 'timer', t0: E.t + 1.8, fn: () => { E.sfx('song'); E.mattWave = E.t; } });
  };
  P.bandStop = function () { const E = this, S = E.s; if (!E.bandOn) return; E.bandOn = null; E.sfx('songStop'); for (const [id, prop] of [['floofy', 'keys'], ['spidey', 'drums'], ['tux', 'guitar']]) { const c = S[id]; S[prop].vis = false; c.run = true; E.tween(c, 'sc', 1, 1.6); E.tween(c, 'oy', 0, 1.6); E.tween(c, 'ox', 0, 1.6, () => { c.run = false; c.busy = false; c.onStage = false; }); } E.sfx('victory'); };
  P.tuxBat = function () { const E = this, c = E.s.tux, b = E.s.ball; if (c.busy) return; c.busy = true; E.sfx('meow'); const tx = (b.x + b.ox + b.w * 0.8) - (c.x + c.w * 0.35), ty = (b.y + b.oy + b.h * 0.75) - (c.y + 20); c.run = true; E.tween(c, 'ox', tx, 0.3); E.tween(c, 'oy', Math.min(0, ty), 0.3, () => { c.run = false; c.petT = E.t; E.sfx('pop'); for (let i = 0; i < 8; i++) E.fx.push({ k: 'spark', x: b.x + b.ox + b.w / 2, y: b.y + b.oy + b.h / 2, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 260, c: '#f6c95a', t0: E.t, life: 0.5 }); if (b.awake) E.tapBall(); E.tween(c, 'oy', 0, 0.3, null, 0.25); E.tween(c, 'ox', 0, 0.4, () => { c.busy = false; }, 0.25); }); };
  P.dig = function () { const E = this, c = E.s.floofy; if (c.busy) return; c.busy = true; E.sfx('meow'); E.hole = { t0: E.t, x: c.x + c.w / 2, y: c.y + c.h - 8 }; for (let i = 0; i < 26; i++) E.fx.push({ k: 'spark', x: c.x + c.w / 2, y: c.y + c.h - 10, vx: (Math.random() - 0.5) * 260, vy: -160 - Math.random() * 200, c: '#d9b877', t0: E.t + Math.random() * 0.5, life: 0.9 }); E.tween(c, 'sy', 0.02, 0.7, () => { E.tween(c, 'sy', 1, 0.3, () => { c.busy = false; E.sfx('boing'); E.hop('floofy', 60); }, 2.2); }); };
  P.climb = function () { const E = this, c = E.s.spidey, k = E.s.castle, tw = E.s.tower; if (c.busy || !k.awake) { E.hop('spidey'); E.sfx('meow'); return; } c.busy = true; c.run = true; E.sfx('meow'); const tx = k.x + k.w / 2 - c.x - c.w / 2 + 30, ty = k.y - c.y - c.h + 96; E.tween(c, 'ox', tx, 1.5); E.tween(c, 'oy', ty, 0.35, () => { c.run = false; E.sfx('boing'); E.tween(tw, 'oy', 120, 0.6); E.tween(tw, 'rot', -1.4, 0.6); E.tween(tw, 'alpha', 0, 0.7, () => { E.fx.push({ k: 'timer', t0: E.t + 9, fn: () => { tw.oy = 0; tw.rot = 0; tw.alpha = 1; tw.pop = E.t; E.sfx('pop'); } }); }); E.tween(c, 'oy', 0, 0.3, () => { c.run = true; }, 1.2); E.tween(c, 'ox', 0, 1.5, () => { c.run = false; c.busy = false; }, 1.3); }, 1.3); };
  P.dusk = function () { const E = this; E.isNight = true; E.fwCount = 0; E.sfx('belldown'); E.tween(E.s.sun, 'oy', 700 - E.s.sun.y, 0.8); };
  P.dawn = function () { const E = this; E.isNight = false; E.arc = E.t; E.fwCount = 0; E.finaleDone = false; E.autoFw = 0; E.sfx('bellup'); E.tween(E.s.sun, 'ox', 0, 1.2); E.tween(E.s.sun, 'oy', 0, 1.2); };
  P.burst = function (x, y, c, big) { const n = big ? 54 : 38; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.2, v = (big ? 300 : 220) * (0.55 + Math.random() * 0.6); this.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 5 === 0 ? '#ffffff' : c, t0: this.t, life: 1.1 + Math.random() * 0.5 }); } this.sfx('boom'); this.lookUp = this.t + 2; if (this.isNight && !this.s.mom.hopping) this.hop('mom', 14); };
  P.finale = function () { const E = this; E.finaleDone = true; for (let i = 0; i < 9; i++) E.fx.push({ k: 'timer', t0: E.t + 0.5 + i * 0.35, fn: () => E.burst(260 + Math.random() * 1100, 90 + Math.random() * 260, CRAY[i % 6], true) }); E.fx.push({ k: 'timer', t0: E.t + 5.2, fn: () => { E.sfx('victory'); E.onFinale(); } }); for (const id of ['matt', 'carlos', 'tux', 'floofy', 'spidey']) E.hop(id, 50, Math.random()); };
  P.tapBall = function () {
    const E = this, b = E.s.ball; if (E.volley) return; const who = ['matt', 'mom', 'carlos'].filter((i) => E.s[i].awake); const seq = who.sort(() => Math.random() - 0.5).concat([null]); E.volley = { seq, i: 0 };
    const go = () => { const v = E.volley, tg = v.seq[v.i]; const tx = tg ? E.s[tg].x + E.s[tg].w / 2 - b.w / 2 : E.ballHome[0], ty = tg ? E.s[tg].y - b.h - 6 : E.ballHome[1]; const sx0 = b.ox, sy0 = b.oy, ex = tx - b.x, ey = ty - b.y; const dur = 0.75; E.sfx('boing'); E.fx.push({ k: 'arc', t0: E.t, life: dur, fn: (u) => { b.ox = sx0 + (ex - sx0) * u; b.oy = sy0 + (ey - sy0) * u - Math.sin(u * Math.PI) * 260; b.rot = u * 6; }, done: () => { if (tg) { E.hop(tg, 30); v.i++; go(); } else { b.rot = 0; E.volley = null; } } }); };
    go();
  };
  P.tapGull = function () { const E = this; if (E.raid && E.raid.ph === 1) { E.raid.ph = 9; E.sfx('gull'); const g = E.s.gull; E.tween(g, 'ox', 0, 0.7); E.tween(g, 'oy', 0, 0.7, () => { E.raid = null; E.nextRaid = E.t + 30; }); return; } if (!E.raid) { E.sfx('gull'); E.hop('gull', 30); } };
  P.startRaid = function () {
    const E = this, g = E.s.gull, d = E.s.dough; if (E.raid || E.rain > 0 || !d.vis) { E.nextRaid = E.t + 8; return; } E.raid = { ph: 1 }; E.sfx('gull');
    const tx = d.x - g.x - 20, ty = d.y - g.y - 40; E.tween(g, 'ox', tx, 1.5); E.tween(g, 'oy', ty, 1.5, () => {
      if (!E.raid || E.raid.ph !== 1) return; E.raid.ph = 2; E.sfx('gull'); E.s.carlos.rot = 0; E.hop('carlos', 30); E.fx.push({ k: 'timer', t0: E.t + 0.9, fn: () => { E.sfx('laugh'); E.hop('matt', 22); E.hop('mom', 12, 0.2); E.mattWave = E.t; } });
      E.fx.push({ k: 'arc', t0: E.t, life: 2.2, fn: (u) => { g.ox = tx + (W + 200 - g.x - tx) * u; g.oy = ty - 260 * Math.sin(u * 1.4); d.ox = g.x + g.ox + 30 - d.x; d.oy = g.y + g.oy + 40 - d.y; }, done: () => { d.vis = false; } });
      const chasers = ['kiki', 'tux', 'floofy', 'spidey'].filter((i) => E.s[i].awake && !E.s[i].busy); chasers.forEach((id, i) => { const c = E.s[id]; c.run = true; E.sfx('meow'); if (id === 'kiki') E.tween(c, 'oy', 150, 0.3, null, 0.15); E.tween(c, 'ox', W + 260 - c.x, 2.0 + i * 0.2, () => { c.run = false; }, 0.2 + i * 0.25); });
      E.fx.push({ k: 'timer', t0: E.t + 5.2, fn: () => {
        chasers.forEach((id, i) => { const c = E.s[id]; c.run = true; E.tween(c, 'ox', 0, 1.8, () => { c.run = false; }, i * 0.2); if (id === 'kiki') E.tween(c, 'oy', 0, 0.3, null, 1.6); });
        g.ox = W + 200 - g.x; g.oy = -200; E.tween(g, 'ox', 0, 2); E.tween(g, 'oy', 0, 2, () => { d.ox = 0; d.oy = 0; d.vis = true; d.pop = E.t; E.sfx('pop'); E.raid = null; E.nextRaid = E.t + 70 + Math.random() * 20; });
      } });
    });
  };
  P.startWave = function () { this.wave = { t0: this.t, dur: 7 }; this.sfx('wave'); };
  P.startPlane = function () { const E = this, p = E.s.plane; p.vis = true; p.ox = -p.x - p.w - 40; p.oy = (Math.random() - 0.5) * 50; p.rot = 0; E.planeOn = { t0: E.t, dur: 16, loop: null }; E.bannerI++; E.sfx('plane'); E.fx.push({ k: 'timer', t0: E.t + 5, fn: () => { E.lookUp = E.t + 5; E.mattWave = E.t; } }); };
  P.loop = function () { const pl = this.planeOn; if (pl && !pl.loop) { pl.loop = this.t; this.sfx('whoosh2'); } };
  P.startCloud = function () { const E = this, c = E.s.cloud; c.vis = true; c.alpha = 1; c.ox = -c.x - c.w; E.cloudOn = { t0: E.t }; };
  P.startRain = function () {
    const E = this; if (E.rain > 0) return; E.rain = E.t + 7; E.sfx('rain');
    const tg = { matt: 90, carlos: -70, tux: 470, floofy: -370, spidey: -330 };
    for (const id in tg) if (E.s[id].awake && !E.s[id].run && !E.s[id].busy) { const c = E.s[id]; c.run = true; E.tween(c, 'ox', tg[id], 0.9); E.tween(c, 'ox', 0, 0.9, () => { c.run = false; }, 7.4); }
    E.fx.push({ k: 'timer', t0: E.t + 7, fn: () => { E.rainbow = E.t; E.sfx('bellup'); E.s.cloud.vis = false; E.cloudOn = null; E.nextCloud = E.t + 90; } });
  };
  P.cheer = function (word) {
    const E = this, map = { KIKI: () => { E.s.kiki.petT = E.t; E.sfx('purr'); for (let i = 0; i < 6; i++) E.fx.push({ k: 'heart', x: E.s.kiki.x + Math.random() * E.s.kiki.w, y: E.s.kiki.y + 60, t0: E.t + i * 0.15, life: 1.8 }); }, TUX: () => E.hop('tux', 80), FLOOFY: () => E.hop('floofy', 80), SPIDEY: () => E.hop('spidey', 80), CARLOS: () => E.hop('carlos', 70), MATT: () => E.hop('matt', 60), SEAGULL: () => E.startRaid(), TIDE: () => E.startWave(), SUN: () => { E.s.sun.spin = E.t; }, FIREWORKS: () => { for (let i = 0; i < 4; i++) E.fx.push({ k: 'timer', t0: E.t + i * 0.4, fn: () => E.burst(300 + Math.random() * 1000, 100 + Math.random() * 220, CRAY[i], true) }); }, ARCADE: () => { E.lights = E.t; E.sfx('ding'); }, FRIEDDOUGH: () => { E.hop('carlos', 40); E.s.dough.pop = E.t; }, HAMPTON: () => E.startPlane(), UMBRELLA: () => { if (!E.s.cloud.vis) E.startCloud(); E.s.cloud.ox = 0; E.startRain(); } };
    if (map[word]) map[word]();
  };
  // ---- update
  P.update = function (dt) {
    const E = this, S = E.s, t = (E.t += dt);
    if (E.calm) { E.nextWave = E.nextRaid = E.nextPlane = E.nextCloud = E.nextHum = E.glare = 1e9; E.arc = 1e9; E.autoFw = 3; E.hintOn = { id: null, t0: t }; }
    { const cur = E.tw; E.tw = []; const keep = cur.filter((w) => { if (t < w.t0) return true; if (w.from === null) w.from = w.o[w.k]; const u = clamp((t - w.t0) / w.dur, 0, 1); w.o[w.k] = w.from + (w.to - w.from) * ease(u); if (u >= 1) { if (w.done) w.done(); return false; } return true; }); E.tw = keep.concat(E.tw); }
    { const cur = E.fx; E.fx = []; const keep = cur.filter((f) => { if (f.k === 'timer') { if (t >= f.t0) { f.fn(); return false; } return true; } if (t < f.t0) return true; const u = (t - f.t0) / f.life; if (f.k === 'arc') { f.fn(clamp(u, 0, 1)); if (u >= 1) { if (f.done) f.done(); return false; } return true; } if (f.k === 'spark' || f.k === 'conf') { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'spark') { f.vy += 150 * dt; f.vx *= 0.985; f.vy *= 0.985; } } return u < 1; }); E.fx = keep.concat(E.fx); }
    E.rockets = E.rockets.filter((r) => { if (t - r.t0 >= r.dur) { const e = r.path[r.path.length - 1]; E.burst(e[0], e[1], r.c); if (!r.auto) E.fwCount++; if (E.fwCount === 6 && !E.finaleDone) E.finale(); return false; } return true; });
    const sunY = S.sun.y + S.sun.oy + S.sun.h / 2; E.duskK = clamp((sunY - 330) / (HZ - 330), 0, 1);
    E.night += ((E.isNight ? 1 : 0) - E.night) * Math.min(1, dt * 2.2);
    if (S.sun.awake) S.sun.rot += dt * (S.sun.spin && t - S.sun.spin < 2 ? 5 : 0.12);
    for (const id of ['mom', 'matt', 'carlos']) if (S[id].awake) S[id].rot = Math.sin(t * 1.3 + S[id].ph) * 0.012;
    for (const id of ['kiki', 'tux', 'floofy', 'spidey']) { const c = S[id]; if (!c.awake) continue; if (!c.busy || id !== 'floofy') c.sy = 1 + Math.sin(t * 2.2 + c.ph) * 0.016; c.rot = c.run ? Math.sin(t * 22) * 0.07 : (c.petT && t - c.petT < 1.2 ? Math.sin((t - c.petT) * 9) * 0.16 : 0); if (c.run && !c.hopping && !(c.busy && id === 'floofy')) c.sy = 1 + Math.sin(t * 22) * 0.06; }
    for (const id of ['floofy', 'spidey', 'tux', 'kiki']) { const c = S[id]; if (c.busy && id === 'floofy') { /* digging keeps its own scale */ } }
    { const lerp = (o, v, k) => { o.rot += (v - o.rot) * Math.min(1, dt * k); }; const up = t < E.lookUp;
      const env = t - E.mattWave < 1.8 ? 1 : 0.12; if (S.matt.awake) S.mattArm.rot = Math.sin(t * (env > 0.5 ? 9 : 1.6)) * 0.2 * env;
      if (t - E.mattWave > 9 + Math.sin(S.matt.ph) * 2 && E.allAwake) E.mattWave = t;
      if (S.mom.awake) lerp(S.momHead, E.ptr ? clamp((E.ptr.x - 850) / 700, -1, 1) * 0.17 : up ? -0.1 : Math.sin(t * 0.7) * 0.035, 5);
      if (t > E.glare && S.kiki.awake && S.tux.awake && !S.kiki.run) { E.glare = t + 24 + Math.random() * 14; E.glareT = t; E.fx.push({ k: 'bang', x: S.kiki.x + 30, y: S.kiki.y - 10, t0: t, life: 1.4 }); }
      for (const id of ['kiki', 'tux', 'floofy', 'spidey']) { const c = S[id]; if (!c.awake) continue; const tl = S[id + 'Tail'], hd = S[id + 'Head']; const fast = c.run || (c.petT && t - c.petT < 1.2); tl.rot = Math.sin(t * (fast ? 13 : 2.2) + c.ph) * (fast ? 0.45 : 0.2); let tg = up ? (id === 'kiki' ? -0.14 : 0.16) : Math.sin(t * 0.8 + c.ph) * 0.05; if (id === 'kiki' && E.glareT && t - E.glareT < 1.4) tg = 0.3; lerp(hd, tg, 6); }
      const cr = S.carlos.run ? Math.sin(t * 13) * 0.45 : 0; S.carlosL.rot = cr; S.carlosR.rot = -cr; }
    if (!E.ptr && t > 6 && t - E.lastTouch > 7 && (!E.hintOn || t - E.hintOn.t0 > 11) && !E.intro) { const un = E.base.filter((id) => !S[id].awake); let id = null; if (un.length) id = un[(E.hintN++) % un.length]; else { const cands = ['band', 'sun', 'paper', 'kiki', 'ball', 'tux', 'floofy', 'spidey', 'gull', 'sea'].filter((k) => !E.found[k] && !(k === 'sun' && E.isNight)); if (cands.length) id = cands[(E.hintN++) % cands.length]; } E.hintOn = id ? { id, t0: t } : { id: null, t0: t }; }
    if (E.intro && !E.touched && t > E.intro.t0) { const u = (t - E.intro.t0) / 2.6, sn = S.sun; if (u >= 1) { E.intro = null; E.ghost = null; } else { const row = Math.floor(u * 7), f = (u * 7) % 1, gx = sn.x + 30 + (row % 2 ? 1 - f : f) * (sn.w - 60), gy = sn.y + 40 + (row + f) / 7 * (sn.h - 80); if (E.ghost) E.rub(E.ghost.x, E.ghost.y, gx, gy); E.ghost = { x: gx, y: gy }; } }
    if (E.allAwake && !E.isNight && E.mode !== 'sun' && t > E.arc + 110) { S.sun.oy += dt * 1.2; if (S.sun.y + S.sun.oy + S.sun.h / 2 > HZ + 30) E.dusk(); }
    if (E.isNight && E.night > 0.9 && E.fwCount === 0 && E.autoFw < 3 && t > (E.nextAuto || 0) && !E.rockets.length) { E.nextAuto = t + 4.5; E.autoFw++; const x0 = 400 + Math.random() * 800; const path = []; for (let i = 0; i < 24; i++) path.push([x0 + Math.sin(i / 5) * 20, 440 - i * 11]); E.rockets.push({ path, t0: t, dur: 0.7, c: CRAY[E.autoFw % 6], auto: true }); E.sfx('whoosh2'); }
    if (E.bandOn) { const bt = t - E.bandOn.t0; if (t > E.bandOn.end) E.bandStop(); else if (bt > 0) { const beat = Math.sin(bt * Math.PI * 2 * 1.5); for (const id of ['tux', 'floofy', 'spidey']) { const c = S[id]; if (c.onStage && !c.run) { c.rot = beat * 0.1 * (id === 'spidey' ? -1 : 1); S[id + 'Tail'].rot = beat * 0.5; S[id + 'Head'].rot = -beat * 0.12; } } for (const id of ['mom', 'matt', 'carlos']) if (S[id].awake) S[id].rot = beat * 0.035; S.momHead.rot = beat * 0.07; S.mattArm.rot = beat * 0.3; if (S.kiki.awake) S.kikiTail.rot = beat * 0.45; if (Math.floor(bt * 1.5) !== E.bandBeat) { E.bandBeat = Math.floor(bt * 1.5); if (E.bandBeat % 2 === 0) E.fx.push({ k: 'fnote', x: 110 + Math.random() * 170, y: 380, t0: t, life: 2.2, dx: 60 + Math.random() * 160 }); } } }
    if (S.gull.awake) { S.gull.sy = E.raid ? 1 + Math.sin(t * 26) * 0.16 : 1; S.gull.rot = E.raid ? 0 : Math.sin(t * 1.7) * 0.03; }
    if (t > E.nextWave && !E.wave) { E.startWave(); E.nextWave = t + 75; }
    if (t > E.nextRaid && !E.raid) E.startRaid();
    if (t > E.nextPlane && !E.planeOn) { E.startPlane(); E.nextPlane = t + 80; }
    if (t > E.nextCloud && !E.cloudOn && !E.isNight) E.startCloud();
    if (t > E.nextHum) { E.nextHum = t + 16 + Math.random() * 8; if (!S.kiki.run) { E.sfx('hum'); for (let i = 0; i < 3; i++) E.fx.push({ k: 'note', a: 'mom', b: 'kiki', t0: t + i * 0.3, life: 1.5 }); E.fx.push({ k: 'timer', t0: t + 1.9, fn: () => { E.sfx('hum2'); for (let i = 0; i < 3; i++) E.fx.push({ k: 'note', a: 'kiki', b: 'mom', t0: E.t + i * 0.3, life: 1.5 }); } }); } }
    if (E.planeOn) { const pl = E.planeOn, p = S.plane, u = (t - pl.t0) / pl.dur; p.ox = -p.x - p.w - 40 + (W + p.w + 300) * u; if (pl.loop) { const k = clamp((t - pl.loop) / 1.3, 0, 1); p.rot = -k * 6.283; p.oy2 = -Math.sin(k * Math.PI) * 90; if (k >= 1) { pl.loop = null; p.rot = 0; p.oy2 = 0; } } if (u >= 1) { p.vis = false; E.planeOn = null; } }
    if (E.cloudOn && S.cloud.vis && E.rain === 0) { S.cloud.ox += dt * 22; if (S.cloud.x + S.cloud.ox > W) { S.cloud.vis = false; E.cloudOn = null; E.nextCloud = t + 90; } }
    if (E.rain && t > E.rain) E.rain = 0;
    if (E.wave) { const w = E.wave, u = (t - w.t0) / w.dur; if (u >= 1) { E.wave = null; for (let i = 0; i < NB; i++) if (E.wall[i] < 90) { E.wall[i] = 0; if (E.wallAt) delete E.wallAt[i]; } } else { w.reach = Math.sin(u * Math.PI) * 250; E.wavePoly = E.waveShape(w.reach); const d = E.Dx; d.save(); d.globalCompositeOperation = 'destination-out'; d.globalAlpha = 1; d.beginPath(); E.wavePoly.forEach(([x, y], i) => i ? d.lineTo(x, y) : d.moveTo(x, y)); d.closePath(); d.fill(); d.restore(); } }
  };
  P.waveShape = function (reach) {
    const E = this, base = [], front = []; let wallD = null;
    for (let i = 0; i <= NB; i++) {
      const u = i / NB, bx = SA[0] + SD[0] * SL * u, by = SA[1] + SD[1] * SL * u; base.push([bx - SN[0] * 14, by - SN[1] * 14]);
      let f = reach * (0.75 + 0.25 * Math.sin(u * 9 + E.t * 1.5)) * Math.min(1, u * 5 + 0.15);
      const b = Math.min(NB - 1, i); if (E.wall[b] >= 90) { if (E.wallAt === undefined) E.wallAt = {}; const wd = E.wallAt[b]; if (wd !== undefined) f = Math.min(f, Math.max(0, wd - 10)); }
      front.push([bx + SN[0] * f, by + SN[1] * f]);
    }
    return base.concat(front.reverse());
  };
  // ---- draw
  P.xf = function (c, sp) { let k = 1; if (sp.pop && this.t - sp.pop < 0.35) k = 1 + Math.sin((this.t - sp.pop) / 0.35 * Math.PI) * 0.09; const piv = BOTTOM[sp.id] ? sp.h : sp.h / 2; c.translate(sp.x + sp.ox + sp.w / 2, sp.y + sp.oy + (sp.oy2 || 0) + piv); const hw = this.hintOn && this.hintOn.id === sp.id && this.t - this.hintOn.t0 < 4 && sp.w < 700 ? Math.sin((this.t - this.hintOn.t0) * 11) * 0.05 : 0; if (sp.rot || hw) c.rotate(sp.rot + hw); c.scale(sp.sx * k * (sp.sc || 1), sp.sy * k * (sp.sc || 1)); c.translate(-sp.w / 2, -piv); };
  P.drawSprite = function (c, sp) {
    if (!sp.vis) return; const E = this; c.save();
    if (sp.parent) { const p = E.s[sp.parent]; if (!p.vis) { c.restore(); return; } c.globalAlpha = sp.alpha; E.xf(c, p); c.translate(sp.x - p.x + sp.px + sp.ox, sp.y - p.y + sp.py + sp.oy); if (sp.rot) c.rotate(sp.rot); let k = 1; if (sp.pop && E.t - sp.pop < 0.35) k = 1 + Math.sin((E.t - sp.pop) / 0.35 * Math.PI) * 0.09; c.scale(k, k); c.translate(-sp.px, -sp.py); }
    else { c.globalAlpha = sp.alpha; E.xf(c, sp); }
    c.drawImage(sp.P, 0, 0); c.drawImage(sp.awake ? sp.C : sp.V, 0, 0); c.drawImage(sp.K, 0, 0); c.restore();
  };
  P.render = function (c) {
    const E = this, S = E.s, t = E.t; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(E.paperC, 0, 0);
    for (const id of E.order) {
      if (id === '#dusk') { const a = (E.duskK || 0) * (1 - E.night); if (a > 0.02 && S.sky.awake) { const g = c.createLinearGradient(0, 0, 0, HZ + 6); g.addColorStop(0, `rgba(118,96,178,${a * 0.55})`); g.addColorStop(0.55, `rgba(240,128,128,${a * 0.6})`); g.addColorStop(1, `rgba(255,186,84,${a * 0.8})`); c.fillStyle = g; c.fillRect(0, 0, W, HZ + 6); } continue; }
      if (id === '#hole') { if (E.hole) { const u = (t - E.hole.t0) / 3.6; if (u >= 1) E.hole = null; else { c.save(); c.globalAlpha = Math.min(1, u * 6, (1 - u) * 6); c.fillStyle = '#8a6a3c'; c.beginPath(); c.ellipse(E.hole.x, E.hole.y, 78, 20, 0, 0, 7); c.fill(); c.restore(); } } continue; }
      if (id === '#sand') { c.drawImage(E.D, 0, 0); if (E.wave && E.wavePoly) { c.save(); c.beginPath(); E.wavePoly.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = 'rgba(70,160,180,0.5)'; c.fill(); c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); const n = E.wavePoly.length, h = n / 2; for (let i = h; i < n; i++) { const [x, y] = E.wavePoly[i]; i === h ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.restore(); } continue; }
      const sp = S[id]; E.drawSprite(c, sp);
      if (id === 'plane' && sp.vis) E.drawBanner(c, sp);
      if (id === 'cloud' && sp.vis && E.rain) { c.save(); c.strokeStyle = '#3f78b5'; c.lineWidth = 4; c.lineCap = 'round'; c.globalAlpha = 0.7; for (let i = 0; i < 46; i++) { const rx = sp.x + sp.ox + 10 + (i * 53 % sp.w), ph = (t * 520 + i * 97) % 760; c.beginPath(); c.moveTo(rx - ph * 0.12, sp.y + sp.h - 10 + ph); c.lineTo(rx - ph * 0.12 - 5, sp.y + sp.h + 22 + ph); c.stroke(); } c.restore(); }
    }
    if (E.rainbow && t - E.rainbow < 9) { const a = Math.sin((t - E.rainbow) / 9 * Math.PI); c.save(); c.globalAlpha = a * 0.75; c.lineWidth = 16; c.lineCap = 'round'; ['#d8453a', '#f08a2c', '#f6c95a', '#5aa35a', '#3f78b5', '#7a5aa8'].forEach((col, i) => { c.strokeStyle = col; c.setLineDash([26, 5]); c.beginPath(); c.arc(1040, 520, 430 - i * 17, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }); c.restore(); }
    // dusk and night
    if (E.duskK > 0.02 && E.night < 0.98) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = E.duskK * 0.55 * (1 - E.night); c.fillStyle = '#ffb07a'; c.fillRect(0, 0, W, H); c.restore(); }
    if (E.night > 0.01) {
      c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = E.night * 0.86; c.fillStyle = '#2a3a78'; c.fillRect(0, 0, W, H); c.restore();
      c.save(); c.globalAlpha = E.night; c.fillStyle = '#fff6d0'; for (let i = 0; i < 46; i++) { const x = (i * 397) % W, y = (i * 211) % (HZ - 40), r = 1.5 + (i % 3); if (i > E.night * E.night * 60) continue; c.globalAlpha = E.night * (0.5 + 0.5 * Math.sin(t * 2 + i)); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.globalAlpha = E.night; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(240, 130, 46, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.restore();
      c.save(); c.globalAlpha = E.night; c.fillStyle = '#31448a'; c.beginPath(); c.arc(262, 118, 40, 0, 7); c.fill(); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y, r] of [[300, 398, 60], [486, 398, 60], [234, 449, 70], [392, 432, 80], [142, 460, 50]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,220,130,${0.75 * E.night})`); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.restore();
    }
    if (E.bandOn && t > E.bandOn.t0) { const p = 0.45 + 0.35 * Math.sin((t - E.bandOn.t0) * Math.PI * 3); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(192, 400, 10, 192, 400, 220); g.addColorStop(0, `rgba(255,225,140,${p * 0.5})`); g.addColorStop(1, 'rgba(255,225,140,0)'); c.fillStyle = g; c.fillRect(0, 180, 420, 340); c.restore(); }
    if (E.lights && t - E.lights < 3) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { if (Math.floor(t * 8 + i) % 2) continue; const x = 104 + i * 35, y = 336, g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(255,230,140,0.9)'); g.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60); } c.restore(); }
    // rockets, sparks, hearts, notes, confetti
    c.save(); c.lineCap = 'round';
    for (const r of E.rockets) { const u = (t - r.t0) / r.dur, n = r.path.length, i1 = Math.floor(u * (n - 1)), i0 = Math.max(0, i1 - 8); c.strokeStyle = '#fff3c4'; c.lineWidth = 6; c.globalAlpha = 0.9; c.beginPath(); for (let i = i0; i <= i1; i++) { const [x, y] = r.path[i]; i === i0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    for (const f of E.fx) { if (t < f.t0 || f.k === 'timer' || f.k === 'arc') continue; const u = (t - f.t0) / f.life;
      if (f.k === 'spark') { c.globalAlpha = 1 - u * u; c.strokeStyle = f.c; c.lineWidth = 5; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * 0.06, f.y - f.vy * 0.06); c.stroke(); }
      else if (f.k === 'conf') { c.globalAlpha = 1 - u * u; c.strokeStyle = f.c; c.lineWidth = 7; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(f.r + t * 6) * 14, f.y + Math.sin(f.r + t * 6) * 14); c.stroke(); }
      else if (f.k === 'heart') { const x = f.x + Math.sin(u * 6) * 12, y = f.y - u * 110; c.globalAlpha = 1 - u; c.fillStyle = '#d8453a'; c.beginPath(); c.moveTo(x, y + 9); c.bezierCurveTo(x - 22, y - 8, x - 8, y - 22, x, y - 8); c.bezierCurveTo(x + 8, y - 22, x + 22, y - 8, x, y + 9); c.fill(); }
      else if (f.k === 'fnote') { const x = f.x + f.dx * u + Math.sin(u * 8) * 12, y = f.y - u * 170; c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 9, 7, -0.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 8, y - 2); c.lineTo(x + 8, y - 34); c.lineTo(x + 20, y - 27); c.stroke(); }
      else if (f.k === 'bang') { c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = '#d8453a'; c.font = 'bold 54px "Patrick Hand", sans-serif'; c.fillText('!', f.x, f.y - u * 20); }
      else if (f.k === 'note') { const a = S[f.a], b = S[f.b]; const ax = a.x + a.ox + a.w / 2, ay = a.y + a.oy + (f.a === 'mom' ? 60 : 30), bx = b.x + b.ox + b.w / 2 + 70, by = b.y + b.oy + (f.b === 'mom' ? 60 : 30); const x = ax + (bx - ax) * u + Math.sin(u * 9) * 14 + 60 * Math.sin(u * Math.PI), y = ay + (by - ay) * u - Math.sin(u * Math.PI) * 60; c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 8, 6, -0.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 7, y - 2); c.lineTo(x + 7, y - 30); c.lineTo(x + 18, y - 24); c.stroke(); }
    }
    c.restore();
    { const h = (E.pointAt && t - E.pointAt.t0 < 2.6) ? E.pointAt : (E.hintOn && E.hintOn.id && t - E.hintOn.t0 < 4 ? E.hintOn : null); if (h) { let ax, ay; if (h.id === 'sea') { ax = 1150; ay = 520; } else if (h.id === 'fireworks') { ax = 800; ay = 200; } else if (h.id === 'band') { ax = 192; ay = 262; } else if (h.id === 'sky') { ax = 500; ay = 260; } else if (h.id === 'sand') { ax = 300; ay = 700; } else { const sp = S[h.id]; if (sp) { ax = sp.x + sp.ox + sp.w / 2; ay = Math.max(70, sp.y + sp.oy - (S[h.id + 'Head'] ? 70 : 6)); if (sp.w > 700) ay = sp.y + sp.h / 2; } } if (ax !== undefined) { const b = Math.abs(Math.sin(t * 5)) * 22; c.save(); c.translate(ax, ay - 16 - b); c.fillStyle = '#d8453a'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -30); c.lineTo(-10, -30); c.lineTo(-10, -64); c.lineTo(10, -64); c.lineTo(10, -30); c.lineTo(26, -30); c.closePath(); c.fill(); c.stroke(); c.restore(); } } }
    // the crayon under her finger
    if (E.ptr || E.ghost) { const { x, y } = E.ptr || E.ghost; c.save(); c.translate(x, y); c.rotate(-0.6); c.fillStyle = '#d8453a'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(12, -26); c.lineTo(12, -150); c.lineTo(-12, -150); c.lineTo(-12, -26); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f4e3c8'; c.fillRect(-12, -120, 24, 56); c.strokeRect(-12, -120, 24, 56); c.restore(); }
  };
  P.drawBanner = function (c, sp) {
    const E = this, txt = E.banners.length ? E.banners[E.bannerI % E.banners.length] : '♥  ♥  ♥  ♥  ♥';
    c.save(); c.translate(sp.x + sp.ox + sp.w / 2, sp.y + sp.oy + (sp.oy2 || 0) + sp.h / 2); if (sp.rot) c.rotate(sp.rot); c.translate(-sp.w / 2 - sp.x, -sp.h / 2 - sp.y);
    c.fillStyle = '#d8453a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = 24; c.font = `bold ${fs}px "Patrick Hand", "Comic Sans MS", sans-serif`; const mw = 186; const tw = c.measureText(txt).width; if (tw > mw) { fs = Math.max(11, fs * mw / tw); c.font = `bold ${fs}px "Patrick Hand", "Comic Sans MS", sans-serif`; }
    c.fillText(txt, 497, 115); c.restore();
  };
  // remember where her sand wall sits so the tide stops at it
  const _move = P.move; P.move = function (x, y) { const m = this.mode, was = this.ptr && [this.ptr.x, this.ptr.y]; _move.call(this, x, y); if (m === 'sand' && was) { const b = Math.floor(shoreU(x, y) * NB), d = shoreDist(x, y); if (b >= 0 && b < NB) { this.wallAt = this.wallAt || {}; if (this.wallAt[b] === undefined || d < this.wallAt[b]) this.wallAt[b] = d; } } };
  Engine.W = W; Engine.H = H;
  if (typeof module !== 'undefined') module.exports = Engine; else G.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
