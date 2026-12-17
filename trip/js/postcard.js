// The end of a stop: unscramble the tray letters to finish the cartoon joke (no dish, it's a prize),
// then the postcard, which goes on the fridge. The fridge also holds Kiki's outfits.
import { h, button, onTap, wait } from './input.js?v=1';
import * as A from './art.js?v=1';
import { STOP1, OUTFITS } from '../data/stop1.js?v=1';
import { state, save } from './state.js?v=1';
import { sfx } from './sound.js?v=1';
import { bubble, clearBubbles, confetti, ghostFinger } from './ui.js?v=1';
import { postcardFront } from './scenes.js?v=1';
import { mount as mountTiles } from './puzzles/tiles.js?v=1';
import { rng } from './rand.js?v=1';

function cartoon() {
  // Kiki at a fancy dinner: a table with a candle, and her in her (natural) tuxedo
  return `<svg viewBox="-170 -230 340 250" aria-hidden="true"><rect x="-170" y="-230" width="340" height="250" fill="${A.C.card}"/><path d="M-170 -10 H170 V20 H-170Z" fill="${A.C.mustard}" stroke="${A.C.navy}" stroke-width="4"/>`
    + `<path d="M40 -70 H160 V-58 H40Z" fill="${A.C.white}" stroke="${A.C.navy}" stroke-width="4"/><path d="M60 -58 V-10 M140 -58 V-10" stroke="${A.C.navy}" stroke-width="6"/><path d="M90 -110 h10 v40 h-10z" fill="${A.C.cream}" stroke="${A.C.navy}" stroke-width="3"/><path d="M95 -112 q-8 -12 0 -24 q8 12 0 24z" fill="${A.C.mustard}" stroke="${A.C.navy}" stroke-width="3"/><ellipse cx="128" cy="-74" rx="18" ry="5" fill="${A.C.white}" stroke="${A.C.navy}" stroke-width="3"/>`
    + `<g transform="translate(-40 -6) scale(.95)">${A.mitzyBody({})}<path d="M-4 -98 L-20 -106 L-20 -88Z M-4 -98 L12 -106 L12 -88Z" fill="${A.C.navy}" stroke="${A.C.navy}" stroke-width="3"/></g></svg>`;
}

export function showTray(root, { onDone, onBack, soundButton }) {
  const S = state();
  root.innerHTML = '';
  const letters = STOP1.squares.map((sq) => S.tray[sq.id]).filter(Boolean);
  let scramble = letters.join('');
  if (scramble.length !== STOP1.tray.answer.length || [...scramble].sort().join('') !== [...STOP1.tray.answer].sort().join('')) scramble = STOP1.tray.answer;   // safety: always solvable
  if (scramble === STOP1.tray.answer) scramble = rng('tray').shuffle([...scramble]).join('');
  const scr = h('section', { class: 'screen puzzle type-tray', 'aria-label': 'The tray' });
  const duckBtn = h('button', { class: 'duckbtn', type: 'button', 'aria-label': 'Ask the duck for a hint', id: 'duck' });
  duckBtn.innerHTML = A.duck({ base: null }) + '<span>Hint</span>';
  const bar = h('header', { class: 'pbar' }, button('\u2039 Back to the board', () => onBack(), 'back'), h('div', { class: 'ptitle' }, h('small', { text: 'Stop 1 is done!' }), h('span', { text: 'The tray' })), soundButton());
  const stakes = h('div', { class: 'stakes' }, h('div', { class: 'stakeslot' }, h('div', { class: 'tray-note', html: 'Every letter you circled landed in the tray.<br><b>No treats at stake here.</b>' })), duckBtn);
  const body = h('div', { class: 'pbody' });
  scr.append(bar, stakes, body); root.append(scr);
  const sq = { id: 's1-tray', type: 'jumble', cartoon: cartoon(), question: STOP1.tray.question, lead: STOP1.tray.lead, answer: STOP1.tray.answer, scramble, circle: -1, clue: '', hints: STOP1.tray.hints };
  const ctx = {
    sq, type: 'tray', tune: {}, sfx, body, saved: null, attempt: 0, mercy: () => false, rand: (s) => rng('tray' + s),
    save() { }, duckSay: (t) => bubble(duckBtn, t, { who: 'Duck' }), clearBubble: () => clearBubbles(duckBtn), busy() { },
    async wrong() { bubble(duckBtn, 'Not quite. The green ones were in the right place. No treats at stake, try again!', { who: 'Duck', ms: 4000 }); return 'ok'; },
    async solved() { sfx.stamp(); confetti(body); await wait(1200); onDone(); },
  };
  const mod = mountTiles(body, sq, ctx);
  let tier = 0;
  onTap(duckBtn, () => { const r = mod.hint(++tier); if (r && r.text) ctx.duckSay(r.text); });
  if (!S.seen.tray) { S.seen.tray = 1; save(); setTimeout(async () => { ctx.duckSay('Your tray letters! Tap them in order to finish the joke.'); await wait(400); const d = mod.demo(); await ghostFinger(d.el()); }, 400); }
  return mod;
}

function postcardEl(stopId, { big = false } = {}) {
  const S = state(); const P = STOP1.postcard;
  const gold = STOP1.squares.every((sq) => S.stamps[sq.id] === 'gold');
  const front = h('div', { class: 'pc-face pc-front' }, h('div', { class: 'pc-pic', html: postcardFront(S.wearing) }), h('div', { class: 'pc-greet' }, h('small', { text: 'Greetings from' }), h('b', { text: 'HOME' }), h('small', { text: 'North Andover, Mass.' })));
  const back = h('div', { class: 'pc-face pc-back' },
    h('div', { class: 'pc-msg' }, ...P.lines.map((l) => h('p', { text: l })), h('p', { class: 'pc-next', text: P.next })),
    h('div', { class: 'pc-addr' }, h('div', { class: 'pc-stampbox', html: A.mitzy({ base: null }) }), h('div', { class: 'pc-to' }, h('span', { text: 'To: Mom' }), h('span', { text: 'The apartment' }), h('span', { text: 'North Andover, Mass.' }))));
  return h('div', { class: 'postcard' + (gold ? ' gold' : '') + (big ? ' big' : '') }, front, back);
}

export function showPostcard(root, { onDone, soundButton }) {
  const S = state();
  root.innerHTML = '';
  const pc = postcardEl('stop1', { big: true });
  const flip = button('Turn it over', () => { pc.classList.toggle('flipped'); sfx.paper(); flip.textContent = pc.classList.contains('flipped') ? 'Turn it back' : 'Turn it over'; if (pc.classList.contains('flipped')) putUp.classList.remove('hidden'); }, '');
  const putUp = button('Put it on the fridge', () => { if (!S.postcards.includes('stop1')) S.postcards.push('stop1'); save(); onDone(); }, 'primary hidden');
  const scr = h('section', { class: 'screen pcscr', 'aria-label': 'Postcard' },
    h('header', { class: 'pbar' }, h('div', { class: 'ptitle' }, h('small', { text: 'Stop 1 of 5' }), h('span', { text: 'A postcard came!' })), soundButton()),
    h('div', { class: 'pc-body' }, h('p', { class: 'pc-from', text: `From ${STOP1.postcard.from}` }), pc, h('div', { class: 'pc-buttons' }, flip, putUp)));
  root.append(scr);
  sfx.paper();
}

function viewPostcard() {
  const pc = postcardEl('stop1', { big: true }); pc.classList.add('flipped');
  const layer = h('div', { class: 'overlay pcview in', role: 'dialog', 'aria-modal': 'true' });
  const flip = button('Turn it over', () => { pc.classList.toggle('flipped'); sfx.paper(); }, '');
  layer.append(h('div', { class: 'card' }, pc, h('div', { class: 'card-buttons' }, flip, button('Put it back', () => layer.remove(), 'primary'))));
  document.getElementById('app').append(layer);
}

export function showFridge(root, { onBack, soundButton, justAdded = false }) {
  const S = state();
  root.innerHTML = '';
  const door = h('div', { class: 'fridge-door' });
  const cards = h('div', { class: 'fridge-cards' });
  if (S.postcards.includes('stop1')) {
    const gold = STOP1.squares.every((sq) => S.stamps[sq.id] === 'gold');
    const thumb = h('div', { class: 'pc-thumb' + (gold ? ' gold' : ''), html: postcardFront(S.wearing) }, h('b', { text: 'HOME' }), h('em', { text: 'Tap to read' }));
    const holder = h('button', { class: 'pc-holder', type: 'button', 'aria-label': 'The Home postcard. Tap to read it.' }, h('span', { class: 'magnet' }), thumb);
    onTap(holder, () => viewPostcard());
    cards.append(holder);
  } else cards.append(h('div', { class: 'fridge-empty', text: 'Postcards go here. You get one at the end of each stop.' }));
  for (const name of ['McDonald\u2019s', 'Pomps Pond', 'The highway', 'Hampton Beach']) cards.append(h('div', { class: 'pc-slot' }, h('span', { text: name }), h('small', { text: 'coming soon' })));
  const wardrobe = h('div', { class: 'wardrobe' }, h('h3', { text: 'Kiki\u2019s outfits' }));
  if (!S.wardrobe.length) wardrobe.append(h('p', { class: 'muted', text: 'Win the ball games for scratch tickets. Some tickets win outfits for Kiki.' }));
  const row = h('div', { class: 'wd-row' });
  const kiki = h('div', { class: 'wd-kiki', html: A.mitzy({ outfit: S.wearing }) });
  for (const item of S.wardrobe) {
    const b = button('', () => { S.wearing = S.wearing === item ? null : item; save(); paint(); }, 'wd-item');
    b.dataset.item = item; row.append(b);
  }
  function paint() {
    kiki.innerHTML = A.mitzy({ outfit: S.wearing });
    for (const b of row.children) { const it = b.dataset.item; b.innerHTML = `<span>${OUTFITS[it]}</span><em>${S.wearing === it ? 'Wearing it' : 'Put it on'}</em>`; b.classList.toggle('on', S.wearing === it); }
  }
  paint();
  if (S.wardrobe.length) wardrobe.append(h('div', { class: 'wd-wrap' }, kiki, row));
  door.append(h('div', { class: 'fridge-handle' }), cards, wardrobe);
  const note = justAdded ? h('div', { class: 'rest-note' }, h('b', { text: 'Good place to rest.' }), h('span', { text: ' Your spot is saved.' })) : null;
  const scr = h('section', { class: 'screen fridge', 'aria-label': 'The fridge' },
    h('header', { class: 'pbar' }, button('\u2039 Back to the board', () => onBack(), 'back'), h('div', { class: 'ptitle' }, h('span', { text: 'The fridge' })), soundButton()),
    h('div', { class: 'fridge-body' }, note, door));
  root.append(scr);
  if (justAdded) { sfx.stamp(); setTimeout(() => confetti(cards), 200); }
}
