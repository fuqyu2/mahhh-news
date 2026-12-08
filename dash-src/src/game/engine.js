// The game's rules, loaded as they are: the walk's own rules from ../../rules, and Mitzy's body and fur from the site's
// shared /fur and /chase folders (the fur and chase pages use those same files), all bundled straight from where they live.
// They are plain scripts that hang their classes on a root object, so they are run against one here.
import fur from '../../../fur/fur.js?raw';
import rig from '../../../fur/rig.js?raw';
import poses from '../../../fur/poses.js?raw';
import throne from '../../../fur/throne.js?raw';
import mitzy from '../../../fur/mitzy.js?raw';
import cat from '../../../chase/cat.js?raw';
import sky from '../../rules/sky.js?raw';
import route from '../../rules/route.js?raw';
import street from '../../rules/street.js?raw';
import library from '../../rules/library.js?raw';
import trouble from '../../rules/trouble.js?raw';
import friends from '../../rules/friends.js?raw';
import game from '../../rules/game.js?raw';
import map from '../../rules/map.js?raw';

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
