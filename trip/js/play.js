// One puzzle on screen: the frame around it (back button, dish, duck), the stakes, hints, solving,
// and the crash guard. The puzzle modules only know about the ctx object they're handed.
import { h, button, onTap, wait } from './input.js?v=1';
import * as A from './art.js?v=1';
import { TUNE } from './tuning.js?v=1';
import { state, save, logError, logLoss } from './state.js?v=1';
import { sfx, isMuted } from './sound.js?v=1';
import { card, bubble, clearBubbles, stealAnim, ghostFinger, confetti, closeCards } from './ui.js?v=1';
import { rng, hash } from './rand.js?v=1';

const MODULES = {
  riddle: () => import('./puzzles/tiles.js?v=1'),
  jumble: () => import('./puzzles/tiles.js?v=1'),
  mini: () => import('./puzzles/crossword.js?v=1'),
  big: () => import('./puzzles/crossword.js?v=1'),
  maze: () => import('./puzzles/maze.js?v=1'),
  hidden: () => import('./puzzles/hidden.js?v=1'),
  plinko: () => import('./puzzles/plinko.js?v=1'),
  hoop: () => import('./puzzles/hoop.js?v=1'),
};
const DISH = { riddle: 1, jumble: 1, mini: 1, big: 1, maze: 1 };
const TOYS = { plinko: 1, hoop: 1 };
const KIND = { riddle: 'Riddle', jumble: 'Jumble', mini: 'Mini crossword', big: 'Big crossword', maze: 'Maze', hidden: 'Hidden pictures', plinko: 'Plinko', hoop: 'Hoop toss' };

// the circled letter each puzzle drops into the stop's tray
export function trayLetter(sq) {
  if (sq.type === 'riddle' || sq.type === 'jumble') return sq.answer[sq.circle];
  if (sq.type === 'mini' || sq.type === 'big') return sq.grid[sq.circle[0]][sq.circle[1]];
  return sq.letter || null;
}

let current = null;   // the puzzle on screen (for the debug hooks)
export const currentPuzzle = () => current;

// sq: the square's data. opts: { replay, onExit(result), soundButton }
export async function openPuzzle(root, sq, opts) {
  const S = state(); const type = sq.type; const hasDish = !!DISH[type];
  const run = S.puzzles[sq.id] || (S.puzzles[sq.id] = { dish: TUNE.dish[type] || 3, knocked: false, attempt: 0, p: null, replay: !!opts.replay });
  if (opts.replay && !run.replayMarked) { run.replay = true; run.replayMarked = true; }
  save();

  root.innerHTML = '';
  const scr = h('section', { class: `screen puzzle type-${type}`, 'aria-label': KIND[type] });
  const back = button('\u2039 Back to the board', () => exit('back'), 'back');
  const title = h('div', { class: 'ptitle' }, h('small', { text: `Square ${sq.n} of 40` }), h('span', { text: KIND[type] }));
  const bar = h('header', { class: 'pbar' }, back, title, opts.soundButton());
  const stakes = h('div', { class: 'stakes' });
  const duckBtn = h('button', { class: 'duckbtn', type: 'button', 'aria-label': 'Ask the duck for a hint', id: 'duck' });
  duckBtn.innerHTML = A.duck({ base: null }) + '<span>Hint</span>';
  const body = h('div', { class: 'pbody' });
  scr.append(bar, stakes, body);
  root.append(scr);

  // the dish, with Tux lurking beside it
  let dishEl = null, tuxEl = null, treatLabel = null;
  if (hasDish) {
    tuxEl = h('div', { class: 'tuxlurk', html: A.tux() });
    dishEl = h('div', { class: 'dish', html: A.dishSvg(run.dish, TUNE.dish[type] || 3) });
    treatLabel = h('div', { class: 'dishlabel' });
    stakes.append(h('div', { class: 'dishwrap' }, tuxEl, dishEl, treatLabel));
    paintDish();
  }
  const stakesSlot = h('div', { class: 'stakeslot' });
  stakes.append(stakesSlot, duckBtn);

  function paintDish() {
    if (!dishEl) return;
    dishEl.innerHTML = A.dishSvg(run.dish, TUNE.dish[type] || 3);
    treatLabel.textContent = run.dish === 1 ? '1 treat left' : `${run.dish} treats left`;
    dishEl.classList.toggle('last', run.dish === 1);
  }

  const losses = () => S.losses[sq.id] || 0;
  let mod = null, busy = false, done = false, tiers = {};
  const ctx = {
    sq, type, tune: TUNE, sfx, body, stakesSlot,
    get saved() { return run.p; },
    get attempt() { return run.attempt; },
    get losses() { return losses(); },
    get dish() { return run.dish; },
    mercy: (kind = 'other') => losses() >= (kind === 'crossword' ? TUNE.mercy.crosswordAfter : TUNE.mercy.otherAfter),
    rand: (salt = '') => rng(hash(sq.id + ':' + run.attempt + ':' + salt)),
    save(p) { run.p = p; save(); },
    duckSay(text, ms = 0) { bubble(duckBtn, text, { who: 'Duck', ms }); },
    clearBubble() { clearBubbles(duckBtn); scr.querySelectorAll('.bubble.demo').forEach((b) => b.remove()); },
    busy: (b) => { busy = b; scr.classList.toggle('busy', !!b); },
    // a wrong answer: Tux takes a treat. Resolves 'ok' or 'reset' (dish ran out; the puzzle must start over).
    async wrong(fromEl, emptyInfo = {}) {
      if (!hasDish) return 'ok';
      clearBubbles(duckBtn);
      run.dish = Math.max(0, run.dish - 1);
      save();                                   // saved before the animation, so quitting can't refund it
      ctx.busy(true);
      try { await stealAnim(fromEl, dishEl, tuxEl); } catch (e) { }
      paintDish();
      ctx.busy(false);
      if (run.dish > 0) {
        if (run.dish === 1) { duckBtn.classList.add('hop'); setTimeout(() => duckBtn.classList.remove('hop'), 1600); ctx.duckSay('One treat left! Tap me for a hint. Hints are free.', 6000); }
        else ctx.duckSay('Tux took a treat for that one.', 2600);
        return 'ok';
      }
      await knockOff(emptyInfo);
      return 'reset';
    },
    // toys: she ran out of balls/chips short of the goal
    async lose(info) { await knockOff(info); },
    async solved(extra = {}) { if (done) return; done = true; await finish(extra); },
    exit,
  };

  async function knockOff({ title = 'Tux knocked it off the table', text = '', button: btn = 'Try again', refill = true } = {}) {
    run.knocked = true; run.attempt++;
    logLoss(sq.id);
    sfx.paper();
    if (refill) run.dish = TUNE.dish[type] || 3;
    save();
    let note = text;
    if (!S.seen.firstLoss) { S.seen.firstLoss = 1; save(); note += (note ? '<br>' : '') + '<em>That\u2019s all that happens. Have another go.</em>'; }
    const buttons = [{ label: btn, value: 'again' }];
    const offer = losses() >= TUNE.mercy.duckOfferAfter;
    if (offer) buttons.push({ label: 'Let the duck do it', value: 'duck', cls: 'quiet' });
    const art = `<div class="knock">${A.tux({ pose: 'reach' })}<div class="paper-fall"></div></div>`;
    const res = await card({ art, title, body: (offer ? note + '<br><span class="duckline">Duck: \u201cWant me to do this one? It still counts.\u201d</span>' : note), buttons, cls: 'knocked' });
    paintDish();
    if (res === 'duck') { run.duckDid = true; save(); setTimeout(() => mod && mod.solve && mod.solve(true), 200); }
  }

  async function finish(extra) {
    ctx.busy(true);
    const firstSolve = !S.stamps[sq.id];
    const gold = !run.knocked && !run.duckDid && !extra.skipped;
    const before = S.stamps[sq.id];
    S.stamps[sq.id] = before === 'gold' || gold ? 'gold' : 'navy';
    const letter = trayLetter(sq);
    if (letter) S.tray[sq.id] = letter;
    delete S.puzzles[sq.id];
    let ticket = null;
    if (TOYS[type] && !run.duckDid && !extra.skipped) {
      const won = S.tickets.some((t) => t.id === sq.id);
      ticket = { id: won ? sq.id + ':' + Date.now() : sq.id, scratched: false };
      S.tickets.push(ticket);
    }
    save();
    sfx.stamp();
    confetti(body);
    await wait(700);
    const stamp = S.stamps[sq.id];
    const lines = [];
    if (extra.message) lines.push(extra.message);
    if (stamp === 'gold' && gold) lines.push('<b>Gold paw!</b> ' + (hasDish ? 'Tux never knocked it off the table.' : TOYS[type] ? 'Done on the first go.' : 'Very sharp eyes.'));
    else if (!gold && !extra.skipped) lines.push('Navy paw. Tap the square on the board any time for another go at gold.');
    if (letter && firstSolve) lines.push(`A letter for your tray: <span class="tile small">${letter}</span>`);
    const btns = [];
    if (ticket) btns.push({ label: 'Scratch your ticket', value: 'ticket' });
    else btns.push({ label: sq.n === 8 && firstSolve ? 'On to the postcard' : 'Back to the board', value: 'board' });
    const res = await card({ art: `<div class="bigstamp ${stamp}">${A.pawStamp(stamp)}</div>`, title: extra.title || 'Solved!', body: lines.join('<br>'), buttons: btns, cls: 'solved' });
    exit(res === 'ticket' ? 'ticket' : 'solved', { firstSolve, ticket });
  }

  function exit(why, info = {}) {
    if (current && current.ctx === ctx) current = null;
    try { mod && mod.destroy && mod.destroy(); } catch (e) { logError(e.stack || e); }
    window.removeEventListener('error', onErr);
    clearBubbles();
    if (why === 'back') closeCards();
    opts.onExit(why, info);
  }

  // crash guard: a broken puzzle shows "Skip this one for now", never a blank screen
  async function crashed(err) {
    logError(`${sq.id}: ${err && (err.stack || err.message) || err}`);
    if (done) return; done = true;
    body.innerHTML = '';
    const r = await card({ art: A.duck(), title: 'This one got stuck', body: 'Sorry about that. It\u2019s not you, it\u2019s the puzzle.', buttons: [{ label: 'Skip this one for now', value: 'skip' }, { label: 'Back to the board', value: 'back', cls: 'quiet' }] });
    if (r === 'skip') {
      if (!S.stamps[sq.id]) S.stamps[sq.id] = 'navy';
      if (trayLetter(sq)) S.tray[sq.id] = trayLetter(sq);
      delete S.puzzles[sq.id]; save();
      exit('solved', { firstSolve: true, skipped: true });
    } else exit('back');
  }
  const onErr = (e) => { crashed(e.error || e.message); };
  window.addEventListener('error', onErr);

  // hints: nudge, stronger clue, then one letter or move. Free, always.
  onTap(duckBtn, () => {
    if (busy || !mod || !mod.hint) return;
    const key = (mod.hintKey && mod.hintKey()) || 'all';
    const tier = (tiers[key] = (tiers[key] || 0) + 1);
    let r = null;
    try { r = mod.hint(tier); } catch (e) { crashed(e); return; }
    if (r && r.text) ctx.duckSay(r.text);
    duckBtn.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 300 });
  });

  try {
    const M = await MODULES[type]();
    mod = M.mount(body, sq, ctx);
    current = { sq, ctx, mod };
  } catch (e) { crashed(e); return; }

  // the very first puzzle with a dish explains the rule before she can lose anything
  if (hasDish && !S.seen.rule) {
    await card({
      art: `<div class="rule-art">${A.dishSvg(3, 3)}${A.tux()}</div>`, title: 'Tux steals a treat for every wrong guess',
      body: 'Kiki\u2019s dish starts with three treats. If Tux gets them all, he knocks the puzzle off the table and you start that puzzle again. Nothing else is lost.<br>The duck gives hints for free, as many as you like.',
      buttons: [{ label: 'Got it', value: 1 }], cls: 'rule',
    });
    S.seen.rule = 1; save();
  }
  // the first time each kind of puzzle appears, the duck shows the first move
  if (!S.seen['type:' + type] && mod.demo) {
    S.seen['type:' + type] = 1; save();
    const d = mod.demo();
    if (d) {
      // the duck's words sit by the duck, or next to the thing being shown when the duck's corner would cover it
      if (d.at) { const b = bubble(d.at(), d.text, { who: 'Duck', side: d.side || 'below', align: 'center' }); b.classList.add('demo'); }
      else ctx.duckSay(d.text);
      await wait(500); await ghostFinger(d.el());
    }
  } else if (mod.greet) mod.greet();
}
