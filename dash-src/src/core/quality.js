// Quality tiers. Every tier is a designed look, not a broken version of the one above it:
// the light, the colour and the air never change, only how finely they are drawn.
// The game starts on the tier the device suggests, then follows the frame rate. Changes are small steps,
// and the parts that could be seen switching (ambient shading, lens blur, glow) are faded, never cut.
export const TIERS = [
  { name: 'pocket', dpr: 1.0, shells: 8, shadow: 1024, shadowRange: 20, ao: 0, dof: 0, bloom: 1, flakes: 900, far: 150, detail: 0, detailLod: 2 },
  { name: 'tablet', dpr: 1.25, shells: 12, shadow: 1536, shadowRange: 26, ao: 0, dof: 0, bloom: 1, flakes: 1800, far: 170, detail: 34, detailLod: 1 },
  { name: 'desk', dpr: 1.5, shells: 18, shadow: 2048, shadowRange: 30, ao: 1, dof: 0, bloom: 1, flakes: 3000, far: 190, detail: 60, detailLod: 0 },
  { name: 'cinema', dpr: 2.0, shells: 26, shadow: 2048, shadowRange: 34, ao: 1, dof: 1, bloom: 1, flakes: 4500, far: 210, detail: 84, detailLod: 0 }
];

export function suggestTier(isWebGPU) {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4, small = Math.min(screen.width, screen.height) < 500;
  const q = new URLSearchParams(location.search).get('tier'); if (q !== null && TIERS[+q]) return +q;
  if (small || mem <= 2 || cores <= 2) return 0;
  if (!isWebGPU) return mem >= 8 && cores >= 8 ? 2 : 1;
  return mem >= 8 && cores >= 8 ? 3 : 2;
}

export class Governor {
  constructor(start, onChange) { this.i = start; this.onChange = onChange; this.acc = 0; this.n = 0; this.good = 0; this.bad = 0; this.hold = 3; this.locked = new URLSearchParams(location.search).has('tier'); }
  get tier() { return TIERS[this.i]; }
  frame(dt) {
    if (this.locked || dt > 0.25) return; this.acc += dt; this.n++; if (this.acc < 1.5) return;
    const fps = this.n / this.acc; this.acc = 0; this.n = 0; this.fps = fps;
    if (this.hold > 0) { this.hold--; return; }                                      // let a change settle before judging it
    if (fps < 48) { this.bad++; this.good = 0; } else if (fps > 57) { this.good++; this.bad = 0; } else { this.good = this.bad = 0; }
    if (this.bad >= 2 && this.i > 0) { this.i--; this.bad = 0; this.hold = 2; this.ceiling = this.i; this.onChange(this.tier); }
    else if (this.good >= 4 && this.i < TIERS.length - 1 && (this.ceiling === undefined || this.i < this.ceiling)) { this.i++; this.good = 0; this.hold = 3; this.onChange(this.tier); }
  }
}
