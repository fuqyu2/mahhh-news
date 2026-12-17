// Mini and Big crosswords. Works like the site crossword she already knows: tap a square, tap letters
// on the QWERTY keypad, a right word turns green and locks, and "Give me a letter" is always there.
// No Check button: a word that is completely filled in and wrong counts as a wrong answer. Tux takes a
// treat and the wrong letters are rubbed out.
import { h, button, onTap, wait } from '../input.js?v=1';
import { fitText } from '../ui.js?v=1';

// ---------- plain logic (also used by tools/validate.mjs)
export function parse(sq) {
  const g = sq.grid, R = g.length, Cn = g[0].length, cells = {}, words = [], starts = {};
  const open = (r, c) => r >= 0 && c >= 0 && r < R && c < Cn && g[r][c] !== '#';
  let num = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) {
    if (!open(r, c)) continue;
    const k = r + ',' + c; cells[k] = { k, r, c, sol: g[r][c], words: [] };
    const a = !open(r, c - 1) && open(r, c + 1), d = !open(r - 1, c) && open(r + 1, c);
    if (a || d) { num++; starts[k] = num; }
    if (a) { const ks = []; for (let j = c; open(r, j); j++) ks.push(r + ',' + j); words.push({ id: num + 'A', num, dir: 'across', cells: ks }); }
    if (d) { const ks = []; for (let j = r; open(j, c); j++) ks.push(j + ',' + c); words.push({ id: num + 'D', num, dir: 'down', cells: ks }); }
  }
  for (const w of words) { w.answer = w.cells.map((k) => cells[k].sol).join(''); w.clue = (sq.clues || {})[w.id]; for (const k of w.cells) cells[k].words.push(w.id); }
  return { R, C: Cn, cells, words, starts, byId: Object.fromEntries(words.map((w) => [w.id, w])) };
}

const KEYROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function mount(body, sq, ctx) {
  const big = sq.type === 'big';
  const X = parse(sq);
  const ids = X.words.map((w) => w.id);
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : null;
  const fresh = () => { const st = { v: 1, L: {}, solved: [], fixed: [] }; if (ctx.mercy('crossword')) giveFreebies(st); return st; };
  function giveFreebies(st) {   // mercy: one free letter in each word
    for (const w of X.words) {
      if (w.cells.some((k) => st.fixed.includes(k))) continue;
      const k = w.cells.find((q) => X.cells[q].words.length === 1) || w.cells[0];
      st.fixed.push(k); st.L[k] = X.cells[k].sol;
    }
  }
  if (!p) p = fresh();

  const ui = { act: null, idx: 0, busy: false };
  const isSolved = (id) => p.solved.includes(id);
  const lockedCell = (k) => p.fixed.includes(k) || X.cells[k].words.some(isSolved);
  const full = (w) => w.cells.every((k) => p.L[k]);
  const right = (w) => w.cells.every((k) => p.L[k] === X.cells[k].sol);

  // ---------- DOM
  const area = h('div', { class: 'xw-area' });
  const grid = h('div', { class: 'xw-grid', role: 'grid', 'aria-label': 'Crossword grid' });
  area.append(grid);
  const prev = button('\u2039', () => select(nextWord(-1)), 'xw-arrow'); prev.setAttribute('aria-label', 'Previous clue');
  const next = button('\u203a', () => select(nextWord(1)), 'xw-arrow'); next.setAttribute('aria-label', 'Next clue');
  const now = h('div', { class: 'xw-now', 'aria-live': 'polite' });
  onTap(now, () => showAll());
  const nowRow = h('div', { class: 'xw-nowrow' }, prev, now, next);
  const keys = h('div', { class: 'xw-keys' });
  for (const row of KEYROWS) { const r = h('div', { class: 'krow' }); for (const ch of row) { const b = button(ch, () => type(ch), 'key'); b.dataset.k = ch; r.append(b); } keys.append(r); }
  const tools = h('div', { class: 'krow tools' }, button('\u232b Erase', () => type('<'), 'key erase'), button('All clues', () => showAll(), 'key clues'), button('Give me a letter', () => giveLetter(), 'key give'));
  keys.append(tools);
  body.append(h('div', { class: 'xw' + (big ? ' big' : ' mini') }, area, nowRow, keys));

  const els = {};
  grid.style.gridTemplateColumns = `repeat(${X.C}, var(--cell))`;
  for (let r = 0; r < X.R; r++) for (let c = 0; c < X.C; c++) {
    const k = r + ',' + c;
    if (!X.cells[k]) { grid.append(h('div', { class: 'cell block' })); continue; }
    const d = h('div', { class: 'cell', role: 'gridcell' });
    if (X.starts[k]) d.append(h('b', { text: X.starts[k] }));
    if (sq.circle && sq.circle[0] === r && sq.circle[1] === c) d.classList.add('circled');
    const t = h('span'); d.append(t); els[k] = { d, t };
    onTap(d, () => pickCell(k));
    grid.append(d);
  }
  const ro = new ResizeObserver(() => size()); ro.observe(area);
  function size() {
    const w = area.clientWidth, hh = area.clientHeight; if (!w || !hh) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const cell = Math.floor(Math.min((w - 8) / X.C, (hh - 8) / X.R, rem * (big ? 9.4 : 10.4)));
    grid.style.setProperty('--cell', cell + 'px');
    grid.style.fontSize = Math.floor(cell * 0.6) + 'px';
  }

  // ---------- selection
  function nextWord(dir) {
    const order = X.words.slice().sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1)).map((w) => w.id);
    let i = order.indexOf(ui.act.id);
    for (let n = 0; n < order.length; n++) { i = (i + dir + order.length) % order.length; if (!isSolved(order[i])) return order[i]; }
    return order[(order.indexOf(ui.act.id) + dir + order.length) % order.length];
  }
  function select(id, idx) {
    ui.act = X.byId[id];
    ui.idx = idx !== undefined ? idx : Math.max(0, ui.act.cells.findIndex((k) => !lockedCell(k) && !p.L[k]));
    if (ui.idx < 0) ui.idx = 0;
    paint();
  }
  function pickCell(k) {
    if (ui.busy) return;
    ctx.clearBubble();
    const ws = X.cells[k].words;
    let id = ws.includes(ui.act && ui.act.id) ? ui.act.id : (ws.find((q) => !isSolved(q)) || ws[0]);
    if (ws.length > 1 && ui.act && ui.act.cells[ui.idx] === k) id = ws.find((q) => q !== ui.act.id);
    ui.act = X.byId[id]; ui.idx = ui.act.cells.indexOf(k); paint();
  }

  // ---------- typing
  async function type(ch) {
    const w = ui.act; if (!w || ui.busy) return;
    ctx.clearBubble();
    if (ch === '<') {
      let k = w.cells[ui.idx];
      if ((!p.L[k] || lockedCell(k)) && ui.idx > 0) { let j = ui.idx - 1; while (j > 0 && lockedCell(w.cells[j])) j--; ui.idx = j; k = w.cells[j]; }
      if (!lockedCell(k)) { delete p.L[k]; ctx.sfx.tick(); }
      save(); paint(); return;
    }
    let k = w.cells[ui.idx];
    if (lockedCell(k)) {
      // a letter already known to be right: typing it again just steps over it, typing anything else goes in the next open square
      if (X.cells[k].sol === ch) { ctx.sfx.tick(); if (ui.idx < w.cells.length - 1) ui.idx++; paint(); return; }
      const j = w.cells.findIndex((q, i) => i >= ui.idx && !lockedCell(q)); if (j < 0) return; ui.idx = j; k = w.cells[j];
    }
    p.L[k] = ch; ctx.sfx.pencil();
    if (ui.idx < w.cells.length - 1) ui.idx++;
    paint();
    await after(X.cells[k].words, true);
  }

  // look at the words that just changed: lock the right ones, rub out (and pay for) the wrong ones
  async function after(wordIds, costs) {
    const newly = [], wrong = [];
    for (const id of wordIds) { const w = X.byId[id]; if (isSolved(id) || !full(w)) continue; if (right(w)) newly.push(id); else wrong.push(w); }
    for (const id of newly) { p.solved.push(id); }
    save(); paint();
    if (newly.length) { ctx.sfx.tick(); for (const id of newly) flash(X.byId[id], 'justok'); }
    if (p.solved.length === X.words.length) { await win(); return; }
    if (wrong.length) {
      ui.busy = true;
      for (const w of wrong) flash(w, 'bad');
      await wait(500);
      let res = 'ok';
      if (costs) res = await ctx.wrong(els[wrong[0].cells[Math.floor(wrong[0].cells.length / 2)]].d, big
        ? { title: `Tux ran off with your last ${ctx.tune.bigRunaway} words`, text: 'He took them right off the page. The dish is full again, so carry on.', button: 'Carry on' }
        : { text: 'The grid got wiped. Same puzzle, fresh start.' });
      if (res === 'reset') {
        if (big) runaway(); else { p = fresh(); }
        save(); ui.busy = false; select(firstOpen()); return;
      }
      rubOut(wrong);
      if (!costs) ctx.duckSay('Some of those letters weren\u2019t right, so I rubbed them out.', 3000);
      ui.busy = false; save(); select(ui.act.id); return;
    }
    if (newly.includes(ui.act.id)) { ui.busy = true; await wait(650); ui.busy = false; select(nextWord(1)); }
  }
  function rubOut(ws) {
    for (const w of ws) for (const k of w.cells) {
      if (lockedCell(k)) continue;
      if (p.L[k] === X.cells[k].sol) { p.fixed.push(k); continue; }   // the right letters stay, and stay put
      delete p.L[k]; els[k].d.classList.add('rubbed'); setTimeout(() => els[k].d.classList.remove('rubbed'), 500);
    }
    ctx.sfx.paper();
  }
  function runaway() {
    const gone = p.solved.splice(Math.max(0, p.solved.length - ctx.tune.bigRunaway));
    for (const id of gone) for (const k of X.byId[id].cells) if (!lockedCell(k)) delete p.L[k];
  }
  function flash(w, cls) { for (const k of w.cells) { const d = els[k].d; d.classList.remove(cls); void d.offsetWidth; d.classList.add(cls); setTimeout(() => d.classList.remove(cls), 900); } }
  const firstOpen = () => (X.words.find((w) => !isSolved(w.id)) || X.words[0]).id;

  async function giveLetter() {
    const w = ui.act; if (!w || ui.busy) return;
    ctx.clearBubble();
    let i = ui.idx; let k = w.cells[i];
    if (p.L[k] === X.cells[k].sol || lockedCell(k)) { i = w.cells.findIndex((q) => p.L[q] !== X.cells[q].sol); if (i < 0) return; k = w.cells[i]; }
    p.L[k] = X.cells[k].sol; ctx.sfx.pencil();
    let j = i + 1; while (j < w.cells.length && lockedCell(w.cells[j])) j++;
    ui.idx = j < w.cells.length ? j : i;
    paint();
    await after(X.cells[k].words, false);   // free: a word it completes wrongly is rubbed out without a treat
  }

  async function win() {
    ui.busy = true; paint();
    grid.classList.add('allok');
    ctx.sfx.pencil();
    await wait(900);
    ctx.solved();
  }

  function save() { ctx.save(p); }
  function paint() {
    for (const k in els) {
      const e = els[k], c = X.cells[k];
      e.t.textContent = p.L[k] || '';
      const inAct = !!ui.act && ui.act.cells.includes(k);
      e.d.classList.toggle('act', inAct);
      e.d.classList.toggle('cur', inAct && ui.act.cells[ui.idx] === k);
      e.d.classList.toggle('ok', c.words.some(isSolved));
      e.d.classList.toggle('fixed', p.fixed.includes(k) && !c.words.some(isSolved));
    }
    if (ui.act) {
      now.innerHTML = '';
      now.append(h('b', { text: `${ui.act.num} ${ui.act.dir === 'across' ? 'Across' : 'Down'}` }), h('span', { text: ui.act.clue }));
      now.classList.toggle('ok', isSolved(ui.act.id));
      fitText(now, 20);
    }
  }

  function showAll() {
    if (ui.busy) return;
    const layer = h('div', { class: 'overlay clues in', role: 'dialog', 'aria-modal': 'true' });
    const close = (id) => { layer.remove(); if (id) select(id); };
    const list = h('div', { class: 'clue-list' });
    for (const dir of ['across', 'down']) {
      list.append(h('h3', { text: dir === 'across' ? 'Across' : 'Down' }));
      for (const w of X.words.filter((q) => q.dir === dir)) {
        const b = button('', () => close(w.id), 'clue' + (isSolved(w.id) ? ' done' : '') + (ui.act === w ? ' here' : ''));
        b.append(h('b', { text: w.num + ' ' }), h('span', { text: w.clue }));
        list.append(b);
      }
    }
    layer.append(h('div', { class: 'card' }, h('h2', { text: 'All the clues' }), h('p', { class: 'sub', text: 'Tap a clue to go to it.' }), list, h('div', { class: 'card-buttons' }, button('Close', () => close(null), 'primary'))));
    document.getElementById('app').append(layer);
  }

  select(p.solved.length ? firstOpen() : X.words[0].id);
  setTimeout(size, 0);

  return {
    destroy() { ro.disconnect(); },
    hintKey: () => ui.act && ui.act.id,
    hint(tier) {
      const w = ui.act; if (!w || ui.busy) return null;
      if (isSolved(w.id)) return { text: 'That one\u2019s done! Pick a clue that isn\u2019t green yet.' };
      const authored = sq.hints && sq.hints[w.id];
      const first = `It starts with \u201c${w.answer[0]}\u201d.`;
      if (tier === 1) return { text: authored || `It\u2019s ${w.answer.length} letters. ${first}` };
      if (tier === 2) return { text: authored ? `${first} It\u2019s ${w.answer.length} letters long.` : `${first} It ends with \u201c${w.answer[w.answer.length - 1]}\u201d.` };
      giveLetter();
      return { text: 'There\u2019s a letter for you. I can keep going if you need.' };
    },
    demo: () => ({ text: 'Tap a square, then tap the letters below. When a word is right it turns green and stays put.', el: () => keys.querySelector(`[data-k="${ui.act.answer[ui.idx] || ui.act.answer[0]}"]`) }),
    async solve() {
      ui.busy = true;
      for (const w of X.words) { for (const k of w.cells) { if (!p.L[k] || p.L[k] !== X.cells[k].sol) { p.L[k] = X.cells[k].sol; } } if (!isSolved(w.id)) p.solved.push(w.id); paint(); await wait(60); }
      save(); await win();
    },
    _state: () => p, _parse: X,
  };
}
