// Builds the detail models that stream in while Mitzy walks, each at three levels of detail, meshopt-compressed.
//   node tools/build-assets.mjs        ->  public/detail/<name>.lod{0,1,2}.glb + manifest.json
// The models are authored here in code (a snow-laden white pine, a bare maple) to the same proportions as the game's
// simple trees, so a simple tree can turn into a detailed one in place without anything appearing to move.
// Colour is stored per corner (RGB) with what-it-is in alpha (0 matte, 1 snow), the same scheme the street uses.
//
// Needle's own pipeline (@needle-tools/gltf-build-pipeline) makes the progressive files that gltf-progressive reads
// natively, but it needs a Needle Cloud sign-in. With NEEDLE_CLOUD_TOKEN set, this script hands the LOD-0 files to it too.
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '..', 'public', 'detail'); mkdirSync(out, { recursive: true });
const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PINE = [0.09, 0.24, 0.17], PINE2 = [0.14, 0.31, 0.20], PINE3 = [0.07, 0.19, 0.15], BARK = [0.30, 0.22, 0.17], BARK2 = [0.42, 0.37, 0.33], SNOW = [0.93, 0.95, 0.98];
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

class Geo {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  v(p, c, g) { this.pos.push(p[0], p[1], p[2]); this.nor.push(0, 1, 0); this.col.push(c[0], c[1], c[2], g); return this.pos.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  /* a grid of points (rows of the same length) into triangles */
  grid(rows, cols) { const st = this.pos.length / 3 - rows * cols; for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = st + i * cols + j, b = a + 1, c = a + cols, d = c + 1; this.idx.push(a, c, b, b, c, d); } }
  /* a tapering limb along a bent line of points, with a radius at each */
  limb(pts, radii, sides, c, g) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], t = norm(sub(b, a)), u = norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(t, u);
      for (let k = 0; k <= sides; k++) { const an = TAU * k / sides, cs = Math.cos(an), sn = Math.sin(an); this.v([pts[i][0] + (u[0] * cs + w[0] * sn) * radii[i], pts[i][1] + (u[1] * cs + w[1] * sn) * radii[i], pts[i][2] + (u[2] * cs + w[2] * sn) * radii[i]], tint(c, 0.86 + 0.28 * (0.5 + 0.5 * (u[1] * cs + w[1] * sn))), g); }
    }
    this.grid(n, sides + 1);
  }
  normals() {
    const p = this.pos, n = new Float32Array(p.length);
    for (let t = 0; t < this.idx.length; t += 3) { const a = this.idx[t] * 3, b = this.idx[t + 1] * 3, c = this.idx[t + 2] * 3, e1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], e2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], f = cross(e1, e2); for (const q of [a, b, c]) { n[q] += f[0]; n[q + 1] += f[1]; n[q + 2] += f[2]; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; if (n[i + 1] < 0 && this.col[(i / 3) * 4 + 3] > 0.5) { n[i] = -n[i]; n[i + 1] = -n[i + 1]; n[i + 2] = -n[i + 2]; } }
    this.nor = Array.from(n);
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* A white pine under snow: whorls of boughs that sag under their load and lift again at the tip, each carrying a pillow of snow. 3.4 tall, 1 wide. */
function pine(seed, lod = 0) {
  const R = rng(seed), g = new Geo(), H = 3.4, tiers = 13, across = lod === 0 ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1];
  g.limb([[0, 0, 0], [0.01, H * 0.4, 0.01], [0, H * 0.8, -0.01], [0, H * 0.985, 0]], [0.115, 0.08, 0.035, 0.008], lod === 0 ? 8 : 5, BARK, 0);
  for (let k = 0; k < tiers; k++) {
    const f = k / (tiers - 1), y = 0.5 + (H * 0.94 - 0.5) * Math.pow(f, 0.92), reach = (1 - 0.88 * Math.pow(f, 0.85)) * (0.9 + 0.2 * R()), nb = Math.max(5, Math.round(10 - 4.5 * f)), a0 = R() * TAU, sag = 0.5 - 0.42 * f;
    for (let b = 0; b < nb; b++) {
      const an = a0 + TAU * (b + 0.5 * (R() - 0.5)) / nb, ca = Math.cos(an), sa = Math.sin(an), L = reach * (0.82 + 0.3 * R()), W = L * (0.52 + 0.12 * R()), segs = [5, 3, 2][lod], lift = 0.10 + 0.1 * R(), green = [PINE, PINE2, PINE3][Math.floor(R() * 3)];
      const at = (u, side, up) => { const o = 0.05 + L * u, h = y + L * (lift * u - sag * u * u + 0.16 * Math.pow(u, 4)) + up, w = W * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.04)), 0.75) * (1 - 0.25 * u) * side; return [ca * o - sa * w, h - Math.abs(side) * W * 0.22 * (0.4 + u), sa * o + ca * w]; };
      // the bough: five points across, drooping at its edges, darker underneath
      for (let i = 0; i <= segs; i++) { const u = i / segs; for (const s of across) g.v(at(u, s, 0), tint(green, (0.72 + 0.4 * (1 - Math.abs(s))) * (0.9 + 0.25 * u)), 0); }
      g.grid(segs + 1, across.length);
      // its snow: a pillow down the middle, deepest near the trunk, gone by the tip
      const s0 = 0.10, s1 = 0.62 + 0.14 * R(), sn = [4, 2, 1][lod];
      for (let i = 0; i <= sn; i++) { const u = s0 + (s1 - s0) * i / sn, th = 0.055 * Math.sin(Math.PI * Math.min(1, i / sn * 1.15)) * (1.1 - 0.5 * f); for (const s of [-0.42, 0, 0.42]) g.v(at(u, s, 0.012 + th * (1 - s * s * 2.0)), tint(SNOW, 0.97), 1); }
      g.grid(sn + 1, 3);
    }
  }
  for (let k = 0; k < 4; k++) { const y0 = 0.55 + k * (H - 0.9) / 4, rr = 0.62 * (1 - 0.74 * k / 4); g.limb([[0, y0, 0], [0, y0 + (H - 0.5) / 4 * 1.5, 0]], [rr, 0.01], lod === 2 ? 7 : 10, PINE3, 0); }
  g.limb([[0, H * 0.93, 0], [0, H * 1.0, 0]], [0.05, 0.004], 6, PINE2, 0); g.limb([[0, H * 0.975, 0], [0, H * 1.012, 0]], [0.03, 0.002], 6, SNOW, 1);
  g.normals(); return g;
}

/* A bare maple: a trunk that leans a little, boughs that fork twice into fine twigs, and a line of snow lying on every bough. 2.8 tall. */
function maple(seed) {
  const R = rng(seed), g = new Geo(), H = 2.8;
  const bend = [(R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12];
  const trunk = [[0, 0, 0], [bend[0] * 0.5, H * 0.33, bend[2] * 0.5], [bend[0], H * 0.66, bend[2]], [bend[0] * 0.8, H, bend[2] * 0.8]];
  g.limb(trunk, [0.17, 0.12, 0.085, 0.03], 8, BARK2, 0);
  function branch(from, dir, len, rad, depth) {
    const pts = [from], radii = [rad], segs = depth === 0 ? 4 : 3; let d = dir.slice(), p = from;
    for (let i = 1; i <= segs; i++) { d = norm([d[0] + (R() - 0.5) * 0.35, d[1] + 0.10 + (R() - 0.5) * 0.2, d[2] + (R() - 0.5) * 0.35]); p = [p[0] + d[0] * len / segs, p[1] + d[1] * len / segs, p[2] + d[2] * len / segs]; pts.push(p); radii.push(rad * (1 - 0.8 * i / segs)); }
    g.limb(pts, radii, depth === 0 ? 6 : depth === 1 ? 5 : 3, mixc(BARK2, BARK, 0.25 * depth), 0);
    if (depth < 2) {                                                                    // snow lies along the top of the thicker boughs
      for (let i = 0; i < pts.length; i++) { const r = radii[i], q = pts[i], side = norm(cross(i < pts.length - 1 ? sub(pts[i + 1], q) : sub(q, pts[i - 1]), [0, 1, 0])); for (const s of [-1, 0, 1]) g.v([q[0] + side[0] * r * 0.8 * s, q[1] + r * (s === 0 ? 1.9 : 0.9), q[2] + side[2] * r * 0.8 * s], SNOW, 1); }
      g.grid(pts.length, 3);
    }
    if (depth < 2) { const kids = depth === 0 ? 3 : 2; for (let k = 0; k < kids; k++) { const i = 1 + Math.floor(R() * (pts.length - 1)), a = R() * TAU, q = pts[i], dd = norm([d[0] * 0.6 + Math.cos(a) * 0.7, d[1] * 0.6 + 0.35, d[2] * 0.6 + Math.sin(a) * 0.7]); branch(q, dd, len * (0.55 + 0.2 * R()), radii[i] * 0.7, depth + 1); } }
  }
  for (let k = 0; k < 7; k++) { const t = 0.38 + 0.6 * k / 7, a = R() * TAU + k * 2.4, i = Math.min(2, Math.floor(t * 3)), u = t * 3 - i, from = [trunk[i][0] + (trunk[i + 1][0] - trunk[i][0]) * u, H * t, trunk[i][2] + (trunk[i + 1][2] - trunk[i][2]) * u]; branch(from, norm([Math.cos(a), 0.55 + 0.5 * t, Math.sin(a)]), 0.95 * (1.15 - 0.5 * t) * (0.8 + 0.4 * R()), 0.06 * (1.15 - 0.6 * t), 0); }
  g.normals(); return g;
}

async function write(name, make, seed) {
  const sizes = [];
  for (const [lod, ratio, error] of [[0, 1, 0], [1, 0.4, 0.004], [2, 0.14, 0.02]]) {
    const authored = make.length > 1, g = make(seed, lod), doc = new Document(), buf = doc.createBuffer();
    const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
    const prim = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(g.pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(g.nor))).setAttribute('COLOR_0', acc('VEC4', new Float32Array(g.col))).setIndices(acc('SCALAR', new Uint32Array(g.idx)));
    prim.setMaterial(doc.createMaterial('paint').setDoubleSided(true).setRoughnessFactor(0.9).setMetallicFactor(0));
    doc.createScene(name).addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
    await doc.transform(weld(), ...(ratio < 1 && !authored ? [simplify({ simplifier: MeshoptSimplifier, ratio, error })] : []), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
    const file = join(out, `${name}.lod${lod}.glb`); await io.write(file, doc);
    const p = doc.getRoot().listMeshes()[0].listPrimitives()[0]; sizes.push({ lod, file: `${name}.lod${lod}.glb`, bytes: statSync(file).size, tris: p.getIndices().getCount() / 3 });
  }
  return sizes;
}

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const manifest = { v: 1, made: 'tools/build-assets.mjs', models: {} };
for (const [name, make, variants] of [['pine', pine, [11, 23, 37]], ['maple', maple, [5, 17, 29]]]) {
  for (let i = 0; i < variants.length; i++) { const key = `${name}${i}`; manifest.models[key] = { kind: name, height: name === 'pine' ? 3.4 : 2.8, lods: await write(key, make, variants[i]) }; console.log(key, manifest.models[key].lods.map((l) => `lod${l.lod}: ${l.tris} tris, ${(l.bytes / 1024).toFixed(1)} KB`).join(' | ')); }
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
if (process.env.NEEDLE_CLOUD_TOKEN) { try { execSync(`npx gltf-build-pipeline transform "${out}" "${join(out, 'needle')}" --usecase world`, { stdio: 'inherit' }); } catch (e) { console.warn('Needle pipeline step failed:', e.message); } }
else console.log('Needle progressive step skipped (no NEEDLE_CLOUD_TOKEN): using the three LOD files above.');
