// Estimates how often the toys are won on a first go, using the real physics and the numbers in
// js/tuning.js. Aim: about 2 in 3 first tries win (so roughly 1 in 3 Tux knocks it off), and the eased
// settings (after a couple of knock-offs) win far more often.
//   node trip/tools/sim-toys.mjs
// The player model is deliberately plain: Plinko slots picked at random; hoop taps land somewhere
// around the basket (a person aiming, not a robot).
import { plinkoDrop, hoopThrow, HOOP } from '../js/physics.js';
import { rng, hash } from '../js/rand.js';
import { TUNE } from '../js/tuning.js';

const N = 1000;
function plinko(eased) {
  const T = TUNE.plinko, goal = eased ? T.targetEased : T.target, jit = eased ? T.jitterEased : T.jitter;
  let wins = 0;
  for (let g = 0; g < N; g++) {
    const pick = rng(hash('pick' + g + eased)); let tot = 0, chips = T.chips;
    for (let c = 0; c < chips; c++) {
      tot += T.cups[plinkoDrop(`sim${g}:${eased}:${c}`, pick.int(5), jit, T.cups.length).cup];
      if (c === chips - 1 && tot < goal && T.bonusChip && chips === T.chips && goal - tot <= Math.max(...T.cups)) chips++;
    }
    if (tot >= goal) wins++;
  }
  return wins / N;
}
function hoop(eased) {
  const T = TUNE.hoop, need = eased ? T.needEased : T.need, wob = eased ? T.wobbleEased : T.wobble, w = eased ? T.basketWidthEased : T.basketWidth;
  let wins = 0, ins = 0, n = 0;
  for (let g = 0; g < N; g++) {
    const pk = rng(hash('tap' + g + eased)); const bx = 400 + pk.int(130); let made = 0, balls = T.balls;
    for (let k = 0; k < balls; k++) {
      const tx = bx + (pk() - 0.5) * w * 0.7, ty = HOOP.rimY - 25 + pk() * 90;
      const r = hoopThrow(`sim${g}:${eased}:${k}`, [tx, ty], { x: bx, w }, wob).inBasket; made += r ? 1 : 0; ins += r ? 1 : 0; n++;
      if (k === balls - 1 && made === need - 1 && T.bonusBall && balls === T.balls) balls++;
    }
    if (made >= need) wins++;
  }
  return [wins / N, ins / n];
}
const pct = (x) => Math.round(x * 100) + '%';
console.log(`Plinko  target ${TUNE.plinko.target}: first-go win ${pct(plinko(false))}   eased (${TUNE.plinko.targetEased}): ${pct(plinko(true))}`);
const [hw, hi] = hoop(false), [ew, ei] = hoop(true);
console.log(`Hoop    need ${TUNE.hoop.need}: first-go win ${pct(hw)} (each ball ${pct(hi)})   eased (need ${TUNE.hoop.needEased}): ${pct(ew)} (each ball ${pct(ei)})`);
