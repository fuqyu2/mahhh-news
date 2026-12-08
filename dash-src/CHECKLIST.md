# Mitzy's Dash Home: what Matt asked for, checked before every build

Each line is checked against the built code and a live run before a push. A line Matt asked removed stays on this list as "stays out".

## Standing rules (Matt)
- [x] Tested for iPhone (phone-size frame, touch controls). Matt tests on iPhone only.
- [x] No rendered images sent to Matt: live link and code only.
- [x] /dash-classic/ kept until Matt says delete.
- [x] Leg 7 ends at the real 51 Saunders St address; no made-up last leg. Address changes before any public GitHub publish.
- [x] No invented lines for Matt, Mom or Carlos. Mitzy lines only.
- [x] Saves kept (mitzy-dash-1), one source tree (site/dash-src builds to /dash/).

## Part E (Dec 7, "go on E")
- [x] Leg 4: Main St to 33 Balmoral St (route.js LEG4, finish 'house').
- [x] Legs 5 to 7: Haverhill St, Waverley Rd, Saunders St to 51 Saunders St (LEG5-7, finish 'home').
- [x] Dusk at Balmoral St with Christmas lights (sky.js HOURS leg 4 ends at sunset; street.js bulbs, xmas:2 at the house).
- [x] Night with lit windows at Mom's building (sky.js legs 6-7 after dark, atmosphere.js night; street.js homeBlock all windows lit).
- [x] Long open stretches: the run speeds up more (game.js SPRINT 8.8, open[] map).
- [x] Larger leaps on the sprint (game.js bounding leaps, chase/cat.js stride reach).
- [x] Snow sleds around town she can ride (trouble.js parkSled, CARS.sled; legs 4, 6, 7).
- [x] The missing parts imagined: the birthday VHS tape found at Balmoral, carried in her mouth, set down at home.
- [ ] People (Matt, Mom, Carlos) come later per the blueprint: not built.

## Queued after part E (Matt said go / all)
- [x] Look 1: sparkle reacts to the sun. Old camera-driven twinkle removed (stays out). Crystals flash only at the sun's mirror angle, lit by the sun light, so none in shadow (materials.js clearcoat).
- [x] Look 2: snow with depth: smooth wind swells and ripples (materials.js normal). No grid or pixel pattern (stays out).
- [ ] Look 3 to 10.
- [ ] Library rework from the real photos: Level 1 Circulation, Hall on Level 2, Children's Room on the Lower Level; imagined rear door, ramp, elevator.

## Checks run before each push
- [x] `node tools/audit.cjs 1..10`: all runs finish, no hold-up over 3 s, never off the road.
- [x] `npm run build` clean; live in Chrome with WebGPU, no console errors.
