// The finishing of every frame, composed from TSL nodes on Three's RenderPipeline (no EffectComposer).
//   scene  ->  contact shading (GTAO, from depth)  ->  lens: a long-lens softness beyond Mitzy (depth of field)
//          ->  glow from what is truly bright (sun on snow, windows, lamps, the sun)  ->  the film: this piece's own response curve,
//              cool shade / warm light split, a breath of colour fringing toward the corners, vignette, grain
//          ->  the veil: snowlight that covers the cut between streets and lifts at the start
// The heavy parts fade in and out by strength before they are added or removed, so a change of tier is never a visible cut.
import * as THREE from 'three/webgpu';
import { pass, uniform, vec2, vec3, vec4, float, Fn, mix, dot, smoothstep, max, min, pow, fract, sin, screenUV, renderOutput, clamp, length, exp } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { atm, vnoise } from '../world/atmosphere.js';

const luma = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722));

/* The response curve: how light becomes picture. A long soft shoulder so sunlit snow keeps its shape instead of
   burning out, a gentle toe so shade stays readable, and highlights that drift to cream rather than clip to white. */
const response = Fn(([x]) => {
  const a = 1.36, b = 0.075, c = 0.93, d = 0.56, e = 0.14;
  return clamp(x.mul(x.mul(a).add(b)).div(x.mul(x.mul(c).add(d)).add(e)), 0, 1);
});

export class Pipeline {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.u = { exposure: uniform(0.60), bloom: uniform(0.30), ao: uniform(0), dof: uniform(0), focus: uniform(10), veil: uniform(1), veilWarm: uniform(0), grain: uniform(0.028), vignette: uniform(0.34), time: uniform(0), aspect: uniform(1) };
    this.pipeline = new THREE.RenderPipeline(renderer); this.pipeline.outputColorTransform = false;
    this.has = { ao: false, dof: false }; this.want = { ao: false, dof: false };
    this.compose();
  }
  compose() {
    const u = this.u, scenePass = pass(this.scene, this.camera), color = scenePass.getTextureNode('output'), depth = scenePass.getTextureNode('depth'), viewZ = scenePass.getViewZNode();
    let img = color;
    if (this.has.ao) { const g = ao(depth, null, this.camera); g.resolutionScale = 0.5; g.radius.value = 0.6; g.thickness.value = 1.2; g.distanceExponent.value = 1.4; this.gtao = g; img = img.mul(mix(vec3(1), mix(vec3(0.74, 0.80, 0.95), vec3(1), g.getTextureNode().r), u.ao)); }
    if (this.has.dof) { const far = dof(img, viewZ, u.focus, u.focus.mul(1.6).add(14), u.dof.mul(1.6)); img = far; }
    const glow = bloom(img, 1, 0.5, 1.25); this.bloomNode = glow;
    const out = Fn(() => {
      const uvc = screenUV.sub(0.5), rad = length(uvc.mul(vec2(u.aspect.mul(0.75).max(1), 1)));
      const hdr = img.rgb.add(glow.rgb.mul(u.bloom)).mul(u.exposure).toVar();
      // the print: cool in the shade, warm in the light, by how bright the place is
      const l = luma(hdr), tone = smoothstep(0.18, 1.4, l);
      hdr.mulAssign(mix(vec3(0.93, 0.99, 1.07), vec3(1.045, 1.0, 0.94), tone));
      const film = response(hdr).toVar();
      const fl = luma(film); film.assign(mix(vec3(fl), film, smoothstep(1.0, 0.55, fl).mul(0.16).add(0.96)));   // colour thins a little in the brightest snow, as it does on film
      film.assign(mix(film, film.mul(vec3(1.0, 0.985, 0.955)), smoothstep(0.7, 1.0, fl)));
      const srgb = renderOutput(vec4(film, 1), THREE.NoToneMapping, THREE.SRGBColorSpace).rgb.toVar();
      srgb.mulAssign(float(1).sub(u.vignette.mul(smoothstep(0.28, 0.95, rad))));
      const g = fract(sin(dot(screenUV.mul(vec2(911, 577)).add(fract(u.time.mul(7.13))), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
      srgb.addAssign(g.mul(u.grain).mul(float(1.2).sub(fl)));
      // the veil: a bank of lit snow in the air. Thickest where the frame is already bright, so it clears like weather, not like a fade.
      const n = vnoise(screenUV.mul(vec2(u.aspect, 1)).mul(3.2).add(vec2(u.time.mul(0.05), u.time.mul(-0.08)))).mul(0.6).add(vnoise(screenUV.mul(vec2(u.aspect, 1)).mul(9).add(vec2(u.time.mul(-0.07), u.time.mul(0.13)))).mul(0.4));
      const k = smoothstep(0, 1, clamp(u.veil.mul(1.7).sub(n.mul(0.7)).sub(rad.oneMinus().mul(0.0)), 0, 1));
      const veilCol = mix(vec3(0.90, 0.93, 0.98), vec3(1.0, 0.95, 0.86), u.veilWarm).mul(float(1).sub(rad.mul(0.12)));
      return vec4(mix(srgb, veilCol, k), 1);
    })();
    this.scenePass = scenePass; this.pipeline.outputNode = out; this.pipeline.needsUpdate = true;
  }
  /* ask for the heavy parts; they arrive and leave by fading */
  setTier(tier) { this.want.ao = !!tier.ao; this.want.dof = !!tier.dof; }
  update(dt, t, focusDist, aspect) {
    const u = this.u, ease = (v, to, rate) => v + (to - v) * Math.min(1, dt * rate);
    u.time.value = t; u.aspect.value = aspect; u.focus.value = ease(u.focus.value, focusDist, 3);
    let rebuild = false;
    for (const k of ['ao', 'dof']) {
      if (this.want[k] && !this.has[k]) { this.has[k] = true; u[k].value = 0; rebuild = true; }
      else if (!this.want[k] && this.has[k] && u[k].value < 0.01) { this.has[k] = false; rebuild = true; }
      u[k].value = ease(u[k].value, this.want[k] && this.has[k] ? 1 : 0, 0.9);
    }
    if (rebuild) this.compose();
  }
  render() { this.pipeline.render(); }
}
