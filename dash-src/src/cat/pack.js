// Unpacks mitzy.pack (see tools/assets.mjs) into exactly the bytes mitzy.bin holds: 20 floats a vertex, then the triangles.
// The browser ungzips it itself (DecompressionStream); a browser without that, or any trouble at all, gets mitzy.bin instead.
export function unpack(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'MZP1') throw new Error('not a mitzy pack');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl))), { nv, st, nt } = H;
  const out = new ArrayBuffer(nv * st * 4 + nt * 6), F = new Float32Array(out, 0, nv * st), I = new Uint16Array(out, nv * st * 4, nt * 3);
  let o = 8 + hl;
  H.cols.forEach((c, j) => { const L = 2 ** H.bits[j] - 1, span = (H.hi[j] - H.lo[j]) || 1, lo = H.lo[j]; let x = 0;
    for (let v = 0; v < nv; v++) { x = (x + (u8[o + v] | (u8[o + nv + v] << 8))) & 0xffff; F[v * st + c] = lo + x / L * span; } o += nv * 2; });
  H.bones.forEach((c) => { for (let v = 0; v < nv; v++) F[v * st + c] = u8[o + v]; o += nv; });
  { const n = nt * 3; let x = 0; for (let i = 0; i < n; i++) { x = (x + (u8[o + i] | (u8[o + n + i] << 8))) & 0xffff; I[i] = x; } }
  const W = H.weights; for (let v = 0; v < nv; v++) { let s = 0; for (const c of W) s += F[v * st + c]; if (s > 0.5) for (const c of W) F[v * st + c] /= s; }   // the four weights add up to one again
  return out;
}
/* mitzy.pack if this browser can ungzip it, otherwise mitzy.bin */
export async function loadMesh(base, v) {
  if (typeof DecompressionStream === 'function') {
    try {
      const r = await fetch(base + 'mitzy.pack' + v); if (!r.ok) throw new Error(r.status);
      const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return unpack(buf);
    } catch (e) { console.warn('[dash] packed mesh unavailable, using the full one:', e); }
  }
  return fetch(base + 'mitzy.bin' + v).then((r) => r.arrayBuffer());
}
