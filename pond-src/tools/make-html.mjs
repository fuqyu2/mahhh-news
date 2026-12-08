// Makes pond-src/index.html from the 2D site's index.html, so the 3D page always runs the very same
// scene, lines, crossword, news and show code. Only the picture changes: the 2D canvas keeps drawing the
// speech bubbles and sky things on top, and the 3D canvas underneath draws the park and the cast.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..');
let h = readFileSync(join(root, 'index.html'), 'utf8');
const must = (ok, what) => { if (!ok) { console.error('make-html: could not find ' + what); process.exit(1); } };
// 1. every relative path resolves against the site root
must(/<meta charset="utf-8">/i.test(h), 'meta charset');
h = h.replace(/<meta charset="utf-8">/i, (m) => m + '\n<base href="../">');
// 2. Vite leaves the 2D site's classic scripts and styles alone
h = h.replace(/<script src="/g, '<script vite-ignore src="').replace(/<link ([^>]*)>/g, (m, a) => /vite-ignore/.test(a) ? m : `<link vite-ignore ${a}>`);
// 3. the title
h = h.replace(/<title>[^<]*<\/title>/, '<title>Pomps Pond 3D</title>');
// 4. the 3D canvas goes under the 2D one; the 2D one stays on top for bubbles and sky but lets taps through
must(/<div id="stage"><canvas id="c"/.test(h), 'the stage canvas');
h = h.replace('<div id="stage"><canvas id="c"', '<div id="stage"><canvas id="g3"></canvas><canvas id="c"');
h = h.replace('</style>', '#g3{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}\n#stage #c{position:absolute;inset:0;pointer-events:none;background:transparent}\n#stage{background:#9db8c9}\n</style>');
// 5. the scene is shared with the 3D code
const at = h.indexOf('const scene = new Scene('); must(at > 0, 'const scene = new Scene(');
const eol = h.indexOf('\n', at); h = h.slice(0, eol + 1) + 'window.__scene = scene;\n' + h.slice(eol + 1);
// 6. the 3D code
h = h.replace('</body>', '<script type="module" src="./src/main.js"></script>\n</body>');
writeFileSync(join(here, '..', 'index.html'), h);
console.log('make-html: index.html written (' + h.length + ' bytes)');
