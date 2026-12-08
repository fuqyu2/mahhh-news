# Mitzy's Dash Home, the high-end build (`/dash-next/`)

A new renderer for the same game. The rules (`../dash/*.js`, `../fur`, `../chase`) are copied in untouched by `tools/sync-engine.mjs`; this project only decides how the walk is drawn.

- **Stack:** Three.js `WebGPURenderer` (`three/webgpu`, falls back to WebGL2 by itself), every material and effect in TSL, post-processing on `RenderPipeline`, Vite.
- **Run:** `npm i`, then `npm run dev`. **Build:** `npm run build` writes the site folder `../dash-next/`. **Detail models:** `npm run assets`.
- **URL switches:** `?webgl` forces the fallback, `?tier=0..3` pins a quality tier, `?nosw` skips the service worker, `?save=name` uses a separate save slot.

| Folder | What lives there |
|---|---|
| `index.html` | First paint: the inline snow shader and the title, before any library arrives |
| `src/main.js` | The order things happen in: least-needed-to-walk first, everything else while she walks |
| `src/core/` | `stage.js` renderer, camera, sun and shadows; `quality.js` the four tiers and the frame-rate governor |
| `src/game/` | `engine.js` loads the game's rules; `session.js` saves, one-finger controls, lessons |
| `src/world/` | `atmosphere.js` one set of light and air numbers everything reads; `materials.js`; `street.js` street pieces and moving things; `sky.js` dome and snowfall |
| `src/cat/mitzy.js` | Her fur (instanced shells), eyes, crown and nose in TSL |
| `src/post/pipeline.js` | GTAO, depth of field, bloom, the film response, the snow veil used for transitions |
| `src/assets/progressive.js` | The streaming detail manager: three levels of detail, dissolved in by screen size |
| `public/sw.js` | Service worker: cache-first for versioned files, stale-while-revalidate for the rest |
| `tools/` | `sync-engine.mjs`, `build-assets.mjs` (authors the trees, writes LODs with meshopt compression) |

Needle's `gltf-build-pipeline` needs a Needle Cloud sign-in (`NEEDLE_CLOUD_TOKEN`). With it set, `npm run assets` also writes Needle progressive files and the loader reads them through `@needle-tools/gltf-progressive`; without it, the three plain LOD files are used.
