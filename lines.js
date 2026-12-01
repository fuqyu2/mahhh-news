// Everything the characters say, in speech bubbles (no recorded voices since Nov 29).
// Taps cycle through each list. "tour" is the welcome the first time she opens the site:
// at = seconds from the start, on = what Matt points at while it's said.
window.LINES = {
  tour: [
    { at: 0.3, who: 'matt', text: 'Ma! Welcome to your website!' },
    { at: 5.6, who: 'carlos', on: 'news', text: 'Your paper got bigger. It even reads to you.' },
    { at: 10.9, who: 'matt', on: 'xw', text: 'Finish the crossword, win a rock show.' },
  ],
  tourEnd: 16.2,
  acts: {
    matt: { cannon: ['Cannonball!', 'Brr. Refreshing!'], castle: ['Look, Ma! A castle!', 'FLOOFY!'], skip: ['Five skips!'], row: ['Ahoy, Ma!'], angel: ['Snow angel!'], slide: ['Wheee!'] },
    carlos: { coffee: ['Coffee for you, Maryellen.'], chair: ['Um. How do I get down?'], toe: ['NOPE.'], cookie: ['One for me\u2026', '\u2026KIKI.'], volley: ['I\u2019m better at dancing.'], dance: 'Watch! I can dance better than Matt!' },
  },
  matt: {
    watch: 'Ma, watch this!',
    tada: 'Ta-da!',
    climb: ['Be right back. Tree business.', 'Don’t tell Mom. Oh. Hi, Mom.', 'I can see the snack bar from here!', 'I can see Hampton Beach from up here!'],
    fall: ['The tree started it.', 'Ten out of ten. The landing was artistic.', 'Nobody saw that. Right, Ma?'],
  },
  carlos: [
    'Coffee’s here! Nobody touch my cookies.',
    'I don’t know why I’m wearing suspenders.',
    { act: 'dance', len: 3.5, sfx: 'voices/carlos-spin.mp3', text: 'Watch! I can dance better than Matt!' },
    'Didn’t spill a drop.',
    'Maryellen, you look younger every year. It’s suspicious.',
    'I’m guarding the cookies. From Kiki.',
    'I promised Matt I wouldn’t swim. Easiest promise ever.',
    'Is it too cold for cookies? Asking for me.',
    'Happy birthday, Maryellen!',
  ],
  mom: {
    hat: ['Look at my hat!', 'Is this hat too much? Good.', 'I’m the queen of Pomps Pond.'],
    wave: ['Hi, sweetheart!', 'Yoo-hoo!', 'Hi boys! Hi kitties!'],
    kiss: ['Mwah!', 'Love you, kids!', 'Mwah! One for each cat.'],
    show: ['Seven letters, “my son”... TROUBLE!', 'Almost done. Don’t tell me!', 'Who wrote these clues? Oh. Matt did.'],
  },
  tux: ['Lifeguard on duty.', 'No running on the beach.', 'I don’t swim either.', 'I wore my bow tie for you.'],
  floofy: ['I’m not fluffy. I’m FLOOFY.', 'Fetch? Absolutely not.', 'That water attacked me.'],
  spidey: ['Spidey sense: tingling.', 'With great power comes great nap time.', 'I can climb anything.', 'My tail does a curly thing now.'],
  kiki: ['Prrrr. This lap is taken.', 'I was here first.', 'Cookies? Never heard of them.'],
  cake: [{ blow: 1.8, text: 'Make a wish, Ma!', after: 'Happy birthday, Maryellen!' }],
  scenes: {
    ring: [{ at: 0.4, who: 'tux', text: 'He can\u2019t swim. Just in case.' }, { at: 5.2, who: 'carlos', text: 'I\u2019m on the SAND.' }],
    cookies: [{ at: 0.3, who: 'carlos', text: 'Fresh cookies. Nobody touch.' }, { at: 6.2, who: 'carlos', text: 'Who\u2019s eating my cookies?' }, { at: 6.4, who: 'kiki', text: 'Not me.' }],
    volley: [{ at: 0.2, who: 'matt', text: 'Carlos! Heads up!' }, { at: 4.8, who: 'floofy', text: '15-love.' }],
    duck: [{ at: 1.4, who: 'carlos', text: 'Why do the ducks always pick me?' }, { at: 6.4, who: 'duck', text: 'Quack.' }],
    headline: [{ at: 0.2, who: 'mom', text: 'Says here: ' }, { at: 5.6, who: 'matt', text: 'Only good news in your paper, Ma.' }],
    snowball: [{ at: 0.9, who: 'mom', text: 'Gotcha!' }, { at: 5.6, who: 'mom', text: 'Still got it.' }],
    skate: [{ at: 1.6, who: 'spidey', text: 'Triple axel!' }, { at: 6.2, who: 'floofy', text: 'I meant to fall.' }],
    canoe: [{ at: 2.0, who: 'floofy', text: 'Row, row, row!' }, { at: 7.0, who: 'tux', text: 'I\u2019m the captain.' }],
    guard: [{ at: 1.8, who: 'tux', text: 'Everybody out of the pond!' }, { at: 6.6, who: 'carlos', text: 'Nobody is in the pond.' }],
    decor: [{ at: 0.3, who: 'matt', text: 'First of December. Do we really have to put up with the decorations already?' }, { at: 5.0, who: 'carlos', text: 'I think they\u2019re nice.' }],
    cheer: [{ at: 0.3, who: 'carlos', text: 'Three cheers for Maryellen!' }, { at: 4.8, who: 'matt', text: 'Hip hip HOORAY!' }],
    dip: [{ at: 0.3, who: 'tux', text: 'I\u2019m going in.' }, { at: 5.0, who: 'tux', text: 'Nope. Nope. Nope.' }],
    dusk: [{ at: 0.4, who: 'mom', text: 'Look at that sky. Somebody paint that.' }, { at: 5.4, who: 'carlos', text: 'Matt already did. With crayons.' }],
  },
};
window.LINES.acts.carlos.coffee.mom = 'Thank you, sweetheart!';
