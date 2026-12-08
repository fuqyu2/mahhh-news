// Where things are. Two kinds of coordinates meet here:
// 1. the 2D picture (1600 x 1200 drawing units, horizon at y 620), which still runs the scene;
// 2. the 3D park in metres: the home camera (Mom's view) sits at (0, PIN_H, 0) looking down -Z,
//    +X to the right, +Y up, the beach sand at Y 0, the water's edge straight across at Z -10.75.
//
// The pinhole: a point on the 2D ground at (x, y) is the 3D point straight below the camera's ray
// through it, so from the home camera the 3D cast lines up with the 2D drawing exactly.
export const F = 1100, Y_H = 620, PIN_H = 2.54, CX = 800;
export const depthOf = (y) => (F * PIN_H) / Math.max(y - Y_H, 6);          // metres in front of the camera
export const groundPt = (x, y) => { const z = depthOf(y); return [(x - CX) * z / F, 0, -z]; };
// a point of the 2D drawing seen at a given depth (for cards: their pixels sit on this plane)
export const atDepth = (x, y, z) => [(x - CX) * z / F, PIN_H - (y - Y_H) * z / F, -z];

// ---- the water we show: only the bit in front of the beach and the lot (Matt, Dec 8).
// The near shore follows the 2D picture (art.js SHORE, then the bathhouse land juts out on the right);
// beyond the swim area the pond runs out to a wooded far shore about 150 m off, where the 2D far treeline sits.
const SHORE2D = [[-10, 846], [300, 852], [600, 844], [860, 828], [1010, 806], [1070, 784], [1090, 760], [1100, 712], [1180, 694], [1600, 684]];
const near = SHORE2D.map(([x, y]) => { const p = groundPt(x, y); return [p[0], p[2]]; });
export const POND = [[-110, -24], [-60, -14.5], [-30, -13], ...near, [52, -52], [80, -78], [104, -112], [96, -146], [50, -160], [-10, -156], [-70, -150], [-118, -128], [-136, -84], [-128, -46]];
export function inPond(x, z) {
  let c = false; const P = POND;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export function shoreDist(x, z) {   // distance to the nearest edge of the water
  let d = 1e9; const P = POND;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
}

// ---- the lot, the road down and the long driveway (behind the camera, up the bank)
export const LOT = { x: -14, z: 62, rx: 40, rz: 24, y: 3.4 };
export const DRIVE_DIR = [-0.892, 0.452];
export const DRIVE_LEN = 270;
export const DRIVE = (() => { const pts = [], a = [LOT.x + DRIVE_DIR[0] * LOT.rx * 0.95, LOT.z + DRIVE_DIR[1] * LOT.rz * 0.95];
  const nx = -DRIVE_DIR[1], nz = DRIVE_DIR[0];
  for (let i = 0; i <= 40; i++) { const u = i / 40, s = Math.sin(u * Math.PI) * 14 + Math.sin(u * Math.PI * 3) * 3; pts.push([a[0] + DRIVE_DIR[0] * DRIVE_LEN * u + nx * s, a[1] + DRIVE_DIR[1] * DRIVE_LEN * u + nz * s]); }
  return pts; })();
export const GATE = DRIVE[DRIVE.length - 1];
// the road down from the lot to the beach, ending at the sand to the left of the bathhouse
export const ROAD = (() => { const c = [[LOT.x + 16, LOT.z - LOT.rz + 3], [LOT.x + 26, 34], [16, 22], [10, 12], [6, 2]], pts = [];
  for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < 8; k++) { const u = k / 8, p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)];
    const f = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u); pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  pts.push(c[c.length - 1]); return pts; })();
// distance from a point to a polyline
export function lineDist(P, x, z) { let d = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; }
export const inLot = (x, z) => ((x - LOT.x) / LOT.rx) ** 2 + ((z - LOT.z) / LOT.rz) ** 2 < 1;

// ---- ground height (metres). The beach is flat at 0 in front of the camera, the bank rises to the lot,
// the water's bed drops away from the shore.
export function height(x, z) {
  if (inPond(x, z)) return -Math.min(2.4, 0.12 + shoreDist(x, z) * 0.08);
  const away = Math.hypot(x - LOT.x, z - LOT.z);
  let h = smooth(15, 38, z) * LOT.y;                                     // the bank up to the lot
  h += smooth(60, 200, away) * (Math.sin(x * 0.021) * 2.2 + Math.cos(z * 0.017) * 1.8 + 1.5);   // rolling woods further off
  h += smooth(2, 16, shoreDist(x, z)) * smooth(-40, -14, z) * 0.6;       // the far shores rise from the water
  const flat = (d, w) => smooth(w, w + 14, d);                            // roads and the lot sit flat
  const dR = Math.min(lineDist(DRIVE, x, z), lineDist(ROAD, x, z)), lotK = ((x - LOT.x) / LOT.rx) ** 2 + ((z - LOT.z) / LOT.rz) ** 2;
  const keep = Math.min(flat(dR, 5), smooth(1.0, 1.6, lotK));
  const base = smooth(15, 38, z) * LOT.y;
  h = base + (h - base) * keep;
  if (z > -14 && z < 15 && x > -70 && x < 40) h *= smooth(-2, 10, z);    // the beach is flat
  return h + Math.min(1, shoreDist(x, z) / 2) * 0.04;
}
export function smooth(a, b, v) { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }

// ---- set pieces from the 2D picture, placed by the pinhole so the order left to right stays
export const SET = {
  maple: groundPt(250, 1070), evergreen: groundPt(1470, 1050),
  table: groundPt(440, 1052), tableW: 1.8,
  boats: [[groundPt(120, 902), 1.75, '#3f78b5'], [groundPt(445, 882), 1.6, '#d8453a']],
  kayaks: groundPt(280, 900),
  net: [groundPt(1432, 862), groundPt(1588, 862)],
  sign: groundPt(1120, 918),
  chair: groundPt(1290, 1064),
  float: [groundPt(640, 706), groundPt(744, 706)],
  rope: Array.from({ length: 25 }, (_, i) => { const u = i / 24; return groundPt(330 + u * 720, 772 - Math.sin(u * Math.PI) * 58 + u * 6); }),
  bathhouse: { x0: 3.6, x1: 27.6, z0: -12.8, z1: -21.8, h: 3.4 },
  ducks: [groundPt(470, 704), groundPt(512, 714)],
};
