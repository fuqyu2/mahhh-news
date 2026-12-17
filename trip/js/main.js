// Kiki Underpants Goes to Hampton. Screens: the board, a puzzle, a ticket, the tray and postcard,
// the fridge, and Matt's hidden screen (?admin, or hold the title for a second and a half).
import { h, button, onTap } from './input.js?v=1';
import * as A from './art.js?v=1';
import { load, state, save, logError, reset, exportCode, importCode, SAVE_VERSION } from './state.js?v=1';
import { setMuted, isMuted, unlock, sfx } from './sound.js?v=1';
import { renderBoard, position } from './board.js?v=1';
import { openPuzzle, currentPuzzle } from './play.js?v=1';
import { showTicket } from './ticket.js?v=1';
import { showTray, showPostcard, showFridge } from './postcard.js?v=1';
import { closeCards, clearBubbles } from './ui.js?v=1';
import { STOP1 } from '../data/stop1.js?v=1';

export const VERSION = 1;
const root = document.getElementById('screen');
const params = new URLSearchParams(location.search);

// ---------- sizing: the layout is drawn for a 768 x 1024 portrait iPad; 1rem = 10 of those pixels
function fit() {
  const s = Math.min(innerWidth / 768, innerHeight / 1024);
  document.documentElement.style.fontSize = (10 * s) + 'px';
  document.documentElement.style.setProperty('--vh', innerHeight + 'px');
}
fit();
addEventListener('resize', () => { fit(); setTimeout(fit, 250); });
addEventListener('orientationchange', () => setTimeout(fit, 300));
// no pinch, no double-tap zoom, no long-press callouts
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

// ---------- errors go into the save, for Matt's hidden screen
addEventListener('error', (e) => logError((e.error && e.error.stack) || e.message));
addEventListener('unhandledrejection', (e) => logError('promise: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));

load();
setMuted(state().muted);

function soundButton() {
  const b = h('button', { class: 'sndbtn', type: 'button', 'aria-label': isMuted() ? 'Sound is off. Tap to turn it on.' : 'Sound is on. Tap to turn it off.' });
  const paint = () => { b.innerHTML = A.speaker(!isMuted()) + `<span>${isMuted() ? 'Sound off' : 'Sound on'}</span>`; b.setAttribute('aria-label', isMuted() ? 'Sound is off. Tap to turn it on.' : 'Sound is on. Tap to turn it off.'); };
  onTap(b, () => { setMuted(!isMuted()); state().muted = isMuted(); save(); paint(); unlock(); sfx.tick(); });
  paint();
  return b;
}

function cleanup() { if (root._cleanup) { root._cleanup(); root._cleanup = null; } closeCards(); clearBubbles(); }

function board(moveFrom) {
  cleanup();
  renderBoard(root, { soundButton, moveFrom, openSquare, openFridge: () => fridge(false), openPostcard: tray, openAdmin: admin, openTicket: ticket });
}
function openSquare(sq, replay) {
  cleanup();
  const before = position();
  openPuzzle(root, sq, {
    replay, soundButton,
    onExit(why, info) {
      if (why === 'ticket') { ticket(info.ticket.id, before); return; }
      if (why === 'solved' && sq.n === 8 && info.firstSolve && !state().postcards.includes('stop1')) { tray(); return; }
      board(why === 'solved' ? before : 0);
    },
  });
}
function ticket(id, moveFrom = 0) { cleanup(); showTicket(root, id, { soundButton, onDone: () => board(moveFrom) }); }
function tray() { cleanup(); showTray(root, { soundButton, onBack: () => board(0), onDone: postcard }); }
function postcard() { cleanup(); showPostcard(root, { soundButton, onDone: () => fridge(true) }); }
function fridge(justAdded) { cleanup(); showFridge(root, { soundButton, justAdded, onBack: () => board(justAdded ? 8 : 0) }); }

// ---------- Matt's hidden screen
function admin() {
  cleanup();
  const S = state();
  root.innerHTML = '';
  const pre = (txt) => h('pre', { class: 'admin-pre', text: txt || '(nothing)' });
  const errors = S.errors.slice().reverse().map((e) => `${e.at}  ${e.msg}`).join('\n\n');
  const losses = S.lossLog.slice().reverse().map((l) => `${l.at}  ${l.id}  (knock-off #${l.n})`).join('\n');
  const stamps = STOP1.squares.map((sq) => `${sq.n}. ${sq.title.padEnd(16)} ${S.stamps[sq.id] || '-'}   losses: ${S.losses[sq.id] || 0}`).join('\n');
  const code = exportCode();
  const scr = h('section', { class: 'screen admin', 'aria-label': 'Settings for Matt' },
    h('header', { class: 'pbar' }, button('\u2039 Back to the board', () => { history.replaceState(null, '', location.pathname + (params.has('debug') ? '?debug=1' : '')); board(0); }, 'back'), h('div', { class: 'ptitle' }, h('span', { text: 'Matt\u2019s screen' }))),
    h('div', { class: 'admin-body' },
      h('p', { text: `Game version ${VERSION}, save version ${SAVE_VERSION}. Started ${new Date(S.started).toLocaleString()}.` }),
      h('h3', { text: 'Squares' }), pre(stamps),
      h('h3', { text: 'Loss log (Tux knocked it off)' }), pre(losses),
      h('h3', { text: 'Error log' }), pre(errors),
      h('h3', { text: 'Save code (copy it somewhere safe)' }), h('pre', { class: 'admin-pre code', text: code }),
      h('div', { class: 'admin-buttons' },
        button('Copy save code', () => { navigator.clipboard && navigator.clipboard.writeText(code).then(() => alert('Copied.'), () => alert('Could not copy. Select the text instead.')); }),
        button('Restore from a save code', () => { const c = prompt('Paste the save code:'); if (!c) return; try { importCode(c); alert('Restored.'); admin(); } catch (e) { alert('That code did not work: ' + e.message); } }),
        button('Clear the error log', () => { S.errors = []; save(); admin(); }, 'quiet'),
        button('Reset everything', () => { if (confirm('Erase all of her progress and start over? This cannot be undone.')) { reset(); admin(); } }, 'danger'))));
  root.append(scr);
}

// ---------- debug hooks (?debug=1)
if (params.has('debug')) {
  window.__trip = {
    get state() { return state(); },
    position,
    // jump so that squares 1..n-1 are solved, and open square n (n = 9 shows the board after the stop)
    goto(n, open = true) {
      const S = state();
      for (const sq of STOP1.squares) { if (sq.n < n) { S.stamps[sq.id] ||= 'gold'; S.tray[sq.id] = S.tray[sq.id] || (sq.type === 'riddle' || sq.type === 'jumble' ? sq.answer[sq.circle] : sq.type === 'mini' || sq.type === 'big' ? sq.grid[sq.circle[0]][sq.circle[1]] : sq.letter); } else { delete S.stamps[sq.id]; delete S.puzzles[sq.id]; delete S.tray[sq.id]; } }
      if (n <= 7) delete S.chutes[STOP1.chute.id];
      S.seen.intro = 1; save();
      if (open && n <= 8) openSquare(STOP1.squares[n - 1], false); else board(0);
    },
    solve() { const c = currentPuzzle(); if (c && c.mod.solve) return c.mod.solve(); },
    current: () => currentPuzzle(),
    board: () => board(0), tray, postcard, fridge, ticket, admin,
  };
}

if (params.has('admin')) admin(); else board(0);
