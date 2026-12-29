# LycheeParticle on the engine RedLychee

State of stage 3 (engine 0.2, not published yet). With `?gpu` in the address the engine draws the whole page through
WebGPU, and shows the same as the page without it. WebGL2 (`web/gl.js`) stays the default, and is what a browser
without WebGPU gets, also with `?gpu`. When WebGPU stops while the world runs, WebGL2 takes over and the world goes on.

```
lychee get --accept               fetches the engine (lychee.mod: from ../frameworks/redlychee-v0.2 until 0.2.0 is published)
lychee run build.lych red serve   http://localhost:8080/?gpu&scene=recife
lychee run tools/same.lych 400    a number for each world: equal before and after a change that should alter nothing
```

## Part by part

| part of the game | from the engine | gain | risk, and what is weaker |
|---|---|---|---|
| angles, smooth steps (`phys/solid`, `phys/bodies`, `life/frame`, `microbes`, `burrow`, `scene/land`, `cliffs`) | **done**: `math/scalar` | 5 helpers and their loops gone; speed the same | none found: all 34 worlds equal after 2500 ticks |
| picture of the world (`web/gl.js`) | **done** with `?gpu`: `gpu/graph`, `gpu/page` | the first visit has its full picture in 4 s and not in 20; passes and textures by name | a pass has to be added in two places while both are kept; about 0.25 ms more for a picture on the card (below) |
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
- `wgsl.js` also writes what the card would do by itself for WebGL: browsers compile WGSL under strict rules for numbers,
  so `a * b + c` becomes `fma`, a division by a number or a uniform a product, `clamp(x, 0.0, 1.0)` `saturate`, and
  `uGo` a plain 1, so that loops end where the browser can see it and get no guard. Nothing of this is asked of the GLSL.
- When the device is lost, a call to WebGPU is wrong or `stage.js` fails, `gpuFailed` in `app.js` puts a new canvas in
  place and WebGL2 draws the last state of the world. The worker never notices. It needs the time of a first visit of WebGL2
  to have its full picture, with the simple one until then.
- A new pass or uniform goes into `gl.js`, and into `red.lych` (pass) and `stage.js` (number). A number that is missing
  is an error with its name in the console, and WebGL2 draws.

## Compared

By eye, side by side, same seed, place and hour: `floresta`, `recife`, `vulcao`, `savana` by day, `floresta` and `vulcao` at
night, storm, winter, `laboratorio`, a view of the temperature, an explosion, a world that grew, the grades for slow
machines at rest and in motion, a change of the window. The means of the colours differ by less than 1 of 255. The
photo button gives a picture of the same size; only one point of it was compared. What differs from point to point is time: waves, rays and animals.

Measured on one PC (RTX 3060, hidden Edge), one page after the other, both drawing the same:

| | WebGL2 | WebGPU |
|---|---|---|
| ms per picture, 1366 x 768: `floresta` / `recife` / `vulcao` / `savana` | 1.96 / 1.62 / 1.71 / 1.66 | 2.17 / 1.84 / 1.93 / 2.24 |
| the same, 1920 x 1080 | 3.54 / 2.95 / 3.17 / 2.96 | 3.73 / 3.18 / 3.31 / 3.21 |
| shader of the world, 1366 x 768, `floresta` / `recife` | 1.13 / 0.80 | 1.10 / 0.79 (before `fma` and the rest: 1.43 / 0.92) |
| all other passes together, `floresta` | 0.55 | 0.53 |
| work of the main thread for a picture | 0.03 to 0.06 ms | 0.2 ms |
| first visit, simple picture | 2.6 to 3.0 s | 2.1 to 2.3 s |
| first visit, full picture | 18 to 21 s (40 s on a busy PC) | 3.4 to 4.2 s |
| later visits, full picture | 0.4 to 0.5 s | 0.5 to 0.8 s |

The middle of a run of 200 pictures without a pause, the best of three runs (WebGPU at 1920 x 1080: of two), in turns, the card at 1950 MHz; other
programs used the PC. Pass by pass WebGPU is not slower any more. What is left is the canvas of animals and plants: the
browser paints it with D3D11, WebGPU is D3D12, and handing it over takes about 0.25 ms of each picture at any size. No format or
size changed that. Older numbers of this page (4.3 ms) came from reading the canvas back after every 20 pictures, which is
dear with WebGPU, and from other programs on the card.

## What is missing before it can be the page for browsers that have WebGPU

1. Engine 0.2.0 published, and `lychee.mod` set to it: until then the build on GitHub cannot fetch it.
2. Other cards and systems: AMD, Intel, Mac, phones, Firefox and Safari. Nothing of that was tried.
3. A test of the WGSL itself: `node red/check.mjs` runs on GitHub and translates all shaders, but compiles none.
4. Weak cards: the 0.25 ms may be more there.

Dice, noise, cells and bodies stay as they are.
