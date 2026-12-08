// Pomps Pond in 3D. The 2D scene (scene.js, lines, crossword, news, the show) runs exactly as on the main page;
// this file puts a 3D park under it and hands its drawing to the bridge.
import * as THREE from 'three';
import { buildWorld, updateWorld } from './world.js';
import { makeBridge, tint } from './bridge.js';
import { makeCamera, PLACES } from './camera.js';
import { height, smooth } from './geo.js';

const QS = new URLSearchParams(location.search);
const phone = /iPhone|iPod|Android.*Mobile/.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 500;
const TIERS = {   // how much park to build: phones get the middle one
  low: { dpr: 1.25, shadows: 0, grid: 4, cars: 8, pines: 90, birches: 60, shrubs: 120, rocks: 40, grass: 200, far: 220, cardPx: 448, cardRes: 0.8 },
  mid: { dpr: 1.6, shadows: 1024, grid: 2.5, cars: 14, pines: 200, birches: 140, shrubs: 260, rocks: 80, grass: 520, far: 480, cardPx: 768, cardRes: 1 },
  high: { dpr: 2, shadows: 2048, grid: 1.6, cars: 22, pines: 340, birches: 240, shrubs: 420, rocks: 130, grass: 1000, far: 800, cardPx: 1024, cardRes: 1.15 },
};
const Q = TIERS[QS.get('q')] || (phone ? TIERS.mid : TIERS.high);

const until = (ok) => new Promise((res) => { const t = setInterval(() => { if (ok()) { clearInterval(t); res(); } }, 60); });

async function main() {
  await until(() => window.__scene && window.__scene.ready);
  const E = window.__scene, canvas = document.getElementById('g3'), c2 = document.getElementById('c');
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: QS.has('webgl') });
  await renderer.init();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr)); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !!Q.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene3 = new THREE.Scene();
  const W = await buildWorld(scene3, Q);   // the 2D page keeps drawing its old picture until the park is ready
  const opt = { cardPx: Q.cardPx, cardRes: Q.cardRes, groundAt: height, camera: null };
  const B = makeBridge(E, scene3, opt);
  const ui = makeUI();
  const C = makeCamera(E, B, renderer, { world: () => W, onMode: (m) => ui.mode(m) });
  opt.camera = C.cam;
  ui.onPlace = (k) => (k === 'home' ? C.goHome() : C.goPlace(k)); ui.onSkip = () => C.skipDrive();

  // the first visit drives in from Abbot St; Matt's welcome sign waits until the car has parked
  const intro = document.getElementById('startIntro'), dim = document.getElementById('introDim');
  if (!localStorage.getItem('pondDriveSeen') && !QS.has('nodrive')) {
    const held = intro && intro.style.display === 'flex'; if (held) { intro.style.display = 'none'; dim.style.display = 'none'; }
    C.startDrive(); localStorage.setItem('pondDriveSeen', '1');
    const back = () => { if (C.drive) return setTimeout(back, 200); if (held) { dim.style.display = 'block'; intro.style.display = 'flex'; } }; setTimeout(back, 200);
  }

  let showWas = E.mode;
  const night = new THREE.Color(0.42, 0.47, 0.72), day = new THREE.Color(1, 1, 1);
  renderer.setAnimationLoop(() => {
    if (!E.running) return;
    // the canvas follows the screen
    const w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio();
    if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
    // the show always plays from Mom's spot
    if (E.mode !== showWas) { showWas = E.mode; if (E.mode === 'show') C.goHome(); ui.show(E.mode !== 'show'); }
    const u = C.update(); B.home = u; B.groundA = u; c2.style.opacity = u.toFixed(3);
    updateWorld(W, season(E), performance.now() / 1000);
    tint.value.copy(day).lerp(night, Math.min(1, (E.night || 0) / 0.78) * 0.85);
    renderer.render(scene3, C.cam);
  });
}

// the season, night and weather, read off the 2D scene
function season(E) {
  const ys = E.ys, one = { winter: 0, spring: 0, summer: 0, fall: 0 }; let w = ys && ys.w;
  if (!w) { one[E.season || 'fall'] = 1; w = one; }
  const snow = Math.max(E.snowy || 0, E.dec ? 1 : 0), win = Math.max(w.winter || 0, E.dec ? 1 : 0);
  return { w: E.dec ? { winter: 1, spring: 0, summer: 0, fall: 0 } : w, snow, ice: smooth(0.55, 0.9, win), night: Math.min(1, (E.night || 0) / 0.78), rain: E.rain || 0, dec: !!E.dec };
}

// the places bar, the skip button on the drive in, and the art credit
function makeUI() {
  const css = document.createElement('style');
  css.textContent = `#pl3{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;gap:6px;padding:6px;border-radius:16px;background:rgba(43,38,34,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:opacity .3s}
#pl3 button{font:600 13px/1 "Patrick Hand","Comic Sans MS",cursive;color:#fffaf0;background:transparent;border:0;border-radius:11px;padding:9px 10px;letter-spacing:.02em}
#pl3 button.on{background:#f3e3b8;color:#2b2622}
#sk3{position:fixed;right:14px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:31;font:600 14px "Patrick Hand","Comic Sans MS",cursive;color:#fffaf0;background:rgba(43,38,34,.62);border:0;border-radius:14px;padding:10px 14px;display:none}
#cr3{position:fixed;right:8px;bottom:calc(2px + env(safe-area-inset-bottom));z-index:29;font:10px/1.2 system-ui,sans-serif;color:rgba(255,255,255,.75);text-shadow:0 1px 2px rgba(0,0,0,.6);pointer-events:none}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'pl3';
  const keys = [['home', 'Mom'], ...Object.entries(PLACES).map(([k, p]) => [k, p.label])];
  const U = { onPlace: () => { }, onSkip: () => { } };
  for (const [k, l] of keys) { const b = document.createElement('button'); b.textContent = l; b.dataset.k = k; if (k === 'home') b.className = 'on'; b.addEventListener('click', (e) => { e.stopPropagation(); for (const o of bar.children) o.classList.toggle('on', o === b); U.onPlace(k); }); bar.appendChild(b); }
  const sk = document.createElement('button'); sk.id = 'sk3'; sk.textContent = 'Skip'; sk.addEventListener('click', (e) => { e.stopPropagation(); U.onSkip(); });
  const cr = document.createElement('div'); cr.id = 'cr3'; cr.textContent = 'Splash artwork: DOGWALK – CC-BY-SA – studio.blender.org';
  document.body.append(bar, sk, cr);
  U.mode = (m) => { sk.style.display = m === 'drive' ? 'block' : 'none'; bar.style.opacity = m === 'drive' ? 0 : 1; bar.style.pointerEvents = m === 'drive' ? 'none' : ''; if (m === 'home') for (const o of bar.children) o.classList.toggle('on', o.dataset.k === 'home'); };
  U.show = (on) => { bar.style.display = on ? 'flex' : 'none'; };
  // the bar only belongs on the park screen
  setInterval(() => { const E = window.__scene; bar.style.visibility = E && E.running && !document.body.classList.contains('showing') ? 'visible' : 'hidden'; }, 300);
  return U;
}

main().catch((e) => { console.error(e); const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;background:#fff;color:#b00;font:12px monospace;padding:6px;max-width:90vw'; d.textContent = '3D park did not start: ' + (e && e.message || e); document.body.appendChild(d); });
