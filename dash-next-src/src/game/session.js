// The walk itself: the game's rules (untouched), the saved place, and the one-finger controls.
// Hold: she goes to your finger, faster the further it is from her. Flick up: jump. Flick sideways: hop aside. Tap her: a backflip.
import * as THREE from 'three/webgpu';
import { Dash, Rig, Route, FLOOR } from './engine.js';

const KEY = new URLSearchParams(location.search).get('save') || 'mitzy-dash-1', TAUGHT = 'mitzy-dash-taught';
const now = () => performance.now() / 1000;

export class Session {
  constructor(meta, canvas, camera) {
    this.rig = new Rig(meta.rig); this.canvas = canvas; this.camera = camera; this.touches = {}; this.order = []; this.down = false; this.gest = { flick: null, tapCat: false };
    this.firstTouch = false; this.saveT = 0; this.seen = {}; this.lesson = null; this.slowT = 0; this.tsK = 1; this.ghost = null; this.on = { place() { }, tip() { }, arrive() { }, stairs() { } };
    try { this.taught = JSON.parse(localStorage.getItem(TAUGHT) || '{}') || {}; } catch (e) { this.taught = {}; }
    const sv = this.load(); this.newGame(sv, this.legOf(sv));
    addEventListener('pagehide', () => this.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    this.listen();
  }
  load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s) return null; if (s.v === 1) { s.v = 2; s.leg = 1; } return s.v === 2 ? s : null; } catch (e) { return null; } }
  save() { if (!this.game) return; try { localStorage.setItem(KEY, JSON.stringify(this.game.snapshot())); } catch (e) { } }
  legOf(s) { const i = Route.tripOf((s && s.leg) || 1); return i < 0 ? 0 : i; }   /* the save names the street or room by its id */
  newGame(sv, which) { this.game = new Dash(this.rig, sv, which); this.seen = {}; const G = this.game; G.path.leg.stops.forEach((st) => { if (G.path.sAt(st.m) <= G.cat.s + 2) this.seen[st.name] = 1; }); this.firstTouch = false; this.order = []; this.touches = {}; this.stairsT = 0; }
  get hasNext() { return this.game.which + 1 < Route.TRIP.length; }
  nextLeg() { const G = this.game; this.newGame(G.partyList ? { friends: G.partyList() } : null, this.hasNext ? G.which + 1 : G.which); /* her friends walk on with her */ this.save(); }
  /* how far along she is, for the map */
  progress() { const s = this.game.snapshot(), L = s.L || 317, tr = this.legOf(s), inside = !!Route.TRIP[tr].inside; return { leg: Route.roadOf(tr), trip: tr, inside, frac: inside ? 1 : Math.min(1, (s.best || 0) / L), at: inside ? 1 : Math.min(1, (s.s || 0) / L), done: !!s.done, last: tr === Route.TRIP.length - 1, started: tr > 0 || (s.best || 0) > 3 }; }
  /* through a stair door: the next room, and she comes in awake at the foot of the stairs */
  downStairs() { const G = this.game; this.newGame({ friends: G.partyList(), enter: true }, G.which + 1); this.save(); }
  restart() { try { localStorage.removeItem(KEY); } catch (e) { } this.newGame(null, 0); }
  teach(key, text) { if (this.taught[key] || this.lesson) return; this.taught[key] = 1; try { localStorage.setItem(TAUGHT, JSON.stringify(this.taught)); } catch (e) { } this.lesson = { text, left: 5 }; }

  /* where a point in the world lands on the screen (fractions of its width and height), or null if behind the lens */
  project(p) { const v = V.set(p[0], p[1], p[2]).project(this.camera); return v.z > 1 || v.z < -1 ? null : [(v.x + 1) / 2, (1 - v.y) / 2]; }
  /* the point on the ground under a place on the screen, or null if that place is sky */
  floorAt(fx, fy) {
    const cam = this.camera, o = cam.position, d = V.set(fx * 2 - 1, 1 - fy * 2, 0.5).unproject(cam).sub(o), fwd = cam.getWorldDirection(W), k0 = d.dot(fwd); d.multiplyScalar(1 / k0);
    if (d.y > -0.04) return null; const k = (FLOOR - o.y) / d.y; return [o.x + d.x * k, o.z + d.z * k];
  }
  listen() {
    const cv = this.canvas, T = this.touches, self = this;
    cv.addEventListener('pointerdown', (e) => { self.down = true; self.firstTouch = true; self.touches[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: now(), quick: false }; self.order.push(e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => { const t = self.touches[e.pointerId]; if (!t) return; t.x = e.clientX; t.y = e.clientY; if (now() - t.t0 < 0.22 && Math.hypot(t.x - t.x0, t.y - t.y0) > 22) t.quick = true; });
    const up = (e) => {
      const t = self.touches[e.pointerId]; if (!t) return; delete self.touches[e.pointerId]; self.order = self.order.filter((i) => i !== e.pointerId);
      const dt = now() - t.t0, dx = e.clientX - t.x0, dy = e.clientY - t.y0, dist = Math.hypot(dx, dy), unit = Math.min(innerWidth, innerHeight);
      if (dt < 0.4 && dist > Math.max(28, unit * 0.045)) self.gest.flick = Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'up' : null);
      else if (dt < 0.32 && dist < 20 && self.game) { const C = self.game.cat, q = self.project([C.pos[0], C.pos[1] + 0.4, C.pos[2]]); if (q && Math.hypot((q[0] - e.clientX / innerWidth) * innerWidth, (q[1] - e.clientY / innerHeight) * innerHeight) < unit * 0.13) self.gest.tapCat = true; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /* one step of the game, and the words that go with it */
  step(dt, aspect) {
    const G = this.game, gest = this.gest; let f = null, reach = null;
    if (this.order.length && this.aimed) {
      const p = this.touches[this.order[this.order.length - 1]], unit = Math.min(innerWidth, innerHeight);
      if (!p.quick && now() - p.t0 > 0.13) { f = G.steer(p, this.floorAt(p.x / innerWidth, p.y / innerHeight), unit); const cq = this.project([G.cat.pos[0], G.cat.pos[1] + 0.3, G.cat.pos[2]]); if (cq) reach = Math.hypot((cq[0] - p.x / innerWidth) * innerWidth, (cq[1] - p.y / innerHeight) * innerHeight) / unit; }
    }
    if (this.slowT > 0) this.slowT -= dt; this.tsK += ((this.slowT > 0 ? 0.3 : 1) - this.tsK) * Math.min(1, dt * 7); const gdt = dt * this.tsK;   // a lesson slows time for a moment
    G.step(gdt, { finger: f, reach, down: this.down, flick: gest.flick, tapCat: gest.tapCat }); this.down = false; gest.flick = null; gest.tapCat = false;
    const cam = G.camera(gdt, aspect); this.aimed = true;
    // the first time something new happens: time slows, a line says what to do, and a ghost finger shows it
    if (G.cue) { const cu = G.cue; G.cue = null; if (!this.taught[cu.key] && !this.lesson) { this.teach(cu.key, cu.text); this.slowT = 1.5; this.ghost = { kind: cu.ghost, left: 3.2 }; } }
    if (this.ghost) { this.ghost.left -= dt; if (this.ghost.left <= 0) this.ghost = null; }
    const C = G.cat, st = G.state, leg = G.path.leg;
    leg.stops.forEach((sp) => { if (!this.seen[sp.name] && sp.m > 0 && sp.m < leg.metres && C.s >= G.path.sAt(sp.m) - 1.5) { this.seen[sp.name] = 1; this.on.place(sp.name, '', 4); } });
    if (G.atStairs && !this.stairsT) { this.stairsT = 1; this.on.stairs(); }
    if (st === 'arrive' && G.sat && !this.seen.__end) { this.seen.__end = 1; this.save(); this.on.arrive(leg.end.name, this.hasNext ? leg.end.next : null); }
    let tip = '';
    if (st === 'box' && G.box.phase === 'in' && G.box.t > 2.2) tip = 'Touch anywhere to call Mitzy out of the box';
    else if (st === 'nap') tip = this.firstTouch ? '' : (C.s < 3 ? 'Hold your finger on the road. Mitzy goes to it' : 'Touch the road to wake Mitzy');
    else if (st === 'play' && G.hintW > 0.5) tip = 'Hold your finger on the road ahead. Follow the paw prints';
    else if (this.lesson && st === 'play') { tip = this.lesson.text; this.lesson.left -= dt; if (this.lesson.left <= 0) this.lesson = null; }
    this.on.tip(tip);
    if (st === 'play' && !C.air) { const gone = C.s - (G.startS || 0); if (gone > 10) this.teach('run', 'Put your finger far up the road and Mitzy runs'); if (gone > 28) this.teach('flip', 'Tap Mitzy for a backflip'); if (gone > 45) this.teach('jump', 'Flick up to jump'); if (gone > 60) this.teach('dodge', 'Flick left or right to hop aside'); }
    this.saveT += dt; if (this.saveT > 2) { this.saveT = 0; this.save(); }
    return cam;
  }
}
const V = new THREE.Vector3(), W = new THREE.Vector3();
