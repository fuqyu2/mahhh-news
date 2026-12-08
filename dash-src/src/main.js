// Mitzy's Dash Home: the order things happen in.
//   0. (index.html) lit snow in the air, drawn by an inline shader before anything else has loaded.
//   1. The least that is needed to walk: the renderer, Mitzy (one mesh, two small textures), and the first street,
//      which is built on the spot from the map data in the bundle. Then the snow clears and she is there. Nothing waits for more.
//   2. While she walks: the heavier finishing (contact shading, lens blur) fades in if the device keeps 60,
//      the next pieces of street are built ahead inside the haze, the next street is made ready, and richer detail streams in.
//   3. Everything is kept by the service worker, so the second visit opens almost at once.
import * as THREE from 'three/webgpu';
import { createStage } from './core/stage.js';
import { TIERS, suggestTier, Governor } from './core/quality.js';
import { Sky, Route } from './game/engine.js';
import { Session } from './game/session.js';
import { setAtmosphere } from './world/atmosphere.js';
import { makeSky, Snowfall } from './world/sky.js';
import { StreetView } from './world/street.js';
import { Mitzy, loadMitzy, loadCoat } from './cat/mitzy.js';
import { Pipeline } from './post/pipeline.js';
import { Words } from './ui/words.js';
import { Atlas } from './ui/atlas.js';

const BASE = import.meta.env.BASE_URL + 'assets/', V = '?v=' + import.meta.env.VITE_ASSETS;
const canvas = document.getElementById('c'), words = new Words(), DBG = new URLSearchParams(location.search);

async function boot() {
  const t0 = performance.now();
  const [stage, parts] = await Promise.all([createStage(canvas), loadMitzy(BASE, V)]);
  const { renderer, scene, camera } = stage;
  let tier = TIERS[suggestTier(stage.isWebGPU)];
  const governor = new Governor(TIERS.indexOf(tier), (t) => { tier = t; applyTier(); });
  const session = new Session(parts.meta, canvas, camera), street = new StreetView(scene), mitzy = new Mitzy(scene, parts); if (DBG.has('nocat')) mitzy.group.visible = false; if (DBG.has('noshadow')) renderer.shadowMap.enabled = false;
  const dome = makeSky(scene), snow = new Snowfall(scene, TIERS[TIERS.length - 1].flakes), post = new Pipeline(renderer, scene, camera);
  let shells = Math.min(tier.shells, 10), veil = 1, veilTo = 0, veilRate = 0.45, busy = false;

  function applyTier() { stage.resize(tier.dpr); stage.setShadows(tier.shadow, tier.shadowRange); post.setTier(tier); }
  stage.resize(tier.dpr); stage.setShadows(tier.shadow, tier.shadowRange);
  addEventListener('resize', () => stage.resize(tier.dpr));
  street.setGame(session.game);

  session.on.place = (big, small, secs) => words.showPlace(big, small, secs);
  session.on.tip = (text) => words.showTip(busy ? '' : text);
  /* a stair door in the library: the light goes down, the next room is set, the light comes up */
  let dim = null; const dimEl = document.getElementById('dim'), VOID = new THREE.Color(0.012, 0.008, 0.006);
  session.on.stairs = () => { if (!dim) dim = { t: 0, swapped: false }; };
  function stairs(dt) {
    if (!dim) return; dim.t += dt; const op = dim.swapped ? 1 - Math.min(1, (dim.t - 0.75) / 0.6) : Math.min(1, dim.t / 0.55); dimEl.style.opacity = Math.max(0, op).toFixed(3);
    if (!dim.swapped && dim.t > 0.75) { dim.swapped = true; session.downStairs(); street.setGame(session.game); opening(); }
    if (dim.swapped && dim.t > 1.4) { dim = null; dimEl.style.opacity = '0'; }
  }
  session.on.arrive = (name, next) => {
    words.showPlace(name, next ? 'Next: ' + next : 'The next streets are on their way', 999);
    setTimeout(() => words.offer(next ? 'Keep going' : 'Walk this street again', () => crossTo(() => session.nextLeg())), 4200);
  };
  /* from one street to the next: a squall blows in, the street changes behind it, and it clears on the new one */
  function crossTo(change) {
    busy = true; veilTo = 1; veilRate = 0.9; words.showPlace('');
    const wait = () => { if (veil < 0.985) return requestAnimationFrame(wait); change(); street.setGame(session.game); opening(); veilTo = 0; veilRate = 0.5; busy = false; };
    wait();
  }
  /* the map: the street holds still behind the snow while it is open */
  let paused = false;
  const atlas = new Atlas(session, {
    open() { paused = true; busy = true; veilTo = 0.8; veilRate = 1.2; words.showPlace(''); words.withdraw(); },
    close() { paused = false; busy = false; veilTo = 0; veilRate = 0.9; if (session.game.done) words.offer(session.hasNext ? 'Keep going' : 'Walk this street again', () => crossTo(() => session.nextLeg())); },
    again() { paused = false; crossTo(() => session.restart()); }
  });
  function opening() { const G = session.game, leg = G.path.leg; if (G.cat.s < 3) words.showPlace(leg.stops[0].name, leg.title, 6);
    else if (G.done && G.state !== 'arrive') { words.showPlace(leg.end.name, session.hasNext ? 'Next: ' + leg.end.next : 'The next streets are on their way', 8);   /* she already made it here last time: the way on is offered at once */
      words.offer(session.hasNext ? 'Keep going' : 'Walk this street again', () => crossTo(() => session.nextLeg())); } }

  /* her friends: each cat friend is Mitzy's own body in another coat. Their coats arrive after she is walking,
     and each is made ready out of sight before it is first shown, so meeting one never costs a frame. */
  const pals = {};
  function pal(f) {
    let p = pals[f.who]; if (p) return p.ready ? p : null;
    p = pals[f.who] = { ready: false, cat: null };
    loadCoat(BASE + 'coat_' + f.coat + '.jpg' + V).then((coat) => {
      p.cat = new Mitzy(scene, parts, { coat, pink: f.pink || 0, crown: false, gain: { spidey: 1.5, floofy: 1.15 }[f.who] }); p.cat.group.visible = false;
      const done = () => { p.ready = true; }; if (renderer.compileAsync) renderer.compileAsync(p.cat.group, camera, scene).then(done, done); else done();
    }).catch((e) => { console.warn('[dash] friend coat missing:', f.who, e); });
    return null;
  }
  function drawPals(G, C, n) {
    for (const k in pals) if (pals[k].cat) pals[k].cat.group.visible = false;
    (G.friends || []).forEach((f) => { if (f.kind !== 'cat' || !f.cat || !f.cat.headM) return; const p = pal(f); if (!p || f.far) return;
      p.cat.group.visible = true; p.cat.update({ rows: f.cat.rows, headM: f.cat.headM, fluff: (f.fluff || 1) * (f.cat.fluff || 1) }, f.lid, n); });
  }

  const dash = window.__dash = { session, stage, post, street, mitzy, pals, governor, tiers: TIERS, crossTo };
  let last = 0, clock = 0;
  function frame(ms) {
    const t = ms / 1000, dt = Math.min(0.05, Math.max(0.001, t - last || 0.016)); last = t; clock += dt;
    const G = session.game, cam = session.step(paused ? 1e-4 : dt, camera.aspect), K = G.sky, C = G.cat;
    stairs(dt); dome.visible = !K.inside; scene.background = K.inside ? VOID : null;
    setAtmosphere(K, G.t, clock); stage.aim(cam, tier.far);
    dome.position.copy(camera.position); dome.scale.setScalar(tier.far * 0.9); dome.updateMatrixWorld();
    street.update(G, t, 6);
    if (shells < tier.shells && governor.fps > 50) shells++; else if (shells > tier.shells) shells--;        // her coat thickens a layer at a time
    mitzy.update(C, G.lid, shells); drawPals(G, C, Math.max(6, Math.round(shells * 0.6))); snow.update(G, cam, K, tier.flakes); if (DBG.has('nosnow')) snow.sprite.visible = false;
    stage.follow([C.pos[0] + (cam.h ? cam.h[0] * 6 : 0), 0, C.pos[2] + (cam.h ? cam.h[1] * 6 : 0)]);
    veil += (veilTo - veil) * Math.min(1, dt * veilRate * 3) + Math.sign(veilTo - veil) * dt * veilRate * 0.25; veil = Math.max(0, Math.min(1, veil));
    post.u.veil.value = veil; post.u.veilWarm.value = K.sunny * 0.6;
    const fd = Math.hypot(cam.eye[0] - C.pos[0], cam.eye[1] - C.pos[1], cam.eye[2] - C.pos[2]);
    post.update(dt, clock, fd, camera.aspect); if (DBG.has('nopost')) renderer.render(scene, camera); else post.render();
    if (dash.detail) dash.detail.frame(dt, tier, camera);
    if (busy) words.hush(); else { words.bubbles(G, (p) => session.project(p)); words.ghost(session.ghost, session.ghost && session.project([C.pos[0], C.pos[1] + 0.3, C.pos[2]])); }
    words.frame(dt); governor.frame(dt);
    if (governor.fps) words.version('dash 9 · ' + (stage.isWebGPU ? 'webgpu' : 'webgl2') + ' · ' + tier.name + ' · ' + Math.round(governor.fps));
  }

  // one frame behind the snow, so every shader is built before the curtain lifts
  session.step(0.016, camera.aspect); frame(performance.now());
  renderer.setAnimationLoop(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (window.__veil) window.__veil.lift(); opening(); post.setTier(tier);
    console.log('[dash] walking after ' + Math.round(performance.now() - t0) + ' ms on ' + (stage.isWebGPU ? 'WebGPU' : 'WebGL2') + ', tier ' + tier.name);
    later();
  }));
}

/* after she is walking */
function later() {
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1200 }) : (f) => setTimeout(f, 200);
  idle(() => {
    import('./assets/progressive.js').then((m) => m.startStreaming(window.__dash)).catch((e) => console.warn('[dash] detail stream off:', e));
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/[?&]nosw/.test(location.search)) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
      const warm = [location.pathname].concat(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin + location.pathname.replace(/[^/]*$/, ''))));
      if (reg.active) reg.active.postMessage({ warm: [...new Set(warm)], v: import.meta.env.VITE_ASSETS });
    }).catch(() => { });
  });
}

boot().catch((e) => { console.error(e); const p = document.querySelector('#title p'); if (p) p.textContent = 'This browser could not start the walk'; });
