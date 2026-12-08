// What things are made of. One material covers the whole street: every corner of every triangle carries a colour
// and a small code saying what it is (matte, snow, glowing, a painted sign), exactly as the game's street builder writes them.
// The light is not Three's stock rig: direct sun comes from one shadow-casting light whose colour dims under passing cloud,
// and everything else (the blue of shade, the warm bounce off the snow, glints, glow) is written out below.
import * as THREE from 'three/webgpu';
import { Fn, attribute, userData, texture, vec2, vec3, vec4, fract, screenCoordinate, float, step, mix, pow, max, dot, floor, sin, normalWorld, positionWorld, cameraPosition, normalize, smoothstep, uniform } from 'three/tsl';
import { atm, hash2, vnoise, cloudShade } from './atmosphere.js';

export const look = { glowGain: uniform(5.0), sparkle: uniform(1.0), cut: uniform(new THREE.Vector4()), cutHalf: uniform(0), cutTop: uniform(0) };   // cut: where the railroad runs under the bridge (x, z, and the road's direction there)

/* light that is not straight from the sun, for a surface facing n */
export const ambient = Fn(([n]) => {
  const up = n.y.mul(0.5).add(0.5);
  return mix(atm.gndAmb, atm.skyAmb, up);
});

export function makeWorldMaterial(sheet, opts = {}) {
  const open = opts.open; opts = Object.assign({}, opts); delete opts.open;
  const m = new THREE.MeshStandardNodeMaterial(opts);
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
  m.roughnessNode = mix(float(0.92), float(0.62), isSnow);
  m.metalnessNode = float(0);
  const n = normalWorld, v = normalize(cameraPosition.sub(positionWorld));
  // shade on snow keeps some of the sky's colour inside it; that is what makes winter shadows blue
  const amb = ambient(n).mul(mix(vec3(1), vec3(0.94, 1.0, 1.08), isSnow));
  // sun glinting off single crystals: a sparse grid of cells, each flashing as the eye moves past
  const cell = floor(positionWorld.mul(26)), r = hash2(cell.xz.add(cell.y.mul(7.3)));
  const tw = pow(max(sin(r.mul(90).add(dot(cameraPosition, vec3(1.3, 0.7, 1.1)).mul(3)).add(atm.time.mul(0.8))), 0), 12);
  const glint = vec3(1, 0.97, 0.9).mul(step(0.988, r)).mul(tw).mul(atm.sunny).mul(cloudShade(positionWorld)).mul(max(n.y, 0)).mul(isSnow).mul(look.sparkle).mul(6);
  // a soft sheen where snow turns away from the eye
  const rim = pow(float(1).sub(max(dot(n, v), 0)), 3).mul(isSnow).mul(0.10);
  const lit = albedo.mul(amb).mul(isGlow.oneMinus()).add(atm.skyAmb.mul(rim));
  const glow = paint.mul(isGlow).mul(look.glowGain).mul(atm.dusk.mul(1.5).add(1));     // windows and lamps: real light sources for the bloom
  m.emissiveNode = lit.add(glow).add(glint);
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
