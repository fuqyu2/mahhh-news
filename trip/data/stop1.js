// Stop 1: Home, North Andover. All the words, clues, hints and notes for the first eight squares.
// Puzzles are keyed by id, never by square number, so her save survives edits here.
export const STOP1 = {
  id: 'stop1',
  n: 1,
  name: 'Home, North Andover',
  short: 'Home',
  squares: [
    {
      n: 1, id: 's1-riddle', type: 'riddle', title: 'Riddle',
      prompt: 'I wear a tuxedo every single day, but I\u2019ve never been to a wedding. My tail is bigger than the rest of me. Who am I?',
      answer: 'MITZY', circle: 2,
      hints: ['She\u2019s closer than you think. Check your lap.', 'You call her Kiki Underpants.'],
      spare: {
        prompt: 'The more I dry, the wetter I get. You\u2019ll want me at Hampton Beach. What am I?',
        answer: 'TOWEL', circle: 0,
        hints: ['You bring me to the beach.', 'You dry off with me after a swim.'],
      },
    },
    {
      n: 2, id: 's1-jumble', type: 'jumble', title: 'Jumble',
      clue: 'Where this whole trip is headed',
      answer: 'HAMPTON', scramble: 'NOMPHAT', circle: 5,
      hints: ['It\u2019s a beach town in New Hampshire.', 'Fried dough, the Casino, the boardwalk\u2026'],
      spare: {
        clue: 'Mom\u2019s favourite band: the Rolling ___',
        answer: 'STONES', scramble: 'ESNOTS', circle: 2,
        hints: ['Mick and Keith\u2019s band.', 'Things that roll and gather no moss.'],
      },
    },
    {
      n: 3, id: 's1-plinko', type: 'plinko', title: 'Plinko',
      intro: 'Drop five chips. Get to the number on my board. Watch out for Tux: he\u2019s asleep in one cup.',
    },
    {
      n: 4, id: 's1-mini', type: 'mini', title: 'Mini crossword',
      grid: ['##LAP', '#FALL', 'KITTY', 'INTO#', 'TEE##'],
      circle: [4, 1],
      clues: {
        '1A': 'Kiki\u2019s favourite seat in the apartment',
        '4A': 'Leaf-peeping season around North Andover',
        '5A': 'Tux, Floofy or Spidey, to Matt',
        '6A': '\u201cI\u2019m really ___ crosswords,\u201d says Mom',
        '7A': 'Hampton Beach souvenir shirt, for short',
        '1D': 'Dunkin\u2019 order with lots of steamed milk',
        '2D': 'Choir voice just below soprano',
        '3D': 'Two-___ (the good toilet paper, as Kiki Underpants knows)',
        '4D': '\u201cI\u2019m ___,\u201d says Tux, right after knocking a mug off the counter',
        '5D': 'First-aid ___',
      },
      hints: {
        '1A': 'Where Kiki curls up when you sit down.',
        '5A': 'A little cat, affectionately.',
        '4D': 'Tux always says he\u2019s perfectly okay.',
      },
    },
    {
      n: 5, id: 's1-maze', type: 'maze', title: 'Maze',
      intro: 'Get Kiki from the couch to her dish.',
      map: ['#########', '#S......#', '###.###.#', '#...#.#.#', '#.#.#.#.#', '#.#...#.#', '#.###.###', '#...#...#', '###.#.###', '#...#..G#', '#########'],
      tuxAt: [7, 1],
      letter: 'X',
    },
    {
      n: 6, id: 's1-hidden', type: 'hidden', title: 'Hidden pictures',
      intro: 'Find six things hiding in the living room.',
      items: [
        { id: 'mouse', label: 'Kiki\u2019s toy mouse' },
        { id: 'glasses', label: 'Mom\u2019s reading glasses' },
        { id: 'record', label: 'A Rolling Stones record' },
        { id: 'remote', label: 'The TV remote' },
        { id: 'tail', label: 'Tux\u2019s tail' },
        { id: 'magnet', label: 'A letter U magnet' },
      ],
      letter: 'U',
    },
    {
      n: 7, id: 's1-hoop', type: 'hoop', title: 'Hoop toss',
      intro: 'Toss Kiki\u2019s ball into the laundry basket. Tap where you want it to go.',
    },
    {
      n: 8, id: 's1-big', type: 'big', title: 'Big crossword',
      grid: ['VET#LAP', 'AGE#ICE', 'TOASTER', '###I###', 'HAMPTON', 'ERA#ADO', 'NET#RED'],
      circle: [6, 6],
      clues: {
        '1A': 'Tux\u2019s least favourite doctor',
        '4A': 'Kiki\u2019s spot when you sit down',
        '7A': 'It\u2019s just a number, they say',
        '8A': 'Cubes in a cold drink',
        '9A': 'The one kitchen appliance Mom really uses',
        '11A': '___ Beach, where this whole trip is headed',
        '17A': 'Disco ___ (the 1970s)',
        '18A': '\u201cMuch ___ About Nothing\u201d',
        '19A': 'Tennis court divider',
        '20A': '___ Sox',
        '1D': 'Big tub at a winery',
        '2D': 'Mick Jagger has a healthy one',
        '3D': 'Afternoon cuppa',
        '4D': 'Switched on, like a lamp',
        '5D': 'Top card in the deck',
        '6D': 'Miles ___ hour',
        '10D': 'A little taste of coffee',
        '11D': 'Egg layer',
        '12D': '\u201cYou ___ My Sunshine\u201d',
        '13D': 'Welcome ___ (it\u2019s by the front door)',
        '14D': 'Road blacktop',
        '15D': 'Poem of praise',
        '16D': 'A yes without a word',
      },
      hints: {
        '9A': 'It makes bread crunchy. No cooking required.',
        '11A': 'Look at the top of the board.',
        '2D': 'His sense of self is not small.',
        '20A': 'Boston\u2019s baseball team.',
      },
    },
  ],
  tray: {
    question: 'Why is Kiki always ready for a fancy dinner?',
    lead: 'She was born in a',
    answer: 'TUXEDO',
    hints: ['Look at what she\u2019s wearing in the picture.', 'Black jacket, white shirt\u2026'],
  },
  postcard: {
    from: 'Kiki Underpants',
    title: 'Greetings from Home',
    lines: [
      'Dear Mom,',
      'We haven\u2019t even left the apartment and I\u2019m already worn out. Tux ate my treats (again). Floofy says hello. Spidey says nothing, he\u2019s asleep.',
      'Pack the sunscreen and the big beach towel.',
      'Love, Kiki Underpants',
    ],
    next: 'Next: McDonald\u2019s. Matt\u2019s buying.',
  },
  // the gag chute on this stop: when Mitzy lands on square 7, Spidey slides down to square 2 and comes back with a ticket
  chute: { id: 's1-chute', from: 7, to: 2, who: 'spidey' },
};

// The whole board. Stops 2-5 are drawn but locked for now.
export const STOPS = [
  STOP1,
  { id: 'stop2', n: 2, name: 'McDonald\u2019s across from the high school', short: 'McDonald\u2019s', locked: true, icon6: 'fries' },
  { id: 'stop3', n: 3, name: 'Pomps Pond', short: 'Pomps Pond', locked: true, icon6: 'duck' },
  { id: 'stop4', n: 4, name: 'The drive up 495 to 95', short: 'The highway', locked: true, icon6: 'radio' },
  { id: 'stop5', n: 5, name: 'Hampton Beach', short: 'Hampton Beach', locked: true, icon6: 'ticket' },
];
// gag chutes drawn on the locked stops (Spidey or Tux takes the slide, never Mitzy)
export const CHUTES = [STOP1.chute, { id: 's2-chute', from: 15, to: 10, who: 'tux' }, { id: 's4-chute', from: 30, to: 22, who: 'spidey' }];
export const RHYTHM = ['riddle', 'jumble', 'plinko', 'mini', 'maze', 'hidden', 'hoop', 'big'];

// Scratch-ticket prizes. Every ticket wins something.
export const PRIZES = {
  's1-plinko': { kind: 'outfit', item: 'shades', title: 'Heart sunglasses for Kiki!', line: 'Very Hampton. Very glamorous.' },
  's1-chute': { kind: 'outfit', item: 'soxcap', title: 'A Red Sox cap for Kiki!', line: 'Spidey found it at the bottom of the slide.' },
  's1-hoop': { kind: 'outfit', item: 'sunhat', title: 'A straw sun hat for Kiki!', line: 'For the beach. It has a flower on it.' },
};
export const FUNNY = [
  'You won: one (1) nap, to be taken on Mom\u2019s lap.',
  'You won: Tux\u2019s apology. (He is not sorry.)',
  'You won: the last fry at the bottom of the bag.',
  'You won: Floofy\u2019s respect. Briefly.',
];
export const OUTFITS = {
  shades: 'Heart sunglasses', soxcap: 'Red Sox cap', sunhat: 'Straw sun hat',
};
