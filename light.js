// Sunlight on the cover table: one soft beam from the upper left. The magazine and the mug cast
// real shadows inside the beam (down-right, along the light), and nothing casts a shadow in the shade.
(() => {
  const C = document.getElementById('cover'); if (!C) return;
  const S = C.querySelector('canvas.shade'), G = C.querySelector('canvas.sunlit');
  const sx = S.getContext('2d'), gx = G.getContext('2d');
  const DARK = 'rgb(200,176,154)', LIT = 'rgb(255,244,226)';
  const DIR = [0.55, 0.835];                       // direction the light travels (down-right)
  let W = 0, H = 0, R = 1, t0 = performance.now();
  function size() { R = Math.min(devicePixelRatio || 1, 2) * 0.5; W = C.clientWidth; H = C.clientHeight; for (const c of [S, G]) { c.width = Math.round(W * R); c.height = Math.round(H * R); } }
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
    const t = (now - t0) / 1000, BS = [beam(t, 0), beam(t, 1)], k = Math.min(W, H) / 100;
    const mag = C.querySelector('.mag'), corners = [0, 1, 2, 3].map((i) => pt(mag.querySelector('.c' + i)));
    const cupImg = C.querySelector('.cup img'), cr = cupImg.getBoundingClientRect(), cc = C.getBoundingClientRect();
    const cup = [cr.left - cc.left + cr.width * 0.43, cr.top - cc.top + cr.height * 0.5, cr.width * 0.39];
    for (const [g, base] of [[sx, DARK], [gx, null]]) {
      g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H);
      if (base) { g.fillStyle = base; g.fillRect(0, 0, W, H); }
      for (const B of BS) {
      drawBeam(g, B, base ? LIT : (B === BS[1] ? 'rgba(255,220,170,.14)' : 'rgba(255,215,160,.16)'), 0.7);
      // cast shadows, only where the beam is: magazine (lies flat, short offset) and mug (taller, longer)
      g.save(); poly(g, B); g.clip();
      g.globalCompositeOperation = base ? 'source-over' : 'destination-out';
      g.fillStyle = base ? DARK : '#000';
      const m = 2.4 * k, mo = corners.map(([x, y]) => [x + DIR[0] * m, y + DIR[1] * m]);
      poly(g, mo); g.fill();
      const L = 8 * k, [x, y, r] = cup, ex = x + DIR[0] * L, ey = y + DIR[1] * L, a = Math.atan2(DIR[1], DIR[0]);
      g.beginPath(); g.arc(x, y, r, a + Math.PI / 2, a - Math.PI / 2); g.arc(ex, ey, r * 0.96, a - Math.PI / 2, a + Math.PI / 2); g.closePath(); g.fill();
      // the objects' own tops stay lit: no shadow drawn on top of the magazine or the cup
      g.globalCompositeOperation = 'source-over';
      if (base) { poly(g, corners); g.clip(); drawBeam(g, B, LIT, 0.7); }
      g.restore();
      if (base) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); drawBeam(g, B, LIT, 0.7); g.restore(); }
      else { g.save(); poly(g, B); g.clip(); g.beginPath(); poly(g, corners); g.fillStyle = 'rgba(255,215,160,.16)'; g.fill(); g.restore(); }
      }
    }
    if (!C.classList.contains('gone')) setTimeout(() => requestAnimationFrame(frame), 50); else waitShow();
  }
  function waitShow() { const iv = setInterval(() => { if (!C.classList.contains('gone')) { clearInterval(iv); requestAnimationFrame(frame); } }, 400); }
  requestAnimationFrame(frame);
})();
