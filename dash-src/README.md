# Mitzy's Dash Home: the source

One source tree for the game. The build goes to `../dash/`, which is what happybirthdaymahhh.com/dash/ serves.

## Layout

- `rules/`: the game itself. Route, streets, sky and weather, library rooms, trouble, friends, the game loop and the map. Plain scripts that hang their objects on a root, so the same files run in the browser and in node (the audit).
- `src/`: the drawing. Three.js WebGPU renderer (WebGL2 fallback), TSL materials, post.
  - `src/game/engine.js` loads the rules (and `../fur`, `../chase` shared with the other pages) through `?raw` and runs them against one root.
  - `src/game/session.js`: save, lessons, legs.
  - `src/world/`: sky, air, street, materials, signs.
  - `src/cat/`: Mitzy's fur (`mitzy.js`) and the packed mesh loader (`pack.js`).
  - `src/post/pipeline.js`: bloom, colour grade, vignette, grain, the snow veil.
  - `src/ui/`: words on screen and the map.
- `public/sw.js`: the service worker (cache `mitzy-dash-v3`; it clears every older `mitzy-dash-*` cache).
- `tools/`
  - `assets.mjs`: runs before every dev and build. Copies Mitzy and the coats from `../fur`, packs her mesh into `mitzy.pack` (786 KB to 235 KB, decoded in the browser, falls back to `mitzy.bin`), and stamps a content hash used as `?v=` on every asset.
  - `audit.cjs`: plays every leg at 60 and 120 fps and fails on a hold-up over 3 s or leaving the road.
  - `build-assets.mjs`: rebuilds the streamed detail trees in `public/detail/`.

Shared with other pages, outside this folder: `../fur/` (Mitzy's mesh, rig, poses, coats) and `../chase/cat.js`.

## Commands

```
npm install
npm run dev      # local server
npm run build    # writes ../dash/
npm run audit    # motion check over every leg
```

Commit `../dash/` with the source; pushing branch `site` deploys it.

## Other paths

- `/dash-classic/`: the old WebGL renderer (dash 8), frozen as a backup. Its own save slot, copied once from the main save.
- `/dash-next/`: redirects to `/dash/` and removes its old service worker.

## URL switches

- `?webgl`: force the WebGL2 fallback.
- `?tier=0..n`: pin a quality tier.
- `?nosw`: skip the service worker.
- `?save=name`: use another save slot (default `mitzy-dash-1`).
- `?nocat`, `?nosnow`, `?nopost`: debugging.

## Next

Part E (leg 4 and the ride home) goes in `rules/` and `src/` like the rest.
