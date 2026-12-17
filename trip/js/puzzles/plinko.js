// Plinko: five chips, a target on Carlos's chalkboard. Tap one of five slots to drop a chip.
// Tux is asleep in the middle cup, which is worth nothing.
import { h, onTap, wait } from '../input.js?v=1';
import * as A from '../art.js?v=1';
import { plinkoDrop, plinkoPegs, PLINKO } from '../physics.js?v=1';
import { makeCanvas, chalkboard, svgImage } from '../toys.js?v=1';
import { bubble } from '../ui.js?v=1';
import { hash } from '../rand.js?v=1';

export function mount(body, sq, ctx) {
  const T = ctx.tune.plinko, P = PLINKO, cups = T.cups, nC = cups.length;
  const eased = ctx.mercy();
  const goal = eased ? T.targetEased : T.target, jitter = eased ? T.jitterEased : T.jitter;
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : null;
  const fresh = () => ({ v: 1, chips: [], bonus: false });
  if (!p) p = fresh();
  let busy = false, live = null, glow = [], destroyed = false;

  const board = chalkboard(ctx.stakesSlot);
  const slotRow = h('div', { class: 'plinko-slots' });
  const holder = h('div', { class: 'toy-holder' });
  const wrap = h('div', { class: 'toy-wrap plinko' }, slotRow, holder);
  body.append(wrap);
  const cv = makeCanvas(holder, P.W, P.H);
  const tuxImg = svgImage(A.tuxAsleep()); tuxImg.onload = () => draw();
  const slots = P.slots.map((x, i) => {
    const b = h('button', { class: 'slotbtn', type: 'button', 'aria-label': `Drop a chip in slot ${i + 1}` });
    b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34 L6 16 H14 V4 H26 V16 H34Z" fill="${A.C.tomato}" stroke="${A.C.navy}" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
    onTap(b, () => drop(i));
    slotRow.append(b); return b;
  });
  cv.onResize = () => { placeSlots(); draw(); };
  function placeSlots() {
    const r = cv.cv.getBoundingClientRect(), wr = slotRow.getBoundingClientRect();
    slots.forEach((b, i) => { b.style.left = (r.left - wr.left + P.slots[i] / P.W * r.width) + 'px'; b.style.width = Math.max(60, r.width / 5 - 8) + 'px'; });
  }

  const total = () => p.chips.reduce((s, c) => s + cups[c.cup], 0);
  const left = () => T.chips + (p.bonus ? 1 : 0) - p.chips.length;
  function paintBoard() {
    const need = goal - total();
    board.set(`Get ${goal}`, need > 0 ? `You have ${total()} \u00b7 ${left()} chip${left() === 1 ? '' : 's'} left` : `${total()}!`);
    glow = [];
    if (left() === 1 && need > 0) {
      glow = cups.map((v, i) => (v >= need ? i : -1)).filter((i) => i >= 0);
      if (glow.length) bubble(board.el, `${Math.min(...glow.map((i) => cups[i]))} or more does it! The glowing cups win.`, { who: 'Carlos', align: 'left', ms: 5000 });
    }
  }

  function draw() {
    const g = cv.g; g.clearRect(0, 0, P.W, P.H);
    g.fillStyle = A.C.white; g.fillRect(0, 0, P.W, P.H);
    // cups
    const cw = P.W / nC;
    for (let i = 0; i < nC; i++) {
      const x = i * cw;
      g.fillStyle = glow.includes(i) ? A.C.mustardL : cups[i] === 0 ? '#e6dcc8' : i % 2 ? A.C.tealL : A.C.card;
      g.fillRect(x, P.cupTop, cw, P.floor - P.cupTop);
      g.fillStyle = A.C.navy; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center';
      if (cups[i] !== 0) g.fillText(String(cups[i]), x + cw / 2, P.cupTop + 40);
      else if (tuxImg.complete && tuxImg.naturalWidth) g.drawImage(tuxImg, x + 2, P.cupTop + 6, cw - 4, (cw - 4) * 0.72);
    }
    g.strokeStyle = A.C.navy; g.lineWidth = 5;
    for (let i = 1; i < nC; i++) { g.beginPath(); g.moveTo(i * cw, P.cupTop); g.lineTo(i * cw, P.floor); g.stroke(); }
    g.beginPath(); g.moveTo(0, P.cupTop); g.lineTo(P.W, P.cupTop); g.lineWidth = 3; g.stroke();
    g.lineWidth = 6; g.strokeRect(3, 3, P.W - 6, P.H - 6);
    // pegs
    for (const [x, y] of plinkoPegs()) { g.beginPath(); g.arc(x, y, P.pegR, 0, 7); g.fillStyle = A.C.navy; g.fill(); }
    // chips already in cups
    const per = {};
    for (const c of p.chips) { const k = per[c.cup] = (per[c.cup] || 0) + 1; chip(c.cup * cw + cw / 2, P.floor - P.ballR - 4 - (k - 1) * 12, 0.9); }
    if (live) chip(live[0], live[1], 1);
  }
  function chip(x, y, s) {
    const g = cv.g; g.beginPath(); g.arc(x, y, P.ballR * s, 0, 7); g.fillStyle = A.C.tomato; g.fill(); g.lineWidth = 4; g.strokeStyle = A.C.navy; g.stroke();
    g.beginPath(); g.arc(x, y, P.ballR * s * 0.45, 0, 7); g.fillStyle = A.C.white; g.fill();
  }

  async function drop(i) {
    if (busy || left() <= 0 || destroyed) return;
    busy = true; ctx.clearBubble(); slotRow.classList.add('busy');
    const seed = hash(`${sq.id}:${ctx.attempt}:${p.chips.length}`);
    const res = plinkoDrop(seed, i, jitter, nC);
    let lastPeg = -10;
    for (let f = 0; f < res.frames.length; f++) {
      if (destroyed) return;
      live = res.frames[f];
      if (res.hits.some((hf) => hf === f) && f - lastPeg > 4) { ctx.sfx.peg(); lastPeg = f; }
      draw();
      await new Promise((r) => requestAnimationFrame(r));
    }
    live = null; ctx.sfx.thump();
    p.chips.push({ slot: i, cup: res.cup }); ctx.save(p);
    draw(); paintBoard();
    busy = false; slotRow.classList.remove('busy');
    await settle(res.cup);
  }

  async function settle(cup) {
    const need = goal - total();
    if (need <= 0) { await wait(500); ctx.solved({ message: `${total()}! Carlos says that\u2019s a winner.` }); return; }
    if (cups[cup] === 0) bubble(board.el, 'Ha! That one landed on Tux. He didn\u2019t even wake up.', { who: 'Carlos', align: 'left', ms: 3500 });
    if (left() > 0) return;
    if (T.bonusChip && !p.bonus && need <= Math.max(...cups)) {
      p.bonus = true; ctx.save(p); paintBoard(); draw();
      bubble(board.el, `So close! Here, one more chip on the house. You need ${need}.`, { who: 'Carlos', align: 'left' });
      return;
    }
    await wait(700);
    await ctx.lose({ title: 'Not this time', text: `${total()}. You needed ${goal}.<br>Five fresh chips, same board.` });
    p = fresh(); ctx.save(p); paintBoard(); draw();
  }

  setTimeout(() => { cv.resize(); placeSlots(); paintBoard(); draw(); }, 30);

  return {
    destroy() { destroyed = true; cv.destroy(); },
    hint(tier) {
      if (tier === 1) return { text: 'The 60 cups are the good ones. Tux\u2019s cup in the middle is worth nothing.' };
      if (tier === 2) return { text: 'The chips bounce around a lot. Try different slots and see where they like to land.' };
      // find a slot that lands well for the next chip (the drops are seeded, so this is exact)
      const seed = hash(`${sq.id}:${ctx.attempt}:${p.chips.length}`);
      let bestI = 0, bestV = -1;
      for (let i = 0; i < 5; i++) { const v = cups[plinkoDrop(seed, i, jitter, nC).cup]; if (v > bestV) { bestV = v; bestI = i; } }
      slots[bestI].classList.add('suggest'); setTimeout(() => slots[bestI].classList.remove('suggest'), 4000);
      return { text: 'Psst. Try the slot that\u2019s glowing.' };
    },
    demo: () => ({ text: 'Tap one of the red arrows to drop a chip. Get to the number on Carlos\u2019s board.', el: () => slots[1], at: () => slots[2] }),
    async solve() { busy = false; p.chips = []; while (total() < goal) p.chips.push({ slot: 2, cup: cups.indexOf(Math.max(...cups)) }); ctx.save(p); draw(); paintBoard(); await wait(300); ctx.solved({ message: 'Carlos says that\u2019s a winner.' }); },
    _drop: drop,
  };
}
