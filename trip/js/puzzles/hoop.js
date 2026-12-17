// Hoop toss: toss Kiki's ball into the laundry basket. She taps where she wants it to go; the ball
// arcs there with a little wobble and can bounce off the rim. Five balls, "Need 3" on the chalkboard.
import { h, onTap, wait } from '../input.js?v=1';
import * as A from '../art.js?v=1';
import { hoopThrow, HOOP } from '../physics.js?v=1';
import { makeCanvas, chalkboard } from '../toys.js?v=1';
import { bubble } from '../ui.js?v=1';
import { hash } from '../rand.js?v=1';

export function mount(body, sq, ctx) {
  const T = ctx.tune.hoop, H = HOOP;
  const eased = ctx.mercy();
  const need = eased ? T.needEased : T.need, wobble = eased ? T.wobbleEased : T.wobble;
  let p = ctx.saved && ctx.saved.v === 1 ? ctx.saved : null;
  const fresh = () => ({ v: 1, throws: [], bonus: false });
  if (!p) p = fresh();
  const basket = () => ({ x: 400 + (hash(sq.id + ':' + ctx.attempt) % 130), w: eased ? T.basketWidthEased : T.basketWidth });
  let B = basket();
  let busy = false, ball = null, glow = false, dot = null, destroyed = false, msg = null;

  const board = chalkboard(ctx.stakesSlot);
  const holder = h('div', { class: 'toy-holder' });
  const kiki = h('div', { class: 'hoop-kiki', html: A.mitzy({ base: null }) });
  const wrap = h('div', { class: 'toy-wrap hoop' }, holder);
  body.append(h('div', { class: 'hoop-caption', text: sq.intro }), wrap);
  const cv = makeCanvas(holder, H.W, H.H);
  holder.append(kiki);
  cv.onResize = () => { placeKiki(); draw(); };
  function placeKiki() { const r = cv.cv.getBoundingClientRect(), hr = holder.getBoundingClientRect(); const s = r.width / H.W; kiki.style.left = (r.left - hr.left + 20 * s) + 'px'; kiki.style.top = (r.top - hr.top + 470 * s) + 'px'; kiki.style.width = (190 * s) + 'px'; kiki.style.height = (190 * s) + 'px'; }

  const made = () => p.throws.filter(Boolean).length;
  const left = () => T.balls + (p.bonus ? 1 : 0) - p.throws.length;
  function paintBoard() {
    board.set(`Need ${need} baskets`, `Made ${made()} \u00b7 ${left()} ball${left() === 1 ? '' : 's'} left`);
    glow = left() === 1 && need - made() === 1;
    if (glow) bubble(board.el, 'This last ball does it! Aim for the glowing basket.', { who: 'Carlos', align: 'left', ms: 5000 });
  }

  function draw() {
    const g = cv.g; g.clearRect(0, 0, H.W, H.H);
    // wall with dots, skirting, floor
    g.fillStyle = A.C.card; g.fillRect(0, 0, H.W, H.floor);
    g.fillStyle = 'rgba(31,45,77,.10)'; for (let y = 12; y < H.floor; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < H.W; x += 22) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.fillStyle = A.C.mustard; g.fillRect(0, H.floor, H.W, H.H - H.floor);
    g.strokeStyle = A.C.navy; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H.floor); g.lineTo(H.W, H.floor); g.stroke();
    g.lineWidth = 2; for (let x = 30; x < H.W; x += 90) { g.beginPath(); g.moveTo(x, H.floor); g.lineTo(x - 24, H.H); g.stroke(); }
    // window
    g.fillStyle = '#bfe3f0'; g.fillRect(250, 70, 150, 140); g.lineWidth = 5; g.strokeRect(250, 70, 150, 140); g.beginPath(); g.moveTo(325, 70); g.lineTo(325, 210); g.moveTo(250, 140); g.lineTo(400, 140); g.stroke();
    // the basket
    const L = B.x - B.w / 2, R = B.x + B.w / 2, top = H.rimY, bot = H.floor, inset = 16;
    if (glow) { g.fillStyle = 'rgba(243,207,107,.55)'; g.beginPath(); g.ellipse(B.x, (top + bot) / 2, B.w * 0.85, 80, 0, 0, 7); g.fill(); }
    g.fillStyle = A.C.mustardL; g.beginPath(); g.moveTo(L, top); g.lineTo(R, top); g.lineTo(R - inset, bot); g.lineTo(L + inset, bot); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(31,45,77,.55)'; g.lineWidth = 2.5;
    for (let y = top + 16; y < bot; y += 16) { const k = (y - top) / (bot - top) * inset; g.beginPath(); g.moveTo(L + k, y); g.lineTo(R - k, y); g.stroke(); }
    g.strokeStyle = A.C.navy; g.lineWidth = 5; g.beginPath(); g.moveTo(L, top); g.lineTo(R, top); g.lineTo(R - inset, bot); g.lineTo(L + inset, bot); g.closePath(); g.stroke();
    g.fillStyle = A.C.tomato; g.fillRect(L - 8, top - 8, B.w + 16, 12); g.strokeRect(L - 8, top - 8, B.w + 16, 12);
    // balls already in the basket
    for (let i = 0; i < made(); i++) ballAt(B.x - 24 + (i % 3) * 24, bot - 20 - Math.floor(i / 3) * 16, 0.8);
    if (dot) { g.strokeStyle = A.C.tomatoD; g.lineWidth = 5; g.setLineDash([8, 6]); g.beginPath(); g.arc(dot[0], dot[1], 26, 0, 7); g.stroke(); g.setLineDash([]); }
    if (ball) ballAt(ball[0], ball[1], 1);
    if (msg) { g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = A.C.white; g.strokeText(msg, H.W / 2, 290); g.fillStyle = A.C.navy; g.fillText(msg, H.W / 2, 290); }
  }
  function ballAt(x, y, s) {
    const g = cv.g, r = H.ballR * s;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = A.C.tomato; g.fill(); g.lineWidth = 4; g.strokeStyle = A.C.navy; g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.62, -0.6, 2.2); g.strokeStyle = A.C.white; g.lineWidth = 4; g.stroke();
  }

  onTap(cv.cv, (e) => { if (!busy && left() > 0) toss(cv.toLogical(e)); });

  async function toss(target) {
    busy = true; ctx.clearBubble(); dot = null; msg = null;
    const seed = hash(`${sq.id}:${ctx.attempt}:${p.throws.length}`);
    const res = hoopThrow(seed, target, B, wobble);
    kiki.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(0)' }], { duration: 300 });
    for (let f = 0; f < res.frames.length; f++) {
      if (destroyed) return;
      ball = res.frames[f];
      if (res.rimHits.includes(f)) ctx.sfx.rim();
      draw();
      await new Promise((r) => requestAnimationFrame(r));
    }
    ball = null;
    p.throws.push(res.inBasket); ctx.save(p);
    msg = res.inBasket ? 'Basket!' : 'Missed!';
    if (res.inBasket) ctx.sfx.thump();
    draw(); paintBoard();
    await wait(700); msg = null; draw();
    busy = false;
    await settle();
  }

  async function settle() {
    const short = need - made();
    if (short <= 0) { await wait(200); ctx.solved({ message: `${made()} baskets! Kiki is very pleased with herself.` }); return; }
    const bonusLeft = T.bonusBall && !p.bonus;
    if (left() === 0 && short === 1 && bonusLeft) {
      p.bonus = true; ctx.save(p); paintBoard(); draw();
      bubble(board.el, 'One short! Here, have a bonus ball.', { who: 'Carlos', align: 'left' });
      return;
    }
    if (left() >= short) return;
    if (left() > 0 && short - left() === 1 && bonusLeft) return;   // still possible with the bonus ball
    await wait(400);
    await ctx.lose({ title: 'Not this time', text: `${made()} basket${made() === 1 ? '' : 's'}. You needed ${need}.<br>Five fresh balls.` });
    p = fresh(); B = basket(); ctx.save(p); paintBoard(); draw();
  }

  setTimeout(() => { cv.resize(); placeKiki(); paintBoard(); draw(); }, 30);

  return {
    destroy() { destroyed = true; cv.destroy(); },
    hint(tier) {
      if (tier === 1) return { text: 'Tap right on the basket. The ball goes where you tap, give or take a wobble.' };
      if (tier === 2) return { text: 'Aim for the middle of the basket, just under the red rim.' };
      dot = [B.x, H.rimY + 20]; draw();
      return { text: 'Tap inside the dotted circle.' };
    },
    demo: () => ({ text: 'Tap where you want Kiki\u2019s ball to go. Get it in the basket!', el: () => ({ getBoundingClientRect: () => { const [x, y] = cv.toClient(B.x, H.rimY + 30); return { left: x - 1, top: y - 1, width: 2, height: 2, right: x + 1, bottom: y + 1 }; } }) }),
    async solve() { p.throws = Array(need).fill(true); ctx.save(p); draw(); paintBoard(); await wait(300); ctx.solved({ message: 'Kiki is very pleased with herself.' }); },
    _aim: () => cv.toClient(B.x, H.rimY + 20),
    _toss: toss,
  };
}
