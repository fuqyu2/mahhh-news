// Checks every puzzle in the game before it ships. Run from anywhere:
//   node trip/tools/validate.mjs
// Exits 1 and lists problems if anything is off. Warnings are printed but don't fail the run.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STOP1, STOPS, CHUTES, RHYTHM, PRIZES, OUTFITS, FUNNY } from '../data/stop1.js';
import { parse } from '../js/puzzles/crossword.js';
import { analyse } from '../js/puzzles/maze.js';
import { HIDDEN_SPOTS } from '../js/scenes.js';
import { TUNE } from '../js/tuning.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [], warnings = [], notes = [];
const bad = (m) => problems.push(m), warn = (m) => warnings.push(m), ok = (m) => notes.push(m);
const isWord = (s) => typeof s === 'string' && /^[A-Z]+$/.test(s);
const sorted = (s) => s.split('').sort().join('');
const DICT = new Set(readFileSync(join(ROOT, 'tools/words.txt'), 'utf8').split(/\s+/).filter(Boolean).map((w) => w.toUpperCase()));
// fine crossword words that aren't in the plain word list
const EXTRA_WORDS = new Set(['HAMPTON', 'ADO', 'ODE', 'TEE', 'PLY', 'ALTO', 'LATTE', 'VAT', 'KITTY', 'TOASTER']);

// ---------- the stop as a whole
const sqs = STOP1.squares;
if (sqs.length !== 8) bad(`stop 1 has ${sqs.length} squares, wants 8`);
sqs.forEach((sq, i) => {
  if (sq.n !== i + 1) bad(`${sq.id}: square number ${sq.n}, expected ${i + 1}`);
  if (sq.type !== RHYTHM[i]) bad(`${sq.id}: type ${sq.type} breaks the rhythm (expected ${RHYTHM[i]})`);
  if (!sq.title) bad(`${sq.id}: no title`);
});
const ids = sqs.map((s) => s.id);
if (new Set(ids).size !== ids.length) bad('puzzle ids are not unique');
if (STOPS.length !== 5) bad('the board needs 5 stops');
STOPS.forEach((s, i) => { if (s.n !== i + 1 || !s.name || !s.short) bad(`stop ${i + 1} is missing a name`); });
if (!STOPS.slice(1).every((s) => s.locked)) bad('stops 2-5 should be locked for now');
for (const c of CHUTES) {
  if (!(c.from > c.to)) bad(`chute ${c.id} doesn't go down`);
  if (!['spidey', 'tux'].includes(c.who)) bad(`chute ${c.id}: only Spidey or Tux slide (got ${c.who})`);
  if (Math.ceil(c.from / 8) !== Math.ceil(c.to / 8)) warn(`chute ${c.id} crosses between stops`);
}
if (CHUTES.length < 2 || CHUTES.length > 3) bad(`the board wants 2 or 3 gag chutes, has ${CHUTES.length}`);

// ---------- word tiles: riddle and jumble, each with a spare
const trayFrom = {};
function tilesCheck(sq, P, label, isJumble) {
  if (!isWord(P.answer)) bad(`${label}: answer "${P.answer}" isn't plain capital letters`);
  if (!Array.isArray(P.hints) || P.hints.length < 2) bad(`${label}: needs at least 2 authored hints`);
  if (!(Number.isInteger(P.circle) && P.circle >= 0 && P.circle < P.answer.length)) bad(`${label}: circle ${P.circle} is outside the word`);
  if (isJumble) {
    if (!P.clue) bad(`${label}: no clue`);
    if (sorted(P.scramble || '') !== sorted(P.answer)) bad(`${label}: scramble "${P.scramble}" doesn't use the letters of ${P.answer}`);
    if (P.scramble === P.answer) bad(`${label}: scramble is the answer itself`);
    if (DICT.has(P.scramble)) warn(`${label}: scramble "${P.scramble}" is itself a word`);
    let same = 0; for (let i = 0; i < P.answer.length; i++) if (P.scramble[i] === P.answer[i]) same++;
    if (same > 2) warn(`${label}: scramble keeps ${same} letters in place`);
  } else if (!P.prompt) bad(`${label}: no riddle text`);
}
for (const sq of sqs.filter((s) => s.type === 'riddle' || s.type === 'jumble')) {
  const j = sq.type === 'jumble';
  tilesCheck(sq, sq, sq.id, j);
  if (!sq.spare) { bad(`${sq.id}: no spare word for when Tux knocks it off`); continue; }
  tilesCheck(sq, sq.spare, sq.id + ' spare', j);
  if (sq.spare.answer === sq.answer) bad(`${sq.id}: spare is the same word`);
  const a = sq.answer[sq.circle], b = sq.spare.answer[sq.spare.circle];
  if (a !== b) bad(`${sq.id}: the circled letter differs between main (${a}) and spare (${b}), so the tray would change`);
  trayFrom[sq.id] = a;
  ok(`${sq.id}: ${sq.answer} / spare ${sq.spare.answer}, circled ${a}`);
}

// ---------- crosswords
for (const sq of sqs.filter((s) => s.type === 'mini' || s.type === 'big')) {
  const g = sq.grid, R = g.length, Cn = g[0].length;
  if (!g.every((row) => row.length === Cn && /^[A-Z#]+$/.test(row))) { bad(`${sq.id}: grid rows are ragged or have odd characters`); continue; }
  if (sq.type === 'big' && (R > 7 || Cn > 7)) bad(`${sq.id}: big grid is ${R}x${Cn}, max 7x7`);
  if (sq.type === 'mini' && (R > 5 || Cn > 5)) bad(`${sq.id}: mini grid is ${R}x${Cn}, max 5x5`);
  const X = parse(sq);
  // every run of 2+ open cells is a word, every open cell is in a word
  const runs = [];
  for (let r = 0; r < R; r++) for (const m of g[r].matchAll(/[A-Z]{2,}/g)) runs.push(m[0]);
  for (let c = 0; c < Cn; c++) { const col = g.map((row) => row[c]).join(''); for (const m of col.matchAll(/[A-Z]{2,}/g)) runs.push(m[0]); }
  const answers = X.words.map((w) => w.answer);
  if (sorted(runs.join(',')) !== sorted(answers.join(','))) bad(`${sq.id}: grid runs and parsed words disagree`);
  let unchecked = 0;
  for (const c of Object.values(X.cells)) {
    if (!c.words.length) bad(`${sq.id}: cell ${c.k} isn't in any word`);
    if (c.words.length === 1) unchecked++;
  }
  if (unchecked) warn(`${sq.id}: ${unchecked} square(s) belong to only one word (unchecked)`);
  // connected
  const seen = new Set(), keys = Object.keys(X.cells), stack = [keys[0]];
  while (stack.length) { const k = stack.pop(); if (seen.has(k)) continue; seen.add(k); const [r, c] = k.split(',').map(Number); for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (r + dr) + ',' + (c + dc); if (X.cells[q] && !seen.has(q)) stack.push(q); } }
  if (seen.size !== keys.length) bad(`${sq.id}: the grid falls into separate pieces`);
  // words: real, unique, crossings agree (parse reads letters from the grid, so crossings always agree;
  // check that each crossing cell really is shared by one across and one down)
  if (new Set(answers).size !== answers.length) bad(`${sq.id}: a word appears twice`);
  for (const w of X.words) {
    if (w.answer.length < 3 && sq.type === 'big') warn(`${sq.id}: ${w.id} ${w.answer} is a 2-letter word`);
    if (!DICT.has(w.answer) && !EXTRA_WORDS.has(w.answer)) bad(`${sq.id}: ${w.id} "${w.answer}" isn't a known word (add it to EXTRA_WORDS if it's fine)`);
  }
  for (const c of Object.values(X.cells)) if (c.words.length === 2) {
    const dirs = c.words.map((id) => X.byId[id].dir).sort().join();
    if (dirs !== 'across,down') bad(`${sq.id}: cell ${c.k} crossing is broken`);
  }
  // clues: one per word, none left over, and no clue gives its own answer away
  const clueIds = Object.keys(sq.clues || {});
  for (const w of X.words) {
    const clue = (sq.clues || {})[w.id];
    if (!clue || !clue.trim()) bad(`${sq.id}: ${w.id} (${w.answer}) has no clue`);
    else if (new RegExp('\\b' + w.answer + '\\b', 'i').test(clue)) bad(`${sq.id}: the clue for ${w.id} contains its answer ${w.answer}`);
  }
  for (const id of clueIds) if (!X.byId[id]) bad(`${sq.id}: clue ${id} has no word in the grid`);
  for (const id of Object.keys(sq.hints || {})) if (!X.byId[id]) bad(`${sq.id}: hint for ${id} has no word in the grid`);
  // (every word also gets built-in hints: length and first letter, last letter, then a free letter)
  const [cr, cc] = sq.circle || [];
  if (!X.cells[cr + ',' + cc]) bad(`${sq.id}: circled square ${sq.circle} isn't an open square`);
  else trayFrom[sq.id] = X.cells[cr + ',' + cc].sol;
  ok(`${sq.id}: ${R}x${Cn}, ${X.words.length} words, circled ${trayFrom[sq.id]}: ${answers.join(' ')}`);
}

// ---------- maze
for (const sq of sqs.filter((s) => s.type === 'maze')) {
  const a = analyse(sq.map);
  if (!a.solvable) bad(`${sq.id}: the maze can't be solved`);
  const W = sq.map[0].length;
  if (!sq.map.every((row) => row.length === W)) bad(`${sq.id}: maze rows are ragged`);
  const border = sq.map[0] + sq.map[sq.map.length - 1] + sq.map.map((r) => r[0] + r[W - 1]).join('');
  if (/[^#]/.test(border)) bad(`${sq.id}: the maze has a hole in its outside wall`);
  const open = [];
  sq.map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '#') open.push([r, c]); }));
  const deg = ([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dr, dc]) => (sq.map[r + dr] || '')[c + dc] && sq.map[r + dr][c + dc] !== '#').length;
  const forks = open.filter((p) => deg(p) >= 3).length, ends = open.filter((p) => deg(p) === 1 && !'SG'.includes(sq.map[p[0]][p[1]])).length;
  if (forks < 2) bad(`${sq.id}: only ${forks} fork(s), too easy to be a maze`);
  if (forks > 8) warn(`${sq.id}: ${forks} forks may be a lot of tapping`);
  // loops make "walk back from a dead end" ambiguous: edges = nodes - 1 for a tree
  let edges = 0; for (const [r, c] of open) { if (sq.map[r][c + 1] && sq.map[r][c + 1] !== '#') edges++; if (sq.map[r + 1] && sq.map[r + 1][c] !== '#') edges++; }
  if (edges !== open.length - 1) bad(`${sq.id}: the maze has a loop or a cut-off part (paths must form one tree)`);
  if (sq.tuxAt) { const [r, c] = sq.tuxAt; if (sq.map[r][c] === '#' || sq.map[r][c] === undefined) bad(`${sq.id}: sleeping Tux is inside a wall`); }
  if (!/^[A-Z]$/.test(sq.letter || '')) bad(`${sq.id}: no tray letter`);
  trayFrom[sq.id] = sq.letter;
  ok(`${sq.id}: solvable, ${forks} forks, ${ends} dead ends, no loops, letter ${sq.letter}`);
}

// ---------- hidden pictures
for (const sq of sqs.filter((s) => s.type === 'hidden')) {
  if (!sq.items || sq.items.length < 4) bad(`${sq.id}: wants at least 4 things to find`);
  for (const it of sq.items || []) {
    const sp = HIDDEN_SPOTS[it.id];
    if (!sp) { bad(`${sq.id}: "${it.id}" isn't drawn in the room`); continue; }
    if (!(sp.r >= 30)) bad(`${sq.id}: "${it.id}" tap area is small (${sp.r})`);
    if (!Array.isArray(sp.where) || sp.where.length < 2) bad(`${sq.id}: "${it.id}" needs two where-is-it hints`);
    if (!(sp.x > 0 && sp.x < 1000 && sp.y > 0 && sp.y < 760)) bad(`${sq.id}: "${it.id}" sits outside the picture`);
  }
  const list = (sq.items || []).map((it) => HIDDEN_SPOTS[it.id]).filter(Boolean);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const d = Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y);
    if (d < list[i].r + list[j].r) bad(`${sq.id}: "${sq.items[i].id}" and "${sq.items[j].id}" tap areas overlap`);
  }
  if (!/^[A-Z]$/.test(sq.letter || '')) bad(`${sq.id}: no tray letter`);
  trayFrom[sq.id] = sq.letter;
  ok(`${sq.id}: ${sq.items.length} things, all drawn, generous tap areas, letter ${sq.letter}`);
}

// ---------- toys and tickets
for (const sq of sqs.filter((s) => s.type === 'plinko' || s.type === 'hoop')) {
  const pr = PRIZES[sq.id];
  if (!pr) warn(`${sq.id}: no fixed prize, ticket falls back to a funny line`);
  else if (pr.kind === 'outfit' && !OUTFITS[pr.item]) bad(`${sq.id}: prize outfit ${pr.item} doesn't exist`);
}
if (PRIZES[STOP1.chute.id] && !OUTFITS[PRIZES[STOP1.chute.id].item]) bad('chute prize outfit doesn\u2019t exist');
if (!FUNNY.length) bad('no funny ticket lines');
const p = TUNE.plinko, hp = TUNE.hoop;
if (!(p.chips >= 1 && p.target > 0 && p.targetEased < p.target)) bad('plinko tuning: eased target must be lower');
if (!(p.cups.includes(0))) bad('plinko: Tux needs a 0 cup to sleep in');
if (!(hp.need <= hp.balls && hp.needEased <= hp.need && hp.wobbleEased < hp.wobble && hp.basketWidthEased > hp.basketWidth)) bad('hoop tuning: eased settings must be easier');
if (Math.max(...p.cups) * p.chips < p.target) bad('plinko: target can never be reached');

// ---------- the tray (circled letters) and the postcard
const tray = STOP1.tray;
const letters = sqs.map((s) => trayFrom[s.id]).filter(Boolean).join('');
if (sorted(letters) !== sorted(tray.answer)) bad(`tray: circled letters ${letters} don't unscramble to ${tray.answer}`);
if (letters === tray.answer) bad('tray: the letters arrive already in order');
if (!tray.question || !tray.lead || !tray.hints || tray.hints.length < 2) bad('tray: needs a question, a lead-in and 2 hints');
ok(`tray: ${letters} -> ${tray.answer}`);
const pc = STOP1.postcard;
if (pc.next !== 'Next: McDonald\u2019s. Matt\u2019s buying.') bad('postcard must end "Next: McDonald\u2019s. Matt\u2019s buying."');
if (!pc.from || !pc.lines || pc.lines.length < 2) bad('postcard is missing its sender or message');

// ---------- every file in trip/: versions, no outside links, no forbidden words
function walk(dir) { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? (f === 'tools' ? [] : walk(p)) : [p]; }); }
const files = walk(ROOT).filter((f) => /\.(js|mjs|css|html)$/.test(f));
const versions = new Set();
for (const f of files) {
  const src = readFileSync(f, 'utf8'), rel = relative(ROOT, f);
  for (const m of src.matchAll(/(?:import\s[^'"]*|import\(\s*|from\s*|href=|src=)['"](\.{1,2}\/[^'"]+|[a-z][\w/.-]*\.(?:js|css))['"]/g)) {
    const spec = m[1];
    const v = spec.match(/\?v=(\d+)$/);
    if (!v) bad(`${rel}: "${spec}" has no ?v= version`); else versions.add(v[1]);
  }
  for (const m of src.matchAll(/https?:\/\/[^\s'"`)<>]+/g)) if (!m[0].startsWith('http://www.w3.org/')) bad(`${rel}: outside link ${m[0]}`);
  if (/birthday|b-day|bday/i.test(src)) bad(`${rel}: mentions a birthday`);
  if (/retard/i.test(src)) bad(`${rel}: has a word that must not be used`);
  // never "lose", "fail" or "game over" in anything she reads: look inside string literals only
  for (const m of src.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
    const s = m[2];
    if (/\b(game over|you lose|you lost|lost!|failed|failure|you fail)\b/i.test(s)) bad(`${rel}: player-facing text says "${s.slice(0, 60)}"`);
  }
  if (/new Audio\(|speechSynthesis|<audio|\.mp3|\.wav/.test(src)) bad(`${rel}: sound must be made in code, no voices or files`);
  if (/<input\b|createElement\(['"]input/.test(src)) bad(`${rel}: no <input> elements (the iPad keyboard would pop up)`);
}
if (versions.size > 1) bad(`imports use mixed versions: ${[...versions].join(', ')}`);

// ---------- report
for (const n of notes) console.log('  ok   ' + n);
for (const w of warnings) console.log('  note ' + w);
if (problems.length) { console.log(`\nFAIL: ${problems.length} problem(s)`); for (const p of problems) console.log('  x ' + p); process.exit(1); }
console.log(`\nPASS: ${sqs.length} squares, ${files.length} files checked, version ?v=${[...versions][0]}${warnings.length ? `, ${warnings.length} note(s)` : ''}.`);
