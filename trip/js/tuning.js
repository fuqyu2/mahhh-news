// Every knob that changes how hard or how forgiving the game feels lives here.
// Change a number, bump ?v= (tools/bump-version.mjs), deploy. Nothing else needs touching.
export const TUNE = {
  // Treat dish (stakes). Every wrong answer, Tux takes one. Empty dish = Tux knocks it off the table.
  dish: { riddle: 3, jumble: 3, mini: 3, big: 3, maze: 3 },

  // Big crossword: when the dish empties, Tux runs off with this many of her most recent words.
  bigRunaway: 3,

  // Mercy. Counted per puzzle, across attempts.
  mercy: {
    crosswordAfter: 1,   // crosswords ease after this many knock-offs (one free letter in each word)
    otherAfter: 2,       // riddle, jumble, maze, toys ease after this many
    duckOfferAfter: 3,   // the duck offers "Let me do this one" (counts, navy paw)
  },

  // Plinko: 5 chips, reach the target on Carlos's chalkboard.
  plinko: {
    chips: 5,
    target: 150,           // simulated: ~2 in 3 first tries reach it (node trip/tools/sim-toys.mjs)
    targetEased: 110,        // after mercy.otherAfter knock-offs
    cups: [10, 40, 60, 0, 60, 40, 10],   // cup 3 has Tux asleep in it (0)
    jitter: 0.55,            // how much the pegs scatter a chip (0 = straight down)
    jitterEased: 0.35,
    bonusChip: true,         // Carlos slips her one extra chip if one more could still do it
  },

  // Hoop toss: 5 balls, need N baskets.
  hoop: {
    balls: 5,
    need: 3,
    needEased: 2,
    wobble: 50,              // px standard deviation added to where she tapped (~2 in 3 first tries win)
    wobbleEased: 32,
    basketWidth: 100,        // opening width, px
    basketWidthEased: 125,
    bonusBall: true,         // Carlos slips her one bonus ball if she ends one short (once per attempt)
  },

  // Maze: after mercy.otherAfter knock-offs, paw prints show the right way at each fork.
  maze: { walkMsPerCell: 230 },

  // Hidden pictures: hit radius multiplier and the near-miss ring (in logical px).
  hidden: { hitPad: 26, nearPad: 70 },

  // Scratch ticket: taps needed to clear it if she doesn't rub, and the share rubbed that reveals it.
  ticket: { tapsToReveal: 4, revealAt: 0.5 },

  // Touch: a touch held still longer than this is a resting thumb, not a tap.
  restingThumbMs: 600,

  // Sound volume (0..1). The sounds are soft object sounds only.
  volume: 0.35,
};
