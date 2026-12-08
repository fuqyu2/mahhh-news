// What things are made of. One material covers the whole street: every corner of every triangle carries a colour
// and a small code saying what it is (matte, snow, glowing, a painted sign), exactly as the game's street builder writes them.
// The light is not Three's stock rig: direct sun comes from one shadow-casting light whose colour dims under passing cloud,
// and everything else (the blue of shade, the warm bounce off the snow, glints, glow) is written out below.
import * as THREE from 'three/webgpu';
import { Fn, attribute, userData, texture, vec2, vec3, vec4, fract, screenCoordinate, float, step, mix, pow, max, dot, floor, sin, normalWorld, positionWorld, cameraPosition, cameraViewMatrix, normalize, smoothstep, uniform, length, clamp } from 'three/tsl';
import { atm, hash2, vnoise, cloudShade } from './atmosphere.js';

export const look = { glowGain: uniform(5.0), sparkle: uniform(1.0), relief: uniform(1.0), cut: uniform(new THREE.Vector4()), cutHalf: uniform(0), cutTop: uniform(0) };   // cut: where the railroad runs under the bridge (x, z, and the road's direction there)

/* light that is not straight from the sun, for a surface facing n */
export const ambient = Fn(([n]) => {
  const up = n.y.mul(0.5).add(0.5);
  return mix(atm.gndAmb, atm.skyAmb, up);
});

export function makeWorldMaterial(sheet, opts = {}) {
  const open = opts.open; opts = Object.assign({}, opts); delete opts.open;
  const m = new THREE.MeshPhysicalNodeMaterial(opts);   // physical only for the clear top layer the snow crystals flash in
  const g = attribute('gloss', 'float'), vc = attribute('acol', 'vec3'), tint = userData('tint', 'color');
  const white = step(2.97, vc.x.add(vc.y).add(vc.z));
  const isSign = step(9.5, g), isGlow = step(1.5, g).mul(step(g, 9.5)), isSnow = step(0.5, g).mul(step(g, 1.5));
  const paint = pow(vc.mul(mix(vec3(1), tint, white)), vec3(2.2));
  const sign = texture(sheet, vc.xy);
  // snow is never one flat white: wind packs it in long soft bands, and fresh fall is a touch brighter
  const drift = vnoise(positionWorld.xz.mul(0.22)).mul(0.6).add(vnoise(positionWorld.xz.mul(1.7)).mul(0.4));
  const snowAlb = paint.mul(drift.mul(0.10).add(0.90));
  const albedo = mix(mix(paint, snowAlb, isSnow), sign.rgb, isSign);
  m.colorNode = vec4(albedo.mul(isGlow.mul(-0.85).add(1)), mix(float(1), sign.a, isSign));
  m.alphaTest = 0.5;
  const n0 = normalWorld, v = normalize(cameraPosition.sub(positionWorld)), dist = length(cameraPosition.sub(positionWorld));
  // snow with depth: wind-carved swells and ripples tilt the surface, so a low sun rakes across it and picks out its shape
  const flat = isSnow.mul(smoothstep(0.55, 0.85, n0.y)), near = smoothstep(70, 12, dist);
  // three trains of wind waves, their crests bent by a slow warp so no two stretches match; the slope is worked out exactly (no grid)
  const pq = positionWorld.xz, warp = vnoise(pq.mul(0.28)).mul(5.0).add(vnoise(pq.mul(0.9).add(3.3)).mul(1.4));
  const wave = (kx, kz, amp, ph) => { const k = vec2(kx, kz); return k.mul(sin(dot(pq, k).add(warp.mul(ph)).add(ph * 2.3 + Math.PI / 2)).mul(amp)); };   // the slope of amp sin(k.p + warp): amp k cos(...)
  const slope = wave(0.82, 0.31, 0.2, 1.0).add(wave(-1.1, 2.9, 0.035, 1.6)).add(wave(6.4, 4.1, 0.012, 1.3).mul(near)).add(wave(31, 17, 0.0022, 2.1).mul(smoothstep(22, 5, dist)));
  const n1 = normalize(n0.sub(vec3(slope.x, 0, slope.y).mul(look.relief).mul(flat)));
  // crystals: a few tiny mirrors in each patch of snow, each tipped its own way. One flashes only when the sun, the crystal
  // and the eye line up, so the sparkle follows the sun's angle and the shadows, and drifts as you move, like real snow
  const cs = positionWorld.mul(22), cell = floor(cs), r = hash2(cell.xz.add(cell.y.mul(7.3))), r2 = hash2(cell.xz.add(vec2(17.1, 3.7))), r3 = hash2(cell.zx.add(vec2(5.3, 29.1)));
  const spot = smoothstep(0.2, 0.04, length(fract(cs.xz).sub(vec2(r2, r3).mul(0.5).add(0.25))));
  const xtal = step(float(1).sub(look.sparkle.mul(0.4)), r).mul(spot).mul(flat).mul(smoothstep(40, 6, dist));
  const facet = normalize(n1.mul(0.55).add(vec3(r2.sub(0.5), fract(r.mul(7.1)).sub(0.5), r3.sub(0.5)).mul(2.0)));   // crystals lie every which way
  // the snow itself keeps its smooth shading; the crystals live in a thin clear layer on top, so they only ever add light
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(n1, 0)).xyz);
  m.roughnessNode = mix(float(0.92), float(0.62), isSnow);
  // a crystal flashes when it sits near the mirror angle between the sun and the eye. The flash itself is drawn by the sun light,
  // so it carries the sun's colour, dies in shadow and under cloud, and goes amber at sunset
  const half = normalize(atm.sunDir.add(v)), aim = smoothstep(0.968, 0.997, dot(facet, half));
  m.clearcoatNode = xtal.mul(aim); m.clearcoatRoughnessNode = float(0.09);
  m.clearcoatNormalNode = normalize(cameraViewMatrix.mul(vec4(half, 0)).xyz);
  m.metalnessNode = float(0);
  // shade on snow keeps some of the sky's colour inside it; that is what makes winter shadows blue
  const amb = ambient(n1).mul(mix(vec3(1), vec3(0.97, 1.0, 1.04), isSnow));
  // a soft sheen where snow turns away from the eye
  const rim = pow(float(1).sub(max(dot(n1, v), 0)), 3).mul(isSnow).mul(0.10);
  const lit = albedo.mul(amb).mul(isGlow.oneMinus()).add(atm.skyAmb.mul(rim));
  const glow = paint.mul(isGlow).mul(look.glowGain).mul(atm.dusk.mul(1.5).add(1));     // windows and lamps: real light sources for the bloom
  m.emissiveNode = lit.add(glow);
  // dissolving in and out: a fine screen-door, so a detailed tree can take a simple one's place without a cut
  const fade = userData('fade', 'float'), ign = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))));
  const solid = fade.greaterThan(ign.mul(0.98).add(0.01));
  if (open) {   // the ground is left open over the railroad cut, either side of the bridge deck
    const d = positionWorld.xz.sub(look.cut.xy), u = d.x.mul(look.cut.z).add(d.y.mul(look.cut.w)), w = d.x.mul(look.cut.w).sub(d.y.mul(look.cut.z)).abs();
    const inCut = u.abs().lessThan(look.cutHalf).and(w.greaterThan(4.05)).and(w.lessThan(70)).and(positionWorld.y.lessThan(look.cutTop));
    m.maskNode = solid.and(inCut.not());
  } else m.maskNode = solid;
  return m;
}

/* marks on the snow: paw prints, the ring under the finger, the trail that shows the way */
export function makeDecalMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const tint = userData('tint', 'color'), a = userData('alpha', 'float');
  m.colorNode = vec4(pow(tint, vec3(2.2)).mul(ambient(vec3(0, 1, 0)).add(atm.sunColor.mul(0.35))), a);
  return m;
}

/* a patch of sunlight on the ground: it multiplies what is under it */
export function makeSunPatchMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.AdditiveBlending });
  const vc = attribute('acol', 'vec3');
  m.colorNode = vec4(pow(vc, vec3(2.2)).mul(vec3(1.0, 0.8, 0.45)).mul(0.55), 1);
  m.fog = false;
  return m;
}

/* the glow where she can hop onto a ride: light, added to what is under it, bright enough to bloom */
export function makeGlowMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const vc = attribute('acol', 'vec3'), a = userData('alpha', 'float');
  m.colorNode = vec4(pow(vc, vec3(2.2)).mul(vec3(1.0, 0.78, 0.36)).mul(a).mul(3.2), 1);
  m.fog = false;
  return m;
}
