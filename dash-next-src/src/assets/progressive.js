// The progressive asset manager. It runs only once Mitzy is already walking, and never holds her up.
//   1. The lightest version of every detail model comes first (a few KB each), then the middle, then the finest,
//      nearest-needed first, one request at a time so the game's own frames are never starved.
//   2. Each piece of street near the camera swaps its simple trees for detailed ones: the two dissolve across each other
//      over a second, at a distance where the difference is a few pixels, so nobody sees an upgrade happen.
//   3. Which level of detail a piece shows follows how large it is on screen (distance over lens angle), and the quality tier.
//   4. The street after this one is made ready while this one is being walked.
// Files processed by Needle's pipeline (when present, see tools/build-assets.mjs) load through @needle-tools/gltf-progressive,
// which does the same job inside the file; the three plain LOD files are what ships until then.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makeWorldMaterial } from '../world/materials.js';
import { FLOOR, CH, Route, Street } from '../game/engine.js';

const BASE = import.meta.env.BASE_URL + 'detail/';

class Detail {
  constructor(dash) {
    this.dash = dash; this.street = dash.street; this.models = {}; this.kinds = { pine: [], maple: [] }; this.queue = []; this.busy = false; this.stats = { files: 0, bytes: 0, swaps: 0 };
    this.loader = new GLTFLoader(); this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.mat = makeWorldMaterial(this.street.sheet, { side: THREE.DoubleSide });
    this.street.onDrop = (ch) => this.release(ch);
  }
  async start() {
    const man = await fetch(BASE + 'manifest.json').then((r) => r.json()); this.manifest = man;
    if (man.needle) { try { const np = await import('@needle-tools/gltf-progressive'); np.useNeedleProgressive(this.loader, this.dash.stage.renderer); } catch (e) { console.warn('[dash] gltf-progressive not active:', e); } }
    for (const [key, m] of Object.entries(man.models)) { this.models[key] = { key, kind: m.kind, height: m.height, lods: m.lods, geo: [] }; this.kinds[m.kind].push(this.models[key]); }
    // lightest first for everything, then finer
    for (const lod of [2, 1, 0]) for (const m of Object.values(this.models)) this.queue.push({ m, lod });
    this.pump();
  }
  pump() {
    if (this.busy || !this.queue.length) return; const job = this.queue.shift(), L = job.m.lods.find((l) => l.lod === job.lod); this.busy = true;
    this.loader.loadAsync(BASE + L.file).then((gltf) => { job.m.geo[job.lod] = convert(gltf.scene); this.stats.files++; this.stats.bytes += L.bytes; })
      .catch((e) => console.warn('[dash] detail file failed', L.file, e)).then(() => { this.busy = false; setTimeout(() => this.pump(), 30); });
  }
  /* the best level of a model that has arrived, no finer than asked */
  best(m, want) { for (let l = want; l <= 2; l++) if (m.geo[l]) return l; return -1; }
  release(ch) { if (!ch.hero) return; for (const h of ch.hero.meshes) { this.street.group.remove(h); h.dispose(); } ch.hero = null; }
  /* every frame: decide, piece by piece, simple or detailed, and at what level */
  frame(dt, tier, camera) {
    if (!this.manifest) return;
    const reach = tier.detail || 0, cx = camera.position.x, cz = camera.position.z, k = Math.tan(camera.fov * Math.PI / 360) / 0.36;   // a longer lens sees finer
    for (const ch of this.street.chunks.values()) {
      if (!ch.trees.length) continue; const d = Math.hypot(ch.centre[0] - cx, ch.centre[1] - cz) * k, want = d < reach, lod = d < 26 ? 0 : d < 52 ? 1 : 2;
      if (want && ch.low) {
        if (!ch.hero || ch.hero.lod !== Math.max(lod, tier.detailLod || 0)) this.dress(ch, Math.max(lod, tier.detailLod || 0));
      }
      const to = ch.hero && want ? 0 : 1; if (ch.fade !== to) { ch.fade += Math.sign(to - ch.fade) * Math.min(Math.abs(to - ch.fade), dt * 1.1); if (ch.fade === 0) this.stats.swaps++; }
      if (ch.low) { ch.low.userData.fade = ch.fade; ch.low.visible = ch.fade > 0.01; }
      if (ch.hero) { for (const h of ch.hero.meshes) { h.userData.fade = 1 - ch.fade; h.visible = ch.fade < 0.99; } if (!want && ch.fade >= 1) this.release(ch); }
    }
  }
  /* stand detailed trees on a piece of street, one instanced draw per model */
  dress(ch, lod) {
    const groups = new Map();
    for (const t of ch.trees) { const list = this.kinds[t.kind], m = list[Math.abs(Math.floor(t.seed)) % list.length], l = this.best(m, lod); if (l < 0) return; const key = m.key + ':' + l; if (!groups.has(key)) groups.set(key, { m, l, trees: [] }); groups.get(key).trees.push(t); }
    if (ch.hero && ch.hero.sig === [...groups.keys()].join()) { ch.hero.lod = lod; return; }
    const meshes = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const g of groups.values()) {
      const im = new THREE.InstancedMesh(g.m.geo[g.l], this.mat, g.trees.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      im.userData.tint = WHITE; im.userData.alpha = 1; im.userData.fade = ch.hero ? 1 - ch.fade : 0;
      g.trees.forEach((t, i) => { const sy = t.h / g.m.height, sx = t.kind === 'pine' ? t.r : sy; q.setFromAxisAngle(up, t.yaw); p.set(t.x, FLOOR, t.z); s.set(sx, sy, sx); im.setMatrixAt(i, M.compose(p, q, s)); });
      im.instanceMatrix.needsUpdate = true; this.street.group.add(im); meshes.push(im);
    }
    if (ch.hero) for (const h of ch.hero.meshes) { this.street.group.remove(h); h.dispose(); }
    ch.hero = { meshes, lod, sig: [...groups.keys()].join() };
  }
}
const WHITE = new THREE.Color(1, 1, 1);

/* a loaded model as one plain geometry in the street's own terms (colour per corner, what-it-is in a separate number) */
function convert(scene) {
  let mesh = null; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
  const g = mesh.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), gl = new Float32Array(n), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld), C = g.attributes.color;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrixWorld); pos.set([v.x, v.y, v.z], i * 3);
    v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], i * 3);
    col.set([C.getX(i), C.getY(i), C.getZ(i)], i * 3); gl[i] = C.getW(i) > 0.5 ? 1 : 0;
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('acol', new THREE.BufferAttribute(col, 3)); out.setAttribute('gloss', new THREE.BufferAttribute(gl, 1));
  out.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1)); out.computeBoundingSphere(); return out;
}

export async function startStreaming(dash) {
  const detail = new Detail(dash); dash.detail = detail; await detail.start();
  // the street after this one: its map is already in memory; build its signs and first pieces' numbers now so the crossing is instant
  const G = dash.session.game; if (G.which + 1 < Route.LEGS.length) { try { dash.nextStreet = new Street(new Route.Path(Route.LEGS[G.which + 1])); } catch (e) { } }
  return detail;
}
