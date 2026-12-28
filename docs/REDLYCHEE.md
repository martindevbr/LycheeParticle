# LycheeParticle on the engine RedLychee

State of stage 1 (engine 0.1.0). The page in `web/` is still the game; nothing of it was taken away.

```
lychee get                        fetches the engine once (lychee.mod, lychee.lock)
lychee run build.lych red         builds dist/ and dist/red/, the trial
lychee run build.lych red serve   http://localhost:8080/red/?scene=recife
lychee run tools/same.lych 400    a number for each world: equal before and after a change that should alter nothing
```

## Part by part

| part of the game | from the engine | gain | risk, and what is weaker |
|---|---|---|---|
| angles, smooth steps (`phys/solid`, `phys/bodies`, `life/frame`, `microbes`, `burrow`, `scene/land`, `cliffs`) | **done**: `math/scalar` | 5 helpers and their loops gone; speed the same | none found: all 34 worlds equal after 2500 ticks |
| picture of the world (`web/gl.js`, `shaders.js`) | **trial**: `gpu/graph`, `gpu/page`, bloom of `draw/flat`, `core/input` | less time for a picture, far less for the shaders on a first visit (below) | effects still to be moved; shaders stay the game's own |
| light that spreads, fog (`web/light.js`, `glow.js`) | the graph can run them; the engine has no light in the plane | compute shaders instead of drawing into textures | the engine's bloom is only bloom: do not take it for the light of the game |
| animals, plants, objects (`web/overlay.js`, `plants.js`, ...) | nothing until lack 2 is there | | painted by the game, better than what the engine draws for 2D |
| pointer, keys, camera (`web/input.js`) | `core/input` can carry the camera (trial) | small | tools, touch with two fingers and panels are the game's; the engine turns the left part of a touch screen into a stick |
| panels and texts (`web/panels.js`) | no | | HTML with real buttons is better for people and for screen readers |
| sound | `kit` and the page of the engine | the game has none today | a new feature, not a conversion |
| dice (`rnd`) and noise by hash | could be `math/dice`, `math/noise` | about 30 lines | no: every world, seed and saved game would change |
| rigid bodies (`phys/solid`, `bodies`, `slab`) | `phys2` only with lack 6 | perhaps 1000 lines | no for now: ours touch the cells directly, float, burn, carry current and ropes; `phys2` knows only its own cells |
| cells (`src/core`, `phys/move`) | no | | `cells2` has about 30 kinds and no chemistry; ours is the richer one |
| chemistry, life, scenes, weather, save | no | | this is the game |

## The trial, `red/`

`red.lych` is a program of the engine: camera, plan of the passes, bloom. `lay.lych` finds depth, ground, water line,
hollows and the light of the sky from the cells (tested). `shaders/cell_*.wgsl` are the shaders of the page in WGSL.
`feed.js` runs the present `sim.wasm` in the present `worker.js` and hands over its buffers. Without WebGPU, or without
a card for it, `feed.js` goes to the present page with the same address options.

It has: sky, sun, moon, stars, clouds, far land, reef walls, water with nets of light, stone, earth, grains, glass,
leaves, smoke, fire, shadows of the sun, lamps by chunk, bloom, large dots, pan and zoom, change of scene.

It has not: animals and every plant, trunk, coral and object that `web/` paints; light that spreads, fog, shafts of
light under water, mirror of the land in water, foam and drops, melt and glowing metal, the ten forms of leaves,
pockets under the ground, the colour grade of each scene, tools and panels, fewer effects on slow cards.

Measured on one PC (RTX 3060, hidden Edge, no limit of pictures per second, same scene, seed and view). The trial
draws **less** than the page, so the first two rows are a promise and not yet a result:

| | page, WebGL2 | trial, WebGPU |
|---|---|---|
| ms per picture, 1366 x 768, `floresta` / `recife` | 3.3 to 4.4 / 3.2 | 0.5 to 1.2 / 0.7 to 1.2 |
| ms per picture, 1920 x 1080 | 6.0 to 6.8 / 5.0 | 0.8 / 0.7 |
| first visit, first picture | 1.8 to 3.5 s (a simple one) | 3.8 to 4.7 s (the full one, no cache at all) |
| first visit, full picture | 18 to 41 s | the same 3.8 to 4.7 s |
| second visit, full picture | 1.0 to 2.0 s | 0.6 s |

Another program used the processor during all of this: the ranges are from that. In the trial the work on the main
thread is 0.1 ms for a picture and 2.8 ms for each new state of the cells, most of it the search for depth and sky.

## What the engine needs, by worth

Each has a small program in `red/lacks/`.

1. **Files and functions of the game's own page** (`own.lych`). `make_game` writes a fixed `index.html`, and the list
   of what a program may call is fixed too: the program compiles and does not start. `feed.js` works round it by
   catching the object `LYCHEE`. Wanted: `page.js` and `index.html` beside the game, `redlychee.imports`, and a word of
   the game when there is no WebGPU. Without it the panels, the worker and the present page cannot live with the engine.
2. **A picture as a texture** (`image.lych`). All animals and plants are painted into canvases. Only letters reach the
   card today. Wanted: `page_picture(texture, x, y, name)`.
3. **Smaller copies of a texture** (`mips.lych`). 31 of the 51 passes of the trial only do this. Wanted: made by the
   graph after level 0 is written.
4. **Bytes** (`bytes.lych`). Only 64-bit numbers can be sent. 153600 cells cost about 0.7 ms and twice the memory; the
   largest worlds are many times that. Wanted: `gpu_write_bytes`, and mail with bytes from the page.
5. **Times of passes that run on request** (`times.lych`). Exactly the passes for new cells are not timed.
6. **Bodies among foreign cells** (`bodies.lych`). Wanted: a join that asks the game what is solid.
7. **A first picture before all shaders are ready.** `ready` comes once, for all. The page shows a simple picture while
   the card works; for this the graph must say which list is ready. No program: the trial shows it, dark for 4 s.

Light that spreads in the plane, as in `web/glow.js`, would be good for other games too; this one brings its own.

## Stage 2, a proposal

1. Engine 0.2: lacks 1, 2, 3 and 5. Small things, and the first two decide everything else.
2. The canvases of animals and plants as textures over the world: then the trial shows the whole game.
3. The effects that are missing, one by one, each compared with the page by picture: light that spreads and fog
   first, then water, melt, leaves, the colour grade. Then measure again, now with equal pictures.
4. The panels and tools of `web/` over the canvas of the engine, unchanged; the simple first picture (lack 7).
5. Browsers with WebGPU get it as the main page only when pictures and tests are equal and phones have been tried.
   The WebGL2 page stays for the others, so both are kept for a time: that is the price.

Dice, noise, cells and bodies stay as they are.
