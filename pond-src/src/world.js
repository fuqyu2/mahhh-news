// The park in 3D: ground, water, sky, the beach and its set pieces, the bathhouse, the dock, the road up to the lot,
// the lot, the long driveway through the woods and the gate on Abbot St. Trees, bushes, rocks, grass and the snowman
// are DOGWALK's paper-cut models (Blender Studio, CC BY-SA), packed into dw/kit.glb.
import * as THREE from 'three';
import { uniform, texture, uv, mix, vec2, vec3, float, attribute, normalMap, positionLocal, positionViewDirection, normalView, smoothstep, time, clamp, max } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F, PIN_H, groundPt, POND, inPond, shoreDist, height, smooth, LOT, DRIVE, ROAD, GATE, DRIVE_DIR, lineDist, inLot, SET } from './geo.js';

const BASE = import.meta.env.BASE_URL;
const TL = new THREE.TextureLoader();
const tex = (f, rep = true, srgb = true) => { const t = TL.load(BASE + 'dw/' + f); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const C = (h) => new THREE.Color(h);
// a seeded random, so the woods come out the same on every visit
let seed = 20261208; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; const rr = (a, b) => a + (b - a) * rnd();

// ---- the season, the time of day and the weather, shared by every material (set each frame from the 2D scene)
export const U = {
  grass: uniform(C('#8fbf5e')), sand: uniform(C('#ead4a2')), snow: uniform(0), ice: uniform(0), night: uniform(0),
  crownA: uniform(C('#5f8f45')), crownB: uniform(C('#8fbf5e')), crownK: uniform(1), water: uniform(C('#3f6f7a')),
  skyTop: uniform(C('#8dbbd9')), skyLow: uniform(C('#e9e4d0')), lampK: uniform(0),
};
const PAL = {   // per season: grass, sand, crown colours (two ends), water, sky top, sky low
  winter: ['#c9cfd2', '#eef2f4', '#8c8f94', '#a3a6aa', '#7d96a6', '#a9c4d8', '#eef1f2'],
  spring: ['#8fbf5e', '#ead4a2', '#a8cf72', '#f1cada', '#4f8fa6', '#8dc0e0', '#eef0dc'],
  summer: ['#6f9e48', '#ecd39a', '#4f7d3c', '#6fa152', '#3f7f96', '#7fb6dd', '#e9ecd6'],
  fall:   ['#a39a58', '#e6cb93', '#c4562b', '#e0902f', '#4f7f92', '#93b9d3', '#f1e2c0'],
};

export async function buildWorld(scene, Q) {
  const W = { scene, groups: {}, lamps: [], windows: [], tap3d: [] };
  const paper = tex('paper.webp'), paperN = tex('paper_n.webp', true, false), snowT = tex('snow.webp'), waterN = tex('water_n.webp', true, false), iceT = tex('ice_crack.webp');
  const paperMod = (u) => texture(paper, u).r.mul(0.32).add(0.78);

  // ---- sky dome and fog
  { const g = new THREE.SphereGeometry(1400, 32, 16), m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
    const k = smoothstep(-0.02, 0.45, positionLocal.normalize().y); m.colorNode = mix(U.skyLow, U.skyTop, k).mul(float(1).sub(U.night.mul(0.82)));
    const sky = new THREE.Mesh(g, m); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); W.sky = sky; }
  scene.fog = new THREE.Fog(0xe9e4d0, 90, 620);
  // stars at night
  { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + Math.pow(rnd(), 0.7) * 1.4, r = 1300; p[i * 3] = Math.cos(a) * Math.cos(e) * r; p[i * 3 + 1] = Math.sin(e) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsNodeMaterial({ color: 0xfffbe8, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }); m.opacityNode = U.night;
    W.stars = new THREE.Points(g, m); W.stars.frustumCulled = false; scene.add(W.stars); }

  // ---- light
  W.hemi = new THREE.HemisphereLight(0xdfe9f3, 0x8a7a5a, 1.25); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight(0xfff1d8, 2.4); W.sun.position.set(-60, 90, 40); W.sun.target.position.set(0, 0, -8); scene.add(W.sun, W.sun.target);
  if (Q.shadows) { const s = W.sun.shadow; W.sun.castShadow = true; s.mapSize.set(Q.shadows, Q.shadows); const c = s.camera; c.left = -48; c.right = 48; c.top = 40; c.bottom = -40; c.near = 10; c.far = 260; s.bias = -0.0006; s.normalBias = 0.04; }

  // ---- the ground: one height-field over the whole park, painted sand / grass / snow
  const X0 = -330, X1 = 170, Z0 = -220, Z1 = 250, st = Q.grid;
  const sandK = (x, z) => {
    const main = smooth(-80, -70, x) * smooth(42, 34, x) * smooth(-24, -15, z) * smooth(15, 11, z);
    const left = smooth(-134, -126, x) * smooth(-74, -82, x) * smooth(-66, -58, z) * smooth(-14, -22, z) * smooth(12, 6, shoreDist(x, z));
    const bath = smooth(4, 8, x) * smooth(-13, -11.5, z);   // grass behind the beach on the bathhouse side
    return Math.max(main * (1 - bath * smooth(-11, -14, z)), left);
  };
  W.sandK = sandK;
  { const nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), pos = [], kind = [], uvs = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z0 + j * st; pos.push(x, height(x, z), z); uvs.push(x / 5, z / 5);
      const wet = inPond(x, z) ? 1 : 0, road = Math.max(1 - smooth(4, 7, Math.min(lineDist(DRIVE, x, z), lineDist(ROAD, x, z))), inLot(x, z) ? 1 : 0); kind.push(sandK(x, z), wet, road); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), K = attribute('kind', 'vec3');
    const dirt = vec3(0.42, 0.36, 0.27), base = mix(mix(U.grass, U.sand, K.x), dirt, K.y.mul(0.7)).mul(paperMod(uv().mul(0.6)));
    m.colorNode = mix(base, texture(snowT, uv().mul(0.4)).rgb.mul(vec3(0.98, 1, 1.03)), U.snow.mul(float(1).sub(K.y)));
    m.normalNode = normalMap(texture(paperN, uv().mul(0.9)), vec2(0.55));
    const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; scene.add(ground); W.ground = ground; }

  // ---- the water (and the ice in winter)
  { const sh = new THREE.Shape(POND.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, uv2 = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv2[i * 2] = P.getX(i) / 9; uv2[i * 2 + 1] = P.getZ(i) / 9; } g.setAttribute('uv', new THREE.BufferAttribute(uv2, 2));
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.12, metalness: 0.0 });
    const u1 = uv().add(vec2(time.mul(0.012), time.mul(0.007))), u2 = uv().mul(0.63).sub(vec2(time.mul(0.009), time.mul(-0.011)));
    const crack = texture(iceT, uv().mul(0.35)).a;
    m.colorNode = mix(U.water.mul(texture(paper, uv().mul(0.3)).r.mul(0.25).add(0.8)), mix(vec3(0.86, 0.91, 0.95), vec3(0.47, 0.58, 0.66), crack.mul(0.8)), U.ice);
    m.normalNode = normalMap(texture(waterN, u1).add(texture(waterN, u2)).mul(0.5), vec2(float(0.5).mul(float(1).sub(U.ice))));
    m.roughnessNode = mix(float(0.1), float(0.6), U.ice);
    const fres = float(1).sub(normalView.dot(positionViewDirection).abs()).pow(3);
    m.emissiveNode = mix(U.skyLow, U.skyTop, 0.35).mul(fres.mul(0.55).add(0.05)).mul(float(1).sub(U.ice)).mul(float(1).sub(U.night.mul(0.85)));
    const water = new THREE.Mesh(g, m); water.position.y = -0.03; water.receiveShadow = true; scene.add(water); W.water = water; }
  // the white line where the sand meets the water (it hides the seam, like the 2D drawing's surf line)
  { const near = [[-30, -13.1], ...[[-10, 846], [300, 852], [600, 844], [860, 828], [1010, 806], [1070, 784], [1090, 760]].map(([x, y]) => { const p = groundPt(x, y); return [p[0], p[2]]; })];
    W.foam = ribbon(near, 0.7, 0.012, new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.85 })); scene.add(W.foam); }

  // ---- roads: the driveway, the road down to the beach, Abbot St, and the lot
  const asphalt = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  asphalt.colorNode = mix(vec3(0.33, 0.33, 0.34).mul(paperMod(uv().mul(0.25))), vec3(0.93, 0.95, 0.97), U.snow.mul(0.85));
  asphalt.normalNode = normalMap(texture(paperN, uv().mul(0.6)), vec2(0.35));
  scene.add(ribbon(DRIVE, 6.2, 0.05, asphalt, true), ribbon(ROAD, 5.2, 0.05, asphalt, true));
  { const n = [-DRIVE_DIR[1], DRIVE_DIR[0]], a = [GATE[0] - n[0] * 90, GATE[1] - n[1] * 90], b = [GATE[0] + n[0] * 90, GATE[1] + n[1] * 90], pts = []; for (let i = 0; i <= 30; i++) pts.push([a[0] + (b[0] - a[0]) * i / 30, a[1] + (b[1] - a[1]) * i / 30]);
    W.abbot = pts; scene.add(ribbon(pts, 8.5, 0.06, asphalt, true)); const line = new THREE.MeshBasicNodeMaterial({ color: 0xe2b93b }); line.colorNode = mix(vec3(0.89, 0.72, 0.23), vec3(0.95, 0.96, 0.98), U.snow); scene.add(ribbon(pts, 0.25, 0.08, line)); }
  { const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); g.scale(LOT.rx + 3, 1, LOT.rz + 3); const P = g.attributes.position, u = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { P.setX(i, P.getX(i) + LOT.x); P.setZ(i, P.getZ(i) + LOT.z); P.setY(i, height(P.getX(i), P.getZ(i)) + 0.06); u[i * 2] = P.getX(i) / 6; u[i * 2 + 1] = P.getZ(i) / 6; }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.computeVertexNormals(); const lot = new THREE.Mesh(g, asphalt); lot.receiveShadow = true; scene.add(lot);
    // parking stalls: two rows facing the island in the middle
    const stripe = new THREE.MeshBasicNodeMaterial({ color: 0xf2f0ea, transparent: true, opacity: 0.85 }), sg = new THREE.PlaneGeometry(0.14, 5); sg.rotateX(-Math.PI / 2);
    const rows = []; for (const side of [-1, 1]) for (let i = -9; i <= 9; i++) rows.push([LOT.x + i * 2.8, LOT.z + side * 9]);
    const im = new THREE.InstancedMesh(sg, stripe, rows.length); const M = new THREE.Matrix4(); rows.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, height(x, z) + 0.09, z))); scene.add(im); W.stalls = rows;
    // the grass island down the middle, with lamp posts
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.25, 32), new THREE.MeshStandardNodeMaterial({ color: 0x6f9e48, roughness: 1 })); isl.material.colorNode = mix(U.grass, vec3(0.95, 0.96, 0.98), U.snow);
    isl.scale.set(LOT.rx * 0.6, 1, 2.6); isl.position.set(LOT.x, height(LOT.x, LOT.z) + 0.15, LOT.z); scene.add(isl);
    for (const dx of [-18, -6, 6, 18]) lamp(scene, W, LOT.x + dx, LOT.z); }
  for (const [x, z] of [[12, 22], [8, 6]]) lamp(scene, W, x, z);
  for (let i = 4; i < DRIVE.length - 2; i += 6) { const [x, z] = DRIVE[i], n = [-DRIVE_DIR[1], DRIVE_DIR[0]]; lamp(scene, W, x + n[0] * 5, z + n[1] * 5); }

  // ---- parked cars
  { const cols = ['#d8453a', '#3f78b5', '#ece4d2', '#2b2622', '#7d8086', '#2f5a4a', '#f6c95a', '#a8a9ad'];
    const body = new THREE.BoxGeometry(1.8, 0.75, 4.3), cab = new THREE.BoxGeometry(1.6, 0.6, 2.3); cab.translate(0, 0.6, -0.2); body.translate(0, 0.65, 0);
    const wheel = new THREE.CylinderGeometry(0.33, 0.33, 0.25, 12); wheel.rotateZ(Math.PI / 2);
    const glass = new THREE.MeshStandardNodeMaterial({ color: 0x3d4a55, roughness: 0.2 }), tire = new THREE.MeshStandardNodeMaterial({ color: 0x1d1d1f, roughness: 0.9 });
    const picks = W.stalls.filter((_, i) => (i * 7) % 5 < 2).slice(0, Q.cars);
    picks.forEach(([x, z], i) => { const car = new THREE.Group(), mat = new THREE.MeshStandardNodeMaterial({ color: cols[i % cols.length], roughness: 0.45, metalness: 0.2 });
      car.add(new THREE.Mesh(body, mat)); const c = new THREE.Mesh(cab, glass); car.add(c);
      for (const [wx, wz] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) { const w = new THREE.Mesh(wheel, tire); w.position.set(wx, 0.33, wz); car.add(w); }
      car.position.set(x + 1.4, height(x, z) + 0.05, z + (z > LOT.z ? 0.4 : -0.4)); car.rotation.y = z > LOT.z ? 0 : Math.PI; car.traverse((o) => { o.castShadow = !!Q.shadows; }); scene.add(car); }); }

  // ---- the gate on Abbot St: stone pillars, the park sign and the attendant's booth
  { const n = [-DRIVE_DIR[1], DRIVE_DIR[0]], g = DRIVE[DRIVE.length - 3], stone = new THREE.MeshStandardNodeMaterial({ color: 0x8c8a84, roughness: 1 }); stone.normalNode = normalMap(texture(paperN, uv().mul(2)), vec2(1));
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.1), stone); p.position.set(g[0] + n[0] * 5 * s, height(g[0], g[1]) + 1.1, g[1] + n[1] * 5 * s); p.castShadow = true; scene.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.4), stone); cap.position.copy(p.position).y += 1.2; scene.add(cap); }
    const sign = signBoard(['POMPS POND', 'ANDOVER RECREATION'], 3.6, 1.3, '#2f5a4a', '#f3e3b8'); const sp = DRIVE[DRIVE.length - 5]; sign.position.set(sp[0] + n[0] * 7.5, height(sp[0], sp[1]), sp[1] + n[1] * 7.5);
    sign.rotation.y = Math.atan2(DRIVE_DIR[0], DRIVE_DIR[1]); scene.add(sign); W.gateSign = sign;
    const booth = house(2.4, 2.6, 2.4, '#ece4d2', '#7a5a44'); const bp = DRIVE[DRIVE.length - 6]; booth.position.set(bp[0] - n[0] * 5.5, height(bp[0], bp[1]), bp[1] - n[1] * 5.5); booth.rotation.y = Math.atan2(DRIVE_DIR[0], DRIVE_DIR[1]); scene.add(booth); W.windows.push(...booth.userData.win); }

  // ---- the beach house: bathhouse and the snack window, real size, its front facing the beach
  { const B = SET.bathhouse, w = B.x1 - B.x0, d = B.z0 - B.z1, h = B.h, g = new THREE.Group(); g.position.set((B.x0 + B.x1) / 2, 0, (B.z0 + B.z1) / 2); scene.add(g); W.bathhouse = g;
    const wall = clap('#ece4d2'), roofM = new THREE.MeshStandardNodeMaterial({ color: 0x7a5a44, roughness: 0.9 }); roofM.colorNode = mix(vec3(0.48, 0.35, 0.27).mul(paperMod(uv().mul(3))), vec3(0.97, 0.98, 1), U.snow.mul(0.95));
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall); box.position.y = h / 2 - 0.3; box.castShadow = box.receiveShadow = true; g.add(box);
    const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.2, d + 0.3), new THREE.MeshStandardNodeMaterial({ color: 0x8c8a84, roughness: 1 })); found.position.y = -0.55; g.add(found);
    const roof = new THREE.Mesh(hipRoof(w + 1.6, d + 1.6, 2.4), roofM); roof.position.y = h - 0.3; roof.castShadow = true; g.add(roof);
    const cup = house(1.6, 1.5, 1.6, '#fbf8ee', '#7a5a44'); cup.position.set(0, h + 1.7, 0); g.add(cup);
    const fz = d / 2 + 0.02;   // the front wall, facing +Z
    const put = (mesh, x, y) => { mesh.position.set(x, y, fz); g.add(mesh); return mesh; };
    put(textPlane('ANDOVER RECREATION', 7.5, 0.7, '#fbf8ee', '#2f5a4a'), 0, h - 0.75);
    put(textPlane('POND VIEW', 3.6, 0.6, '#fbf8ee', '#2b2622'), -w / 2 + 4, 2.25);
    put(plane(3.6, 1.6, '#5d6b72'), -w / 2 + 4, 1.0).userData.window = true;                         // the snack window
    put(awning(4.0, 0.9), -w / 2 + 4, 1.95);
    for (const [x, k] of [[-1.5, 0], [1.6, 1], [5.4, 0], [8.6, 1]]) { const door = put(plane(1.3, 2.2, k ? '#2f5a4a' : '#3f6e8a'), x, 0.8); door.userData.door = 1; }
    for (const x of [-7.5, 3.4, 7.0, 10.2]) { const win = put(plane(1.2, 0.9, '#9fc4d4'), x, 2.0); W.windows.push(win); }
    W.windows.push(g.children.find((o) => o.userData.window));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 20), new THREE.MeshStandardNodeMaterial({ color: 0xf08a2c, roughness: 0.6 })); put(ring, 3.3, 1.4).position.z += 0.1;
    for (const x of [-w / 2 + 0.6, w / 2 - 0.6]) { const l = lampHead(); l.position.set(x, 2.4, fz + 0.2); g.add(l); W.lamps.push(l); }
    W.tap3d.push([box, [1260, 700]]); }

  // ---- the swim area: buoy rope, the float, and the lifeguard stands and hut
  { const pts = SET.rope.map((p) => new THREE.Vector3(p[0], 0.02, p[2])), line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.025, 4), new THREE.MeshBasicNodeMaterial({ color: 0x2b2622 })); scene.add(line); W.rope = new THREE.Group(); W.rope.add(line);
    const bg = new THREE.SphereGeometry(0.16, 10, 8), red = new THREE.MeshStandardNodeMaterial({ color: 0xd8453a, roughness: 0.5 }), white = new THREE.MeshStandardNodeMaterial({ color: 0xfbf8ee, roughness: 0.5 });
    for (let i = 0; i < pts.length; i++) for (let k = 0; k < 3; k++) { const u = (i + k / 3) / (pts.length - 1); if (u > 1) break; const b = new THREE.Mesh(bg, (i * 3 + k) % 2 ? white : red); b.position.copy(new THREE.CatmullRomCurve3(pts).getPoint(u)); b.scale.y = 0.7; W.rope.add(b); }
    scene.add(W.rope);
    const [fa, fb] = SET.float, fl = new THREE.Group(), wood = woodMat('#c9a06a'); fl.position.set((fa[0] + fb[0]) / 2, 0.15, fa[2]); scene.add(fl); W.float = fl;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(fb[0] - fa[0] + 1.2, 0.25, 3.2), wood); deck.castShadow = deck.receiveShadow = true; fl.add(deck);
    const lad = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.1), new THREE.MeshStandardNodeMaterial({ color: 0xc8ccd0, metalness: 0.6, roughness: 0.3 })); lad.position.set(0, -0.2, 1.65); fl.add(lad);
    W.chairs = [guardChair(SET.chair, 1.0, scene, W), guardChair([-24, 0, -5.5], 1.8, scene, W), guardChair([-52, 0, -7], 1.8, scene, W)];
    const hut = house(2.6, 2.4, 2.2, '#fbf8ee', '#d8453a'); hut.position.set(-38, 0, 4); hut.rotation.y = 0.15; scene.add(hut); W.windows.push(...hut.userData.win);
    { const cross = textPlane('+', 0.8, 0.8, '#fbf8ee', '#d8453a', 1.0); cross.position.set(0, 1.9, 1.12); hut.add(cross); const sg = textPlane('LIFEGUARD', 2.0, 0.4, '#d8453a', '#fbf8ee'); sg.position.set(0, 2.55, 1.12); hut.add(sg); } }

  // ---- the dock with its T, out from the left end of the beach
  { const wood = woodMat('#a8794f'), g = new THREE.Group(), x = -32, z0 = -14.5, len = 30; scene.add(g); W.dock = g;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, len), wood); walk.position.set(x, 0.45, z0 - len / 2); g.add(walk);
    const tee = new THREE.Mesh(new THREE.BoxGeometry(12, 0.18, 2.6), wood); tee.position.set(x, 0.45, z0 - len - 1.2); g.add(tee);
    const pile = new THREE.CylinderGeometry(0.13, 0.13, 2.4, 6), pm = woodMat('#6b4a32');
    for (let k = 0; k <= len; k += 3) for (const s of [-1, 1]) { const p = new THREE.Mesh(pile, pm); p.position.set(x + s * 1.1, -0.5, z0 - k); g.add(p); }
    for (const dx of [-5.8, -2, 2, 5.8]) for (const s of [-1, 1]) { const p = new THREE.Mesh(pile, pm); p.position.set(x + dx, -0.5, z0 - len - 1.2 + s * 1.2); g.add(p); }
    g.traverse((o) => { o.castShadow = o.receiveShadow = !!Q.shadows; }); }

  // ---- the set pieces from the drawing, placed where the 2D drawing has them (same order left to right)
  const at = (x, y) => groundPt(x, y), ppm = (y) => (y - 620) / (F * PIN_H) * F;   // 2D units per metre at row y
  { // picnic table: top 300-580 x 968-986, legs to 1052
    const z = -at(440, 1052)[2], k = z / F, wood = woodMat('#a8794f'), g = new THREE.Group(); g.position.set(at(440, 1052)[0], 0, -z); scene.add(g); W.table = g;
    const top = new THREE.Mesh(new THREE.BoxGeometry(280 * k, 18 * k, 0.8), wood); top.position.y = (1052 - 977) * k; g.add(top);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(300 * k, 11 * k, 0.3), wood); bench.position.set(0, (1052 - 1023) * k, 0.55); g.add(bench);
    const bench2 = bench.clone(); bench2.position.z = -0.55; g.add(bench2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, (1052 - 968) * k, 0.07), wood); leg.position.set(sx * 0.68, (1052 - 968) * k / 2, sz * 0.32); leg.rotation.z = sx * 0.3; g.add(leg); }
    g.traverse((o) => { o.castShadow = !!Q.shadows; }); W.tap3d.push([top, [440, 980]]); }
  for (const [[x, y], len, col] of [[[20, 902], 200, '#3f78b5'], [[360, 882], 170, '#d8453a']]) {   // the two rental boats
    const z = -at(x, y)[2], k = z / F, b = boat(len * k, 22 * k * 1.8, col); const p = at(x + len / 2, y); b.position.set(p[0], 0, p[2]); b.rotation.y = 0.04; scene.add(b); (W.boats ||= []).push(b); }
  { // kayak rack
    const z = -at(280, 900)[2], k = z / F, wood = woodMat('#8a5f3c'), g = new THREE.Group(), p = at(280, 900); g.position.set(p[0], 0, p[2]); scene.add(g); W.rack = g;
    for (const x of [-42, 42]) for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 54 * k, 0.07), wood); post.position.set(x * k, 27 * k, s * 0.4); g.add(post); }
    for (const y of [44, 22]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(100 * k, 0.06, 0.9), wood); bar.position.y = y * k; g.add(bar); }
    W.kayaks = [];
    for (const [y, col] of [[50, '#f6c95a'], [28, '#2a7f86']]) { const kk = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshStandardNodeMaterial({ color: col, roughness: 0.4 })); kk.scale.set(62 * k, 7 * k, 0.32); kk.position.y = y * k; g.add(kk); W.kayaks.push(kk); } }
  { // volleyball net
    const [a, b] = SET.net, z = -a[2], k = z / F, g = new THREE.Group(); scene.add(g); W.net = g;
    for (const p of [a, b]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 102 * k, 6), new THREE.MeshStandardNodeMaterial({ color: 0x2b2622 })); pole.position.set(p[0], 51 * k, p[2]); g.add(pole); }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(b[0] - a[0], 30 * k), netMat()); net.position.set((a[0] + b[0]) / 2, (102 - 15 - 4) * k, a[2]); g.add(net); }
  { // the carved park sign: POMPS POND
    const z = -at(1120, 918)[2], k = z / F, s = signBoard(['POMPS POND'], 180 * k, 58 * k, '#7a5234', '#f3e3b8', (918 - 878) * k); const p = at(1120, 918); s.position.set(p[0], 0, p[2]); scene.add(s); W.sign = s; W.tap3d.push([s.children[0], [1120, 849]]); }
  // the maple (left, front) and the evergreen (right, front) of the drawing; the evergreen is DOGWALK's pine
  W.maple = maple(scene, at(250, 1070), 4.4); W.tap3d.push([W.maple.children[1], [250, 700]]);

  // ---- DOGWALK's paper-cut models
  const kit = await loadKit(BASE + 'dw/kit.glb');
  W.kit = kit;
  const place = (item, list, opt = {}) => { const K = kit[item]; if (!K || !list.length) return null; const grp = new THREE.Group(); grp.name = item; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (const part of K) { const im = new THREE.InstancedMesh(part.geo, part.mat, list.length); list.forEach(([x, y, z, sc, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); s.setScalar(sc); p.set(x, y, z); im.setMatrixAt(i, M.compose(p, q, s)); });
      im.castShadow = !!opt.shadow && !!Q.shadows; im.receiveShadow = !!Q.shadows; im.computeBoundingSphere(); grp.add(im); }
    scene.add(grp); W.groups[item] = grp; return grp; };
  const pt = (x, z, sc, ry = rr(0, 6.28)) => [x, height(x, z) - 0.05, z, sc, ry];
  { // the evergreen of the drawing: about 4.2 m tall at its spot in front of the bathhouse
    const p = at(1470, 1050); place('pine', [[p[0], 0, p[2], 0.56, 0.4]], { shadow: true }); W.evergreen = W.groups.pine; W.groups.pine = null; }
  // where woods may grow: not in the water, on the beach, the roads, the lot, by the bathhouse or in front of Mom's view
  const open = (x, z, pad = 0) => !inPond(x, z) && shoreDist(x, z) > 2.5 + pad * 0.3 && W.sandK(x, z) < 0.05 && lineDist(DRIVE, x, z) > 7 + pad && lineDist(ROAD, x, z) > 6 + pad && lineDist(W.abbot, x, z) > 7 + pad
    && ((x - LOT.x) / (LOT.rx + 7 + pad)) ** 2 + ((z - LOT.z) / (LOT.rz + 7 + pad)) ** 2 > 1 && !(x > -2 && x < 36 && z > -30 && z < 16) && !(x > -50 && x < 40 && z > -14 && z < 20) && !(Math.abs(x + 32) < 8 && z < -10 && z > -50);
  const scatter = (n, pick, sc, pad = 0) => { const out = []; let tries = 0; while (out.length < n && tries++ < n * 40) { const [x, z] = pick(); if (open(x, z, pad)) out.push(pt(x, z, sc())); } return out; };
  const nearWay = () => { const P = rnd() < 0.72 ? DRIVE : rnd() < 0.5 ? ROAD : W.abbot, i = Math.floor(rnd() * (P.length - 1)), u = rnd(), a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, side = rnd() < 0.5 ? -1 : 1, off = rr(8, 26) * side; return [a[0] + dx * u - dz / l * off, a[1] + dz * u + dx / l * off]; };
  const ring = () => { const i = Math.floor(rnd() * POND.length), a = POND[i], b = POND[(i + 1) % POND.length], u = rnd(), x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, cx = -20, cz = -80, dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, o = rr(4, 34); return [x + dx / l * o, z + dz / l * o]; };
  const near = () => rnd() < 0.55 ? nearWay() : ring();
  place('pine', scatter(Q.pines, near, () => rr(0.75, 1.25), 1), { shadow: true });
  const birches = scatter(Q.birches, near, () => rr(0.8, 1.2));
  ['birchA', 'birchB', 'birchC'].forEach((k, i) => place(k, birches.filter((_, j) => j % 3 === i), { shadow: true }));
  const shrubs = scatter(Q.shrubs, () => rnd() < 0.5 ? nearWay() : [rr(-140, 60), rr(-60, 110)], () => rr(0.8, 1.6), -3);
  ['bush', 'dogwoodA', 'dogwoodB', 'dogwoodC', 'fanA', 'fanB', 'bushlet'].forEach((k, i) => place(k, shrubs.filter((_, j) => j % 7 === i)));
  place('boulder', scatter(Q.rocks, near, () => rr(0.5, 1.4), -2)); place('stump', scatter(Q.rocks / 2, near, () => rr(0.7, 1.2), -2)); W.groups.stumpSnow = place('stumpSnow', []);
  place('root', scatter(Q.rocks / 2, near, () => rr(0.8, 1.3), -2));
  // grass tufts along the edges of the beach, the lot, the roads and the bathhouse lawn
  { const tufts = []; let tries = 0; while (tufts.length < Q.grass && tries++ < Q.grass * 30) { const r = rnd(); let x, z;
      if (r < 0.35) [x, z] = nearWay(); else if (r < 0.6) { x = rr(-75, 40); z = rr(10, 40); } else if (r < 0.8) { x = rr(8, 45); z = rr(-45, -14); } else { x = LOT.x + rr(-LOT.rx - 12, LOT.rx + 12); z = LOT.z + rr(-LOT.rz - 12, LOT.rz + 12); }
      if (inPond(x, z) || W.sandK(x, z) > 0.3 || inLot(x, z) || lineDist(DRIVE, x, z) < 3.6 || lineDist(ROAD, x, z) < 3 || (x > 3 && x < 28 && z > -22.5 && z < -12)) continue;
      if (x > -12 && x < 12 && z > -8 && z < 9) continue;   // keep tufts out of the front of Mom's view
      tufts.push(pt(x, z, rr(0.8, 1.5))); }
    ['grassA', 'grassB', 'grassC', 'grassD', 'grassE'].forEach((k, i) => place(k, tufts.filter((_, j) => j % 5 === i))); W.grass = ['grassA', 'grassB', 'grassC', 'grassD', 'grassE'].map((k) => W.groups[k]); }
  // far woods: cheap cones and crowns all round, so the pond and the driveway sit in a forest
  farWoods(scene, W, open, Q);
  // the snowman (December and snowy days), by the bathhouse lawn
  { W.snowman = place('snowman', [[30, height(30, -9), -9.5, 1.0, -0.6]], { shadow: true }); }
  return W;
}

// ---- season and light, each frame
const mixC = (w, i) => { const c = new THREE.Color(0, 0, 0), t = new THREE.Color(); let s = 0; for (const k of ['winter', 'spring', 'summer', 'fall']) { if (!w[k]) continue; t.set(PAL[k][i]); c.r += t.r * w[k]; c.g += t.g * w[k]; c.b += t.b * w[k]; s += w[k]; } return s ? c.multiplyScalar(1 / s) : t.set(PAL.summer[i]); };
export function updateWorld(W, st, t) {
  const w = st.w, snow = st.snow, night = st.night;
  U.grass.value.copy(mixC(w, 0)); U.sand.value.copy(mixC(w, 1)); U.crownA.value.copy(mixC(w, 2)); U.crownB.value.copy(mixC(w, 3)); U.water.value.copy(mixC(w, 4));
  const top = mixC(w, 5), low = mixC(w, 6); U.skyTop.value.copy(top); U.skyLow.value.copy(low);
  U.snow.value = snow; U.ice.value = st.ice; U.night.value = night; U.crownK.value = 1 - smooth(0.35, 0.75, w.winter || 0);
  W.scene.fog.color.copy(low).multiplyScalar(1 - night * 0.8);
  W.hemi.intensity = 1.25 * (1 - night * 0.75); W.hemi.color.copy(top).lerp(new THREE.Color(0x24306a), night);
  W.sun.intensity = 2.4 * (1 - night * 0.92) * (1 - (st.rain || 0) * 0.5); W.sun.color.set(night > 0.2 ? 0x9fb0ff : 0xfff1d8);
  const lit = smooth(0.25, 0.6, night); for (const l of W.lamps) l.userData.glow.material.emissiveIntensity = 0.2 + lit * 2.4; U.lampK.value = lit;
  for (const win of W.windows) if (win && win.material) { win.material.emissive = win.material.emissive || new THREE.Color(); win.material.emissive.set(0xffd690); win.material.emissiveIntensity = lit * 1.6; }
  for (const g of W.grass) if (g) g.visible = snow < 0.65;
  if (W.snowman) W.snowman.visible = snow > 0.35 || st.dec;
  if (W.groups.stumpSnow) W.groups.stumpSnow.visible = snow > 0.5;
  if (W.rope) W.rope.visible = (w.winter || 0) < 0.5; if (W.float) W.float.visible = (w.winter || 0) < 0.5;
  if (W.kayaks) for (const k of W.kayaks) k.visible = (w.winter || 0) < 0.5;
  if (W.crowns) { W.crowns.visible = U.crownK.value > 0.02; W.crowns.scale.setScalar(1); }
  if (W.maple) W.maple.userData.crown.visible = U.crownK.value > 0.02;
}

// ---- helpers
function ribbon(P, wdt, lift, mat, shadow) {
  const pos = [], uvs = [], idx = []; let L = 0;
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    for (const s of [-1, 1]) { const x = P[i][0] + nx * wdt / 2 * s, z = P[i][1] + nz * wdt / 2 * s; pos.push(x, Math.max(height(x, z), height(P[i][0], P[i][1])) + lift, z); uvs.push((s + 1) * wdt / 4, L / 2); } }
  for (let i = 0; i < P.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = !!shadow; return m;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function textPlane(txt, w, h, bg, fg, fs = 0.62) {
  const t = canvasTex(Math.round(256 * w / h), 256, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = `bold ${Math.round(H * fs)}px Georgia, Gelasio, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + H * 0.04); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.85 }));
}
function plane(w, h, col) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ color: col, roughness: 0.7 })); }
function woodMat(col) { const m = new THREE.MeshStandardNodeMaterial({ color: col, roughness: 0.85 }); return m; }
function clap(col) { const t = canvasTex(64, 256, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(141,127,102,0.35)'; g.lineWidth = 3; for (let y = 8; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1.2); return new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.85 }); }
function awning(w, h) { const t = canvasTex(256, 64, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbf8ee' : '#d8453a'; g.fillRect(i * W / 8, 0, W / 8, H); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })); m.rotation.x = -0.5; m.position.z = 0.3; const g = new THREE.Group(); g.add(m); return g; }
function netMat() { const t = canvasTex(128, 32, (g, W, H) => { g.strokeStyle = 'rgba(30,30,30,0.9)'; g.lineWidth = 2; for (let x = 0; x <= W; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y <= H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, W, 4); }); return new THREE.MeshBasicNodeMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }); }
function hipRoof(w, d, h) { const g = new THREE.BufferGeometry(), r = Math.min(w, d) / 2, x = w / 2, z = d / 2, rx = Math.max(0, x - r);
  const v = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-rx, h, 0], [rx, h, 0]], f = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [2, 1, 5], [0, 3, 4]], p = [];
  for (const tri of f) for (const i of tri) p.push(...v[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const uvs = []; for (let i = 0; i < p.length; i += 3) uvs.push(p[i] / 3, (p[i + 1] + p[i + 2]) / 3); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); return g; }
function house(w, h, d, wall, roof) { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), clap(wall)); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
  const rm = new THREE.MeshStandardNodeMaterial({ color: roof, roughness: 0.9 }); rm.colorNode = mix(new THREE.Color(roof), vec3(0.97, 0.98, 1), U.snow.mul(0.9)); const r = new THREE.Mesh(hipRoof(w + 0.5, d + 0.5, h * 0.45), rm); r.position.y = h; r.castShadow = true; g.add(r);
  const win = plane(w * 0.35, h * 0.25, '#9fc4d4'); win.position.set(0, h * 0.62, d / 2 + 0.01); g.add(win); g.userData.win = [win]; return g; }
function signBoard(lines, w, h, bg, fg, post = 0.6) {
  const g = new THREE.Group(), t = canvasTex(Math.round(256 * w / h), 256, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * H / 6); c.lineTo(W, i * H / 6 + 4); c.stroke(); }
    lines.forEach((s, i) => { const fs = i ? H * 0.2 : H * (lines.length > 1 ? 0.42 : 0.5); c.font = `bold ${Math.round(fs)}px Georgia, Gelasio, "Times New Roman", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const y = lines.length > 1 ? (i ? H * 0.76 : H * 0.38) : H / 2;
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText(s, W / 2 + 3, y + 3); c.fillStyle = fg; c.fillText(s, W / 2, y); }); });
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, Math.max(0.06, h * 0.12)), [0, 0, 0, 0, 1, 1].map((k) => new THREE.MeshStandardNodeMaterial(k ? { map: t, roughness: 0.8 } : { color: bg, roughness: 0.9 })));
  board.position.y = post + h / 2; board.castShadow = true; g.add(board);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.08, w * 0.06), post + h * 0.9, Math.max(0.08, w * 0.06)), new THREE.MeshStandardNodeMaterial({ color: 0x5e3f28, roughness: 0.9 })); p.position.set(s * (w / 2 - w * 0.13), (post + h * 0.9) / 2, -0.03); g.add(p); }
  return g;
}
function boat(len, h, col) { const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-len / 2, h); sh.lineTo(len / 2, h); sh.lineTo(len * 0.36, 0); sh.lineTo(-len * 0.36, 0); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len * 0.32, bevelEnabled: false }); geo.translate(0, 0, -len * 0.16); const hull = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ color: col, roughness: 0.5 })); hull.castShadow = true; g.add(hull);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.02, len * 0.28), new THREE.MeshStandardNodeMaterial({ color: 0x6b4a32 })); inside.position.y = h * 0.75; g.add(inside);
  for (const u of [-0.15, 0.15]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, len * 0.3), woodMat('#c9a06a')); seat.position.set(u * len, h * 0.85, 0); g.add(seat); } return g; }
function guardChair(p, sc, scene, W) {
  const g = new THREE.Group(), m = new THREE.MeshStandardNodeMaterial({ color: 0xf4f1ea, roughness: 0.7 }), k = sc * 0.55; g.position.set(p[0], height(p[0], p[2]), p[2]); g.scale.setScalar(sc / 0.55 * 0.55); scene.add(g);
  const leg = new THREE.BoxGeometry(0.08, 1.15, 0.08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(leg, m); l.position.set(sx * 0.42, 0.55, sz * 0.32); l.rotation.z = sx * -0.2; l.rotation.x = sz * 0.12; g.add(l); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.5), m); seat.position.y = 1.12; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.06), m); back.position.set(0, 1.42, -0.24); g.add(back);
  const word = textPlane('GUARD', 0.56, 0.18, '#f4f1ea', '#d8453a', 0.8); word.position.set(0, 1.42, -0.2); g.add(word);
  for (const y of [0.34, 0.68]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.05), m); r.position.set(0, y, 0.34); g.add(r); }
  g.traverse((o) => { o.castShadow = true; });
  if (sc > 1) { const um = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 10, 1, true), new THREE.MeshStandardNodeMaterial({ color: 0xd8453a, side: THREE.DoubleSide })); um.position.y = 2.2; g.add(um); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2), m); pole.position.y = 1.7; g.add(pole); }
  return g;
}
function lampHead() { const g = new THREE.Group(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardNodeMaterial({ color: 0xfff1c0, emissive: 0xffd690, emissiveIntensity: 0.2 })); g.add(glow); g.userData.glow = glow; return g; }
function lamp(scene, W, x, z) { const g = new THREE.Group(), y = height(x, z), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.5, 6), new THREE.MeshStandardNodeMaterial({ color: 0x3a3a3a, roughness: 0.6 }));
  pole.position.y = 2.75; g.add(pole); const head = lampHead(); head.position.set(0, 5.5, 0); head.userData.glow.scale.set(1.6, 0.8, 1.6); g.add(head); g.position.set(x, y, z); scene.add(g); W.lamps.push(head); return g; }
function maple(scene, p, h) {
  const g = new THREE.Group(), bark = new THREE.MeshStandardNodeMaterial({ color: 0x5a3e2a, roughness: 1 }); g.position.set(p[0], 0, p[2]); scene.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, h * 0.6, 8), bark); trunk.position.y = h * 0.3; trunk.castShadow = true; g.add(trunk);
  for (const [a, l] of [[0.7, 1.4], [-0.6, 1.2], [2.4, 1.1], [-2.2, 1.3]]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, l, 6), bark); br.position.set(Math.cos(a) * 0.4, h * 0.6, Math.sin(a) * 0.4); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); g.add(br); }
  const crown = new THREE.Group(), m = new THREE.MeshStandardNodeMaterial({ roughness: 1 }); m.colorNode = mix(U.crownA, U.crownB, positionLocal.y.mul(0.8).add(0.3).clamp(0, 1));
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m), a = i / 9 * 6.28; b.position.set(Math.cos(a) * 1.0 * (i % 2 ? 1 : 0.6), h * 0.72 + Math.sin(i * 2.1) * 0.5, Math.sin(a) * 0.9); b.scale.setScalar(0.9 + (i % 3) * 0.2); b.castShadow = true; crown.add(b); }
  g.add(crown); g.userData.crown = crown; return g;
}
async function loadKit(url) {
  const gl = await new GLTFLoader().loadAsync(url), kit = {}; gl.scene.updateMatrixWorld(true);
  for (const root of gl.scene.children) { if (!/^K-/.test(root.name)) continue; const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), byMat = new Map();
    root.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const keep = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) if (geo.attributes[a]) keep.setAttribute(a, geo.attributes[a]); if (!keep.attributes.uv) keep.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); if (!keep.attributes.normal) keep.computeVertexNormals();
      keep.setIndex(geo.index); const geos = ms.length > 1 && geo.groups.length ? geo.groups.map((gr) => { const g2 = keep.clone(); g2.setIndex(Array.from(geo.index.array.slice(gr.start, gr.start + gr.count))); return [ms[gr.materialIndex], g2]; }) : [[ms[0], keep]];
      for (const [mat, g2] of geos) { if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat).push(g2.index ? g2 : g2); } });
    kit[root.name.slice(2)] = [...byMat].map(([mat, list]) => { const geo = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g), false); if (mat.alphaTest > 0 || mat.transparent) { mat.transparent = false; mat.alphaTest = Math.max(mat.alphaTest, 0.42); } mat.side = THREE.DoubleSide; return { geo, mat }; }); }
  return kit;
}
function farWoods(scene, W, open, Q) {
  const cone = new THREE.ConeGeometry(2.2, 8, 7); cone.translate(0, 6, 0); const top = new THREE.ConeGeometry(1.5, 5, 7); top.translate(0, 10, 0); const pineG = mergeGeometries([cone, top]);
  const trunkG = new THREE.CylinderGeometry(0.22, 0.3, 4, 5); trunkG.translate(0, 2, 0); const crownG = new THREE.IcosahedronGeometry(3, 0); crownG.translate(0, 6.5, 0);
  const pm = new THREE.MeshStandardNodeMaterial({ roughness: 1, flatShading: true }); pm.colorNode = mix(vec3(0.19, 0.33, 0.22), vec3(0.92, 0.94, 0.96), U.snow.mul(0.55));
  const cm = new THREE.MeshStandardNodeMaterial({ roughness: 1, flatShading: true }); cm.colorNode = mix(U.crownA, U.crownB, attribute('vary', 'float'));
  const tm = new THREE.MeshStandardNodeMaterial({ color: 0x8e8478, roughness: 1 });
  const pts = []; let tries = 0; while (pts.length < Q.far && tries++ < Q.far * 30) { const x = rr(-330, 170), z = rr(-220, 250); if (!open(x, z, 4)) continue; if (Math.hypot(x, z) < 70 && z > -60) continue; pts.push([x, height(x, z) - 0.2, z, rr(0.7, 1.4), rr(0, 6.28)]); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const pines = pts.filter((_, i) => i % 5 < 2), dec = pts.filter((_, i) => i % 5 >= 2);
  const mk = (geo, mat, list, sx = 1) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, sc, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); s.set(sc * sx, sc, sc * sx); p.set(x, y, z); im.setMatrixAt(i, M.compose(p, q, s)); }); im.computeBoundingSphere(); scene.add(im); return im; };
  mk(pineG, pm, pines); mk(trunkG, tm, dec);
  const vary = new Float32Array(dec.length); for (let i = 0; i < vary.length; i++) vary[i] = rnd(); const cg = crownG.clone(); const crowns = mk(cg, cm, dec); crowns.geometry.setAttribute('vary', new THREE.InstancedBufferAttribute(vary, 1));
  W.crowns = crowns;
}
