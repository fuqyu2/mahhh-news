// The sky dome and the falling snow.
import * as THREE from 'three/webgpu';
import { Fn, vec3, vec4, float, normalize, positionLocal, instanceIndex, fract, sin, cos, mod, uniform, smoothstep, length, cameraPosition, uv, vec2, dot, mix } from 'three/tsl';
import { atm, skyColor } from './atmosphere.js';

export function makeSky(scene) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
  m.colorNode = vec4(skyColor(normalize(positionLocal)), 1);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  return dome;
}

/* Snow in the air: a box of flakes that travels with the camera and wraps round, so there is always snow near the lens
   and none is ever wasted far away. Each flake's path is worked out on the GPU from its number alone. */
export class Snowfall {
  constructor(scene, max) {
    this.center = uniform(new THREE.Vector3()); this.wind = uniform(new THREE.Vector3()); this.t = uniform(0); this.density = uniform(0); this.box = uniform(34);
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const id = float(instanceIndex), h = (k) => fract(sin(id.mul(k).add(k * 3.7)).mul(43758.5453));
    const seed = vec3(h(12.9898), h(78.233), h(37.719)), w = h(53.137);
    const b = vec3(this.box, this.box.mul(0.55), this.box);
    const drift = vec3(sin(this.t.mul(1.3).add(w.mul(61))).mul(0.35), w.mul(0.6).add(0.9).mul(this.t).negate(), cos(this.t.mul(1.1).add(w.mul(37))).mul(0.35));
    const p = seed.mul(b).add(this.wind.mul(this.t)).add(drift);
    const wrapped = mod(p.sub(this.center).add(b.mul(0.5)), b).sub(b.mul(0.5)).add(this.center);
    m.positionNode = wrapped;
    const dist = length(wrapped.sub(cameraPosition));
    m.scaleNode = w.mul(0.035).add(0.035);
    const c = uv().sub(0.5), r = dot(c, c);
    const on = smoothstep(this.density.add(0.02), this.density.sub(0.02), w);                // fewer flakes when the fall is light
    const fade = float(1).sub(smoothstep(atm.fogRange.x.mul(0.4), atm.fogRange.y.mul(0.6), dist)).mul(smoothstep(0.6, 1.6, dist));
    m.colorNode = vec4(mix(atm.skyAmb, vec3(1), 0.55).mul(1.6).add(atm.sunColor.mul(0.25)), smoothstep(0.25, 0.04, r).mul(on).mul(fade).mul(0.9));
    this.sprite = new THREE.Sprite(m); this.sprite.count = max; this.sprite.frustumCulled = false; this.sprite.renderOrder = 8; scene.add(this.sprite);
  }
  update(G, cam, K, count) {
    const tg = cam.target, ey = cam.eye; this.center.value.set(tg[0] + (ey[0] - tg[0]) * 0.45, tg[1] + (ey[1] - tg[1]) * 0.45, tg[2] + (ey[2] - tg[2]) * 0.45);
    this.wind.value.set(K.wind[0], K.wind[1], K.wind[2]); this.t.value = G.t; this.density.value = K.snow; this.sprite.visible = K.snow > 0.01; this.sprite.count = count;
  }
}
