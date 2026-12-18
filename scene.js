// Library scene for happybirthdaymahhh.com: the seven on the lawn of Memorial Hall Library,
// and the rock show that plays when Mom finishes the crossword.
(function (G) {
  const A = G.ART, W = A.W, H = A.H, L = A.LIB, INK = A.INK;
  const BG = ['libSky', 'libBuilding', 'libGround', 'libTrees', 'libProps', 'bear'];
  // the world around the picture, drawn at half size behind it so the drawing fills any screen
  const WB = A.WB, EXT = 0.5, EXT_PARTS = ['worldSky', 'worldGround', 'worldTrees', 'libTrees', 'libProps'];
  const SPRITES = ['mom', 'momHead', 'paper', 'matt', 'mattArm', 'mattStand', 'mattSk', 'mattSkLeg', 'carlos', 'carlosL', 'carlosR', 'cup', 'kiki', 'kikiHead', 'kikiTail',
    'tux', 'tuxHead', 'tuxTail', 'floofy', 'floofyHead', 'floofyTail', 'spidey', 'spideyHead', 'spideyTail',
    'rkSinger', 'rkSingerArmL', 'rkSingerArmR', 'rkGuitar', 'rkGuitarArmL', 'rkGuitarArmR', 'rkBass', 'rkBassArmL', 'rkBassArmR', 'rkDrums', 'rkDrumsArmL', 'rkDrumsArmR',
    'momBody', 'momArmL', 'momArmUp', 'mattArmL', 'momHood', 'momCoat', 'bflyW1', 'bflyW2', 'bflyW3', 'bflyW4', 'bflyB', 'kikiStand', 'kikiLoaf', 'tuxStand', 'tuxLoaf', 'floofyStand', 'floofyLoaf', 'spideyStand', 'spideyLoaf', 'drumKit', 'mic', 'leaf', 'leaf2', 'leaf3', 'bannerPlay', 'bannerSkate', 'bannerWon', 'icNews', 'icPencil', 'icReel', 'icPlay', 'partyHat', 'wreath', 'cake', 'petal', 'petal2'];
  const PIVOT = { carlosL: [1201, 788], carlosR: [1229, 788], momHead: [850, 712], mattArm: [624, 794], kikiTail: [813, 930], kikiHead: [850, 835], tuxTail: [332, 1085], tuxHead: [300, 1002], floofyTail: [1359, 1115], floofyHead: [1390, 1034], spideyTail: [1456, 961], spideyHead: [1480, 899],
    momArmL: [778, 748], momArmR: [922, 748], momArmUp: [922, 748], mattArmL: [494, 796], mattSkLeg: [590, 1022], rkSingerArmL: [340, 650], rkSingerArmR: [460, 650],
    rkGuitarArmL: [338, 652], rkGuitarArmR: [462, 652], rkBassArmL: [336, 652], rkBassArmR: [464, 652], rkDrumsArmL: [338, 652], rkDrumsArmR: [462, 652] };
  const RIG = {
    mom: { parts: ['momHood', 'mom', 'momCoat', 'momHead'], anchor: [850, 1112] },   // the hood and coat only show when it is cold
    matt: { parts: ['matt', 'mattArm'], anchor: [560, 1074] },
    momShow: { parts: ['momBody', 'momHead', 'momArmL', 'momArmUp'], anchor: [850, 1112] },
    mattStand: { parts: ['mattStand', 'mattArmL', 'mattArm'], anchor: [560, 1200] },
    mattSkate: { parts: ['mattSkLeg', 'mattSk', 'mattArmL', 'mattArm'], anchor: [560, 1216] },
    carlos: { parts: ['carlosL', 'carlosR', 'carlos'], anchor: [1215, 905] },
    kiki: { parts: ['kikiTail', 'kiki', 'kikiHead'], anchor: [850, 986] },
    tux: { parts: ['tuxTail', 'tux', 'tuxHead'], anchor: [300, 1100] },
    floofy: { parts: ['floofyTail', 'floofy', 'floofyHead'], anchor: [1390, 1128] },
    spidey: { parts: ['spideyTail', 'spidey', 'spideyHead'], anchor: [1480, 974] },
    singer: { parts: ['rkSinger', 'rkSingerArmL', 'rkSingerArmR'], anchor: [400, 1100] }, guitar: { parts: ['rkGuitar', 'rkGuitarArmR', 'rkGuitarArmL'], anchor: [400, 1100] },
    bass: { parts: ['rkBass', 'rkBassArmR', 'rkBassArmL'], anchor: [400, 1100] }, drummer: { parts: ['rkDrums', 'rkDrumsArmL', 'rkDrumsArmR'], anchor: [400, 1100] }, kit: { parts: ['drumKit'], anchor: [400, 1100] },
    cup: { parts: ['cup'], anchor: [800, 600] }, mic: { parts: ['mic'], anchor: [800, 600] }, paper: { parts: ['paper'], anchor: [1145, 1115] },
  };
  const CATS = ['kiki', 'tux', 'floofy', 'spidey'], CATGEO = { kiki: [0.92, -1], tux: [0.8, 1], floofy: [0.78, -1], spidey: [0.6, -1] };   // each cat's drawn size and which side its tail is on
  const TRICKS = { kiki: ['roll', 'pencil', 'stretch'], tux: ['coffee', 'pounce', 'roll'], floofy: ['tent', 'chase', 'stretch'], spidey: ['tvtop', 'zoom', 'pounce'] };   // what a cat does on its second and third tap (the first is its old trick)
  const TREE = [250, 1070], BR = [322, 704];   // the maple's foot, and the branch Matt sits on
  const CRAY = ['#d8453a', '#f6c95a', '#2a7f86', '#f08a2c', '#3f78b5', '#e9836f', '#ffffff', '#b46bd6'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  function Scene(canvas, opt = {}) {
    this.cv = canvas; this.cx = canvas.getContext('2d'); this.make = opt.make || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
    this.sp = {}; this.mode = 'landing'; this.t0 = 0; this.fx = []; this.leaves = []; this.nextGust = 2; this.audio = null; this.M = null; this.shownBursts = {};
    this.onShowEnd = opt.onShowEnd || (() => { });
    this.vw = W; this.vh = H; this.dpr = 1; this.v = { s: 1, x: 0, y: 0 }; this.btns = []; this.onCam = opt.onCam || (() => { });
  }
  const P = Scene.prototype;

  // ---- build: background canvas + one cropped sprite per part (done in small steps so the page stays responsive)
  // Opens instantly: the drawing is pre-baked into images (tools/bake.py) for each season. If they are missing, can't load,
  // or were baked from an older art.js/scene.js, the page draws everything itself, as before.
  P.build = function (done, progress) {
    const E = this;
    E.headsP = E.loadHeads();
    Promise.all([E.loadBaked(), E.headsP]).then(() => { E.baked = true; E.loadSeasons(); E.ready = true; E.landing(); done && done(); }).catch((e) => { E.baked = false; E.bakeMiss = String(e && e.message || e); E.drawAll(done, progress); });
  };
  // ---- photo-traced crayon heads: layered (base, eyes open/closed, 3 mouths, fake beard, side view), 3 crayon passes each
  // heads drawn over a body sprite (chin point in drawing units, head height chin-to-top), and head parts replaced outright
  const HEADMAP = { matt: { who: 'matt', chin: [560, 760], h: 210 }, mattStand: { who: 'matt', chin: [560, 760], h: 210 }, mattSk: { who: 'matt', chin: [560, 760], h: 210 }, mattSkate: { who: 'matt', chin: [560, 760], h: 210 }, carlos: { who: 'carlos', chin: [1215, 650], h: 125 } };
  const HEADPART = { momHead: { who: 'mom', chin: [850, 712], h: 185 }, kikiHead: { who: 'kiki', chin: [850, 842], h: 166 }, tuxHead: { who: 'tux', chin: [300, 1006], h: 146 },
    floofyHead: { who: 'floofy', chin: [1390, 1039], h: 142 }, spideyHead: { who: 'spidey', chin: [1480, 903], h: 110 } };
  P.loadHeads = async function () {
    const E = this; E.heads = {};
    await Promise.all(['matt', 'carlos', 'mom', 'kiki', 'tux', 'floofy', 'spidey'].map(async (who) => {
      try {
        const meta = await fetch('heads/' + who + '.json', { cache: 'no-cache' }).then((r) => r.json());
        const img = new Image(); img.src = 'heads/' + who + '.webp'; await img.decode();
        E.heads[who] = Object.assign(meta, { img, blinkAt: 1 + Math.random() * 4, blinks: [], meow: -9, shut: -9 });
      } catch (e) { }
    }));
    try {   // the bodies, drawn by the same tool as the heads (three crayon passes each)
      const B = await fetch('heads/bodies.json', { cache: 'no-cache' }).then((r) => r.json()); const img = new Image(); img.src = 'heads/bodies.webp'; await img.decode(); E.bodies = Object.assign(B, { img });
    } catch (e) { }
  };
  P.headState = function (who, t) {
    const E = this, h = E.heads && E.heads[who]; if (!h) return null;
    if (t > h.blinkAt) { h.blinks.push(t); h.blinkAt = t + 2.4 + Math.random() * 3.6; }
    h.blinks = h.blinks.filter((b) => t - b < 0.4);
    const R = E.react || {}, busy = who === 'matt' ? (R.matt || R.mirror || E.intro) : who === 'carlos' ? (R.carlos || R.dance) : who === 'mom' ? R.mom : true, asleep = E.mode === 'landing' && E.sleepy && !busy && !(E.staring > 0.1);
    const eyes = (asleep || t < h.shut || h.blinks.some((b) => t >= b && t - b < 0.11)) ? 'eyes_closed' : 'eyes_open';
    let m = 0; if (E.mouthOpen && E.mouthOpen[who] > t) m = 2; const T = E.talk, lvl = (env, ct) => { const v = (env || [])[Math.floor(ct * h.fps)] || 0; return v >= 6 ? 2 : v >= 3 ? 1 : 0; };
    if (T && T.who === who && T.a && !T.a.paused && !T.a.ended) m = lvl(h.env[T.src], T.a.currentTime);
    for (const B of Object.values(E.bubs || {})) { if (B.who !== who) continue; const bu = t - B.t0; if (bu >= 0 && bu < Math.min(B.dur * 0.8, 1.6 + B.text.length * 0.05)) m = [1, 2, 0, 2, 1, 0][Math.floor(bu * 9) % 6]; }
    if (who === 'mom' && E.mode === 'show' && E.audio && !E.audio.paused) m = lvl(h.env['song.mp3'], E.audio.currentTime);   // Mom sings the rock show
    const mw = t - h.meow; if (mw >= 0 && mw < 0.7) m = mw < 0.1 || mw > 0.55 ? 1 : 2;                                          // a cat's meow when tapped
    return { h, eyes, mouth: 'mouth' + m, seed: (E.beat || 0) % 3 };
  };
  // draws a head with its chin at the current origin; sx is the body's horizontal squash (a turn), so the head can swap to its side drawing
  P.drawHeadAt = function (c, M, sx) {
    const E = this, st = E.headState(M.who, E.clock || 0); if (!st) return;
    const h = st.h, k = M.h / h.views.front.hair, side = Math.abs(sx) < 0.55 && h.views.side, v = side ? 'side' : 'front', sg = Math.sign(sx) || 1, ax = Math.max(0.05, Math.abs(sx));
    c.save(); c.scale((side ? 0.92 : Math.max(ax, 0.75)) / ax * k, k);   // a turned head keeps its width
    const put = (name, dx = 0, dy = 0, sc = 1, rot = 0, al = 1) => { const L = h.layers[v + '.' + name + '.' + st.seed]; if (!L) return;
      if (sc === 1 && !rot && al === 1) c.drawImage(h.img, L[0], L[1], L[2], L[3], L[4] + dx, L[5] + dy, L[2], L[3]);
      else { c.save(); c.globalAlpha *= al; c.translate(dx, dy - 120); c.rotate(rot); c.scale(sc, sc); c.drawImage(h.img, L[0], L[1], L[2], L[3], L[4], L[5] + 120, L[2], L[3]); c.restore(); } };
    put('base'); put(st.eyes); put(st.mouth);
    if (h.eyes && CATS.includes(M.who) && E.mode === 'landing' && (E.night || 0) > 0.3 && st.eyes === 'eyes_open') { c.save(); c.globalCompositeOperation = 'lighter';   // a cat's eyes shine in the dark
      for (const [ex, ey, er] of h.eyes) { const gx = ex - er * 0.3, gy = ey - er * 0.3, g = c.createRadialGradient(gx, gy, 0, gx, gy, er * 0.9); g.addColorStop(0, `rgba(255,240,180,${0.5 * E.night / 0.78})`); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.fillRect(gx - er, gy - er, er * 2, er * 2); } c.restore(); }
    if ((M.who === 'matt' || M.who === 'carlos') && !side && E.mode === 'landing' && (E.hatP || 0) > 0.02) { const Hh = h.views.front.hair, hp = ease(E.hatP), k2 = 0.72 + 0.28 * hp, col = M.who === 'matt' ? '#e0a82e' : '#d8453a', dk = M.who === 'matt' ? '#b07f1c' : '#a52f27', wv = (i) => Math.sin(i * 4.1 + st.seed * 2.3) * 2;
      c.save(); c.translate(lerp(-Hh * 0.2, 0, hp), lerp(Hh * 1.25, -Hh * 0.62, hp) - Math.sin(Math.PI * hp) * Hh * 0.5); c.rotate((1 - hp) * -1.3); c.scale(k2, k2); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 5;   // pulled out from behind the back and up onto the head
      c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(wv(1), -Hh * 0.5, Hh * 0.085, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(-Hh * 0.42, 0); c.bezierCurveTo(-Hh * 0.44 + wv(2), -Hh * 0.36, -Hh * 0.2, -Hh * 0.47 + wv(3), 0, -Hh * 0.45); c.bezierCurveTo(Hh * 0.2, -Hh * 0.47 + wv(4), Hh * 0.44 + wv(5), -Hh * 0.36, Hh * 0.42, 0); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = dk; c.lineWidth = 3; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * Hh * 0.085, -Hh * 0.06); c.lineTo(i * Hh * 0.07 + wv(i), -Hh * 0.4 + Math.abs(i) * Hh * 0.03); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = dk; c.beginPath(); c.moveTo(-Hh * 0.45, -Hh * 0.07 + wv(6)); c.lineTo(Hh * 0.45, -Hh * 0.07 + wv(7)); c.lineTo(Hh * 0.45, Hh * 0.05 + wv(8)); c.lineTo(-Hh * 0.45, Hh * 0.05 + wv(9)); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (h.eyes && !CATS.includes(M.who) && !side && E.mode === 'landing' && E.ys && E.ys.w.summer > 0.5 && E.night < 0.3 && h.eyes.length === 2) { const [a, b] = h.eyes, r = a[2], al = clamp((E.ys.w.summer - 0.5) * 4, 0, 1); c.save(); c.globalAlpha *= al; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round';   // summer: sunglasses
      c.beginPath(); c.moveTo(a[0] + r * 1.5, a[1] - r * 0.3); c.lineTo(b[0] - r * 1.5, b[1] - r * 0.3); c.moveTo(a[0] - r * 1.7, a[1] - r * 0.4); c.lineTo(a[0] - r * 3.2, a[1] - r * 0.9); c.moveTo(b[0] + r * 1.7, b[1] - r * 0.4); c.lineTo(b[0] + r * 3.2, b[1] - r * 0.9); c.stroke();
      for (const e of [a, b]) { c.fillStyle = '#26262b'; c.beginPath(); c.ellipse(e[0], e[1] + r * 0.2, r * 1.75, r * 1.35, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(e[0] - r * 0.9, e[1] + r * 0.3); c.lineTo(e[0] - r * 0.3, e[1] - r * 0.5); c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; } c.restore(); }
    if (CATS.includes(M.who) && h.eyes && E.mode === 'landing' && (E.cold || 0) > 0.3) { const ex = (h.eyes[0][0] + h.eyes[1][0]) / 2, w = h.eyes[0][2] * 5.4, col = { kiki: '#d8453a', tux: '#3f78b5', floofy: '#2a7f86', spidey: '#f6c95a' }[M.who], y0 = h.eyes[0][1] + h.eyes[0][2] * 5.2; c.save(); c.globalAlpha *= clamp((E.cold - 0.3) * 3, 0, 1); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.fillStyle = col;   // winter: a scarf
      c.beginPath(); c.rect(ex + w * 0.2, y0 + 6, w * 0.3, w * 0.62); c.fill(); c.stroke(); c.beginPath(); c.moveTo(ex - w, y0 - 8); c.quadraticCurveTo(ex, y0 + 14, ex + w, y0 - 8); c.lineTo(ex + w, y0 + 18); c.quadraticCurveTo(ex, y0 + 40, ex - w, y0 + 18); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (M.who === 'matt' && E.beard) { const t = (E.clock || 0) - E.beard.t0; if (t >= 0) put('beard', 0, -60 * Math.exp(-t * 9), 1 + 0.2 * Math.exp(-t * 7) * Math.cos(t * 30)); }   // the fake beard slaps on with a bounce
    if (E.beardOn === M.who && E.heads.matt && h.eyes) { const mh = E.heads.matt, L = mh.layers['front.beard.' + st.seed]; if (L) { const ex = (h.eyes[0][0] + h.eyes[1][0]) / 2, ey = (h.eyes[0][1] + h.eyes[1][1]) / 2, er = h.eyes[0][2], sB = er * 8.2 / L[2]; c.save(); c.translate(ex, ey + er * 0.7); c.scale(sB, sB); c.drawImage(mh.img, L[0], L[1], L[2], L[3], -L[2] / 2, 0, L[2], L[3]); c.restore(); } }   // ...and a cat wears it
    c.restore();
  };
  P.drawHead = function (c, a) { const M = HEADMAP[a.rig]; if (!M) return; c.save(); c.translate(M.chin[0] - RIG[a.rig].anchor[0], M.chin[1] - RIG[a.rig].anchor[1]); this.drawHeadAt(c, M, a.sx || 1); c.restore(); };
  // the other three seasons (for the one-minute year) and each season's cut-out of everything that stands in front of the sky
  P.loadSeasons = async function () {
    const E = this; E.occ = {}; E.maskImg = {};
    const mask = async (sn) => { try { const m = await E.loadImg(`baked/mask-${sn}.png`); E.maskImg[sn] = m; const w = Math.ceil(m.width / 2), h = Math.ceil(m.height / 2), cv = E.make(w, h), g = cv.getContext('2d'); g.drawImage(m, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) o[i] = d[i * 4 + 3] > 90 ? 1 : 0; E.occ[sn] = { w, h, o }; } catch (e) { } };
    await mask(E.season || 'fall');
    for (const sn of SEAS) { if (!E.seasImg[sn]) { try { const [bg, ext] = await Promise.all([E.loadImg(`baked/bg-${sn}.webp`), E.loadImg(`baked/ext-${sn}.webp`)]); E.seasImg[sn] = { bg, ext }; } catch (e) { } } if (!E.maskImg[sn]) await mask(sn); }
  };
  // ---- one minute is a year: fifteen seconds a season, each with a day and a night. It starts at her real season and time of day.
  const SEAS = ['winter', 'spring', 'summer', 'fall'];
  P.startYear = function (season, night) { const i = Math.max(0, SEAS.indexOf(season)); this.year0 = night > 0.4 ? (i + 3 + 0.66) % 4 : i + 0.05; this.yearT0 = undefined; this.cycle = true; };
  P.yearState = function (t) {
    const E = this; if (E.yearT0 === undefined) E.yearT0 = t;
    if (E.dec) return { Y: 0.2, i: 0, u: 0.2, a: 'winter', b: 'winter', blend: 0, w: { winter: 1, spring: 0, summer: 0, fall: 0 }, night: 0, sun: 0.4, moon: -9, glow: 0, rain: 0 };   // December: a snowy day all month
    const Y = (E.year0 + (t - E.yearT0) / 15) % 4, i = Math.floor(Y), u = Y - i, sm = (a, b) => { const v = clamp((u - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    const a = SEAS[i], b = SEAS[(i + 1) % 4], blend = sm(0.2, 0.5), w = { winter: 0, spring: 0, summer: 0, fall: 0 }; w[a] += 1 - blend; w[b] += blend;
    return { Y, i, u, a, b, blend, w, night: 0.78 * sm(0.45, 0.57) * (1 - sm(0.9, 1)), sun: u < 0.52 ? u / 0.5 : u > 0.97 ? (u - 1) / 0.5 : -9, moon: u > 0.5 ? (u - 0.5) / 0.5 : -9,
      glow: Math.max(Math.exp(-Math.pow((u - 0.47) / 0.05, 2)), Math.exp(-Math.pow((u - 0.985) / 0.03, 2)), Math.exp(-Math.pow(u / 0.03, 2)) * 0.8), rain: a === 'spring' ? sm(0.02, 0.06) * (1 - sm(0.14, 0.2)) : 0 };
  };
  P.applyYear = function (ys, dt) {
    const E = this, cur = ys.blend > 0.5 ? ys.b : ys.a;
    if (ys.blend > 0 && !E.seasImg[ys.b]) { E.yearT0 += dt; ys.blend = 0; ys.w = { winter: 0, spring: 0, summer: 0, fall: 0 }; ys.w[ys.a] = 1; }   // the next season has not arrived yet: wait for it
    E.night = ys.night; E.season = ys.blend > 0.5 && E.seasImg[ys.b] ? ys.b : ys.a; const I = E.seasImg[E.season]; if (I) { E.bg = I.bg; E.ext = I.ext; }
    E.snowy = ys.w.winter; E.rain = ys.rain; E.sleepy = ys.night > 0.5;
    const X = E.wx, kx = X ? (ys.w[E.realSeason] || 0) : 0; E.rain = Math.max(E.rain, X ? X.rain * kx : 0); E.wxSnow = X ? X.snow * kx : 0; E.fog = X ? X.fog * kx : 0;   // the real weather in North Andover, shown while the year is in her real season
  };
  const visible = (E, x, y) => { const o = E.occ && E.occ[E.season]; if (!o) return !(x > 420 && x < 1180 && y > 140); const gx = Math.floor((x - WB.x0) / 8), gy = Math.floor((y - WB.y0) / 8); return gx < 0 || gy < 0 || gx >= o.w || gy >= o.h || !o.o[gy * o.w + gx]; };
  // the sky's own things, drawn behind the building and the trees: stars that turn, the sun and the moon crossing over
  P.drawSky = function (c, ys, t) {
    const E = this, [vx, vy, vw, vh] = E.viewRect(), path = (v) => [lerp(30, 1570, v), 800 - 760 * Math.sin(Math.PI * clamp(v, -0.2, 1.2))];
    if (ys.glow > 0.02) { const g = c.createLinearGradient(0, 250, 0, 880); g.addColorStop(0, 'rgba(255,150,80,0)'); g.addColorStop(1, `rgba(255,140,70,${0.34 * ys.glow})`); c.fillStyle = g; c.fillRect(vx - 20, 250, vw + 40, 640); }
    const n = ys.night / 0.78;
    if (n > 0.03) {
      if (!E.stars2) { E.stars2 = []; for (let i = 0; i < 650; i++) E.stars2.push([Math.sqrt(Math.random()) * 2700, Math.random() * TAU, Math.random() * 6, 1.6 + Math.random() * 1.6]); }
      const rot = ys.Y * 0.9, px = 800, py = -420; c.save(); c.fillStyle = '#fffbe8';
      for (const [r, a, ph, sz] of E.stars2) { const x = px + Math.cos(a + rot) * r, y = py + Math.sin(a + rot) * r * 0.9; if (x < vx - 5 || x > vx + vw + 5 || y < vy - 5 || y > 870 || !visible(E, x, y)) continue;
        c.globalAlpha = n * (0.5 + 0.5 * Math.sin(t * 2.2 + ph)) * clamp((880 - y) / 240, 0, 1); c.beginPath(); c.arc(x, y, sz, 0, 7); c.fill(); }
      c.restore();
    }
    const orb = (v, kind) => { const [x, y] = path(v), R = kind === 'sun' ? 62 : 50, k = E.dpr * E.v.s, S = Math.ceil(R * 2 * k);
      if (x + R < vx || x - R > vx + vw || y + R < vy) return;
      if (!E.orb || E.orb.width !== S) E.orb = E.make(S, S); const g = E.orb.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.setTransform(k, 0, 0, k, -(x - R) * k, -(y - R) * k);
      const wob = (i) => Math.sin(i * 7.3 + Math.floor(t * 8) * 2.1) * 1.3;   // the same hand-drawn shimmer as the heads
      if (kind === 'sun') { g.strokeStyle = '#e9962b'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.25; g.beginPath(); g.moveTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); g.lineTo(x + Math.cos(a) * (55 + wob(i) * 2), y + Math.sin(a) * (55 + wob(i) * 2)); g.stroke(); }
        g.fillStyle = '#fbd24a'; g.beginPath(); g.arc(x + wob(1), y + wob(2), 38, 0, TAU); g.fill(); g.strokeStyle = '#d9822b'; g.lineWidth = 3.5; g.stroke();
        g.strokeStyle = 'rgba(240,160,40,0.55)'; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x - 30 + i * 9, y + 26); g.lineTo(x - 10 + i * 9, y - 26); g.stroke(); } }
      else { g.fillStyle = '#f6f2df'; g.beginPath(); g.arc(x + wob(3), y + wob(4), 36, 0, TAU); g.fill(); g.strokeStyle = '#8f8a78'; g.lineWidth = 3; g.stroke();
        g.fillStyle = 'rgba(170,166,150,0.55)'; for (const [dx, dy, r] of [[-12, -8, 8], [10, 6, 6], [-4, 14, 4.5], [14, -14, 4]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill(); } }
      const m = E.maskImg && E.maskImg[E.season]; if (m) { g.globalCompositeOperation = 'destination-out'; g.drawImage(m, WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0); g.globalCompositeOperation = 'source-over'; }
      const halo = c.createRadialGradient(x, y, 20, x, y, 190); halo.addColorStop(0, kind === 'sun' ? 'rgba(255,225,140,0.30)' : 'rgba(225,235,255,0.22)'); halo.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = halo; c.fillRect(x - 190, y - 190, 380, 380);
      c.drawImage(E.orb, x - R, y - R, R * 2, R * 2); };
    if (ys.sun > -1) orb(ys.sun, 'sun'); if (ys.moon > -1) orb(ys.moon, 'moon');
  };
  // shadows on the lawn that swing round with the sun (and, faintly, the moon)
  P.drawShadows = function (c, ys) {
    const E = this, R = E.react, v = ys.sun > -1 && ys.sun >= 0 && ys.sun <= 1 ? ys.sun : ys.moon > -1 ? clamp(ys.moon, 0, 1) : 0, day = ys.sun > -1 && ys.night < 0.4, dir = Math.cos(Math.PI * v), up = Math.sin(Math.PI * v);
    const al = (day ? 0.2 * (0.35 + 0.65 * up) : 0.08 * up) * (day ? 1 - ys.night / 0.78 : ys.night / 0.78) * (1 - 0.6 * (E.rain || 0)); if (al < 0.01) return;
    const list = [[150, 1062, 285, 12], [1530, 1062, 285, 12], [1280, 1052, 120, 300]];
    const mt = E.mattNow(); if (!E.inTree && !R.fall && !R.climb) list.push([mt.x, mt.y + (mt === E.matt ? 34 : 14), mt === E.matt ? 150 : 290, 70]); list.push( [E.mom.x, E.mom.y + 100, 250, 76], [E.carlos.x, E.carlos.y + 2, 330, 60]);
    for (const a of [E.kiki, E.tux, E.floofy, E.spidey]) if (a && !(a === E.kiki && E.kikiLap) && !(a.oy < -30)) list.push([a.x, a.y, 90 * (a.s / 0.6), 46 * (a.s / 0.6)]);
    c.save(); c.fillStyle = `rgba(22,32,52,${al})`;
    for (const [x, y, h, w] of list) { const len = h * (0.22 + 1.05 * Math.abs(dir)), dx = Math.sign(dir || 1) * len, rx = (Math.abs(dx) + w) / 2, ry = Math.max(7, w * 0.2); c.beginPath(); c.ellipse(x + dx / 2, y + 5, rx, ry, dx > 0 ? 0.035 : -0.035, 0, TAU); c.fill(); }
    c.restore();
  };
  // the small weather: snow settled on the bear, summer fireflies, a spring shower
  P.drawWeather = function (c, ys, t) {
    const E = this;
    const wig = (k) => Math.sin(k * 5.7 + Math.floor(t * 8) * 1.9) * 1.6, dt = E.dt || 0.016;
    if (ys.w.winter > 0.04) { const lv = clamp(ys.w.winter * 1.15, 0, 1); c.save(); c.fillStyle = '#fdfeff'; c.strokeStyle = 'rgba(110,125,145,0.7)'; c.lineWidth = 2.2; c.lineJoin = 'round';
      // a blanket that follows her back, thicker as the winter goes on, with a lumpy top and soft drips; caps on her head and on the cubs
      const drift = (pts, th, lump) => { c.beginPath(); pts.forEach(([x, y], k) => { const yy = y - th * lv * (0.75 + 0.25 * Math.sin(k * 2.3 + lump)) + wig(k); k ? c.lineTo(x, yy) : c.moveTo(x, yy); });
        for (let k = pts.length - 1; k >= 0; k--) { const [x, y] = pts[k]; c.lineTo(x, y + 3 + (k % 2 ? 7 * lv : 0)); } c.closePath(); c.fill(); c.stroke(); };
      drift([[1242, 928], [1266, 926], [1290, 927], [1314, 926], [1340, 928]], 14, 0); drift([[1256, 852], [1272, 851], [1290, 852], [1308, 851], [1326, 852]], 11, 2); drift([[1246, 992], [1290, 992], [1334, 992]], 6, 4);
      c.restore(); }
    if ((E.cold || 0) > 0.05 && E.night < 0.75) { c.save(); c.fillStyle = '#ffffff';   // breath in the cold air
      ['matt', 'mom', 'carlos'].forEach((who, i) => { const ph = (t * 0.42 + i * 0.37) % 1; if (ph > 0.55) return; const q = E.headPos(who), u = ph / 0.55, x = q[0] + 26 + 34 * u, y = q[1] + 34 - 30 * u; c.globalAlpha = 0.6 * E.cold * (1 - u);
        for (const [dx, dy, r] of [[0, 0, 9], [10, -5, 7], [-8, -4, 6]]) { c.beginPath(); c.arc(x + dx * (1 + u), y + dy * (1 + u), r * (0.6 + u), 0, TAU); c.fill(); } }); c.restore(); }
    // the seasons turn: leaves come down off the trees in the fall, petals in late spring
    const crown = () => { const L = Math.random() < 0.62; return [L ? -90 + Math.random() * 520 : 1470 + Math.random() * 260, 250 + Math.random() * 390]; };
    const shed = ys.a === 'fall' ? Math.sin(Math.PI * ys.blend) * 46 : ys.a === 'spring' && ys.blend > 0.05 ? Math.sin(Math.PI * ys.blend) * 30 : ys.a === 'summer' ? ys.blend * 5 : ys.w.fall > 0.9 ? 2.5 : 0;
    if (!E.drift) E.drift = []; E.shedAcc = (E.shedAcc || 0) + shed * dt;
    while (E.shedAcc > 1 && E.drift.length < 160) { E.shedAcc -= 1; const [x, y] = crown(), pet = ys.a === 'spring'; E.drift.push({ id: pet ? (Math.random() < 0.5 ? 'petal' : 'petal2') : ['leaf', 'leaf2', 'leaf3'][Math.floor(Math.random() * 3)], x, y, gy: 1010 + Math.random() * 170, vy: 50 + Math.random() * 60, ph: Math.random() * 6, r: Math.random() * 6, vr: 1 + Math.random() * 3, s: pet ? 0.8 : 0.5 + Math.random() * 0.35, rest: 0 }); }
    E.shedAcc = Math.min(E.shedAcc, 2);
    for (const d of E.drift) { if (d.y < d.gy) { d.y += d.vy * dt; d.x += (Math.sin(t * 2.1 + d.ph) * 46 + 26) * dt; d.r += d.vr * dt; } else d.rest += dt; if (E.sp[d.id]) { c.save(); c.globalAlpha = clamp(1.6 - d.rest, 0, 1); E.drawSprite(c, d.id, d.x, d.y, d.s, d.r); c.restore(); } }
    E.drift = E.drift.filter((d) => d.rest < 1.6);
    // ...and in spring the flowers pop open one by one, on the branches and in the grass
    if (ys.a === 'winter' && ys.blend > 0.1 && ys.blend < 0.995) { if (!E.blooms) { E.blooms = []; for (let k = 0; k < 120; k++) { const tree = k < 70, q = tree ? crown() : [40 + Math.random() * 1520, 900 + Math.random() * 270]; if (!tree && q[0] > 520 && q[0] < 1030) continue; E.blooms.push([q[0], q[1], 0.15 + Math.random() * 0.6, tree ? (k % 3 ? '#f7c3d6' : '#fffafc') : ['#fffafc', '#f6d24a', '#a68ad6', '#f2b8cc'][k % 4], tree ? 9 : 6]); } }
      c.save(); c.strokeStyle = 'rgba(60,50,45,0.55)'; c.lineWidth = 1.2; const out = 1 - clamp((ys.blend - 0.86) / 0.13, 0, 1);
      for (const [x, y, th, col, r] of E.blooms) { const v = clamp((ys.blend - th) / 0.07, 0, 1); if (v <= 0) continue; const k = (v < 1 ? v + 0.5 * Math.sin(v * Math.PI) : 1) * r; c.globalAlpha = out; c.fillStyle = col;
        for (let pI = 0; pI < 5; pI++) { const a = pI / 5 * TAU + x; c.beginPath(); c.arc(x + Math.cos(a) * k * 0.62, y + Math.sin(a) * k * 0.62, k * 0.5, 0, TAU); c.fill(); c.stroke(); } c.fillStyle = '#f6c84a'; c.beginPath(); c.arc(x, y, k * 0.32, 0, TAU); c.fill(); }
      c.restore(); }
    const bf = ys.w.summer * (1 - ys.night / 0.78);
    if (bf > 0.05) { const cols = [['#f08a2c', '#f6c95a'], ['#3f78b5', '#9fd0f0'], ['#d8453a', '#f6b0a0'], ['#b46bd6', '#e3c4f2'], ['#f6c95a', '#fffdf6'], ['#2a7f86', '#9be0d6']], who = ['mom', 'carlos', 'matt'];
      c.save(); c.globalAlpha = Math.min(1, bf * 1.5); c.strokeStyle = INK; c.lineJoin = 'round';
      for (let i = 0; i < 6; i++) { let x = 220 + i * 230 + Math.sin(t * 0.33 + i * 1.9) * 170, y = 430 + (i % 3) * 110 + Math.sin(t * 0.5 + i * 2.7) * 90 + Math.sin(t * 2.3 + i) * 14; const land = i === 0 && Math.floor(t / 7) % 2 === 1, f = land ? 0.3 + 0.25 * Math.abs(Math.sin(t * 2)) : Math.abs(Math.cos((E.beat || 0) * 1.57 + i));
        if (land) { const q = E.headPos(who[Math.floor(t / 14) % 3]); x = q[0]; y = q[1] - 84; }
        const w = E.sp['bflyW' + (1 + i % 4)], bd = E.sp.bflyB; if (!w || !bd) continue;
        c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.8 + i) * 0.3); c.scale(1.2, 1.2); for (const d of [-1, 1]) { c.save(); c.scale(d * (0.22 + 0.78 * f), 1); c.drawImage(w.img, w.x - 800, w.y - 600); c.restore(); } c.drawImage(bd.img, bd.x - 800, bd.y - 600); c.restore(); }
      c.restore(); }
    const ff = ys.w.summer * (ys.night / 0.78);
    if (ff > 0.04) { c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) { const x = 80 + ((i * 263.3) % 1440) + Math.sin(t * 0.5 + i * 2.1) * 46, y = 900 + ((i * 97.7) % 250) + Math.cos(t * 0.37 + i * 1.3) * 30, p = Math.max(0, Math.sin(t * 1.7 + i * 2.6)); if (p < 0.05) continue;
        const g = c.createRadialGradient(x, y, 0, x, y, 20); g.addColorStop(0, `rgba(235,255,120,${0.9 * ff * p})`); g.addColorStop(0.25, `rgba(210,255,90,${0.45 * ff * p})`); g.addColorStop(1, 'rgba(200,255,80,0)'); c.fillStyle = g; c.fillRect(x - 20, y - 20, 40, 40); }
      c.restore(); }
  };
  P.drawRain = function (c, t) {
    const E = this, r = E.rain || 0, [vx, vy, vw, vh] = E.viewRect(); if (E.mode !== 'landing') return;
    if ((E.fog || 0) > 0.03) { const g = c.createLinearGradient(0, 300, 0, 1250); g.addColorStop(0, `rgba(240,242,244,${0.25 * E.fog})`); g.addColorStop(0.6, `rgba(240,242,244,${0.6 * E.fog})`); g.addColorStop(1, `rgba(240,242,244,${0.35 * E.fog})`); c.fillStyle = g; c.fillRect(vx, vy, vw, vh); }
    if (r < 0.02) return;
    c.save(); c.strokeStyle = 'rgba(120,150,190,0.55)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.globalAlpha = r; c.beginPath();
    for (let i = 0; i < 90; i++) { const x = vx + ((i * 173.1 + t * 260) % (vw + 80)) - 40, y = vy + ((i * 311.7 + t * 1500 + i * i * 13) % (vh + 60)) - 30; c.moveTo(x, y); c.lineTo(x - 7, y + 26); }
    c.stroke(); c.restore();
  };
  P.loadBaked = async function () {
    const E = this, get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r; });
    const [man, a, b] = await Promise.all([get('baked/manifest.json').then((r) => r.json()), get('art.js').then((r) => r.arrayBuffer()), get('scene.js').then((r) => r.arrayBuffer())]);
    const both = new Uint8Array(a.byteLength + b.byteLength); both.set(new Uint8Array(a), 0); both.set(new Uint8Array(b), a.byteLength);
    const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-1', both))].map((x) => x.toString(16).padStart(2, '0')).join('');
    if (hex !== man.hash) throw new Error('baked from older art');
    const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error(u)); i.src = u + '?' + man.hash.slice(0, 8); });
    const [bg, ext, atlas] = await Promise.all([img(`baked/bg-${E.season || 'fall'}.webp`), img(`baked/ext-${E.season || 'fall'}.webp`), img('baked/sprites.webp')]);
    E.bg = bg; E.ext = ext; E.seasImg = { [E.season || 'fall']: { bg, ext } }; E.loadImg = img;
    for (const [id, [ax, ay, w, h, x, y]] of Object.entries(man.sprites)) { const c = E.make(w, h); c.getContext('2d').drawImage(atlas, ax, ay, w, h, 0, 0, w, h); E.sp[id] = { img: c, x, y, w, h }; }
  };
  P.drawAll = function (done, progress) {
    const E = this, mk = E.make, sc = [mk(W, H), mk(W, H), mk(W, H)], small = mk(200, 150), sx = small.getContext('2d');
    const bgC = mk(W, H), bgK = mk(W, H), bc = bgC.getContext('2d'), bk = bgK.getContext('2d');
    const jobs = [];
    jobs.push(() => { for (const id of BG) { A.setSeed(11); A.drawPart(id, bc, bk, null); } A.tooth(bc, 60000, 0.4); A.tooth(bk, 20000, 0.4); E.bg = mk(W, H); const g = E.bg.getContext('2d'); A.setSeed(3); A.paper(g); g.drawImage(bgC, 0, 0); g.drawImage(bgK, 0, 0); E.feather(); });
    jobs.push(() => {
      const ew = Math.ceil((WB.x1 - WB.x0) * EXT), eh = Math.ceil((WB.y1 - WB.y0) * EXT), eC = mk(ew, eh), eK = mk(ew, eh), ec = eC.getContext('2d'), ek = eK.getContext('2d');
      for (const g of [ec, ek]) g.setTransform(EXT, 0, 0, EXT, -WB.x0 * EXT, -WB.y0 * EXT);
      for (const id of EXT_PARTS) { A.setSeed(11); A.drawPart(id, ec, ek, null); }
      for (const g of [ec, ek]) g.setTransform(1, 0, 0, 1, 0, 0);
      const k = (ew * eh) / (W * H); A.tooth(ec, Math.round(60000 * k), 0.4, ew, eh); A.tooth(ek, Math.round(20000 * k), 0.4, ew, eh);
      E.ext = mk(ew, eh); const g = E.ext.getContext('2d'); A.setSeed(5); A.paper(g, ew, eh); g.drawImage(eC, 0, 0); g.drawImage(eK, 0, 0);
    });
    const wanted = (id) => E.bakeAll || !((id === 'cake' && !E.birthday) || (id === 'wreath' && !E.holiday) || (/^petal/.test(id) && E.season !== 'spring'));   // only what today's calendar needs
    for (const id of SPRITES.filter(wanted)) jobs.push(() => {
      const cx = sc.map((c) => { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); return x; });
      A.drawPart(id, cx[0], cx[1], cx[2]);
      sx.clearRect(0, 0, 200, 150); sx.drawImage(sc[0], 0, 0, 200, 150); sx.drawImage(sc[1], 0, 0, 200, 150); sx.drawImage(sc[2], 0, 0, 200, 150);
      const d = sx.getImageData(0, 0, 200, 150).data; let x0 = 200, y0 = 150, x1 = -1, y1 = -1;
      for (let y = 0; y < 150; y++) for (let x = 0; x < 200; x++) if (d[(y * 200 + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return;
      const bx = clamp(x0 * 8 - 14, 0, W), by = clamp(y0 * 8 - 14, 0, H), bw = clamp((x1 + 1) * 8 + 14, 0, W) - bx, bh = clamp((y1 + 1) * 8 + 14, 0, H) - by;
      const img = mk(bw, bh), g = img.getContext('2d');
      const C = mk(bw, bh), K = mk(bw, bh); C.getContext('2d').drawImage(sc[0], bx, by, bw, bh, 0, 0, bw, bh); K.getContext('2d').drawImage(sc[1], bx, by, bw, bh, 0, 0, bw, bh);
      A.setSeed(bx * 7 + by); const area = (bw * bh) / (W * H); A.tooth(C.getContext('2d'), Math.round(80000 * area), 0.5, bw, bh); A.tooth(K.getContext('2d'), Math.round(30000 * area), 0.5, bw, bh);
      g.drawImage(sc[2], bx, by, bw, bh, 0, 0, bw, bh); g.drawImage(C, 0, 0); g.drawImage(K, 0, 0);
      E.sp[id] = { img, x: bx, y: by, w: bw, h: bh };
    });
    let i = 0;
    E.buildMs = [0, 0, 0];   // background, wider world, figures
    const step = () => { const t = performance.now(); while (i < jobs.length && performance.now() - t < 40) { const j0 = performance.now(); jobs[i](); E.buildMs[Math.min(i, 2)] += performance.now() - j0; i++; if (progress) progress(i / jobs.length); } if (i < jobs.length) setTimeout(step, 0); else { E.ready = true; E.landing(); done && done(); } };
    step();
  };

  // ---- actors
  P.actor = function (rig, x, y, s, o = {}) { return Object.assign({ rig, x, y, s, rot: 0, flip: 1, oy: 0, ox: 0, alpha: 1, kids: {}, vis: true }, o); };
  P.drawActor = function (c, a) {
    if (!a.vis || a.alpha <= 0) return;
    const R = RIG[a.rig], [ax, ay] = R.anchor, cy = (a.py || 0) * a.s;
    c.save(); c.globalAlpha = a.alpha; c.translate(a.x + a.ox, a.y + a.oy);
    { const X = a.x + a.ox, Y = a.y + a.oy; if (a._ck !== this.clock) { a._dx = a._px === undefined ? 0 : X - a._px; a._dy = a._py === undefined ? 0 : Y - a._py; a._px = X; a._py = Y; a._ck = this.clock; }
      const sp = Math.hypot(a._dx || 0, a._dy || 0); if (sp > 55 && sp < 700 && !/kiki|tux|floofy|spidey/.test(a.rig)) { const k = Math.min(0.32, (sp - 55) / 420), an = Math.atan2(a._dy, a._dx), cy0 = -(a.py || 120) * a.s; c.translate(0, cy0); c.rotate(an); c.scale(1 + k, 1 - k * 0.45); c.rotate(-an); c.translate(0, -cy0); } }   // a smear frame
    if (a.lean) c.rotate(a.lean);                                                     // lean: tips from the feet
    if (a.rot) { c.translate(0, -cy); c.rotate(a.rot); c.translate(0, cy); }          // rot: turns about the middle of the body (the feet, on the landing page)
    c.scale(a.s * a.flip * (a.sx || 1), a.s * (a.sy || 1));
    for (const id0 of R.parts) {
      const G0 = a.pose && CATGEO[a.rig], id = G0 && id0 === a.rig ? a.rig + (a.pose === 'stand' ? 'Stand' : 'Loaf') : id0, hd = /Head$/.test(id0);
      const off = G0 && id0 !== a.rig ? (a.pose === 'stand' ? (hd ? [-G0[1] * 52 * G0[0], 40 * G0[0]] : [G0[1] * 16 * G0[0], -62 * G0[0]]) : (hd ? [0, 42 * G0[0]] : [0, 4 * G0[0]])) : null;
      if (off) { c.save(); c.translate(off[0], off[1]); }
      try {
      const sp = this.sp[id] || this.sp[id0]; if (!sp || (a.hide && a.hide[id0])) continue;
      const kr = a.kids[id0] || 0, pv = PIVOT[id0], HP = HEADPART[id0];
      if (HP && this.heads && this.heads[HP.who]) { c.save(); if (pv && kr) { c.translate(pv[0] - ax, pv[1] - ay); c.rotate(kr); c.translate(-pv[0], -pv[1]); } else c.translate(-ax, -ay); c.translate(HP.chin[0], HP.chin[1]); this.drawHeadAt(c, HP, a.sx || 1); c.restore(); continue; }
      const BF = this.bodies, F = BF && BF.frames[id] && BF.frames[id][(this.beat || 0) % 3];
      const put = (dx, dy) => { if (F) c.drawImage(BF.img, F[0], F[1], F[2], F[3], F[4] + dx, F[5] + dy, F[2] / BF.ppu, F[3] / BF.ppu); else c.drawImage(sp.img, sp.x + dx, sp.y + dy); };
      if (pv && kr) { c.save(); c.translate(pv[0] - ax, pv[1] - ay); c.rotate(kr); put(-pv[0], -pv[1]); c.restore(); }
      else put(-ax, -ay);
      } finally { if (off) c.restore(); }
    }
    if (HEADMAP[a.rig]) this.drawHead(c, a);
    c.restore();
  };
  // screen position of an original-art point on an actor
  P.at = function (a, px, py) { return ptAt(a, px, py); };

  // ---- landing: the seven on the lawn
  // the picture's edges fade into the big background, so there is no seam
  P.feather = function () {
    const g = this.bg.getContext('2d'), f = 70; g.save(); g.globalCompositeOperation = 'destination-in';
    for (const [gx, gy, n, f0] of [[W, 0, W, f], [0, H, H, 24]]) { const lg = g.createLinearGradient(0, 0, gx, gy); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(f0 / n, '#000'); lg.addColorStop(1 - f / n, '#000'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
    g.restore();
  };

  // ---- the camera: what part of the world the screen shows, and where the buttons go, for this screen shape
  P.setView = function (cssW, cssH, dpr) {
    const E = this, d = Math.min(dpr || 1, 2, Math.sqrt(2.5e6 / (cssW * cssH)));
    if (E.viewSet && cssW === E.vw && cssH === E.vh && d === E.dpr) return; E.viewSet = true; E.vw = cssW; E.vh = cssH; E.dpr = d;
    E.cv.width = Math.round(cssW * E.dpr); E.cv.height = Math.round(cssH * E.dpr);
    E.layout(); E.goCam(E.mode === 'show' ? 'show' : 'land', true);
  };
  P.layout = function () {
    const E = this, ar = E.vw / E.vh, mode = ar < 0.8 ? 'stack' : ar > 1.9 ? 'side' : 'row';
    const cx0 = ar >= 0.66 ? 0 : ar <= 0.55 ? 150 : lerp(150, 0, (ar - 0.55) / 0.11), cx1 = W - cx0, B = [];
    E.focusLand = mode === 'stack' ? [Math.min(cx0, 24), 0, Math.min(cx1, 1440), 1290] : [0, 0, W, 1290];   // portrait: from the puzzle box to the lifeguard chair   // the buttons are gone: a newspaper, a TV and Mom's crossword are in the picture instead
    E.focusShow = [cx0, 0, cx1, 1200]; E.btnMode = mode; E.btns = B;
    B.forEach((b, i) => { b.wob = []; for (let k = 0; k < 40; k++) b.wob.push(Math.sin(k * 2.3 + i * 5.1) * 0.5 + Math.sin(k * 0.9 + i) * 0.5); });
  };
  P.fitCam = function (F) {   // the box fits the screen; spare height goes to the sky, spare width to both sides
    const E = this, fw = F[2] - F[0], fh = F[3] - F[1], s = Math.max(Math.min(E.vw / fw, E.vh / fh), E.vh / (WB.y1 - WB.y0), E.vw / (WB.x1 - WB.x0)), vw = E.vw / s, vh = E.vh / s;   // never taller or wider than the world
    return { s, x: clamp(F[0] - (vw - fw) / 2, WB.x0, WB.x1 - vw), y: clamp(F[3] - vh, WB.y0, WB.y1 - vh) };
  };
  P.goCam = function (kind, snap) {
    const E = this, to = E.fitCam(kind === 'show' ? E.focusShow || [0, 0, W, H] : E.focusLand || [0, 0, W, H]);
    if (snap || E.vw === W && E.vh === H && E.dpr === 1 && !E.focusLand) { E.v = to; E.camAnim = null; E.onCam(); return; }
    E.camAnim = { from: Object.assign({}, E.v), to, t0: performance.now() / 1000, dur: 0.9 };
  };
  P.stepCam = function () {
    const E = this, a = E.camAnim; if (!a) return;
    const u = ease(seg(performance.now() / 1000, a.t0, a.t0 + a.dur));
    E.v = { s: lerp(a.from.s, a.to.s, u), x: lerp(a.from.x, a.to.x, u), y: lerp(a.from.y, a.to.y, u) };
    if (u >= 1) E.camAnim = null; E.onCam();
  };
  P.viewRect = function () { const v = this.v; return [v.x, v.y, this.vw / v.s, this.vh / v.s]; };
  P.toWorld = function (px, py) { const v = this.v; return [v.x + px / v.s, v.y + py / v.s]; };
  P.btnScreen = function () { const v = this.v; return this.btns.map((b) => ({ id: b.id, left: (b.x - v.x) * v.s, top: (b.y - v.y) * v.s, width: b.w * v.s, height: b.h * v.s })); };

  // ---- the three buttons, drawn into the picture (the page lays real, invisible buttons over them)
  const BTN = {
    xw: (E) => (E.won ? { label: 'Watch the show again', bg: '#d8453a', fg: '#fffdf6', icon: 'icPlay' } : { label: 'Do the crossword', bg: '#fffdf6', fg: '#2b2622', icon: 'icPencil' }),
    news: () => ({ label: 'Today\u2019s good news', bg: '#f6c95a', fg: '#2b2622', icon: 'icNews' }),
    film: () => ({ label: 'Your birthday film', bg: '#2a7f86', fg: '#fffdf6', icon: 'icReel' }),
  };
  const rrPath = (c, x, y, w, h, r, wob, amp) => {   // a hand-drawn rounded box
    const pts = [], n = wob.length, per = 2 * (w + h - 4 * r) + 2 * Math.PI * r;
    for (let k = 0; k < n; k++) {
      let d = (k / n) * per, px, py; const seg_ = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
      const corner = (cx, cy, a0, dd) => [cx + Math.cos(a0 + dd / r) * r, cy + Math.sin(a0 + dd / r) * r];
      if ((d -= 0) < seg_[0]) { px = x + r + d; py = y; }
      else if ((d -= seg_[0]) < seg_[1]) [px, py] = corner(x + w - r, y + r, -Math.PI / 2, d);
      else if ((d -= seg_[1]) < seg_[2]) { px = x + w; py = y + r + d; }
      else if ((d -= seg_[2]) < seg_[3]) [px, py] = corner(x + w - r, y + h - r, 0, d);
      else if ((d -= seg_[3]) < seg_[4]) { px = x + w - r - d; py = y + h; }
      else if ((d -= seg_[4]) < seg_[5]) [px, py] = corner(x + r, y + h - r, Math.PI / 2, d);
      else if ((d -= seg_[5]) < seg_[6]) { px = x; py = y + h - r - d; }
      else { d -= seg_[6]; [px, py] = corner(x + r, y + r, Math.PI, d); }
      pts.push([px + wob[k] * amp, py + wob[(k + 7) % n] * amp]);
    }
    c.beginPath(); for (let k = 0; k <= n; k++) { const a = pts[k % n], b = pts[(k + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!k) c.moveTo(mx, my); else c.quadraticCurveTo(a[0], a[1], mx, my); } c.closePath();
  };
  P.drawButtons = function (c, t) {
    const E = this; if (!E.tex) { const tx = E.make(160, 160), g = tx.getContext('2d'); for (let i = 0; i < 260; i++) { g.strokeStyle = i % 3 ? 'rgba(255,255,255,0.5)' : 'rgba(60,40,20,0.22)'; g.lineWidth = 1 + Math.random() * 2.2; const x = Math.random() * 160, y = Math.random() * 160; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + Math.random() * 16, y - 7 - Math.random() * 9); g.stroke(); } E.tex = c.createPattern(tx, 'repeat'); }
    E.btns.forEach((b, i) => {
      const st = BTN[b.id](E), pr = E.pressed === b.id, foc = E.focus === b.id, k = pr ? 0 : foc ? 0.07 + 0.03 * Math.sin(t * 9) : 0.035 * Math.max(0, Math.sin(Math.PI * clamp((((t - i * 0.4) % 5) + 5) % 5 / 0.9, 0, 1)));
      const r = Math.min(46, b.h * 0.3), sh = b.h * 0.07, ox = pr ? sh * 0.8 : 0, oy = pr ? sh : 0;
      c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.scale(1 + k, 1 + k); c.translate(-b.w / 2, -b.h / 2);
      if (foc) { const g = 22 + 6 * Math.sin(t * 9); rrPath(c, -g, -g, b.w + 2 * g, b.h + 2 * g, r + g, b.wob, 2.2); c.fillStyle = 'rgba(255,214,60,0.95)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#2b2622'; c.stroke(); }   // glow round the button Matt is pointing at
      rrPath(c, sh * 0.8, sh, b.w, b.h, r, b.wob, 2.2); c.fillStyle = '#2b2622'; c.fill();                                  // shadow
      c.translate(ox, oy); rrPath(c, 0, 0, b.w, b.h, r, b.wob, 2.2); c.fillStyle = st.bg; c.fill();
      c.save(); c.clip(); c.globalAlpha = 0.55; c.fillStyle = E.tex; c.fillRect(0, 0, b.w, b.h); c.restore();
      c.lineWidth = 7; c.strokeStyle = '#2b2622'; c.lineJoin = 'round'; c.stroke();
      const sp = E.sp[st.icon], ih = b.h * 0.6, iw = sp ? sp.w * ih / sp.h : 0, pad = b.h * 0.22;
      if (sp) c.drawImage(sp.img, pad, (b.h - ih) / 2, iw, ih);
      // the label: one line if it fits big, otherwise two lines, whichever reads larger
      const room = b.w - pad * 2.2 - iw, F = (f) => `bold ${f}px "Patrick Hand", "Comic Sans MS", cursive`, wAt = (txt) => { c.font = F(100); return c.measureText(txt).width / 100; };
      let lines = [st.label], fs = Math.min(b.h * 0.4, room / wAt(st.label));
      if (fs < b.h * 0.34) { const ws = st.label.split(' '); let best = null; for (let q = 1; q < ws.length; q++) { const a = ws.slice(0, q).join(' '), z = ws.slice(q).join(' '), m = Math.max(wAt(a), wAt(z)); if (!best || m < best.m) best = { a, z, m }; }
        if (best) { const f2 = Math.min(b.h * 0.36, room / best.m); if (f2 > fs * 1.1) { lines = [best.a, best.z]; fs = f2; } } }
      c.font = F(fs); c.fillStyle = st.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      lines.forEach((ln, q) => c.fillText(ln, pad * 1.4 + iw + room / 2, b.h / 2 + fs * 0.04 + (q - (lines.length - 1) / 2) * fs * 1.02));
      c.restore();
    });
  };

  P.landing = function () {
    const E = this; E.mode = 'landing'; E.goCam('land'); E.t0 = performance.now() / 1000; E.fx = []; E.night = E.nightLevel || 0; E.cake = { lit: true, out: 0 }; E.cheer = null;
    E.mom = E.actor('mom', 440, 1075, 0.55);
    E.paperA = E.actor('paper', 0, 0, 1.15, { rot: -0.12 });
    E.matt = E.actor('matt', 236, 1150, 0.55);
    E.carlos = E.actor('carlos', 1760, 1100, 0.95);
    E.cupA = E.actor('cup', 0, 0, 0.95); E.cupB = E.actor('cup', 0, 0, 0.95);
    E.kiki = E.actor('kiki', 540, 1110, 0.55);
    E.tux = E.actor('tux', 612, 1238, 0.5); E.floofy = E.actor('floofy', 686, 1232, 0.5); E.spidey = E.actor('spidey', 756, 1226, 0.5);   // a cuddle on the beach towel, well up from the water
    E.cats = [E.tux, E.floofy, E.spidey]; E.catHome = E.cats.map((c) => [c.x, c.y]);
    E.paperCat = false; E.cat2 = {}; E.catTaps = E.catTaps || {}; E.inTree = null; E.mUp = false; E.kikiAuto = null; E.kikiNext = 16; E.catNext = 24; E.tapeIn = null; E.thud = 0; E.lastTap = 0;   // Tux sits on today's paper, as cats do
    E.leaves = []; E.nextGust = 3.5; E.handed = false;
    E.mattUp = E.actor('mattStand', 236, 1176, 0.55, { py: 280 }); E.react = {}; E.hat = null; E.kikiLap = false; E.birds = []; E.nextHeart = 0; E.heartsUntil = 0;
  };
  P.updateLanding = function (t, dt) {
    const E = this, m = E.mom, mt = E.matt, ca = E.carlos;
    // Carlos walks in with two coffees, hands one to Mom, then stays
    const walk = seg(t, 0.6, 6);
    ca.x = lerp(1760, 650, ease(walk)); const stepping = walk > 0 && walk < 1;
    if (stepping) { const ph = Math.floor(t * 9 / Math.PI); if (ph !== E.stepPh) { E.stepPh = ph; SFX.step(E.ground(ca.x), 0.8); } }
    ca.kids.carlosL = stepping ? Math.sin(t * 9) * 0.32 : 0; ca.kids.carlosR = stepping ? -Math.sin(t * 9) * 0.32 : 0; ca.oy = stepping ? -Math.abs(Math.sin(t * 9)) * 6 : Math.sin(t * 1.3) * 1.5;
    const plate = E.at(ca, 1092, 690), plate2 = E.at(ca, 1120, 690), hand = E.at(m, 902, 896);
    const give = seg(t, 6.6, 7.6);
    if (give <= 0) { E.cupA.x = plate[0]; E.cupA.y = plate[1]; }
    else { const k = ease(give); E.cupA.x = lerp(plate[0], hand[0], k); E.cupA.y = lerp(plate[1], hand[1], k) - Math.sin(k * Math.PI) * 60; }
    E.cupB.x = plate2[0]; E.cupB.y = plate2[1]; if (E.cupDrop) { const w = t - E.cupDrop.t0; if (w < 0.7) { E.cupB.x -= 60 * w; E.cupB.y += 520 * w * w; E.cupB.rot = -4 * w; } else if (w < 2.6) { E.cupB.alpha = 0; } else { E.cupB.alpha = clamp((w - 2.6) / 0.4, 0, 1); E.cupB.rot = 0; } } else { E.cupB.alpha = 1; }
    ca.rot = give > 0 && give < 1 ? -0.06 * Math.sin(give * Math.PI) : 0;
    // Mom: head bob over her puzzle; now and then she nudges Matt
    const cyc = (t % 11) / 11, nudge = Math.max(0, Math.sin(seg(cyc, 0.62, 0.72) * Math.PI));
    m.kids.momHead = Math.sin(t * 0.8) * 0.06 - (cyc > 0.3 && cyc < 0.62 ? 0.08 : 0);
    m.rot = -0.05 * nudge;
    // Matt leans in to peek, gets nudged back
    const peek = Math.max(0, Math.sin(seg(cyc, 0.25, 0.68) * Math.PI));
    mt.rot = 0.1 * peek - 0.05 * nudge; mt.kids.mattArm = Math.sin(t * 2.4) * 0.12 - 0.2 * peek;
    if (give >= 1) { E.cupA.x = hand[0]; E.cupA.y = hand[1]; }
    const pp = E.at(m, 850, 905); E.paperA.x = pp[0]; E.paperA.y = pp[1] + 6; E.paperA.rot = -0.12 + Math.sin(t * 1.7) * 0.02;
    // Kiki at Mom's feet: tail swish, leans her head toward Mom now and then
    const tk = E.t8 || t;   // the cats always move at the full eight drawings a second
    E.kiki.kids.kikiTail = Math.sin(tk * 1.6) * 0.25; E.kiki.kids.kikiHead = (tk % 9 > 6.5 ? -0.18 : 0) + Math.sin(tk * 0.7) * 0.03;
    E.staring = E.stare && t < E.stare && t > E.stare - 4.0 ? ease(seg(t, E.stare - 4.0, E.stare - 3.6)) * (1 - ease(seg(t, E.stare - 0.5, E.stare))) : 0;   // the beard goes on: Mom and the cats turn to look
    if (E.staring) { m.kids.momHead = lerp(m.kids.momHead, -0.24, E.staring); E.kiki.kids.kikiHead = lerp(E.kiki.kids.kikiHead, -0.3, E.staring); }
    // leaves blow up the steps and the cats chase them
    E.nextGust -= dt;
    if (E.nextGust <= 0) { E.nextGust = 7 + Math.random() * 3; const ids = { fall: ['leaf', 'leaf2', 'leaf3'], spring: ['petal', 'petal2'], winter: ['flake'], summer: ['bfly'] }[E.season || 'fall']; for (let i = 0; i < (E.season === 'summer' ? 1 : 6); i++) E.leaves.push({ id: ids[i % ids.length], x: 520 + Math.random() * 60, y: 960 + Math.random() * 60, vx: 120 + Math.random() * 60, vy: -40 - Math.random() * 30, r: Math.random() * 6, vr: (Math.random() - 0.5) * 6, life: 0, s: 0.4 + Math.random() * 0.2 }); E.chase = { t0: t }; }
    for (const lf of E.leaves) { lf.life += dt; lf.x += lf.vx * dt; lf.y += lf.vy * dt + Math.sin(lf.life * 3 + lf.r) * 0.6; lf.vy *= 0.995; lf.r += lf.vr * dt; }
    E.leaves = E.leaves.filter((lf) => lf.life < 6 && lf.x < 1700);
    E.cats.forEach((c, i) => {
      const [hx, hy] = E.catHome[i]; let k = 0;
      if (E.chase) { const u = t - E.chase.t0 - i * 0.25; k = u < 0 ? 0 : u < 1.4 ? ease(u / 1.4) : u < 3.4 ? 1 : 1 - ease((u - 3.4) / 1.6); }
      c.x = hx + k * (60 + i * 14); c.y = hy - k * 24; c.oy = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 10 + i)) * 16 : 0;
      c.kids[c.rig + 'Tail'] = Math.sin(tk * 2 + i) * 0.2; c.kids[c.rig + 'Head'] = lerp(Math.sin(tk * 0.9 + i * 2) * 0.06, -0.26, E.staring || 0);
    });
    if (E.walkIn) { const k = t > 2.6 ? 0 : 1 - ease(t / 2.6); for (const a of [mt, m, E.kiki, ...E.cats]) { a.wo = (800 - a.x) * 0.75 * k; a.ox = a.wo; a.oy = k > 0.02 ? -Math.abs(Math.sin(t * 9)) * 9 : 0; } if (t > 2.6) E.walkIn = false; }
    const cold = E.cold = clamp(((E.snowy || 0) - 0.45) / 0.25, 0, 1);   // winter: everybody shivers, Matt hugs himself, Mom puts her fur coat on
    E.hatP = clamp((E.hatP || 0) + (cold > 0.5 ? dt : -dt) / 1.1, 0, 1); E.coatP = clamp((E.coatP || 0) + (cold > 0.5 ? dt : -dt) / 1.6, 0, 1);   // hats come out from behind the back; Mom swings her coat on, then flips the hood up
    m.hide = E.coatP > 0.85 ? null : E.coatP > 0.5 ? { momHood: 1 } : { momHood: 1, momCoat: 1 }; if (E.coatP > 0 && E.coatP < 1) m.rot = Math.sin(E.coatP * Math.PI * 2) * 0.07;
    if (cold > 0) { [mt, m, ca].forEach((a, i) => { a.ox = (a.wo || 0) + Math.sin(t * 41 + i * 2) * 1.7 * cold * (0.6 + 0.4 * Math.sin(t * 1.3 + i)); }); mt.kids.mattArm = E.hatP < 1 ? lerp(2.2, -0.15, ease(E.hatP)) : lerp(mt.kids.mattArm, 1.2 + Math.sin(t * 30) * 0.03, cold); }
    else if (E.hatP > 0) mt.kids.mattArm = lerp(2.2, -0.15, ease(E.hatP));
    if (cold <= 0) { mt.ox = mt.wo || 0; m.ox = m.wo || 0; ca.ox = 0; }
    E.mouthOpen = E.mouthOpen || {};
    { const ys = E.ys, u = ys ? ys.u : -1, pu = E.prevU === undefined ? u : E.prevU; E.prevU = u;   // dusk: the porch light clicks on and Mom yawns. dawn: everybody stretches
      if (ys && pu < 0.5 && u >= 0.5) { E.porch = t; SFX.step('brick', 0.5); E.yawn = t + 0.4; }
      if (ys && pu > 0.5 && u < 0.5) { E.dawn = t; for (const w of ['tux', 'floofy', 'spidey']) if (!E.cat2[w]) E.cat2[w] = { t0: t + 0.3, kind: 'stretch' }; }
      if (E.yawn && t > E.yawn && t < E.yawn + 1.5) { E.mouthOpen.mom = t + 0.2; m.kids.momHead = -0.16 * Math.sin(Math.PI * (t - E.yawn) / 1.5); if (E.heads.mom) E.heads.mom.shut = t + 0.2; }
      if (E.dawn && t > E.dawn && t < E.dawn + 1.4) { const g = Math.sin(Math.PI * (t - E.dawn) / 1.4); for (const a of [mt, m, ca]) { a.sy = 1 + 0.07 * g; } mt.kids.mattArm = lerp(mt.kids.mattArm, -0.3, g); E.mouthOpen.matt = E.mouthOpen.carlos = t + 0.1; } else if (E.dawn && t < E.dawn + 1.6) for (const a of [mt, m, ca]) a.sy = 1; }
    // Carlos: now and then he sips his own coffee and finds it hot; and he brings Matt a cup when Matt falls out of the tree
    { const R2 = E.react, hc = E.headPos('carlos');
      if (!E.sip && t > (E.sipNext || 18) && !R2.carlos && !R2.dance && !E.cupDrop && !R2.fall && t > 9) E.sip = { t0: t };
      if (E.sip) { const u = t - E.sip.t0, g = ease(seg(u, 0, 0.7)) * (1 - ease(seg(u, 2.4, 3.0)));
        if (u > 3) { E.sip = null; E.sipNext = t + 16 + Math.random() * 14; ca.oy = 0; }
        else { E.cupB.x = lerp(E.cupB.x, hc[0] - 6, g); E.cupB.y = lerp(E.cupB.y, hc[1] + 78, g); E.cupB.rot = -0.5 * g * (u > 0.7 && u < 1.2 ? 1 : 0.3);
          if (u > 1.2 && u < 2.3) { E.mouthOpen.carlos = t + 0.1; ca.oy = -Math.abs(Math.sin((u - 1.2) * 14)) * 12; ca.ox = (ca.ox || 0) + Math.sin(u * 50) * 3; E.steam = t; } } }
      if (R2.fall) { const u = t - R2.fall.t0, g = ease(seg(u, 0.8, 1.6)) * (1 - ease(seg(u, 2.6, 3.0))); ca.x = lerp(ca.x, 470, g); if (g > 0.02 && g < 0.98) { ca.kids.carlosL = Math.sin(t * 9) * 0.3; ca.kids.carlosR = -Math.sin(t * 9) * 0.3; } const mp = E.headPos('matt'), k = ease(seg(u, 1.5, 1.9)) * (1 - seg(u, 2.9, 3.0)); E.cupB.x = lerp(E.cupB.x, mp[0] + 46, k); E.cupB.y = lerp(E.cupB.y, mp[1] + 70, k); } }
    E.dt = dt;
    E.applyReactions(t, dt);
  };


  // ---- the calendar and the clock: seasons, December decorations, night, her birthday cake ------------------
  // Night in Andover, from where the sun is: 0 in daylight, 1 once it is properly dark.
  G.sunAltitude = function (date, lat = 42.658, lon = -71.137) {
    const rad = Math.PI / 180, d = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5;
    const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24, ha = (gmst * 15 + lon) * rad - ra;
    return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
  };
  P.setNight = function (n) { this.nightLevel = n; if (this.mode === 'landing') this.night = n; };
  const LIGHTS = []; for (let i = 0; i < 6; i++) { const ty = 1050 - (110 + i * 92), half = 150 - i * 22; for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6; LIGHTS.push([1470 - half * 0.82 + u * half * 1.55, ty - 12 - u * 58, ['#ff5a4e', '#ffd84a', '#5ab0ff', '#7de07a'][(i + k) % 4], i * 6 + k]); } }
  P.drawSeason = function (c, t) {
    const E = this;
    const ha = E.ys ? clamp(E.ys.w.winter * 1.3, 0, 1) : (E.holiday ? 1 : 0);
    if (ha > 0.03 && E.sp.wreath) {   // December: a wreath on the door and lights on the tree
      c.save(); c.globalAlpha = ha; E.drawSprite(c, 'wreath', L.door[0] + L.door[2] / 2, L.door[1] + 46, 0.7, 0); c.restore();
      const n = E.night || 0; c.save();
      for (const [x, y, col, k] of LIGHTS) { const tw = 0.6 + 0.4 * Math.sin(t * 2.2 + k * 1.7); if (n > 0.2) { c.globalAlpha = n * 0.45 * tw * ha; c.fillStyle = col; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); } c.globalAlpha = (0.75 + 0.25 * tw) * ha; c.fillStyle = col; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); c.strokeStyle = '#2b2622'; c.lineWidth = 1.2; c.stroke(); }
      c.restore();
    }
  };
  // the little things a gust carries: leaves, petals, a puff of snow, a butterfly
  P.drawBit = function (c, b) {
    if (b.id === 'flake') { c.save(); c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, 5 * b.s + 2, 0, 7); c.fill(); c.restore(); return; }
    if (b.id === 'bfly') { const f = Math.abs(Math.sin(b.life * 14)), x = b.x, y = b.y + Math.sin(b.life * 5) * 16; c.save(); c.translate(x, y); c.lineWidth = 2; c.strokeStyle = '#2b2622';
      for (const d of [-1, 1]) { c.fillStyle = '#f3a63a'; c.beginPath(); c.ellipse(d * 11 * (0.3 + 0.7 * f), -6, 12 * (0.3 + 0.7 * f), 10, d * 0.4, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#f6c95a'; c.beginPath(); c.ellipse(d * 8 * (0.3 + 0.7 * f), 7, 8 * (0.3 + 0.7 * f), 6, -d * 0.3, 0, 7); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.lineWidth = 3; c.stroke(); c.restore(); return; }
    this.drawSprite(c, b.id, b.x, b.y, b.s, b.r);
  };
  // winter: snow falls over whatever the screen shows
  P.drawSnow = function (c, t, dt) {
    const E = this, lv = Math.max(E.snowy === undefined ? (E.season === 'winter' ? 1 : 0) : E.snowy, E.mode === 'landing' ? (E.wxSnow || 0) : 0); if (lv < 0.03) { E.snow = null; return; }
    const [vx, vy, vw, vh] = E.viewRect(), want = Math.round(160 * lv * Math.min(2.2, (vw * vh) / (W * H)));
    if (!E.snow) E.snow = [];
    if (E.snow.length > want + 4) E.snow.length = want;
    while (E.snow.length < want) E.snow.push({ x: vx + Math.random() * vw, y: vy + Math.random() * vh, v: 30 + Math.random() * 45, r: 2 + Math.random() * 3.5, ph: Math.random() * 6 });
    c.save(); c.fillStyle = '#ffffff';
    for (const f of E.snow) { f.y += f.v * dt; f.x += Math.sin(t * 0.8 + f.ph) * 12 * dt; if (f.y > vy + vh + 10 || f.x < vx - 20 || f.x > vx + vw + 20) { f.x = vx + Math.random() * vw; f.y = vy - 10; } c.globalAlpha = 0.85; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); }
    c.restore();
  };
  // her birthday: a cake on the bench; tap it and the candles go out and everybody cheers
  const CAKE = [548, 978, 0.55];
  P.drawCake = function (c, t) {
    const E = this; if (!E.birthday || !E.sp.cake) return;
    const [x, y, k] = CAKE, sp = E.sp.cake; if (!E.cake.lit && t - E.cake.out > 30) E.cake.lit = true;
    c.save(); c.translate(x, y); c.scale(k, k); c.drawImage(sp.img, sp.x - 800, sp.y - 600); c.restore();
    for (let i = 0; i < 5; i++) { const fx = x + (-36 + i * 18) * k, fy = y - 106 * k;
      if (E.cake.lit) { const fl = 1 + Math.sin(t * 17 + i * 2.1) * (E.cake.wait ? 0.32 : 0.12); c.save(); c.translate(fx, fy); c.scale(1, fl); const g = c.createRadialGradient(0, 2, 1, 0, 2, 16); g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-16, -14, 32, 32); c.fillStyle = '#ffb22e'; c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(5, 0, 0, 5); c.quadraticCurveTo(-5, 0, 0, -9); c.fill(); c.fillStyle = '#fff3c2'; c.beginPath(); c.ellipse(0, 1, 1.8, 3, 0, 0, 7); c.fill(); c.restore(); }
    }
  };
  // "Make a wish!" plays first; the candles go out in the pause before "Happy birthday, Ma!" (voices.js gives the moment)
  const ARM0 = Math.atan2(652 - 796, 694 - 624);   // the direction Matt's raised arm is drawn in, shoulder to hand
  P.startIntro = function () { this.intro = { a: null, t0: this.clock || 0, k: 0 }; };
  P.stopIntro = function () { const E = this; if (!E.intro) return; try { E.intro.a.pause(); } catch (e) { } E.intro = null; E.focus = null; };
  P.blowCake = function (t) {
    const E = this, cake = E.cake; if (cake.wait) return;
    if (!cake.lit) { cake.lit = true; SFX.pop(); return; }
    const v = (LN().cake || [])[0], lead = (v && v.blow) || 0;
    if (v) { E.bubble('matt', v.text); setTimeout(() => E.bubble('carlos', v.after), (lead + 0.6) * 1000); }
    if (lead) { cake.wait = true; setTimeout(() => { cake.wait = false; if (E.cake === cake) E.blowOut(E.clock); }, lead * 1000); } else E.blowOut(t);
  };
  P.blowOut = function (t) {
    const E = this;
    E.cake.lit = false; E.cake.out = t; SFX.whoosh(); setTimeout(SFX.horn, 350); setTimeout(SFX.pop, 520); E.cheer = { t0: t };
    const [x, y, k] = CAKE; for (let i = 0; i < 5; i++) E.fx.push({ k: 'dust', x: x + (-36 + i * 18) * k, y: y - 110 * k, t0: t + 0.05 * i, life: 1.4 });
    for (const d of [-1, 1]) for (let i = 0; i < 40; i++) E.fx.push({ k: 'conf', x: 800 + d * 520, y: 1000, vx: -d * (120 + Math.random() * 380), vy: -(380 + Math.random() * 420), c: CRAY[i % 8], r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, ph: Math.random() * 6, t0: t, life: 2.6 });
  };
  // ---- taps on the library page --------------------------------------------------------------------------
  // sounds made on the spot (no files): a pop, a whoosh, a boing, the cupola bell, a purr, a party horn
  const SFX = (() => {
    let ac = null;
    const ctx = () => { if (G.MUTE) return null; if (!ac) { const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return null; try { ac = new AC(); } catch (e) { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; };
    const tone = (type, f0, f1, dur, vol, at = 0) => { const a = ctx(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05); };
    const noise = (dur, f0, f1, vol, type = 'bandpass') => { const a = ctx(); if (!a) return null; const t = a.currentTime, n = Math.round(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = b; f.type = type; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(f).connect(g).connect(a.destination); src.start(t); return { a, g, t }; };
    const bufs = {};
    // ---- the lawn's own sound: wind, birds, crickets, an owl, rain, cicadas. It follows the season and the time of day.
    let amb = null;
    const ambInit = () => { const a = ctx(); if (!a) return null; if (amb) return amb;
      const out = a.createGain(); out.gain.value = 0; out.connect(a.destination);
      const n = a.sampleRate * 3, brown = a.createBuffer(1, n, a.sampleRate), white = a.createBuffer(1, n, a.sampleRate), bd = brown.getChannelData(0), wd = white.getChannelData(0); let b0 = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.985 * b0 + 0.15 * w; bd[i] = b0 * 1.5; wd[i] = w; }
      const mk = (buf, type, f, q) => { const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(out); src.start(); return { fl, g }; };
      amb = { a, out, wind: mk(brown, 'lowpass', 500, 0.4), rain: mk(white, 'highpass', 4200, 0.3), cic: mk(white, 'bandpass', 6400, 11), next: {} };
      const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 37; lg.gain.value = 0; l.connect(lg).connect(amb.cic.g.gain); l.start(); amb.cicL = lg;
      return amb; };
    const blip = (A, type, f0, f1, t, dur, vol) => { const a = A.a, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(A.out); o.start(t); o.stop(t + dur + 0.02); };
    const chirp = (A, v) => { const t0 = A.a.currentTime + 0.02, k = 2 + Math.floor(Math.random() * 4), f = 2500 + Math.random() * 2300; let t = t0;
      for (let i = 0; i < k; i++) { const up = Math.random() > 0.4; blip(A, 'sine', f * (up ? 0.86 : 1.16), f * (up ? 1.2 : 0.82), t, 0.07, v * (0.7 + Math.random() * 0.3)); t += 0.085 + Math.random() * 0.06; } };
    const cricket = (A, v) => { const t0 = A.a.currentTime + 0.02, f = 4100 + Math.random() * 500; for (let i = 0; i < 3; i++) blip(A, 'sine', f, f * 0.99, t0 + i * 0.052, 0.035, v); };
    const owl = (A, v) => { const t0 = A.a.currentTime + 0.05; for (const [d, len] of [[0, 0.28], [0.42, 0.22], [0.72, 0.55]]) { blip(A, 'sine', 372, 318, t0 + d, len, v); blip(A, 'triangle', 744, 640, t0 + d, len, v * 0.12); } };
    return {
      // o: { vol, t, night 0..1, rain 0..1, w: { fall, winter, spring, summer } }; null fades the lawn's sound out
      ambient: (o) => { if (!ac || ac.state !== 'running') return; const A = ambInit(); if (!A) return; const now = A.a.currentTime, set = (prm, v, tc = 0.5) => prm.setTargetAtTime(v, now, tc);
        if (!o) { set(A.out.gain, 0, 0.25); return; }
        set(A.out.gain, o.vol, 0.6);
        const gust = 0.5 + 0.5 * Math.sin(o.t * 0.23) * Math.sin(o.t * 0.071 + 1), wind = 0.05 + 0.07 * o.w.winter + 0.025 * o.w.fall;
        set(A.wind.g.gain, wind * (0.5 + 0.5 * gust)); set(A.wind.fl.frequency, 320 + 420 * gust + 260 * o.w.winter);
        set(A.rain.g.gain, 0.035 * o.rain);
        const cic = o.w.summer * (1 - o.night) * 0.007 * (0.55 + 0.45 * Math.sin(o.t * 0.5)); set(A.cic.g.gain, cic); set(A.cicL.gain, cic * 0.6);
        const due = (k, gap, first = 0) => { if (A.next[k] === undefined) A.next[k] = o.t + first; if (A.next[k] > o.t) return false; A.next[k] = o.t + gap; return true; };
        const day = 1 - o.night, birds = day * (0.2 + 0.8 * (o.w.spring + o.w.summer) + 0.4 * o.w.fall) * (1 - 0.7 * o.rain);
        if (birds > 0.05 && due('bird', (0.9 + Math.random() * 2.8) / birds, 0.6)) chirp(A, 0.05);
        if (o.night > 0.55 && o.w.summer + o.w.fall + 0.4 * o.w.spring > 0.3 && due('cricket', 0.5 + Math.random() * 0.45)) cricket(A, 0.022);
        if (o.night > 0.7 && due('owl', 8 + Math.random() * 8, 1.5)) owl(A, 0.06);
      },
      // a cat's meow: a voiced tone through two moving formants ("ee" sliding to "ow"); each cat has its own pitch and length
      meow: (who) => { const a = ctx(); if (!a) return; const P = { kiki: [430, 0.78, 0.9], tux: [560, 0.62, 1], floofy: [650, 0.55, 1.05], spidey: [820, 0.36, 1.15] }[who] || [560, 0.6, 1], f = P[0] * (0.94 + Math.random() * 0.12), d = P[1] * (0.9 + Math.random() * 0.2), fm = P[2], t = a.currentTime + 0.01;
        const src = a.createOscillator(), lp = a.createBiquadFilter(), vib = a.createOscillator(), vg = a.createGain(), out = a.createGain(), cmp = a.createDynamicsCompressor();
        src.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.3;
        const pc = new Float32Array(24); for (let i = 0; i < 24; i++) { const u = i / 23; pc[i] = f * (0.72 + 0.62 * Math.sin(Math.PI * Math.pow(u, 0.62)) - 0.2 * u); } src.frequency.setValueCurveAtTime(pc, t, d);   // up into the "e", sliding down through the "ow"
        vib.frequency.value = 6.5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.022, t + d * 0.5); vib.connect(vg).connect(src.frequency);
        src.connect(lp);
        for (const [f0, f1, f2, q, g0] of [[380, 1150, 620, 5, 1], [1900, 2500, 1150, 7, 0.8], [3300, 3600, 2700, 9, 0.35]]) { const b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; b.Q.value = q; g.gain.value = g0;
          b.frequency.setValueAtTime(f0 * fm, t); b.frequency.linearRampToValueAtTime(f1 * fm, t + d * 0.28); b.frequency.linearRampToValueAtTime(f2 * fm, t + d); lp.connect(b).connect(g).connect(out); }
        const nb = a.createBuffer(1, Math.round(a.sampleRate * d), a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; const ns = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(); ns.buffer = nb; nf.type = 'bandpass'; nf.frequency.value = 2600 * fm; nf.Q.value = 1.2; ng.gain.value = 0.035; ns.connect(nf).connect(ng).connect(out);
        const env = new Float32Array(24); for (let i = 0; i < 24; i++) { const u = i / 23; env[i] = 0.0001 + 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 1.4) * (u < 0.12 ? 0.45 + u * 4.6 : 1); } out.gain.setValueCurveAtTime(env, t, d);
        out.connect(cmp).connect(a.destination); src.start(t); vib.start(t); ns.start(t); src.stop(t + d + 0.05); vib.stop(t + d + 0.05); ns.stop(t + d + 0.05); },
      // a footstep: soft on grass, a click on the brick path, a crunch in snow
      step: (kind, v = 1) => { if (kind === 'brick') { noise(0.05, 1500, 700, 0.08 * v); tone('sine', 190, 90, 0.06, 0.06 * v); } else if (kind === 'snow') { noise(0.15, 2600, 1200, 0.07 * v); noise(0.06, 600, 300, 0.05 * v, 'lowpass'); } else noise(0.1, 420, 170, 0.11 * v, 'lowpass'); },
      unlock: () => { ctx(); if (!SFX.warm) { SFX.warm = true; warmVoices(); } },
      load: (u) => { const a = ctx(); if (!a || bufs[u]) return; bufs[u] = 1; fetch(u).then((r) => r.arrayBuffer()).then((ab) => new Promise((ok, no) => a.decodeAudioData(ab, ok, no))).then((b) => { bufs[u] = b; }).catch(() => { delete bufs[u]; }); },
      clip: (u, delay = 0) => { const a = ctx(), b = bufs[u]; if (!a || !b || b === 1) return false; const src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(a.currentTime + delay); return true; },
      pop: () => { }, _pop: () => tone('sine', 700, 140, 0.12, 0.35),
      whoosh: () => { }, _whoosh: () => noise(0.35, 300, 2400, 0.22),
      boing: () => { }, _boing: () => { const a = ctx(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(); o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.45); l.frequency.value = 16; lg.gain.setValueAtTime(40, t); lg.gain.exponentialRampToValueAtTime(1, t + 0.45); l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(a.destination); o.start(t); l.start(t); o.stop(t + 0.55); l.stop(t + 0.55); },
      bell: () => { [[1, 1.8, 0.28], [2.76, 1.0, 0.1], [5.4, 0.7, 0.06], [8.93, 0.45, 0.03]].forEach(([m, d, v]) => tone('sine', 660 * m, 660 * m * 0.999, d, v)); },
      purr: () => { const r = noise(1.3, 240, 170, 0.14, 'lowpass'); if (!r) return; const l = r.a.createOscillator(), lg = r.a.createGain(); l.frequency.value = 24; lg.gain.value = 0.07; l.connect(lg).connect(r.g.gain); l.start(r.t); l.stop(r.t + 1.3); },
      horn: () => { }, _horn: () => tone('sawtooth', 420, 560, 0.32, 0.08),
      slide: () => { }, _slide: () => tone('sine', 1100, 320, 0.7, 0.12),
    };
  })();
  G.SFX = SFX;
  // one audio element per recording, loaded on her first tap so each line starts the moment she taps
  const VA = {}, voice = (src) => VA[src] || (VA[src] = Object.assign(new Audio(src), { preload: 'auto' }));
  const warmVoices = () => { for (const v of (LN().carlos || [])) if (v && v.sfx) { try { SFX.load(v.sfx); } catch (e) { } } };
  const VO = {};   // tapping you, Carlos or a cat plays their recordings in turn (voices.js lists them)
  const LN = () => G.LINES || {};
  P.bubble = function (who, text, dur) { const E = this; if (!text || E.skOnly) return; E.bubs = E.bubs || {}; const now = E.clock || 0, d = Math.max(4, dur || 0, 1.8 + text.length * 0.075), start = Math.max(now, (E.bubEnd || 0) + 1);
    if (start - now > 6) return;   // too much backed up: drop the line rather than make her wait
    E.bubs[who + '#' + start.toFixed(2)] = { who, text, t0: start, dur: d }; E.bubEnd = start + d; };
  P.say = function (who) { const list = LN()[who]; if (!Array.isArray(list) || !list.length) return false; const i = (VO[who] = ((VO[who] === undefined ? -1 : VO[who]) + 1) % list.length), it = list[i];
    this.bubble(who, typeof it === 'string' ? it : it.text); return typeof it === 'string' ? {} : it; };
  P.sayList = function (who, key) { const L = (LN()[who] || {})[key]; if (!L) return; const k = who + '.' + key, arr = [].concat(L), i = (VO[k] = ((VO[k] === undefined ? -1 : VO[k]) + 1) % arr.length); this.bubble(who, arr[i]); };

  P.mattNow = function () { const E = this, R = E.react || {}; return (R.matt || R.mirror || E.intro || E.mUp) ? E.mattUp : E.matt; };
  P.sayIdx = function (who, i) { const M = LN().matt || {}; if (who === 'matt') this.bubble('matt', i === 0 ? M.watch : M.tada); return true; };
  // is the world point (wx, wy) on this actor's drawing?
  P.hitActor = function (a, wx, wy) {
    if (!a || a.alpha <= 0 || a.vis === false) return false;
    const R = RIG[a.rig], [ax, ay] = R.anchor, cy = (a.py || 0) * a.s;
    let x = wx - (a.x + (a.ox || 0)), y = wy - (a.y + (a.oy || 0));
    if (a.lean) { const c = Math.cos(-a.lean), s = Math.sin(-a.lean); [x, y] = [x * c - y * s, x * s + y * c]; }
    if (a.rot) { y += cy; const c = Math.cos(-a.rot), s = Math.sin(-a.rot); [x, y] = [x * c - y * s, x * s + y * c]; y -= cy; }
    x /= a.s * (a.flip || 1) * (a.sx || 1); y /= a.s * (a.sy || 1);
    for (const id of R.parts) { const HP = HEADPART[id]; if (HP && Math.abs(x + ax - HP.chin[0]) < HP.h * 0.45 && y + ay < HP.chin[1] + 6 && y + ay > HP.chin[1] - HP.h) return true; }
    const HM = HEADMAP[a.rig]; if (HM && Math.abs(x + ax - HM.chin[0]) < HM.h * 0.42 && y + ay < HM.chin[1] + 10 && y + ay > HM.chin[1] - HM.h) return true;
    for (let i = R.parts.length - 1; i >= 0; i--) {
      const id = R.parts[i], sp = this.sp[id]; if (!sp || (a.hide && a.hide[id])) continue;
      let px = x + ax, py = y + ay; const kr = (a.kids || {})[id], pv = PIVOT[id];
      if (pv && kr) { const c = Math.cos(-kr), s = Math.sin(-kr), dx = px - pv[0], dy = py - pv[1]; px = pv[0] + dx * c - dy * s; py = pv[1] + dx * s + dy * c; }
      const ix = Math.floor(px - sp.x), iy = Math.floor(py - sp.y); if (ix < 0 || iy < 0 || ix >= sp.w || iy >= sp.h) continue;
      if (!sp.ctx) sp.ctx = sp.img.getContext('2d');
      if (sp.ctx.getImageData(ix, iy, 1, 1).data[3] > 40) return true;
    }
    return false;
  };
  // a tap at world (wx, wy): starts that character's trick; returns 'xw' when the banner or Mom's newspaper was tapped
  P.tapAt = function (wx, wy) {
    const E = this; if (E.mode !== 'landing' || !E.ready || E.intro) return null;
    { const [mx, my, mf] = E.magAt(); if (Math.abs(wx - mx) < 90 * mf + 14 && Math.abs(wy - my) < 62 * mf + 14) return 'mag'; }   // her magazine wins over the skaters standing on it
    { const tp = E.tapeTap(wx, wy); if (tp) return tp; }   // one of Matt's tapes on the pond
    if (E.skOnly && !E.skate) { const hit = E.rinkTap(wx, wy); if (hit) return hit; }
    const t = E.clock || 0, R = E.react;
    if (E.birthday && Math.abs(wx - CAKE[0]) < 46 && wy > CAKE[1] - 72 && wy < CAKE[1] + 6) { E.blowCake(t); return 'cake'; }
    for (const id of ['mag', 'news', 'film']) { const b = E.propBox(id); if (wx > b.x && wx < b.x + b.w && wy > b.y && wy < b.y + b.h) { E.lastTap = t;
      if (id === 'news' && E.paperCat) { E.paperCat = false; const k = E.cats.indexOf(E.tux); if (k >= 0) E.catHome[k] = [PROP.news[0] + 236, PROP.news[1] + 8]; if (E.heads.tux) E.heads.tux.meow = t; SFX.meow('tux'); return 'cat'; }
      if (id === 'mag') return 'mag';
      if (id === 'film') { if (E.tapeIn) return null; E.tapeIn = { t0: t }; E.tapeClunk = 0; } return id; } }
    E.lastTap = t;
    if (E.beardOn === 'bear' && Math.hypot(wx - BEAR[0], wy - BEAR[1]) < 62) { E.dropBeard(BEAR[0], BEAR[1] + 16); SFX.pop(); return 'bear'; }
    const cand = [['matt', E.mattNow()], ['kiki', E.kiki], ['cup', E.cupA], ['paper', E.paperA], ['mom', E.mom], ['cupB', E.cupB], ['carlos', E.carlos], ['tux', E.tux], ['floofy', E.floofy], ['spidey', E.spidey]];
    let who = null;
    for (const r of [0, 14, 28]) {
      const pts = r ? [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]] : [[0, 0]];
      for (const [id, a] of cand) if (pts.some(([dx, dy]) => E.hitActor(a, wx + dx, wy + dy))) { who = id; break; }
      if (who) break;
    }
    if (!who) { const [bx, by, bw, bh] = E.bnRect || [-9e9, 0, 0, 0]; if (wx > bx - 20 && wx < bx + bw + 20 && wy > by - 20 && wy < by + bh + 24) return 'xw'; if (wx > 744 && wx < 856 && wy > 20 && wy < 172) who = 'bell'; }
    if (!who) return null;
    if (who === 'paper') return 'xw';
    if (E.skOnly) return null;   // December: the characters are out skating; only a tap on a skater does anything
    if (who === 'cup') who = 'mom'; if (who === 'cupB') who = 'carlos';
    if (CATS.includes(who) && E.heads && E.heads[who]) { E.heads[who].meow = t + 0.05; E.heads[who].shut = t + 1.1; SFX.meow(who); { const q = E.headPos(who); for (let i = 0; i < 4; i++) E.fx.push({ k: 'heart', x: q[0] + (Math.random() - 0.5) * 50, y: q[1] - 30 - i * 14, s: 10 + Math.random() * 7, c: i % 2 ? '#e2536b' : '#f08fa6', ph: Math.random() * 6, t0: t + i * 0.12, life: 1.6 }); } if (E.beardOn === who) { const q = E.headPos(who); E.dropBeard(q[0], q[1]); }   // a meow face; the beard falls off
      if (E.cat2[who]) return who; const k = ((E.catTaps[who] = (E.catTaps[who] || 0) + 1) - 1) % 4; if (k && !R[who]) { E.cat2[who] = { t0: t, kind: TRICKS[who][k - 1] }; return who; } }   // each cat has three tricks, one per tap
    if (who === 'mom') { const mk = ((E.momTap = (E.momTap || 0) + 1) - 1) % 4; if (mk) { E.momDo = { t0: t, kind: mk === 1 && !(E.cold > 0.5) ? 'wave' : mk === 3 ? 'show' : 'kiss' }; E.sayList('mom', E.momDo.kind); if (E.momDo.kind === 'kiss') E.heartsUntil = t + 2.4; return who; } }
    if (who === 'mom') { if (!E.hat) E.hat = { t0: t }; R.mom = { t0: t }; E.sayList('mom', 'hat'); SFX.pop(); setTimeout(SFX.horn, 140); const q = E.hatPos(); for (let i = 0; i < 46; i++) E.fx.push({ k: 'conf', x: q[0], y: q[1] - 40, vx: (Math.random() - 0.5) * 520, vy: -(260 + Math.random() * 380), c: CRAY[i % 8], r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, ph: Math.random() * 6, t0: t, life: 2.2 }); }
    else if (who === 'matt') { if (!R.act) E.startAct('matt'); }
    else if (who === 'mattOLD') { if (!R.matt && !R.mirror && !R.climb && !R.fall) { const h = E.heads && E.heads.matt, st = E.mattStage || 0; if (h) h.blinks.push(t + 0.05, t + 0.28);
        if (st === 0 && h) { E.mattStage = 1; R.mirror = { t0: t }; E.stare = t + 4.9; SFX.pop(); }                 // first tap: the mirror and the fake beard
        else if (st <= 1) { E.mattStage = 2; R.matt = { t0: t }; E.sayIdx('matt', 0); }                              // second: "Man, watch this", the one flip, "Ta-da!"
        else if (!E.inTree) { R.climb = { t0: t }; E.momShake = t + 1.0; E.sayList('matt', 'climb'); }                                            // after that: up the maple he goes...
        else { R.fall = { t0: t }; setTimeout(() => E.sayList('matt', 'fall'), 1500); } } }                                                                                 // ...and out of it again
    else if (who === 'carlos') { if (t > 6.2 && !R.act && !R.dance) E.startAct('carlos'); }
    else if (who === 'carlosOLD') { if (t > 6.2 && !R.carlos && !R.dance) { const v = E.say('carlos'); if (v && v.act === 'dance') { R.dance = { t0: t, len: v.len || 3.5 }; if (v.sfx) SFX.clip(v.sfx, v.len || 3.5); } else { R.carlos = { t0: t }; SFX.whoosh(); } } }
    else if (who === 'kiki') { if (!R.kiki) { E.kikiLap = !E.kikiLap; R.kiki = { t0: t, to: E.kikiLap ? 'lap' : 'feet' }; SFX.boing(); if (E.kikiLap) E.say('kiki'); } }
    else if (who === 'tux') { if (!R.tux) { R.tux = { t0: t }; E.say('tux'); SFX.boing(); } }
    else if (who === 'floofy') { if (!R.floofy) { R.floofy = { t0: t }; E.say('floofy'); SFX.whoosh(); } }
    else if (who === 'spidey') { if (!R.spidey) { R.spidey = { t0: t }; E.say('spidey'); SFX.whoosh(); } }
    else if (who === 'bell') { SFX.bell(); for (let i = 0; i < 4; i++) E.birds.push({ t0: t + i * 0.16, x: 800 + (i - 1.5) * 14, y: 132, vx: (i % 2 ? 1 : -1) * (150 + i * 45), vy: -(120 + i * 30), ph: i * 1.7 }); }
    return who;
  };
  // ---- the three things to tap, in the picture: today's paper on the grass, a TV with a VHS tape, and Mom's crossword
  const PROP = { news: [1262, 1170], tv: [900, 1122], tape: [1024, 1160], mag: [612, 1168] };
  // ---- Matt's two behind-the-scenes tapes from when he was 17: two old TVs left out on the pond, each showing its own tape; a tap opens it in a plain player
  // on the ice all winter (left of the bare maple, clear of the skaters and the igloo crew); the rest of the year they sit stacked on the sand at the far left
  const TAPES = [{ id: 'tapeU', ice: [76, 744, 0.48], sand: [74, 900, 0.5], img: 'tapes/uninvited-tv.webp?v=1', tag: 'UNINVITED', wood: '#8a5a32', tilt: -0.04 },
    { id: 'tapeF', ice: [168, 838, 0.58], sand: [72, 1006, 0.56], img: 'tapes/freemind-tv.webp?v=1', tag: 'FREE YOUR MIND', wood: '#6d7f93', tilt: 0.03 }];
  for (const T of TAPES) { T.pic = new Image(); T.pic.src = T.img; }
  P.tapeAt = function (T) { return this.isWinter() ? T.ice : T.sand; };
  P.tapeBox = function (T) { const [x, y, s] = this.tapeAt(T); return { x: x - 130 * s, y: y - 280 * s, w: 260 * s, h: 300 * s }; };
  P.tapeTap = function (wx, wy) { const E = this; for (const T of TAPES.slice().reverse()) { const b = E.tapeBox(T); if (wx > b.x && wx < b.x + b.w && wy > b.y && wy < b.y + b.h) { E.tapeHit = { id: T.id, t0: E.clock || 0 }; E.lastTap = E.clock || 0; return T.id; } } return null; };
  P.drawTapes = function (c, t) { const E = this, idle = t - (E.lastTap || 0), wint = E.isWinter();
    const wb = (k) => Math.sin(k * 5.3 + (E.beat || 0) % 3 * 2.1) * 1.1;
    const box = (x, y, w, h, fill, lw) => { c.beginPath(); c.moveTo(x + wb(x), y + wb(y)); c.lineTo(x + w + wb(x + 1), y + wb(y + 2)); c.lineTo(x + w + wb(x + 3), y + h + wb(y + 4)); c.lineTo(x + wb(x + 5), y + h + wb(y + 6)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    (wint ? [0, 1] : [1, 0]).forEach((i) => { const T = TAPES[i], [x, y, s] = E.tapeAt(T), H = E.tapeHit && E.tapeHit.id === T.id ? t - E.tapeHit.t0 : 9, jump = H < 0.5 ? Math.sin(Math.PI * H / 0.5) * 26 : 0, u = ((t + i * 4.5) % 9) / 0.5, hop = idle > 6 && u < 1 ? Math.sin(u * Math.PI) * 10 : 0;
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = wint ? 'rgba(61,106,138,0.22)' : 'rgba(20,30,40,0.2)'; c.beginPath(); c.ellipse(0, 4, 130, 13, 0, 0, TAU); c.fill();   // its shadow on the ice
      c.translate(0, -jump - (wint ? hop : 0)); c.rotate(wint ? T.tilt : (i ? 0.01 : -0.03));
      c.strokeStyle = INK; c.lineWidth = 4.4; for (const d of [-1, 1]) { if (!wint && i) continue; c.beginPath(); c.moveTo(d * 14, -186); c.lineTo(d * (60 + i * 8), -262 + wb(d + i)); c.stroke(); c.beginPath(); c.moveTo(d * 70, -22); c.lineTo(d * 86, 2); c.stroke(); }
      box(-108, -190, 216, 172, T.wood, 4.4); box(-92, -176, 150, 116, '#20242c', 4);
      c.save(); c.beginPath(); c.rect(-88, -172, 142, 108); c.clip();   // the tape playing on its screen: four moments from it, one after another
      const P2 = T.pic; if (P2.complete && P2.naturalWidth) { const f = Math.floor((t + i * 1.3) / 2.6) % 4, fw = P2.naturalWidth / 4; c.drawImage(P2, f * fw, 0, fw, P2.naturalHeight, -88, -172, 142, 108); }
      else { c.fillStyle = '#3553ff'; c.fillRect(-88, -172, 142, 108); }
      c.fillStyle = 'rgba(0,0,0,0.16)'; for (let k = -172; k < -64; k += 6) c.fillRect(-88, k, 142, 2);   // scan lines
      c.fillStyle = `rgba(255,255,255,${0.06 + 0.05 * Math.sin(t * 9 + i)})`; c.fillRect(-88, -172, 142, 108);
      c.fillStyle = 'rgba(255,253,246,0.88)'; c.beginPath(); c.moveTo(-32, -138); c.lineTo(0, -118); c.lineTo(-32, -98); c.closePath(); c.fill(); c.lineWidth = 3; c.stroke();   // a play arrow
      c.fillStyle = '#e2536b'; c.beginPath(); c.arc(-74, -158, 6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 15px "Patrick Hand", cursive'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('REC', -64, -157);
      c.restore();
      c.fillStyle = '#f4efe2'; for (const k of [0, 1]) { c.beginPath(); c.arc(84, -156 + k * 30, 10, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke(); }
      box(-92, -50, 150, 16, '#1b1b1b', 3);
      c.save(); c.translate(-10, wint || !i ? -207 : -2); c.rotate(-0.05 + i * 0.07); box(-80, -15, 160, 30, '#fffdf6', 3); c.fillStyle = INK; c.font = `bold ${T.tag.length > 10 ? 19 : 22}px "Patrick Hand", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T.tag, 0, 1, 150); c.restore();   // his masking-tape label on top
      if (wint) { c.fillStyle = '#ffffff'; c.strokeStyle = '#9cc3dc'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-110, -190); c.quadraticCurveTo(-60, -206, -40, -194); c.lineTo(110, -194); c.quadraticCurveTo(116, -186, 108, -184); c.lineTo(-108, -184); c.closePath(); c.fill(); }   // a little snow on the set
      c.restore(); });
    { const [x1, y1] = E.tapeAt(TAPES[0]), [x2, y2] = E.tapeAt(TAPES[1]), ax = Math.max(140, (x1 + x2) / 2 + 4), on = !!(E.tapeHit && t - E.tapeHit.t0 < 0.6), wg = Math.sin(t * 6 + 2) * (idle > 6 || on ? 3 : 0.8), ly = Math.min(y1 - 170, y2 - 210) - 70;   // "Matt at 17!" over the pair
      c.save(); c.translate(ax + wg, ly); c.rotate(-0.06 + wg * 0.01); c.font = 'bold 50px "Patrick Hand", "Comic Sans MS", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = INK; c.strokeText('Matt at 17!', 0, 0); c.fillStyle = on ? '#f6c95a' : '#fffdf6'; c.fillText('Matt at 17!', 0, 0); c.restore();
      c.lineWidth = 3; for (const [tx, ty] of (wint ? [[x1 + 4, y1 - 150], [x2 + 20, y2 - 190]] : [[x1 + 30, y1 - 140]])) for (const [lw, col] of [[8, INK], [4, on ? '#f6c95a' : '#fffdf6']]) { c.lineWidth = lw; c.strokeStyle = col; const sx = ax + (tx - ax) * 0.3, sy = ly + 30; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + tx) / 2 + (tx < ax ? -14 : 14), (sy + ty) / 2, tx, ty); c.stroke(); const an = Math.atan2(ty - (sy + ty) / 2, tx - ((sx + tx) / 2 + (tx < ax ? -14 : 14))); c.beginPath(); c.moveTo(tx - Math.cos(an - 0.5) * 16, ty - Math.sin(an - 0.5) * 16); c.lineTo(tx, ty); c.lineTo(tx - Math.cos(an + 0.5) * 16, ty - Math.sin(an + 0.5) * 16); c.stroke(); } }
    c.restore(); };
  const MAGIMG = new Image(); MAGIMG.src = 'cover-thumb.webp';   // her magazine, lying on the ground at her feet
  // where her magazine lies: right at Mom's feet, wherever she is (skating on the pond in winter); it glides after her, never jumps
  P.magAt = function () { const E = this, sk = E.skOnly && E.rink && E.rink.find((k) => k.id === 'mom' && k.a), a = sk ? sk.a : E.mom, f = (a.s || 0.55) / 0.55 * 1.15;
    const p = [a.x - 6 * f, a.y + 30 * f, f]; E.magP = p; return p; };
  P.propBox = function (id) { const E = this; if (id === 'xw') { const r = E.bnRect; return r ? { x: r[0], y: r[1], w: r[2], h: r[3] } : { x: E.paperA.x - 120, y: E.paperA.y - 90, w: 240, h: 180 }; } if (id === 'mag') { const [x, y, f] = E.magAt(); return { x: x - 120 * f - 20, y: y - 100 * f - 20, w: 240 * f + 40, h: 200 * f + 40 }; } if (id === 'news') return { x: PROP.news[0] - 160, y: PROP.news[1] - 100, w: 320, h: 196 }; if (id === 'film') return { x: PROP.tv[0] - 118, y: PROP.tv[1] - 206, w: 310, h: 262 };
    return { x: E.paperA.x - 120, y: E.paperA.y - 100, w: 240, h: 190 }; };
  P.drawProps = function (c, t) {
    const E = this, wb = (k) => Math.sin(k * 5.3 + (E.beat || 0) % 3 * 2.1) * 1.1, INKC = INK, idle = t - (E.lastTap || 0), hop = (ph) => { const u = ((t + ph) % 9) / 0.5; return idle > 6 && u < 1 ? Math.sin(u * Math.PI) : 0; };
    const box = (x, y, w, h, fill, lw = 3) => { c.beginPath(); c.moveTo(x + wb(x), y + wb(y)); c.lineTo(x + w + wb(x + 1), y + wb(y + 2)); c.lineTo(x + w + wb(x + 3), y + h + wb(y + 4)); c.lineTo(x + wb(x + 5), y + h + wb(y + 6)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } c.lineWidth = lw; c.strokeStyle = INKC; c.stroke(); };
    const label = (txt, x, y, tx, ty, ph, on, fs = 44) => { const wg = Math.sin(t * 6 + ph) * (idle > 6 || on ? 3 : 0.8); c.save(); c.translate(x + wg, y); c.rotate(-0.06 + wg * 0.01); c.font = `bold ${fs}px "Patrick Hand", "Comic Sans MS", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 9; c.strokeStyle = INKC; c.strokeText(txt, 0, 0); c.fillStyle = on ? '#f6c95a' : '#fffdf6'; c.fillText(txt, 0, 0); c.restore();
      c.save(); c.strokeStyle = INKC; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round'; const ax = x + (tx - x) * 0.25, ay = y + 30; for (const [lw, col] of [[8, INKC], [4, on ? '#f6c95a' : '#fffdf6']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + tx) / 2 + 26, (ay + ty) / 2, tx, ty); c.stroke(); const an = Math.atan2(ty - (ay + ty) / 2, tx - ((ax + tx) / 2 + 26)); c.beginPath(); c.moveTo(tx - Math.cos(an - 0.5) * 18, ty - Math.sin(an - 0.5) * 18); c.lineTo(tx, ty); c.lineTo(tx - Math.cos(an + 0.5) * 18, ty - Math.sin(an + 0.5) * 18); c.stroke(); } c.restore(); };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    if (E.inTree || E.react.climb || E.react.fall) { const sg = E.sag || 0; for (const [lw, col] of [[22, INKC], [16, '#7a5234']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(TREE[0] + 4, BR[1] + 26); c.quadraticCurveTo(BR[0], BR[1] + 20 + sg, BR[0] + 170, BR[1] + 2 + sg * 1.6); c.stroke(); } }   // the branch he sits on, bending under him
    // today's paper: it is thrown onto the lawn when the page opens; folded until she has read it
    { const [nx, ny] = PROP.news, fl = clamp((t - 1.0) / 0.9, 0, 1); if (fl >= 1 && !E.thud) { E.thud = 1; SFX.step('grass', 1.5); }
      const TN = E.tent, px = lerp(nx + 760, nx, fl) + (TN ? TN.dx : 0), py = ny - Math.sin(fl * Math.PI) * 330 - hop(0) * 16 - (TN ? 34 + TN.hop : 0), rot = (1 - fl) * 7 - 0.07 + (TN ? Math.sin(t * 9) * 0.04 : 0);
      if (TN) { c.fillStyle = '#f7f3ea'; c.strokeStyle = INKC; c.lineWidth = 2.4; for (const d of [-60, -20, 30, 70]) { c.beginPath(); c.ellipse(px + d, ny + 96 - (d % 40 ? TN.hop : 0), 12, 8, 0, 0, TAU); c.fill(); c.stroke(); } c.lineWidth = 9; c.strokeStyle = '#77706a'; c.beginPath(); c.moveTo(px + 130, ny + 60); c.quadraticCurveTo(px + 190, ny + 40, px + 180, ny - 10 + Math.sin(t * 6) * 10); c.stroke(); }
      if (t > 1.0) { c.save(); c.translate(px, py); c.rotate(rot); c.fillStyle = 'rgba(20,30,40,0.18)'; c.beginPath(); c.ellipse(4, 88, 150, 12, 0, 0, TAU); c.fill();
        const w = E.newsRead ? 300 : 280, h = 172; box(-w / 2 + 8, -h / 2 + 8, w, h, '#e9e3d2', 2.4); box(-w / 2, -h / 2, w, h, '#fbf8ee');
        if (E.newsRead) { c.lineWidth = 2; c.beginPath(); c.moveTo(0, -h / 2 + 4); c.lineTo(0, h / 2 - 4); c.stroke(); }
        c.fillStyle = INKC; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 27px Georgia, "Times New Roman", serif'; c.fillText("TODAY'S GOOD NEWS", 0, -h / 2 + 26, w - 24);
        c.lineWidth = 3; c.beginPath(); c.moveTo(-w / 2 + 12, -h / 2 + 46); c.lineTo(w / 2 - 12, -h / 2 + 46); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w / 2 + 12, -h / 2 + 51); c.lineTo(w / 2 - 12, -h / 2 + 51); c.stroke();
        const hl = 'SOME GOOD NEWS FOR ONCE!'.split(' '), lines = ['']; c.font = 'bold 19px Georgia, "Times New Roman", serif'; for (const wd of hl) { const k = lines.length - 1; if (c.measureText(lines[k] + ' ' + wd).width > w - 128 && lines[k]) lines.push(wd); else lines[k] = (lines[k] + ' ' + wd).trim(); }
        c.textAlign = 'left'; lines.slice(0, 3).forEach((ln, k) => c.fillText(k === 2 && lines.length > 3 ? ln + '…' : ln, -w / 2 + 14, -h / 2 + 70 + k * 22));
        box(w / 2 - 104, -h / 2 + 60, 90, 62, '#bcd7e6', 2); c.fillStyle = '#f6c95a'; c.beginPath(); c.arc(w / 2 - 78, -h / 2 + 78, 9, 0, TAU); c.fill(); c.fillStyle = '#5c9a55'; c.fillRect(w / 2 - 102, -h / 2 + 104, 86, 16);
        c.strokeStyle = 'rgba(43,38,34,0.45)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-w / 2 + 14, h / 2 - 42 + k * 12); c.lineTo(w / 2 - 14, h / 2 - 42 + k * 12 + wb(k)); c.stroke(); }
        c.restore(); if (fl >= 1 && !E.newsRead) label('read me', nx - 40, ny - 172, nx - 20, ny - 96, 0, E.focus === 'news'); } }
    // her magazine: the MARYELLEN cover lying on the ground by her feet, tilted, with a "read me" tag; tapping it opens the cover
    { const [x, y, f] = E.magAt(); c.save(); c.translate(x, y); c.scale(f, f); c.transform(1, 0, -0.32, 0.62, 0, 0); c.rotate(-0.12);
      const w = 132, h = 172; c.fillStyle = 'rgba(40,30,20,0.28)'; c.fillRect(-w / 2 + 8, -h / 2 + 10, w, h);
      c.fillStyle = '#e8e2da'; c.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
      if (MAGIMG.complete && MAGIMG.naturalWidth) { const iw = MAGIMG.naturalWidth, ih = MAGIMG.naturalHeight, sc = Math.max(w / iw, h / ih); c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.drawImage(MAGIMG, -iw * sc / 2, -h / 2, iw * sc, ih * sc); c.restore(); }
      else { c.fillStyle = '#e5007e'; c.fillRect(-w / 2, -h / 2, w, h); }
      c.fillStyle = '#e5007e'; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = '900 25px "Bodoni Moda", Didot, Georgia, serif'; c.fillText('MARYELLEN', 0, -h / 2 + 6, w - 8);
      c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-w / 2, -h / 2, w, h); c.restore();
    }
    // the TV: an old set on the grass, the birthday film flickering on it, and its VHS tape beside it (the tape slides in when she taps)
    { const [x, y0] = PROP.tv, y = y0 - hop(3) * 16, ti = E.tapeIn ? clamp((t - E.tapeIn.t0) / 0.5, 0, 1) : 0, n = (E.night || 0) / 0.78;
      if (n > 0.1) { const g = c.createRadialGradient(x, y - 96, 20, x, y - 60, 250); g.addColorStop(0, `rgba(170,210,255,${0.3 * n})`); g.addColorStop(1, 'rgba(170,210,255,0)'); c.fillStyle = g; c.fillRect(x - 250, y - 320, 500, 420); }
      c.fillStyle = 'rgba(20,30,40,0.2)'; c.beginPath(); c.ellipse(x, y + 4, 130, 13, 0, 0, TAU); c.fill();
      c.strokeStyle = INKC; c.lineWidth = 4; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 14, y - 186); c.lineTo(x + d * 66, y - 262 + wb(d)); c.stroke(); c.beginPath(); c.moveTo(x + d * 70, y - 22); c.lineTo(x + d * 86, y + 2); c.stroke(); }
      box(x - 108, y - 190, 216, 172, '#8a5a32', 3.4); box(x - 92, y - 176, 150, 116, '#20242c', 3);
      const v = E.tvVideo; c.save(); c.beginPath(); c.rect(x - 88, y - 172, 142, 108); c.clip();
      if (v && v.readyState >= 2 && v.videoWidth) { const k = Math.max(142 / v.videoWidth, 108 / v.videoHeight); try { c.drawImage(v, x - 17 - v.videoWidth * k / 2, y - 118 - v.videoHeight * k / 2, v.videoWidth * k, v.videoHeight * k); } catch (e) { } }
      else { for (let k = 0; k < 26; k++) { c.fillStyle = ['#d8453a', '#f6c95a', '#2a7f86', '#fffdf6', '#3f78b5'][(k + (E.beat || 0)) % 5]; c.globalAlpha = 0.85; c.fillRect(x - 88 + ((k * 37 + (E.beat || 0) * 13) % 130), y - 172 + ((k * 23) % 100), 18, 9); } c.globalAlpha = 1; c.fillStyle = '#fffdf6'; c.beginPath(); c.moveTo(x - 30, y - 142); c.lineTo(x + 6, y - 118); c.lineTo(x - 30, y - 94); c.closePath(); c.fill(); }
      c.fillStyle = `rgba(255,255,255,${0.05 + 0.05 * Math.sin((E.beat || 0) * 1.7)})`; c.fillRect(x - 88, y - 172, 142, 108); c.restore();
      c.fillStyle = '#f4efe2'; for (const k of [0, 1]) { c.beginPath(); c.arc(x + 84, y - 156 + k * 30, 10, 0, TAU); c.fill(); c.lineWidth = 2.4; c.stroke(); } box(x - 92, y - 50, 150, 16, '#1b1b1b', 2.4);
      const [tx0, ty0] = PROP.tape, tx = lerp(tx0 + (E.tapeNudge || 0), x - 18, ease(ti)), ty = lerp(ty0, y - 42, ease(ti)) - hop(3.2) * 12, sc = 1 - 0.45 * ti;
      if (ti < 1) { c.save(); c.translate(tx, ty); c.rotate(-0.08 * (1 - ti)); c.scale(sc, sc); box(-68, -40, 136, 80, '#26262b', 3); box(-56, -30, 112, 34, '#fffdf6', 2); c.fillStyle = INKC; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 15px "Patrick Hand", cursive'; c.fillText('YOUR BIRTHDAY', 0, -20); c.fillText('FILM', 0, -6);
        c.fillStyle = '#f4efe2'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 30, 22, 11, 0, TAU); c.fill(); c.stroke(); } c.restore(); }
      else if (!E.tapeClunk) { E.tapeClunk = 1; SFX.step('brick', 1.6); }
      }
    // Mom's crossword: a pencil tapping on it, a gold star once today's is done
    { const q = [E.paperA.x, E.paperA.y], tp = Math.abs(Math.sin(t * 5)) * (Math.floor(t / 3) % 2 ? 1 : 0), PA = E.pencilAt; E.pencilDraw = PA; c.save(); if (PA) c.globalAlpha = 0; c.translate(q[0] + 86, q[1] - 56 - tp * 9); c.rotate(0.7); c.scale(1.5, 1.5); box(-5, -34, 10, 50, '#f6c95a', 2); c.fillStyle = '#e9836f'; c.fillRect(-5, -40, 10, 8); c.strokeRect(-5, -40, 10, 8); c.fillStyle = '#e8cfa0'; c.beginPath(); c.moveTo(-5, 16); c.lineTo(0, 28); c.lineTo(5, 16); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (E.won) { c.save(); c.translate(q[0] - 88, q[1] - 84); c.scale(1.5, 1.5); c.rotate(Math.sin(t * 2) * 0.15); c.fillStyle = '#f6c95a'; c.strokeStyle = INKC; c.lineWidth = 2.4; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, r = k % 2 ? 9 : 21; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
      else if (!E.skate) label('play now!', q[0] + 170, q[1] + 150, q[0] + 70, q[1] + 50, 4, E.focus === 'xw', 62); }
    c.restore();
  };
  const BEAR = [1316, 862];   // where a beard hangs on the lifeguard chair's backrest
  P.ground = function (x) { return (this.snowy || 0) > 0.5 ? 'snow' : 'grass'; };   // soft sand underfoot (the grass step is the soft one)
  P.headPos = function (who) { const E = this, a = who === 'matt' ? (E.mattNow()) : E[who]; if (!a) return [0, 0];
    for (const id of RIG[a.rig].parts) { const HP = HEADPART[id]; if (HP) return kidPt(a, id, HP.chin[0], HP.chin[1] - HP.h * 0.3); }
    const M = HEADMAP[a.rig]; return M ? ptAt(a, M.chin[0], M.chin[1] - M.h * 0.3) : [a.x, a.y]; };
  P.flingBeard = function (x, y, t) { const E = this, to = ['tux', 'floofy', 'spidey', 'kiki', 'bear'][Math.floor(Math.random() * 5)]; E.beard = null; E.beardFly = { t0: t, x, y, to }; };
  P.dropBeard = function (x, y) { this.beardOn = null; this.beardDrop = { t0: this.clock || 0, x, y }; };
  P.drawBeardAt = function (c, x, y, w, rot, al) { const h = this.heads && this.heads.matt, L = h && h.layers['front.beard.' + (Math.floor((this.clock || 0) * 8) % 3)]; if (!L) return;
    c.save(); c.globalAlpha *= al === undefined ? 1 : al; c.translate(x, y); c.rotate(rot || 0); c.scale(w / L[2], w / L[2]); c.drawImage(h.img, L[0], L[1], L[2], L[3], -L[2] / 2, -L[3] / 2, L[2], L[3]); c.restore(); };
  // the day's visitor (geese, an ice cream truck, a snowman), the holiday touches, and a gold star for each day in a row she has done the crossword
  P.drawExtras = function (c, t) {
    const E = this, ys = E.ys, W4 = ys ? ys.w : { winter: +(E.season === 'winter'), spring: 0, summer: +(E.season === 'summer'), fall: 0 }, n = (E.night || 0) / 0.78, wob = (k) => Math.sin(k * 5.3 + (E.beat || 0) % 3 * 2.1) * 1.2;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK;
    const star = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr2 = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 + wob(k)); } c.closePath(); c.fill(); c.lineWidth = 2.2; c.stroke(); };
    for (let i = 0, N = Math.min(10, E.streak || 0); i < N; i++) star(800 + (i - (N - 1) / 2) * 46, 336, 17, '#f6c95a');
    if (E.visitor === 'geese' && n < 0.4) { const u = (t % 30) / 11; if (u < 1) { c.lineWidth = 4; for (let i = 0; i < 7; i++) { const k = i ? Math.ceil(i / 2) : 0, sd = i % 2 ? 1 : -1, x = -150 + u * 2000 - k * 52, y = 190 + sd * k * 30 - Math.sin(u * Math.PI) * 60, fl = Math.sin(t * 9 + i) * 10; c.beginPath(); c.moveTo(x - 20, y - 6 + fl); c.lineTo(x, y); c.lineTo(x + 20, y - 6 + fl); c.stroke(); } } }
    if (E.visitor === 'snowman' && W4.winter > 0.2) { const k = Math.min(1, W4.winter * 1.3), x = 1452, y = 1180; c.globalAlpha = k; c.fillStyle = '#fdfeff'; c.lineWidth = 3; for (const [dy, r] of [[-36, 44], [-104, 32], [-154, 23]]) { c.beginPath(); c.arc(x + wob(r), y + dy, r, 0, TAU); c.fill(); c.stroke(); }
      c.fillStyle = INK; for (const [dx, dy] of [[-8, -160], [8, -160], [0, -112], [0, -96]]) { c.beginPath(); c.arc(x + dx, y + dy, 3, 0, TAU); c.fill(); } c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(x, -152 + y); c.lineTo(x + 24, y - 148); c.lineTo(x, y - 144); c.closePath(); c.fill(); c.stroke();
      c.lineWidth = 4; c.strokeStyle = '#7a5234'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 28, y - 110); c.lineTo(x + d * 66, y - 136 + wob(d)); c.stroke(); } c.strokeStyle = INK; c.fillStyle = '#d8453a'; c.fillRect(x - 22, y - 134, 44, 9); c.strokeRect(x - 22, y - 134, 44, 9); c.globalAlpha = 1; }
    if (E.visitor === 'truck' && W4.summer > 0.5 && n < 0.5) { const u = (t % 34) / 12; if (u < 1) { const x = -260 + u * 2150, y = 1284 - Math.abs(Math.sin(t * 10)) * 2; c.lineWidth = 3; c.fillStyle = '#fffdf6'; c.fillRect(x, y - 110, 190, 90); c.strokeRect(x, y - 110, 190, 90); c.fillStyle = '#f7b9cf'; c.fillRect(x, y - 110, 190, 22); c.strokeRect(x, y - 110, 190, 22);
        c.fillStyle = '#9fd0f0'; c.fillRect(x + 190, y - 86, 58, 66); c.strokeRect(x + 190, y - 86, 58, 66); c.fillStyle = '#9fb9c9'; c.fillRect(x + 204, y - 78, 36, 28); c.strokeRect(x + 204, y - 78, 36, 28); c.fillStyle = '#bcd7e6'; c.fillRect(x + 20, y - 78, 70, 36); c.strokeRect(x + 20, y - 78, 70, 36);
        c.fillStyle = '#e8cfa0'; c.beginPath(); c.moveTo(x + 76, y - 110); c.lineTo(x + 100, y - 110); c.lineTo(x + 88, y - 142); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f7b9cf'; c.beginPath(); c.arc(x + 88, y - 146, 15, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = INK; c.font = 'bold 22px "Patrick Hand", cursive'; c.textAlign = 'center'; c.fillText('ICE CREAM', x + 140, y - 44); c.fillStyle = '#3a3a3a'; for (const d of [44, 206]) { c.beginPath(); c.arc(x + d, y - 16, 17, 0, TAU); c.fill(); c.stroke(); } } }
    const Hd = E.holi;
    if (Hd === 'halloween') { for (const [x, y, k] of [[1004, 904, 0.9], [1052, 962, 1.15], [596, 872, 0.8]]) { c.fillStyle = '#f08a2c'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 22 * k, 30 * k, 24 * k, 0, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 1.6; for (const d of [-12, 0, 12]) { c.beginPath(); c.ellipse(x + d * k, y - 22 * k, 9 * k, 23 * k, 0, 0, TAU); c.stroke(); } c.fillStyle = '#5c9a55'; c.fillRect(x - 4 * k, y - 54 * k, 8 * k, 11 * k);
        c.fillStyle = n > 0.3 ? '#ffe9a0' : INK; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 14 * k, y - 26 * k); c.lineTo(x + d * 6 * k, y - 26 * k); c.lineTo(x + d * 10 * k, y - 36 * k); c.closePath(); c.fill(); } c.beginPath(); c.moveTo(x - 14 * k, y - 16 * k); c.lineTo(x, y - 9 * k); c.lineTo(x + 14 * k, y - 16 * k); c.lineTo(x, y - 12 * k); c.closePath(); c.fill(); } }
    if (Hd === 'july4') { for (const x of [716, 884]) { c.lineWidth = 3; c.beginPath(); c.moveTo(x, 700); c.lineTo(x, 610); c.stroke(); const fw = Math.sin(t * 3 + x) * 3; for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fffdf6' : '#d8453a'; c.fillRect(x, 610 + k * 6, 56, 6 + fw * 0.1); } c.fillStyle = '#3f78b5'; c.fillRect(x, 610, 24, 18); c.lineWidth = 2; c.strokeRect(x, 610, 56, 36); }
      if (n > 0.5 && Math.floor(t / 1.6) !== E.j4) { E.j4 = Math.floor(t / 1.6); E.burst(300 + Math.random() * 1000, 120 + Math.random() * 220, CRAY[E.j4 % CRAY.length], false); } }
    if (Hd === 'valentine') { for (let i = 0; i < 9; i++) { const u = ((t * 0.12 + i * 0.37) % 1), x = 120 + i * 170 + Math.sin(t + i) * 30, y = 1100 - u * 700, r = 13 + (i % 3) * 5; c.globalAlpha = 1 - u; c.fillStyle = i % 2 ? '#e9836f' : '#d8453a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r); c.fill(); c.stroke(); } c.globalAlpha = 1; }
    if (Hd === 'thanksgiving') { const x = 404, y = 1200, bob = Math.sin(t * 3) * 2; c.lineWidth = 3; for (let k = 0; k < 7; k++) { const a = Math.PI * (1.12 + k * 0.127); c.fillStyle = ['#d8453a', '#f08a2c', '#f6c95a', '#8a5a32'][k % 4]; c.beginPath(); c.ellipse(x + Math.cos(a) * 48, y - 50 + Math.sin(a) * 48, 13, 30, a + Math.PI / 2, 0, TAU); c.fill(); c.stroke(); }
      c.fillStyle = '#8a5a32'; c.beginPath(); c.ellipse(x, y - 34, 36, 32, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(x + 26, y - 72 + bob, 15, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#f6c95a'; c.beginPath(); c.moveTo(x + 39, y - 74 + bob); c.lineTo(x + 54, y - 69 + bob); c.lineTo(x + 39, y - 65 + bob); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#d8453a'; c.beginPath(); c.ellipse(x + 38, y - 58 + bob, 4, 9, 0.2, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x + 30, y - 76 + bob, 2.6, 0, TAU); c.fill();
      c.strokeStyle = '#f08a2c'; for (const d of [-10, 10]) { c.beginPath(); c.moveTo(x + d, y - 4); c.lineTo(x + d, y + 10); c.stroke(); } }
    c.restore();
  };
  P.drawGag = function (c, t) {
    const E = this, R = E.react;
    if (E.beardOn === 'bear') E.drawBeardAt(c, BEAR[0] - 26, BEAR[1] + 26, 78, 0.12);
    if (E.beardFly) { const F = E.beardFly, u = (t - F.t0) / 1.05, q = F.to === 'bear' ? [BEAR[0] - 26, BEAR[1] + 26] : E.headPos(F.to);
      if (u >= 1) { E.beardOn = F.to; E.beardFly = null; SFX.pop(); if (E.heads[F.to]) E.heads[F.to].blinks.push(t + 0.05, t + 0.3); }
      else { const k = ease(u); E.drawBeardAt(c, lerp(F.x, q[0], k), lerp(F.y, q[1], k) - Math.sin(Math.PI * u) * 230, 70, TAU * 2 * u); } }
    if (E.beardDrop) { const u = t - E.beardDrop.t0; if (u > 1) E.beardDrop = null; else E.drawBeardAt(c, E.beardDrop.x + 24 * u, E.beardDrop.y + 240 * u * u - 30 * u, 60, 1.6 * u, 1 - u); }
    if ((E.rain || 0) > 0.08) { const k = clamp(E.rain * 1.6, 0, 1), hc = E.headPos('carlos'), hm = E.headPos('mom'), hx = hc[0] + 44, hy = hc[1] + 150, cx = (hc[0] + hm[0]) / 2, cy = Math.min(hc[1], hm[1]) - 150, Rw = 250 * k, Rh = 110 * k;   // spring shower: Carlos holds an umbrella over Mom
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(hx, hy); c.lineTo(cx, cy + 10); c.stroke(); c.strokeStyle = '#7a5234'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(cx, cy + 10); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3.4;
      for (let i = 0; i < 6; i++) { const a0 = Math.PI + i / 6 * Math.PI, a1 = Math.PI + (i + 1) / 6 * Math.PI; c.beginPath(); c.moveTo(cx, cy - Rh); c.quadraticCurveTo(cx + Math.cos(a0) * Rw * 0.9, cy - Rh * 0.9, cx + Math.cos(a0) * Rw, cy + 8); c.quadraticCurveTo(cx + Math.cos((a0 + a1) / 2) * Rw, cy - 14, cx + Math.cos(a1) * Rw, cy + 8); c.quadraticCurveTo(cx + Math.cos(a1) * Rw * 0.9, cy - Rh * 0.9, cx, cy - Rh); c.closePath(); c.fillStyle = i % 2 ? '#f6c95a' : '#2a7f86'; c.fill(); c.stroke(); }
      c.restore(); }
    if (E.coatP > 0.02 && E.coatP < 0.5) { const m = E.mom, u = E.coatP / 0.5, x = lerp(m.x - 150, m.x, ease(u)), y = lerp(m.y - 40, m.y - 190, ease(u)) - Math.sin(Math.PI * u) * 90; c.save(); c.translate(x, y); c.rotate(u * 2.2); c.fillStyle = '#efe6d2'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 58, 34, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(46, 8, 26, 14, 0.5, 0, TAU); c.fill(); c.stroke(); c.restore(); }   // her fur coat, swung up from behind the bench
    if (E.steam && t - E.steam < 0.6) { const hc = E.headPos('carlos'); c.save(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const x = hc[0] - 26 + i * 22, y = hc[1] - 20 - ((t * 60 + i * 17) % 40); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y - 12, x, y - 24); c.stroke(); } c.restore(); }
    if (E.pencilAt) { const q = E.pencilAt; c.save(); c.translate(q[0], q[1] + 30); c.rotate(1.3); c.fillStyle = '#f6c95a'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(-4, -26, 8, 46); c.strokeRect(-4, -26, 8, 46); c.restore(); }
    if (E.dump) { const u = t - E.dump.t0; if (u > 1.4) E.dump = null; else { c.save(); c.fillStyle = '#fdfeff'; c.strokeStyle = 'rgba(110,125,145,0.6)'; c.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const x = BR[0] - 90 + (i * 53) % 230, y = Math.min(TREE[1] + 60, BR[1] - 120 + (i % 4) * 26 + 520 * u * u * (0.7 + (i % 3) * 0.2)); c.globalAlpha = clamp(1.6 - u, 0, 1); c.beginPath(); c.arc(x, y, 9 + (i % 3) * 5, 0, TAU); c.fill(); c.stroke(); } c.restore(); } }   // snow dumped out of the tree
    if (!R.mirror) return;
    const u = t - R.mirror.t0, M = E.mattUp, pop = (a, b) => { const v = seg(u, a, b); return v <= 0 ? 0 : v >= 1 ? 1 : 1 + 0.25 * Math.sin(v * Math.PI) - (1 - v); };
    // the hand mirror: an oval glass on a handle in his raised hand, with his reflection in it
    const ms = pop(0.3, 0.6) * (1 - seg(u, 4.5, 4.75));
    if (ms > 0.02) { const hd = kidPt(M, 'mattArm', 694, 652), cx = hd[0] + 6, cy = hd[1] - 54 * ms, rx = 34 * ms, ry = 42 * ms;
      c.save(); c.lineCap = 'round'; c.strokeStyle = '#8a5a32'; c.lineWidth = 9 * ms; c.beginPath(); c.moveTo(hd[0], hd[1] + 6); c.lineTo(cx, cy + ry); c.stroke();
      c.fillStyle = '#c9a25a'; c.beginPath(); c.ellipse(cx, cy, rx + 5, ry + 5, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fillStyle = '#d6ecf2'; c.fill(); c.save(); c.clip();
      const st = E.headState('matt', t), h = st && st.h; if (h) { const k = (ry * 2.5) / h.views.front.hair; c.translate(cx, cy + ry * 1.25); c.scale(-k, k);
        for (const nm of ['base', st.eyes, st.mouth].concat(E.beard ? ['beard'] : [])) { const L = h.layers['front.' + nm + '.' + st.seed]; if (L) c.drawImage(h.img, L[0], L[1], L[2], L[3], L[4], L[5], L[2], L[3]); } }
      c.restore(); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.7; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - rx * 0.55, cy - ry * 0.2); c.lineTo(cx - rx * 0.2, cy - ry * 0.7); c.stroke(); c.restore(); }
    // the thought bubble, written a letter at a time
    const bs = pop(1.35, 1.65) * (1 - seg(u, 4.45, 4.7));
    if (bs > 0.02) { const hp = ptAt(M, 560, 760 - 215), bx = hp[0] + 70, by = hp[1] - 84, txt = 'what have I done...', n = Math.floor(clamp((u - 1.7) * 11, 0, txt.length));
      c.save(); c.translate(bx, by); c.scale(bs, bs); c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round';
      const wob = (i) => Math.sin(i * 12.9 + Math.floor(t * 8)) * 1.4, blob = [[-96, 0, 34], [-60, -24, 34], [-14, -32, 38], [38, -28, 36], [84, -10, 34], [98, 12, 28], [56, 28, 34], [4, 32, 36], [-48, 28, 34]];
      c.beginPath(); for (const [x, y, r] of blob) { c.moveTo(x + r, y); c.arc(x + wob(x), y + wob(y), r, 0, TAU); } c.stroke(); c.fill();
      for (const [x, y, r] of [[-66, 66, 11], [-78, 90, 7], [-84, 108, 4.5]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); }
      c.fillStyle = INK; c.font = 'bold 27px "Patrick Hand", "Comic Sans MS", cursive'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt.slice(0, n), -c.measureText(txt).width / 2, 2); c.restore(); }
  };
  P.hatPos = function () { const m = this.mom, k = (m.kids || {}).momHead || 0, c = Math.cos(k), s = Math.sin(k), dx = 842 - 850, dy = 604 - 712; return this.at(m, 850 + dx * c - dy * s, 712 + dx * s + dy * c); };
  P.applyReactions = function (t, dt) {
    const E = this, R = E.react;
    // Mom: a cheer with her coffee (the party hat stays on)
    if (R.mom) { const u = clamp((t - R.mom.t0) / 1.1, 0, 1), k = Math.sin(Math.PI * u); if (t > 7.6) E.cupA.y -= 70 * k; E.mom.kids.momHead -= 0.14 * k; E.mom.oy = -10 * k; if (u >= 1) R.mom = null; }
    // Matt: up, cartwheel away, cartwheel back, ta-da, sit back down
    // Matt, first tap: he stands, holds up a hand mirror, slaps on a fake beard and thinks "what have I done..."
    if (R.mirror) {
      const u = t - R.mirror.t0, M = E.mattUp, up = ease(seg(u, 0, 0.4)) * (1 - ease(seg(u, 4.55, 4.9)));
      if (u > 4.9) R.mirror = null;
      else {
        if (u > 0.9 && !E.beard && !R.mirror.on) { R.mirror.on = 1; E.beard = { t0: t }; SFX.boing(); const h = E.heads.matt; if (h) h.blinks.push(t + 0.3, t + 0.55); }
        Object.assign(M, { x: 236, y: 1176, rot: 0.03 * Math.sin(u * 2.2) * up, oy: u < 0.3 ? -Math.sin(Math.PI * u / 0.3) * 22 : 0, kids: { mattArmL: 0.25, mattArm: -0.34 * up + 0.5 * (1 - up) } });
      }
    }
    if (R.matt) {
      const D0 = 0.95, u0 = t - R.matt.t0, u = Math.max(0, u0 - D0), M = E.mattUp;   // he says "Man, watch this" first, then flips
      if (!R.matt.w1 && u0 > D0 + 0.2) { R.matt.w1 = 1; SFX.whoosh(); if (E.beard) { const q = E.headPos('matt'); E.flingBeard(q[0], q[1], t); } }
      if (!R.matt.td && u > 2.05) { R.matt.td = 1; E.sayIdx('matt', 1); }
      if (u0 < D0) Object.assign(M, { x: 236, y: 1176, rot: 0, oy: u0 < 0.25 ? -Math.sin(Math.PI * u0 / 0.25) * 30 : 0, kids: { mattArmL: 0.3 + 1.2 * Math.sin(Math.PI * seg(u0, 0.3, D0)), mattArm: 0.2 } });
      else if (u > 3.4) R.matt = null;
      else {
        const cw = (a, b, x0, x1, dir) => { const v = ease(seg(u, a, b)); return { x: lerp(x0, x1, v), rot: dir * TAU * v, oy: -Math.sin(Math.PI * seg(u, a, b)) * 46 }; };
        let p = { x: 236, rot: 0, oy: 0 };
        if (u < 0.25) p.oy = 0;
        else if (u < 1.05) p = cw(0.25, 1.05, 236, 72, -1);
        else if (u < 1.25) p = { x: 72, rot: 0, oy: -Math.sin(Math.PI * (u - 1.05) / 0.2) * 14 };
        else if (u < 2.05) p = cw(1.25, 2.05, 72, 236, 1);
        if (u > 1.25 && !R.matt.w2) { R.matt.w2 = 1; SFX.whoosh(); }
        for (const [k, at] of [['s1', 1.05], ['s2', 2.05]]) if (u > at && !R.matt[k]) { R.matt[k] = 1; SFX.step(E.ground(M.x)); }   // he lands
        const tada = u > 2.05 ? Math.sin(Math.PI * clamp((u - 2.05) / 1.3, 0, 1)) : 0, spin = u > 0.25 && u < 2.05;
        Object.assign(M, { x: p.x, y: 1176, rot: p.rot, oy: p.oy, kids: { mattArmL: spin ? 2.3 : 0.3 + 2.1 * tada, mattArm: spin ? 0.25 : 0.1 * tada } });
      }
    }
    // Matt climbs the maple and sits on a branch until he is tapped again; then he falls out, picks himself up and walks back to his spot
    { const mt = E.matt, M = E.mattUp, shake = (n) => { if (E.snowy > 0.5) { E.dump = { t0: t }; return; } for (let i = 0; i < n; i++) (E.drift = E.drift || []).push({ id: E.season === 'spring' ? 'petal' : ['leaf', 'leaf2', 'leaf3'][i % 3], x: BR[0] - 140 + Math.random() * 300, y: BR[1] - 200 + Math.random() * 180, gy: 1030 + Math.random() * 120, vy: 70 + Math.random() * 70, ph: Math.random() * 6, r: Math.random() * 6, vr: 2 + Math.random() * 3, s: 0.55, rest: 0 }); };
      if (R.climb) { const u = t - R.climb.t0; E.mUp = true;
        if (u < 0.9) { const k = ease(u / 0.9); Object.assign(M, { x: lerp(236, TREE[0] + 6, k), y: lerp(1176, TREE[1] + 24, k), rot: 0, oy: -Math.abs(Math.sin(u * 12)) * 8, kids: { mattArmL: 0.3 + Math.sin(u * 12) * 0.4, mattArm: 1.2 - Math.sin(u * 12) * 0.4 } }); }
        else if (u < 2.6) { const k = (u - 0.9) / 1.7, ph = Math.floor(u * 5); if (ph !== R.climb.ph) { R.climb.ph = ph; shake(3); SFX.step('grass', 0.5); }
          Object.assign(M, { x: TREE[0] + 6 + Math.sin(u * 14) * 5, y: lerp(TREE[1] + 24, BR[1] + 150, k), rot: Math.sin(u * 14) * 0.06, oy: 0, kids: { mattArmL: 2.5 + Math.sin(u * 14) * 0.5, mattArm: 0.15 - Math.sin(u * 14) * 0.5 } }); }
        else { R.climb = null; E.mUp = false; E.inTree = { t0: t }; shake(8); E.birds.push({ t0: t, x: BR[0] + 70, y: BR[1] - 110, vx: 210, vy: -150, ph: 1.3 }); } }
      if (R.fall) { const u = t - R.fall.t0;
        if (u < 0.55) { const k = u / 0.55; if (!R.fall.s) { R.fall.s = 1; shake(10); SFX.slide(); } mt.x = BR[0] + 26 * k; mt.y = lerp(BR[1], TREE[1] + 70, k * k); mt.rot = -TAU * 0.55 * k; }
        else if (u < 1.35) { if (!R.fall.th) { R.fall.th = 1; SFX.step('grass', 2); SFX.pop(); } mt.x = BR[0] + 26; mt.y = TREE[1] + 70; mt.rot = -1.45; mt.sy = 1 - 0.18 * Math.sin(Math.PI * clamp((u - 0.55) / 0.2, 0, 1)); }
        else if (u < 3.0) { E.mUp = true; mt.sy = 1; const k = ease((u - 1.35) / 1.65), ph = Math.floor(u * 4); if (ph !== R.fall.ph) { R.fall.ph = ph; SFX.step(E.ground(M.x), 0.7); }
          Object.assign(M, { x: lerp(BR[0] + 26, 236, k), y: lerp(TREE[1] + 96, 1176, k), rot: 0, oy: -Math.abs(Math.sin(u * 10)) * 7, kids: { mattArmL: 0.3 + Math.sin(u * 10) * 0.35, mattArm: 1.2 - Math.sin(u * 10) * 0.35 } }); }
        else { R.fall = null; E.mUp = false; E.inTree = null; mt.rot = 0; mt.sy = 1; } }
      if (E.inTree && !R.fall) { const u = t - E.inTree.t0, sag = 5 + 7 * Math.exp(-u * 3) * Math.cos(u * 14); E.sag = sag; mt.x = BR[0]; mt.y = BR[1] + sag; mt.rot = Math.sin(t * 2.4) * 0.06; mt.kids.mattArm = Math.floor(t / 5) % 2 ? Math.sin(t * 7) * 0.3 : 0.2;   // swinging his legs, a wave now and then
        const fl = E.floofy; if (u > 1.2 && !R.floofy && !E.cat2.floofy) { const k = ease(seg(u, 1.2, 2.3)); fl.x = lerp(fl.x, BR[0] + 104, k); fl.y = lerp(fl.y, BR[1] + sag + 2, k); fl.oy = -Math.sin(Math.PI * k) * 150; fl.pose = k >= 1 ? 'loaf' : 'stand'; } }   // Floofy climbs up to sit with him
      else if (!R.fall) { mt.x = 236; mt.y = 1150; E.sag = 0; }
      if (E.momShake && t > E.momShake && t < E.momShake + 1.7) E.mom.kids.momHead = -0.2 + Math.sin((t - E.momShake) * 10) * 0.13;   // Mom looks up and shakes her head
    }
    if (E.momDo) { const D2 = E.momDo, u = t - D2.t0, m = E.mom, g = ease(seg(u, 0, 0.3)) * (1 - ease(seg(u, 2.0, 2.4)));
      if (u > 2.4) { E.momDo = null; m.rig = 'mom'; }
      else if (D2.kind === 'wave') { m.rig = 'momShow'; m.kids.momArmUp = Math.sin(u * 12) * 0.32; m.kids.momArmL = 0; }           // a big wave
      else if (D2.kind === 'kiss') { m.kids.momHead = 0.14 * g; m.oy = -6 * g; }                                                      // blows a kiss (hearts)
      else { E.paperA.y -= 250 * g; E.paperA.rot = -0.12 * (1 - g); E.paperA.s = 1.15 + 0.3 * g; m.kids.momHead = -0.1 * g; }   // holds her crossword up to show it off
      if (!E.momDo) E.paperA.s = 1.15; }
    // the cats' other tricks (second and third taps), and what they get up to on their own
    for (const who of CATS) { const T2 = E.cat2[who], c = E[who]; if (!T2) { if (!(who === 'floofy' && E.inTree) && !(who === 'kiki' && E.kikiAuto) && !R[who]) c.pose = null; continue; }
      const u = t - T2.t0; if (u < 0) continue; const K = T2.kind, dur = { pounce: 1.3, roll: 1.4, stretch: 1.6, chase: 2.6, zoom: 2.1, tv: 4.4, tape: 3.6, coffee: 5, tvtop: 6.5, tent: 6, pencil: 5.5, bear: 6.5, startle: 1.0, zoomies: 3.6, skate: 9, splash: 5.2, ice: 5.4, build: 5.6 }[K], v = u / dur, d = Math.sign(800 - c.x) || 1, g = ease(seg(v, 0, 0.25)) * (1 - ease(seg(v, 0.75, 1)));
      if (v >= 1) { E.cat2[who] = null; Object.assign(c, { pose: null, rot: 0, sx: 1, sy: 1, py: 0, vis: true, skate: 0 }); if (K === 'tape') E.tapeNudge = 0; if (K === 'tent') E.tent = null; if (K === 'pencil') E.pencilAt = null; if (K === 'coffee') E.cupDrop = null; continue; }
      if (K !== 'tent' && !(E.ep && E.ep.kind === 'canoe')) c.vis = true;   // out from under the paper for anything else
      const goTo = (tx, ty, pose) => { c.x = lerp(c.x, tx, g); c.y = lerp(c.y, ty, g); c.oy = -Math.sin(Math.PI * Math.min(1, seg(v, 0, 0.25) + seg(v, 0.75, 1))) * 60; c.pose = g < 0.98 ? 'stand' : pose; return g >= 0.98; };
      if (K === 'pounce') { if (v < 0.3) { c.pose = 'loaf'; c.sy = 1 - 0.15 * Math.sin(Math.PI * v / 0.3); } else { const w = (v - 0.3) / 0.7; c.pose = 'stand'; c.sy = 1; c.sx = -d * CATGEO[who][1]; c.x += d * 120 * Math.sin(Math.PI * w); c.oy -= Math.sin(Math.PI * Math.min(1, w * 2)) * 80 * (w < 0.5 ? 1 : 0) + Math.sin(Math.PI * Math.max(0, w * 2 - 1)) * 40; } }
      else if (K === 'roll') { c.pose = 'loaf'; c.py = 40 / c.s; c.rot = TAU * ease(v) * d; c.x += d * 60 * Math.sin(Math.PI * v); }
      else if (K === 'stretch') { c.pose = 'stand'; c.sx = (1 + 0.3 * Math.sin(Math.PI * v)); c.sy = 1 - 0.15 * Math.sin(Math.PI * v); }
      else if (K === 'chase') { if (v < 0.7) { c.pose = 'stand'; c.sx = Math.cos(v * TAU * 5) >= 0 ? 1 : -1; c.oy -= Math.abs(Math.sin(u * 12)) * 8; c.kids[who + 'Tail'] = Math.sin(u * 22) * 0.6; } else { c.pose = 'loaf'; c.sx = 1; c.py = 30 / c.s; c.rot = 1.5 * ease(seg(v, 0.7, 0.8)) * (1 - ease(seg(v, 0.93, 1))); } }   // round and round after its tail until it falls over
      else if (K === 'coffee') { const ca = E.carlos; if (goTo(ca.x - 92, ca.y + 4, null)) { const w = seg(v, 0.3, 0.75); c.kids[who + 'Head'] = w < 0.45 ? Math.sin(u * 10) * 0.1 : 0.32; if (w > 0.4 && !E.cupDrop) { E.cupDrop = { t0: t }; SFX.step('brick', 1.2); } } }   // pushes Carlos's coffee off the tray, then looks away
      else if (K === 'tvtop') { if (goTo(PROP.tv[0] + 6, PROP.tv[1] - 188, 'loaf')) { c.kids[who + 'Tail'] = 1.2 + Math.sin(t * 2) * 0.15; } }   // sits on the TV with its tail over the screen
      else if (K === 'skate') { const hm = E.catHome[E.cats.indexOf(c)] || [c.x, c.y], k = CATS.indexOf(who), cx = 470 + k * 70, cy = 772, path = (w) => [cx + Math.sin(w * TAU * 1.5) * 250, cy + Math.sin(w * TAU * 3) * 26];
        c.pose = 'stand'; c.skate = 1;
        if (v < 0.14) { const q = path(0), e2 = ease(v / 0.14); c.x = lerp(hm[0], q[0], e2); c.y = lerp(hm[1], q[1], e2); c.oy = -Math.sin(Math.PI * e2) * 70; c.skate = 0; }
        else if (v < 0.86) { const w = (v - 0.14) / 0.72, q = path(w), q2 = path(w + 0.01); c.x = q[0]; c.y = q[1]; c.oy = 0; c.sx = (q2[0] > q[0] ? -1 : 1) * CATGEO[who][1]; c.rot = Math.sin(w * TAU * 3) * 0.12;
          if (T2.wipe && w > 0.55 && w < 0.75) { const z = (w - 0.55) / 0.2; c.rot = TAU * 2 * ease(z); c.pose = 'loaf'; c.oy = -Math.sin(Math.PI * z) * 20; if (!T2.wiped) { T2.wiped = 1; SFX.boing(); } } }
        else { const q = path(1), e2 = ease((v - 0.86) / 0.14); c.x = lerp(q[0], hm[0], e2); c.y = lerp(q[1], hm[1], e2); c.oy = -Math.sin(Math.PI * e2) * 70; c.rot = 0; c.skate = 0; } }
      else if (K === 'build') { const hm = E.catHome[E.cats.indexOf(c)] || [c.x, c.y], side = ['tux', 'floofy', 'spidey'].indexOf(who) - 1, ex = IG[0] + side * 84 + (side === 0 ? 0 : 0), ey = IG[1] + 22 + (side === 0 ? 10 : 0), G = E.igloo || (E.igloo = { n: 9, coat: 0 });   // a snow block for the igloo
        if (v < 0.32) { const e2 = ease(v / 0.32); c.pose = 'stand'; c.x = lerp(hm[0], ex, e2); c.y = lerp(hm[1], ey, e2); c.sx = -CATGEO[who][1] * Math.sign(hm[0] - ex || 1) * -1; c.oy = -Math.abs(Math.sin(u * 10)) * 5; }
        else if (v < 0.68) { const w = (v - 0.32) / 0.36; c.x = ex; c.y = ey; c.pose = 'stand'; c.sx = -CATGEO[who][1] * Math.sign(IG[0] - ex || 1) * -1 || c.sx; c.oy = -Math.abs(Math.sin(w * Math.PI * 3)) * 10; c.kids[who + 'Head'] = 0.2 * Math.sin(w * Math.PI * 3);
          if (w > 0.5 && !T2.bk) { T2.bk = 1; G.n = Math.min(15, G.n + 1); G.coat = Math.max(0, G.coat - 0.25); if (SFX.pop) SFX.pop(); for (let i = 0; i < 6; i++) E.fx.push({ k: 'crumb', x: IG[0] + (Math.random() - 0.5) * 60, y: IG[1] - 40, vx: (Math.random() - 0.5) * 120, vy: -90, gy: IG[1], t0: t, life: 1, r: 3, snow: 1 }); } }
        else { const e2 = ease((v - 0.68) / 0.32); c.pose = 'stand'; c.x = lerp(ex, hm[0], e2); c.y = lerp(ey, hm[1], e2); c.sx = -CATGEO[who][1] * Math.sign(ex - hm[0] || 1) * -1; c.oy = -Math.abs(Math.sin(u * 10)) * 5; c.kids[who + 'Head'] = 0; } }
      else if (K === 'splash' || K === 'ice') { const hm = E.catHome[E.cats.indexOf(c)] || [c.x, c.y], ice = K === 'ice', ex = 66 + ['tux', 'floofy', 'spidey'].indexOf(who) * 26, ey = shoreY(ex) + (ice ? -34 : 74);   // creeps to the water and regrets it
        if (v < 0.3) { const e2 = ease(v / 0.3); c.pose = 'stand'; c.x = lerp(hm[0], ex, e2); c.y = lerp(hm[1], ey, e2); c.sx = -CATGEO[who][1] * Math.sign(hm[0] - ex || 1) * -1; c.oy = -Math.abs(Math.sin(u * 10)) * 5; }
        else if (v < 0.62) { const w = (v - 0.3) / 0.32; c.x = ex; c.y = ey;
          if (!ice) { c.pose = w < 0.45 ? 'stand' : null; c.kids[who + 'Head'] = 0.25 + Math.sin(u * 14) * 0.12 * (w < 0.45 ? 1 : 0); if (w > 0.45 && !T2.sp) { T2.sp = 1; SFX.step && SFX.step('brick', 0.6); for (let i = 0; i < 14; i++) E.fx.push({ k: 'drop', x: ex + (Math.random() - 0.5) * 50, y: ey - 40, vx: (Math.random() - 0.5) * 260, vy: -260 - Math.random() * 260, t0: t, life: 0.9 }); if (E.heads[who]) E.heads[who].meow = t; SFX.meow(who); }
            if (w > 0.45) { const p2 = ease(seg(w, 0.45, 0.6)); c.sx = 1 + 0.55 * p2; c.sy = 1 + 0.45 * p2; c.kids[who + 'Tail'] = 1.1 * p2; c.oy = -Math.sin(Math.PI * seg(w, 0.45, 0.7)) * 26; c.y = ey + 34 * p2; } }
          else { c.pose = 'stand'; const sp = ease(seg(w, 0.1, 0.45)); c.sx = 1 + 0.7 * sp; c.sy = 1 - 0.32 * sp; c.x = ex + Math.sin(u * 20) * 4 * sp; if (w > 0.1 && !T2.sp) { T2.sp = 1; SFX.boing && SFX.boing(); if (E.heads[who]) E.heads[who].meow = t; } } }
        else { const e2 = ease((v - 0.62) / 0.38); c.pose = 'stand'; c.x = lerp(ex, hm[0], e2); c.y = lerp(ey + (ice ? 0 : 34), hm[1], e2); c.sx = (ice ? 1.7 - 0.7 * e2 : 1.55 - 0.55 * e2) * CATGEO[who][1] * Math.sign(hm[0] - ex || 1) * -1; c.sy = ice ? 0.68 + 0.32 * e2 : 1.45 - 0.45 * e2; c.oy = ice ? 0 : -Math.abs(Math.sin(u * 18)) * 14; c.kids[who + 'Tail'] = 0; c.kids[who + 'Head'] = 0; } }
      else if (K === 'bear') { if (goTo(1296, 934, 'loaf')) c.kids[who + 'Tail'] = Math.sin(t * 2) * 0.2; }   // rides the bear like one of her cubs
      else if (K === 'tent') { if (goTo(PROP.news[0], PROP.news[1] + 30, null)) { const w = seg(v, 0.25, 0.75); c.vis = false; E.tent = { dx: Math.sin(w * TAU) * 150, hop: Math.abs(Math.sin(u * 9)) * 6 }; } else { c.vis = true; E.tent = null; } }   // gets under the newspaper and walks about as a paper tent
      else if (K === 'pencil') { const q = [E.paperA.x + 40, E.paperA.y + 40], w = seg(v, 0.2, 0.9); if (v < 0.2) { c.x = lerp(c.x, q[0], ease(v / 0.2)); c.y = lerp(c.y, q[1], ease(v / 0.2)); c.pose = 'stand'; }
        else { const run = Math.sin(w * Math.PI); c.pose = 'stand'; c.x = lerp(q[0], q[0] + 520, run); c.y = lerp(q[1], q[1] + 60, run); c.oy = -Math.abs(Math.sin(u * 15)) * 9; c.sx = (w < 0.5 ? 1 : -1) * -CATGEO[who][1]; E.pencilAt = E.headPos(who); E.mom.rot = 0.07 * run; E.mom.kids.momHead = 0.2 * run; } }   // steals Mom's pencil and runs; she leans after it
      else if (K === 'startle') { c.pose = 'stand'; c.oy -= Math.sin(Math.PI * v) * 150; c.sy = 1.12; c.kids[who + 'Tail'] = 0.9; }
      else if (K === 'zoomies') { c.pose = 'stand'; const w = Math.sin(v * TAU); c.x += d * 640 * Math.abs(Math.sin(v * Math.PI * 2)) * (v < 0.5 ? 1 : 1); c.oy -= Math.abs(Math.sin(u * 18)) * 12; c.sx = (Math.cos(v * Math.PI * 2 * 2) > 0 ? d : -d) * -CATGEO[who][1]; }
      else if (K === 'zoom') { c.pose = 'stand'; c.x += d * 600 * Math.sin(Math.PI * v); c.oy -= Math.abs(Math.sin(u * 16)) * 10; c.sx = (v < 0.5 ? d : -d) * -CATGEO[who][1]; }
      else { const tg = K === 'tv' ? [PROP.tv[0] - 150, PROP.tv[1] + 8] : [PROP.tape[0] + 96, PROP.tape[1] + 6]; c.x = lerp(c.x, tg[0], g); c.y = lerp(c.y, tg[1], g); c.pose = g < 0.98 ? 'stand' : null; c.sx = g < 0.98 ? (v < 0.5 ? Math.sign(tg[0] - E.catHome[E.cats.indexOf(c)][0]) : -Math.sign(tg[0] - E.catHome[E.cats.indexOf(c)][0])) * -CATGEO[who][1] : 1;
        if (g >= 0.98) { c.rot = Math.sin(u * 9) * 0.07; c.kids[who + 'Head'] = Math.sin(u * 9) * 0.12; if (K === 'tape') E.tapeNudge = Math.sin(u * 9) * 9; } else c.rot = 0; } }
    if (t > (E.catNext || 24) && !E.intro && !Object.keys(E.cat2).some((k) => E.cat2[k]) && !R.floofy && !R.spidey && !R.tux && !E.inTree) { E.catNext = t + 14 + Math.random() * 10; const night = (E.night || 0) > 0.5, pick = night ? 7 : E.dec && (E.igloo ? E.igloo.n : 4) < 15 && Math.random() < 0.55 ? 9 : Math.floor(Math.random() * 9), rc = () => ['tux', 'floofy', 'spidey'][Math.floor(Math.random() * 3)];
      if (pick === 0) { E.cat2.floofy = { t0: t, kind: 'zoom' }; E.cat2.spidey = { t0: t + 0.35, kind: 'zoom' }; } else if (pick === 1) E.cat2.spidey = { t0: t, kind: 'tv' }; else if (pick === 2) E.cat2.floofy = { t0: t, kind: 'tape' };
      else if (pick === 3) E.cat2[rc()] = { t0: t, kind: 'bear' }; else if (pick === 4) { E.cat2.tux = { t0: t, kind: 'startle' }; E.cat2.floofy = { t0: t + 0.08, kind: 'startle' }; SFX.meow('floofy'); } else if (pick === 5) E.cat2[rc()] = { t0: t, kind: 'chase' }; else if (pick === 6) E.cat2.spidey = { t0: t, kind: 'tvtop' }; else if (pick === 8) E.cat2[rc()] = { t0: t, kind: E.isWinter() ? 'ice' : 'splash' }; else if (E.dec && pick === 9) E.cat2[rc()] = { t0: t, kind: 'build' }; else E.cat2[rc()] = { t0: t, kind: 'zoomies' }; }
    E.catIdle(t); E.sandGuard();
    E.updateAct(t);
    // ---- little scenes that play on their own every 20 to 40 seconds (the interactive movie); lines in lines.js
    { if (E.epNext === undefined) E.epNext = t + 26;
      const win = E.isWinter(), sum = E.isSummer(), dark = (E.night || 0) > 0.45, idle = !E.intro && !E.ep && !Object.keys(R).some((k) => R[k]) && !E.inTree && !Object.keys(E.cat2).some((k) => E.cat2[k]) && !E.kikiAuto;
      if (idle && t > E.epNext && E.mode === 'landing') {
        const pool = E.dec ? ['cookies', 'cheer', 'dip', 'headline', 'snowball', 'skate'].concat(E.dec1 ? ['decor', 'decor'] : []) : ['ring', 'cookies', 'headline', 'guard', 'cheer', 'dip'].concat(win ? ['snowball', 'skate', 'skate'] : ['volley', 'duck']).concat(sum && !dark ? ['canoe'] : []).filter((k) => !(dark && (k === 'volley' || k === 'guard' || k === 'canoe')) && k !== E.epLast && !(k === 'headline' && !E.headline));
        const kind = E.forceEp || pool[Math.floor(Math.random() * pool.length)]; E.forceEp = null; E.epLast = kind; E.ep = { kind, t0: t, k: 0, len: { ring: 7, cookies: 14, headline: 7, guard: 8, snowball: 7.5, skate: 10, volley: 7, duck: 10.5, canoe: 11, cheer: 8, dip: 9, decor: 9 }[kind] };
        E.epNext = t + E.ep.len + 20 + Math.random() * 20; E.catNext = Math.max(E.catNext || 0, t + E.ep.len + 4); E.kikiNext = Math.max(E.kikiNext || 0, t + E.ep.len + 4);
        const P2 = (who) => E.headPos(who), F = (o) => E.epFx.push(Object.assign({ t0: t }, o));
        E.epFx = E.epFx || [];
        if (kind === 'ring') { const h = E.heads && E.heads.carlos; if (h) h.shut = t + 3.4; F({ k: 'ring', at: 1.6, dur: 1.1, a: [1356, 1000], b: () => { const q = P2('carlos'); return [q[0], q[1] + 175]; }, stay: 4 }); }
        if (kind === 'cheer') ['tux', 'floofy', 'spidey'].forEach((w, i) => { if (!E.cat2[w]) E.cat2[w] = { t0: t + 0.8 + i * 0.5, kind: 'pounce' }; });   // the cats hop one after another
        if (kind === 'dip' && !E.cat2.tux) E.cat2.tux = { t0: t + 0.5, kind: E.isWinter() ? 'ice' : 'splash' };
        if (kind === 'cookies') { E.kikiLap = false; E.kEat = { mode: 'heist', t0: t, len: 14, plate: { x: 0, y: 0, n: 3 }, px: 448, py: 1246 }; }
        if (kind === 'volley') { F({ k: 'ball', at: 0.6, dur: 1.3, a: () => { const q = P2('matt'); return [q[0] + 40, q[1] - 30]; }, b: () => P2('carlos'), hit: 1, then: [1500, 1010] }); }
        if (kind === 'duck') F({ k: 'duck', at: 0, dur: 10 });
        if (kind === 'snowball') { F({ k: 'snow', at: 0.3, dur: 0.6, a: () => P2('mom'), b: () => P2('matt') }); F({ k: 'snow', at: 1.8, dur: 0.6, a: () => P2('matt'), b: () => P2('carlos') }); F({ k: 'snow', at: 3.6, dur: 0.7, a: () => P2('carlos'), b: () => P2('mom') }); }
        if (kind === 'skate') { E.cat2.tux = { t0: t, kind: 'skate' }; E.cat2.spidey = { t0: t + 0.4, kind: 'skate' }; E.cat2.floofy = { t0: t + 0.8, kind: 'skate', wipe: 1 }; }
        if (kind === 'canoe') { F({ k: 'canoe', at: 0, dur: 11 }); E.cats.forEach((c) => { c.vis = false; }); setTimeout(() => E.cats.forEach((c) => { c.vis = true; }), 11000); }
        if (kind === 'guard') E.cat2.tux = { t0: t, kind: 'bear' };
      }
      const EP = E.ep; if (EP) { const u = t - EP.t0, L2 = (LN().scenes || {})[EP.kind] || [];
        while (EP.k < L2.length && L2[EP.k].at <= u) { const ln = L2[EP.k++]; let txt = ln.text; if (EP.kind === 'headline' && EP.k === 1) { const hl = (E.headline || '').replace(/\s+-\s+.*$/, ''); txt = ln.text + '“' + (hl.length > 64 ? hl.slice(0, 62).replace(/\s+\S*$/, '') + '…' : hl) + '”'; } E.bubble(ln.who, txt, EP.kind === 'headline' && EP.k === 1 ? 4.2 : undefined); }
        if (u > EP.len) E.ep = null; }
      if (E.epFx) E.epFx = E.epFx.filter((f) => t - f.t0 < f.at + f.dur + (f.stay || 0) + 0.6);
      if (E.porch === t && (!E.duskSaid || t - E.duskSaid > 150)) { E.duskSaid = t; E.ep = E.ep || { kind: 'dusk', t0: t, k: 0, len: 10 }; }
    }
    // Kiki has a life of her own: onto Mom's head for a purr, a nap in the sun, a walk along the bench, batting at what falls
    { const kk = E.kiki, ys = E.ys, hk = E.heads && E.heads.kiki;
      if (!E.kikiAuto && t > (E.kikiNext || 16) && !R.kiki && !E.cat2.kiki && !E.kikiLap && !E.intro) { const opts = (E.cold || 0) > 0.5 ? ['head'] : ys && ys.w.summer > 0.6 && ys.night > 0.4 ? ['zoom'] : ys && ys.sun > 0.35 && ys.sun < 0.65 ? ['nap'] : ys && ys.a === 'fall' && ys.blend > 0.1 ? ['bat'] : ['head', 'nap', 'bench', 'bat'], kind = opts[Math.floor(Math.random() * opts.length)];
        if (kind === 'zoom') { E.cat2.kiki = { t0: t, kind: 'zoom' }; E.kikiNext = t + 12 + Math.random() * 8; } else E.kikiAuto = { t0: t, kind }; }
      const A2 = E.kikiAuto; if (A2) { const u = t - A2.t0, dur = { head: 6.5, nap: 5, bench: 5.5, bat: 3 }[A2.kind], v = u / dur, g = ease(seg(v, 0, 0.16)) * (1 - ease(seg(v, 0.86, 1)));
        if (v >= 1 || R.kiki) { E.kikiAuto = null; E.kikiNext = t + 10 + Math.random() * 10; kk.pose = null; kk.oy = 0; }
        else if (A2.kind === 'head') { const q = E.headPos('mom'); kk.x = lerp(kk.x, q[0] + 4, g); kk.y = lerp(kk.y, q[1] - 40, g); kk.oy = -Math.sin(Math.PI * Math.min(1, seg(v, 0, 0.16) + seg(v, 0.86, 1))) * 70; kk.pose = g > 0.97 ? 'loaf' : 'stand';
          if (g > 0.97) { if (!A2.p) { A2.p = 1; SFX.purr(); E.heartsUntil = t + 3.5; } if (hk) hk.shut = t + 0.3; kk.kids.kikiTail = Math.sin(t * 2) * 0.2; } }
        else if (A2.kind === 'nap') { kk.pose = 'loaf'; if (hk) hk.shut = t + 0.3; kk.sy = 1 + 0.03 * Math.sin(t * 2); }
        else if (A2.kind === 'bench') { const w = seg(v, 0.16, 0.86), bx = lerp(330, 560, w < 0.5 ? w * 2 : 2 - w * 2); kk.x = lerp(kk.x, bx, g); kk.y = lerp(kk.y, 986, g); kk.pose = 'stand'; kk.sx = (w < 0.5 ? 1 : -1) * -CATGEO.kiki[1] * (g > 0.5 ? 1 : 1); kk.oy = -Math.abs(Math.sin(u * 9)) * 4; }
        else { kk.kids.kikiHead = Math.sin(u * 8) * 0.22; kk.oy = -Math.abs(Math.sin(u * 8)) * 16; } }
      else if (!E.cat2.kiki) { kk.sx = 1; kk.sy = 1; } }
    // Carlos: a high kick, the coffee flips off the plate and lands back on it, then a bow
    if (R.carlos) {
      const u = t - R.carlos.t0, ca = E.carlos;
      if (u > 2.45) { R.carlos = null; ca.rot = 0; E.cupB.rot = 0; }
      else {
        const kick = Math.sin(Math.PI * clamp(u / 0.55, 0, 1)); ca.kids.carlosL = 1.25 * kick; ca.oy -= kick * 18;
        const fl = seg(u, 0.25, 1.35); if (fl > 0 && fl < 1) { E.cupB.y -= Math.sin(Math.PI * fl) * 280; E.cupB.rot = TAU * 2 * fl; } else E.cupB.rot = 0;
        if (fl >= 1 && !R.carlos.clink) { R.carlos.clink = 1; SFX.pop(); }
        ca.rot = -0.3 * Math.sin(Math.PI * clamp((u - 1.45) / 0.95, 0, 1));
      }
    }
    // Carlos: "Watch! I can dance better than Matt!", then a headspin to his own sound effect.
    // The second coffee pops off the plate, waits in the air while he spins, and lands back on the plate.
    if (R.dance) {
      const D = R.dance, u = t - D.t0, s = u - D.len, ca = E.carlos, home = [E.cupB.x, E.cupB.y];
      if (s > 2.95) { R.dance = null; Object.assign(ca, { rot: 0, py: 0, sx: 1, sy: 1 }); ca.kids.carlosL = 0; ca.kids.carlosR = 0; E.cupB.rot = 0; }
      else if (s < 0) {
        ca.rot = Math.sin(u * 14) * 0.04; ca.oy -= Math.abs(Math.sin(u * 7)) * 6;
        const lift = clamp((u - (D.len - 0.45)) / 0.45, 0, 1); if (lift > 0) { D.cup = D.cup || home.slice(); E.cupB.x = D.cup[0]; E.cupB.y = D.cup[1] - ease(lift) * 120; }
      } else {
        if (!D.cup) D.cup = home.slice();
        const over = ease(seg(s, 0.15, 0.4)), back = ease(seg(s, 2.2, 2.45)), spin = s > 0.4 && s < 2.2;
        ca.py = 168; ca.rot = Math.PI * (over + back);
        ca.sx = spin ? Math.cos((s - 0.4) * 15) : 1; ca.sy = 1 - 0.14 * Math.sin(Math.PI * clamp(s / 0.15, 0, 1)) - 0.14 * Math.sin(Math.PI * seg(s, 2.45, 2.65));
        ca.oy -= Math.sin(Math.PI * seg(s, 0.15, 0.4)) * 70 + Math.sin(Math.PI * seg(s, 2.2, 2.45)) * 70;
        ca.kids.carlosL = spin ? 0.85 : 0; ca.kids.carlosR = spin ? -0.85 : 0;
        if (s < 2.5) { E.cupB.x = D.cup[0]; E.cupB.y = D.cup[1] - 120 + Math.sin(s * 5) * 6; E.cupB.rot = Math.sin(s * 3) * 0.2; }
        else { const k = ease(clamp((s - 2.5) / 0.3, 0, 1)); E.cupB.x = lerp(D.cup[0], home[0], k); E.cupB.y = lerp(D.cup[1] - 120, home[1], k); E.cupB.rot = 0; if (k >= 1 && !D.clink) { D.clink = 1; SFX.pop(); } }
      }
    }
    // Matt's welcome, the first time she opens the site: he stands up, waves, and points at each button as he names it
    if (E.intro) {
      const I = E.intro, TL = LN().tour || [], C = { done: (LN().tourEnd || 20) - 0.6 }, M = E.mattUp, u = t - I.t0 - 0.35;
      while (I.k < TL.length && TL[I.k].at <= u) { const ln = TL[I.k++]; E.bubble(ln.who, ln.text, 3.3); I.on2 = ln.on || null; }
      if (u > C.done + 0.45) { E.intro = null; E.focus = null; }
      else {
        const on = u < C.done ? I.on2 : null, b = on && E.propBox(on);
        E.focus = b ? on : null; if (on !== I.on) { I.on = on; I.since = u; }
        const up = clamp(u / 0.35, 0, 1), down = clamp((u - C.done) / 0.4, 0, 1), jab = b ? Math.sin(Math.PI * clamp((u - I.since) / 0.3, 0, 1)) : 0;   // a little hop each time he points at a new button
        Object.assign(M, { x: 236, y: 1176, rot: 0, lean: b ? 0.09 : 0, oy: -Math.sin(Math.PI * up) * 26 - Math.sin(Math.PI * down) * 14 - jab * 18 });
        let arm = Math.sin(u * 11) * 0.25;   // waving (his raised arm, as drawn, points up and out)
        if (b) { const sh = E.at(M, 624, 796); arm = Math.atan2(b.y + b.h / 2 - sh[1], b.x + b.w / 2 - sh[0]) - ARM0; }
        I.arm = I.arm === undefined ? arm : I.arm + (arm - I.arm) * Math.min(1, dt * 12);
        M.kids = { mattArm: I.arm * (1 - down), mattArmL: 0.15 };
      }
    }
    // Kiki: up into Mom's lap (on the newspaper, naturally), and back down on the next tap
    const lap = () => E.at(E.mom, 850, 952), feet = [540, 1110];
    if (R.kiki) {
      const u = clamp((t - R.kiki.t0) / 0.6, 0, 1), a = R.kiki.to === 'lap' ? feet : lap(), b = R.kiki.to === 'lap' ? lap() : feet;
      E.kiki.x = lerp(a[0], b[0], ease(u)); E.kiki.y = lerp(a[1], b[1], ease(u)) - Math.sin(Math.PI * u) * 110;
      if (u >= 1) { if (R.kiki.to === 'lap') { SFX.purr(); E.heartsUntil = t + 3; if (E.heads && E.heads.kiki) E.heads.kiki.shut = t + 2.6; } R.kiki = null; }
    } else if (E.kikiLap) { const q = lap(); E.kiki.x = q[0]; E.kiki.y = q[1]; E.kiki.kids.kikiTail = Math.sin(t * 1.0) * 0.2; E.kiki.kids.kikiHead = -0.12 + Math.sin(t * 0.8) * 0.06; }
    else { E.kiki.x = feet[0]; E.kiki.y = feet[1]; }
    if (E.kEat) E.updateKEat(t);
    if (E.kikiLap && !R.kiki && t > E.nextHeart) { E.nextHeart = t + (t < E.heartsUntil ? 0.42 : 2.4); const q = E.at(E.kiki, 850 + (Math.random() - 0.5) * 80, 790); E.fx.push({ k: 'heart', x: q[0], y: q[1], s: 12 + Math.random() * 8, c: Math.random() > 0.5 ? '#e2536b' : '#f08fa6', ph: Math.random() * 6, t0: t, life: 1.6 }); }
    // Tux: a backflip
    if (R.tux) { const u = clamp((t - R.tux.t0) / 0.95, 0, 1), c = E.tux; c.py = PY.tux; c.oy -= Math.sin(Math.PI * u) * 150; c.rot = -TAU * ease(u); c.sy = u > 0.85 ? 1 - 0.16 * Math.sin(Math.PI * (u - 0.85) / 0.15) : 1; if (u >= 1) { R.tux = null; c.rot = 0; c.py = 0; c.sy = 1; } }
    // Floofy: the zoomies, one lap of the lawn
    if (R.floofy) {
      const u = clamp((t - R.floofy.t0) / 2.8, 0, 1), c = E.floofy, h = E.catHome[1], px = c.x; let x, y;
      if (u < 0.15) { const v = ease(u / 0.15); x = lerp(h[0], 800, v); y = lerp(h[1], 1004, v); }
      else if (u < 0.85) { const a = -Math.PI / 2 + TAU * (u - 0.15) / 0.7; x = 800 + Math.cos(a) * 330; y = 1084 + Math.sin(a) * 80; }
      else { const v = ease((u - 0.85) / 0.15); x = lerp(800, h[0], v); y = lerp(1004, h[1], v); }
      c.x = x; c.y = y; c.oy = -Math.abs(Math.sin(t * 22)) * 10; if (Math.abs(x - px) > 0.5) c.flip = x > px ? -1 : 1;
      if (dt > 0 && Math.random() < 0.5) E.fx.push({ k: 'dust', x: x - (x > px ? 30 : -30), y: y - 4, t0: t, life: 0.5 });
      if (u >= 1) { R.floofy = null; c.flip = 1; }
    }
    // Spidey: climbs the library wall like a spider, dangles from the banner, floats back down under a leaf
    if (R.spidey) {
      const u = t - R.spidey.t0, c = E.spidey, h = E.catHome[2], wx = 1150;
      c.py = PY.spidey;
      if (u < 0.5) { const v = ease(u / 0.5); c.x = lerp(h[0], wx, v); c.y = lerp(h[1], 836, v) - Math.sin(Math.PI * v) * 60; c.rot = 0; }
      else if (u < 2.2) { const v = (u - 0.5) / 1.7; c.x = wx + Math.sin(u * 26) * 3; c.y = lerp(836, 622, ease(v)); c.oy = -Math.abs(Math.sin(u * 16)) * 8; c.rot = Math.sin(u * 13) * 0.14; }
      else if (u < 3.7) { const th = Math.sin((u - 2.2) * 4.2) * 0.38; c.x = wx + Math.sin(th) * 46; c.y = 622; c.rot = th; c.oy = 0; }
      else if (u < 5.2) { const v = (u - 3.7) / 1.5, sw = Math.sin(v * TAU * 1.5) * (1 - v); c.x = lerp(wx, h[0], v) + sw * 50; c.y = lerp(622, h[1], Math.pow(v, 1.1)); c.rot = 0; c.lean = Math.cos(v * TAU * 1.5) * 0.3 * (1 - v); c.chute = 1 - seg(v, 0.9, 1); if (!R.spidey.slid) { R.spidey.slid = 1; SFX.slide(); } }
      else { R.spidey = null; c.rot = 0; c.lean = 0; c.chute = 0; c.py = 0; c.oy = 0; }
    }
    if (E.cheer) { const u = t - E.cheer.t0, k = Math.abs(Math.sin(u * 9)) * Math.max(0, 1 - u / 1.4);   // everybody cheers
      if (u > 1.4) { E.cheer = null; E.mom.oy = 0; E.matt.oy = 0; E.kiki.oy = 0; } else { E.cats.forEach((c) => { c.oy -= k * 34; }); E.kiki.oy = -k * 30; E.carlos.oy -= k * 22; E.mom.oy = -k * 10; E.matt.kids.mattArm = -0.4 * k; E.matt.oy = -k * 16; } }
    E.birds = E.birds.filter((b) => t - b.t0 < 4);
  };
  P.drawBirds = function (c, t) {
    c.save(); c.strokeStyle = '#2b2622'; c.lineWidth = 3; c.lineCap = 'round';
    for (const b of this.birds) { const u = t - b.t0; if (u < 0) continue; const x = b.x + b.vx * u + Math.sin(u * 2 + b.ph) * 18, y = b.y + b.vy * u - 10 * u * u, f = Math.sin(u * 17 + b.ph) * 9, w = 16;
      c.beginPath(); c.moveTo(x - w, y - f); c.quadraticCurveTo(x - w * 0.4, y - 8 - f * 0.4, x, y); c.quadraticCurveTo(x + w * 0.4, y - 8 - f * 0.4, x + w, y - f); c.stroke(); }
    c.restore();
  };
  P.drawHat = function (c, t) {
    const E = this, sp = E.sp.partyHat; if (!E.hat || !sp) return;
    const u = t - E.hat.t0, k = u < 0.35 ? Math.sin(Math.PI * 0.5 * u / 0.35) * 1.15 : u < 0.5 ? lerp(1.15, 1, (u - 0.35) / 0.15) : 1, q = E.hatPos(), r = (E.mom.rot || 0) + ((E.mom.kids || {}).momHead || 0) - 0.2;
    c.save(); c.translate(q[0], q[1] + (E.mom.oy || 0)); c.rotate(r); c.scale(E.mom.s * k, E.mom.s * k); c.drawImage(sp.img, sp.x - 800, sp.y - 600); c.restore();
  };
  // the banner across the front of the library: it unrolls when the page opens, then ripples in the breeze
  const BN = [480, 360, 640, 108];
  const PZB = [96, 1160];   // the jigsaw box on the sand
  P.drawPuzzleBox = function (c, t) {
    const [x, y] = PZB, wg = Math.sin(t * 2.2) * 0.02;
    c.save(); c.translate(x, y); c.rotate(-0.05 + wg); c.scale(0.86, 0.86); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
    c.fillStyle = 'rgba(20,30,40,0.18)'; c.beginPath(); c.ellipse(6, 6, 108, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#7b3fa0'; c.beginPath(); c.rect(-98, -92, 196, 92); c.fill(); c.stroke();
    const g = c.createLinearGradient(-90, -150, 90, -94); g.addColorStop(0, '#ff3d8b'); g.addColorStop(0.5, '#ff9a3d'); g.addColorStop(1, '#8a3dff');
    c.fillStyle = g; c.beginPath(); c.rect(-106, -118, 212, 34); c.fill(); c.stroke();
    c.fillStyle = '#ffd84a'; c.beginPath(); const px = 40, py = -56, r = 15; c.moveTo(px - r, py - r); c.lineTo(px - 4, py - r); c.arc(px, py - r, 6, Math.PI, 0); c.lineTo(px + r, py - r); c.lineTo(px + r, py - 4); c.arc(px + r, py, 6, -Math.PI / 2, Math.PI / 2); c.lineTo(px + r, py + r); c.lineTo(px - r, py + r); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fffdf6'; c.font = 'bold 30px "Patrick Hand", "Comic Sans MS", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PUZZLE', -30, -50); c.font = 'bold 18px "Patrick Hand", cursive'; c.fillStyle = INK; c.fillText('NINJA CREW', 0, -101);
    c.restore();
  };
  P.drawBanner = function (c, t) {   // a little plane tows the banner across the sky: 8 s across, then a 6 s gap
    const E = this, sp = E.sp[E.won ? 'bannerWon' : E.dec && E.sp.bannerSkate ? 'bannerSkate' : 'bannerPlay']; E.bnRect = null; if (!sp) return;
    const [bx, by, bw, bh] = BN, P0 = 14, p = (t - 0.6) % P0; if (t < 0.6 || p > 8) return;
    { const n = Math.floor((t - 0.6) / P0); if (n % 3 === 1 && p > 2.5 && E.planetsSaid !== n && !E.intro) { E.planetsSaid = n; E.bubble('mom', 'Jesus, the planets are flying!', 4); } }   // Mom, every third pass
    const u = p / 8, x0 = lerp(W + 260, -bw - 420, u), DX = x0 - bx, DY = -175 + Math.sin(t * 1.3) * 6;
    const dy = (x) => { const v = clamp((x - x0) / bw, 0, 1); return Math.sin(v * Math.PI * 3 + t * 6) * 5 * v; };
    // the plane, ahead of the banner
    const px = x0 - 190, py = by + bh / 2 + DY - 6 + Math.sin(t * 2.1) * 4;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#2b2622'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(px + 70, py + 2); c.quadraticCurveTo((px + 70 + x0) / 2, py + 22, x0, by + bh / 2 + DY + dy(x0)); c.stroke();
    c.fillStyle = '#d8453a'; c.beginPath(); c.moveTo(px - 70, py); c.quadraticCurveTo(px - 60, py - 20, px - 10, py - 18); c.lineTo(px + 62, py - 12); c.lineTo(px + 78, py - 34); c.lineTo(px + 88, py - 34); c.lineTo(px + 84, py + 6); c.quadraticCurveTo(px, py + 18, px - 70, py); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f6c95a'; c.beginPath(); c.moveTo(px - 8, py - 2); c.lineTo(px + 26, py + 30); c.lineTo(px + 44, py + 28); c.lineTo(px + 22, py - 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#bfe0e2'; c.beginPath(); c.moveTo(px - 40, py - 8); c.quadraticCurveTo(px - 34, py - 22, px - 16, py - 20); c.lineTo(px - 14, py - 8); c.closePath(); c.fill(); c.stroke();
    const sp2 = Math.floor(t * 30) % 2; c.beginPath(); c.moveTo(px - 74, py - 2 - (sp2 ? 22 : 8)); c.lineTo(px - 74, py - 2 + (sp2 ? 22 : 8)); c.stroke();
    c.restore();
    c.save(); c.translate(DX, DY);
    for (let sx = 0; sx < sp.w; sx += 6) { const sw = Math.min(6, sp.w - sx); c.drawImage(sp.img, sx, 0, sw, sp.h, sp.x + sx, sp.y + dy(sp.x + sx + DX), sw, sp.h); }
    c.restore();
    E.bnRect = [bx + DX, by + DY, bw, bh];
  };
  const SHORE_S = [[-460, 846], [-10, 846], [300, 852], [600, 844], [860, 828], [1010, 806], [1070, 784], [1090, 760], [1120, 850], [1600, 866], [2700, 866]];
  const shoreY = (x) => { for (let i = 0; i < SHORE_S.length - 1; i++) { const a = SHORE_S[i], b = SHORE_S[i + 1]; if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 866; };
  // the sand guard: a cat on the ground never stands in the pond (the chair, the TV, the beach house roof, the canoe and the winter ice are the planned exceptions)
  P.sandGuard = function () { const E = this, R = E.react || {};
    for (const who of ['tux', 'floofy', 'spidey']) { const c = E[who]; if (!c || c.vis === false) continue; const T2 = E.cat2[who], K = T2 && T2.kind;
      if (K === 'skate' || K === 'ice' || K === 'build' || K === 'bear' || K === 'tvtop' || R[who] || (who === 'floofy' && E.inTree) || (E.ep && E.ep.kind === 'canoe')) continue;
      const sy = shoreY(c.x), m = K === 'splash' ? 66 : 70; if (c.y > sy - 80 && c.y < sy + m) c.y = sy + m; } };
  // little cat things between the big ones: slow blinks, ear twitches, a yawn, kneading the towel
  P.catIdle = function (t) { const E = this, R = E.react || {}; E.idle = E.idle || {};
    for (const who of ['tux', 'floofy', 'spidey']) { const c = E[who], h = E.heads && E.heads[who]; if (!c || !h || E.cat2[who] || R[who]) { E.idle[who] = null; continue; }
      let I = E.idle[who]; if (!I) I = E.idle[who] = { next: t + 2 + Math.random() * 6 };
      if (!I.kind && t > I.next) { I.kind = ['blink', 'twitch', 'yawn', 'knead', 'blink', 'twitch'][Math.floor(Math.random() * 6)]; I.t0 = t; if (I.kind === 'blink') h.shut = t + 0.7; if (I.kind === 'yawn') { (E.mouthOpen = E.mouthOpen || {})[who] = t + 1.1; h.shut = t + 1.2; } }
      if (I.kind) { const u = t - I.t0, len = { blink: 0.8, twitch: 0.5, yawn: 1.4, knead: 2.6 }[I.kind];
        if (u > len) { I.kind = null; I.next = t + 3 + Math.random() * 7; c.kids[who + 'Head'] = 0; c.sy = 1; c.oy = 0; continue; }
        if (I.kind === 'twitch') c.kids[who + 'Head'] = Math.sin(u * 40) * 0.05 * (1 - u / len);
        if (I.kind === 'yawn') { c.kids[who + 'Head'] = -0.16 * Math.sin(Math.PI * u / len); c.sy = 1 + 0.04 * Math.sin(Math.PI * u / len); }
        if (I.kind === 'knead') { c.oy = -Math.abs(Math.sin(u * 7)) * 3; c.kids[who + 'Head'] = Math.sin(u * 7) * 0.03; if (h && u < 0.1) h.shut = t + 2.4; } } } };
  // the striped beach towel the cats share
  // Kiki and the cookies: the heist off the picnic table (a scene) and the catch out of the air (Carlos's cookie tap)
  P.updateKEat = function (t) { const E = this, K = E.kEat, kk = E.kiki, u = t - K.t0, ca = E.carlos, base = [kk.x, kk.y], hk = E.heads && E.heads.kiki;
    if (u > K.len) { E.kEat = null; kk.pose = null; kk.sx = 1; kk.sy = 1; kk.oy = 0; kk.kids.kikiHead = 0; if (K.mode === 'heist') ca.sx = 1; return; }
    const chomp = (at) => { if (u >= at && !K['c' + at]) { K['c' + at] = 1; (E.mouthOpen = E.mouthOpen || {}).kiki = t + 0.22; if (K.plate) K.plate.n = Math.max(0, K.plate.n - 1); K.face = Math.min(6, (K.face || 0) + 2); const q = E.headPos('kiki');
      for (let i = 0; i < 8; i++) E.fx.push({ k: 'crumb', x: q[0] + (Math.random() - 0.5) * 30, y: q[1] + 14, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 140, gy: kk.y + 6 + Math.random() * 10, t0: t, life: 1.6, r: 2 + Math.random() * 2.5 }); if (SFX.pop) SFX.pop(); } };
    const munch = (u0) => { kk.kids.kikiHead = 0.22 * Math.abs(Math.sin((u - u0) * 7)); kk.sx = 1 + 0.05 * Math.abs(Math.sin((u - u0) * 14)); };   // head down, cheeks puffing
    if (K.mode === 'heist') { const tb = [496, 1254];
      // Carlos: plate down, turns his back, turns round again
      if (u < 1.0) { const w = ease(seg(u, 0.35, 1.0)), h0 = E.at(ca, 1092, 690); K.plate.x = lerp(h0[0], K.px, w); K.plate.y = lerp(h0[1], K.py, w) - Math.sin(Math.PI * w) * 60; }
      ca.sx = u < 1.2 ? 1 : u < 1.5 ? lerp(1, -0.45, (u - 1.2) / 0.3) : u < 5.8 ? -0.45 : u < 6.1 ? lerp(-0.45, 1, (u - 5.8) / 0.3) : 1;   // turns side-on, looking off at the pond
      if (u >= 1.6 && u < 2.6) { const w = ease((u - 1.6) / 1.0); kk.pose = 'stand'; kk.sy = 0.8; kk.sx = -1; kk.x = lerp(base[0], tb[0] + 40, w); kk.y = lerp(base[1], tb[1] - 6, w); kk.oy = -Math.abs(Math.sin(u * 12)) * 2; }
      else if (u >= 2.6 && u < 3.0) { const w = (u - 2.6) / 0.4; kk.pose = 'stand'; kk.sx = -1; kk.sy = 0.8 + 0.2 * w; kk.x = lerp(tb[0] + 40, tb[0], w); kk.y = lerp(tb[1] - 6, tb[1], w); kk.oy = -Math.sin(Math.PI * w) * 24; }
      else if (u >= 3.0 && u < 5.4) { kk.x = tb[0]; kk.y = tb[1]; kk.pose = null; munch(3.0); chomp(3.25); chomp(4.05); chomp(4.85); if (hk) hk.shut = t + 0.2; }
      else if (u >= 5.4 && u < 5.9) { const w = ease((u - 5.4) / 0.5); kk.pose = 'stand'; kk.sx = 1; kk.x = lerp(tb[0], base[0], w); kk.y = lerp(tb[1], base[1], w); kk.oy = -Math.sin(Math.PI * w) * 80; }
      else if (u >= 5.9) { kk.pose = null; kk.kids.kikiHead = -0.12; if (u > 6.4 && u < 6.7 && hk) hk.shut = t + 0.1; }   // sits very still, looking innocent
      if (u > 8.6 && !K.lick) { K.lick = 1; (E.mouthOpen = E.mouthOpen || {}).kiki = t + 0.5; }
      if (u > 12.6 && !K.burp) { K.burp = 1; const q = E.headPos('kiki'); E.fx.push({ k: 'burp', x: q[0] + 30, y: q[1] - 30, t0: t, life: 1.6 }); (E.mouthOpen = E.mouthOpen || {}).kiki = t + 0.3; } }
    else { // the catch: Carlos lobs one, Kiki springs up and snaps it out of the air, then crunches it
      if (u >= 0.25 && u < 0.85) { const w = Math.sin(Math.PI * (u - 0.25) / 0.6); kk.sy = 1 - 0.15 * w; }
      else if (u >= 0.85 && u < 1.55) { const w = (u - 0.85) / 0.7; kk.pose = 'stand'; kk.oy = -Math.sin(Math.PI * w) * 190; kk.sy = 1.08; kk.kids.kikiHead = -0.3 * Math.sin(Math.PI * w); if (w > 0.45 && !K.got) { K.got = 1; E.cookieCaught = t; (E.mouthOpen = E.mouthOpen || {}).kiki = t + 0.15; SFX.pop && SFX.pop(); } }
      else if (u >= 1.55) { kk.pose = null; if (u < 3.2) { munch(1.55); chomp(1.8); chomp(2.5); } else kk.kids.kikiHead = 0; } } };
  P.drawKEat = function (c, t) { const E = this, K = E.kEat; if (!K) return;
    if (K.plate) { const p = K.plate; c.save(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 3.5; c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(p.x, p.y, 34, 11, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#3f8db0'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y, 25, 7, 0, 0, TAU); c.stroke();
      for (let i = 0; i < p.n; i++) { const x = p.x - 14 + i * 14, y = p.y - 6 - (i === 1 ? 6 : 0); c.fillStyle = '#c98a4a'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, 12, 7, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#4a2c18'; for (const [dx, dy] of [[-4, -2], [4, 1], [0, 3]]) { c.beginPath(); c.arc(x + dx, y + dy, 1.8, 0, TAU); c.fill(); } } c.restore(); }
    if (K.face) { const q = E.headPos('kiki'), sc = E.kiki.s / 0.55; c.save(); c.fillStyle = '#c98a4a'; c.strokeStyle = '#6b4220'; c.lineWidth = 1.2; for (let i = 0; i < K.face; i++) { const x = q[0] + [-16, 13, -6, 18, 4, -20][i] * sc, y = q[1] + [16, 20, 26, 10, 30, 6][i] * sc; c.beginPath(); c.arc(x, y, (i % 2 ? 3.2 : 2.6) * sc, 0, TAU); c.fill(); c.stroke(); } c.restore(); } };
  // ---- December: the igloo the cats build, the blizzards, the lights on the beach house
  const IG = [522, 804];   // the igloo the cats build, on the ice clear of the tree
  P.drawIgloo = function (c, t) { const E = this, G = E.igloo || (E.igloo = { n: 9, coat: 0 }), n = Math.min(15, G.n), [x0, y0] = IG, R0 = 92, bh = 24, rows = [5, 4, 3, 2, 1];
    c.save(); c.lineJoin = 'round'; c.globalAlpha = 0.2; c.fillStyle = '#3d6a8a'; c.beginPath(); c.ellipse(x0, y0 + 4, R0 + 14, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    let k = 0;
    for (let r = 0; r < rows.length; r++) { const yb = y0 - r * bh, rr = R0 * Math.cos(Math.asin(Math.min(0.97, (r * bh) / (R0 * 1.12)))), m = rows[r];
      for (let i = 0; i < m; i++) { if (k >= n) break; k++; const w = (rr * 2) / m, x = x0 - rr + i * w;
        c.fillStyle = (i + r) % 2 ? '#f4f9fd' : '#e6f1f8'; c.strokeStyle = '#7fa6c2'; c.lineWidth = 2.2; c.beginPath(); c.roundRect ? c.roundRect(x + 1, yb - bh + 1, w - 2, bh - 2, 5) : c.rect(x + 1, yb - bh + 1, w - 2, bh - 2); c.fill(); c.stroke(); } }
    if (n >= 6) { c.fillStyle = '#2c3e52'; c.beginPath(); c.moveTo(x0 - 15, y0); c.lineTo(x0 - 15, y0 - 16); c.arc(x0, y0 - 16, 15, Math.PI, 0); c.lineTo(x0 + 15, y0); c.closePath(); c.fill(); c.strokeStyle = '#7fa6c2'; c.lineWidth = 2; c.stroke(); }
    if (G.done) { const fx = x0 + 4, fy = y0 - 5 * bh - 2, up = ease(clamp((t - G.done) / 0.6, 0, 1)); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 46 * up); c.stroke(); c.fillStyle = '#e2536b'; c.beginPath(); c.moveTo(fx, fy - 46 * up); c.lineTo(fx + 30 * up + Math.sin(t * 6) * 3, fy - 38 * up); c.lineTo(fx, fy - 30 * up); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `bold ${10 * up}px sans-serif`; c.fillText('M', fx + 6, fy - 35 * up); }   // the finished igloo gets Maryellen's flag
    if (G.slip && t - G.slip < 1.4) { const u = (t - G.slip) / 1.4; c.save(); c.translate(x0 + 30 + 120 * u, y0 - 4 * bh - 10 + 140 * u * u - 60 * Math.sin(Math.PI * u)); c.rotate(u * 5); c.fillStyle = '#f4f9fd'; c.strokeStyle = '#7fa6c2'; c.lineWidth = 2; c.fillRect(-18, -9, 36, 18); c.strokeRect(-18, -9, 36, 18); c.restore(); }   // a block slides off the top
    if (G.coat > 0.02 && n > 0) { c.globalAlpha = Math.min(1, G.coat); c.fillStyle = '#ffffff'; const top = y0 - Math.min(5, Math.ceil(n / 3)) * bh; c.beginPath(); c.ellipse(x0, top + 6, R0 * 0.55, 8, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.restore(); };
  P.blizzardLevel = function (t) { const E = this; if (!E.dec || E.mode !== 'landing' || E.intro) return 0; const u = (t - (E.blzT0 === undefined ? (E.blzT0 = t) : E.blzT0)) % 15;   // every 15 s: rolls in, howls for a few seconds, clears
    return u < 9 ? 0 : u < 10.2 ? ease((u - 9) / 1.2) : u < 13 ? 1 : u < 14.6 ? 1 - ease((u - 13) / 1.6) : 0; };
  P.drawBlizzard = function (c, t) { const E = this, L = E.blizzardLevel(t); if (L <= 0.01) { if (E.blzOn) { E.blzOn = 0; if (E.igloo) E.igloo.coat = 1; } return; } E.blzOn = 1;
    if (L > 0.55) for (const w of ['matt', 'carlos', 'mom']) { const h = E.heads && E.heads[w]; if (h) h.shut = t + 0.12; }   // everyone squints
    const v = E.v, x0 = v.x, y0 = v.y, ww = E.vw / v.s, hh = E.vh / v.s; c.save();
    c.globalAlpha = 0.52 * L; c.fillStyle = '#eef4fa'; c.fillRect(x0, y0, ww, hh);
    c.strokeStyle = '#ffffff'; c.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const sp = 900 + (i % 7) * 140, yy = y0 + ((i * 97.13) % 1) * hh + ((i * 53) % hh), xx = x0 + ww - (((t * sp + i * 211) % (ww + 300))) + 150, len = 26 + (i % 5) * 14;
      c.globalAlpha = L * (0.35 + 0.5 * ((i % 3) / 2)); c.lineWidth = 2 + (i % 3); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + len, yy - len * 0.18); c.stroke(); }
    c.restore(); };
  P.drawLights = function (c, t) { const cols = ['#e2536b', '#f6c95a', '#3fae6a', '#3f8db0', '#f08fa6'], pts = [];
    const seg2 = (a, b, n, sag) => { for (let i = 0; i <= n; i++) { const u = i / n; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * ((u * 3) % 1)) * sag]); } };
    seg2([1094, 648], [1150, 582], 6, 3); seg2([1150, 582], [1372, 582], 18, 6); seg2([1372, 582], [1426, 648], 6, 3); seg2([1094, 650], [1426, 650], 24, 7);
    c.save(); c.strokeStyle = '#2f4a2f'; c.lineWidth = 1.6; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
    pts.forEach((p, i) => { const on = 0.55 + 0.45 * Math.sin(t * 2.2 + i * 1.7); c.globalAlpha = 0.35 * on; c.fillStyle = cols[i % 5]; c.beginPath(); c.arc(p[0], p[1] + 5, 9, 0, TAU); c.fill(); c.globalAlpha = 1; c.beginPath(); c.ellipse(p[0], p[1] + 5, 3.2, 4.6, 0, 0, TAU); c.fill(); });
    c.restore(); };
  // ---- December's prize: a skating routine on the frozen pond, scored all tens
  P.startSkate = function (audio, onEnd) { const E = this; E.skate = { t0: E.clock, audio, onEnd, trail: { m: [], c: [], w: [] } };
    E.skM = E.actor('mattStand', -200, 780, 0.4); E.skC = E.actor('carlos', -320, 790, 0.66); E.skW = E.actor('momShow', -260, 785, 0.4);
    E.ep = null; E.react = {}; E.kEat = null; E.bubs = {}; E.bubEnd = 0; for (const w of ['matt', 'carlos', 'mom']) E[w].vis = false; E.paperA.vis = false;
    ['tux', 'floofy', 'spidey'].forEach((w, i) => { E.cat2[w] = { t0: E.clock + 17.5 + i * 0.6, kind: 'skate' }; }); E.catNext = E.clock + 40; E.epNext = E.clock + 45; };
  P.endSkate = function () { const E = this, S = E.skate; if (!S) return; E.skate = null; for (const w of ['matt', 'carlos', 'mom']) E[w].vis = true; E.paperA.vis = true; E.skM = E.skC = E.skW = null; if (S.onEnd) S.onEnd(); };
  P.updSkate = function (t) { const E = this, S = E.skate; if (!S) return; const u = S.audio && !S.audio.paused && S.audio.currentTime > 0 ? S.audio.currentTime : t - S.t0;
    if (t - S.t0 > 36) return E.endSkate();
    const M = E.skM, C = E.skC, W = E.skW, Y = 772;
    const spinS = (a, ang) => { const k = Math.cos(ang); a.sx = Math.sign(k || 1) * Math.max(0.18, Math.abs(k)); };
    const arms = (a, up) => { if (a === W) { a.kids.momArmL = -0.17 + 1.63 * up; a.kids.momArmUp = 2.83 - 1.7 * up; } else if (a === M) { a.kids.mattArmL = -1.1 * up; a.kids.mattArm = 1.1 * up; } };
    const fig = (a, cx, ph, r, sp) => { const w = u * sp + ph, x = cx + r * Math.sin(w), y = Y + 26 * Math.sin(2 * w), dx = Math.cos(w); a.x = x; a.y = y; a.sx = dx >= 0 ? 1 : -1; a.rot = 0.12 * Math.sin(2 * w); a.oy = 0; };
    for (const a of [M, C, W]) { a.rot = 0; a.oy = 0; a.sy = 1; }
    if (u < 3.3) { const e = ease(u / 3.3); M.x = lerp(-200, 930, e); W.x = lerp(-280, 560, e); C.x = lerp(-380, 700, e); M.y = Y + 4; W.y = Y; C.y = Y + 10; for (const a of [M, C, W]) { a.sx = 1; a.rot = -0.08; } arms(W, 1); arms(M, 1); }
    else if (u < 10.5) { fig(W, 560, 0, 150, 1.4); fig(C, 720, 0.25, 150, 1.4); fig(M, 960, 1.6, 110, 1.6); arms(W, 1.1); arms(M, 0.9); }
    else if (u < 14) { const k = (u - 10.5) / 3.5, x = lerp(460, 760, ease(k)); C.x = x; C.y = Y + 8; W.x = x - 58; W.y = Y; C.sx = W.sx = 1; C.rot = W.rot = -0.06; arms(W, 1.4); fig(M, 960, 2.2, 110, 1.6); arms(M, 1); }
    else if (u < 17.5) { const k = (u - 14) / 3.5, lift = Math.sin(Math.PI * clamp(k * 1.15, 0, 1)), ang = k * TAU * 2.2; C.x = 760; C.y = Y + 8; W.x = 760 + 6 * Math.sin(ang); W.y = Y; W.oy = -150 * lift; spinS(C, ang); spinS(W, ang + Math.PI); arms(W, 1.6); W.rot = 0.3 * lift * Math.sin(ang);   // the lift
      fig(M, 990, 2.6, 90, 1.6); }
    else if (u < 21) { const k = (u - 17.5) / 3.5, j = clamp((k - 0.15) / 0.4, 0, 1), air = j > 0 && j < 1; M.x = lerp(1060, 860, ease(k)); M.y = Y + 4; M.oy = air ? -170 * Math.sin(Math.PI * j) : 0; if (air) spinS(M, j * TAU * 3); else M.sx = -1; arms(M, air ? 0.2 : 1.3);   // Matt's triple
      C.x = 640 + 30 * Math.sin(u); C.y = Y + 8; W.x = 560 - 30 * Math.sin(u); W.y = Y; C.sx = 1; W.sx = -1; arms(W, 1); }
    else if (u < 26) { const ang = (u - 21) * (6 + (u - 21) * 3); W.x = 540; W.y = Y; C.x = 700; C.y = Y + 8; M.x = 870; M.y = Y + 4; spinS(W, ang); spinS(C, ang + 1); spinS(M, ang + 2); arms(W, 1.7); arms(M, 1.7); W.sy = M.sy = C.sy = 1 + 0.03 * Math.sin(ang * 2); }
    else { const k = ease(clamp((u - 26) / 1.6, 0, 1)); W.x = lerp(540, 610, k); C.x = lerp(700, 720, k); M.x = lerp(870, 830, k); W.y = M.y = C.y = lerp(Y, Y + 70, k); for (const a of [M, C, W]) a.sx = 1; arms(W, u > 28.4 ? 0.3 : 1.7); arms(M, u > 28.4 ? 0.3 : 1.7); if (u > 28.4) { const b = Math.sin(Math.PI * clamp((u - 28.4) / 1.4, 0, 1)); for (const a of [M, C, W]) a.rot = 0.25 * b; } }
    for (const [a, k] of [[M, 'm'], [C, 'c'], [W, 'w']]) { const tr = S.trail[k]; tr.push([a.x, a.y + 2]); if (tr.length > 40) tr.shift(); }
    if (u > 28.8 && !S.cards) S.cards = t;
    if (u > 29.6 && !S.said) { S.said = 1; E.bubble('carlos', 'Perfect tens!', 4); } };
  P.drawSkate = function (c, t) { const E = this, S = E.skate; if (!S) return;
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3; c.lineCap = 'round'; for (const k of ['m', 'c', 'w']) { const tr = S.trail[k]; c.beginPath(); tr.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore();
    for (const a of [E.skC, E.skW, E.skM].sort((p, q) => p.y - q.y)) E.drawActor(c, a); };
  P.drawCards = function (c, t) { const E = this, S = E.skate; if (!S || !S.cards) return; const v = E.v, x0 = v.x, ww = E.vw / v.s, yb = v.y + E.vh / v.s - 26 / v.s, n = 5, sc = 1 / v.s;
    for (let i = 0; i < n; i++) { const k = clamp((t - S.cards - i * 0.22) / 0.35, 0, 1); if (k <= 0) continue; const x = x0 + ww * (0.18 + 0.64 * i / (n - 1)), h = 70 * sc, w = 96 * sc, y = yb - h * ease(k) - 10 * sc;
      c.save(); c.translate(x, y); c.rotate((i - 2) * 0.05); c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 3 * sc; c.beginPath(); c.roundRect ? c.roundRect(-w / 2, -h / 2, w, h, 8 * sc) : c.rect(-w / 2, -h / 2, w, h); c.fill(); c.stroke();
      c.fillStyle = '#1f4e8c'; c.font = `bold ${38 * sc}px "Patrick Hand", "Comic Sans MS", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10.0', 0, 2 * sc); c.restore(); } };
  // ---- December rink: everyone skates on the frozen pond all day; tap a skater and down they go
  const RINK = { x0: 330, x1: 1080, y0: 716, y1: 842 };
  P.rinkInit = function () { const E = this; if (E.rink) return; const t = E.clock || 0;
    const mk = (id, rig, s, kind, sp, ph) => ({ id, a: id === 'kiki' ? E.kiki : CATS.includes(id) ? E[id] : E.actor(rig, 600, 760, s), s, kind, sp, ph, cat: CATS.includes(id) || id === 'kiki', trail: [], fall: null, trick: null, nextTrick: t + 14 + Math.random() * 5, px: 600, py: 760, mx: 600, my: 760 });
    E.rink = [mk('mom', 'momShow', 0.4, 'grace', 0.42, 0), mk('carlos', 'carlos', 0.66, 'grace', 0.42, 0.35), mk('matt', 'mattSkate', 0.4, 'wobbly', 0.5, 2.1),
      mk('kiki', null, 0.33, 'cat', 0.62, 3.3), mk('tux', null, 0.3, 'cat', 0.7, 4.2), mk('floofy', null, 0.3, 'cat', 0.66, 5.0), mk('spidey', null, 0.3, 'cat', 0.74, 5.9)];
    for (const w of ['matt', 'carlos', 'mom']) E[w].vis = false; };
  P.rinkPath = function (k, u) { // each skater's loop: the pair's big oval (backwards for part of it), Matt's figure-eights, the cats' conga line
    const cx = (RINK.x0 + RINK.x1) / 2, cy = (RINK.y0 + RINK.y1) / 2, rx = (RINK.x1 - RINK.x0) / 2, ry = (RINK.y1 - RINK.y0) / 2, surge = 0.09 * Math.sin(u * (k.cat ? 7 : 3.2) + k.ph), w = u * k.sp + k.ph + surge;   // speed surges with each push
    // people keep to the right of the pond, the cats to their own loop on the left, so nobody skates over anybody
    if (k.id === 'mom') return [800 + 145 * Math.sin(w), cy + ry * 0.6 * Math.cos(w)];
    if (k.id === 'carlos') return [800 + 145 * Math.sin(w) + 66, cy + ry * 0.6 * Math.cos(w) + 8];
    if (k.id === 'matt') return [820 + 150 * Math.sin(w), cy + ry * 0.75 * Math.sin(2 * w)];
    const lag = { kiki: 0, tux: 0.85, floofy: 1.7, spidey: 2.55 }[k.id], w2 = u * 0.7 + 4.2 - lag + surge * 0.5;
    return [425 + 85 * Math.sin(w2), cy + ry * 0.7 * Math.cos(w2)]; };
  P.rinkTap = function (wx, wy) { const E = this; if (!E.rink || (E.rinkOpen && E.clock - E.rinkOpen < 11)) return null; const t = E.clock || 0;
    for (const k of E.rink) { const a = k.a; if (!a || k.fall) continue; const s = a.s, hit = E.hitActor(a, wx, wy) || Math.hypot(wx - a.x, wy - (a.y + a.oy - (k.cat ? 50 : 110) * s / 0.45)) < (k.cat ? 42 : 58);
      if (hit) { if (k.cat) { k.tap = { t0: t, kind: ['flip', 'spin', 'wave'][(k.taps = (k.taps || 0) + 1) % 3] }; return 'skater'; }
        k.trick = { kind: 'showoff', t0: t }; if (k.id !== 'matt') { const o = E.rink.find((q) => q.id === (k.id === 'mom' ? 'carlos' : 'mom')); if (o && !o.trick) o.trick = { kind: 'pair', t0: t + 0.4 }; } return 'skater'; } }
    return null; };
  const spinSx = (ang, flip) => Math.sign(Math.cos(ang)) * Math.max(0.2, Math.abs(Math.cos(ang))) * flip;
  P.updRink = function (t) { const E = this; E.rinkInit(); for (const w of ['matt', 'carlos', 'mom', 'cupA', 'cupB']) if (E[w]) E[w].vis = false;
    E.epNext = t + 999; E.catNext = t + 999; E.kikiNext = t + 999; E.ep = null; E.cat2 = {}; E.kikiAuto = null; E.kikiLap = false;
    if (!E.rinkOpen && !E.intro) E.rinkOpen = t;
    const O = E.rinkOpen ? t - E.rinkOpen : -1, opening = !E.rinkOpen || O < 11.5;
    const byId = {}; for (const k of E.rink) byId[k.id] = k;
    for (const k of E.rink) { if (k.cat) { E.catWork(k, t, O); continue; } const a = k.a, s0 = k.s; a.rot = 0; a.oy = 0; a.sy = 1; a.vis = true; if (k.cat) { a.pose = 'stand'; a.kids[k.id + 'Head'] = 0; a.kids[k.id + 'Tail'] = 0; } else a.kids = {};
      let x, y, facing, arms = 1, leg = 0, lean = 0;
      const p = E.rinkPath(k, t), p2 = E.rinkPath(k, t + 0.06), p0 = E.rinkPath(k, t - 0.06), dx = p2[0] - p[0], dy = p2[1] - p[1];
      x = p[0]; y = p[1]; facing = dx >= 0 ? 1 : -1;
      const turn = (p2[0] - p[0]) * (p[1] - p0[1]) - (p2[1] - p[1]) * (p[0] - p0[0]);   // which way the path is curving: lean into it
      lean = clamp(turn * 0.004, -0.28, 0.28);
      const stride = Math.sin(t * (k.cat ? 9 : 4.4) + k.ph * 3);
      // the pair skate backwards for part of each lap
      if ((k.id === 'mom' || k.id === 'carlos') && Math.sin((t * k.sp + k.ph) * 0.5) > 0.55) facing = -facing;
      // ---- the opening: Matt alone on one leg, sweeping a circle; everybody else at the edge clapping
      if (opening) { const SPOT = { mom: [688, 724], carlos: [752, 730], kiki: [586, 870], tux: [640, 870], floofy: [690, 870], spidey: [736, 868] };
        const OP = O < 0 ? 0 : O, gl = ease(clamp(OP / 1.6, 0, 1));
        if (k.id === 'matt') { const C = [915, 806], ang = clamp((OP - 1.6) / 7, 0, 1) * TAU * 1.15 - Math.PI / 2;
          if (OP < 1.6) { x = lerp(330, C[0], gl); y = lerp(840, C[1] + 44, gl); facing = 1; }
          else if (OP < 8.6) { x = C[0] + 108 * Math.cos(ang); y = C[1] + 36 * Math.sin(ang) + 44 * 0; facing = -Math.sin(ang) >= 0 ? 1 : -1; leg = ease(clamp((OP - 1.6) / 0.8, 0, 1)) * (OP > 7.8 ? 1 - (OP - 7.8) / 0.8 : 1); lean = 0.22 * leg; arms = 1.5; }
          else if (OP < 10) { x = C[0] + 108 * Math.cos(TAU * 1.15 - Math.PI / 2); y = C[1] + 36 * Math.sin(TAU * 1.15 - Math.PI / 2); facing = 1; const b = Math.sin(Math.PI * clamp((OP - 8.6) / 1.2, 0, 1)); lean = 0; a.rot = 0.5 * b; arms = 1.5 - 1.2 * b; }   // the bow
          else { const e = ease((OP - 10) / 1.5); x = lerp(C[0] + 108 * Math.cos(TAU * 1.15 - Math.PI / 2), p[0], e); y = lerp(C[1] + 36 * Math.sin(TAU * 1.15 - Math.PI / 2), p[1], e); } }
        else { const sp = SPOT[k.id]; if (OP < 10) { x = lerp(p[0], sp[0], gl); y = lerp(p[1], sp[1], gl); facing = sp[0] < 915 ? 1 : -1;
            if (OP > 1.6) { const cl = Math.abs(Math.sin(OP * 9 + k.ph)); if (k.cat) { a.pose = null; a.oy = -cl * 6; a.kids[k.id + 'Head'] = 0.12 * Math.sin(OP * 9 + k.ph); a.kids[k.id + 'Tail'] = 0.4 * Math.sin(OP * 5); } else { arms = 0.9 + 0.6 * cl; a.oy = -cl * 4; } } }   // clapping along
          else { const e = ease((OP - 10) / 1.5); x = lerp(sp[0], p[0], e); y = lerp(sp[1], p[1], e); } }
        a.sx = k.cat ? -facing * CATGEO[k.id][1] : facing; }
      else {
        a.sx = k.cat ? -facing * CATGEO[k.id][1] : facing;
        // tricks every few seconds, each skater their own
        if (!k.trick && !k.fall && t > k.nextTrick) { const pool = k.cat ? (k.id === 'floofy' ? ['belly', 'belly', 'spin'] : k.id === 'spidey' ? ['hop', 'spin', 'tail'] : ['spin', 'hop', 'belly']) : k.id === 'matt' ? ['wobble', 'save', 'spin', 'jump', 'arab'] : ['spin', 'spiral', 'twizzle', 'pair', 'pair'];
          k.trick = { kind: pool[Math.floor(Math.random() * pool.length)], t0: t }; if (k.trick.kind === 'pair') { const o = byId[k.id === 'mom' ? 'carlos' : 'mom']; if (!o.fall) { o.trick = { kind: 'pair', t0: t }; } } }
        if (k.trick) { const u = t - k.trick.t0, K = k.trick.kind, D = { spin: 1.8, hop: 0.9, belly: 2.2, tail: 1.6, wobble: 2.4, jump: 1.3, spiral: 2.4, twizzle: 1.6, pair: 2.6, save: 2.2, arab: 2.8, showoff: 4.2 }[K];
          if (u > D) { k.trick = null; k.nextTrick = t + 4 + Math.random() * 7; }
          else if (K === 'showoff') { if (u < 1.4) { const ang = u * 20 * Math.sin(Math.PI * u / 1.4) + u * 3; a.sx = spinSx(ang, 1); lean = 0; arms = 1.8 - 1.4 * Math.sin(Math.PI * u / 1.4); a.oy = -4; }   // tapped: a scratch spin, a big jump, then a showy glide on one leg
            else if (u < 2.6) { const j = (u - 1.4) / 1.2, h = Math.sin(Math.PI * j); a.oy = -h * 150 * s0 / 0.45; a.sx = spinSx(j * TAU * 2, 1); arms = 0.3; lean = 0; leg = 0.4; }
            else { const e = Math.sin(Math.PI * (u - 2.6) / 1.6); lean = 0.5 * e; arms = 1.6; leg = k.id === 'matt' ? e : 0; a.oy = 0; } }
          else if (K === 'spin' || K === 'twizzle') { const ang = u * (K === 'spin' ? 16 : 22) * Math.sin(Math.PI * u / D) + u * 4; a.sx = spinSx(ang, k.cat ? -1 : 1); lean = 0; arms = 1.7 - 1.2 * Math.sin(Math.PI * u / D); }
          else if (K === 'pair') { const ang = u * 9 * Math.sin(Math.PI * u / D) + u * 2; a.sx = spinSx(ang + (k.id === 'mom' ? Math.PI : 0), 1); lean = 0; arms = k.id === 'mom' ? 1.8 : 1; }   // side-by-side spin, Mom twirling
          else if (K === 'hop' || K === 'jump') { const j = Math.sin(Math.PI * u / D); a.oy = -j * (K === 'jump' ? 120 : 60) * s0 / 0.45; if (K === 'jump') a.sx = spinSx((u / D) * TAU * 2, 1); lean = 0; arms = 0.4; }
          else if (K === 'belly') { a.pose = 'loaf'; a.rot = Math.sin(u * 3) * 0.3; x += facing * 30 * Math.sin(Math.PI * u / D); a.sy = 0.9; }
          else if (K === 'tail') { a.kids[k.id + 'Tail'] = Math.sin(u * 14) * 0.6; lean = 0.2 * Math.sin(u * 7); }
          else if (K === 'spiral' || K === 'arab') { const e = Math.sin(Math.PI * u / D); lean = 0.45 * e; arms = 1.4; leg = k.id === 'matt' ? e : 0; }
          else if (K === 'wobble') { const w = Math.sin(u * 11) * Math.sin(Math.PI * u / D); lean = 0.42 * w; arms = 1 + 0.9 * Math.sin(u * 16); a.oy = -Math.abs(Math.sin(u * 9)) * 6; leg = Math.max(0, Math.sin(u * 8)) * 0.5; }
          else if (K === 'save') { const e = u / D; lean = (e < 0.35 ? e / 0.35 : 1 - (e - 0.35) / 0.65) * 1.05 * (e < 0.6 ? 1 : 0.6) + Math.sin(u * 30) * 0.06; arms = 1 + Math.sin(u * 34); leg = e < 0.5 ? 0.9 : 0.2; } }   // nearly goes down, saves it
        if (!k.trick) { leg = Math.max(0, stride) * 0.35; arms = 1 + 0.12 * stride; }
      }
      // the fall, when she taps
      if (k.fall) { const u = t - k.fall.t0, F = k.fall, d = F.dir; lean = 0;
        if (u > 3.2) { k.fall = null; k.nextTrick = t + 2; k.back = t; }
        else if (u < 0.45) { const e = u / 0.45; a.rot = d * (F.kind === 'windmill' ? 0.4 * Math.sin(u * 30) : 0) + d * 1.4 * e * e; arms = F.kind === 'windmill' ? 1 + Math.sin(u * 40) : 1.8; leg = 1; a.oy = -Math.sin(Math.PI * e) * 30; x = F.x0 + d * 30 * e; y = F.y0; if (F.kind === 'spinout') a.sx = spinSx(e * TAU * 1.5, 1); }
        else if (u < 2.2) { const e = (u - 0.45) / 1.75, sl = 1 - Math.pow(1 - Math.min(1, e * 2), 2); a.rot = d * 1.45 + Math.sin(u * 5) * 0.05 * (1 - e); x = F.x0 + d * (30 + 70 * sl); y = F.y0 + 6; a.oy = 8 * (k.cat ? 0.5 : 1); a.sy = 0.96; arms = 0.2 + 0.4 * Math.abs(Math.sin(u * 3)); leg = 0.6; if (k.cat) a.pose = 'loaf'; F.x1 = x; }
        else { const e = (u - 2.2) / 1.0, up = ease(Math.min(1, e)); x = (F.x1 || F.x0); y = F.y0 + 6 * (1 - up); a.rot = d * 1.45 * (1 - up) + (up > 0.6 ? Math.sin(u * 18) * 0.12 * (1 - e) : 0); a.oy = -Math.sin(Math.PI * up) * 18; arms = 1.3 * up; }
        k.mx = x; k.my = y; }
      else if (k.back) { const b = clamp((t - k.back) / 1.2, 0, 1); x = lerp(k.mx, x, ease(b)); y = lerp(k.my, y, ease(b)); if (b >= 1) k.back = 0; }
      if (!k.fall) a.rot = (a.rot || 0) + (k.cat ? 0.5 : 1) * lean * (a.sx > 0 ? 1 : -1) + (k.cat ? 0.04 : 0.05) * stride * (opening ? 0 : 1);
      a.x = x; a.y = y; a.s = s0 * (0.92 + 0.18 * (y - RINK.y0) / (RINK.y1 - RINK.y0));
      if (k.id === 'mom') { a.kids.momArmL = -0.17 + 1.63 * arms; a.kids.momArmUp = 2.83 - 1.7 * arms; }
      else if (k.id === 'matt') { a.kids.mattArmL = -1.1 * arms; a.kids.mattArm = 1.1 * arms; a.kids.mattSkLeg = -1.35 * leg; }
      else if (k.id === 'carlos') { const pl = leg || (k.fall ? 0.5 : 0); a.kids.carlosL = 0.3 * Math.max(0, stride) + pl * 0.4; a.kids.carlosR = -0.3 * Math.max(0, -stride) - pl * 0.4; }
      const tr = k.trail; if (!tr.length || Math.hypot(tr[tr.length - 1][0] - a.x, tr[tr.length - 1][1] - a.y) > 4) tr.push([a.x, a.y + 2, t]); while (tr.length && t - tr[0][2] > 2.6) tr.shift(); } };
  // the cats' igloo crew: Kiki is the foreman in a hard hat; the other three fetch blocks from the snow pile and set them on the igloo
  const PILE = [392, 848];
  P.catWork = function (k, t, O) { const E = this, a = k.a, G = E.igloo || (E.igloo = { n: 5, coat: 0 }), id = k.id; a.rot = 0; a.oy = 0; a.sy = 1; a.vis = false; a.pose = 'stand'; a.kids[id + 'Head'] = 0; a.kids[id + 'Tail'] = 0.15 * Math.sin(t * 3 + k.ph);
    a.s = k.s; k.carry = 0; let x, y, face = 1;
    const sxF = (f) => -f * CATGEO[id][1];
    if (id === 'kiki') { x = PILE[0] - 40; y = PILE[1] + 10; a.pose = null; face = 1; const look = Math.sin(t * 0.7); a.kids.kikiHead = 0.15 * look; if (Math.sin(t * 1.3) > 0.85) { a.oy = -6; a.kids.kikiHead = -0.25; }   // the foreman: watches, nods, the odd shout
      if (G.done && t - G.done < 3) { a.oy = -Math.abs(Math.sin((t - G.done) * 8)) * 26; } }
    else { const lane = { tux: 0, floofy: 1, spidey: 2 }[id], cyc = 7.5, ph = ((t + lane * 2.5) % cyc) / cyc, spot = [[IG[0] - 82, IG[1] + 20], [IG[0] + 86, IG[1] + 18], [IG[0] + 6, IG[1] + 30]][lane];
      const trot = () => { a.oy = -Math.abs(Math.sin(t * 11 + lane)) * 5; };
      if (G.done) { const u = t - G.done; x = spot[0] + (lane - 1) * 6; y = spot[1] + 10; a.pose = u < 3 ? 'stand' : null; if (u < 3) a.oy = -Math.abs(Math.sin(u * 8 + lane)) * 30; face = lane === 1 ? -1 : 1; }   // finished: hop for joy, then sit and admire it
      else if (ph < 0.3) { const e = ease(ph / 0.3); x = lerp(spot[0], PILE[0] + 10, e); y = lerp(spot[1], PILE[1], e); face = -1; trot(); }
      else if (ph < 0.45) { x = PILE[0] + 10; y = PILE[1]; a.pose = 'loaf'; a.kids[id + 'Head'] = 0.3 * Math.abs(Math.sin(t * 9)); face = -1; if (ph > 0.4) k.carry = 1; }   // scoop
      else if (ph < 0.75) { const e = ease((ph - 0.45) / 0.3); x = lerp(PILE[0] + 10, spot[0], e); y = lerp(PILE[1], spot[1], e); face = 1; k.carry = 1; trot(); a.kids[id + 'Tail'] = 0.5; }
      else if (ph < 0.9) { const e = (ph - 0.75) / 0.15; x = spot[0]; y = spot[1]; face = spot[0] < IG[0] ? 1 : -1; a.oy = -Math.sin(Math.PI * e) * 46; k.carry = e < 0.5 ? 1 : 0; if (id === 'spidey') a.rot = TAU * ease(e) * (face); a.kids[id + 'Head'] = -0.3 * Math.sin(Math.PI * e);   // up on hind legs and set it in place (Spidey with a twirl)
        const key = Math.floor((t + lane * 2.5) / cyc); if (e > 0.5 && k.placed !== key) { k.placed = key; G.n = Math.min(15, G.n + 1); G.coat = 0; for (let i = 0; i < 5; i++) E.fx.push({ k: 'crumb', x: IG[0] + (Math.random() - 0.5) * 120, y: IG[1] - 60, vx: (Math.random() - 0.5) * 120, vy: -80, gy: IG[1], t0: t, life: 0.9, r: 3, snow: 1 }); if (G.n >= 15 && !G.done) G.done = t; } }
      else { x = spot[0]; y = spot[1]; face = -1; a.kids[id + 'Head'] = 0.1 * Math.sin(t * 4); }
      if (G.done && t - G.done > 22) { G.done = 0; G.n = 10; G.slip = t; }   // the top slides off. back to work
    }
    if (O >= 0 && O < 10 && id !== 'kiki') { a.pose = null; a.oy = -Math.abs(Math.sin(O * 9 + k.ph)) * 8; a.kids[id + 'Head'] = 0.12 * Math.sin(O * 9); }   // the opening: everyone stops to clap for Matt
    if (k.tap) { const u = t - k.tap.t0, K = k.tap.kind; if (u > 1.4) k.tap = null; else { a.pose = 'stand'; if (K === 'flip') { a.oy = -Math.sin(Math.PI * u / 1.4) * 70; a.rot = -TAU * ease(u / 1.4) * face; } else if (K === 'spin') { face = Math.cos(u * 18) >= 0 ? 1 : -1; a.oy = -Math.abs(Math.sin(u * 6)) * 12; } else { a.pose = null; a.kids[id + 'Head'] = 0.3 * Math.sin(u * 14); a.kids[id + 'Tail'] = 0.8 * Math.sin(u * 10); a.oy = -Math.abs(Math.sin(u * 7)) * 14; } } }
    a.x = x; a.y = y; a.sx = sxF(face); };
  P.drawCatCarry = function (c, k) { if (!k.carry) return; const E = this, a = k.a, q = E.headPos(k.id), sc = a.s / 0.3; c.save(); c.fillStyle = '#f4f9fd'; c.strokeStyle = '#7fa6c2'; c.lineWidth = 2; c.beginPath(); c.rect(q[0] - 13 * sc, q[1] + 4 * sc, 26 * sc, 14 * sc); c.fill(); c.stroke(); c.restore(); };
  P.drawHardHat = function (c, a) { const HP = HEADPART.kikiHead, q = kidPt(a, 'kikiHead', HP.chin[0], HP.chin[1] - HP.h * 0.86), r = HP.h * a.s * 0.3; c.save(); c.translate(q[0], q[1]); c.rotate(a.kids.kikiHead || 0); c.fillStyle = '#f6c95a'; c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.35, 0); c.lineTo(r * 1.35, 0); c.stroke(); c.beginPath(); c.moveTo(0, -r); c.lineTo(0, 0); c.stroke(); c.restore(); };
  P.drawRink = function (c, t) { const E = this; if (!E.rink) return;
    c.save(); c.strokeStyle = '#ffffff'; c.lineCap = 'round';   // blade marks that fade out behind each skater
    for (const k of E.rink) { const tr = k.trail; for (let i = 1; i < tr.length; i++) { c.globalAlpha = 0.85 * (1 - (t - tr[i][2]) / 2.6); c.lineWidth = k.cat ? 1.6 : 2.6; c.beginPath(); c.moveTo(tr[i - 1][0], tr[i - 1][1]); c.lineTo(tr[i][0], tr[i][1]); c.stroke(); } } c.restore();
    { const G = E.igloo || { n: 5 }; c.save(); c.fillStyle = '#ffffff'; c.strokeStyle = '#9cc3dc'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(PILE[0], PILE[1] - 6, 46, 20, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.restore();   // the snow pile
      const items = E.rink.map((k) => ({ y: k.a.y, k })).concat([{ y: IG[1], igloo: 1 }]).sort((p, q) => p.y - q.y);   // back to front, igloo included
      for (const it of items) { if (it.igloo) { E.drawIgloo(c, t); continue; } const k = it.k; if (k.cat) { k.a.vis = true; E.drawActor(c, k.a); k.a.vis = false; E.drawCatCarry(c, k); if (k.id === 'kiki') E.drawHardHat(c, k.a); } else E.drawActor(c, k.a); } }
    for (const k of E.rink) if (k.fall) { const u = t - k.fall.t0; if (u > 0.5 && u < 2.6) { const a = k.a, q = [a.x - k.fall.dir * (k.cat ? 14 : 38), a.y - (k.cat ? 26 : 40)]; c.save(); c.fillStyle = '#f6c95a'; c.strokeStyle = INK; c.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) { const an = u * 4 + i * TAU / 3, sx = q[0] + Math.cos(an) * 22, sy = q[1] + Math.sin(an) * 7; c.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 3 : 7, b = j * Math.PI / 5 - Math.PI / 2; c.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } c.closePath(); c.fill(); c.stroke(); } c.restore(); } } };
  P.drawTowel = function (c) { const x0 = 560, x1 = 806, y0 = 1192, y1 = 1250, sk = 18; c.save(); c.lineJoin = 'round';
    const q = (u, v) => [lerp(x0 + sk, x0, v) + (x1 - x0 - 0) * u + (v ? 0 : -sk * u * 0), lerp(y0, y1, v) + Math.sin(u * 7) * 2];
    const cols = ['#e2536b', '#fffaf0', '#3f8db0', '#fffaf0', '#f6c95a', '#fffaf0', '#e2536b', '#fffaf0', '#3f8db0'];
    for (let i = 0; i < cols.length; i++) { const a = i / cols.length, b = (i + 1) / cols.length; c.fillStyle = cols[i]; c.beginPath(); const p = [q(a, 0), q(b, 0), q(b, 1), q(a, 1)]; c.moveTo(...p[0]); for (const pt of p.slice(1)) c.lineTo(...pt); c.closePath(); c.fill(); }
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(...q(0, 0)); for (let i = 1; i <= 20; i++) c.lineTo(...q(i / 20, 0)); c.lineTo(...q(1, 1)); for (let i = 19; i >= 0; i--) c.lineTo(...q(i / 20, 1)); c.closePath(); c.stroke();
    c.globalAlpha = 0.18; c.fillStyle = '#000'; c.beginPath(); c.ellipse((x0 + x1) / 2, y1 + 6, (x1 - x0) / 2, 7, 0, 0, TAU); c.fill(); c.restore(); };
  P.drawLanding = function (c) {
    const E = this;
    E.drawBanner(c, E.clock); E.drawSeason(c, E.clock); E.drawExtras(c, E.clock); E.drawProps(c, E.clock); E.drawTapes(c, E.clock); if (!E.skOnly) E.drawTowel(c); if (E.dec) { E.drawLights(c, E.clock); if (!E.skOnly) E.drawIgloo(c, E.clock); } if (E.skOnly && !E.skate) { E.updRink(E.clock); E.drawRink(c, E.clock); } if (E.skate) { E.updSkate(E.clock); if (E.skate) E.drawSkate(c, E.clock); } if (E.kEat && E.kEat.plate) { const fc = E.kEat.face; E.kEat.face = 0; E.drawKEat(c, E.clock); E.kEat.face = fc; }
    const front = (a) => a.y > 1040 || (a === E.spidey && a.chute > 0);
    for (const a of [E.spidey, E.floofy, E.tux]) if (!front(a)) E.drawActor(c, a);
    for (const lf of E.leaves) E.drawBit(c, lf);
    E.drawActor(c, E.carlos); E.drawActor(c, E.cupB);
    E.drawActor(c, E.mom); E.drawHat(c, E.clock); E.drawActor(c, E.paperA); E.drawActor(c, E.cupA);
    E.drawCake(c, E.clock);
    E.drawActor(c, E.kiki); if (E.kEat && E.kEat.face) { const pl = E.kEat.plate; E.kEat.plate = null; E.drawKEat(c, E.clock); E.kEat.plate = pl; }
    E.drawActor(c, E.mattNow()); E.drawGag(c, E.clock);
    for (const a of [E.spidey, E.floofy, E.tux]) if (front(a)) { E.drawActor(c, a); if (a.chute > 0) E.drawChute(c, a); }
    E.drawBirds(c, E.clock); E.drawEp(c, E.clock); if (!E.skate && !E.skOnly) E.drawBlizzard(c, E.clock); E.drawBubbles(c, E.clock); E.drawCards(c, E.clock);
    if (E.confetti && E.confetti.length) { const dt = E.dt || 0.016, t = E.clock; c.save(); for (const f of E.confetti) { if (f.y < f.gy) { f.y += f.vy * dt; f.x += Math.sin(t * 3 + f.ph) * 40 * dt; } else f.rest += dt; c.globalAlpha = clamp(2.5 - f.rest, 0, 1); c.fillStyle = f.col; c.save(); c.translate(f.x, f.y); c.rotate(f.y < f.gy ? t * 5 + f.ph : f.ph); c.fillRect(-7, -4, 14, 8); c.restore(); } c.restore(); E.confetti = E.confetti.filter((f) => f.rest < 2.5); }
  };
  P.drawSprite = function (c, id, x, y, s, r) { const sp = this.sp[id]; if (!sp) return; c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(s, s); c.drawImage(sp.img, -sp.w / 2, -sp.h / 2); c.restore(); };

  // ---- the show: thirty seconds of mayhem, timed to the bars of the song
  const TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), D = (p, k, d) => (p[k] === undefined ? d : p[k]);
  // half the height of each figure (drawing units): flips and cartwheels turn about the middle of the body
  const PY = { momShow: 266, mattStand: 280, carlos: 168, kiki: 105, tux: 90, floofy: 90, spidey: 68, singer: 300, guitar: 300, bass: 300, drummer: 300, cup: 12 };
  const S0 = { momShow: 0.55, mattStand: 0.56, carlos: 0.95, singer: 0.48, drummer: 0.42 };
  const res = (rig, p) => { const r = Object.assign({}, p); r.rig = rig; if (r.s === undefined) r.s = S0[rig]; r.py = PY[rig] || 0; return r; };
  // where a point of the original drawing lands on screen, for an actor or a pose
  function ptAt(a, px, py) {
    const [ax, ay] = RIG[a.rig].anchor, s = a.s, cy = (a.py || 0) * s;
    let dx = (px - ax) * s * D(a, 'flip', 1) * (a.sx || 1), dy = (py - ay) * s * (a.sy || 1);
    if (a.rot) { const cs = Math.cos(a.rot), sn = Math.sin(a.rot), y0 = dy + cy, nx = dx * cs - y0 * sn; dy = dx * sn + y0 * cs - cy; dx = nx; }
    if (a.lean) { const cs = Math.cos(a.lean), sn = Math.sin(a.lean), nx = dx * cs - dy * sn; dy = dx * sn + dy * cs; dx = nx; }
    return [a.x + (a.ox || 0) + dx, a.y + (a.oy || 0) + dy];
  }
  // the same, for a point on a part that swings (a hand at the end of an arm)
  function kidPt(a, id, px, py) {
    const k = (a.kids || {})[id] || 0, pv = PIVOT[id];
    if (k) { const cs = Math.cos(k), sn = Math.sin(k), dx = px - pv[0], dy = py - pv[1]; px = pv[0] + dx * cs - dy * sn; py = pv[1] + dx * sn + dy * cs; }
    return ptAt(a, px, py);
  }
  // An actor works through a list of phases (stunts). It leaps from one to the next during the next one's lead-in,
  // so every stunt joins up with the one before it. A phase is { t: start, f: (time) => pose, lead, arc, spin }.
  function phased(ph, t, s0) {
    let i = 0; while (i < ph.length - 1 && t >= ph[i + 1].t) i++;
    const n = ph[i + 1];
    if (n && n.lead && t > n.t - n.lead) {
      const a = ph[i].f(n.t - n.lead), b = n.f(n.t), u = clamp((t - (n.t - n.lead)) / n.lead, 0, 1), e = n.lin ? u * u : ease(u), air = n.arc ? Math.sin(u * Math.PI) : 0;
      const Lp = (k, d) => lerp(D(a, k, d), D(b, k, d), e);
      return Object.assign({}, b, { x: Lp('x'), y: Lp('y'), oy: Lp('oy', 0) - air * (n.arc || 0), ox: 0, rot: Lp('rot', 0) + (n.spin || 0) * TAU * e, lean: Lp('lean', 0), sx: 1 - 0.1 * air, sy: 1 + 0.16 * air,
        s: lerp(D(a, 's', s0), D(b, 's', s0), e), alpha: lerp(D(a, 'alpha', 1), D(b, 'alpha', 1), clamp(u * 3, 0, 1)), z: Math.max(D(a, 'z', a.y), D(b, 'z', b.y)) + 0.5, kids: n.kidsLeap ? n.kidsLeap(u) : (b.kids || {}) });
    }
    return ph[i].f(t);
  }
  function setPose(a, p) {
    a.x = p.x; a.y = p.y; a.ox = p.ox || 0; a.oy = p.oy || 0; a.rot = p.rot || 0; a.lean = p.lean || 0; a.sx = p.sx || 1; a.sy = p.sy || 1; a.flip = D(p, 'flip', 1);
    a.s = D(p, 's', a.s0); a.kids = p.kids || {}; a.hide = p.hide || null; a.alpha = D(p, 'alpha', 1); a.zz = D(p, 'z', p.y); a.ride = p.ride; a.chute = p.chute;
  }

  P.startShow = function (audio, M0, opt) {   // opt.shuffle: a replay, so the routines get dealt out differently
    const E = this; E.mode = 'show'; E.audio = audio; E.goCam('show'); E.fx = []; E.ended = false; E.leaves = []; E.tail0 = undefined; E.lastT = undefined; E.night = 0; E.cam = 1;
    // where the song's moments fall (seconds): the band bursts out, the chorus downbeat, the line-up, the crouch, the mic toss and catch, and the last hit
    const M = E.M = Object.assign({ bpm: 147.65, beat0: 0.028, door: 1.66, go: 3.279, brk: 26.69, stop: 27.99, roll: 27.99, toss: 27.29, catch: 28.49, hit: 29.286, end: 30.6 }, M0);
    if (!M.tail) M.tail = M.hit + 3.9;
    const beat = 60 / M.bpm, bar = beat * 4, B = (k) => M.go + k * bar, bt = (t) => (t - M.beat0) / beat;
    const hop1 = (t, o) => Math.abs(Math.sin(Math.PI * (bt(t) + (o || 0)))), hop2 = (t, o) => Math.abs(Math.sin(Math.PI * (bt(t) + (o || 0)) / 2));
    const wave = (t, beats, o) => Math.sin(TAU * (bt(t) + (o || 0)) / beats), pulse = (t) => Math.max(0, 1 - fr(bt(t)) * 4);
    const tri = (u) => (u < 0.5 ? u * 2 : 2 - u * 2), bump = (u, d) => (u > 0 && u < d ? Math.sin((u / d) * Math.PI) : 0);
    const sync = (t) => (t > B(8) && t < M.brk ? bump(fr(bt(t) / 4) * bar, 0.5) * 46 : 0);   // the band jumps together on each bar line
    E.T = { beat, bar, B, bt };
    const mix = !!(opt && opt.shuffle), coin = () => mix && Math.random() < 0.5, FC = (i) => (mix ? CRAY[Math.floor(Math.random() * 8)] : CRAY[i]);
    const swapBlocks = (ph, i) => { const a = ph[i].f, b = ph[i + 1].f, d = ph[i + 1].t - ph[i].t; ph[i].f = (t) => b(t + d); ph[i + 1].f = (t) => a(t - d); };   // two home-to-home blocks of equal length trade places
    const mk = (rig, s) => { const a = E.actor(rig, 0, 0, s); a.s0 = s; a.py = PY[rig] || 0; a.zz = 0; return a; };
    E.momS = mk('momShow', 0.55); E.mattS = mk('mattStand', 0.56); E.carlosS = mk('carlos', 0.95); E.kiki = mk('kiki', 0.55);
    E.tux = mk('tux', 0.5); E.floofy = mk('floofy', 0.5); E.spidey = mk('spidey', 0.5);
    E.singer = mk('singer', 0.48); E.guitar = mk('guitar', 0.46); E.bass = mk('bass', 0.46); E.drummer = mk('drummer', 0.42); E.kit = mk('kit', 0.42);
    E.micA = mk('mic', 0.5); E.cupS = mk('cup', 0.95); E.cupBench = mk('cup', 0.9); setPose(E.cupBench, { x: 470, y: 978 });

    // everyone ends in a line-up: tiptoe in during the quiet bars, crouch and tremble through the roll, leap on the last hit
    const finale = (x, y, o) => ({ t: M.brk, lead: o.lead || 0.8, arc: o.arc || 0, spin: o.spin || 0, f: (t) => {
      const cr = ease(seg(t, M.roll, M.hit - 0.12)), up = t - M.hit - (o.delay || 0), j = clamp(up / 0.75, 0, 1), air = up > 0 && j < 1;
      const p = { x: x + (t >= M.roll && up < 0 ? Math.sin(t * 67 + x) * 2.4 * cr : 0), y, oy: up > 0 ? -Math.sin(j * Math.PI) * (o.jump || 160) : (t < M.stop ? -hop1(t) * 5 : 0), lean: t < M.stop ? wave(t, 4, x) * 0.04 : 0,
        rot: air ? (o.flip || 0) * TAU * ease(j) : 0, sy: up > 0 ? 1 + (air ? 0.1 * Math.sin(j * Math.PI) : 0) : 1 - 0.17 * cr, sx: up > 0 ? 1 : 1 + 0.08 * cr, kids: {} };
      if (o.more) o.more(p, t, up, cr); return p; } });

    // ---- dancing the way people do: sink into the knees on every beat, carry the weight from foot to foot, swing the arms
    // against the step, and change the move every two bars. Mom, Matt and Carlos dance the same moves at the same time, like a crew.
    // a and b are how high the left and right arms are (0 down by the side, 1 straight out, 1.7 straight up).
    const MOVES = ['step', 'roof', 'disco', 'twist', 'jump', 'shimmy'];
    const groove = (t, x0, ph = 0) => {
      const b = bt(t) + ph, n = Math.floor(b), f = b - n, odd = ((n % 2) + 2) % 2, inBar = ((n % 4) + 4) % 4, side = odd ? -1 : 1;
      const mv = t < M.go ? 'step' : MOVES[Math.floor((t - M.go) / (bar * 2)) % MOVES.length], sink = Math.pow(1 - f, 2.4);
      const g = { mv, f, n, side, x: x0, oy: sink * 10, lean: 0, sx: 1 + 0.035 * sink, sy: 1 - 0.06 * sink, a: 0.4, b: 0.4, head: 0.07 * sink, legL: 0, legR: 0 };
      if (mv === 'step') { const k = ease(clamp(f / 0.5, 0, 1)), d = odd ? lerp(1, -1, k) : lerp(-1, 1, k); g.x += d * 24; g.lean = d * 0.06; g.a = 0.4 + 0.32 * d; g.b = 0.4 - 0.32 * d; g.legL = odd ? 0.35 * sink : 0; g.legR = odd ? 0 : 0.35 * sink; }
      else if (mv === 'roof') { g.a = g.b = 1.45 + 0.3 * sink; g.oy += sink * 6; g.lean = side * 0.03; g.legL = g.legR = 0.12 * sink; }
      else if (mv === 'disco') { g.b = side > 0 ? 1.75 : 0.5; g.a = 0.55; g.lean = side * 0.09; g.x += side * 12; g.legL = side > 0 ? 0.5 * sink : 0; g.legR = side < 0 ? 0.5 * sink : 0; }
      else if (mv === 'twist') { const w = Math.sin(TAU * b); g.oy += 14; g.sy -= 0.05; g.lean = w * 0.13; g.a = 1.05 + 0.3 * w; g.b = 1.05 - 0.3 * w; g.sx *= 1 - 0.07 * Math.abs(w); g.legL = 0.32 * Math.max(0, w); g.legR = 0.32 * Math.max(0, -w); }
      else if (mv === 'jump') { if (inBar === 0) { const h = Math.sin(Math.PI * f); g.oy = -h * 50 + (1 - h) * sink * 8; g.sy = 1 + 0.07 * h; g.a = g.b = 0.6 + 1.15 * h; g.legL = g.legR = 0.7 * h; } else { g.a = 0.5 + 0.2 * side; g.b = 0.5 - 0.2 * side; } }
      else { const w = Math.sin(TAU * b * 4); g.lean = w * 0.035; g.a = 1.0 + w * 0.14; g.b = 1.0 - w * 0.14; g.x += Math.sin(Math.PI * b / 2) * 16; g.oy = sink * 5; g.legL = g.legR = 0.1 * Math.abs(w); }
      return g;
    };
    const momArms = (a, b) => ({ momArmL: -0.17 + 1.63 * a, momArmUp: 2.83 - 1.7 * b });
    const mattArms = (a, b) => ({ mattArmL: 1.6 * a, mattArm: 2.51 - 1.6 * b });

    // ---- Mom: hops to the front and dances the whole thing; at the very end she catches the mic without looking and fires the last firework from it
    const cub = (u) => 1 - Math.pow(1 - u, 3), twirl = (t) => [B(4), B(8), B(12)].map((s) => seg(t, s, s + beat * 2)).find((u) => u > 0 && u < 1);
    const momDance = (t) => {
      const tw = twirl(t), g = groove(t, 800);
      if (tw) { const k = Math.sin(Math.PI * tw); return { x: 800, y: 1150, oy: -k * 18, flip: Math.cos(TAU * tw), kids: Object.assign({ momHead: -0.1 * k }, momArms(1.1 + 0.5 * k, 1.1 + 0.5 * k)) }; }   // a twirl with her arms out
      return { x: g.x, y: 1150, oy: g.oy, lean: g.lean, sx: g.sx, sy: g.sy, kids: Object.assign({ momHead: g.head + g.lean * 0.6 }, momArms(g.a, g.b)) };
    };
    E.phMom = [
      { t: 0, f: () => ({ x: 440, y: 1075, kids: { momArmUp: 2.6, momArmL: 0.1 } }) },
      { t: 1.5, lead: 1.2, arc: 70, f: momDance },
      { t: M.brk, lead: 0.5, f: (t) => {
        const cr = ease(seg(t, M.roll, M.hit - 0.6)), th = seg(t, M.hit - 0.55, M.hit - 0.3), aft = t - M.hit;
        const p = { x: 800, y: 1150, lean: t < M.toss ? wave(t, 8) * 0.04 : 0, sy: 1 - 0.07 * cr * (1 - th), oy: -bump(aft, 0.5) * 40 - (t < M.toss ? hop2(t) * 5 : 0), kids: {} };
        p.kids.momArmL = aft > 0 ? lerp(0.5, 1.9, ease(seg(aft, 0, 0.25))) : lerp(1.3, 0.3, cr);
        p.kids.momArmUp = t < M.catch ? lerp(1.4, -0.1, ease(seg(t, M.toss + 0.4, M.catch - 0.08))) : t < M.hit - 0.55 ? lerp(-0.1, 1.0, seg(t, M.catch + 0.04, M.hit - 0.55)) : lerp(1.0, -0.12, cub(th));
        p.kids.momHead = aft > 0 ? -0.1 : wave(t, 4) * 0.05 * (1 - cr);
        return p; } },
    ];
    const momP = (t) => phased(E.phMom, t, 0.55);

    // ---- Kiki: never leaves Mom's side, and stays her true size. She dances at Mom's feet and runs a ring round her legs whenever Mom twirls
    const kikiDance = (t) => {
      const m = momP(t), tw = twirl(t);
      if (tw) { const a = TAU * tw; return { x: m.x + Math.cos(a) * 96, y: 1190 - Math.sin(a) * 26, z: Math.sin(a) > 0 ? 1140 : 1200, oy: -hop1(t) * 14, kids: ck('kiki', t, 0.2, 3) }; }
      const p = catDance('kiki', 896, 1190, 3)(t); p.x = m.x + 96; return p;
    };
    E.phKiki = [
      { t: 0, f: () => ({ x: 540, y: 1110 }) },
      { t: 1.6, lead: 1.2, arc: 60, f: kikiDance },
      finale(892, 1192, { lead: 0.4, jump: 150, delay: 0.03, more: (p, t, up) => { p.kids = { kikiHead: up > 0.75 ? -0.3 : 0, kikiTail: wave(t, 2) * 0.5 }; } }),
    ];

    // ---- Matt: cartwheels, walks on his hands, gets carried off by two cats
    const mattHome = (t) => { const g = groove(t, 330); return { x: g.x, y: 1172, oy: g.oy, lean: g.lean, sx: g.sx, sy: g.sy, kids: mattArms(g.a, g.b) }; };
    const surfX = (t) => 330 + 270 * ease(tri(seg(t, B(8), B(10) - 0.4)));
    E.phMatt = [
      { t: 0, f: () => ({ x: 250, y: 1176, kids: { mattArmL: 0.2, mattArm: 0.2 } }) },
      { t: 1.4, lead: 1.0, arc: 110, spin: 1, f: mattHome },
      { t: B(2), f: (t) => { const k = ease(tri(seg(t, B(2), B(4)))); return { x: 330 + 250 * k, y: 1172, rot: TAU * k, kids: { mattArmL: 2.3, mattArm: 0.25 } }; } },
      { t: B(4), f: (t) => { const inv = t > B(4) + 0.4 && t < B(6) - 0.4; return { x: 330 + 170 * tri(seg(t, B(4), B(6))), y: 1172, rot: Math.PI * (ease(seg(t, B(4), B(4) + 0.4)) + ease(seg(t, B(6) - 0.4, B(6)))), oy: inv ? -hop1(t) * 20 : 0, lean: inv ? wave(t, 1) * 0.06 : 0, kids: { mattArmL: 2.7, mattArm: -0.1 } }; } },
      { t: B(6), f: (t) => { const p = mattHome(t); p.oy -= bump(t - B(6), 0.5) * 90; p.kids = { mattArm: 0.1 + 0.15 * wave(t, 1), mattArmL: 2.4 + 0.2 * wave(t, 1) }; return p; } },
      { t: B(8), lead: 0.35, arc: 30, f: (t) => ({ x: surfX(t), y: 1085 + 280 * 0.56, rot: -Math.PI / 2, oy: -hop1(t) * 9, z: 1186, kids: { mattArmL: 2.0 + 0.5 * wave(t, 1), mattArm: 0.4 + 0.4 * wave(t, 1) } }) },
      { t: B(10) + 0.25, lead: 0.65, arc: 190, f: (t) => { const sp = [B(11), B(13)].map((s) => seg(t, s, s + beat * 2)).find((u) => u > 0 && u < 1) || 0, p = mattHome(t); if (sp > 0 && sp < 1) { p.flip = Math.cos(TAU * sp); p.oy -= Math.sin(Math.PI * sp) * 24; } return p; } },   // the crew moves, with a spin every other bar
      finale(560, 1172, { lead: 1.0, arc: 20, jump: 190, more: (p, t, up) => { p.kids = up > 0 ? { mattArmL: 2.5, mattArm: 0.05 } : { mattArmL: 0.5, mattArm: 1.5 }; } }),
    ];
    if (coin()) swapBlocks(E.phMatt, 2);   // cartwheels <-> walking on his hands
    const mattP = (t) => phased(E.phMatt, t, 0.56);

    // ---- Carlos: high kicks, spins and a moonwalk, and the coffee never spills
    const landT = B(7.3);
    const cHome = (t, amp) => { const g = groove(t, 1110), k = 0.5 + amp; return { x: g.x, y: 1170, oy: g.oy, lean: g.lean, sx: g.sx, sy: g.sy, kids: { carlosL: g.legL * k * 2, carlosR: -g.legR * k * 2 } }; };   // his arms hold the coffee, so his legs do the dancing
    E.phCarlos = [
      { t: 0, f: () => ({ x: 650, y: 1100 }) },
      { t: 1.6, lead: 1.3, arc: 24, kidsLeap: (u) => ({ carlosL: Math.sin(u * 22) * 0.4, carlosR: -Math.sin(u * 22) * 0.4 }), f: (t) => cHome(t, 0.45) },
      { t: B(2), f: (t) => { const q = bt(t) / 2, h = Math.sin(fr(q) * Math.PI), L = Math.floor(q) % 2 === 0; return { x: 1110, y: 1170, oy: -h * 24, lean: (L ? 1 : -1) * 0.08 * h, kids: { carlosL: L ? 1.3 * h : 0, carlosR: L ? 0 : -1.3 * h } }; } },
      { t: B(4), f: (t) => ({ x: 1110, y: 1170, oy: -hop2(t) * 18, flip: Math.cos(TAU * (t - B(4)) / bar), kids: { carlosL: 0.25 * hop1(t), carlosR: -0.25 * hop1(t) } }) },
      { t: B(6), f: (t) => { const p = cHome(t, 0.3), j = bump(t - landT, 0.35); p.sy = 1 - 0.1 * j; p.kids.carlosL += 0.5 * j; p.kids.carlosR -= 0.5 * j; return p; } },
      { t: B(8), f: (t) => ({ x: 1110 + 170 * ease(tri(seg(t, B(8), B(10)))), y: 1170, oy: -hop1(t) * 5, lean: 0.07, kids: { carlosL: 0.3 * wave(t, 2), carlosR: 0.3 * wave(t, 2) } }) },
      { t: B(10), f: (t) => cHome(t, 0.6) },   // back with the crew
      finale(1050, 1172, { lead: 1.0, arc: 20, jump: 180, more: (p, t, up) => { const k = up > 0 && up < 0.75 ? Math.sin((up / 0.75) * Math.PI) : 0; p.kids = { carlosL: 1.2 * k, carlosR: -1.2 * k }; } }),
    ];
    if (coin()) swapBlocks(E.phCarlos, 2);   // high kicks <-> the spin
    const carlosP = (t) => phased(E.phCarlos, t, 0.95);
    const cupToss = [[M.hit, 1.2, 380, 3]];
    for (const k of [0, 1]) cupToss.push([B(k), beat * 2, 110, 1]);
    for (const k of [2, 2.5, 3, 3.5]) cupToss.push([B(k), beat * 2, 150, 1]);
    for (const k of [4, 5]) cupToss.push([B(k), bar, 430, 3]);
    for (const k of [10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5]) cupToss.push([B(k), beat * 2, 200, 2]);
    E.cupP = (t) => { const c = res('carlos', carlosP(t)), q = ptAt(c, 1134, 690), k = cupToss.find((k) => t > k[0] && t < k[0] + k[1]), u = k ? (t - k[0]) / k[1] : 0; return { x: q[0], y: q[1] - (k ? Math.sin(u * Math.PI) * k[2] : 0), rot: k ? TAU * k[3] * u : 0, lean: k ? 0 : (c.lean || 0), z: D(c, 'z', c.y) + 1, sx: Math.max(0.05, Math.abs(D(c, 'flip', 1))) }; };

    // ---- the three cats
    const ck = (rig, t, a, i) => ({ [rig + 'Head']: wave(t, 1, i) * a, [rig + 'Tail']: wave(t, 2, i) * 0.6 });
    const catDance = (rig, x, y, i) => (t) => { const q = bt(t) - i * 1.3, n = Math.floor(q), f = q - n, big = ((n % 4) + 4) % 4 === 0, sq = 0.14 * Math.max(0, 1 - f * 5);
      return { x: x + wave(t, 4, i) * 16, y, oy: -Math.sin(f * Math.PI) * (big ? 120 : 30), rot: big ? TAU * f * (i % 2 ? -1 : 1) : 0, sy: 1 - sq, sx: 1 + sq * 0.6, kids: ck(rig, t, 0.22, i) }; };
    const tower = (rig, k) => (t) => ({ x: 1290 + wave(t, 4) * (3 + 7 * k), y: 932 - [0, 74, 144][k], z: 941 + k, sy: 1 - 0.07 * pulse(t), lean: wave(t, 4) * 0.035 * k, kids: ck(rig, t, 0.15, k) });
    const carry = (rig, d) => (t) => ({ x: mattP(t).x + d, y: 1193, oy: -hop1(t, d > 0 ? 0.5 : 0) * 9, z: 1190, kids: ck(rig, t, 0.1, 0) });
    const orbit = (rig, k) => (t) => { const th = TAU * ((t - B(10)) / bar + k / 3), sn = Math.sin(th); return { x: 800 + Math.cos(th) * 250, y: 1166 + sn * 40, oy: -hop1(t, k * 0.33) * 26, lean: -sn * 0.14, kids: ck(rig, t, 0.2, k) }; };
    const frog = (rig, i) => (t) => { const q = (bt(t) - bt(B(12))) / 2 - i / 3, n = Math.floor(q), f = q - n, dir = ((n % 2) + 2) % 2 ? -1 : 1, h = clamp(f / 0.62, 0, 1);   // in the solo the cats leapfrog the kneeling guitarist
      return { x: 600 + dir * 125 * (2 * ease(h) - 1), y: 1192, oy: -Math.sin(h * Math.PI) * 350, rot: TAU * ease(h) * dir, z: 1196 + i, kids: ck(rig, t, 0.2, i) }; };
    const catEnd = (rig, x, i) => finale(x, 1195, { lead: 0.7, arc: 40, jump: 240 + i * 20, flip: i % 2 ? -1 : 1, delay: i * 0.06, more: (p, t, up) => { p.kids = { [rig + 'Head']: up > 0.75 ? -0.28 : (t < M.stop ? wave(t, 4, i) * 0.3 : 0), [rig + 'Tail']: wave(t, 2, i) * 0.4 }; } });
    const hsT = B(5) + 0.6, tr0 = Math.ceil(bt(hsT));
    const SL = [0, 1, 2]; if (mix) for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [SL[i], SL[j]] = [SL[j], SL[i]]; }
    const DX = [[690, 1186], [1010, 1192], [215, 1186]], EX = [632, 985, 712], TW = coin() ? [1, 0] : [0, 1];
    E.phTux = [
      { t: 0, f: () => ({ x: 712, y: 902 }) },
      { t: 1.7, lead: 1.1, arc: 150, spin: 1, f: catDance('tux', ...DX[SL[0]], SL[0]) },
      { t: B(3.5) + 0.15 * TW[0], lead: 0.6, arc: 250, spin: 2, f: tower('tux', TW[0]) },
      { t: hsT, lead: 0.6, arc: 230, spin: -2, f: (t) => ({ x: 560, y: 1192, rot: Math.PI, sx: Math.cos((t - hsT) * 8.5), kids: { tuxTail: (t - hsT) * 9 } }) },   // spins on his head
      { t: B(8), lead: 0.45, arc: 70, f: carry('tux', -82) },
      { t: B(10) + 0.25, lead: 0.4, arc: 60, f: orbit('tux', SL[0]) },
      { t: B(12), lead: 0.4, arc: 60, f: frog('tux', SL[0]) },
      catEnd('tux', EX[SL[0]], SL[0]),
    ];
    E.phFloofy = [
      { t: 0, f: () => ({ x: 812, y: 883 }) },
      { t: 1.8, lead: 1.1, arc: 170, spin: -1, f: catDance('floofy', ...DX[SL[1]], SL[1]) },
      { t: B(3.5) + 0.15 * TW[1], lead: 0.6, arc: 240, spin: 2, f: tower('floofy', TW[1]) },
      { t: hsT, lead: 0.6, arc: 200, spin: -1, f: (t) => { const q = Math.max(0, bt(t) - tr0), n = Math.floor(q), f = q - n;   // bounces on the bass drum, higher every beat
        return { x: 800, y: 776, z: 872, oy: -Math.sin(f * Math.PI) * Math.min(300, 70 + 50 * n), rot: n > 0 ? TAU * f * (n % 2 ? 1 : -1) : 0, sy: 1 - 0.18 * Math.max(0, 1 - f * 5), kids: ck('floofy', t, 0.2, 1) }; } },
      { t: B(8), lead: 0.5, arc: 160, spin: 1, f: carry('floofy', 82) },
      { t: B(10) + 0.25, lead: 0.4, arc: 60, f: orbit('floofy', SL[1]) },
      { t: B(12), lead: 0.4, arc: 60, f: frog('floofy', SL[1]) },
      catEnd('floofy', EX[SL[1]], SL[1]),
    ];
    const bez = (u) => { const v = 1 - u, Q = [[1290, 754], [1330, 300], [820, -40], [330, 250]], f = (k) => v * v * v * Q[0][k] + 3 * v * v * u * Q[1][k] + 3 * v * u * u * Q[2][k] + u * u * u * Q[3][k]; return [f(0), f(1)]; };
    const plate = (t) => ptAt(res('carlos', carlosP(t)), 1090, 692);
    E.phSpidey = [
      { t: 0, f: () => ({ x: 902, y: 864 }) },
      { t: 1.9, lead: 1.2, arc: 260, spin: 2, f: catDance('spidey', ...DX[SL[2]], SL[2]) },
      { t: B(3.5) + 0.3, lead: 0.7, arc: 300, spin: 3, f: tower('spidey', 2) },
      { t: B(5), f: (t) => { const u = seg(t, B(5), B(6)), e = u * u * (3 - 2 * u) * 0.35 + u * 0.65, q = bez(e), q2 = bez(Math.min(1, e + 0.01)), ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]);   // rides a rocket over the roof
        return { x: q[0], y: q[1] + 34, rot: ang + Math.PI / 2, z: 3000, ride: ang, kids: ck('spidey', t, 0.1, 0) }; } },
      { t: B(6), f: (t) => { const u = seg(t, B(6), landT), a = bez(1), b = plate(landT), sw = Math.sin(u * TAU * 1.5) * (1 - u);   // floats down under a leaf, onto Carlos's plate
        return { x: lerp(a[0], b[0], u) + sw * 70, y: lerp(a[1] + 34, b[1], Math.pow(u, 1.15)), lean: Math.cos(u * TAU * 1.5) * 0.3 * (1 - u), z: 3000, chute: 1 - seg(u, 0.9, 1), kids: ck('spidey', t, 0.1, 0) }; } },
      { t: landT, f: (t) => { const q = plate(t), c = carlosP(t); return { x: q[0], y: q[1], z: D(c, 'z', c.y) + 2, oy: -hop1(t) * 5, kids: ck('spidey', t, 0.25, 0) }; } },
      { t: B(10) + 0.3, lead: 0.5, arc: 170, spin: 1, f: orbit('spidey', SL[2]) },
      { t: B(12), lead: 0.4, arc: 60, f: frog('spidey', SL[2]) },
      catEnd('spidey', EX[SL[2]], SL[2]),
    ];

    // ---- the band: out of the door in a tumble, arms going the whole time
    const inDoor = () => ({ x: 800, y: 812, s: 0.16, alpha: 0 });
    E.phSinger = [
      { t: 0, f: inDoor },
      { t: M.door + 1.0, lead: 0.8, arc: 130, spin: 1, f: (t) => ({ x: 800, y: 990, oy: -hop2(t) * 6, kids: { rkSingerArmL: 0.05 * wave(t, 1), rkSingerArmR: -0.3 } }) },
      { t: M.go, lead: 0.3, f: (t) => { const a = TAU * (t - M.go) / (bar * 2); return { x: 800 + 112 * Math.sin(a), y: 990, oy: -hop1(t) * 10 - sync(t), flip: Math.cos(a) >= 0 ? 1 : -1, lean: 0.07 * wave(t, 1), kids: { rkSingerArmL: 0.06 * wave(t, 1), rkSingerArmR: -0.9 - 0.6 * wave(t, 1) } }; } },   // struts like a rooster, mic at his mouth
      finale(800, 990, { lead: 0.6, jump: 130, more: (p, t, up) => { const w = seg(t, M.toss - 0.3, M.toss), th = seg(t, M.toss, M.toss + 0.15);   // then lobs the mic over Mom's head
        p.kids = up > 0 ? { rkSingerArmL: 0.9, rkSingerArmR: -2.5 } : { rkSingerArmL: -0.6 * w + 1.6 * th - 0.6 * seg(t, M.toss + 0.4, M.toss + 0.9), rkSingerArmR: -0.4 };
        if (up < 0) p.lean = -0.1 * w + 0.14 * th * (1 - seg(t, M.toss + 0.3, M.toss + 0.8)); } }),
    ];
    const singerP = (t) => phased(E.phSinger, t, 0.48);
    const gPlay = (t) => { const wm = (t > M.go && t < B(2)) || (t > B(10) && t < B(12)); return { x: 640, y: 960, oy: -hop2(t) * 10 - sync(t), lean: wm ? -0.1 : wave(t, 4) * 0.05, kids: { rkGuitarArmL: wm ? TAU * fr(bt(t) / 2) : 0.22 * wave(t, 0.5), rkGuitarArmR: 0.04 * wave(t, 1) } }; };
    E.phGuitar = [
      { t: 0, f: inDoor },
      { t: M.door + 0.7, lead: 0.7, arc: 150, spin: -1, f: gPlay },
      { t: B(12), lead: 0.5, f: (t) => ({ x: 588 + 24 * seg(t, B(12), B(14)), y: 1100, sy: 0.8, lean: -0.36, kids: { rkGuitarArmL: TAU * fr(bt(t) / 2), rkGuitarArmR: 0.05 * wave(t, 0.5) } }) },   // the solo: knee slide down the path, arm windmilling
      finale(640, 960, { lead: 0.6, arc: 110, spin: 1, jump: 150, more: (p, t, up) => { p.kids = { rkGuitarArmL: up > 0 ? TAU * 2 * clamp(up / 0.75, 0, 1) : (t >= M.roll ? Math.sin(t * 40) * 0.25 : 0.22 * wave(t, 0.5)), rkGuitarArmR: 0 }; if (up > 0.75) p.lean = -0.14; } }),
    ];
    E.phBass = [
      { t: 0, f: inDoor },
      { t: M.door + 0.9, lead: 0.7, arc: 130, spin: 1, f: (t) => { const bf = [B(9), B(13)].map((s) => seg(t, s, s + beat * 2)).find((u) => u > 0 && u < 1) || 0, sp = seg(t, B(5), B(5) + beat * 2);   // cool as anything, then one backflip
        return { x: 960, y: 960, oy: -hop2(t) * 5 - sync(t) - bump(bf, 1) * 150, rot: bf > 0 && bf < 1 ? -TAU * ease(bf) : 0, flip: sp > 0 && sp < 1 ? Math.cos(TAU * sp) : 1, lean: wave(t, 2) * 0.03, kids: { rkBassArmL: 0.14 * wave(t, 0.5), rkBassArmR: 0.03 * wave(t, 1) } }; } },
      finale(960, 960, { lead: 0.3, jump: 150, more: (p, t, up) => { p.kids = { rkBassArmL: t >= M.roll && up < 0 ? Math.sin(t * 40) * 0.2 : 0, rkBassArmR: 0 }; } }),
    ];
    const kitLand = M.door + 0.5, drLand = M.door + 0.75, tosses = [B(2), B(6), B(10), B(13)];
    E.phKit = [{ t: 0, f: () => ({ x: 800, y: -260 }) }, { t: kitLand, lead: 0.5, lin: 1, f: (t) => ({ x: 800, y: 866, sy: 1 - 0.3 * bump(t - kitLand, 0.25) - (t > M.go ? 0.04 * pulse(t) : 0), oy: -bump(t - kitLand - 0.25, 0.3) * 26 }) }];
    E.phDrummer = [{ t: 0, f: () => ({ x: 800, y: -300 }) }, { t: drLand, lead: 0.5, lin: 1, f: (t) => {
      const roll = t >= M.roll && t < M.hit, q = bt(t) * (roll ? 4 : 1), a = roll ? 0.22 : 0.45, held = tosses.some((s) => t > s && t < s + beat * 2);
      return { x: 800, y: 846, oy: -hop1(t) * 4, sy: 1 - 0.2 * bump(t - drLand, 0.25), lean: wave(t, 1) * 0.04, kids: t > M.hit ? { rkDrumsArmL: 1.0, rkDrumsArmR: -1.0 } : { rkDrumsArmL: 0.08 - a * Math.cos(TAU * q), rkDrumsArmR: held ? -0.9 : -0.08 - a * Math.cos(TAU * q) } }; } }];

    // ---- the mic: at the singer's mouth all song, then through the air to Mom for the last hit
    E.micP = (t) => {
      if (t < M.catch) {
        const s = res('singer', singerP(Math.min(t, M.toss))), k = (s.kids || {}).rkSingerArmL || 0, f = D(s, 'flip', 1), q = kidPt(s, 'rkSingerArmL', 352, 630), tot = (0.5 + k) * (f < 0 ? -1 : 1) + (s.lean || 0), sc = s.s / 0.48;
        const held = { x: q[0] + Math.sin(tot) * 11 * sc, y: q[1] - Math.cos(tot) * 11 * sc, rot: tot, z: D(s, 'z', s.y) + 2, alpha: D(s, 'alpha', 1), s: 0.5 * sc };
        if (t < M.toss) return held;
        const u = seg(t, M.toss, M.catch), b = kidPt(res('momShow', momP(M.catch)), 'momArmUp', 946, 566);
        return { x: lerp(held.x, b[0], u), y: lerp(held.y, b[1], u) - Math.sin(u * Math.PI) * 330, rot: held.rot + TAU * 3 * u, z: 4000 };
      }
      const m = res('momShow', momP(t)), f = D(m, 'flip', 1), q = kidPt(m, 'momArmUp', 946, 584), tot = ((m.kids || {}).momArmUp || 0) * (f < 0 ? -1 : 1) + (m.lean || 0);
      return { x: q[0] + Math.sin(tot) * 11, y: q[1] - Math.cos(tot) * 11, rot: tot, z: D(m, 'z', m.y) + 2, sx: Math.max(0.05, Math.abs(f)) };
    };
    const micTip = (t) => { const p = E.micP(t); return [p.x + Math.sin(p.rot) * 16, p.y - Math.cos(p.rot) * 16]; };

    // ---- things that happen once, on the beat: fireworks, notes, drumsticks, the last rocket, confetti
    const ev = E.events = [], on = (t, fn) => ev.push({ t, fn }), sky = () => [420 + Math.random() * 760, 80 + Math.random() * 190];
    for (let k = 0; k < 6; k++) on(B(k), () => E.burst(...sky(), FC(k % 6), true));
    for (let k = 2; k < 6; k++) on(B(k + 0.5), () => E.burst(...sky(), FC((k + 3) % 6), false));
    on(B(6), () => { const q = bez(1); E.burst(q[0], q[1], '#f6c95a', true); E.burst(q[0], q[1], '#ffffff', false); });
    for (let k = 6.5; k < 8; k += 0.5) on(B(k), () => E.burst(...sky(), FC(Math.round(k * 2) % 6), k % 1 === 0));
    for (let k = 8; k < 14.2; k += 0.25) on(B(k), () => E.burst(...sky(), FC(Math.round(k * 4) % 8), k % 1 === 0));
    let ni = 0; for (let t = M.go + 0.2; t < B(12) - 0.2; t += beat * 2) { const i = ni++; on(t, () => { const q = micTip(t); E.fx.push({ k: 'note', x: q[0], y: q[1] - 20, vx: (Math.random() - 0.5) * 110, vy: -120 - Math.random() * 60, g: i % 2 ? '♫' : '♪', c: CRAY[i % 6], t0: E.clock, life: 1.5 }); }); }
    on(M.catch, () => { const q = micTip(M.catch); E.fx.push({ k: 'pop', x: q[0], y: q[1], t0: E.clock, life: 0.45 }); });
    for (const s of tosses) on(s, () => E.fx.push({ k: 'stick', x: 862, y: 640, h: 270, sp: 4, dx: 0, t0: E.clock, life: beat * 2 }));
    on(M.hit - 0.42, () => { const q = micTip(M.hit - 0.3); E.kikiBurst(q[0], q[1], M.hit + 1.05, { x: 800, y: -470, k: 1.9, hold: 5.6, life: 7.0 }); });
    on(M.hit + 0.15, () => E.camTo([150, -830, 1450, 230], 2.4));   // tilt up into the sky
    on(M.hit + 2.1, () => E.wordBurst('LOVE YOU MOM', 800, -150, 980, M.hit + 2.85));
    for (const [dt, x, y, ci] of [[1.4, 330, -560, 0], [1.9, 1290, -600, 2], [2.6, 420, -300, 4], [3.2, 1200, -330, 1], [3.9, 300, -700, 7], [4.6, 1330, -720, 3], [5.4, 520, -620, 5], [6.1, 1100, -560, 6]]) on(M.hit + dt, () => E.burst(x, y, CRAY[ci], true));
    on(M.hit, () => {
      for (const d of [-1, 1]) { E.fx.push({ k: 'stick', x: 800 + d * 62, y: 640, h: 430, sp: 5 * d, dx: d * 120, t0: E.clock, life: 1.5 });
        for (let i = 0; i < 70; i++) E.fx.push({ k: 'conf', x: d < 0 ? 30 : W - 30, y: 1180, vx: -d * (220 + Math.random() * 560), vy: -(480 + Math.random() * 480), c: CRAY[i % 8], r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, ph: Math.random() * 6, t0: E.clock, life: 3.3 }); }
    });
  };

  P.updateShow = function (t, dt) {
    const E = this, M = E.M, T = E.T, tp = t >= M.stop && t < M.roll ? M.stop : t;   // on the stop in the music, everybody freezes
    E.night = Math.max(E.nightLevel || 0, ease(seg(t, 0.15, 1.5)));
    const put = (a, ph) => { const p = phased(ph, tp, a.s0); setPose(a, p); return p; };
    put(E.momS, E.phMom); put(E.kiki, E.phKiki); put(E.mattS, E.phMatt); put(E.carlosS, E.phCarlos);
    put(E.tux, E.phTux); put(E.floofy, E.phFloofy); put(E.spidey, E.phSpidey);
    put(E.singer, E.phSinger); put(E.guitar, E.phGuitar); put(E.bass, E.phBass); put(E.drummer, E.phDrummer); put(E.kit, E.phKit);
    setPose(E.micA, E.micP(tp)); setPose(E.cupS, E.cupP(tp));
    const sp = E.spidey;
    if (sp.ride !== undefined && dt > 0) for (let i = 0; i < 3; i++) E.fx.push({ k: 'spark', x: sp.x - Math.cos(sp.ride) * 50, y: sp.y - 34 - Math.sin(sp.ride) * 50, vx: -Math.cos(sp.ride) * 120 + (Math.random() - 0.5) * 160, vy: -Math.sin(sp.ride) * 120 + (Math.random() - 0.5) * 160, c: i ? '#ffd84a' : '#ffffff', t0: t, life: 0.5 + Math.random() * 0.4 });
    for (const e of E.events) if (!e.done && t >= e.t) { e.done = 1; if (t - e.t < 0.7) e.fn(); }
    // the picture bumps a touch on each bar line, and once, harder, on the last hit
    E.cam = 1 + (t > M.go && t < M.brk ? 0.007 * Math.max(0, 1 - fr(T.bt(t) / 4) * T.bar / 0.25) : 0) + (t >= M.hit ? 0.035 * Math.max(0, 1 - (t - M.hit) / 0.5) : 0);
    if (t >= M.tail && !E.ended) { E.ended = true; E.onShowEnd(); }
  };

  P.burst = function (x, y, col, big) { const n = big ? 60 : 42; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.2, v = (big ? 320 : 240) * (0.55 + Math.random() * 0.6); this.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 5 === 0 ? '#ffffff' : col, t0: this.clock, life: 1.2 + Math.random() * 0.5 }); } this.fx.push({ k: 'rocket', x, y, t0: this.clock, life: 0.4 }); };
  // Kiki's face drawn in firework sparks: fluffy outline, ears, gold eyes, white muzzle, pink nose, whiskers
  P.kikiShape = function () {
    if (this._kshape) return this._kshape;
    const pts = [], add = (x, y, c) => pts.push([x, y, c]);
    const along = (poly, step, c) => { for (let i = 0; i < poly.length - 1; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let j = 0; j < n; j++) add(x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n, c); } };
    const inside = (poly, x, y) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; };
    const fillIn = (poly, step, c) => { const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]); for (let y = Math.min(...ys); y <= Math.max(...ys); y += step) for (let x = Math.min(...xs); x <= Math.max(...xs); x += step) if (inside(poly, x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3)) add(x, y, c); };
    // fluffy head outline
    const head = []; for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI * 2, r = 112 + (i % 2 ? 20 : 0); head.push([Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.95]); }
    along(head, 6, '#f6c95a');
    // ears
    along([[-74, -86], [-100, -150], [-34, -112]], 7, '#f6c95a'); along([[74, -86], [100, -150], [34, -112]], 7, '#f6c95a');
    // gold eyes with a dark slit down the middle
    for (const ex of [-44, 44]) { const ring = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push([ex + Math.cos(a) * 19, -18 + Math.sin(a) * 17]); } along(ring, 5, '#ffd84a'); along([[ex, -30], [ex, -6]], 5, '#ffd84a'); }
    // white muzzle
    const muz = [[-50, 16], [-30, 2], [0, 6], [30, 2], [50, 16], [44, 52], [20, 78], [0, 84], [-20, 78], [-44, 52], [-50, 16]];
    along(muz, 6, '#ffffff'); fillIn(muz, 16, '#ffffff');
    // pink nose and a little grumpy mouth
    fillIn([[-12, 18], [12, 18], [0, 32]], 4, '#ff9fb2');
    along([[0, 32], [0, 44]], 5, '#ff9fb2'); along([[-16, 54], [0, 44], [16, 54]], 5, '#ff9fb2');
    // whiskers
    for (const d of [-1, 1]) for (const [y0, y1] of [[34, 18], [42, 42], [50, 66]]) along([[d * 42, y0], [d * 150, y1]], 9, '#ffffff');
    return (this._kshape = pts);
  };
  // the last firework: a spark shoots from Mom's mic and opens into Kiki's face at the moment `tb`
  P.kikiBurst = function (x0, y0, tb, o = {}) {
    const E = this, cx = o.x || 1250, cy = o.y || 212, k = o.k || 1.1, now = E.clock;
    E.fx.push({ k: 'trail', x0, y0, x1: cx, y1: cy, t0: now, life: Math.max(0.2, tb - now) });
    for (const [px, py, col] of E.kikiShape()) E.fx.push({ k: 'kiki', x: cx, y: cy, tx: cx + px * k, ty: cy + py * k, c: col, t0: tb + Math.random() * 0.12, life: o.life || 3.7, hold: o.hold || 2.6, ph: Math.random() * 6, r: k > 1.5 ? 5 : 3.6 });
    E.fx.push({ k: 'glow', x: cx, y: cy, t0: tb, life: o.life || 3.7, R: 260 * k / 1.1 });
  };
  P.wordBurst = function (text, cx, cy, width, tb) {
    const E = this, now = E.clock, cv = document.createElement('canvas'), g = cv.getContext('2d'), fs = 120;
    g.font = `bold ${fs}px "Patrick Hand", "Comic Sans MS", sans-serif`; const tw = Math.ceil(g.measureText(text).width) + 20;
    cv.width = tw; cv.height = fs * 1.4; g.font = `bold ${fs}px "Patrick Hand", "Comic Sans MS", sans-serif`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 10, cv.height / 2);
    const d = g.getImageData(0, 0, cv.width, cv.height).data, k = width / tw, step = 6, pts = [];
    for (let y = 0; y < cv.height; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < cv.width; x += step) if (d[(y * cv.width + x) * 4 + 3] > 140) pts.push([(x - tw / 2) * k, (y - cv.height / 2) * k]);
    const cols = ['#ff5a6e', '#ffd84a', '#ff8fb1', '#ff5a6e', '#ffffff'], srcs = [-0.33, 0, 0.33].map((q) => [cx + q * width, cy]);
    srcs.forEach(([sx, sy], i) => E.fx.push({ k: 'trail', x0: 800, y0: 260, x1: sx, y1: sy, t0: now + i * 0.08, life: Math.max(0.2, tb - now - i * 0.08) }));
    pts.forEach(([px, py], i) => { const s = srcs[Math.min(2, Math.max(0, Math.round((px / width + 0.5) * 3 - 0.5)))]; E.fx.push({ k: 'kiki', x: s[0], y: s[1], tx: cx + px, ty: cy + py, c: cols[i % 5], t0: tb + Math.random() * 0.15, life: 5.2, hold: 3.9, ph: Math.random() * 6, r: 4.2 }); });
    E.fx.push({ k: 'glow', x: cx, y: cy, t0: tb, life: 5.2, R: width * 0.6 });
  };
  // a slow camera move to any part of the world (the show's last shot tilts up into the sky)
  P.camTo = function (rect, dur) { const E = this; E.camAnim = { from: Object.assign({}, E.v), to: E.fitCam(rect), t0: performance.now() / 1000, dur: dur || 0.9 }; };
  // ---- what Matt and Carlos do when she taps them (one after another, by season); lines come from lines.js "acts"
  P.isWinter = function () { const E = this; return (E.ys && E.ys.w ? E.ys.w.winter > 0.5 : E.season === 'winter') || (E.snowy || 0) > 0.5; };
  P.isSummer = function () { const E = this; return E.ys && E.ys.w ? E.ys.w.summer > 0.5 : E.season === 'summer'; };
  P.startAct = function (who) {
    const E = this, t = E.clock || 0, win = E.isWinter();
    const list = who === 'matt' ? (win ? ['angel', 'slide', 'castle'] : ['cannon', 'castle', 'skip', 'row']) : (win ? ['coffee', 'chair', 'cookie', 'dance'] : ['coffee', 'chair', 'toe', 'cookie', 'volley', 'dance']);
    const k = who + (win ? 'W' : 'S'); E.actI = E.actI || {}; E.actI[k] = ((E.actI[k] === undefined ? -1 : E.actI[k]) + 1) % list.length; const kind = list[E.actI[k]];
    const h = E.heads && E.heads[who]; if (h) h.blinks.push(t + 0.05, t + 0.28);
    if (kind === 'dance') { const L = ((LN().acts || {}).carlos || {}).dance || 'Watch! I can dance better than Matt!'; E.bubble('carlos', L); E.react.dance = { t0: t, len: 2.6 }; SFX.clip('voices/carlos-spin.mp3', 2.6); return; }
    const a = who === 'matt' ? E.mattUp : E.carlos;
    E.react.act = { who, kind, t0: t, home: who === 'matt' ? [236, 1176] : [a.x, a.y], s0: a.s, said: {}, len: { cannon: 7.6, castle: 7.4, skip: 6.2, row: 9.4, angel: 7.2, slide: 6.4, coffee: 6.6, chair: 8.2, toe: 6.4, cookie: 6.6, volley: 7.0 }[kind] };
    SFX.pop();
  };
  P.updateAct = function (t) {
    const E = this, R = E.react, A = R.act; if (!A) return;
    const u = t - A.t0, M = E.mattUp, ca = E.carlos, a = A.who === 'matt' ? M : ca, H = A.home, LA = ((LN().acts || {})[A.who] || {})[A.kind] || [];
    const say = (i, at) => { if (u >= at && !A.said[i] && LA[i]) { A.said[i] = 1; E.bubble(i === 'mom' ? 'mom' : A.who, LA[i]); } };
    const sayMom = (at, txt) => { if (u >= at && !A.said.m && txt) { A.said.m = 1; E.bubble('mom', txt); } };
    const walk = (from, to, u0, u1) => { const k = ease(clamp((u - u0) / (u1 - u0), 0, 1)); a.x = lerp(from[0], to[0], k); a.y = lerp(from[1], to[1], k); if (k > 0 && k < 1) { a.oy = -Math.abs(Math.sin(u * 11)) * 9; if (A.who === 'matt') a.kids = { mattArm: 0.5 + Math.sin(u * 11) * 0.3, mattArmL: 0.2 - Math.sin(u * 11) * 0.3 }; else { a.kids.carlosL = Math.sin(u * 11) * 0.35; a.kids.carlosR = -Math.sin(u * 11) * 0.35; } const st = Math.floor(u * 4); if (st !== A.st) { A.st = st; SFX.step(E.ground(a.x), 0.5); } } return k; };
    const fx = (o) => { if (!A['fx' + o.id]) { A['fx' + o.id] = 1; (E.epFx = E.epFx || []).push(Object.assign({ t0: t, at: 0 }, o)); } };
    if (A.who === 'matt') E.mUp = true;
    a.rot = 0; a.vis = true; a.oy = 0;
    const end = () => { R.act = null; Object.assign(a, { x: H[0], y: H[1], rot: 0, oy: 0, vis: true, sx: 1, sy: 1, s: A.s0 }); if (A.who === 'matt') { E.mUp = false; M.kids = {}; } else { ca.kids.carlosL = 0; ca.kids.carlosR = 0; } };
    if (u > A.len) return end();
    E.actDepth = () => { a.s = A.s0 * clamp(1 - (H[1] - a.y) * 0.0011, 0.62, 1.05); };
    const K = A.kind;
    if (K === 'cannon') { const S = [150, 905], W = [118, 740]; say(0, 0.2);
      if (u < 1.4) walk(H, S, 0, 1.4);
      else if (u < 2.2) { const k = (u - 1.4) / 0.8; a.x = lerp(S[0], W[0], k); a.y = lerp(S[1], W[1] + 60, k) - Math.sin(Math.PI * k) * 160; a.rot = TAU * k * 0.9; a.sy = 0.85; }
      else if (u < 5.0) { a.vis = false; fx({ id: 's', k: 'splash', x: W[0], y: W[1], dur: 1.2 }); if (!A.sp) { A.sp = 1; SFX.whoosh(); } if (u > 3.0) fx({ id: 'h', k: 'swimhead', a: W, b: [150, 848], at: 1.6, dur: 2.2 }); }
      else if (u < 6.2) { a.x = S[0]; a.y = S[1]; a.sy = 1; fx({ id: 'd', k: 'drips', who: 'matt', dur: 1.6 }); say(1, 5.1); }
      else walk(S, H, 6.2, 7.6); }
    else if (K === 'castle') { const S = [470, 1150]; if (u < 1.2) walk(H, S, 0, 1.2); else if (u < 4.6) { a.x = S[0]; a.y = S[1]; a.oy = 26; a.rot = 0.12; a.kids = { mattArm: 1.6 + Math.sin(u * 8) * 0.3, mattArmL: 1.2 - Math.sin(u * 8) * 0.3 }; fx({ id: 'c', k: 'castle', x: 380, y: 1185, at: 0, dur: 9 }); say(0, 1.6); if (u > 3.9 && !A.z) { A.z = 1; E.cat2.floofy = { t0: t, kind: 'zoom' }; } }
      else if (u < 6.0) { a.x = S[0]; a.y = S[1]; say(1, 4.7); } else walk(S, H, 6.0, 7.4); }
    else if (K === 'skip') { const S = [160, 905]; if (u < 1.2) walk(H, S, 0, 1.2); else if (u < 4.8) { a.x = S[0]; a.y = S[1]; const th = clamp((u - 1.2) / 0.35, 0, 1); a.kids = { mattArm: -0.6 + 2.2 * Math.sin(Math.PI * th), mattArmL: 0.3 }; fx({ id: 'k', k: 'stone', a: [200, 800], b: [760, 724], at: 0.3, dur: 2.2 }); say(0, 3.4); } else walk(S, H, 4.8, 6.2); }
    else if (K === 'row') { const S = [470, 905]; if (u < 1.0) walk(H, S, 0, 1.0); else if (u < 8.0) { a.vis = false; fx({ id: 'b', k: 'boat', at: 0, dur: 7 }); say(0, 2.0); } else walk(S, H, 8.0, 9.4); }
    else if (K === 'angel') { const S = [470, 1160]; if (u < 1.0) walk(H, S, 0, 1.0); else if (u < 4.8) { a.x = S[0]; a.y = S[1] + 40; a.rot = -1.45 * ease(clamp((u - 1.0) / 0.3, 0, 1)); const w = Math.sin((u - 1.3) * 7); a.kids = { mattArm: w * 0.9, mattArmL: -w * 0.9 }; if (u > 1.3) fx({ id: 'a', k: 'angel', x: S[0] - 120, y: S[1] + 10, at: 0, dur: 14 }); say(0, 1.8); } else walk(S, H, 4.8, 7.2); }
    else if (K === 'slide') { const S = [300, 900], F = [1000, 880]; if (u < 1.0) walk(H, S, 0, 1.0); else if (u < 3.4) { const k = ease((u - 1.0) / 2.4); a.x = lerp(S[0], F[0], k); a.y = lerp(S[1], F[1], k); a.rot = 0.16; a.kids = { mattArm: 1.4, mattArmL: -1.0 }; say(0, 1.1); } else walk(F, H, 3.4, 6.4); }
    else if (K === 'coffee') { const mo = E.mom, S = [mo.x + 210, H[1]]; if (u < 1.4) walk(H, S, 0, 1.4); else if (u < 3.8) { a.x = S[0]; a.y = S[1]; a.rot = -0.1 * Math.sin(Math.PI * clamp((u - 1.4) / 1.0, 0, 1)); fx({ id: 'q', k: 'cupfly', a: () => { const q = E.headPos('carlos'); return [q[0] - 90, q[1] + 160]; }, b: () => { const q = E.headPos('mom'); return [q[0] + 60, q[1] + 210]; }, at: 0.2, dur: 0.6, stay: 2.4 }); say(0, 1.5); sayMom(2.4, LA.mom); } else walk(S, H, 3.8, 5.2); }
    else if (K === 'chair') { const B = [1300, 1066], T = [1292, 938]; if (u < 1.2) walk(H, B, 0, 1.2); else if (u < 1.7) { const k = (u - 1.2) / 0.5; a.x = lerp(B[0], T[0], k); a.y = lerp(B[1], T[1], k) - Math.sin(Math.PI * k) * 80; } else if (u < 5.6) { a.x = T[0]; a.y = T[1]; a.rot = Math.sin(u * 6) * 0.05; say(0, 2.0); } else if (u < 6.2) { const k = (u - 5.6) / 0.6; a.x = lerp(T[0], B[0], k); a.y = lerp(T[1], B[1], k) - Math.sin(Math.PI * k) * 90; if (k > 0.95 && !A.th) { A.th = 1; SFX.step('grass', 1.8); } } else walk(B, H, 6.2, 8.2); }
    else if (K === 'toe') { const S = [980, H[1] - 10]; if (u < 1.4) walk(H, S, 0, 1.4); else if (u < 3.6) { a.x = S[0]; a.y = S[1]; const d = clamp((u - 1.5) / 0.5, 0, 1); a.kids.carlosL = 1.0 * Math.sin(Math.PI * d); a.rot = 0.12 * Math.sin(Math.PI * d); if (u > 2.0) { a.oy = -Math.sin(Math.PI * clamp((u - 2.0) / 0.4, 0, 1)) * 70; fx({ id: 'f', k: 'floaties', who: 'carlos', at: 0.4, dur: 4 }); say(0, 2.2); } } else walk(S, H, 3.6, 5.0); }
    else if (K === 'cookie') { fx({ id: 'c1', k: 'cookie', a: () => { const q = E.headPos('carlos'); return [q[0] - 80, q[1] + 170]; }, b: () => { const q = E.headPos('carlos'); return [q[0] + 10, q[1] + 30]; }, at: 0.3, dur: 0.5 }); say(0, 0.9);
      if (u > 2.0 && !A.kk) { A.kk = 1; if (!E.kEat && !R.kiki) E.kEat = { mode: 'catch', t0: t, len: 3.6 }; }   // Kiki crouches, springs, snaps it out of the air
      fx({ id: 'c2', k: 'cookie', a: () => { const q = E.headPos('carlos'); return [q[0] - 80, q[1] + 170]; }, b: () => { const q = E.headPos('kiki'); return [q[0], q[1] + 10]; }, at: 2.6, dur: 0.6 }); say(1, 3.7); }
    else if (K === 'volley') { for (let i = 0; i < 3; i++) { fx({ id: 'v' + i, k: 'ball', a: [1760, 640], b: () => { const q = E.headPos('carlos'); return [q[0] - 30, q[1] - 70]; }, at: 0.3 + i * 1.8, dur: 1.0, then: [760, 1150] }); const jt = u - (0.95 + i * 1.8); if (jt > 0 && jt < 0.6) { a.oy = -Math.sin(Math.PI * jt / 0.6) * 90; a.rot = 0.1; } } say(0, 5.6); }
    E.actDepth();
  };
  P.drawEp = function (c, t) {
    const E = this, at = (p) => typeof p === 'function' ? p() : p, arc = (a, b, u, hgt) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * hgt];
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.4;
    for (const cat of E.cats) if (cat.skate && cat.vis !== false) { const y = cat.y + (cat.oy || 0) + 4; c.strokeStyle = '#8fa5b8'; c.lineWidth = 3; for (const d of [-16, 14]) { c.beginPath(); c.moveTo(cat.x + d - 12, y); c.lineTo(cat.x + d + 12, y); c.stroke(); } c.strokeStyle = INK; c.lineWidth = 2.4; }
    for (const f of E.epFx || []) { const u0 = t - f.t0 - f.at; if (u0 < 0) continue; const u = Math.min(1, u0 / f.dur);
      if (f.k === 'ring') { const a = at(f.a), b = f.bb || (u >= 1 ? (f.bb = at(f.b)) : at(f.b)), p = arc(a, b, ease(u), 160), fade = 1 - clamp((u0 - f.dur - f.stay) / 0.5, 0, 1); c.globalAlpha = fade;
        c.save(); c.translate(p[0], p[1]); c.scale(1, u >= 1 ? 0.45 : 1); c.rotate(u0 * (u < 1 ? 8 : 0)); c.lineWidth = 14; c.strokeStyle = '#f08a2c'; c.beginPath(); c.arc(0, 0, u >= 1 ? 62 : 26, 0, TAU); c.stroke(); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, (u >= 1 ? 62 : 26) + 7, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, (u >= 1 ? 62 : 26) - 7, 0, TAU); c.stroke(); c.restore(); c.globalAlpha = 1; }
      else if (f.k === 'splash') { const k = u; c.save(); c.strokeStyle = '#ffffff'; c.lineWidth = 4; for (let i = 0; i < 3; i++) { const r = 20 + k * 90 + i * 22; c.globalAlpha = Math.max(0, 1 - k) * 0.9; c.beginPath(); c.ellipse(f.x, f.y, r, r * 0.28, 0, 0, TAU); c.stroke(); } c.fillStyle = '#e9f6ff'; for (let i = 0; i < 12; i++) { const an = Math.PI + (i / 11) * Math.PI, d = 40 + k * 110; c.globalAlpha = Math.max(0, 1 - k); c.beginPath(); c.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d * 1.4 + k * k * 120, 7, 0, TAU); c.fill(); } c.restore(); }
      else if (f.k === 'swimhead' && u < 1) { const p = [lerp(f.a[0], f.b[0], u), lerp(f.a[1], f.b[1], u) + Math.sin(u0 * 6) * 4], h = E.heads && E.heads.matt, L = h && h.layers && h.layers['front.base.0'];
        if (L) { const k = 80 / L[3]; c.drawImage(h.img, L[0], L[1], L[2], L[3], p[0] - L[2] * k / 2, p[1] - L[3] * k, L[2] * k, L[3] * k); } c.save(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.ellipse(p[0], p[1] - 4, 50, 10, 0, 0, TAU); c.stroke(); c.restore(); }
      else if (f.k === 'drips') { const q = E.headPos(f.who); c.save(); c.fillStyle = '#9fd3ff'; for (let i = 0; i < 6; i++) { const ph = (u0 * 1.6 + i / 6) % 1; c.beginPath(); c.arc(q[0] - 50 + i * 20, q[1] + 40 + ph * 260, 4.5, 0, TAU); c.fill(); } c.restore(); }
      else if (f.k === 'castle') { const grow = clamp(u0 / 2.4, 0, 1), fall = clamp((u0 - 3.0) / 0.4, 0, 1), sq = 1 - fall * 0.8; c.save(); c.translate(f.x, f.y); c.scale(1, sq); c.fillStyle = '#e2c287'; c.strokeStyle = INK; c.lineWidth = 2.4;
        for (const [dx, w, hh] of [[-60, 40, 70], [-20, 44, 100], [24, 40, 70]]) { const H2 = hh * grow; c.beginPath(); c.rect(dx, -H2, w, H2); c.fill(); c.stroke(); if (grow > 0.9) { c.beginPath(); for (let i = 0; i < 3; i++) c.rect(dx + i * w / 3 + 2, -H2 - 9, w / 3 - 4, 9); c.fill(); c.stroke(); } }
        if (grow > 0.95 && fall < 0.5) { c.beginPath(); c.moveTo(2, -100 * grow - 9); c.lineTo(2, -140); c.stroke(); c.fillStyle = '#d8453a'; c.beginPath(); c.moveTo(2, -140); c.lineTo(28, -132); c.lineTo(2, -124); c.closePath(); c.fill(); c.stroke(); } c.restore(); }
      else if (f.k === 'stone' && u < 1) { const hops = 5, seg2 = u * hops, i = Math.floor(seg2), w = seg2 - i, x0 = lerp(f.a[0], f.b[0], i / hops), x1 = lerp(f.a[0], f.b[0], (i + 1) / hops), y = lerp(f.a[1], f.b[1], u) - Math.sin(Math.PI * w) * (60 - i * 10);
        c.save(); c.fillStyle = '#7d7468'; c.beginPath(); c.ellipse(lerp(x0, x1, w), y, 9, 5, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; for (let j = 0; j <= i; j++) { const xx = lerp(f.a[0], f.b[0], j / hops), age = u0 - j * f.dur / hops; if (age > 0 && age < 1) { c.globalAlpha = 1 - age; c.beginPath(); c.ellipse(xx, lerp(f.a[1], f.b[1], j / hops) + 4, 14 + age * 40, 4 + age * 9, 0, 0, TAU); c.stroke(); } } c.restore();
        if (i !== f.hop) { f.hop = i; try { SFX.step('grass', 0.3); } catch (e) { } } }
      else if (f.k === 'boat' && u < 1) { const an = u * TAU, x = 700 + Math.sin(an) * 260 - 0, y = 760 + Math.cos(an) * 34 - 34, h = E.heads && E.heads.matt, L = h && h.layers && h.layers['front.base.0'];
        c.save(); c.translate(x, y); c.scale(Math.cos(an) >= 0 ? 1 : -1, 1); if (L) { const k = 80 / L[3]; c.drawImage(h.img, L[0], L[1], L[2], L[3], -L[2] * k / 2, -24 - L[3] * k, L[2] * k, L[3] * k); }
        c.fillStyle = '#3f78b5'; c.beginPath(); c.moveTo(-110, -22); c.lineTo(110, -22); c.lineTo(86, 6); c.lineTo(-86, 6); c.closePath(); c.fill(); c.stroke(); const pa = Math.sin(u0 * 5) * 0.5; c.strokeStyle = '#8a5f3c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, -30); c.lineTo(-10 - Math.cos(pa) * 100, -30 + Math.abs(Math.sin(pa)) * 40 + 30); c.stroke(); c.restore(); }
      else if (f.k === 'angel') { c.save(); c.globalAlpha = Math.min(1, u0 / 1.5) * (1 - clamp((u0 - 12) / 2, 0, 1)); c.fillStyle = 'rgba(190,210,230,0.55)'; c.translate(f.x, f.y); c.beginPath(); c.ellipse(0, 0, 70, 28, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-60, -26, 44, 20, -0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-60, 26, 44, 20, 0.5, 0, TAU); c.fill(); c.beginPath(); c.arc(90, 0, 26, 0, TAU); c.fill(); c.restore(); }
      else if (f.k === 'cupfly') { const a2 = at(f.a), b2 = f.bb || (u >= 1 ? (f.bb = at(f.b)) : at(f.b)), p = u < 1 ? arc(a2, b2, ease(u), 60) : b2; if (u0 - f.dur < (f.stay || 0)) { c.save(); c.fillStyle = '#fbf8ee'; c.beginPath(); c.moveTo(p[0] - 16, p[1] - 24); c.lineTo(p[0] + 16, p[1] - 24); c.lineTo(p[0] + 12, p[1] + 8); c.lineTo(p[0] - 12, p[1] + 8); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.4; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(p[0] - 5 + i * 10, p[1] - 30); c.quadraticCurveTo(p[0] + 4 + i * 10 + Math.sin(u0 * 4 + i) * 5, p[1] - 44, p[0] - 2 + i * 10, p[1] - 58); c.stroke(); } c.restore(); } }
      else if (f.k === 'floaties') { const q = E.headPos(f.who); c.save(); c.fillStyle = '#f08a2c'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(q[0] + d * 120, q[1] + 210, 26, 17, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fbf8ee'; c.fillRect(q[0] + d * 120 - 3, q[1] + 194, 6, 32); c.fillStyle = '#f08a2c'; } c.restore(); }
      else if (f.k === 'cookie' && u < 1) { const p = arc(at(f.a), at(f.b), u, 120); c.fillStyle = '#c98a4a'; c.beginPath(); c.arc(p[0], p[1], 14, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#4a2c18'; for (const [dx, dy] of [[-5, -4], [5, 2], [-1, 6]]) { c.beginPath(); c.arc(p[0] + dx, p[1] + dy, 2.6, 0, TAU); c.fill(); } }
      else if (f.k === 'ball' || f.k === 'snow') { let p; const a = at(f.a), b = at(f.b);
        if (u < 1) p = arc(a, b, u, f.k === 'ball' ? 190 : 90); else if (f.then) { const w = Math.min(1, (u0 - f.dur) / 1.2); p = [lerp(b[0], f.then[0], w), lerp(b[1], f.then[1], w) - Math.abs(Math.sin(w * Math.PI * 2.5)) * 90 * (1 - w)]; if (!f.bonk) { f.bonk = 1; SFX.boing(); E.carlos.rot = 0; E.bonkT = t; } }
        else { if (!f.splat) { f.splat = 1; SFX.whoosh(); for (let i = 0; i < 6; i++) E.fx.push({ k: 'dust', x: b[0] + (i - 3) * 8, y: b[1], t0: t, life: 0.6 }); } continue; }
        c.fillStyle = f.k === 'ball' ? '#fbf8ee' : '#ffffff'; c.beginPath(); c.arc(p[0], p[1], f.k === 'ball' ? 20 : 13, 0, TAU); c.fill(); c.stroke();
        if (f.k === 'ball') { c.strokeStyle = '#2a7f86'; c.beginPath(); c.arc(p[0], p[1], 20, 0.3, 2.4); c.stroke(); c.strokeStyle = '#f6c95a'; c.beginPath(); c.arc(p[0], p[1], 20, 3.4, 5.4); c.stroke(); c.strokeStyle = INK; } }
      else if (f.k === 'duck') { const q = E.headPos('carlos'), tx = q[0] + 150, w = u0 < 3 ? ease(u0 / 3) : u0 < 7 ? 1 : 1 - ease((u0 - 7) / 3), x = lerp(1720, tx, w), y = 1068, bob = Math.abs(Math.sin(u0 * 9)) * 5, dir = u0 > 7 ? 1 : -1;
        E.duckAt = [x, y - 70]; c.save(); c.translate(x, y - bob); c.scale(dir, 1);
        c.fillStyle = '#fbf8ee'; c.beginPath(); c.ellipse(0, -22, 30, 20, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(-24, -48, 13, 13, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(-36, -48); c.lineTo(-52, -44); c.lineTo(-36, -40); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(-27, -51, 2.4, 0, TAU); c.fill();
        c.strokeStyle = '#f08a2c'; c.lineWidth = 4; for (const d of [-8, 8]) { c.beginPath(); c.moveTo(d, -4); c.lineTo(d + Math.sin(u0 * 9 + d) * 5, 4); c.stroke(); } c.restore(); }
      else if (f.k === 'canoe') { const x = lerp(-260, 1200, u), y = 742 + Math.sin(u0 * 2) * 4, h = E.heads || {};
        c.save(); c.translate(x, y); c.fillStyle = '#d8453a'; c.beginPath(); c.moveTo(-150, -18); c.quadraticCurveTo(0, 30, 150, -18); c.lineTo(130, -4); c.quadraticCurveTo(0, 26, -130, -4); c.closePath(); c.fill(); c.stroke();
        ['tux', 'spidey', 'floofy'].forEach((who, i) => { const hp = G.headPic ? null : null; const L = h[who] && h[who].layers && h[who].layers['front.base.0']; if (L) { const k = 70 / L[3], sx = -80 + i * 80; c.drawImage(h[who].img, L[0], L[1], L[2], L[3], sx - L[2] * k / 2, -20 - L[3] * k, L[2] * k, L[3] * k); } });
        const pa = Math.sin(u0 * 5) * 0.6; c.strokeStyle = '#8a5f3c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -40); c.lineTo(-20 + Math.cos(pa + 1.2) * 90, -40 + Math.sin(pa + 1.2) * 70); c.stroke(); c.restore(); } }
    c.restore();
  };
  P.drawBubbles = function (c, t) {   // speech bubbles over whoever is talking
    const E = this, B = E.bubs || {}, placed = [], [vx, vy, vw] = E.viewRect ? E.viewRect() : [0, 0, W];
    const order = Object.keys(B).filter((w) => t >= B[w].t0 && t - B[w].t0 < B[w].dur).sort((a, b) => B[a].t0 - B[b].t0);
    for (const k of Object.keys(B)) if (t - B[k].t0 >= B[k].dur) delete B[k];
    for (const key of order) { const b = B[key], who = b.who, u = t - b.t0, pop = u < 0.18 ? ease(u / 0.18) * 1.08 : u < 0.26 ? lerp(1.08, 1, (u - 0.18) / 0.08) : 1, fade = 1 - clamp((u - b.dur + 0.3) / 0.3, 0, 1);
      const hp = who === 'duck' ? (E.duckAt || [1500, 1000]) : E.headPos(who), cat = CATS.includes(who) || who === 'kiki' || who === 'duck';
      const cw = (c.canvas && c.canvas.clientWidth) || 1180, FS = clamp(21 * vw / cw, 34, 96), LH = FS * 1.1; c.save(); c.font = `bold ${FS}px "Patrick Hand", "Comic Sans MS", cursive`; const words = b.text.split(' '), lines = ['']; for (const wd of words) { const tr = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + wd : wd; if (c.measureText(tr).width > FS * 10.5 && lines[lines.length - 1]) lines.push(wd); else lines[lines.length - 1] = tr; }
      const bw = Math.max(...lines.map((l) => c.measureText(l).width)) + FS * 1.1, bh = lines.length * LH + FS * 0.65;
      let bx = clamp(hp[0] - bw / 2 + (cat ? 0 : 30), vx + 12, vx + vw - bw - 12), by = hp[1] - (cat ? 96 : 150) - bh;
      if (by < vy + 10) by = vy + 10;
      for (let tries = 0; tries < 4; tries++) { const hit = placed.find((r) => bx < r[0] + r[2] + 8 && bx + bw + 8 > r[0] && by < r[1] + r[3] + 8 && by + bh + 8 > r[1]); if (!hit) break; by = hit[1] - bh - 14; if (by < vy + 10) { by = vy + 10; bx = clamp(hit[0] + hit[2] + 14, vx + 12, vx + vw - bw - 12); } }
      placed.push([bx, by, bw, bh]);
      c.globalAlpha = fade; c.translate(bx + bw / 2, by + bh); c.scale(pop, pop); c.translate(-(bx + bw / 2), -(by + bh));
      const tx = clamp(hp[0], bx + 24, bx + bw - 24); c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round';
      c.beginPath(); if (c.roundRect) c.roundRect(bx, by, bw, bh, 20); else c.rect(bx, by, bw, bh); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(tx - 14, by + bh - 2); c.lineTo(hp[0] + (hp[0] > tx ? 10 : -10) * 0, Math.min(hp[1] - (cat ? 40 : 90), by + bh + 52)); c.lineTo(tx + 14, by + bh - 2); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fffdf6'; c.fillRect(tx - 11, by + bh - 5, 22, 6);
      c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, bx + bw / 2, by + FS * 0.33 + LH / 2 + i * LH));
      c.restore(); }
  };
  P.drawFx = function (c) {
    const E = this, now = E.clock, dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    E.fx = E.fx.filter((f) => now - f.t0 < (f.life || 1.6));
    c.save();
    for (const f of E.fx) {
      const u = now - f.t0; if (u < 0) continue;
      c.globalCompositeOperation = f.k === 'spark' || f.k === 'trail' || f.k === 'glow' || f.k === 'rocket' ? 'lighter' : 'source-over';
      if (f.k === 'spark') { c.globalAlpha = clamp(1 - u / f.life, 0, 1); c.fillStyle = f.c; dot(f.x + f.vx * u, f.y + f.vy * u + 120 * u * u, 3.6); }
      else if (f.k === 'kiki') {
        const g = 1 - Math.pow(1 - clamp(u / 0.9, 0, 1), 3), fall = u > f.hold ? u - f.hold : 0, x = lerp(f.x, f.tx, g), y = lerp(f.y, f.ty, g) + 60 * fall * fall;
        c.globalAlpha = clamp(1 - fall / 1.1, 0, 1) * (u > 0.9 ? 0.7 + 0.3 * Math.sin(u * 14 + f.ph) : 1); c.fillStyle = f.c; dot(x, y, f.r || 3.6);
        if (u < 0.9) { c.globalAlpha *= 0.35; dot(lerp(f.x, f.tx, g * 0.85), lerp(f.y, f.ty, g * 0.85), 2.4); }
      }
      else if (f.k === 'trail') { const g = clamp(u / f.life, 0, 1); c.fillStyle = '#fff2c4'; for (let k = 0; k < 9; k++) { const e = ease(Math.max(0, g - k * 0.035)); c.globalAlpha = k ? 0.5 * (1 - k / 9) : 1; dot(lerp(f.x0, f.x1, e) + (k ? Math.sin(u * 30 + k) * 2 : 0), lerp(f.y0, f.y1, e), k ? 3.6 - k * 0.3 : 5.5); } }
      else if (f.k === 'glow') { const a = clamp(Math.min(u / 0.5, (f.life - u) / 1.2), 0, 1), g = c.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.R || 260); g.addColorStop(0, `rgba(255,214,140,${0.28 * a})`); g.addColorStop(1, 'rgba(255,214,140,0)'); c.globalAlpha = 1; c.fillStyle = g; const R = (f.R || 260) + 10; c.fillRect(f.x - R, f.y - R, 2 * R, 2 * R); }
      else if (f.k === 'rocket') { c.globalAlpha = clamp(1 - u / 0.4, 0, 1); c.fillStyle = '#fff6d0'; dot(f.x, f.y, Math.max(0.5, 26 * (1 - u / 0.4) + 4)); }
      else if (f.k === 'note') { c.globalAlpha = clamp(1.4 - u / f.life * 1.4, 0, 1); c.fillStyle = f.c; c.font = 'bold 50px Georgia, "Times New Roman", serif'; c.fillText(f.g, f.x + f.vx * u + Math.sin(u * 5) * 10, f.y + f.vy * u); }
      else if (f.k === 'pop') { const k = u / f.life; c.globalAlpha = 1 - k; c.strokeStyle = '#ffe27a'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * 0.785; c.beginPath(); c.moveTo(f.x + Math.cos(a) * (16 + 40 * k), f.y + Math.sin(a) * (16 + 40 * k)); c.lineTo(f.x + Math.cos(a) * (30 + 62 * k), f.y + Math.sin(a) * (30 + 62 * k)); c.stroke(); } }
      else if (f.k === 'stick') { const k = clamp(u / f.life, 0, 1), x = f.x + f.dx * k, y = f.y - Math.sin(k * Math.PI) * f.h + (f.dx ? 300 * k * k : 0), a = TAU * f.sp * k; c.globalAlpha = 1; c.lineCap = 'round'; for (const [w, col] of [[9, '#2b2622'], [5.5, '#c9975a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(a) * 20, y - Math.sin(a) * 20); c.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); c.stroke(); } }
      else if (f.k === 'heart') { const x = f.x + Math.sin(u * 3 + f.ph) * 10, y = f.y - 70 * u, z = f.s; c.globalAlpha = clamp(1.2 - u / f.life * 1.2, 0, 1); c.fillStyle = f.c; c.beginPath(); c.moveTo(x, y + z * 0.9); c.bezierCurveTo(x - z * 1.4, y, x - z * 0.7, y - z * 1.1, x, y - z * 0.35); c.bezierCurveTo(x + z * 0.7, y - z * 1.1, x + z * 1.4, y, x, y + z * 0.9); c.fill(); }
      else if (f.k === 'drop') { const k = u / f.life; c.globalAlpha = clamp(1.3 - k * 1.3, 0, 1); c.fillStyle = '#7fc0e0'; c.strokeStyle = '#2f6e94'; c.lineWidth = 2; const x = f.x + f.vx * u, y = f.y + f.vy * u + 700 * u * u; c.beginPath(); c.ellipse(x, y, 5, 7, 0, 0, TAU); c.fill(); c.stroke(); }
      else if (f.k === 'burp') { const k = u / f.life; c.globalAlpha = clamp(1.4 - k * 1.4, 0, 1); c.save(); c.translate(f.x + 10 * k, f.y - 40 * k); c.scale(0.7 + 0.5 * Math.min(1, k * 4), 0.7 + 0.5 * Math.min(1, k * 4)); c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.moveTo(Math.cos(a) * 34 + 14, Math.sin(a) * 18); c.arc(Math.cos(a) * 34, Math.sin(a) * 18, 14, 0, TAU); } c.fill(); c.beginPath(); c.ellipse(0, 0, 44, 26, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.font = 'bold 22px "Patrick Hand", "Comic Sans MS", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('burp!', 0, 1); c.restore(); }
      else if (f.k === 'crumb') { const x = f.x + f.vx * u, y = Math.min(f.gy, f.y + f.vy * u + 600 * u * u); c.globalAlpha = clamp((f.life - u) / 0.5, 0, 1); c.fillStyle = f.snow ? '#ffffff' : '#b97a3e'; dot(x, y, f.r || 3); }
      else if (f.k === 'dust') { c.globalAlpha = 0.45 * (1 - u / f.life); c.fillStyle = '#d9cfbf'; dot(f.x, f.y - 12 * u, 7 + 16 * u); }
      else if (f.k === 'conf') { const x = f.x + f.vx * u / (1 + u * 0.5) + Math.sin(u * 6 + f.ph) * 12, y = f.y + f.vy * u + 270 * u * u; c.globalAlpha = clamp((f.life - u) / 0.6, 0, 1); c.fillStyle = f.c; c.save(); c.translate(x, y); c.rotate(f.r + f.vr * u); c.fillRect(-7, -4, 14, 8); c.restore(); }
    }
    c.restore();
  };
  // the whole world is drawn on a page of lined notebook paper: faint blue rules show through the crayon, red margin on the left
  P.drawPaperLines = function (c) {
    const [vx, vy, vw, vh] = this.viewRect(), gap = 34;
    c.save(); c.globalCompositeOperation = 'multiply'; c.lineWidth = 2;
    c.strokeStyle = 'rgba(96,150,214,0.30)'; c.beginPath();
    for (let y = Math.ceil(vy / gap) * gap; y < vy + vh; y += gap) { c.moveTo(vx, y); c.lineTo(vx + vw, y); }
    c.stroke();
    c.strokeStyle = 'rgba(222,96,104,0.42)'; c.beginPath(); for (const x of [46, 53]) { c.moveTo(x, vy); c.lineTo(x, vy + vh); } c.stroke();
    c.restore();
  };
  P.drawNight = function (c) {
    const n = this.night; if (n <= 0) return;
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(28,36,92,${0.68 * n})`; const [vx, vy, vw, vh] = this.viewRect(); c.fillRect(vx - 40, vy - 40, vw + 80, vh + 80); c.restore();
    c.save(); c.globalAlpha = n;
    for (const [cx, top, bot, w] of L.windows) { const g = c.createRadialGradient(cx, (top + bot) / 2, 4, cx, (top + bot) / 2, 90); g.addColorStop(0, 'rgba(255,214,130,0.55)'); g.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = g; c.fillRect(cx - 90, top - 40, 180, bot - top + 80); c.fillStyle = 'rgba(255,220,140,0.85)'; c.beginPath(); c.moveTo(cx - w / 2, bot); c.lineTo(cx - w / 2, top + w / 2); c.arc(cx, top + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, bot); c.closePath(); c.fill(); }
    { const [px, py] = L.porch || [800, 626], g = c.createRadialGradient(px, py, 2, px, py + 14, 150); g.addColorStop(0, 'rgba(255,235,170,0.95)'); g.addColorStop(1, 'rgba(255,235,170,0)'); c.fillStyle = g; c.fillRect(px - 150, py - 136, 300, 300); }   // the porch light over the beach house door
    const [ox, oy, orr] = L.oculus; c.fillStyle = 'rgba(255,220,140,0.85)'; c.beginPath(); c.arc(ox, oy, orr, 0, 7); c.fill();
    for (const [lx, ly] of L.lamps) { const g = c.createRadialGradient(lx, ly, 2, lx, ly, 120); g.addColorStop(0, 'rgba(255,230,160,0.9)'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.fillRect(lx - 120, ly - 120, 240, 240); }
    if (this.ys) { c.restore(); return; }
    if (!this.stars) { this.stars = []; for (let i = 0; i < 700; i++) { const x = WB.x0 + Math.random() * (WB.x1 - WB.x0), y = WB.y0 + Math.random() * (330 - WB.y0); this.stars.push([x, y, Math.random() * 6]); } }
    const [sx0, sy0, sw0, sh0] = this.viewRect(); for (const [x, y, p] of this.stars) { if (x < sx0 - 5 || x > sx0 + sw0 + 5 || y < sy0 - 5) continue; c.globalAlpha = n * (0.55 + 0.45 * Math.sin(this.clock * 2 + p)); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
    // warm stage light over the steps and lawn (the show only)
    if (this.mode !== 'show') { c.restore(); return; }
    const g = c.createRadialGradient(800, 960, 40, 800, 980, 640); g.addColorStop(0, 'rgba(255,214,150,0.38)'); g.addColorStop(1, 'rgba(255,214,150,0)'); c.globalAlpha = n; c.fillStyle = g; c.fillRect(0, 500, W, 700);
    c.restore();
  };
  // Spidey's rocket, and the leaf he floats down under
  P.drawRocket = function (c, a) {
    c.save(); c.translate(a.x, a.y - 34); c.rotate(a.ride); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2b2622';
    c.fillStyle = Math.random() > 0.5 ? '#ffd84a' : '#f08a2c'; c.beginPath(); c.moveTo(-50, -9); c.lineTo(-78 - Math.random() * 26, 0); c.lineTo(-50, 9); c.closePath(); c.fill();
    c.fillStyle = '#d8453a'; c.beginPath(); c.rect(-50, -11, 84, 22); c.fill(); c.stroke();
    c.fillStyle = '#f6c95a'; c.beginPath(); c.moveTo(34, -11); c.lineTo(60, 0); c.lineTo(34, 11); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#3f78b5'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-50, d * 11); c.lineTo(-66, d * 26); c.lineTo(-30, d * 11); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  };
  P.drawChute = function (c, a) {   // a striped canopy with scalloped edges, lines down to the cat's shoulders
    const k = a.s / 0.6, t = this.clock || 0, top = a.y - a.s * 175, cx = a.x + Math.sin(a.lean || 0) * 70 * k, cy = top - 118 * k, Rw = 104 * k, Rh = 74 * k, n = 6, wob = (i) => Math.sin(i * 4.3 + Math.floor(t * 8) * 2.3) * 1.5;
    const rim = (i) => [cx - Rw + (2 * Rw * i) / n, cy + 8 * k + (i === 0 || i === n ? -4 * k : 0)];
    { const ro = (a.lean || 0) * 0.5, cs = Math.cos(ro), sn = Math.sin(ro); c.save(); c.globalAlpha = a.chute; c.strokeStyle = '#2b2622'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i <= n; i++) { const r = rim(i), rx = cx + (r[0] - cx) * cs - (r[1] - cy) * sn, ry = cy + (r[0] - cx) * sn + (r[1] - cy) * cs, sh = i < n / 2 ? -1 : i > n / 2 ? 1 : 0; c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo((rx + a.x) / 2 + sh * 6, (ry + a.y - a.s * 110) / 2 + 10, a.x + sh * 15 * a.s, a.y - a.s * 108); c.stroke(); }
      c.lineWidth = 5; c.strokeStyle = '#d8453a'; c.beginPath(); c.moveTo(a.x - 17 * a.s, a.y - a.s * 108); c.lineTo(a.x + 17 * a.s, a.y - a.s * 108); c.stroke(); c.restore(); }   // and a little harness
    c.save(); c.globalAlpha = a.chute; c.translate(cx, cy); c.rotate((a.lean || 0) * 0.5); c.translate(-cx, -cy); c.lineJoin = 'round'; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const r0 = rim(i), r1 = rim(i + 1), a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
      c.beginPath(); c.moveTo(r0[0], r0[1]); c.quadraticCurveTo(cx + Math.cos(a0) * Rw * 0.98, cy + Math.sin(a0) * Rh * 1.25 + wob(i), cx + Math.cos((a0 + a1) / 2) * Rw * 0.2, cy - Rh + wob(i + 3));
      c.quadraticCurveTo(cx + Math.cos(a1) * Rw * 0.98, cy + Math.sin(a1) * Rh * 1.25 + wob(i + 1), r1[0], r1[1]); c.quadraticCurveTo((r0[0] + r1[0]) / 2, r0[1] - 16 * k, r0[0], r0[1]); c.closePath();
      c.fillStyle = i % 2 ? '#fff8e6' : '#d8453a'; c.fill(); c.lineWidth = 3; c.stroke(); }
    c.restore();
  };
  P.drawShow = function (c) {
    const E = this, t = E.clock, M = E.M, T = E.T;
    // the library joins in: windows in party colours, light out of the door, coloured light on the lawn, then one white spot on Mom
    if (t > M.go && t < M.brk) { const k = Math.floor(T.bt(t) / 2); c.save(); c.globalAlpha = 0.5 * seg(t, M.go, M.go + 0.3); L.windows.forEach(([cx, top, bot, w], i) => { c.fillStyle = CRAY[(i + k) % 6]; c.beginPath(); c.moveTo(cx - w / 2, bot); c.lineTo(cx - w / 2, top + w / 2); c.arc(cx, top + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, bot); c.closePath(); c.fill(); }); c.restore(); }
    const da = Math.min(seg(t, M.door - 0.08, M.door + 0.08), 1 - seg(t, M.door + 0.9, M.door + 1.5));
    if (da > 0) { const [dx, dy, dw, dh] = L.door, g = c.createRadialGradient(dx + dw / 2, dy + dh / 2, 10, dx + dw / 2, dy + dh / 2, 260); c.save(); c.globalAlpha = da; c.fillStyle = '#fff6cf'; c.fillRect(dx, dy, dw, dh); g.addColorStop(0, 'rgba(255,240,180,0.75)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.fillRect(dx - 260, dy - 220, dw + 520, dh + 440); c.restore(); }
    const pool = (x, y, r, col, a) => { const g = c.createRadialGradient(0, 0, 8, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.save(); c.translate(x, y); c.scale(1, 0.34); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); c.fillStyle = `rgba(${col},${a * 0.16})`; c.beginPath(); c.moveTo(L.cupola[0], L.cupola[1] + 40); c.lineTo(x - r * 0.7, y); c.lineTo(x + r * 0.7, y); c.closePath(); c.fill(); };
    const pa = Math.min(seg(t, M.go, M.go + 0.4), 1 - seg(t, M.brk - 0.2, M.brk + 0.3)), sa = seg(t, M.brk, M.brk + 0.6);
    c.save(); c.globalCompositeOperation = 'lighter';
    if (pa > 0) ['255,140,90', '110,190,255', '255,226,120'].forEach((col, k) => pool(800 + 430 * Math.sin(t * 0.9 + k * 2.1), 1130 + 36 * Math.sin(t * 1.3 + k), 230, col, 0.26 * pa));
    if (sa > 0) pool(800, 1150, 250, '255,244,214', 0.34 * sa);
    c.restore();
    E.drawSeason(c, t);
    const cast = [E.drummer, E.kit, E.guitar, E.bass, E.singer, E.cupBench, E.momS, E.kiki, E.mattS, E.carlosS, E.cupS, E.tux, E.floofy, E.spidey, E.micA];
    cast.slice().sort((a, b) => a.zz - b.zz).forEach((a) => { if (a === E.spidey && a.ride !== undefined) E.drawRocket(c, a); E.drawActor(c, a); if (a === E.spidey && a.chute > 0) E.drawChute(c, a); });
  };

  // ---- one frame
  P.frame = function (now) {
    const E = this; if (!E.ready) return;
    const c = E.cx;
    let t = now / 1000 - E.t0;
    if (E.mode === 'show' && E.audio) {   // the show follows the song's clock, then the wall clock once the song has ended (the last firework outlasts it)
      const au = E.audio, ct = au.currentTime || 0;
      if (!au.fake && (au.ended || ct >= E.M.end - 0.08)) { if (E.tail0 === undefined) E.tail0 = now / 1000 - ct; t = Math.max(ct, now / 1000 - E.tail0); } else { t = ct; E.tail0 = undefined; }
    }
    // drawn on the beat, like hand animation: poses change 8 times a second while something is happening and are held for two drawings (4 a second) when all is calm
    const tc = t, R0 = E.react || {}, busy = E.mode === 'show' || E.intro || E.beardFly || E.beardDrop || t < 7.8 || Object.keys(R0).some((k) => R0[k]), fps = busy ? 16 : 8;
    t = Math.floor(tc * fps + 1e-6) / fps;
    const dt = Math.min(0.26, Math.max(0, t - (E.lastT === undefined ? t : E.lastT))); E.lastT = t; E.clock = t; E.beat = Math.floor(tc * 8); E.t8 = Math.floor(tc * 16) / 16;
    const ys = E.ys = (E.mode === 'landing' && E.cycle && E.seasImg) ? E.yearState(tc) : null; if (ys) E.applyYear(ys, 0.016); else if (E.mode !== 'landing') { E.rain = 0; E.sleepy = false; E.snowy = E.season === 'winter' ? 1 : 0; }
    if (E.mode === 'landing') { const one = { winter: 0, spring: 0, summer: 0, fall: 0 }; one[E.season || 'fall'] = 1; SFX.ambient({ vol: E.intro ? 0.45 : 0.9, t: tc, night: (E.night || 0) / 0.78, rain: E.rain || 0, w: ys ? ys.w : one }); } else SFX.ambient(null);
    if (E.mode === 'landing') E.updateLanding(t, dt); else E.updateShow(t, dt);
    E.stepCam();
    const v = E.v, k = E.dpr * v.s; c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k);
    const zoom = E.mode === 'show' && E.cam > 1;
    if (zoom) { c.save(); c.translate(W / 2, H * 0.8); c.scale(E.cam, E.cam); c.translate(-W / 2, -H * 0.8); }
    const b3 = Math.floor(E.beat / 3), jx = Math.sin(b3 * 12.9) * 0.9, jy = Math.cos(b3 * 7.3) * 0.9; c.save();
    const SA = ys && E.seasImg[ys.a], SB = ys && ys.blend > 0.004 && E.seasImg[ys.b];
    if (SA) { c.drawImage(SA.ext, WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0); c.drawImage(SA.bg, 0, 0); if (SB) { c.globalAlpha = ys.blend; c.drawImage(SB.ext, WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0); c.drawImage(SB.bg, 0, 0); c.globalAlpha = 1; } }
    else { if (E.ext) c.drawImage(E.ext, WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0); c.drawImage(E.bg, 0, 0); }
    c.restore();
    E.drawNight(c);
    if (ys) { E.drawSky(c, ys, t); E.drawShadows(c, ys); E.drawWeather(c, ys, t); }
    if (E.mode === 'landing') E.drawLanding(c); else E.drawShow(c);
    E.drawFx(c); E.drawSnow(c, t, dt); E.drawRain(c, t);
    if (E.mode === 'landing') E.drawButtons(c, t);
    if (zoom) c.restore();
  };
  P.snap = function () { const E = this, cv = E.make(E.cv.width, E.cv.height), keep = [E.cx, E.tvVideo]; try { E.cx = cv.getContext('2d'); E.tvVideo = null; E.frame(performance.now()); return cv.toDataURL('image/jpeg', 0.82); } catch (e) { return null; } finally { E.cx = keep[0]; E.tvVideo = keep[1]; } };
  // after the show: everybody walks back to their places while the confetti comes down
  P.afterShow = function () { const E = this; E.walkIn = true; E.confetti = []; for (let i = 0; i < 150; i++) E.confetti.push({ x: 100 + Math.random() * 1400, y: -200 - Math.random() * 900, vy: 150 + Math.random() * 120, ph: Math.random() * 6, col: CRAY[i % CRAY.length], gy: 1000 + Math.random() * 220, rest: 0 }); };
  P.run = function () { const E = this; if (E.running) return; E.running = true; const loop = (n) => { if (!E.running) return; if (E.camAnim || n - (E.lastDraw || 0) >= (E.mode === 'show' ? 15.5 : 20.5)) { E.lastDraw = n; E.frame(n); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); };
  P.stop = function () { this.running = false; SFX.ambient(null); };
  G.Scene = Scene;
})(typeof window !== 'undefined' ? window : globalThis);
