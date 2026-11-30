// Everything the characters say, in speech bubbles (no recorded voices since Nov 29).
// Taps cycle through each list. "tour" is the welcome the first time she opens the site:
// at = seconds from the start, on = what Matt points at while it's said.
window.LINES = {
  tour: [
    { at: 0.3, who: 'matt', text: 'Ma! Welcome to your website!' },
    { at: 5.6, who: 'carlos', on: 'news', text: 'Your paper got bigger. It even reads to you.' },
    { at: 10.9, who: 'matt', on: 'xw', text: 'Finish the crossword, win a rock show.' },
    { at: 16.2, who: 'carlos', on: 'film', text: 'Your birthday movie is on the TV.' },
  ],
  tourEnd: 21.4,
  acts: {
    matt: { cannon: ['Cannonball!', 'Brr. Refreshing!'], castle: ['Look, Ma! A castle!', 'FLOOFY!'], skip: ['Five skips!'], row: ['Ahoy, Ma!'], angel: ['Snow angel!'], slide: ['Wheee!'] },
    carlos: { coffee: ['Coffee for you, Maryellen.'], chair: ['Um. How do I get down?'], toe: ['NOPE.'], cookie: ['One for me\u2026', '\u2026KIKI.'], volley: ['I\u2019m better at dancing.'], dance: 'Watch! I can dance better than Matt!' },
  },
  matt: {
    watch: 'Ma, watch this!',
    tada: 'Ta-da!',
    climb: ['Be right back. Tree business.', 'Don’t tell Mom. Oh. Hi, Mom.', 'I can see the snack bar from here!'],
    fall: ['I meant to do that.', 'The tree started it.', 'Ten out of ten. The landing was artistic.'],
  },
  carlos: [
    'Coffee’s here! Nobody touch my cookies.',
    'I don’t know why I’m wearing suspenders.',
    { act: 'dance', len: 3.5, sfx: 'voices/carlos-spin.mp3', text: 'Watch! I can dance better than Matt!' },
    'Didn’t spill a drop.',
    'I promised Matt I wouldn’t swim. Easiest promise ever.',
    'Is it too cold for cookies? Asking for me.',
    'Happy birthday, Maryellen!',
  ],
  mom: {
    hat: ['Look at my hat!', 'Is this hat too much? Good.'],
    wave: ['Hi, sweetheart!', 'Yoo-hoo!'],
    kiss: ['Mwah!', 'Love you, kids!'],
    show: ['Seven letters, “my son”... TROUBLE!', 'Almost done. Don’t tell me!'],
  },
  tux: ['Lifeguard on duty.', 'No running on the beach.', 'I don’t swim either.'],
  floofy: ['I’m not fluffy. I’m FLOOFY.', 'Fetch? Absolutely not.', 'I meant to do that.'],
  spidey: ['Spidey sense: tingling.', 'With great power comes great nap time.', 'I can climb anything.'],
  kiki: ['Prrrr. This lap is taken.', 'I was here first.', 'Mrrp.'],
  cake: [{ blow: 1.8, text: 'Make a wish, Ma!', after: 'Happy birthday, Maryellen!' }],
  scenes: {
    ring: [{ at: 0.4, who: 'tux', text: 'He can\u2019t swim. Just in case.' }, { at: 5.2, who: 'carlos', text: 'I\u2019m on the SAND.' }],
    cookies: [{ at: 0.3, who: 'carlos', text: 'Fresh cookies. Nobody touch.' }, { at: 6.2, who: 'carlos', text: 'Who\u2019s eating my cookies?' }, { at: 6.4, who: 'kiki', text: 'Not me.' }],
    volley: [{ at: 0.2, who: 'matt', text: 'Carlos! Heads up!' }, { at: 4.8, who: 'floofy', text: '15-love.' }],
    duck: [{ at: 1.4, who: 'carlos', text: 'Why do the ducks always pick me?' }, { at: 6.4, who: 'duck', text: 'Quack.' }],
    headline: [{ at: 0.2, who: 'mom', text: 'Says here: ' }, { at: 5.6, who: 'matt', text: 'Good news only, Ma.' }],
    snowball: [{ at: 0.9, who: 'mom', text: 'Gotcha!' }, { at: 5.6, who: 'mom', text: 'Still got it.' }],
    skate: [{ at: 1.6, who: 'spidey', text: 'Triple axel!' }, { at: 6.2, who: 'floofy', text: 'I meant to fall.' }],
    canoe: [{ at: 2.0, who: 'floofy', text: 'Row, row, row!' }, { at: 7.0, who: 'tux', text: 'I\u2019m the captain.' }],
    guard: [{ at: 1.8, who: 'tux', text: 'No running on the beach!' }, { at: 6.6, who: 'carlos', text: 'I\u2019m standing still.' }],
    dusk: [{ at: 0.4, who: 'mom', text: 'Is it bedtime already?' }],
  },
};
window.LINES.acts.carlos.coffee.mom = 'Thank you, sweetheart!';
