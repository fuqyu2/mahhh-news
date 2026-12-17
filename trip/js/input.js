// Taps. Any pointer counts (so a resting thumb on the glass can't block her real tap).
// The pressed look shows on down; the action fires on up, only if the finger is still on the target.
// A touch that sits still for longer than TUNE.restingThumbMs is a resting thumb and does nothing.
import { TUNE } from './tuning.js?v=1';
import { unlock } from './sound.js?v=1';

const SLOP = 14;   // px a finger may wander and still count as a tap

export function onTap(el, fn, opts = {}) {
  const downs = new Map();
  el.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    unlock();
    downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: false });
    if (!el.disabled) el.classList.add('pressed');
  });
  el.addEventListener('pointermove', (e) => {
    const d = downs.get(e.pointerId); if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLOP) d.moved = true;
  });
  const end = (e, fire) => {
    const d = downs.get(e.pointerId); if (!d) return;
    downs.delete(e.pointerId);
    if (!downs.size) el.classList.remove('pressed');
    if (!fire || el.disabled || el.classList.contains('off')) return;
    const r = el.getBoundingClientRect();
    const inside = e.clientX >= r.left - SLOP && e.clientX <= r.right + SLOP && e.clientY >= r.top - SLOP && e.clientY <= r.bottom + SLOP;
    if (!inside) return;
    const held = performance.now() - d.t;
    if (!opts.allowLong && held > TUNE.restingThumbMs && !d.moved) return;   // resting thumb
    fn(e);
  };
  el.addEventListener('pointerup', (e) => end(e, true));
  el.addEventListener('pointercancel', (e) => end(e, false));
  el.addEventListener('lostpointercapture', (e) => { if (downs.has(e.pointerId)) { downs.delete(e.pointerId); if (!downs.size) el.classList.remove('pressed'); } });
  // keyboard users (and screen readers) still get a click
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } });
  return el;
}

// Long press (for Matt's hidden screen on the title).
export function onLongPress(el, ms, fn) {
  let tm = null;
  el.addEventListener('pointerdown', () => { clearTimeout(tm); tm = setTimeout(fn, ms); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => clearTimeout(tm));
}

// Small DOM helpers used everywhere.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
export function button(label, fn, cls = '') {
  const b = h('button', { class: 'btn ' + cls, type: 'button' });
  if (typeof label === 'string') b.textContent = label; else b.append(label);
  if (fn) onTap(b, fn);
  return b;
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
