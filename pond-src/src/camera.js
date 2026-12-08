// The camera.
// 1. Home: Mom's view. It frames exactly what the 2D scene frames (its view and the show's zoom), so the 2D bubbles and
//    sky drawn on top still line up, and every tap goes straight through to the 2D scene as before.
// 2. Look around: drag to turn about a point, pinch to come closer, or pick a place (Gate, Driveway, Lot, Beach, Dock).
//    The Mom button (or a double tap) glides back home.
// 3. The first visit opens with a drive in: Abbot St, through the gate, down the long driveway, round the lot,
//    down the road to the beach and into Mom's view. A tap skips it.
import * as THREE from 'three';
import { F, PIN_H, height, LOT, DRIVE, ROAD, GATE } from './geo.js';

const HOME_POS = new THREE.Vector3(0, PIN_H, 0);
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);
const groundY = (x, z) => height(x, z);

export const PLACES = {
  gate: { label: 'Gate', T: [GATE[0], 0, GATE[1]], yaw: -2.2, pitch: 0.32, d: 34 },
  drive: { label: 'Driveway', T: [DRIVE[20][0], 0, DRIVE[20][1]], yaw: -2.6, pitch: 0.55, d: 90 },
  lot: { label: 'Lot', T: [LOT.x, 0, LOT.z], yaw: 0.7, pitch: 0.62, d: 62 },
  beach: { label: 'Beach', T: [2, 0, -6], yaw: 0.55, pitch: 0.36, d: 24 },
  dock: { label: 'Dock', T: [-32, 0, -26], yaw: 1.0, pitch: 0.3, d: 30 },
};

export function makeCamera(E, B, renderer, opt) {
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 2400);   // the one the renderer uses: a blend of the two below
  const home = new THREE.PerspectiveCamera(50, 1, 0.1, 2400); home.position.copy(HOME_POS);
  const orb = new THREE.PerspectiveCamera(52, 1, 0.1, 2400);
  const C = { cam, mode: 'home', u: 1, T: new THREE.Vector3(0, 0, -8), yaw: 0, pitch: 0.3, d: 8.4, goal: null, drive: null, onMode: opt.onMode || (() => { }) };

  // ---- home: the 2D view rectangle seen through Mom's pinhole
  function homeView() {
    const v = B.view || E.v, rw = E.vw / v.s, rh = E.vh / v.s, rx = v.x, ry = v.y;
    const Wf = Math.max(Math.abs(rx - 800), Math.abs(rx + rw - 800)) + 1, Hf = Math.max(Math.abs(ry - 620), Math.abs(ry + rh - 620)) + 1;
    home.fov = 2 * Math.atan(Hf / F) * 180 / Math.PI; home.aspect = Wf / Hf;
    home.setViewOffset(2 * Wf, 2 * Hf, rx - (800 - Wf), ry - (620 - Hf), rw, rh); home.updateProjectionMatrix();
    home.position.copy(HOME_POS); home.quaternion.identity(); home.updateMatrixWorld();
  }
  // ---- look around: a point, a heading, a tilt and a distance
  function orbPose() {
    const cp = Math.cos(C.pitch), x = C.T.x + C.d * Math.sin(C.yaw) * cp, z = C.T.z + C.d * Math.cos(C.yaw) * cp;
    let y = C.T.y + C.d * Math.sin(C.pitch); y = Math.max(y, groundY(x, z) + 1.2);
    orb.position.set(x, y, z); orb.lookAt(C.T); orb.aspect = E.vw / E.vh; orb.fov = E.vw < E.vh ? 62 : 50; orb.updateProjectionMatrix(); orb.updateMatrixWorld();
  }
  // from Mom's spot to looking around without a jump: the point she is looking at, about 8 m out
  function fromHome() { C.T.set(0, 0, -8); C.yaw = 0; C.d = Math.hypot(8, PIN_H); C.pitch = Math.asin(PIN_H / C.d); }

  function setMode(m) { if (C.mode === m) return; C.mode = m; C.onMode(m); }
  C.goHome = () => { C.goal = null; C.drive = null; setMode('home'); };
  C.goPlace = (key) => {
    const p = PLACES[key]; if (!p) return; if (C.mode === 'home') fromHome();
    const ty = groundY(p.T[0], p.T[2]); C.goal = { from: { T: C.T.clone(), yaw: C.yaw, pitch: C.pitch, d: C.d }, T: new THREE.Vector3(p.T[0], ty, p.T[2]), yaw: p.yaw, pitch: p.pitch, d: p.d, t0: performance.now() / 1000, dur: 1.8 };
    setMode('look');
  };

  // ---- the drive in
  C.startDrive = () => {
    const pts = [[GATE[0] + (GATE[0] - DRIVE[DRIVE.length - 3][0]) * 2.5, GATE[1] + (GATE[1] - DRIVE[DRIVE.length - 3][1]) * 2.5]];   // a little way back along Abbot St
    for (let i = DRIVE.length - 1; i >= 0; i -= 2) pts.push(DRIVE[i]);
    pts.push([LOT.x - 6, LOT.z + 6], [LOT.x + 10, LOT.z - 4]);
    for (let i = 0; i < ROAD.length; i += 2) pts.push(ROAD[i]);
    pts.push([2, -1], [0, -0.2]);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z], i) => new THREE.Vector3(x, Math.max(0, groundY(x, z)) + (i > pts.length - 3 ? PIN_H : 1.7), z)), false, 'centripetal');
    const L = curve.getLength(); C.drive = { curve, L, t0: performance.now() / 1000, dur: clamp(L / 17, 16, 24) };
    setMode('drive');
  };
  function drivePose(now) {
    const D = C.drive, k = clamp((now - D.t0) / D.dur, 0, 1), v = 1 / 0.9;   // speeds up over the first tenth, slows to a stop over the last
    const u = k < 0.1 ? v * k * k / 0.2 : k > 0.9 ? 1 - v * (1 - k) * (1 - k) / 0.2 : v * (k - 0.05), p = D.curve.getPointAt(Math.min(u, 0.9999)), ahead = D.curve.getPointAt(Math.min(u + 0.025, 1));
    orb.position.copy(p); const look = ahead.clone(); look.y = p.y - 0.15 + (look.y - p.y) * 0.5;
    const endK = ease(clamp((u - 0.9) / 0.1, 0, 1)); look.lerp(new THREE.Vector3(p.x, p.y, p.z - 10), endK); orb.lookAt(look);
    orb.aspect = E.vw / E.vh; orb.fov = lerp(E.vw < E.vh ? 66 : 54, 50, endK); orb.updateProjectionMatrix(); orb.updateMatrixWorld();
    if (k >= 1) { C.drive = null; setMode('home'); }
  }
  C.skipDrive = () => { if (C.drive) { C.drive = null; setMode('home'); } };

  // ---- each frame: home, look or drive, blended
  let last = performance.now() / 1000;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  C.update = () => {
    const now = performance.now() / 1000, dt = Math.min(0.1, now - last); last = now;
    homeView();
    if (C.goal) { const g = C.goal, k = ease(clamp((now - g.t0) / g.dur, 0, 1)); C.T.lerpVectors(g.from.T, g.T, k); C.yaw = lerp(g.from.yaw, g.yaw + Math.round((g.from.yaw - g.yaw) / (2 * Math.PI)) * 2 * Math.PI, k); C.pitch = lerp(g.from.pitch, g.pitch, k); C.d = lerp(g.from.d, g.d, k); if (k >= 1) C.goal = null; }
    if (C.drive) drivePose(now); else if (C.mode !== 'home' || C.u < 1) orbPose();
    const want = C.mode === 'home' ? 1 : 0; C.u = want ? Math.min(1, C.u + dt / (C.drive ? 1 : 1.1)) : (C.mode === 'drive' ? 0 : Math.max(0, C.u - dt / 0.5));
    const u = ease(C.u);
    if (u >= 1) { cam.position.copy(home.position); cam.quaternion.copy(home.quaternion); cam.projectionMatrix.copy(home.projectionMatrix); }
    else if (u <= 0) { cam.position.copy(orb.position); cam.quaternion.copy(orb.quaternion); cam.projectionMatrix.copy(orb.projectionMatrix); }
    else {
      cam.position.lerpVectors(orb.position, home.position, u); qa.copy(orb.quaternion); qb.copy(home.quaternion); cam.quaternion.slerpQuaternions(qa, qb, u);
      const a = orb.projectionMatrix.elements, b = home.projectionMatrix.elements, e = cam.projectionMatrix.elements; for (let i = 0; i < 16; i++) e[i] = lerp(a[i], b[i], u);
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    return u;
  };

  // ---- touch: a tap goes to the 2D scene (at home) or to whatever 3D thing is under the finger; a drag turns, a pinch comes closer
  const el = renderer.domElement, ptrs = new Map(); let g0 = null, lastTap = 0, moved = 0;
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture && el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) { moved = 0; g0 = { x: e.clientX, y: e.clientY, yaw: C.yaw, pitch: C.pitch }; }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; g0 = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), d: C.d }; moved = 99; }
    if (C.drive) { C.skipDrive(); moved = 99; }
  });
  el.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !g0) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1 && g0.x !== undefined) {
      const dx = e.clientX - g0.x, dy = e.clientY - g0.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved < 8) return;
      if (C.mode === 'home') { fromHome(); g0.yaw = C.yaw; g0.pitch = C.pitch; setMode('look'); }
      C.goal = null; C.yaw = g0.yaw - dx * 0.006; C.pitch = clamp(g0.pitch + dy * 0.004, 0.04, 1.35);
    } else if (ptrs.size === 2 && g0.pinch) {
      const [a, b] = [...ptrs.values()], p = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (C.mode === 'home') { fromHome(); g0.d = C.d; setMode('look'); }
      C.goal = null; C.d = clamp(g0.d * g0.pinch / Math.max(20, p), 3, 220);
    }
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
    if (ptrs.size || moved >= 8) { if (!ptrs.size) g0 = null; return; }
    g0 = null; const now = performance.now();
    if (C.mode === 'look' && now - lastTap < 320) { lastTap = 0; C.goHome(); return; }
    lastTap = now; tap(e);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); moved = 99; if (!ptrs.size) g0 = null; });
  el.addEventListener('wheel', (e) => { e.preventDefault(); if (C.mode === 'home') { fromHome(); setMode('look'); } C.goal = null; C.d = clamp(C.d * Math.exp(e.deltaY * 0.0015), 3, 220); }, { passive: false });

  // a tap at home goes to the 2D scene untouched; away from home, a tap on someone or on a set piece becomes a tap on that spot of the drawing
  function tap(e) {
    if (C.mode === 'home' && C.u > 0.98) return send(e.clientX, e.clientY);
    const r = el.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, cam);
    const cards = ray.intersectObjects(B.cardMeshes(), false);
    for (const h of cards) { const p = B.cardHit(h); if (p) return sendWorld(p, h.distance); }
    const W = opt.world(); if (!W) return;
    const hits = ray.intersectObjects(W.tap3d.map((t) => t[0]), true);
    if (hits.length) { let o = hits[0].object; while (o) { const t = W.tap3d.find((q) => q[0] === o); if (t) return sendWorld(t[1]); o = o.parent; } }
  }
  function sendWorld([x, y]) { const v = E.v; send((x - v.x) * v.s, (y - v.y) * v.s); }
  function send(cx, cy) { const c = document.getElementById('c'); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch' })); }
  return C;
}
