// Grid-fill helper for authoring crosswords (not used by the game itself).
//   node tools/fill.mjs "PATTERN" "PREFERRED,WORDS" [seed] [count]
// PATTERN: rows joined by '/', '#' = black, '.' = open, A-Z = fixed letter.
// Fills open cells from tools/words.txt (+ the preferred words, tried first), solving each
// independent region separately so one stuck corner can't stall the rest.
import { readFileSync } from 'node:fs';
export function fill(pat, extra = '', seed0 = 1, budget = 4e5) {
  const words = new Set(readFileSync(new URL('./words.txt', import.meta.url), 'utf8').split(/\s+/).filter((w) => /^[a-z]{3,7}$/.test(w)).map((w) => w.toUpperCase()));
  const pref = new Set(extra.split(',').filter(Boolean).map((w) => w.toUpperCase()));
  for (const w of pref) words.add(w);
  const grid = pat.split('/').map((r) => r.split(''));
  const R = grid.length, C = grid[0].length, slots = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (grid[r][c] === '#') continue;
    if ((c === 0 || grid[r][c - 1] === '#') && c + 1 < C && grid[r][c + 1] !== '#') { const cells = []; for (let k = c; k < C && grid[r][k] !== '#'; k++) cells.push([r, k]); slots.push({ cells }); }
    if ((r === 0 || grid[r - 1][c] === '#') && r + 1 < R && grid[r + 1][c] !== '#') { const cells = []; for (let k = r; k < R && grid[k][c] !== '#'; k++) cells.push([k, c]); slots.push({ cells }); }
  }
  let seed = seed0; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const byLen = {}; for (const w of words) (byLen[w.length] ||= []).push(w);
  for (const k in byLen) byLen[k].sort(() => rnd() - 0.5).sort((a, b) => pref.has(b) - pref.has(a));
  const used = new Set();
  const pattern = (s) => s.cells.map(([r, c]) => grid[r][c]).join('');
  for (const s of slots) { const p = pattern(s); if (!p.includes('.')) { if (!words.has(p)) return null; used.add(p); } }
  // regions: slots linked through open cells
  const open = slots.filter((s) => pattern(s).includes('.'));
  const regions = []; const seen = new Set();
  for (const s of open) { if (seen.has(s)) continue; const reg = [], q = [s]; seen.add(s);
    while (q.length) { const a = q.pop(); reg.push(a); for (const b of open) if (!seen.has(b) && a.cells.some(([r, c]) => grid[r][c] === '.' && b.cells.some(([r2, c2]) => r2 === r && c2 === c))) { seen.add(b); q.push(b); } }
    regions.push(reg); }
  const matches = (s) => { const p = pattern(s); return (byLen[p.length] || []).filter((w) => !used.has(w) && [...p].every((ch, i) => ch === '.' || ch === w[i])); };
  for (const reg of regions) {
    let nodes = 0;
    const solve = () => {
      if (++nodes > budget) return false;
      let best = null, bm = null;
      for (const s of reg) { const p = pattern(s); if (!p.includes('.')) continue; const m = matches(s); if (!m.length) return false; if (!best || m.length < bm.length) { best = s; bm = m; } }
      if (!best) return reg.every((s) => words.has(pattern(s)));
      for (const w of bm.slice(0, 30)) {
        const prev = best.cells.map(([r, c]) => grid[r][c]);
        best.cells.forEach(([r, c], i) => (grid[r][c] = w[i])); used.add(w);
        if (solve()) return true;
        used.delete(w); best.cells.forEach(([r, c], i) => (grid[r][c] = prev[i]));
      }
      return false;
    };
    if (!solve()) return null;
    for (const s of reg) used.add(pattern(s));
  }
  return grid.map((r) => r.join(''));
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [, , pat, extra = '', seedArg = '1', countArg = '3'] = process.argv;
  let n = 0;
  for (let sd = +seedArg; sd < +seedArg + 200 && n < +countArg; sd++) { const g = fill(pat, extra, sd); if (g) { n++; console.log(g.join('\n') + '\n'); } }
  if (!n) console.log('no fill');
}
