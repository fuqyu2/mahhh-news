# Mitzy's Dash Home: the look layer (merge notes)

Aesthetics only. No controls, physics, routing or game state are touched. Everything lives in two files beside the engine:

- `look.js`: wraps three things the engine already exposes, at call time, so it works whenever it loads:
  1. `Sky.at`: a richer palette (warmer, stronger sun; bluer shade; deeper winter sky; soft white distance haze; a warm horizon late in the day). Wind, snow, squall, cloud and every non-colour field pass through unchanged, so `game.js` and `tools/audit.js` see the same numbers.
  2. `Fur.LIGHT.color`: Mitzy's key light is 18% brighter and a little warmer, so her black coat reads against the snow (getter over the same object; `view.js` keeps setting it as before).
  3. `View.prototype.draw`: draws the frame into an offscreen buffer (colour + depth/stencil, so the bridge cut's stencil still works), then one finishing pass: colour grade (S-curve, split tone, saturation), soft bloom, far-distance softening from the depth buffer, sun glow on the lens, big soft snowflakes near the lens when it snows, edge smoothing (the offscreen buffer has no MSAA), vignette and fine grain. Returns the same `M` the original returns.
- `look.css`: restyles the existing ids only (`#card`, `#tip`, `#mapb`, `#map`, `#go`, `#back`, `#again`, `#ver`). Frosted cards, a paw on tips, a map icon on the Map button, a glossy red Start button, a snowy cream map screen.

## Merge (two lines in `dash/index.html`)

1. Copy `dash-look/look.js` and `dash-look/look.css` into `dash/`.
2. After the page's `<style>` block: `<link rel="stylesheet" href="look.css?v=1">`
3. After `<script src="view.js...">`: `<script src="look.js?v=1"></script>`

That's it. To stream it instead (instant start), load it after the first frame:
`var s=document.createElement('script'); s.src='look.js?v=1'; document.body.appendChild(s);` (the wrappers take effect on the next frame; the CSS can also be added late).

## Tiers and speed

- Starts in `lite` (one cheap full-screen pass: grade, vignette, near snow, edge smoothing). Steps up to `full` (adds a quarter-size blur chain for bloom and the soft distance) once the frame rate holds 52+ fps for about 3 seconds, and drops back if it falls under 40. The engine's own fur/resolution governor still runs as before.
- Kill switch: `DashLook.on=false` at runtime, or open the page with `?look=0`. Pin a tier: `DashLook.auto=false; DashLook.tier='full'`.
- Tune live: `DashLook.opt` (exposure, contrast, sat, warm, cool, bloom, bloomAt, dof, vignette, grain, flakes, sunGlow, fxaa, catLight).
- If WebGL refuses the offscreen buffer on a device, it switches itself off and the original drawing runs untouched.

## Preview

`dash-look/index.html` runs the live engine files from `../dash/` with this layer on top, a "New look: on/off" button for A/B, and its own save slot (`mitzy-dash-lookpreview`) so it never touches real progress.

No address, house number or exact spot appears in these files.
