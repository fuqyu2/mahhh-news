// Bumps the ?v=N on every import, stylesheet and script in trip/ so an iPad that cached the old files
// picks up the new ones (there is no service worker and no build step).
//   node trip/tools/bump-version.mjs        -> ?v=N becomes ?v=N+1 everywhere
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'tools' ? [] : walk(p)) : [p]; });
const files = walk(ROOT).filter((f) => /\.(js|css|html)$/.test(f));
let cur = 0;
for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/\?v=(\d+)/g)) cur = Math.max(cur, +m[1]);
const next = cur + 1;
let changed = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8'), out = src.replace(/\?v=\d+(?=['"])/g, '?v=' + next);
  if (out !== src) { writeFileSync(f, out); changed++; }
}
console.log(`?v=${cur} -> ?v=${next} in ${changed} files`);
