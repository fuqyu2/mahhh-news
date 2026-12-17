// Shared bits for the two physics toys: a crisp canvas that fits its box, and Carlos's chalkboard.
import { h } from './input.js?v=1';
import * as A from './art.js?v=1';

export function makeCanvas(holder, W, H) {
  const cv = h('canvas', { class: 'toy-canvas', 'aria-label': 'Game board' });
  holder.append(cv);
  const g = cv.getContext('2d');
  let scale = 1;
  function resize() {
    const w = holder.clientWidth, hh = holder.clientHeight; if (!w || !hh) return;
    const s = Math.min(w / W, hh / H); const cw = Math.floor(W * s), ch = Math.floor(H * s);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    scale = cw / W; g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  const ro = new ResizeObserver(() => { resize(); api.onResize && api.onResize(); }); ro.observe(holder);
  const api = {
    cv, g, W, H, resize,
    toLogical(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; },
    toClient(x, y) { const r = cv.getBoundingClientRect(); return [r.left + x / W * r.width, r.top + y / H * r.height]; },
    destroy() { ro.disconnect(); },
  };
  resize();
  return api;
}
export function svgImage(svg) { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return im; }

// Carlos with his chalkboard, in the stakes row
export function chalkboard(slot) {
  const board = h('div', { class: 'chalk' });
  const who = h('div', { class: 'carlos', html: A.carlos({ point: 1, base: null }) });
  slot.append(h('div', { class: 'chalkwrap' }, who, board));
  return {
    el: board, carlos: who,
    set(big, small) { board.innerHTML = ''; board.append(h('div', { class: 'chalk-big', text: big }), h('div', { class: 'chalk-small', text: small })); },
  };
}
