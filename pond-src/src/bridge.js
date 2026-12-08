// The 2D scene keeps running everything (who is where, poses, lines, taps, the show, the seasons).
// This bridge takes its drawing apart each frame:
// 1. each figure (drawActor) goes onto its own paper card, stood up in 3D where its feet are;
// 2. what lies on the ground (the paper, the towel, the igloo, the rink...) goes onto one ground card;
// 3. what flies (the banner plane, birds, snow, rain, confetti bursts, butterflies) stays on the 2D canvas over the 3D.
// From Mom's spot (the home camera) the three layers line up with the old drawing exactly.
import * as THREE from 'three';
import { texture, uniform } from 'three/tsl';
import { F, PIN_H, depthOf, atDepth } from './geo.js';

const GROUND_Z = 7.6;
export const tint = uniform(new THREE.Color(1, 1, 1));   // night and dusk on the paper cards

export function makeBridge(E, scene3, opt) {
  const P = Object.getPrototypeOf(E), air = E.cx, B = { cards: new Map(), order: 0, frame: 0, home: 1, shown: [], dirty: false, maxPx: opt.cardPx || 640 };
  const camPos = new THREE.Vector3(0, PIN_H, 0);
  const geo = new THREE.PlaneGeometry(1, 1);
  const blobG = new THREE.CircleGeometry(1, 20); blobG.rotateX(-Math.PI / 2);
  const blobM = new THREE.MeshBasicNodeMaterial({ color: 0x16203a, transparent: true, opacity: 0.22, depthWrite: false });

  // ---- one paper card per figure
  function card(a) {
    let k = B.cards.get(a); if (k) return k;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const tn = texture(t), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, toneMapped: false, fog: false });
    m.colorNode = tn.rgb.mul(tint); m.opacityNode = tn.a;
    const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 2; const pivot = new THREE.Group(); pivot.add(mesh); scene3.add(pivot);
    const blob = new THREE.Mesh(blobG, blobM); blob.renderOrder = 1; scene3.add(blob);
    k = { a, cv, ctx: cv.getContext('2d'), tex: t, tn, mesh, pivot, blob, rect: [0, 0, 1], used: -1, gy: null }; mesh.userData.card = k; B.cards.set(a, k); return k;
  }
  // how far a figure reaches from its feet, measured once per rig and pose by drawing it small and reading the pixels
  const reach = {}, scratch = document.createElement('canvas'); scratch.width = 512; scratch.height = 512; const sg = scratch.getContext('2d', { willReadFrequently: true });
  function rigReach(a) {
    const key = a.rig + '|' + (a.pose || ''); if (reach[key]) return reach[key];
    const f = Object.assign({}, a, { x: 0, y: 0, ox: 0, oy: 0, s: 1, rot: 0, lean: 0, flip: 1, sx: 1, sy: 1, alpha: 1, vis: true, _ck: E.clock, _dx: 0, _dy: 0, _px: 0, _py: 0 });
    const S = 0.11; sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, 512, 512); sg.setTransform(S, 0, 0, S, 256, 400);
    try { P.drawActor.call(E, sg, f); } catch (e) { }
    const d = sg.getImageData(0, 0, 512, 512).data; let x0 = 512, y0 = 512, x1 = -1, y1 = -1;
    for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) if (d[(y * 512 + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const r = x1 < 0 ? 700 : Math.max(Math.hypot(x0 - 256, y0 - 400), Math.hypot(x1 - 256, y0 - 400), Math.hypot(x0 - 256, y1 - 400), Math.hypot(x1 - 256, y1 - 400)) / S + 20;
    // the box is kept too: cards are cut to what the figure can fill once turned or tipped
    return (reach[key] = { r });
  }
  function begin(k) {
    const a = k.a, X = a.x + (a.ox || 0), Y = a.y + (a.oy || 0), R = rigReach(a), big = (a.ride !== undefined || a.chute > 0) ? 2.3 : 1;
    const r = R.r * a.s * Math.max(Math.abs(a.sx || 1), Math.abs(a.sy || 1), 1) * 1.18 * big, x0 = X - r, y0 = Y - r, w = 2 * r, h = 2 * r;
    const res = Math.max(0.2, Math.min(B.res, B.maxPx / w)), cw = Math.max(64, Math.ceil(w * res / 32) * 32), ch = cw;
    if (k.cv.width !== cw || k.cv.height !== ch) { k.cv.width = cw; k.cv.height = ch; k.tex.dispose(); k.tex = new THREE.CanvasTexture(k.cv); k.tex.colorSpace = THREE.SRGBColorSpace; k.tex.generateMipmaps = false; k.tex.minFilter = THREE.LinearFilter; k.tn.value = k.tex; }
    const g = k.ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(cw / w, 0, 0, ch / h, -x0 * cw / w, -y0 * ch / h);
    k.rect = [x0, y0, w, h]; k.used = B.frame; k.order = B.order++;
    if (a.oy > -40 || k.gy === null) k.gy = Math.max(a.y, 690);   // a figure up in the air keeps the depth it took off from
    k.feet = [X, Y];
  }
  const route = (k, fn) => { const g = k.ctx; g.save(); try { fn(g); } finally { g.restore(); } };
  E.drawActor = function (c, a) {
    if (!B.on || c === air && B.airOnly) return P.drawActor.call(this, c, a);
    if (!a || !a.vis || a.alpha <= 0) return;
    const k = card(a); if (k.used !== B.frame) begin(k);
    route(k, (g) => P.drawActor.call(this, g, a));
  };
  // drawings that belong to a figure go on that figure's card
  // (the hat and Kiki's cookie face only when their owner is on a card this frame; the chute, rocket, hard hat and carried cat always)
  const owned = { drawHat: [() => E.mom, 0], drawKEat: [() => E.kiki, 0], drawChute: [(c, a) => a, 1], drawRocket: [(c, a) => a, 1], drawHardHat: [(c, a) => a, 1], drawCatCarry: [(c, k) => k && k.a, 1] };
  for (const [name, [who, own]] of Object.entries(owned)) { if (!P[name]) continue; E[name] = function (c, ...r) {
    if (!B.on) return P[name].call(this, c, ...r); const a = who(c, ...r); let k = a && B.cards.get(a);
    if (a && own && !k) k = card(a);
    if (k && (k.used === B.frame || own)) { if (k.used !== B.frame) begin(k); return route(k, (g) => P[name].call(this, g, ...r)); }
    return P[name].call(this, B.gctx, ...r); }; }
  // drawings that fly stay on the 2D canvas over the 3D
  for (const name of ['drawBanner', 'drawBirds', 'drawEp', 'drawBlizzard', 'drawBubbles', 'drawCards', 'drawGag']) { if (!P[name]) continue; E[name] = function (c, ...r) { return P[name].call(this, B.on ? air : c, ...r); }; }
  // the 3D draws its own sky, night, sun and shadows
  for (const name of ['drawNight', 'drawSky', 'drawShadows']) E[name] = function (c, ...r) { if (!B.on) return P[name].call(this, c, ...r); };
  // the landing and the show draw onto the ground card (and hand figures to their cards as above)
  for (const name of ['drawLanding', 'drawShow']) E[name] = function (c) { if (!B.on) return P[name].call(this, c); return P[name].call(this, B.gctx); };

  // ---- the ground card: one sheet a little way out in front of Mom, holding what the drawing puts on the ground
  const gcv = document.createElement('canvas'); gcv.width = gcv.height = 64; let gtex = new THREE.CanvasTexture(gcv); gtex.colorSpace = THREE.SRGBColorSpace; gtex.generateMipmaps = false;
  const gtn = texture(gtex), gm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); gm.colorNode = gtn.rgb.mul(tint); gm.opacityNode = gtn.a.mul(uniform(1).onRenderUpdate(() => B.groundA));
  const gmesh = new THREE.Mesh(geo, gm); gmesh.renderOrder = 1; gmesh.frustumCulled = false; scene3.add(gmesh); B.gctx = gcv.getContext('2d'); B.groundA = 1;
  // the 2D canvas no longer paints the old background; it is cleared each frame instead
  const di = air.drawImage.bind(air);
  air.drawImage = function (img, ...r) { if (B.on && (img === E.bg || img === E.ext || isSeason(img))) return; return di(img, ...r); };
  const isSeason = (img) => { const S = E.seasImg; if (!S) return false; for (const k in S) if (S[k] && (S[k].bg === img || S[k].ext === img)) return true; return false; };

  const frame0 = E.frame;
  E.frame = function (now) {
    if (!B.on) return frame0.call(this, now);
    if (this.cx !== air) { B.on = false; try { return frame0.call(this, now); } finally { B.on = true; } }   // a snapshot of the old flat picture
    const ck0 = E.clock; B.frame++; B.order = 0;
    const [vx, vy, vw, vh] = viewEff(); B.res = Math.min(2.2, E.v.s * E.dpr * (opt.cardRes || 1));
    // size the ground card to the view
    const gr = Math.min(1, 1200 / Math.max(vw, vh) / 1) * Math.min(1.5, E.v.s * E.dpr) * 0.9, gw = Math.ceil(vw * gr / 16) * 16, gh = Math.ceil(vh * gr / 16) * 16;
    if (gcv.width !== gw || gcv.height !== gh) { gcv.width = gw; gcv.height = gh; gtex.dispose(); gtex = new THREE.CanvasTexture(gcv); gtex.colorSpace = THREE.SRGBColorSpace; gtex.generateMipmaps = false; gtn.value = gtex; }
    const g = B.gctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, gw, gh); g.setTransform(gw / vw, 0, 0, gh / vh, -vx * gw / vw, -vy * gh / vh); B.grect = [vx, vy, vw, vh];
    air.setTransform(1, 0, 0, 1, 0, 0); air.clearRect(0, 0, air.canvas.width, air.canvas.height);
    try { frame0.call(this, now); } finally { }
    B.changed = E.clock !== ck0 || B.forceTex; B.forceTex = false;
    place();
  };
  // the view the 2D scene draws, with the show's zoom folded in
  function viewEff() { const v = E.v; let s = v.s, x = v.x, y = v.y; if (E.mode === 'show' && E.cam > 1) { const c = E.cam, CXw = 800, CYw = 960; s = v.s * c; x = CXw - (CXw - v.x) / c; y = CYw - (CYw - v.y) / c; } B.view = { s, x, y }; return [x, y, E.vw / s, E.vh / s]; }

  // ---- stand the cards up in 3D
  const tmp = new THREE.Vector3(), camW = new THREE.Vector3();
  function place() {
    const camObj = opt.camera; camObj.getWorldPosition(camW); const turn = 1 - B.home;
    for (const k of B.cards.values()) {
      const on = k.used === B.frame; k.pivot.visible = on; k.blob.visible = on; if (!on) continue;
      const [x0, y0, w, h] = k.rect, Z = depthOf(k.gy), [X, Y] = k.feet, f = 1 - k.order * 0.0015;
      const pv = atDepth(X, Y, Z); tmp.set(pv[0], pv[1], pv[2]).sub(camPos).multiplyScalar(f).add(camPos); k.pivot.position.copy(tmp); k.pivot.scale.setScalar(f);
      const m = Z / F; k.mesh.scale.set(w * m, h * m, 1); k.mesh.position.set((x0 + w / 2 - X) * m, -(y0 + h / 2 - Y) * m, 0);
      k.pivot.rotation.y = turn > 0 ? turn * Math.atan2(camW.x - tmp.x, camW.z - tmp.z) : 0;
      if (B.changed || k.fresh !== B.frame - 1) k.tex.needsUpdate = true; k.fresh = B.frame;
      // a soft shadow on the ground under the feet
      const gp = atDepth(X, k.gy, Z), up = Math.max(0, Math.min(1, (k.gy - Y) / 500)), rad = Math.max(0.2, Math.min(1.2, w * m * 0.16)) * (1 - up * 0.8);
      k.blob.position.set(gp[0], 0.03 + (opt.groundAt ? opt.groundAt(gp[0], gp[2]) : 0), gp[2]); k.blob.scale.set(rad, 1, rad * 0.45);
    }
    // the ground card sits on the plane GROUND_Z out, covering exactly the view
    const [vx, vy, vw, vh] = B.grect, c = atDepth(vx + vw / 2, vy + vh / 2, GROUND_Z), m = GROUND_Z / F;
    gmesh.position.set(c[0], c[1], c[2]); gmesh.scale.set(vw * m, vh * m, 1); gmesh.visible = B.groundA > 0.01;
    if (B.changed || !B.gup) { gtex.needsUpdate = true; B.gup = true; }
  }
  // a tap on a card, seen from anywhere: back to the point of the drawing it covers
  B.cardHit = (hit) => { const k = hit.object.userData.card; if (!k || !hit.uv) return null; const [x0, y0, w, h] = k.rect; return [x0 + hit.uv.x * w, y0 + (1 - hit.uv.y) * h]; };
  B.cardMeshes = () => [...B.cards.values()].filter((k) => k.used === B.frame).map((k) => k.mesh);
  B.on = true; B.forceTex = true;
  return B;
}
