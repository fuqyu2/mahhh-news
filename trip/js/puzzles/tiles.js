// Riddle and Jumble: tap letter tiles into the blanks. Tap a placed tile to send it back.
// A complete wrong answer shows which letters were in the right place, then Tux takes a treat.
import { h, button, onTap, wait } from '../input.js?v=1';

export function mount(body, sq, ctx) {
  const isRiddle = sq.type === 'riddle';
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : null;
  let cur, tiles = [], slots = [], bankSpots = [];
  const wrap = h('div', { class: 'tiles-wrap' });
  const prompt = h('div', { class: 'tiles-prompt' });
  const slotRow = h('div', { class: 'slots' });
  const bank = h('div', { class: 'bank' });
  const help = h('p', { class: 'tiles-help' });
  const clearBtn = button('Send the letters back', () => { if (locked) return; tiles.forEach((t, i) => { if (t.at >= 0 && !p.locked[t.at]) moveTo(i, -1); }); persist(); }, 'quiet small');
  wrap.append(prompt, slotRow, bank, h('div', { class: 'tiles-foot' }, help, clearBtn));
  body.append(wrap);
  let locked = false;

  function puzzle() { return p.which === 1 ? sq.spare : sq; }
  function newState(which) {
    const P = which === 1 ? sq.spare : sq;
    let order;
    if (!isRiddle) order = P.scramble.split('');
    else { const r = ctx.rand('bank' + which); do { order = r.shuffle(P.answer.split('')); } while (order.join('') === P.answer); }
    const st = { v: 1, which, order, at: order.map(() => -1), locked: P.answer.split('').map(() => false) };
    if (ctx.mercy()) { const i = order.findIndex((ch) => ch === P.answer[0]); st.at[i] = 0; st.locked[0] = true; }
    return st;
  }
  if (!p) { p = newState(0); ctx.save(p); }

  function build() {
    cur = puzzle();
    prompt.innerHTML = '';
    if (isRiddle) prompt.append(h('div', { class: 'riddle-card' }, h('span', { class: 'riddle-q', text: cur.prompt })));
    else if (sq.cartoon) prompt.append(h('div', { class: 'cartoon-card' }, h('div', { class: 'cartoon', html: sq.cartoon }), h('div', { class: 'cartoon-q' }, h('b', { text: sq.question }), h('span', { text: sq.lead + ' \u2026' }))));
    else prompt.append(h('div', { class: 'jumble-card' }, h('div', { class: 'jumble-head', text: 'Unscramble the letters' }), h('div', { class: 'jumble-clue' }, h('b', { text: 'Clue: ' }), cur.clue)));
    help.textContent = isRiddle ? 'Tap the letters to spell the answer.' : sq.cartoon ? 'The letters from your tray. Tap them in order to finish the joke.' : 'Tap the letters in the right order.';
    slotRow.innerHTML = ''; bank.innerHTML = '';
    const n = cur.answer.length;
    wrap.style.setProperty('--n', Math.max(n, 5));
    slots = cur.answer.split('').map((_, i) => { const s = h('div', { class: 'slot' + (i === cur.circle ? ' circled' : '') }); slotRow.append(s); return s; });
    bankSpots = p.order.map(() => { const s = h('div', { class: 'bankspot' }); bank.append(s); return s; });
    tiles = p.order.map((ch, i) => {
      const t = h('button', { class: 'tile', type: 'button', 'aria-label': ch, text: ch });
      onTap(t, () => tapTile(i));
      return { el: t, ch, at: p.at[i] };
    });
    tiles.forEach((t, i) => place(i));
    paintLocks();
  }
  function place(i) { const t = tiles[i]; (t.at >= 0 ? slots[t.at] : bankSpots[i]).append(t.el); }
  function paintLocks() { tiles.forEach((t) => t.el.classList.toggle('locked', t.at >= 0 && p.locked[t.at])); }
  function persist() { p.at = tiles.map((t) => t.at); ctx.save(p); }
  // move a tile with a little slide (FLIP)
  function moveTo(i, slot) {
    const t = tiles[i]; const a = t.el.getBoundingClientRect();
    t.at = slot; place(i);
    const b = t.el.getBoundingClientRect();
    t.el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }
  const firstEmpty = () => slots.findIndex((_, si) => !tiles.some((t) => t.at === si));

  async function tapTile(i) {
    if (locked) return;
    const t = tiles[i];
    ctx.clearBubble();
    if (t.at >= 0) { if (p.locked[t.at]) return; moveTo(i, -1); ctx.sfx.tick(); persist(); return; }
    const s = firstEmpty(); if (s < 0) return;
    moveTo(i, s); ctx.sfx.tick(); persist();
    if (firstEmpty() < 0) await check();
  }

  async function check() {
    const word = slots.map((_, si) => tiles.find((t) => t.at === si).ch).join('');
    if (word === cur.answer) { await win(); return; }
    locked = true;
    // show which letters were in the right place
    slots.forEach((s, si) => s.classList.add(word[si] === cur.answer[si] ? 'right' : 'wrongspot'));
    await wait(1500);
    const res = await ctx.wrong(slotRow, { text: isRiddle ? 'Here\u2019s a different riddle to try.' : 'Here\u2019s a different word to try.' });
    slots.forEach((s) => s.classList.remove('right', 'wrongspot'));
    if (res === 'reset') { p = newState(p.which === 1 ? 0 : 1); ctx.save(p); build(); locked = false; return; }
    tiles.forEach((t, i) => { if (t.at >= 0 && !p.locked[t.at]) moveTo(i, -1); });
    persist(); locked = false;
  }

  async function win() {
    locked = true;
    slots.forEach((s) => s.classList.add('right'));
    tiles.forEach((t) => t.el.classList.add('locked'));
    ctx.sfx.pencil();
    await wait(600);
    ctx.solved();
  }

  // put the right letter in the next unfinished blank and lock it
  function revealOne() {
    const si = slots.findIndex((_, k) => !p.locked[k]);
    if (si < 0) return false;
    const occupant = tiles.findIndex((t) => t.at === si);
    const want = cur.answer[si];
    if (occupant >= 0 && tiles[occupant].ch === want) { p.locked[si] = true; paintLocks(); persist(); return true; }
    if (occupant >= 0) moveTo(occupant, -1);
    let j = tiles.findIndex((t) => t.ch === want && t.at < 0);
    if (j < 0) j = tiles.findIndex((t) => t.ch === want && t.at >= 0 && !p.locked[t.at]);
    moveTo(j, si); p.locked[si] = true; paintLocks(); persist();
    return true;
  }

  build();
  return {
    destroy() { },
    hintKey: () => 'w' + p.which,
    hint(tier) {
      if (locked) return null;
      if (tier <= 2) return { text: cur.hints[tier - 1] };
      revealOne(); ctx.sfx.pencil();
      if (firstEmpty() < 0 && slots.every((_, si) => tiles.find((t) => t.at === si).ch === cur.answer[si])) setTimeout(win, 400);
      return { text: 'Here\u2019s one letter for you.' };
    },
    demo: () => ({ text: isRiddle ? 'Read the riddle, then tap the letters to spell the answer. Tap a letter again to send it back.' : 'Tap the letters in order to unscramble the word. Tap a letter again to send it back.', el: () => tiles.find((t) => t.ch === cur.answer[0] && t.at < 0)?.el }),
    async solve() {
      locked = true;
      for (let si = 0; si < slots.length; si++) { if (!p.locked[si]) { revealOne(); await wait(120); } }
      locked = false; await check();
    },
  };
}
