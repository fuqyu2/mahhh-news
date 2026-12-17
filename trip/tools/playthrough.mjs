// Plays all of stop 1 in headless Chromium as an upright iPad (820 x 1180, touch), with real taps
// wherever practical and the ?debug=1 hooks for the rest. Screenshots every screen to /tmp/trip-shots/
// and fails on console errors, sideways overflow, tap targets under 56px or text under 20px.
//   npx http-server /home/user/mahhh-news -p 8123 -c-1 &   then   node trip/tools/playthrough.mjs
import { mkdirSync, rmSync } from 'node:fs';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= '/opt/pw-browsers';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');

const BASE = process.env.TRIP_URL || 'http://localhost:8123/trip/';
const OUT = '/tmp/trip-shots';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const problems = [];
let shotN = 0;

const browser = await chromium.launch();

async function newPage(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${w}x${h}] console error: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${w}x${h}] page error: ${e.message}`));
  return page;
}

// layout checks on whatever is on screen now
async function check(page, label, { strict = true } = {}) {
  const r = await page.evaluate(() => {
    const out = { overflow: [], small: [], tiny: [] };
    const W = innerWidth, H = innerHeight;
    if (document.documentElement.scrollWidth > W + 1) out.overflow.push('page scrollWidth ' + document.documentElement.scrollWidth);
    const vis = (el) => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
    const inHidden = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return true; if (e.classList && e.classList.contains('pc-back') && !e.closest('.flipped')) return true; if (e.classList && e.classList.contains('pc-front') && e.closest('.flipped')) return true; } return false; };
    const name = (el) => String(el.getAttribute('aria-label') || el.textContent || (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) || el.tagName).trim().slice(0, 40);
    // an element inside something that clips (overflow hidden, or an svg) can't stick out past it; the clipper is checked itself
    const clipped = (el) => { for (let e = el.parentElement; e && e.id !== 'app'; e = e.parentElement) { if (e.tagName.toLowerCase() === 'svg') return true; const o = getComputedStyle(e).overflowX; if (o !== 'visible') return true; } return false; };
    for (const el of document.querySelectorAll('#app *')) {
      if (!vis(el) || inHidden(el)) continue;
      const r = el.getBoundingClientRect();
      if ((r.right > W + 1 || r.left < -1) && !clipped(el)) { if (!el.closest('.overlay') || el.closest('.card')) out.overflow.push(name(el) + ` (${Math.round(r.left)}..${Math.round(r.right)})`); }
      // locked "coming soon" squares only show a bubble; they are wide (170px+) but can be under 56px tall on a 1024px-tall screen
      if (el.tagName === 'BUTTON' && !el.disabled && !el.classList.contains('locked') && (r.width < 56 || r.height < 56)) out.small.push(name(el) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own && !el.closest('svg') && !el.closest('.admin')) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 20) out.tiny.push(name(el) + ` ${fs}px`); }
    }
    return out;
  });
  const add = (kind, list) => { for (const x of [...new Set(list)].slice(0, 6)) problems.push(`[${label}] ${kind}: ${x}`); };
  if (strict) { add('overflow', r.overflow); add('target < 56px', r.small); add('text < 20px', r.tiny); }
  return r;
}
async function shot(page, name, opts) {
  const vp = page.viewportSize(); const file = `${OUT}/${vp.width}x${vp.height}-${String(++shotN).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: file });
  await check(page, `${vp.width}x${vp.height} ${name}`, opts);
  return file;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function tapText(page, text, sel = 'button') {
  // a card on top wins: look there first
  await page.locator(`.overlay ${sel}, ${sel}`).filter({ hasText: text }).first().waitFor({ state: 'visible', timeout: 10000 });
  const inCard = page.locator('.overlay ' + sel, { hasText: text });
  const loc = (await inCard.count()) ? inCard.last() : page.locator(sel, { hasText: text }).first();
  await loc.tap();
}
async function waitFor(page, fn, arg, timeout = 15000) { await page.waitForFunction(fn, arg, { timeout }); }
async function tapAt(page, loc) { const b = await loc.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
const pos = (page) => page.evaluate(() => __trip.position());
const steps = [];
const step = (s) => { steps.push(s); console.log('  -', s); };

// ======================================================================= the full play, 820 x 1180
const page = await newPage(820, 1180);
await page.goto(BASE + '?debug=1');
await page.evaluate(() => localStorage.clear());
await page.goto(BASE + '?debug=1');
await sleep(1200);
await shot(page, 'board-start');

// ---- 1. Riddle: the rule card, a wrong answer (Tux steals), then the right one, all by tapping tiles
await tapText(page, 'Keep going');
await sleep(800);
await shot(page, 'riddle-rule-card');
await tapText(page, 'Got it');
await sleep(3800);   // the duck's ghost finger demo
await shot(page, 'riddle');
async function tapTilesInOrder(word) {
  for (const ch of word) {
    const t = page.locator('.bank .tile', { hasText: new RegExp('^' + ch + '$') }).first();
    await t.tap(); await sleep(260);
  }
}
const bankOrder = await page.$$eval('.bank .tile', (ts) => ts.map((t) => t.textContent).join(''));
const wrongWord = bankOrder === 'MITZY' ? 'YMITZ' : bankOrder;
await tapTilesInOrder(wrongWord);
await sleep(900);
await shot(page, 'riddle-wrong-letters-shown');
await sleep(2600);
const dishAfter = await page.evaluate(() => __trip.state.puzzles['s1-riddle'].dish);
if (dishAfter !== 2) problems.push('riddle: dish should be 2 after a wrong answer, got ' + dishAfter);
step(`riddle: wrong answer "${wrongWord}" -> Tux stole a treat (dish ${dishAfter})`);
await shot(page, 'riddle-after-steal');
await tapTilesInOrder('MITZY');
await sleep(1600);
await shot(page, 'riddle-solved-card');
if (!(await page.locator('.overlay.solved').count())) problems.push('riddle: no solved card');
await tapText(page, 'Back to the board');
await sleep(1800);
if (await pos(page) !== 2) problems.push('after riddle, Mitzy should be on square 2');
await shot(page, 'board-after-1');
step('riddle solved by tapping tiles; Mitzy hopped to square 2 (still gold: Tux never emptied the dish)');

// ---- 2. Jumble, by taps
await tapText(page, 'Keep going'); await sleep(3800);
await shot(page, 'jumble');
await tapTilesInOrder('HAMPTON');
await sleep(1600);
await shot(page, 'jumble-solved-card');
await tapText(page, 'Back to the board'); await sleep(1600);
step('jumble solved by tapping tiles (gold paw)');

// ---- 3. Plinko: drop a real chip, then finish with the debug hook, then scratch the ticket by tapping
await tapText(page, 'Keep going'); await sleep(3800);
await shot(page, 'plinko');
await page.locator('.slotbtn').nth(1).tap();
await waitFor(page, () => __trip.state.puzzles['s1-plinko'] && __trip.state.puzzles['s1-plinko'].p && __trip.state.puzzles['s1-plinko'].p.chips.length === 1);
await sleep(400);
await shot(page, 'plinko-one-chip');
step('plinko: dropped a chip by tapping slot 2; it landed in cup ' + await page.evaluate(() => __trip.state.puzzles['s1-plinko'].p.chips[0].cup));
await page.evaluate(() => __trip.solve()); await sleep(1500);
await shot(page, 'plinko-won-card');
await tapText(page, 'Scratch your ticket'); await sleep(700);
await shot(page, 'ticket-1');
const cvBox = await page.locator('.tk-canvas').boundingBox();
for (let i = 0; i < 4; i++) { await page.touchscreen.tap(cvBox.x + cvBox.width * (0.2 + i * 0.2), cvBox.y + cvBox.height * 0.5); await sleep(200); }
await sleep(900);
await shot(page, 'ticket-1-scratched');
if (!(await page.evaluate(() => __trip.state.wardrobe.includes('shades')))) problems.push('ticket: tapping did not reveal the prize');
step('scratch ticket revealed by four taps: heart sunglasses');
await tapText(page, 'on Kiki'); await sleep(1800);
await shot(page, 'board-wearing-shades');

// ---- 4. Mini crossword: a wrong word on the keypad (Tux steals), then a right one, then the rest via the hook
await tapText(page, 'Keep going'); await sleep(4500);
await shot(page, 'mini');
const key = (ch) => page.locator('.key[data-k="' + ch + '"]').tap();
for (const ch of 'CAT') { await key(ch); await sleep(150); }
await sleep(700);
await shot(page, 'mini-wrong-word');
await sleep(2200);
const miniDish = await page.evaluate(() => __trip.state.puzzles['s1-mini'].dish);
if (miniDish !== 2) problems.push('mini: dish should be 2 after a wrong word, got ' + miniDish);
const rubbed = await page.evaluate(() => { const st = __trip.current().mod._state(); const X = __trip.current().mod._parse; return Object.entries(st.L).filter(([k, v]) => X.cells[k].sol !== v); });
if (rubbed.length) problems.push('mini: wrong letters were not rubbed out ' + JSON.stringify(rubbed));
step('mini: typed CAT for 1-Across on the keypad -> Tux stole a treat, letters rubbed out');
for (const ch of 'LAP') { await key(ch); await sleep(150); }
await sleep(1200);
const solved1A = await page.evaluate(() => __trip.current().mod._state().solved.includes('1A'));
if (!solved1A) problems.push('mini: LAP did not lock');
await shot(page, 'mini-lap-locked');
step('mini: typed LAP -> word locked green');
await tapText(page, 'All clues'); await sleep(500);
await shot(page, 'mini-all-clues');
await tapText(page, 'Close'); await sleep(300);
await page.evaluate(() => __trip.solve()); await sleep(2500);
await shot(page, 'mini-solved-card');
await tapText(page, 'Back to the board'); await sleep(1600);

// ---- 5. Maze: take a wrong fork (dead end, Tux steals), then the right ones
await tapText(page, 'Keep going'); await sleep(4500);
await page.waitForSelector('.maze-arrow');
await shot(page, 'maze-first-fork');
await tapAt(page, page.locator('.maze-arrow:not([data-good="1"])').first());
await sleep(5500);
const mazeDish = await page.evaluate(() => __trip.state.puzzles['s1-maze'].dish);
if (mazeDish !== 2) problems.push('maze: dish should be 2 after a dead end, got ' + mazeDish);
await shot(page, 'maze-after-dead-end');
step('maze: took the wrong fork -> dead end, Tux stole a treat, Kiki walked back');
for (let i = 0; i < 8; i++) {
  const good = page.locator('.maze-arrow[data-good="1"]');
  if (!(await good.count())) break;
  await tapAt(page, good.first()); await sleep(4200);
  if (await page.locator('.overlay.solved').count()) break;
}
await sleep(1500);
await shot(page, 'maze-solved-card');
if (!(await page.locator('.overlay.solved').count())) problems.push('maze: never reached the dish by tapping arrows');
step('maze: reached the dish by tapping the arrows');
await tapText(page, 'Back to the board'); await sleep(1600);

// ---- 6. Hidden pictures: a near miss, a real find by tapping, then the rest
await tapText(page, 'Keep going'); await sleep(4500);
await shot(page, 'hidden');
const [mx, my] = await page.evaluate(() => __trip.current().mod._spot('remote'));
await page.touchscreen.tap(mx, my); await sleep(600);
const [gx, gy] = await page.evaluate(() => __trip.current().mod._spot('glasses'));
await page.touchscreen.tap(gx + 45, gy + 40); await sleep(300);
await shot(page, 'hidden-found-one-near-miss');
const found = await page.evaluate(() => __trip.state.puzzles['s1-hidden'].p.found);
if (!found.includes('remote')) problems.push('hidden: tapping the remote did not find it');
step('hidden pictures: tapped the TV remote (found), near-missed the glasses (wiggle)');
await page.evaluate(() => __trip.solve()); await sleep(2500);
await shot(page, 'hidden-solved-card');
await tapText(page, 'Back to the board'); await sleep(1500);

// ---- the gag chute on square 7: Spidey slides, comes back with a ticket; scratch it by rubbing
await page.waitForSelector('.overlay', { timeout: 8000 });
await shot(page, 'chute-card');
await tapText(page, 'Scratch it'); await sleep(700);
const cv2 = await page.locator('.tk-canvas').boundingBox();
await page.mouse.move(cv2.x + 30, cv2.y + 40); await page.mouse.down();
for (let row = 0; row < 7; row++) for (let i = 0; i <= 10; i++) await page.mouse.move(cv2.x + 20 + (i / 10) * (cv2.width - 40) * (row % 2 ? -1 : 1) + (row % 2 ? cv2.width - 40 : 0), cv2.y + 30 + row * (cv2.height - 60) / 6);
await page.mouse.up(); await sleep(900);
await shot(page, 'ticket-2-rubbed');
if (!(await page.evaluate(() => __trip.state.wardrobe.includes('soxcap')))) problems.push('ticket: rubbing did not reveal the prize');
step('chute: Spidey slid down instead of Kiki; ticket scratched by rubbing (Red Sox cap)');
await tapText(page, 'Back to the board'); await sleep(1200);

// ---- 7. Hoop toss: a real throw by tapping the basket, then the hook
await tapText(page, 'Keep going'); await sleep(4500);
await shot(page, 'hoop');
const [ax, ay] = await page.evaluate(() => __trip.current().mod._aim());
await page.touchscreen.tap(ax, ay);
await waitFor(page, () => __trip.state.puzzles['s1-hoop'] && __trip.state.puzzles['s1-hoop'].p && __trip.state.puzzles['s1-hoop'].p.throws.length === 1);
await sleep(300);
await shot(page, 'hoop-one-throw');
step('hoop: tapped the basket, ball thrown: ' + (await page.evaluate(() => __trip.state.puzzles['s1-hoop'].p.throws[0]) ? 'basket' : 'missed'));
await page.evaluate(() => __trip.solve()); await sleep(1500);
await tapText(page, 'Scratch your ticket'); await sleep(600);
const cv3 = await page.locator('.tk-canvas').boundingBox();
for (let i = 0; i < 4; i++) { await page.touchscreen.tap(cv3.x + cv3.width * (0.2 + i * 0.2), cv3.y + cv3.height * 0.4); await sleep(150); }
await sleep(900);
await tapText(page, 'Back to the board'); await sleep(1600);

// ---- 8. Big crossword: type a real word, then finish, then the tray, postcard and fridge
await tapText(page, 'Keep going'); await sleep(4500);
await shot(page, 'big-crossword');
for (const ch of 'VET') { await key(ch); await sleep(150); }
await sleep(900);
if (!(await page.evaluate(() => __trip.current().mod._state().solved.includes('1A')))) problems.push('big: VET did not lock');
await shot(page, 'big-crossword-vet');
step('big crossword: typed VET on the keypad -> locked');
await page.evaluate(() => __trip.solve()); await sleep(3500);
await shot(page, 'big-solved-card');
await tapText(page, 'On to the postcard'); await sleep(4200);
await shot(page, 'tray');
await tapTilesInOrder('TUXEDO'); await sleep(2200);
await shot(page, 'postcard-front');
step('tray: unscrambled TUXEDO by tapping tiles');
await tapText(page, 'Turn it over'); await sleep(1200);
await shot(page, 'postcard-back');
await tapText(page, 'Put it on the fridge'); await sleep(1200);
await shot(page, 'fridge');
await tapText(page, 'Back to the board'); await sleep(2500);
await shot(page, 'board-stop-done');
if (await pos(page) !== 9) problems.push('after the stop, Mitzy should be on square 9');
step('postcard turned over, put on the fridge; board shows square 9');

// replay a stamped square, then Tux knocks a puzzle off the table (dish empties)
await page.locator('.sq[data-n="2"]').tap(); await sleep(600);
await shot(page, 'replay-card');
await tapText(page, 'Play it again'); await sleep(1200);
for (let k = 0; k < 3; k++) {
  const order = await page.$$eval('.bank .tile', (ts) => ts.map((t) => t.textContent).join(''));
  const ans = await page.evaluate(() => (__trip.state.puzzles['s1-jumble'].p.which ? 'STONES' : 'HAMPTON'));
  const word = order === ans ? order.slice(1) + order[0] : order;
  await tapTilesInOrder(word); await sleep(4600);
}
await shot(page, 'knocked-off-card');
if (!(await page.locator('.overlay.knocked').count())) problems.push('jumble: empty dish did not show the knocked-off card');
await tapText(page, 'Try again'); await sleep(700);
await shot(page, 'jumble-spare');
const which = await page.evaluate(() => __trip.state.puzzles['s1-jumble'].p.which);
if (which !== 1) problems.push('jumble: spare word did not swap in');
step('replayed square 2, three wrong answers -> "Tux knocked it off the table", spare word swapped in');
await tapText(page, 'Back to the board'); await sleep(1000);

await page.goto(BASE + '?admin&debug=1'); await sleep(800);
await shot(page, 'admin', { strict: false });
const errs = await page.evaluate(() => __trip.state.errors);
if (errs.length) problems.push('error log not empty: ' + JSON.stringify(errs).slice(0, 300));

// ======================================================================= other sizes
for (const [w, h] of [[768, 1024], [390, 844], [1180, 820]]) {
  const pg = await newPage(w, h);
  const strict = w >= 768 && h > w;   // the size rules are for the upright iPad; other sizes must just not break
  await pg.goto(BASE + '?debug=1'); await pg.evaluate(() => localStorage.clear()); await pg.goto(BASE + '?debug=1'); await sleep(900);
  await pg.evaluate(() => { __trip.state.seen.rule = 1; ['riddle', 'jumble', 'mini', 'big', 'maze', 'hidden', 'plinko', 'hoop'].forEach((t) => (__trip.state.seen['type:' + t] = 1)); });
  await pg.evaluate(() => __trip.goto(5, false)); await sleep(1500);
  await shot(pg, 'board', { strict });
  for (const [n, name] of [[1, 'riddle'], [4, 'mini'], [3, 'plinko'], [5, 'maze'], [6, 'hidden'], [7, 'hoop'], [8, 'big']]) {
    await pg.evaluate((n) => __trip.goto(n), n); await sleep(1500);
    await shot(pg, name, { strict });
  }
  await pg.evaluate(() => { __trip.goto(9, false); __trip.postcard(); }); await sleep(800);
  await shot(pg, 'postcard', { strict });
  await pg.evaluate(() => { __trip.state.postcards.push('stop1'); __trip.fridge(false); }); await sleep(800);
  await shot(pg, 'fridge', { strict });
  await pg.close();
}

await browser.close();
console.log('\nScreenshots: ' + OUT + ' (' + shotN + ' files)');
if (problems.length) { console.log('\nFAIL: ' + problems.length + ' problem(s)'); for (const p of problems) console.log('  x ' + p); process.exit(1); }
console.log('\nPASS: all 8 squares of stop 1 played, ' + steps.length + ' checks of real taps, no console errors, no overflow, no small targets or text.');
