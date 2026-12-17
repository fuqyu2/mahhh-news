// Scratch tickets. Rub with a finger, or just tap the silver: each tap scratches a big patch.
// Every ticket wins something.
import { h, button, wait } from './input.js?v=1';
import * as A from './art.js?v=1';
import { PRIZES, FUNNY, OUTFITS } from '../data/stop1.js?v=1';
import { state, save } from './state.js?v=1';
import { sfx } from './sound.js?v=1';
import { TUNE } from './tuning.js?v=1';
import { confetti } from './ui.js?v=1';
import { hash } from './rand.js?v=1';

export function prizeFor(id) {
  if (PRIZES[id]) return PRIZES[id];
  return { kind: 'line', title: 'A winner!', line: FUNNY[hash(id) % FUNNY.length] };
}

export function showTicket(root, id, { onDone, soundButton }) {
  const S = state();
  const t = S.tickets.find((x) => x.id === id) || { id };
  const prize = prizeFor(id);
  root.innerHTML = '';
  const scr = h('section', { class: 'screen ticketscr', 'aria-label': 'Scratch ticket' });
  const bar = h('header', { class: 'pbar' }, h('div', { class: 'ptitle' }, h('span', { text: 'Scratch ticket' })), soundButton());
  const prizeArt = prize.kind === 'outfit' ? A.mitzy({ outfit: prize.item }) : A.tux();
  const under = h('div', { class: 'tk-prize' }, h('div', { class: 'tk-art', html: prizeArt }), h('div', { class: 'tk-text' }, h('b', { text: prize.title }), h('span', { text: prize.line })));
  const scratchHolder = h('div', { class: 'tk-scratch' }, under);
  const cv = h('canvas', { class: 'tk-canvas', 'aria-label': 'Silver scratch panel. Tap or rub it.' });
  scratchHolder.append(cv);
  const ticket = h('div', { class: 'ticket' }, h('div', { class: 'tk-head' }, h('span', { text: 'KIKI\u2019S LUCKY SCRATCH' }), h('small', { text: 'Every ticket wins!' })), scratchHolder, h('div', { class: 'tk-foot', text: 'No. ' + String(hash(id) % 100000).padStart(5, '0') + ' \u00b7 Valid at the Kiki Underpants Prize Counter' }));
  const help = h('p', { class: 'tk-help', text: 'Rub the silver with your finger, or just tap it.' });
  const after = h('div', { class: 'tk-after' });
  scr.append(bar, h('div', { class: 'tk-body' }, help, ticket, after));
  root.append(scr);

  const g = cv.getContext('2d');
  let W = 0, H = 0, taps = 0, revealed = !!t.scratched, cleared = 0;
  function sizeIt() {
    const r = scratchHolder.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (revealed) { cv.style.display = 'none'; return; }
    g.globalCompositeOperation = 'source-over';
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#c9cbd3'); grd.addColorStop(0.5, '#e6e7ec'); grd.addColorStop(1, '#b9bcc6');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(31,45,77,.35)'; g.font = `bold ${Math.round(H * 0.16)}px Georgia, serif`; g.textAlign = 'center';
    g.fillText('SCRATCH HERE', W / 2, H / 2 + H * 0.06);
  }
  setTimeout(sizeIt, 20);
  function rub(x, y, r) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function share() { // how much is scratched (sampled)
    const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0, c = 0;
    for (let i = 3; i < d.length; i += 4 * 97) { c++; if (d[i] < 40) n++; }
    return n / c;
  }
  let last = null, downAt = null, downT = 0;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { if (revealed) return; downAt = pt(e); downT = performance.now(); last = downAt; rub(...downAt, Math.max(28, H * 0.14)); sfx.scratch(); });
  cv.addEventListener('pointermove', (e) => {
    if (!last || revealed) return; const p = pt(e);
    const steps = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 8);
    for (let i = 1; i <= steps; i++) rub(last[0] + (p[0] - last[0]) * i / steps, last[1] + (p[1] - last[1]) * i / steps, Math.max(28, H * 0.14));
    if (steps) sfx.scratch();
    last = p;
  });
  const up = (e) => {
    if (!last || revealed) { last = null; return; }
    const p = pt(e); const moved = downAt && Math.hypot(p[0] - downAt[0], p[1] - downAt[1]);
    if (moved < 12) { taps++; rub(p[0], p[1], Math.max(70, H * 0.42)); }   // a tap scratches a big patch
    last = null;
    cleared = share();
    if (taps >= TUNE.ticket.tapsToReveal || cleared >= TUNE.ticket.revealAt) reveal();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { last = null; });

  async function reveal() {
    if (revealed && cv.style.display === 'none') return;
    revealed = true;
    cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.then(() => { cv.style.display = 'none'; });
    t.scratched = true;
    if (prize.kind === 'outfit' && !S.wardrobe.includes(prize.item)) S.wardrobe.push(prize.item);
    save(); sfx.stamp(); confetti(ticket);
    await wait(450);
    help.textContent = 'You won!';
    after.innerHTML = '';
    if (prize.kind === 'outfit') after.append(button(`Put the ${OUTFITS[prize.item].toLowerCase()} on Kiki`, () => { S.wearing = prize.item; save(); onDone(); }, 'primary'), button('Back to the board', () => onDone(), 'quiet'));
    else after.append(button('Back to the board', () => onDone(), 'primary'));
  }
  if (revealed) reveal();
  return { reveal, tap: (x, y) => { } };
}
