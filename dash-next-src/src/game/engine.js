// The game's rules: the same files the live game runs (see tools/sync-engine.mjs), loaded as they are.
// They are plain scripts that hang their classes on a root object, so they are run against one here.
import fur from '../../engine/fur/fur.js?raw';
import rig from '../../engine/fur/rig.js?raw';
import poses from '../../engine/fur/poses.js?raw';
import throne from '../../engine/fur/throne.js?raw';
import mitzy from '../../engine/fur/mitzy.js?raw';
import cat from '../../engine/chase/cat.js?raw';
import sky from '../../engine/dash/sky.js?raw';
import route from '../../engine/dash/route.js?raw';
import street from '../../engine/dash/street.js?raw';
import library from '../../engine/dash/library.js?raw';
import trouble from '../../engine/dash/trouble.js?raw';
import friends from '../../engine/dash/friends.js?raw';
import game from '../../engine/dash/game.js?raw';
import map from '../../engine/dash/map.js?raw';

const root = {};
for (const src of [fur, rig, poses, throne, mitzy, cat, sky, route, street, library, trouble, friends, game, map]) new Function(src).call(root);

export const { Fur, Rig, Poses, Throne, Cat, Sky, Route, Street, Dash, DashMap, DashLibrary } = root;
export const MitzyParts = root.Mitzy;
export const FLOOR = Street.FLOOR, CH = Street.CH;

/* Mitzy's parts that are not fur (crown, nose, eyes, whiskers) are built by the engine straight into GL buffers.
   Here the same builder runs against a recorder, so the new renderer gets the very same shapes as plain arrays. */
export function mitzyExtras(meta) {
  const keepProgram = Fur.program, keepBuffers = Fur.buffers;
  Fur.program = () => ({ L: {} });
  Fur.buffers = (gl, list, idx) => ({ list, idx });
  try { return new MitzyParts.Extras(null, meta); } finally { Fur.program = keepProgram; Fur.buffers = keepBuffers; }
}
