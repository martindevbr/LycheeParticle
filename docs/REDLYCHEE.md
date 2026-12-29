# LycheeParticle on the engine RedLychee

State of stage 2 (engine 0.2, not published yet). With `?gpu` in the address the engine draws the whole page through
WebGPU, and shows the same as the page without it. WebGL2 (`web/gl.js`) stays the default, and is what a browser
without WebGPU gets, also with `?gpu`.

```
lychee get --accept               fetches the engine (lychee.mod: from ../frameworks/redlychee-v0.2 until 0.2.0 is published)
lychee run build.lych red serve   http://localhost:8080/?gpu&scene=recife
lychee run tools/same.lych 400    a number for each world: equal before and after a change that should alter nothing
```

## Part by part

| part of the game | from the engine | gain | risk, and what is weaker |
|---|---|---|---|
| angles, smooth steps (`phys/solid`, `phys/bodies`, `life/frame`, `microbes`, `burrow`, `scene/land`, `cliffs`) | **done**: `math/scalar` | 5 helpers and their loops gone; speed the same | none found: all 34 worlds equal after 2500 ticks |
| picture of the world (`web/gl.js`) | **done** with `?gpu`: `gpu/graph`, `gpu/page` | the first visit has its full picture in 4 s and not in 20; passes and textures by name | a pass has to be added in two places while both are kept; slower on the card, by a quarter or more (below) |
| light that spreads, fog, colours (`web/light.js`, `glow.js`) | the graph runs them, the shaders are the game's | shared by both pages | the engine's own bloom is only bloom: do not take it for the light of the game |
| animals, plants, objects (`web/overlay.js`, `plants.js`, ...) | their canvas is a texture (`graph_picture`) | | painted by the game, better than what the engine draws for 2D |
| pointer, keys, camera (`web/input.js`) | no: `input: false` | | tools, touch with two fingers and panels are the game's |
| panels and texts (`web/panels.js`) | no | | HTML with real buttons is better for people and for screen readers |
| sound | `kit` and the page of the engine | the game has none today | a new feature, not a conversion |
| dice (`rnd`) and noise by hash | could be `math/dice`, `math/noise` | about 30 lines | no: every world, seed and saved game would change |
| rigid bodies (`phys/solid`, `bodies`, `slab`) | `phys2` only with what `red/lacks/bodies.lych` shows | perhaps 1000 lines | no for now: ours touch the cells directly, float, burn, carry current and ropes; `phys2` knows only its own cells |
| cells (`src/core`, `phys/move`) | no | | `cells2` has about 30 kinds and no chemistry; ours is the richer one |
| chemistry, life, scenes, weather, save | no | | this is the game |

## How it works, `red/`

- `stage.js` has the calls of `web/gl.js` (`upload`, `draw`, `boom`, ...), so `app.js` and all the rest do not know which
  one draws. It says in each picture which lists of passes run, and fills in their numbers.
- `red.lych` is the program of the engine: 24 textures, the passes in their order, the pictures of the page as textures.
- `wgsl.js` translates the shaders of `web/` from GLSL while the page opens (40 ms). There is one source: an effect that is
  added there is on both pages. It stops with a clear message at what it does not know. `stage.js` changes three places
  by text and stops too when they are gone.
- `web/lay.js` is what both renderers work out from the cells: depth, stirred water, ground, hollows, light of the sky,
  clouds that glide, weights on plants. It was a part of `gl.js`.
- A new pass or uniform goes into `gl.js`, and into `red.lych` (pass) and `stage.js` (number). A number that is missing
  is an error with its name.

## Compared

By eye, side by side, same seed, place and hour: `floresta`, `recife`, `vulcao`, `savana` by day, `floresta` and `vulcao` at
night, storm, winter, `laboratorio`, a view of the temperature, an explosion, a world that grew, the grades for slow
machines at rest and in motion, a change of the window. The means of the colours differ by less than 1 of 255. The
photo button gives a picture of the same size; only one point of it was compared. What differs from point to point is time: waves, rays and animals.

Measured on one PC (RTX 3060, hidden Edge), one page after the other, both drawing the same:

| | WebGL2 | WebGPU |
|---|---|---|
| ms per picture, 1366 x 768: `floresta` / `recife` / `vulcao` / `savana` | 1.8 / 1.5 / 1.6 / 1.5 to 1.9 | 2.4 or 4.3 / 1.9 / 2.0 / 2.0 |
| the same, 1920 x 1080 (once, other programs on the card) | 3.4 / 2.6 / 2.9 / 2.6 | 4.9 / 7.1 / 3.4 / 3.4 |
| work of the main thread for a picture | 0.03 to 0.06 ms | 0.2 ms |
| first visit, simple picture | 2.6 to 3.0 s | 2.1 to 2.3 s |
| first visit, full picture | 18 to 21 s | 3.4 to 4.2 s |
| later visits, full picture | 0.4 to 0.5 s | 0.5 to 0.8 s |

The time of the card goes into the shader of the world (1.5 of 2.1 ms). `floresta` takes
2.4 ms in some runs and 4.3 in others, with the same build; why is not known. Two causes were tried and explain neither
this nor the slower card: the checks of WebGPU at the edges of textures (about 3 %) and the sampler of the repeated tiles.

## What is missing before it can be the page for browsers that have WebGPU

1. Engine 0.2.0 published, and `lychee.mod` set to it: until then the build on GitHub cannot fetch it.
2. Other cards and systems: AMD, Intel, Mac, phones, Firefox and Safari. Nothing of that was tried.
3. `node red/check.mjs` (translates all shaders, needs no card) as a step on GitHub, so that a change in `web/` cannot
   break `?gpu` unseen. It does not compile the WGSL.
4. A choice in `app.js`: WebGPU by default, WebGL2 by `?gl` and where WebGPU fails after its start (today a failure then
   shows the message with "Recarregar").
5. The slower picture on the card: find the cause, and try it on a slow card.

Dice, noise, cells and bodies stay as they are.
