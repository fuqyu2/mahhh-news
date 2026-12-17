// Save and load. One localStorage key, with a version, and everything about a puzzle keyed by its id.
const KEY = 'kikiTrip';
export const SAVE_VERSION = 1;

function fresh() {
  return {
    v: SAVE_VERSION,
    started: Date.now(),
    stamps: {},        // puzzle id -> 'gold' | 'navy'
    puzzles: {},       // puzzle id -> in-progress state (including the dish)
    losses: {},        // puzzle id -> how many times Tux knocked it off the table
    seen: {},          // one-time things: 'rule', 'firstLoss', 'intro', 'type:riddle', ...
    tray: {},          // puzzle id -> letter dropped into the stop's tray
    tickets: [],       // { id, prize, scratched }
    wardrobe: [],      // outfit item ids Mitzy has won
    wearing: null,     // the outfit item Mitzy has on
    postcards: [],     // stop ids
    chutes: {},        // chute id -> true once the gag has played
    muted: false,
    lossLog: [],       // { id, at, n }
    errors: [],        // { at, msg }
  };
}

let S = null;
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { }
  let s = null;
  try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
  S = migrate(s);
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { }
  return S;
}
function migrate(s) {
  if (!s || typeof s !== 'object' || !s.v) return fresh();
  const f = fresh();
  for (const k in f) if (s[k] === undefined) s[k] = f[k];
  s.v = SAVE_VERSION;
  return s;
}
export const state = () => S;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}
export function reset() { S = fresh(); save(); return S; }

export function logError(msg) {
  if (!S) return;
  S.errors.push({ at: new Date().toISOString(), msg: String(msg).slice(0, 400) });
  if (S.errors.length > 40) S.errors.splice(0, S.errors.length - 40);
  save();
}
export function logLoss(id) {
  S.losses[id] = (S.losses[id] || 0) + 1;
  S.lossLog.push({ id, at: new Date().toISOString(), n: S.losses[id] });
  if (S.lossLog.length > 200) S.lossLog.splice(0, S.lossLog.length - 200);
  save();
}
// A save code Matt can copy as a backup: the whole save, base64.
export function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
export function importCode(code) {
  const s = JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
  if (!s || !s.v) throw new Error('Not a save code');
  S = migrate(s); save(); return S;
}
