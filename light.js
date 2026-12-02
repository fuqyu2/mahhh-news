// Sunlight on the cover table: one soft beam from the upper left. The magazine and the mug cast
// real shadows inside the beam (down-right, along the light), and nothing casts a shadow in the shade.
(() => {
  const C = document.getElementById('cover'); if (!C) return;
  const S = C.querySelector('canvas.shade'), G = C.querySelector('canvas.sunlit');
  const sx = S.getContext('2d'), gx = G.getContext('2d');
  const DARK = 'rgb(200,176,154)', LIT = 'rgb(255,244,226)';
  const DIR = [0.55, 0.835];                       // direction the light travels (down-right)
  let W = 0, H = 0, R = 1, t0 = performance.now();
  const MK = document.createElement('canvas'), TK = document.createElement('canvas');
  function size() { R = Math.min(devicePixelRatio || 1, 2) * 0.5; const SC = C.querySelector('.scene'); W = SC.clientWidth; H = SC.clientHeight; for (const c of [S, G, MK, TK]) { c.width = Math.round(W * R); c.height = Math.round(H * R); } }
  addEventListener('resize', size); size();
  const pt = (el) => { const r = el.getBoundingClientRect(), c = C.getBoundingClientRect(); return [r.left - c.left, r.top - c.top]; };
  function beam(t, n) {                               // the beam's corners in screen space; it drifts slowly
    const k = Math.max(W, H) / 2000, ph = 0.5 - 0.5 * Math.cos((t + (n ? 55 : 0)) * Math.PI / (n ? 190 : 150)), sw = n ? 0.45 : 1, ox = (-650 + ph * 1300) * sw * k, oy = (n ? (-200 + ph * 400) * sw : (-260 + ph * 520)) * k;   // sweeps across the table and back, 2.5 minutes each way
    const P = n ? [[49, 40], [2049, 1190], [1751, 1710], [-249, 560]] : [[-150, 380], [560, -150], [1850, 1450], [1100, 2150]];
    const cx = (W - 1600 * k) / 2, cy = (H - 2000 * k) / 2;
    return P.map(([x, y]) => [cx + x * k + ox, cy + y * k + oy]);
  }
  const poly = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); };
  function drawBeam(g, P, col, soft) {             // feathered edges: the beam is drawn in shrinking layers
    for (let i = 0; i < 7; i++) {
      const s = 1 - i * 0.022, cx = (P[0][0] + P[2][0]) / 2, cy = (P[0][1] + P[2][1]) / 2;
      const Q = P.map(([x, y]) => [cx + (x - cx) * (s + 0.06), cy + (y - cy) * (s + 0.06)]);
      g.globalAlpha = soft / 7 + (i === 6 ? 1 - soft : 0); g.fillStyle = col; poly(g, Q); g.fill();
    }
    g.globalAlpha = 1;
  }
  function frame(now) {
    const t = (now - t0) / 1000, k = Math.min(W, H) / 100;
    const mag = C.querySelector('.mag'), mx = mag.offsetLeft, my = mag.offsetTop, mw0 = mag.offsetWidth, mh0 = mag.offsetHeight;   // layout space: the canvases tilt with the table
    const corners = [[mx, my], [mx + mw0, my], [mx + mw0, my + mh0], [mx, my + mh0]];
    // third ray: always lands on her eyes (found on the cover itself, so it works on any screen), breathing a little
    const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const eu = 0.57, ev = 0.32, E = lerp(lerp(corners[0], corners[1], eu), lerp(corners[3], corners[2], eu), ev);
    const D = [0.62, 0.785], N = [-D[1], D[0]], mw = Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]);
    const hw = mw * (0.3 + 0.012 * Math.sin(t / 7)), sh = Math.sin(t / 23) * mw * 0.03, Ln = Math.max(W, H) * 1.5;
    const Ec = [E[0] + N[0] * sh, E[1] + N[1] * sh];
    const B3 = [[Ec[0] - D[0] * Ln + N[0] * hw, Ec[1] - D[1] * Ln + N[1] * hw], [Ec[0] + D[0] * Ln + N[0] * hw, Ec[1] + D[1] * Ln + N[1] * hw],
                [Ec[0] + D[0] * Ln - N[0] * hw, Ec[1] + D[1] * Ln - N[1] * hw], [Ec[0] - D[0] * Ln - N[0] * hw, Ec[1] - D[1] * Ln - N[1] * hw]];
    const BS = [beam(t, 0), beam(t, 1), B3];
    const cup = [-9999, -9999, 0];   // the mug is gone; nothing else casts a shadow
    const [x, y, r] = cup, a = Math.atan2(DIR[1], DIR[0]);
    for (const g of [sx, gx]) { g.setTransform(R, 0, 0, R, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); }
    sx.fillStyle = DARK; sx.fillRect(0, 0, W, H);
    const GLOW = ['rgba(255,215,160,.16)', 'rgba(255,220,170,.14)', 'rgba(255,228,190,.08)'];
    BS.forEach((B, bi) => {
      // this ray's light on the table: the beam, minus the shadows the magazine and mug cast in it, plus their own lit tops
      const m = MK.getContext('2d'); m.setTransform(R, 0, 0, R, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H);
      drawBeam(m, B, '#fff', 0.7);
      m.globalCompositeOperation = 'destination-out'; m.fillStyle = '#000';
      const mm = 2.4 * k; poly(m, corners.map(([cx, cy]) => [cx + DIR[0] * mm, cy + DIR[1] * mm])); m.fill();
      const L = 8 * k, ex = x + DIR[0] * L, ey = y + DIR[1] * L;
      m.beginPath(); m.arc(x, y, r, a + Math.PI / 2, a - Math.PI / 2); m.arc(ex, ey, r * 0.96, a - Math.PI / 2, a + Math.PI / 2); m.closePath(); m.fill();
      m.globalCompositeOperation = 'source-over';
      m.save(); poly(m, corners); m.clip(); drawBeam(m, B, '#fff', 0.7); m.restore();
      m.save(); m.beginPath(); m.arc(x, y, r, 0, 7); m.clip(); drawBeam(m, B, '#fff', 0.7); m.restore();
      // tint it: warm light on the shade layer, and an added glow
      for (const [g, col, op] of [[sx, bi === 2 ? 'rgba(255,240,215,.45)' : LIT, 'source-over'], [gx, GLOW[bi], 'lighter']]) {
        const tt = TK.getContext('2d'); tt.setTransform(1, 0, 0, 1, 0, 0); tt.globalCompositeOperation = 'source-over'; tt.clearRect(0, 0, TK.width, TK.height);
        tt.drawImage(MK, 0, 0); tt.globalCompositeOperation = 'source-in'; tt.fillStyle = col; tt.fillRect(0, 0, TK.width, TK.height);
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.drawImage(TK, 0, 0); g.restore();
      }
    });
    if (getComputedStyle(S).opacity === '0') return;   // light has faded out: stop drawing
    if (!C.classList.contains('gone')) setTimeout(() => requestAnimationFrame(frame), 50); else waitShow();
  }
  function waitShow() { const iv = setInterval(() => { if (!C.classList.contains('gone')) { clearInterval(iv); requestAnimationFrame(frame); } }, 400); }
  requestAnimationFrame(frame);
})();
