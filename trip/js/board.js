// The board: a 4-wide, 10-tall snake from Home (bottom) to Hampton Beach (top). One screen, no scrolling.
import { h, button, onTap, onLongPress, wait } from './input.js?v=1';
import * as A from './art.js?v=1';
import { homeBand, lockedBand } from './scenes.js?v=1';
import { STOPS, STOP1, CHUTES, RHYTHM } from '../data/stop1.js?v=1';
import { state, save } from './state.js?v=1';
import { sfx } from './sound.js?v=1';
import { bubble, card } from './ui.js?v=1';

export const cellOf = (n) => { const r = Math.floor((n - 1) / 4), i = (n - 1) % 4; return { r, col: r % 2 === 0 ? i : 3 - i, band: Math.floor(r / 2), rowInBand: r % 2 }; };
export function position() {   // the square Mitzy stands on: the first unsolved square
  const S = state(); let n = 1;
  for (const sq of STOP1.squares) { if (S.stamps[sq.id]) n++; else break; }
  return n;
}
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
let ART = null;
function art() {
  if (!ART) ART = { color: uri(homeBand('color')), line: uri(homeBand('line')), locked: [2, 3, 4, 5].map((n) => uri(lockedBand(n))) };
  return ART;
}

// api: { openSquare(sq, replay), openFridge(), openPostcard(), openAdmin(), soundButton(), moveFrom }
export function renderBoard(root, api) {
  const S = state();
  root.innerHTML = '';
  const scr = h('section', { class: 'screen board', 'aria-label': 'The board' });
  const title = h('h1', { class: 'btitle' }, h('span', { class: 'kk', text: 'Kiki Underpants' }), h('span', { class: 'gt', text: 'Goes to Hampton' }));
  onLongPress(title, 1500, () => api.openAdmin());
  const fridgeBtn = button('', () => api.openFridge(), 'fridgebtn');
  fridgeBtn.innerHTML = `<svg viewBox="0 0 40 48" aria-hidden="true"><rect x="6" y="3" width="28" height="42" rx="4" fill="${A.C.white}" stroke="${A.C.navy}" stroke-width="3.5"/><path d="M6 18 H34 M28 8 V14 M28 23 V32" stroke="${A.C.navy}" stroke-width="3.5"/><circle cx="14" cy="28" r="3.5" fill="${A.C.tomato}"/><rect x="11" y="8" width="7" height="6" fill="${A.C.mustard}"/></svg><span>Fridge</span>`;
  fridgeBtn.setAttribute('aria-label', 'Open the fridge');
  const bar = h('header', { class: 'bbar' }, fridgeBtn, title, api.soundButton());
  const wrap = h('div', { class: 'boardwrap' });
  const bands = h('div', { class: 'bands' });
  wrap.append(bands);
  const pos = position();
  const squares = {};
  for (const stop of STOPS) {
    const b = stop.n - 1;
    const band = h('div', { class: `band b${stop.n}` + (stop.locked ? ' locked' : '') });
    const head = h('div', { class: 'bandhead' }, h('span', { class: 'bn', text: String(stop.n) }), h('span', { class: 'bname', text: stop.name }));
    if (stop.locked) head.append(h('span', { class: 'soon', text: 'Coming soon' }));
    const rows = h('div', { class: 'rows' });
    band.append(head, rows);
    for (let k = 0; k < 8; k++) {
      const n = b * 8 + k + 1, c = cellOf(n), sq = stop.squares ? stop.squares[k] : null;
      const kind = RHYTHM[k] === 'hidden' && stop.icon6 ? stop.icon6 : RHYTHM[k];
      const el = h('button', { class: 'sq', type: 'button', style: `grid-row:${c.rowInBand ? 1 : 2};grid-column:${c.col + 1}` });
      const stamp = sq && S.stamps[sq.id];
      el.append(h('span', { class: 'num', text: String(n) }), h('span', { class: 'ico', html: A.icon(kind) }));
      if (stamp) { el.classList.add('done'); el.append(h('span', { class: 'stamp ' + stamp, html: A.pawStamp(stamp) })); }
      if (stop.locked) el.classList.add('locked');
      else if (n === pos) el.classList.add('current');
      else if (n > pos) el.classList.add('future');
      el.setAttribute('aria-label', `Square ${n}` + (sq ? `: ${sq.title}` : `: ${stop.short}, coming soon`) + (stamp ? ', solved' : ''));
      el.dataset.n = n;
      onTap(el, () => tapSquare(n, sq, stop, el));
      rows.append(el); squares[n] = el;
    }
    bands.prepend(band);   // stop 1 ends up at the bottom
    band._rows = rows; band._stop = stop;
  }
  const chutes = h('div', { class: 'chutes' });
  wrap.append(chutes);
  const piece = h('div', { class: 'piece', html: A.mitzy({ outfit: S.wearing }) });
  wrap.append(piece);
  const status = h('div', { class: 'status' });
  const go = button('Keep going', () => keepGoing(), 'go primary');
  scr.append(bar, wrap, h('div', { class: 'bfoot' }, status, go));
  root.append(scr);

  const stopName = (n) => STOPS[Math.min(4, Math.floor((n - 1) / 8))].short;
  function paintFoot() {
    const n = position();
    const done = n > 8;
    status.textContent = done ? `Square 9 of 40 \u00b7 McDonald\u2019s (coming soon)` : `Square ${n} of 40 \u00b7 ${stopName(n)}`;
    const sq = STOP1.squares[n - 1];
    if (done && !S.postcards.includes('stop1')) go.textContent = 'See your postcard';
    else if (done) go.textContent = 'What\u2019s next?';
    else go.textContent = sq && S.puzzles[sq.id] && S.puzzles[sq.id].knocked ? 'Try again' : 'Keep going';
  }
  function keepGoing() {
    const n = position();
    if (n <= 8) { api.openSquare(STOP1.squares[n - 1], false); return; }
    if (!S.postcards.includes('stop1')) { api.openPostcard(); return; }
    card({ art: A.matt(), title: 'Next stop: McDonald\u2019s', body: 'The next part of the trip is still being built. Matt\u2019s buying when it\u2019s ready.<br>Your spot is saved. Any square with a paw can be played again.', buttons: [{ label: 'OK', value: 1 }] });
  }
  async function tapSquare(n, sq, stop, el) {
    const pos = position();
    if (stop.locked) { bubble(el, `${stop.short}: coming soon.`, { align: 'center', ms: 2500 }); return; }
    if (n === pos) { api.openSquare(sq, false); return; }
    if (n > pos) { bubble(piece, 'One square at a time! Tap \u201cKeep going\u201d.', { who: 'Kiki', align: 'center', ms: 3000 }); return; }
    const r = await card({ art: `<div class="ico big">${A.icon(RHYTHM[n - 1])}</div>`, title: `Square ${n}: ${sq.title}`, body: 'Play it again, just for fun? Replays cost nothing.' + (S.stamps[sq.id] === 'navy' ? '<br>Do it without Tux emptying the dish and the paw turns gold.' : ''), buttons: [{ label: 'Play it again', value: 'go' }, { label: 'Not now', value: null, cls: 'quiet' }] });
    if (r) api.openSquare(sq, true);
  }

  // ---------- layout: pictures inside the squares, the chutes, Mitzy
  function layout() {
    const A2 = art();
    for (const band of bands.children) {
      const rows = band._rows, stop = band._stop, W = rows.clientWidth, H = rows.clientHeight;
      if (!W || !H) continue;
      const base = stop.locked ? A2.locked[stop.n - 2] : A2.line;
      rows.style.backgroundImage = base; rows.style.backgroundSize = `${W}px ${H}px`;
      for (const el of rows.children) {
        const n = +el.dataset.n, c = cellOf(n);
        const solved = !stop.locked && el.classList.contains('done');
        el.style.backgroundImage = solved ? A2.color : base;
        el.style.backgroundSize = `${W}px ${H}px`;
        el.style.backgroundPosition = `${-(el.offsetLeft + el.clientLeft)}px ${-(el.offsetTop + el.clientTop)}px`;
      }
    }
    drawChutes();
    placePiece(position(), false);
  }
  function rel(el) { const a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  function spot(n) { const r = rel(squares[Math.min(40, n)]); return { x: r.x + r.w * 0.66, y: r.y + r.h - 4, h: r.h }; }
  function placePiece(n, animate) {
    const s = spot(n), ph = Math.max(60, s.h * 1.45);
    piece.style.height = ph + 'px'; piece.style.width = ph * 0.95 + 'px';
    piece.style.transform = `translate(${s.x - ph * 0.47}px, ${s.y - ph}px)`;
    piece._at = n;
  }
  function drawChutes() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">`;
    for (const ch of CHUTES) {
      const a = rel(squares[ch.from]), b = rel(squares[ch.to]);
      const x1 = a.x + a.w * 0.9, y1 = a.y + a.h * 0.25, x2 = b.x + b.w * 0.9, y2 = b.y + b.h * 0.8;
      const bend = a.w * 0.14;
      const d = `M${x1} ${y1} C${x1 - bend} ${y1 + (y2 - y1) * 0.35} ${x2 + bend} ${y1 + (y2 - y1) * 0.65} ${x2} ${y2}`;
      const locked = ch.from > 8;
      svg += `<g opacity="${locked ? 0.45 : 1}"><path d="${d}" stroke="${A.C.navy}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${A.C.pink}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fff" stroke-width="3" stroke-dasharray="6 10" fill="none"/></g>`;
    }
    svg += '</svg>';
    chutes.innerHTML = svg;
    // the bad cat at the top of each chute
    for (const ch of CHUTES) {
      const a = rel(squares[ch.from]); const s = Math.max(34, a.h * 0.62);
      const who = h('div', { class: 'chutecat' + (ch.from > 8 ? ' dim' : ''), html: ch.who === 'tux' ? A.tux({ base: null }) : A.spidey({ base: null }) });
      who.style.width = s + 'px'; who.style.height = s + 'px'; who.style.left = (a.x + a.w * 0.9 - s * 0.3) + 'px'; who.style.top = (a.y - s * 0.45) + 'px';
      chutes.append(who);
      if (ch.from === STOP1.chute.from) who.dataset.chute = ch.id;
    }
  }

  // Mitzy moving from one square to the next: a hop, or a climb up a ladder at the end of a row
  async function move(from, to) {
    for (let n = from; n < to; n++) {
      const a = spot(n), b = spot(n + 1), ph = parseFloat(piece.style.height), T = (s) => `translate(${s.x - ph * 0.47}px, ${s.y - ph}px)`;
      const climb = cellOf(n).r !== cellOf(n + 1).r;
      if (climb) {
        const lad = h('div', { class: 'ladder' }); const top = b.y - b.h * 0.2, bot = a.y;
        lad.style.left = (a.x - 22) + 'px'; lad.style.top = top + 'px'; lad.style.height = (bot - top) + 'px';
        wrap.insertBefore(lad, piece);
        await lad.animate([{ opacity: 0, transform: 'scaleY(.2)' }, { opacity: 1, transform: 'scaleY(1)' }], { duration: 350, fill: 'forwards', easing: 'ease-out' }).finished;
        const steps = 4, kf = [];
        for (let i = 0; i <= steps; i++) { const y = a.y + (b.y - a.y) * (i / steps); kf.push({ transform: `translate(${a.x - ph * 0.47}px, ${y - ph}px)` }, { transform: `translate(${a.x - ph * 0.47}px, ${y - ph - 6}px)` }); }
        for (let i = 0; i < steps; i++) sfx.tick();
        await piece.animate(kf, { duration: 1100, easing: 'linear', fill: 'forwards' }).finished;
        await piece.animate([{ transform: `translate(${a.x - ph * 0.47}px, ${b.y - ph}px)` }, { transform: T(b) }], { duration: 250, fill: 'forwards' }).finished;
        lad.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => lad.remove());
      } else {
        const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - a.h * 0.7 };
        await piece.animate([{ transform: T(a) }, { transform: T(mid), offset: 0.5 }, { transform: T(b) }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }).finished;
      }
      sfx.tock();
      piece.style.transform = T(b);
      piece.getAnimations().forEach((an) => an.cancel());
    }
  }

  // Spidey takes the chute instead of Kiki, and comes back up with a scratch ticket
  async function chuteGag() {
    const ch = STOP1.chute;
    const cat = chutes.querySelector(`[data-chute="${ch.id}"]`); if (!cat) return false;
    const a = rel(squares[ch.from]), b = rel(squares[ch.to]);
    const dy = (b.y + b.h * 0.5) - (a.y), dx = 30;
    sfx.paper();
    await cat.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx}px, ${dy * 0.5}px) rotate(20deg)` }, { transform: `translate(0, ${dy}px) rotate(0)` }], { duration: 1100, easing: 'ease-in', fill: 'forwards' }).finished;
    sfx.thump();
    await wait(500);
    await cat.animate([{ transform: `translate(0, ${dy}px)` }, { transform: 'translate(0,0)' }], { duration: 900, easing: 'ease-out', fill: 'forwards' }).finished;
    return true;
  }

  paintFoot();
  const ro = new ResizeObserver(() => layout()); ro.observe(wrap);
  requestAnimationFrame(layout);
  root._cleanup = () => ro.disconnect();

  (async () => {
    await wait(60); layout();
    if (api.moveFrom && api.moveFrom < pos) { placePiece(api.moveFrom); await wait(350); await move(api.moveFrom, pos); }
    // the gag chute: Mitzy landed at the top of it
    if (pos === STOP1.chute.from && !S.chutes[STOP1.chute.id]) {
      await wait(300);
      await chuteGag();
      S.chutes[STOP1.chute.id] = true; S.tickets.push({ id: STOP1.chute.id, scratched: false }); save();
      const r = await card({ art: A.spidey(), title: 'Spidey took the slide!', body: 'Kiki landed on the slide, but Spidey went down it instead (he always does). He came back up with a scratch ticket for you.', buttons: [{ label: 'Scratch it', value: 'go' }] });
      if (r) api.openTicket(STOP1.chute.id);
      return;
    }
    if (!S.seen.intro) { S.seen.intro = 1; save(); bubble(piece, 'Let\u2019s go to Hampton! One puzzle at a time. Tap \u201cKeep going\u201d.', { who: 'Kiki', side: 'above', align: 'left', ms: 9000 }); }
    else if (pos > 8 && !S.postcards.includes('stop1')) bubble(go, 'The postcard is ready!', { side: 'above', align: 'center', ms: 6000 });
  })();
}
