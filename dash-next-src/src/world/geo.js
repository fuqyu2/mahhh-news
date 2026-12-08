// Turns the street builder's plain arrays ({pos, nor, col, gl, idx}) into geometry the renderer can draw.
import * as THREE from 'three/webgpu';

export function toGeometry(o, start = 0, count = o.idx.length) {
  const g = new THREE.BufferGeometry(), nv = o.pos.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(o.pos instanceof Float32Array ? o.pos : new Float32Array(o.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(o.nor instanceof Float32Array ? o.nor : new Float32Array(o.nor), 3));
  g.setAttribute('acol', new THREE.BufferAttribute(o.col instanceof Float32Array ? o.col : new Float32Array(o.col), 3));
  g.setAttribute('gloss', new THREE.BufferAttribute(o.gl instanceof Float32Array ? o.gl : new Float32Array(o.gl), 1));
  const idx = start === 0 && count === o.idx.length ? o.idx : Array.prototype.slice.call(o.idx, start, start + count);
  g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  g.computeBoundingSphere();
  return g;
}

/* the same placement the game uses: a spot, a turn about the upright, a lean, a size */
export function place(m, x, y, z, yaw, roll = 0, sc = 1) {
  const c = Math.cos(yaw), n = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), e = m.elements;
  e[0] = c * cr * sc; e[1] = sr * sc; e[2] = -n * cr * sc; e[3] = 0;
  e[4] = -c * sr * sc; e[5] = cr * sc; e[6] = n * sr * sc; e[7] = 0;
  e[8] = n * sc; e[9] = 0; e[10] = c * sc; e[11] = 0;
  e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  return m;
}
