// The street, a piece at a time. The game's builder makes each 24 m piece from the real map in a millisecond or two,
// so the first street is there the moment the page is: nothing to download. Pieces ahead are built one per frame while
// she walks and are born inside the distance haze, so nothing is ever seen arriving. Pieces far behind are let go.
import * as THREE from 'three/webgpu';
import { Street, DashLibrary, FLOOR, CH } from '../game/engine.js';
import { toGeometry, place } from './geo.js';
import { paintSigns } from './signs.js';
import { makeWorldMaterial, makeDecalMaterial, makeSunPatchMaterial, makeGlowMaterial, look } from './materials.js';

const WHITE = new THREE.Color(1, 1, 1), HEAD = new THREE.Matrix4();

export class StreetView {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    this.sheet = new THREE.CanvasTexture(document.createElement('canvas')); this.sheet.flipY = false; this.sheet.colorSpace = THREE.SRGBColorSpace; this.sheet.generateMipmaps = true; this.sheet.minFilter = THREE.LinearMipmapLinearFilter; this.sheet.anisotropy = 4;
    this.mat = makeWorldMaterial(this.sheet); this.groundMat = makeWorldMaterial(this.sheet, { open: true }); this.decal = makeDecalMaterial(); this.sunMat = makeSunPatchMaterial(); this.glowMat = makeGlowMaterial();
    this.chunks = new Map(); this.street = null; this.pending = [];
    // the small moving things, as shapes ready to be placed
    const P = Street.props(); this.geo = {}; for (const k of Object.keys(P)) this.geo[k] = toGeometry(P[k]);
    this.pool = {}; this.used = {};
    this.ground = this.mesh(this.geo.ground, this.groundMat, false, true); this.ground.frustumCulled = false; this.group.add(this.ground);
  }
  mesh(geo, mat, cast, receive) { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.castShadow = cast; m.receiveShadow = receive; m.userData.tint = WHITE; m.userData.alpha = 1; m.userData.fade = 1; return m; }
  setGame(game) {
    if (this.street && this.street.path === game.path) return;
    for (const k of [...this.chunks.keys()]) this.drop(k);
    this.inside = !!game.path.leg.inside; this.street = this.inside ? new DashLibrary(game.path) : new Street(game.path);   // a room of the library is built whole
    this.pending.length = 0;
    this.sheet.image = paintSigns(this.street.signs, Street.SHEET); this.sheet.needsUpdate = true;
    this.started = false;
    // the railroad cut under this street's bridge, if it has one
    if (this.cutMesh) { this.group.remove(this.cutMesh); this.cutMesh.geometry.dispose(); this.cutMesh = null; }
    const T = this.street.trench; look.cutHalf.value = 0;
    if (T) { const ta = this.street.path.at((T[0] + T[1]) / 2); look.cut.value.set(ta.x, ta.z, ta.tx, ta.tz); look.cutHalf.value = (T[1] - T[0]) / 2; look.cutTop.value = FLOOR + 0.2;
      this.cutMesh = this.mesh(toGeometry(this.street.trenchGeo()), this.mat, false, true); this.cutMesh.frustumCulled = false; this.cutMesh.matrixWorldNeedsUpdate = true; this.group.add(this.cutMesh); }
  }
  drop(k) { const ch = this.chunks.get(k); for (const m of [ch.base, ch.low]) if (m) { this.group.remove(m); m.geometry.dispose(); } if (this.onDrop) this.onDrop(ch); this.chunks.delete(k); }
  /* One piece of street, in two parts: the ground and everything built on it, and (separately) its simple trees,
     so that detailed trees can later dissolve in over exactly those and nothing else changes. */
  build(c) {
    const st = this.street, isTree = (it) => it.type === 'pine' || it.type === 'bare';
    const view = (items) => { const v = Object.create(st); v.items = items; return v; };
    const base = this.mesh(toGeometry(view(st.items.filter((it) => !isTree(it))).build(c)), this.groundMat, true, true); base.matrixWorldNeedsUpdate = true; this.group.add(base);
    const ch = { c, base, low: null, trees: treesOf(st, c), fade: 1, hero: null, centre: null }, a = st.path.at(st.path.s0 + c * CH + CH / 2); ch.centre = [a.x, a.z];
    if (ch.trees.length) this.pending.push(() => {
      if (this.chunks.get(c) !== ch) return;
      const bare = view([]).build(c), wood = view(st.items.filter(isTree)).build(c), n = bare.pos.length / 3, extra = wood.pos.length / 3 - n; let p = 0;
      while (p < n && bare.pos[p * 3] === wood.pos[p * 3] && bare.pos[p * 3 + 1] === wood.pos[p * 3 + 1] && bare.pos[p * 3 + 2] === wood.pos[p * 3 + 2]) p++;
      const o = { pos: wood.pos.slice(p * 3, (p + extra) * 3), nor: wood.nor.slice(p * 3, (p + extra) * 3), col: wood.col.slice(p * 3, (p + extra) * 3), gl: wood.gl.slice(p, p + extra), idx: [] };
      for (let i = 0; i < wood.idx.length; i += 3) { const k = wood.idx[i]; if (k >= p && k < p + extra) o.idx.push(k - p, wood.idx[i + 1] - p, wood.idx[i + 2] - p); }
      ch.low = this.mesh(toGeometry(o), this.mat, true, true); ch.low.matrixWorldNeedsUpdate = true; ch.low.userData.fade = ch.fade; ch.low.visible = ch.fade > 0.01; this.group.add(ch.low);
    });
    this.chunks.set(c, ch);
  }
  /* keep the pieces near her built: all of them at the start, then at most one new piece a frame */
  stream(s, ahead) {
    if (this.street.whole) { if (!this.chunks.has(0)) this.build(0); while (this.pending.length) this.pending.shift()(); this.started = true; return; }
    const st = this.street, cur = Math.floor((s - st.path.s0) / CH), lo = Math.max(0, cur - 2), hi = Math.min(st.nCh - 1, cur + ahead);
    const first = !this.started; let built = false;
    for (let c = Math.max(0, cur - 1); c <= hi; c++) if (!this.chunks.has(c)) { this.build(c); built = true; if (this.started) break; }
    if (this.started && !built && !this.chunks.has(lo) && lo < cur) this.build(lo);
    for (const k of [...this.chunks.keys()]) if (k < lo - 1 || k > hi + 1) this.drop(k);
    if (this.pending.length) { if (first) { while (this.pending.length) this.pending.shift()(); } else this.pending.shift()(); }
    this.started = true;
  }
  /* one of a kind of thing, placed for this frame */
  put(kind, x, y, z, yaw, roll, sc, tint, mat, alpha) {
    const list = this.pool[kind] || (this.pool[kind] = []), n = this.used[kind] || 0; let m = list[n];
    if (!m) { const decal = mat === this.decal || mat === this.sunMat || mat === this.glowMat; m = this.mesh(this.geo[kind], mat || this.mat, !decal, !decal); if (decal) m.renderOrder = 2; m.frustumCulled = false; list.push(m); this.group.add(m); }
    this.used[kind] = n + 1; m.visible = true; place(m.matrix, x, y, z, yaw, roll, sc); m.matrixWorldNeedsUpdate = true;
    m.userData.tint = tint || WHITE; m.userData.alpha = alpha === undefined ? 1 : alpha; return m;
  }
  /* everything on the street this frame, read straight from the game */
  update(G, t, ahead) {
    const C = G.cat, path = G.path, self = this; this.stream(C.s, ahead);
    for (const k of Object.keys(this.pool)) { const list = this.pool[k]; for (let i = 0; i < list.length; i++) list[i].visible = false; this.used[k] = 0; }
    this.ground.visible = !this.inside;
    (this.street.doors || []).forEach(function (d) { let op = 1 - Math.min(1, Math.max(0, (Math.hypot(C.pos[0] - d.x, C.pos[2] - d.z) - 2.6) / 3.4)); op = op * op * (3 - 2 * op); [-1, 1].forEach(function (sd) { self.put('gdoor', d.x + sd * (0.86 + op * 1.75) * Math.cos(d.yaw), FLOOR, d.z - sd * (0.86 + op * 1.75) * Math.sin(d.yaw), d.yaw); }); });   // the back doors slide open as she comes
    place(this.ground.matrix, Math.round(C.pos[0] / 8) * 8, FLOOR - 0.002, Math.round(C.pos[2] / 8) * 8, 0); this.ground.matrixWorldNeedsUpdate = true;
    G.ridges.forEach(function (rs) { if (Math.abs(rs - C.s) > 70) return; const a = path.at(rs); self.put('ridge', a.x, FLOOR, a.z, Math.atan2(a.tx, a.tz)); });
    const kids = G.geese.kind === 'kids';
    if (kids) {
      G.geese.list.forEach(function (g) { const wad = Math.sin(g.walk * 9 + g.i) * 0.09 * Math.min(1, G.geese.v * 2), y = FLOOR + Math.abs(Math.sin(g.walk * 9 + g.i)) * 0.04 + Math.max(0, Math.sin((0.6 - g.honk) / 0.6 * Math.PI)) * (g.honk > 0 ? 0.12 : 0); self.put('kid', g.x, y, g.z, g.yaw, wad, 1, tintOf(g.tint)); });
      const gd = G.geese, ga = path.at(gd.s + 1.6), gs = gd.dir > 0 ? -1 : 1, gxz = path.xz(gd.s + 1.6, gs * 3.65); this.put('guard', gxz[0], FLOOR, gxz[1], Math.atan2(-gs * ga.tz, gs * ga.tx), 0);
    } else G.geese.list.forEach(function (g) {
      const wad = Math.sin(g.walk * 9 + g.i) * 0.13 * Math.min(1, G.geese.v * 2), up = Math.min(1, g.y / 0.5), sc = 1 + (g.honk > 0 ? 0.10 * Math.sin((0.6 - g.honk) / 0.6 * Math.PI) : 0), y = FLOOR + g.y + Math.abs(Math.sin(g.walk * 9 + g.i)) * 0.03;
      self.put('goose', g.x, y, g.z, g.yaw, wad * (1 - up), sc); const fl = up > 0.02 || g.honk > 0 ? 0.9 * Math.sin(t * 22 + g.i) * Math.max(up, 0.5) : -1.2;
      if (fl > -1.1) { self.put('wing', g.x, y + 0.44, g.z, g.yaw, fl); self.put('wing', g.x, y + 0.44, g.z, g.yaw + Math.PI, fl); }
    });
    const V = G.plow; if (V) {
      this.put(V.kind === 'fire' ? 'fire' : 'plow', V.x, FLOOR + 0.012 * Math.sin(t * 31), V.z, V.yaw);
      if (V.kind === 'fire') { const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw); [-0.55, 0.55].forEach(function (lx, i) { const on = Math.sin(t * 9 + i * Math.PI) > 0; self.put('beacon', V.x + lx * cy + 1.55 * sy, FLOOR + 2.12, V.z - lx * sy + 1.55 * cy, V.yaw, 0, 1, on ? RED_ON : RED_OFF); }); }
    }
    if (G.box.kind === 'box') this.put('box', G.box.x, FLOOR, G.box.z, G.box.yaw);
    const PG = G.pigeons; if (PG && !PG.gone) { const pa = path.at(PG.s), fy = Math.atan2(pa.tx, pa.tz); PG.list.forEach(function (b) {
      const fl = b.flap && b.y > 0.01, yaw = fl ? fy : b.yaw, y = FLOOR + b.y + (fl ? 0 : Math.max(0, Math.sin(b.peck * 2.6 + b.i)) * 0.025); self.put('pigeon', b.x, y, b.z, yaw, fl ? 0 : Math.sin(b.peck * 1.3 + b.i) * 0.08, 1.4);
      if (fl) { const w = 0.9 * Math.sin(t * 34 + b.i * 1.7); self.put('pwing', b.x, y + 0.24, b.z, yaw, w, 1.4); self.put('pwing', b.x, y + 0.24, b.z, yaw + Math.PI, w, 1.4); } }); }
    // the friends who tag along: the goose is drawn here, the cats are drawn like Mitzy (main.js); Floofy's fry rides on her head
    (G.friends || []).forEach(function (f) {
      if (f.far) return;
      if (f.kind === 'goose') { const wad = Math.sin(f.walk * 9) * 0.13 * Math.min(1, (f.v || 0) * 0.8) * (1 - Math.min(1, f.flap || 0)), gy = FLOOR + f.y + Math.abs(Math.sin(f.walk * 9)) * 0.03 * Math.min(1, (f.v || 0)); self.put('goose', f.x, gy, f.z, f.yaw, wad);
        const gf = (f.flap || 0) > 0.02 ? 0.9 * Math.sin(t * 22) * Math.max(f.flap, 0.5) : -1.2; if (gf > -1.1) { self.put('wing', f.x, gy + 0.44, f.z, f.yaw, gf); self.put('wing', f.x, gy + 0.44, f.z, f.yaw + Math.PI, gf); } }
      else if (f.fry > 0.01 && f.cat && f.cat.headM && self.geo.fry) { const m = self.put('fry', 0.075, 0.69, 0.862, 0, -0.35, f.fry); m.matrix.premultiply(HEAD.fromArray(f.cat.headM)); }
    });
    // the tape: on the step at 33 Balmoral until she finds it, then in her mouth (beside her paws while she naps), then set down at Mom's door
    const TP = G.tape; if (TP && self.geo.vhs) {
      if (TP === 'mouth' && C.headM && C.napW < 0.3) { const m = self.put('vhs', 0, 0.665, 0.95, 0, 0, 0.82); m.matrix.premultiply(HEAD.fromArray(C.headM)); }
      else if (TP === 'mouth') self.put('vhs', C.pos[0] + Math.sin(C.yaw) * 0.62, FLOOR + 0.002, C.pos[2] + Math.cos(C.yaw) * 0.62, C.yaw + 1.2, 0, 1);
      else if (G.tapeGround && Math.abs(G.L - C.s) < 60) { const tg = G.tapeGround; self.put('vhs', tg.x, FLOOR + 0.004, tg.z, tg.yaw, 0, 1.15);
        if (TP === 'ground') { const pul = 0.5 + 0.5 * Math.sin(t * 4); self.put('glow', tg.x, FLOOR + 0.006, tg.z, 0, 0, 1.3 + 0.4 * pul, WHITE, self.glowMat, 0.45 + 0.4 * pul); } } }
    const TR = G.train; if (TR && TR.on && G.trainAt) { const ta = G.trainAt, ty = Math.atan2(ta.tz, -ta.tx); for (let ci = 0; ci < 4; ci++) { const u = TR.pos - ci * 6.15; if (u < -75 || u > 75) continue; this.put('train', ta.x + ta.tz * u, FLOOR - 2.95 + 0.01 * Math.sin(t * 23 + ci), ta.z - ta.tx * u, ty); } }
    // trouble and rides: the kids who chase her, giant snowballs and the lumps they burst into, the pickup and the bus
    const CHS = G.chase; if (CHS) CHS.kids.forEach(function (k) { const wad = Math.sin(k.walk * 9 + k.i) * 0.09 * Math.min(1, k.v / 2), y = FLOOR + Math.abs(Math.sin(k.walk * 9 + k.i)) * 0.05 * Math.min(1, k.v / 2) - 0.2 * (k.crouch || 0); self.put('kid', k.x, y, k.z, k.yaw, wad, 1, tintOf(k.tint)); });
    (G.balls || []).forEach(function (b) { const a = path.at(b.s); self.put('snowball', b.x, FLOOR + b.r * 0.96, b.z, Math.atan2(a.tx, a.tz), -b.dir * b.a, b.held ? Math.min(0.62, b.r * 0.8) : b.r); });
    (G.puffs || []).forEach(function (q) { const k = 1 - q.t / q.T; if (k > 0.02) self.put('snowball', q.x, q.y, q.z, q.t * 3, q.t * 2, q.r * k); });
    const CR = G.car; if (CR) { this.put(CR.kind, CR.x, FLOOR + 0.012 * Math.sin(t * 27) * Math.min(1, CR.v), CR.z, CR.yaw);
      if (CR.phase === 'wait') { const sp = G.seat(CR), pul = 0.5 + 0.5 * Math.sin(t * 5); this.put('glow', sp[0], sp[1] + 0.02, sp[2], CR.yaw, 0, 1.2 + 0.35 * pul, WHITE, this.glowMat, 0.55 + 0.4 * pul); } }   // where she hops on
    // marks on the snow
    G.prints.forEach(function (pr) { const a = Math.max(0, 1 - (G.t - pr.t) / 16) * 0.55; if (a < 0.02) return; self.put('paw', pr.x, FLOOR + 0.006, pr.z, pr.yaw, 0, 1.25, PRINT, self.decal, a); });
    if (G.hintW > 0.01) G.hints().forEach(function (q, i) { const a = G.hintW * (0.45 + 0.45 * Math.sin(t * 3.2 - i * 0.75)); if (a < 0.02) return; self.put('paw', q[0], FLOOR + 0.007, q[1], q[2], 0, 2.3, HINT, self.decal, Math.min(1, a)); });
    if (G.box.kind === 'sun' && !G.box.done && Math.abs(G.box.s - C.s) < 60) this.put('sun', G.box.x, FLOOR + 0.009, G.box.z, 0.3, 0, 1, WHITE, this.sunMat);
    if (G.finger && G.state === 'play') this.put('ring', G.finger[0], FLOOR + 0.008, G.finger[1], 0, 0, 1.25 + 0.14 * Math.sin(t * 7), RING, this.decal, 0.9);
  }
}
const RED_ON = new THREE.Color(1.0, 0.12, 0.08), RED_OFF = new THREE.Color(0.35, 0.05, 0.05), PRINT = new THREE.Color(0.36, 0.44, 0.60), HINT = new THREE.Color(0.86, 0.52, 0.10), RING = new THREE.Color(1.0, 0.79, 0.35);
const tints = new Map();
function tintOf(a) { const k = a.join(','); let c = tints.get(k); if (!c) { c = new THREE.Color(a[0], a[1], a[2]); tints.set(k, c); } return c; }

/* The trees of one piece of street, worked out the way the game's builder works them out (same seeds, same order of draws),
   so a detailed tree stands exactly where the simple one stood, as tall and as wide. */
function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function treesOf(st, c) {
  const path = st.path, s0 = path.s0 + c * CH, out = [];
  st.items.forEach((it) => {
    if (it.s < s0 || it.s >= s0 + CH || (it.type !== 'pine' && it.type !== 'bare')) return; const xz = path.xz(it.s, it.d), R = rng(it.seed || 1);
    if (it.type === 'pine') { const h = it.size * (2.6 + R() * 1.6), r = it.size * (0.85 + R() * 0.35); R(); out.push({ kind: 'pine', x: xz[0], z: xz[1], yaw: R() * Math.PI * 2, h, r, seed: it.seed || 1 }); }
    else { const h = it.size * (2.2 + R() * 1.2); for (let k = 0; k < 15; k++) R(); out.push({ kind: 'maple', x: xz[0], z: xz[1], yaw: R() * Math.PI * 2, h, r: h * 0.36, seed: it.seed || 1 }); }
  });
  return out;
}
