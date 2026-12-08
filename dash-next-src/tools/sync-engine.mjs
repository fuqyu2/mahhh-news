// Copies the game rules (the engine thread's files) into this project, untouched.
// The rules stay in one place (../dash, ../fur, ../chase); this build only draws them differently.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), repo = join(here, '..', '..'), out = join(here, '..');
const code = ['fur/fur.js', 'fur/rig.js', 'fur/poses.js', 'fur/throne.js', 'fur/mitzy.js', 'chase/cat.js', 'dash/sky.js', 'dash/route.js', 'dash/street.js', 'dash/library.js', 'dash/trouble.js', 'dash/friends.js', 'dash/game.js', 'dash/map.js'];
const data = ['fur/mitzy.json', 'fur/mitzy.bin', 'fur/noise.png', 'fur/mitzy_coat.png', 'fur/coat_tux.jpg', 'fur/coat_spidey.jpg', 'fur/coat_floofy.jpg'];
for (const f of code) { const to = join(out, 'engine', f); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(repo, f), to); }
for (const f of data) { const to = join(out, 'public', 'assets', f.split('/').pop()); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(repo, f), to); }
console.log('engine synced:', code.length, 'scripts,', data.length, 'assets');
