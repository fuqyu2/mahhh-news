// Backdrop pictures. Each is a list of shapes, printed like an old board game: the colour layer sits a
// few pixels off the navy line work (off-register), with halftone dots on walls and skies. The same
// list prints as plain line art for squares she hasn't solved yet.
import { C, smooth, ellPts, poly, halftone, mitzyBody, floofyBody, pawPath } from './art.js?v=1';

const N = C.navy;
function Shapes() {
  const list = [];
  const S = (d, fill, o = {}) => list.push({ d, fill, w: o.w ?? 3, dots: o.dots, noLine: o.noLine, lineOnly: o.lineOnly });
  S.list = list;
  return S;
}
const rect = (x, y, w, hh) => `M${x} ${y}h${w}v${hh}h${-w}Z`;
const circle = (x, y, r) => smooth(ellPts(x, y, r, r, 16));
const oval = (x, y, rx, ry) => smooth(ellPts(x, y, rx, ry, 18));

function render(list, mode, w, hh, extra = '', id = 'p') {
  let defs = `<defs>${halftone(id + 'd1', N, 0.16, 8)}${halftone(id + 'd2', C.tomato, 0.35, 9)}${halftone(id + 'd3', '#fff', 0.5, 8)}</defs>`;
  let fills = '', lines = '';
  for (const s of list) {
    if (mode === 'color' && s.fill && !s.lineOnly) {
      fills += `<path d="${s.d}" fill="${s.fill}"/>`;
      if (s.dots) fills += `<path d="${s.d}" fill="url(#${id}${s.dots})"/>`;
    }
    if (!s.noLine) lines += `<path d="${s.d}" fill="${s.lineOnly && s.fill && mode === 'color' ? s.fill : 'none'}" stroke="${N}" stroke-width="${s.w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  const bg = mode === 'color' ? '' : `<rect width="${w}" height="${hh}" fill="${C.cream}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="xMidYMid slice">${defs}${bg}<g transform="translate(3 2)">${fills}</g><g ${mode === 'color' ? '' : 'opacity=".26"'}>${lines}</g>${mode === 'color' ? extra : ''}</svg>`;
}

// ---------- Stop 1: the living room in North Andover, as a wide strip for the board
export function homeBand(mode) {
  const S = Shapes(), W = 760, H = 150;
  S(rect(-10, -10, W + 20, 130), C.card, { dots: 'd1', noLine: true });
  S(rect(-10, 114, W + 20, 50), C.mustard, { w: 3 });
  for (let x = 20; x < W; x += 70) S(`M${x} 114 L${x - 14} 160`, null, { w: 2 });
  // window with a view of North Andover
  S(rect(30, 14, 120, 80), '#bfe3f0', { dots: 'd3' });
  S(smooth([[30, 80], [60, 62], [96, 70], [150, 58], [150, 94], [30, 94]]), C.teal);
  S('M108 94 V40 L118 26 L128 40 V94Z', C.cream);
  S('M90 14 V94 M30 54 H150', null, { w: 3 });
  S(smooth([[22, 8], [44, 10], [40, 60], [48, 104], [22, 104]]), C.pink);
  S(smooth([[158, 8], [136, 10], [140, 60], [132, 104], [158, 104]]), C.pink);
  // lamp
  S('M186 112 V40', null, { w: 4 }); S('M166 42 L206 42 L196 16 L176 16Z', C.mustardL); S(oval(186, 114, 16, 4), C.navy);
  // the couch with cushions
  S(rect(222, 56, 176, 40), C.tomato); S(rect(212, 70, 22, 44), C.tomatoD); S(rect(388, 70, 22, 44), C.tomatoD);
  S(rect(232, 84, 158, 26), C.tomato); S('M290 84 V110 M332 84 V110', null, { w: 3 });
  S(oval(262, 72, 20, 12), C.mustardL); S(oval(360, 72, 20, 12), C.tealL);
  S('M226 114 V122 M396 114 V122', null, { w: 4 });
  // Mom's armchair with the crossword
  S(rect(438, 60, 74, 44), C.teal); S(rect(428, 76, 18, 38), C.teal); S(rect(504, 76, 18, 38), C.teal); S(rect(444, 88, 62, 22), C.tealL);
  S('M460 84 L492 80 L496 96 L462 100Z', '#fff'); S('M466 86 h8 v6 h-8z M478 85 h8 v6 h-8z', C.navy, { w: 1 });
  // cat tree with Floofy on top
  S(rect(546, 30, 50, 10), C.pink); S(rect(540, 74, 60, 10), C.pink); S('M562 40 V74 M580 84 V114', null, { w: 6 }); S(rect(536, 110, 68, 6), C.pink);
  // the fridge: nothing in it but magnets
  S(rect(640, 10, 86, 104), '#f4f1ea'); S('M640 46 H726 M712 18 V40 M712 54 V80', null, { w: 3 });
  S(circle(660, 24, 6), C.tomato); S(rect(672, 58, 16, 12), C.mustard); S(circle(698, 96, 6), C.teal); S(rect(652, 86, 18, 14), C.pink);
  // the rug
  S(oval(320, 134, 110, 12), C.pink, { dots: 'd2' });
  const floof = `<g transform="translate(570 34) scale(.16)">${floofyBody()}</g>`;
  return render(S.list, mode, W, H, floof, 'hb');
}

// ---------- locked stops: line art only for now
export function lockedBand(n) {
  const S = Shapes(), W = 760, H = 150;
  if (n === 2) {   // McDonald's across from the high school
    S(rect(-10, 112, W + 20, 50), null); S('M0 128 H760', null, { w: 2 });
    for (let x = 10; x < W; x += 60) S(`M${x} 128 h30`, null, { w: 3 });
    S(rect(90, 50, 190, 62), null); S('M80 52 L185 22 L290 52Z', null);
    S('M140 104 Q150 30 164 104 Q178 30 192 104', null, { w: 6 });
    S(rect(110, 76, 40, 30), null); S(rect(220, 76, 40, 30), null);
    S(rect(470, 36, 230, 76), null); for (let x = 486; x < 690; x += 30) S(rect(x, 50, 18, 16), null); S(rect(566, 80, 36, 32), null);
    S('M720 112 V20', null, { w: 3 }); S('M720 22 h30 v18 h-30', null); S('M520 36 L585 14 L650 36', null);
  } else if (n === 3) {   // Pomps Pond
    S(smooth([[-10, 80], [120, 70], [300, 76], [500, 66], [770, 74], [770, 160], [-10, 160]]), null);
    for (let x = 30; x < W; x += 90) S(`M${x} 100 q12 -8 24 0 q12 8 24 0`, null, { w: 2 });
    for (const x of [60, 160, 620, 700]) { S(`M${x} 70 V46`, null, { w: 3 }); S(circle(x, 34, 22), null); }
    S('M380 74 V28 M410 74 V28 M376 34 H414 M380 52 H410', null, { w: 4 });
    for (const x of [250, 520]) S(`M${x} 110 q14 -16 28 -4 q6 -12 14 -4 l10 -2 l-10 6 q0 12 -14 14 q-20 2 -28 -10z`, null, { w: 2.5 });
  } else if (n === 4) {   // 495 to 95
    S('M-10 150 L300 40 L460 40 L770 150Z', null); S('M380 40 V60 M380 80 V104 M380 124 V150', null, { w: 4 });
    S(rect(80, 24, 120, 54), null); S('M110 78 V112 M170 78 V112', null, { w: 3 });
    S(rect(560, 24, 120, 54), null); S('M590 78 V112 M650 78 V112', null, { w: 3 });
    S(rect(330, 96, 100, 40), null); S('M342 96 L356 76 L404 76 L418 96', null); S(circle(352, 136, 9), null); S(circle(410, 136, 9), null);
  } else {   // Hampton Beach
    S(smooth([[-10, 60], [770, 60], [770, 92], [-10, 92]]), null);
    for (let x = 0; x < W; x += 60) S(`M${x} 76 q15 -10 30 0 q15 10 30 0`, null, { w: 2.5 });
    S(smooth([[-10, 92], [300, 96], [770, 90], [770, 160], [-10, 160]]), null);
    S(rect(520, 18, 180, 54), null); S('M520 18 L610 0 L700 18', null); for (let x = 536; x < 690; x += 34) S(rect(x, 34, 20, 22), null);
    S('M180 128 V60', null, { w: 3 }); S('M120 70 Q180 30 240 70Z', null);
    S('M300 30 q10 -8 20 0 q10 -8 20 0', null, { w: 2.5 }); S('M420 20 q8 -6 16 0 q8 -6 16 0', null, { w: 2.5 });
    S(circle(60, 30, 20), null);
  }
  return render(S.list, 'line', W, H, '', 'lb' + n);
}

// ---------- the big living room for Hidden Pictures (1000 x 760), with the things to find
export const HIDDEN_SPOTS = {
  mouse: { x: 205, y: 640, r: 34, where: ['Look low, near the floor on the left.', 'Under the teal armchair.'] },
  glasses: { x: 862, y: 152, r: 34, where: ['Look up high on the right.', 'On top of the books on the bookshelf.'] },
  record: { x: 640, y: 468, r: 40, where: ['Look near the record player.', 'Leaning against the little table on the right.'] },
  remote: { x: 470, y: 470, r: 32, where: ['Somewhere on the couch.', 'Tucked between the couch cushions.'] },
  tail: { x: 318, y: 312, r: 36, where: ['Tux is hiding. Look by the window.', 'Behind the right-hand curtain, near the bottom.'] },
  magnet: { x: 960, y: 395, r: 30, where: ['Look at the kitchen.', 'On the fridge door, with the other magnets.'] },
};
export function hiddenRoom() {
  const S = Shapes(), W = 1000, H = 760;
  S(rect(-10, -10, W + 20, 560), C.card, { dots: 'd1', noLine: true });
  S(rect(-10, 548, W + 20, 230), C.mustard);
  for (let x = 40; x < W; x += 110) S(`M${x} 548 L${x - 40} 770`, null, { w: 2.5 });
  S('M-10 548 H1010', null, { w: 4 });
  // window and curtains
  S(rect(110, 70, 190, 220), '#bfe3f0', { dots: 'd3' });
  S(smooth([[110, 250], [150, 210], [210, 226], [300, 200], [300, 290], [110, 290]]), C.teal);
  S('M240 290 V170 L256 140 L272 170 V290Z', C.cream); S('M248 200 h16 v20 h-16z', C.navy, { w: 1 });
  S(circle(150, 130, 28), '#fff');
  S('M205 70 V290 M110 180 H300', null, { w: 4 });
  S(rect(96, 290, 218, 18), C.cream);
  S(smooth([[80, 50], [124, 54], [116, 200], [130, 340], [72, 340]]), C.pink, { dots: 'd2' });
  S(smooth([[330, 50], [286, 54], [294, 200], [284, 340], [340, 340]]), C.pink, { dots: 'd2' });
  S('M70 50 H344', null, { w: 6 });
  // Tux's tail, peeking from behind the right curtain
  S('M300 336 C330 330 330 300 318 290 C312 282 324 276 332 284', null, { w: 9, lineOnly: true });
  S('M300 336 C330 330 330 300 318 290 C312 282 324 276 332 284', null, { w: 5 });
  // armchair (left) with the crossword, and the mouse underneath
  S(rect(80, 420, 200, 110), C.teal); S(rect(58, 460, 46, 110), C.teal); S(rect(258, 460, 46, 110), C.teal);
  S(rect(100, 500, 160, 56), C.tealL); S('M86 570 V600 M276 570 V600', null, { w: 6 });
  S('M128 486 L222 476 L228 520 L132 530Z', '#fff'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 3 === 0) S(rect(144 + i * 18, 486 + j * 12, 12, 9), C.navy, { w: 1 });
  S('M186 640 q-6 -22 18 -24 q20 2 22 22 Z', '#c9c4bd'); S(circle(194, 624, 6), C.pink); S('M226 638 q16 4 20 -10', null, { w: 3 }); S('M200 636 l-14 4 M200 640 l-14 8', null, { w: 1.5 });
  // couch with cushions; the remote between them
  S(rect(380, 360, 330, 110), C.tomato); S(rect(350, 410, 50, 140), C.tomatoD); S(rect(690, 410, 50, 140), C.tomatoD);
  S(rect(396, 456, 300, 82), C.tomato); S('M494 456 V538 M596 456 V538', null, { w: 4 });
  S(oval(440, 420, 40, 26), C.mustardL); S(oval(650, 420, 40, 26), C.tealL); S(oval(545, 410, 36, 24), C.pink);
  S('M462 486 L478 452 L490 456 L476 490Z', '#3b3f52'); S(circle(478, 464, 3), C.tomato);
  S('M370 550 V580 M720 550 V580', null, { w: 6 });
  // side table with the record player and records
  S(rect(760, 420, 120, 16), C.brown); S('M774 436 V560 M866 436 V560', null, { w: 6 });
  S(rect(770, 380, 100, 40), C.cream); S(oval(808, 392, 28, 8), C.navy); S('M846 384 L830 400', null, { w: 3 });
  S('M600 430 L670 424 L680 510 L610 516Z', C.white); S(circle(642, 468, 24), C.navy);
  S('M628 466 q14 10 28 0 q-4 16 -14 16 q-10 0 -14 -16Z', C.tomato); S('M640 470 q4 10 6 18 q4 -4 2 -18', C.pink, { w: 1.5 });
  S('M620 434 L690 428 L700 512 L630 518', null, { w: 2 });
  // bookshelf with Mom's reading glasses on top
  S(rect(800, 170, 150, 200), C.brown); S('M800 236 H950 M800 302 H950', null, { w: 4 });
  const bookCols = [C.tomato, C.teal, C.mustardL, C.pink, C.cream, C.tomatoD, C.tealL];
  for (let i = 0; i < 7; i++) S(rect(808 + i * 19, 246 - (i % 3) * 6, 16, 56 - (i % 3) * -6 - 2), bookCols[i]);
  for (let i = 0; i < 6; i++) S(rect(812 + i * 22, 312, 18, 56), bookCols[(i + 3) % 7]);
  S(rect(806, 190, 70, 44), C.pink); S('M806 200 H876 M806 214 H876', null, { w: 2 });
  S(circle(848, 156, 12), 'none'); S(circle(876, 156, 12), 'none'); S('M860 156 h4 M836 154 l-12 -6 M888 154 l12 -6', null, { w: 3 });
  // the kitchen doorway and the fridge with its magnets (one is a U)
  S(rect(966, 120, 60, 430), '#f4f1ea'); S('M966 300 H1010', null, { w: 3 });
  S(circle(984, 160, 9), C.tomato); S(rect(976, 214, 22, 18), C.teal); S(circle(990, 350, 9), C.pink);
  // the cat tree with Floofy, and the rug
  S(rect(-10, 560, 60, 10), null, { noLine: true });
  S(oval(540, 680, 300, 50), C.pink, { dots: 'd2' }); S(oval(540, 680, 250, 36), null, { w: 2.5 });
  // lamp
  S('M40 540 V300', null, { w: 6 }); S('M2 306 L78 306 L62 246 L18 246Z', C.mustardL); S(oval(40, 544, 28, 8), C.navy);
  // things drawn on top (the U magnet is text so it reads as a letter)
  const extra = `<g id="hp-magnet"><rect x="946" y="374" width="34" height="40" rx="6" fill="${C.mustard}" stroke="${N}" stroke-width="3"/><text x="963" y="406" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="30" fill="${N}">U</text></g>`
    + `<g transform="translate(700 380) scale(.55)">${floofyBody()}</g>`;
  return render(S.list, 'color', W, H, extra, 'hr');
}

// the postcard front: the living room, in colour, with Kiki in front
export function postcardFront(outfit) {
  const band = homeBand('color').replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid slice" width="760" height="150"');
  return `<svg viewBox="0 0 760 460" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g transform="scale(1) translate(0 0)"><svg viewBox="60 0 640 150" width="760" height="460" preserveAspectRatio="xMidYMid slice">${band.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg></g><g transform="translate(560 452) scale(1.2)">${mitzyBody({ outfit })}</g></svg>`;
}
export { pawPath };
