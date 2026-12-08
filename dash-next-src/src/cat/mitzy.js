// Mitzy. Her sculpted body, her 26 bones and her coat are the game's own; here they are drawn with TSL.
// The fur is shells: the body drawn again and again, each copy pushed a little further out along the lie of the hair,
// with a noise map deciding where a hair stands and how long it is. All the shells go to the GPU as one instanced draw,
// so more or fewer layers (the quality tiers) cost nothing to switch and nobody sees it happen.
// She is lit by the same sun and sky as the street, plus a thin rim of light so a black cat never sinks into her own shadow.
import * as THREE from 'three/webgpu';
import { Fn, attribute, uniform, uniformArray, texture, vec2, vec3, vec4, float, int, dot, mix, max, pow, fract, smoothstep, normalize, clamp, instanceIndex, varying, cameraPosition, normalView, normalWorld, positionWorld, Discard, abs, sin, cos, floor, atan, length, step, reflect, cross } from 'three/tsl';
import { MitzyParts, mitzyExtras } from '../game/engine.js';
import { atm, airColor, cloudShade } from '../world/atmosphere.js';
import { ambient } from '../world/materials.js';

const NB = 26, HMAX = 0.05 * 2.75, MAX_AO = 0.7;

export class Mitzy {
  /* a: {meta, bin, noise (Texture), coat (Texture)} */
  /* opt (for a friend drawn on her body): { coat: Texture, pink: 0..1 nose, crown: false } */
  constructor(scene, a, opt = {}) {
    const mesh = a.mesh || (a.mesh = MitzyParts.parse(a.bin, a.meta)), meta = a.meta; this.opt = opt;
    this.group = new THREE.Group(); scene.add(this.group);
    this.rows = Array.from({ length: NB * 3 }, () => new THREE.Vector4());
    this.shellCount = uniform(16); this.fluff = uniform(1); this.gain = uniform(opt.gain || 3.8);   /* how much light a painted coat gives back: high for black fur, low for pale */ this.lid = uniform(0);
    const bones = uniformArray(this.rows, 'vec4'); this.bones = bones;

    /* where a point of her body is once the bones have moved it (the bones already hold her place in the world) */
    const aBone = attribute('aBone', 'vec4'), aWt = attribute('aWt', 'vec4'), aDir = attribute('aDir', 'vec3'), aUv = attribute('aUv', 'vec4');
    const row = (k) => { const b = (c) => bones.element(int(aBone[c].add(0.5)).mul(3).add(k)).mul(aWt[c]); return b('x').add(b('y')).add(b('z')).add(b('w')); };
    const skinned = (shell) => {
      const r0 = row(0), r1 = row(1), r2 = row(2);
      const P4 = vec4(attribute('position', 'vec3'), 1), N = attribute('normal', 'vec3');
      const pos = vec3(dot(r0, P4), dot(r1, P4), dot(r2, P4));
      const nor = normalize(vec3(dot(r0.xyz, N), dot(r1.xyz, N), dot(r2.xyz, N)));
      const dir = normalize(vec3(dot(r0.xyz, aDir), dot(r1.xyz, aDir), dot(r2.xyz, aDir)));
      const rel = shell ? float(instanceIndex).add(1).div(this.shellCount) : float(0);
      return { pos: shell ? pos.add(dir.mul(rel.mul(HMAX).mul(aUv.z).mul(this.fluff))) : pos, nor, rel };
    };

    const coat = opt.coat || a.coat, noise = a.noise;
    const shade = (shell) => {
      const s = skinned(shell);
      const vN = varying(s.nor), vRel = varying(s.rel), vUv = varying(aUv.xy), vLen = varying(aUv.z), vP = varying(s.pos);
      const frag = Fn(() => {
        const N = normalize(vN), V = normalize(cameraPosition.sub(vP));
        const tex = texture(coat, vUv).rgb;
        const sunK = atm.sunny.mul(cloudShade(vP)).mul(0.75).add(0.25);
        const key = clamp(dot(N, atm.sunDir).mul(0.5).add(0.5), 0, 1);
        const shortness = float(1).sub(smoothstep(0.22, 0.7, vLen));                 // short fur grows dense, so the skin never shows through it
        const dark = float(1).sub(smoothstep(0.08, 0.45, dot(tex, vec3(0.333))));
        const lift = vec3(0.010, 0.009, 0.008).mul(dark).mul(shortness).mul(key.mul(0.65).add(0.35));
        // her coat was painted for the eye, so it is shaded as painted and turned into light at the end
        const sunTint = normalize(atm.sunColor.add(0.001)).mul(1.732), skyTint = normalize(atm.skyAmb.add(0.001)).mul(1.732);
        const light = skyTint.mul(0.44).add(sunTint.mul(key.mul(0.74).mul(sunK)));
        const col = vec3(0).toVar(), alpha = float(1).toVar();
        if (!shell) col.assign(tex.mul(mix(float(MAX_AO), float(0.95), shortness)).mul(light).add(lift.mul(0.8)));
        else {
          const n = texture(noise, vUv.mul(meta.noiseScale));
          const dense = max(n.r, fract(n.g.mul(7.31).add(n.r.mul(3.17))).mul(0.5).add(0.5));
          const rel = vRel.div(max(0.01, mix(n.r, dense, shortness)));
          Discard(rel.greaterThanEqual(1));
          const ao = mix(float(MAX_AO).add(rel.mul(rel).mul((1 - MAX_AO) * 0.9)), float(1), shortness.mul(0.6));
          col.assign(tex.mul(n.g).mul(ao).mul(light));
          col.addAssign(vec3(0.105, 0.092, 0.085).mul(dark).mul(rel.mul(rel)).mul(n.g).mul(key.mul(0.65).add(0.35)).mul(mix(float(1), float(0.30), shortness)).add(lift));   // black fur catches a little light along its tips
          alpha.assign(float(1).sub(rel));
        }
        const rimK = pow(float(1).sub(abs(dot(N, V))), 3).mul(shell ? vRel.mul(0.8).add(0.2) : 0.2);
        const rim = atm.sunColor.mul(sunK).mul(0.12).add(atm.skyAmb.mul(0.30)).mul(rimK);
        return vec4(pow(max(col, 0), vec3(2.2)).mul(this.gain).add(rim), alpha);
      });
      return { position: s.pos, color: frag() };
    };

    const geo = (instanced) => {
      const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(mesh.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(mesh.nor, 3));
      g.setAttribute('aDir', new THREE.BufferAttribute(mesh.dir, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(mesh.uv4, 4));
      g.setAttribute('aBone', new THREE.BufferAttribute(mesh.bone, 4)); g.setAttribute('aWt', new THREE.BufferAttribute(mesh.wt, 4));
      g.setIndex(new THREE.BufferAttribute(mesh.idx, 1)); return g;
    };
    const body = shade(false), bm = new THREE.MeshBasicNodeMaterial();
    bm.positionNode = body.position; bm.castShadowPositionNode = body.position; bm.colorNode = body.color;
    this.body = new THREE.Mesh(geo(false), bm); this.body.frustumCulled = false; this.body.castShadow = true; this.group.add(this.body);

    const fur = shade(true), fm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true });
    fm.positionNode = fur.position; fm.colorNode = fur.color;
    this.shellGeo = geo(true); this.shellGeo.instanceCount = 16;
    this.shells = new THREE.Mesh(this.shellGeo, fm); this.shells.frustumCulled = false; this.shells.renderOrder = 5; this.group.add(this.shells);

    this.extras(a.meta);
  }

  /* her crown and nose (plain shapes that ride on her head) and her eyes (painted by a shader: iris, slit pupil, lids) */
  extras(meta) {
    const ex = mitzyExtras(meta), P = ex.plain, R = ex.R;
    const part = (from, to) => {
      const g = new THREE.BufferGeometry(), names = ['position', 'normal', 'acol', 'gloss'];
      P.list.forEach((l, i) => g.setAttribute(names[i], new THREE.BufferAttribute(new Float32Array(l[0]), l[1])));
      g.setIndex(Array.prototype.slice.call(P.idx, from, to)); return g;
    };
    const vc = attribute('acol', 'vec3'), gl = attribute('gloss', 'float');
    const pm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
    const alb = pow(mix(vc, vc.mul(vec3(16, 9, 9)), float(this.opt.pink || 0)), vec3(2.2)), metal = step(1.5, gl).mul(step(gl, 3.5));
    pm.colorNode = alb; pm.metalnessNode = metal; pm.roughnessNode = mix(float(0.55), float(0.26), metal);
    const v = normalize(positionWorld.sub(cameraPosition)), refl = reflect(v, normalWorld);
    pm.emissiveNode = alb.mul(ambient(normalWorld)).mul(metal.oneMinus()).add(alb.mul(airColor(normalize(vec3(refl.x, abs(refl.y).add(0.02), refl.z)))).mul(metal).mul(0.85));   // gold shows the sky
    this.head = new THREE.Mesh(part(this.opt.crown === false ? R.crown : R.shadow, R.nose), pm); this.head.matrixAutoUpdate = false; this.head.frustumCulled = false; this.head.castShadow = true; this.group.add(this.head);

    const E = ex.eyes, eg = new THREE.BufferGeometry(), side = new Float32Array(E.list[0][0].length / 3);
    ex.eyeRanges.forEach((r) => { for (let i = r[0]; i < r[0] + r[1]; i++) side[E.idx[i]] = r[2]; });
    eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(E.list[0][0]), 3)); eg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(E.list[1][0]), 3));
    eg.setAttribute('aLoc', new THREE.BufferAttribute(new Float32Array(E.list[2][0]), 3)); eg.setAttribute('aSide', new THREE.BufferAttribute(side, 1)); eg.setIndex(Array.from(E.idx));
    const em = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), uLid = this.lid, gain = this.gain;
    em.colorNode = Fn(() => {
      const l = normalize(attribute('aLoc', 'vec3')), q = vec2(l.x.mul(attribute('aSide', 'float')), l.y);
      const ca = Math.cos(0.07), sa = Math.sin(0.07), a = vec2(q.x.mul(ca).add(q.y.mul(sa)), q.x.mul(-sa).add(q.y.mul(ca)));
      const xx = clamp(a.x.div(0.78), -1, 1), arch = float(1).sub(xx.mul(xx)), open = float(1).sub(uLid);
      const up = pow(arch, 0.62).mul(0.62).add(a.x.mul(0.03)).mul(open).sub(uLid.mul(0.06)), lo = pow(arch, 0.66).mul(0.58).sub(a.x.mul(0.03)).mul(mix(float(1), float(0), uLid.mul(uLid))).negate();
      const inside = smoothstep(0, 0.035, up.sub(a.y)).mul(smoothstep(0, 0.035, a.y.sub(lo)));
      const g = q.div(1.16), r = length(g), ang = atan(g.y, g.x);
      const fib = sin(ang.mul(46).add(sin(ang.mul(9)).mul(2)).add(r.mul(14))).mul(0.5).add(0.5), fib2 = fract(sin(floor(ang.mul(30)).mul(127.1)).mul(43758.5453));
      const iris = mix(vec3(0.74, 0.66, 0.30), vec3(0.66, 0.61, 0.27), smoothstep(0.24, 0.42, r)).toVar();
      iris.assign(mix(iris, vec3(0.45, 0.45, 0.21), smoothstep(0.44, 0.70, r))); iris.mulAssign(fib.mul(fib2.mul(0.4).add(0.6)).mul(0.13).add(0.90));
      iris.assign(mix(iris, vec3(0.05, 0.045, 0.02), smoothstep(0.70, 0.78, r)));
      const pup = float(1).sub(smoothstep(0.88, 1.08, length(g.div(vec2(0.215, 0.36)))));
      iris.assign(mix(iris, vec3(0.022, 0.016, 0.012), pup)); iris.mulAssign(mix(float(0.42), float(1), smoothstep(0.0, 0.30, up.sub(a.y))));
      const N = normalize(normalView), wrap = clamp(dot(N, normalize(vec3(-0.4, 0.7, 0.6))), 0, 1).mul(0.28).add(0.72);
      const col = iris.mul(wrap).toVar();
      const H = normalize(normalize(vec3(-0.5, 0.75, 0.6)).add(vec3(0, 0, 1))), H2 = normalize(normalize(vec3(0.55, 0.15, 0.7)).add(vec3(0, 0, 1)));
      const sp = pow(max(dot(N, H), 0), 260).mul(1.6).add(pow(max(dot(N, H), 0), 40).mul(0.10)).add(pow(max(dot(N, H2), 0), 500).mul(0.5));
      col.addAssign(sp.mul(inside));
      const lid0 = vec3(0.060, 0.055, 0.054).mul(clamp(N.y, 0, 1).mul(0.3).add(0.8));
      const lid1 = mix(lid0, mix(vec3(0.012), lid0, smoothstep(0.0, 0.05, max(a.y.sub(up), lo.sub(a.y)))), float(1).sub(smoothstep(0.70, 0.80, abs(a.x))));
      const lid = lid1.add(vec3(0.05, 0.045, 0.043).mul(uLid).mul(arch).mul(float(1).sub(smoothstep(0.0, 0.035, abs(a.y.add(0.045))))));
      const light = normalize(atm.skyAmb.add(0.001)).mul(1.732).mul(0.5).add(normalize(atm.sunColor.add(0.001)).mul(1.732).mul(0.5).mul(atm.sunny.mul(0.6).add(0.4)));
      return vec4(pow(max(mix(lid, col, inside), 0), vec3(2.2)).mul(gain).mul(light), 1);
    })();
    this.eyes = new THREE.Mesh(eg, em); this.eyes.matrixAutoUpdate = false; this.eyes.frustumCulled = false; this.group.add(this.eyes);

    /* her whiskers and brows: fine ribbons that always face the lens, never thinner than a pixel's worth, fading to their tips */
    const Hh = ex.hairs; if (Hh && Hh.idx.length) {
      const wg = new THREE.BufferGeometry(), nm = ['position', 'aTan', 'aSide', 'aCol', 'aB'];
      Hh.list.forEach((l, i) => wg.setAttribute(nm[i], new THREE.BufferAttribute(new Float32Array(l[0]), l[1]))); wg.setIndex(Array.from(Hh.idx));
      const aB = attribute('aB', 'float'), aTan = attribute('aTan', 'vec3'), aSide = attribute('aSide', 'vec2'), aCol = attribute('aCol', 'vec4'), bones = this.bones;
      const r = (k) => bones.element(int(aB.add(0.5)).mul(3).add(k)), P4 = vec4(attribute('position', 'vec3'), 1);
      const p = vec3(dot(r(0), P4), dot(r(1), P4), dot(r(2), P4)), tg = normalize(vec3(dot(r(0).xyz, aTan), dot(r(1).xyz, aTan), dot(r(2).xyz, aTan)));
      const toEye = cameraPosition.sub(p), dist = length(toEye), across = normalize(cross(tg, toEye));
      const thin = aCol.w.mul(0.0009).mul(mix(float(1), float(0.35), aSide.y.mul(aSide.y))), half = max(thin, dist.mul(0.0004)), cover = clamp(thin.div(half), 0.18, 1);   // when a whisker is finer than a pixel it is drawn a pixel wide and fainter
      const wm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      wm.positionNode = p.add(across.mul(aSide.x).mul(half));
      const vS = varying(aSide.x), vT = varying(aSide.y), vC = varying(aCol.xyz), vD = varying(dist), vK = varying(cover);
      const wl = normalize(atm.skyAmb.add(0.001)).mul(1.732).mul(0.5).add(normalize(atm.sunColor.add(0.001)).mul(1.732).mul(0.6).mul(atm.sunny.mul(0.6).add(0.4)));
      wm.colorNode = vec4(pow(vC, vec3(2.2)).mul(gain).mul(wl), float(1).sub(vS.mul(vS)).mul(float(1).sub(smoothstep(0.55, 1.0, vT))).mul(0.8).mul(vK).mul(float(1).sub(smoothstep(5, 11, vD))));
      this.whiskers = new THREE.Mesh(wg, wm); this.whiskers.frustumCulled = false; this.whiskers.renderOrder = 6; this.group.add(this.whiskers);
    }
  }

  /* C: the game's cat. rows: her bones (26 x 3 rows of 4), headM: where her head is */
  update(C, lid, shells) {
    const r = C.rows, rows = this.rows; for (let i = 0; i < NB * 3; i++) rows[i].set(r[i * 4], r[i * 4 + 1], r[i * 4 + 2], r[i * 4 + 3]);
    this.fluff.value = C.fluff || 1; this.lid.value = lid || 0;
    if (shells !== this.shellGeo.instanceCount) { this.shellGeo.instanceCount = shells; this.shellCount.value = shells; }
    this.head.matrix.fromArray(C.headM); this.head.matrixWorldNeedsUpdate = true; this.eyes.matrix.fromArray(C.headM); this.eyes.matrixWorldNeedsUpdate = true;
  }
}

/* a friend's coat: painted on Mitzy's own layout; comes after she is walking */
export function loadCoat(url) { return new Promise((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ok(t); }, undefined, no)); }

export function loadMitzy(base, v = '') {
  const tex = (url, repeat) => new Promise((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.generateMipmaps = !!repeat; t.minFilter = repeat ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; ok(t); }, undefined, no));
  return Promise.all([fetch(base + 'mitzy.json' + v).then((r) => r.json()), fetch(base + 'mitzy.bin' + v).then((r) => r.arrayBuffer()), tex(base + 'noise.png' + v, true), tex(base + 'mitzy_coat.png' + v, false)])
    .then(([meta, bin, noise, coat]) => ({ meta, bin, noise, coat }));
}
