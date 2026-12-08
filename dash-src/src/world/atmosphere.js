// The air of a December day in Andover: one set of numbers that the sky, the fog, the snow and Mitzy's coat all read,
// so every surface agrees about where the sun is and what colour the shade is.
// The numbers come from the game's own clock and weather (Sky.at), re-voiced here for a linear, HDR pipeline.
import * as THREE from 'three/webgpu';
import { Fn, uniform, vec2, vec3, float, floor, fract, sin, dot, mix, smoothstep, max, pow, normalize, exp, positionWorld, cameraPosition, length, clamp, step } from 'three/tsl';

export const atm = {
  sunDir: uniform(new THREE.Vector3(0.4, 0.5, -0.3).normalize()),
  sunColor: uniform(new THREE.Color(1, 0.9, 0.75)),     // linear, HDR: what direct sun adds
  skyAmb: uniform(new THREE.Color(0.35, 0.45, 0.7)),      // light from the dome above
  gndAmb: uniform(new THREE.Color(0.5, 0.48, 0.5)),       // light bounced off the snow
  horizon: uniform(new THREE.Color(0.8, 0.86, 0.93)),
  zenith: uniform(new THREE.Color(0.24, 0.44, 0.82)),
  glow: uniform(new THREE.Color(1, 0.85, 0.6)),
  cloudOff: uniform(new THREE.Vector2()),
  fogRange: uniform(new THREE.Vector2(48, 125)),
  sunny: uniform(1), cloud: uniform(0), squall: uniform(0), snow: uniform(0), dusk: uniform(0), night: uniform(0), patch: uniform(0.35), time: uniform(0)
};

export const hash2 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
export const vnoise = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(hash2(i), hash2(i.add(vec2(1, 0))), u.x), mix(hash2(i.add(vec2(0, 1))), hash2(i.add(vec2(1, 1))), u.x), u.y);
});
export const fbm = Fn(([p]) => vnoise(p).mul(0.6).add(vnoise(p.mul(2.7).add(3.1)).mul(0.4)));

/* the clear-air colour of the sky in a direction: horizon haze rising to the zenith, warmer toward the sun */
export const airColor = Fn(([dir]) => {
  const e = dir.y, sd = max(dot(dir, atm.sunDir), 0);
  const base = mix(atm.horizon, atm.zenith, smoothstep(-0.02, 0.55, e));
  const haze = exp(max(e, 0).mul(-6));                                              // thick air near the ground catches the sun
  return base.add(atm.glow.mul(pow(sd, 5).mul(0.085).mul(haze.mul(0.8).add(0.2)).mul(atm.sunny.mul(0.8).add(0.2))));
});

/* the whole sky: air, drifting cloud lit from the sun's side, and the sun itself (bright enough to bloom) */
export const skyColor = Fn(([dir]) => {
  const e = dir.y, sd = max(dot(dir, atm.sunDir), 0);
  const col = airColor(dir).toVar();
  const q = dir.xz.div(max(e, 0.02).add(0.25)).mul(1.4).add(atm.cloudOff.mul(3));
  const d = fbm(q), up = smoothstep(0.0, 0.12, e);
  const c = smoothstep(0.35, 0.85, d).mul(up);
  const toward = fbm(q.add(atm.sunDir.xz.mul(0.22)));                               // cloud between here and the sun: this part is in its shade
  const lit = clamp(d.sub(toward).mul(2.2).add(0.62), 0.25, 1.15);
  const cloudCol = mix(atm.horizon.mul(0.78), vec3(1.0, 0.985, 0.96).mul(atm.sunny.mul(0.5).add(0.75)), lit).add(atm.glow.mul(pow(sd, 10).mul(0.5).mul(atm.sunny)));
  col.assign(mix(col, cloudCol.mul(atm.night.mul(-0.86).add(1)), c.mul(atm.cloud.mul(0.55).add(0.38))));
  const sp = dir.xz.div(max(e, 0.05)).mul(160), star = step(0.9965, hash2(floor(sp))).mul(hash2(floor(sp).add(7.3)).mul(0.8).add(0.2));   // stars come out once it is dark, where the cloud is thin
  col.addAssign(vec3(0.9, 0.93, 1.0).mul(star).mul(atm.night).mul(c.oneMinus()).mul(smoothstep(0.05, 0.3, e)).mul(0.9));
  const disk = pow(sd, 1400).mul(10).add(pow(sd, 90).mul(0.32)).add(pow(sd, 12).mul(0.06));
  col.addAssign(atm.glow.mul(disk).mul(atm.sunny).mul(c.mul(-0.75).add(1)));
  return col;
});

/* the shadows of clouds sliding over the ground: 1 in the open, less under a cloud */
export const cloudShade = Fn(([wp]) => {
  const p = wp.xz.mul(0.035).add(atm.cloudOff);
  return float(1).sub(atm.patch.mul(0.72).mul(smoothstep(0.42, 0.68, vnoise(p).mul(0.65).add(vnoise(p.mul(2.3).add(7.1)).mul(0.35)))));
});

/* distance: how much of a far thing is air, and what colour that air is (so the road melts into the sky it runs toward) */
export const airFactor = Fn(() => {
  const d = length(positionWorld.sub(cameraPosition));
  const low = exp(max(positionWorld.y.add(0.6), 0).mul(-0.045));                    // haze lies in the hollows
  return smoothstep(atm.fogRange.x, atm.fogRange.y, d).mul(low.mul(0.25).add(0.75));
});
export const airTint = Fn(() => {
  const v = normalize(positionWorld.sub(cameraPosition));
  return airColor(normalize(vec3(v.x, max(v.y, 0).mul(0.35).add(0.015), v.z)));
});

const lin = (c) => [Math.pow(Math.max(c[0], 0), 2.2), Math.pow(Math.max(c[1], 0), 2.2), Math.pow(Math.max(c[2], 0), 2.2)];
const mixA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* K: what Sky.at gives for this moment of the walk. */
export function setAtmosphere(K, gameT, clock) {
  if (K.inside) {   // a room of the library: lamplight and window light, no weather, the dark past the walls
    atm.sunDir.value.set(K.sun[0], K.sun[1], K.sun[2]).normalize();
    atm.sunColor.value.setRGB(K.sunC[0] * 2.6, K.sunC[1] * 2.3, K.sunC[2] * 1.9);
    atm.skyAmb.value.setRGB(K.sky[0] * 0.80, K.sky[1] * 0.74, K.sky[2] * 0.66); atm.gndAmb.value.setRGB(K.gnd[0] * 0.8, K.gnd[1] * 0.72, K.gnd[2] * 0.62);
    const f = lin(K.fog), z = lin(K.zen); atm.horizon.value.setRGB(f[0], f[1], f[2]); atm.zenith.value.setRGB(z[0], z[1], z[2]); atm.glow.value.setRGB(K.glow[0], K.glow[1], K.glow[2]);
    atm.fogRange.value.set(K.fogR[0] * 1.3, K.fogR[1] * 1.5); atm.sunny.value = 0; atm.cloud.value = 0; atm.squall.value = 0; atm.snow.value = 0; atm.dusk.value = 0; atm.night.value = 0; atm.patch.value = 0; atm.time.value = clock;
    return;
  }
  const sunny = K.sunny, dusk = Math.min(1, Math.max(0, (10 - K.el) / 14)), low = Math.min(1, Math.max(0, (22 - K.el) / 18));
  const night = Math.min(1, Math.max(0, (-2 - K.el) / 8));   // past sunset: the light drains to moonlight blue and the windows and bulbs carry the street
  atm.sunDir.value.set(K.sun[0], K.sun[1], K.sun[2]).normalize();
  // the sun: cream at midday, amber when low; strong enough that sunlit snow is the brightest thing in the frame
  const sc = mixA([1.0, 0.90, 0.72], [1.0, 0.66, 0.36], low * 0.9), sk = 4.6 * (1 - 0.86 * K.cloud) * (1 - 0.55 * dusk);
  const scn = mixA(sc, [0.62, 0.70, 1.0], night), skn = sk * (1 - 0.9 * night);
  atm.sunColor.value.setRGB(scn[0] * skn, scn[1] * skn, scn[2] * skn);
  // shade: on a clear day it is lit only by the blue above, so it goes properly blue; under cloud it greys and lifts
  const amb = mixA([0.44, 0.60, 0.84], [0.66, 0.67, 0.68], K.cloud), ak = (0.88 + 0.42 * K.cloud) * (1 - 0.45 * dusk);
  const ambn = mixA(amb, [0.30, 0.38, 0.66], night), akn = ak * (1 - 0.72 * night);
  atm.skyAmb.value.setRGB(ambn[0] * akn, ambn[1] * akn, ambn[2] * akn);
  const gnd = mixA([0.78, 0.60, 0.42], [0.60, 0.56, 0.50], K.cloud), gk = (0.44 + 0.32 * sunny) * (1 - 0.4 * dusk);
  const gndn = mixA(gnd, [0.95, 0.66, 0.40], 0.6 * night), gkn = gk * (1 - 0.55 * night);   // the town's warm windows bounce off the snow
  atm.gndAmb.value.setRGB(gndn[0] * gkn, gndn[1] * gkn, gndn[2] * gkn);
  let hz = mixA([0.90, 0.89, 0.90], [0.84, 0.83, 0.82], K.cloud); hz = mixA(hz, [0.93, 0.94, 0.96], K.squall); hz = mixA(hz, [1.0, 0.68, 0.44], 0.55 * dusk * sunny); hz = mixA(hz, [0.56, 0.50, 0.50], 0.5 * dusk * (1 - sunny));
  let zn = mixA([0.16, 0.36, 0.78], [0.58, 0.62, 0.70], K.cloud); zn = mixA(zn, [0.80, 0.82, 0.86], K.squall); zn = mixA(zn, [0.18, 0.26, 0.46], 0.6 * dusk);
  hz = mixA(hz, [0.24, 0.22, 0.30], night); zn = mixA(zn, [0.025, 0.04, 0.11], night);
  const hl = lin(hz), zl = lin(zn), hk = 0.92 + 0.6 * K.squall;
  atm.horizon.value.setRGB(hl[0] * hk, hl[1] * hk, hl[2] * hk); atm.zenith.value.setRGB(zl[0], zl[1], zl[2]);
  const gl = mixA([1.0, 0.90, 0.72], [1.0, 0.62, 0.34], low); atm.glow.value.setRGB(gl[0], gl[1], gl[2]);
  atm.cloudOff.value.set(K.wind[0] * gameT * 0.006, K.wind[2] * gameT * 0.006);
  atm.fogRange.value.set(K.fogR[0] * 1.3, K.fogR[1] * 1.5);
  atm.sunny.value = sunny; atm.cloud.value = K.cloud; atm.squall.value = K.squall; atm.snow.value = K.snow; atm.dusk.value = dusk + 0.8 * night; atm.night.value = night;
  atm.patch.value = 0.35 + 0.65 * Math.min(1, K.cloud * 2.5) * (1 - Math.max(0, (K.cloud - 0.7) / 0.25));
  atm.time.value = clock;
}
