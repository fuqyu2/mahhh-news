// Gets the files the walk downloads ready in public/assets, straight from where they live on the site (../fur),
// so there is one copy of each. Mitzy's mesh is also packed small here (mitzy.pack, about a third of mitzy.bin):
//   every number is stored to 10-14 bits over its own range (finer than anything on screen), each column is written
//   as the change from the vertex before, the bytes are regrouped so alike bytes sit together, and the lot is gzipped.
//   src/cat/pack.js undoes it in the browser into exactly the layout mitzy.bin has, so nothing downstream changes.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), fur = join(here, '..', '..', 'fur'), out = join(here, '..', 'public', 'assets');
mkdirSync(out, { recursive: true });
const files = ['mitzy.json', 'mitzy.bin', 'noise.png', 'mitzy_coat.png', 'coat_tux.jpg', 'coat_spidey.jpg', 'coat_floofy.jpg'];
for (const f of files) copyFileSync(join(fur, f), join(out, f));

/* the pack */
const meta = JSON.parse(readFileSync(join(fur, 'mitzy.json'), 'utf8')), raw = readFileSync(join(fur, 'mitzy.bin'));
const nv = meta.nv, st = meta.stride, nt = meta.nt, F = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + nv * st * 4)), I = new Uint16Array(raw.buffer.slice(raw.byteOffset + nv * st * 4, raw.byteOffset + nv * st * 4 + nt * 6));
// layout of a vertex (20 numbers): position 0-2, normal 3-5, tangent 6-8, uv 9-10, fur length 11, bones 12-15 (whole numbers), weights 16-19
const BONES = [12, 13, 14, 15], BITS = { 0: 14, 1: 14, 2: 14, 3: 10, 4: 10, 5: 10, 6: 10, 7: 10, 8: 10, 9: 14, 10: 14, 11: 12, 16: 12, 17: 12, 18: 12, 19: 12 };
const cols = Object.keys(BITS).map(Number), lo = [], hi = [], bits = [];
for (const c of cols) { let a = Infinity, b = -Infinity; for (let v = 0; v < nv; v++) { const x = F[v * st + c]; if (x < a) a = x; if (x > b) b = x; } lo.push(a); hi.push(b); bits.push(BITS[c]); }
for (const c of BONES) for (let v = 0; v < nv; v++) if (F[v * st + c] !== Math.round(F[v * st + c]) || F[v * st + c] > 255) throw new Error('bone index is not a small whole number');
const k = cols.length, body = new Uint8Array(nv * k * 2 + nv * BONES.length + nt * 3 * 2); let o = 0;
cols.forEach((c, j) => { const L = 2 ** bits[j] - 1, span = hi[j] - lo[j] || 1, q = new Uint16Array(nv); let prev = 0;
  for (let v = 0; v < nv; v++) { const x = Math.round((F[v * st + c] - lo[j]) / span * L); q[v] = (x - prev) & 0xffff; prev = x; }
  for (let v = 0; v < nv; v++) body[o + v] = q[v] & 255; o += nv; for (let v = 0; v < nv; v++) body[o + v] = q[v] >> 8; o += nv; });
BONES.forEach((c) => { for (let v = 0; v < nv; v++) body[o + v] = F[v * st + c]; o += nv; });
{ const n = nt * 3, d = new Uint16Array(n); let prev = 0; for (let i = 0; i < n; i++) { d[i] = (I[i] - prev) & 0xffff; prev = I[i]; }
  for (let i = 0; i < n; i++) body[o + i] = d[i] & 255; o += n; for (let i = 0; i < n; i++) body[o + i] = d[i] >> 8; o += n; }
const head = Buffer.from(JSON.stringify({ nv, st, nt, cols, lo, hi, bits, bones: BONES, weights: [16, 17, 18, 19] })), pre = Buffer.alloc(8);
pre.write('MZP1', 0, 'latin1'); pre.writeUInt32LE(head.length, 4);
const pack = gzipSync(Buffer.concat([pre, head, Buffer.from(body)]), { level: 9 });
writeFileSync(join(out, 'mitzy.pack'), pack);
console.log('assets ready:', files.length, 'files; mitzy.pack', pack.length, 'bytes (mitzy.bin is', raw.length + ')');

/* one short fingerprint of everything above: the page asks for ?v=<it>, so a changed coat or mesh is fetched fresh and an unchanged one comes from the phone's cache */
const h = createHash('sha256'); for (const f of files.concat('mitzy.pack')) h.update(readFileSync(join(out, f)));
const ver = h.digest('hex').slice(0, 8); writeFileSync(join(here, '..', '.env.local'), 'VITE_ASSETS=' + ver + '\n');
console.log('asset version', ver);
