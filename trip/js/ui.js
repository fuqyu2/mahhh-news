// Shared bits of screen: overlays (cards), speech bubbles, the ghost finger, Tux's thieving paw.
import { h, button, onTap, wait } from './input.js?v=1';
import * as A from './art.js?v=1';
import { sfx } from './sound.js?v=1';

export const fx = () => document.getElementById('fx');

// A card over the screen. buttons: [{ label, cls, value }]. Resolves with the value of the button tapped.
export function card({ art = '', title = '', body = '', buttons = [{ label: 'OK', value: true }], cls = '', extra = null }) {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'overlay ' + cls, role: 'dialog', 'aria-modal': 'true' });
    const box = h('div', { class: 'card' });
    if (art) box.append(h('div', { class: 'card-art', html: art }));
    if (title) box.append(h('h2', { text: title }));
    if (body) box.append(typeof body === 'string' ? h('p', { html: body }) : body);
    if (extra) box.append(extra);
    const row = h('div', { class: 'card-buttons' });
    for (const b of buttons) row.append(button(b.label, () => { layer.remove(); resolve(b.value); }, b.cls || (b === buttons[0] ? 'primary' : '')));
    box.append(row); layer.append(box);
    document.getElementById('app').append(layer);
    requestAnimationFrame(() => layer.classList.add('in'));
  });
}
export function closeCards() { document.querySelectorAll('#app > .overlay').forEach((o) => o.remove()); }

// A speech bubble that points at an element. Characters only ever talk in these.
export function bubble(anchor, text, { side = 'below', align = 'right', who = '', ms = 0 } = {}) {
  clearBubbles(anchor);
  const b = h('div', { class: `bubble ${side} ${align}` }, who ? h('b', { text: who + ': ' }) : null, h('span', { html: text }));
  b.dataset.for = anchor.id || '';
  const host = anchor.closest('.screen') || document.getElementById('app');
  host.append(b);
  place();
  function place() {
    const ar = anchor.getBoundingClientRect(), hr = host.getBoundingClientRect(), br = b.getBoundingClientRect();
    let x = align === 'right' ? ar.right - br.width : align === 'left' ? ar.left : ar.left + ar.width / 2 - br.width / 2;
    x = Math.max(hr.left + 8, Math.min(hr.right - br.width - 8, x));
    const y = side === 'below' ? ar.bottom + 10 : ar.top - br.height - 10;
    b.style.left = (x - hr.left) + 'px'; b.style.top = (y - hr.top) + 'px';
    const tail = Math.max(18, Math.min(br.width - 30, ar.left + ar.width / 2 - x));
    b.style.setProperty('--tail', tail + 'px');
  }
  onTap(b, () => b.remove());
  if (ms) setTimeout(() => b.remove(), ms);
  anchor._bubble = b;
  return b;
}
export function clearBubbles(anchor) {
  if (anchor && anchor._bubble) { anchor._bubble.remove(); anchor._bubble = null; return; }
  if (!anchor) document.querySelectorAll('.bubble').forEach((b) => b.remove());
}

const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// The duck's ghost finger: shows a move without making it.
export async function ghostFinger(target, { taps = 2 } = {}) {
  if (!target) return;
  const f = h('div', { class: 'ghost', html: `<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M22 6 a8 8 0 0 1 16 0 V34 l14 4 a8 8 0 0 1 6 9 L54 70 a10 10 0 0 1 -10 8 H22 a10 10 0 0 1 -8 -4 L2 54 a7 7 0 0 1 10 -9 l10 8Z" fill="#fff" stroke="#1f2d4d" stroke-width="4" stroke-linejoin="round"/></svg>` });
  fx().append(f);
  const [x, y] = center(target), sx = x + 120, sy = y + 220;
  const at = (px, py, s = 1) => `translate(${px - 30}px, ${py - 4}px) scale(${s})`;
  await f.animate([{ transform: at(sx, sy), opacity: 0 }, { transform: at(x, y), opacity: 0.92 }], { duration: 700, easing: 'ease-out', fill: 'forwards' }).finished;
  for (let i = 0; i < taps; i++) {
    const ring = h('div', { class: 'ghost-ring' }); ring.style.left = x + 'px'; ring.style.top = y + 'px'; fx().append(ring);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.9 }, { transform: 'translate(-50%,-50%) scale(1.4)', opacity: 0 }], { duration: 600 }).finished.then(() => ring.remove());
    await f.animate([{ transform: at(x, y) }, { transform: at(x, y, 0.85) }, { transform: at(x, y) }], { duration: 450, fill: 'forwards' }).finished;
    await wait(250);
  }
  await wait(500);
  await f.animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished;
  f.remove();
}

// Tux's paw comes out of the wrong word, goes to the dish, and makes off with a treat.
export async function stealAnim(fromEl, dishEl, tuxEl) {
  const layer = fx();
  const paw = h('div', { class: 'tuxpaw', html: `<svg viewBox="-30 -30 60 70" aria-hidden="true"><path d="M-10 40 L-12 6 Q-14 -8 0 -10 Q14 -8 12 6 L10 40Z" fill="${A.C.fur}" stroke="${A.C.navy}" stroke-width="3.5"/><ellipse cx="0" cy="-12" rx="17" ry="14" fill="${A.C.white}" stroke="${A.C.navy}" stroke-width="3.5"/>${[-10, 0, 10].map((x) => `<ellipse cx="${x}" cy="-23" rx="5" ry="6" fill="${A.C.white}" stroke="${A.C.navy}" stroke-width="3"/>`).join('')}<ellipse cx="0" cy="-10" rx="6" ry="5" fill="${A.C.pink}"/></svg>` });
  layer.append(paw);
  const [fx0, fy0] = fromEl ? center(fromEl) : center(dishEl);
  const [dx, dy] = center(dishEl), [tx, ty] = tuxEl ? center(tuxEl) : [dx - 80, dy];
  const T = (x, y, r = 0) => `translate(${x - 30}px, ${y - 30}px) rotate(${r}deg)`;
  // scratch at the wrong answer
  await paw.animate([{ transform: T(fx0, fy0 + 40), opacity: 0 }, { transform: T(fx0, fy0), opacity: 1 }], { duration: 260, fill: 'forwards' }).finished;
  sfx.scratch();
  await paw.animate([{ transform: T(fx0 - 14, fy0, -14) }, { transform: T(fx0 + 14, fy0, 14) }, { transform: T(fx0 - 10, fy0, -10) }, { transform: T(fx0, fy0) }], { duration: 420, fill: 'forwards' }).finished;
  // over to the dish
  await paw.animate([{ transform: T(fx0, fy0) }, { transform: T((fx0 + dx) / 2, Math.min(fy0, dy) - 60) }, { transform: T(dx, dy - 10) }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }).finished;
  const left = [...dishEl.querySelectorAll('.treat:not(.gone)')];
  const t = left[left.length - 1];
  let ghost = null;
  if (t) {
    const r = t.getBoundingClientRect();
    ghost = h('div', { class: 'flytreat', html: `<svg viewBox="-18 -12 36 24">${A.treat(0, 0, 1)}</svg>` });
    ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px'; ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    layer.append(ghost); t.classList.add('gone'); sfx.treats();
  }
  const anims = [paw.animate([{ transform: T(dx, dy - 10) }, { transform: T(tx, ty) }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).finished];
  if (ghost) { const gr = ghost.getBoundingClientRect(); anims.push(ghost.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${tx - gr.left - gr.width / 2}px, ${ty - gr.top - gr.height / 2}px) scale(.6)`, opacity: 0.2 }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).finished); }
  await Promise.all(anims);
  if (tuxEl) tuxEl.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) rotate(-6deg)' }, { transform: 'translateY(0)' }], { duration: 380 });
  paw.remove(); if (ghost) ghost.remove();
}

// Sparkle burst for a solve (paper confetti, quiet)
export function confetti(el) {
  const [x, y] = center(el); const cols = [A.C.tomato, A.C.mustard, A.C.teal, A.C.pink];
  for (let i = 0; i < 26; i++) {
    const c = h('div', { class: 'confetto' }); c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cols[i % 4];
    fx().append(c);
    const a = (i / 26) * Math.PI * 2, d = 120 + (i * 37) % 120;
    c.animate([{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d - 6}px, ${Math.sin(a) * d + 140}px) rotate(${(i % 2 ? 1 : -1) * 400}deg)`, opacity: 0 }], { duration: 1300 + (i % 5) * 120, easing: 'cubic-bezier(.2,.6,.4,1)' }).finished.then(() => c.remove());
  }
}

// Fit text into its box by shrinking the font a little at a time (never below min px).
export function fitText(el, min = 20) {
  el.style.fontSize = '';
  let f = parseFloat(getComputedStyle(el).fontSize);
  while ((el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && f > min) { f -= 1; el.style.fontSize = f + 'px'; }
}
