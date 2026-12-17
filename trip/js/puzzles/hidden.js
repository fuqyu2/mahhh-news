// Hidden pictures: a breather. No dish. Tap the things on the list. Hit areas are generous, and a near
// miss makes the thing wiggle so she knows she's close.
import { h, onTap, wait } from '../input.js?v=1';
import * as A from '../art.js?v=1';
import { hiddenRoom, HIDDEN_SPOTS } from '../scenes.js?v=1';

export function mount(body, sq, ctx) {
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : { v: 1, found: [] };
  const W = 1000, H = 760;
  const pic = h('div', { class: 'hp-pic', style: `aspect-ratio:${W}/${H}` });
  pic.innerHTML = hiddenRoom();
  const marks = h('div', { class: 'hp-marks' }); pic.append(marks);
  const holder = h('div', { class: 'hp-holder' }, pic);
  const list = h('div', { class: 'hp-list' });
  const chips = {};
  for (const it of sq.items) { const c = h('div', { class: 'hp-chip' }, h('span', { class: 'tick', html: '&#10003;' }), h('span', { text: it.label })); chips[it.id] = c; list.append(c); }
  body.append(h('div', { class: 'hp-wrap' }, h('div', { class: 'hp-caption', text: sq.intro }), holder, list));
  const ro = new ResizeObserver(fit); ro.observe(holder);
  function fit() { const w = holder.clientWidth, hh = holder.clientHeight; if (!w || !hh) return; const s = Math.min(w / W, hh / H); pic.style.width = Math.floor(s * W) + 'px'; pic.style.height = Math.floor(s * H) + 'px'; }

  const left = () => sq.items.filter((it) => !p.found.includes(it.id));
  function paint() {
    marks.innerHTML = '';
    for (const id of p.found) { const s = HIDDEN_SPOTS[id]; const m = h('div', { class: 'hp-ring' }); m.style.left = (s.x / W * 100) + '%'; m.style.top = (s.y / H * 100) + '%'; m.style.width = m.style.height = ((s.r * 2 + 30) / W * 100) + '%'; marks.append(m); }
    for (const it of sq.items) chips[it.id].classList.toggle('found', p.found.includes(it.id));
  }
  let done = false;
  async function found(id) {
    p.found.push(id); ctx.save(p); ctx.sfx.pencil(); paint();
    const ring = marks.lastChild; ring && ring.animate([{ transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 350, easing: 'ease-out' });
    if (!left().length && !done) { done = true; await wait(900); ctx.solved({ message: 'You found everything. Even Tux\u2019s tail.' }); }
  }
  // taps anywhere on the picture
  pic.addEventListener('pointerup', (e) => {
    if (done) return;
    const r = pic.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    ctx.clearBubble();
    let best = null, bd = 1e9;
    for (const it of left()) { const s = HIDDEN_SPOTS[it.id]; const d = Math.hypot(x - s.x, y - s.y) - s.r; if (d < bd) { bd = d; best = it; } }
    if (!best) return;
    if (bd <= ctx.tune.hidden.hitPad) { found(best.id); return; }
    if (bd <= ctx.tune.hidden.nearPad) { wiggle(best.id); return; }
    const dot = h('div', { class: 'hp-miss' }); dot.style.left = (x / W * 100) + '%'; dot.style.top = (y / H * 100) + '%'; marks.append(dot); setTimeout(() => dot.remove(), 600);
  });
  function wiggle(id) {
    const s = HIDDEN_SPOTS[id]; const g = h('div', { class: 'hp-wiggle' }); g.style.left = (s.x / W * 100) + '%'; g.style.top = (s.y / H * 100) + '%'; g.style.width = g.style.height = ((s.r * 2 + 20) / W * 100) + '%';
    marks.append(g); ctx.sfx.tick(); setTimeout(() => g.remove(), 900);
  }
  paint();
  return {
    destroy() { ro.disconnect(); },
    hintKey: () => (left()[0] || {}).id,
    hint(tier) {
      const it = left()[0]; if (!it) return null;
      const s = HIDDEN_SPOTS[it.id];
      if (tier <= 2) { if (tier === 2) wiggle(it.id); return { text: `${it.label}: ${s.where[tier - 1]}` }; }
      found(it.id); return { text: `There it is: ${it.label.toLowerCase()}.` };
    },
    demo: () => ({ text: 'Find the things on the list in the picture, and tap them. Like this!', el: () => chips[sq.items[0].id] }),
    _spot: (id) => { const r = pic.getBoundingClientRect(), s = HIDDEN_SPOTS[id]; return [r.left + s.x / W * r.width, r.top + s.y / H * r.height]; },
    async solve() { for (const it of left()) { await found(it.id); await wait(80); } },
  };
}
