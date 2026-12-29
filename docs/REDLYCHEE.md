# LycheeParticle on the engine RedLychee

State of stage 5 (engine 0.2.0). The engine draws the whole page through WebGPU where the
browser has it. `?gl` in the address keeps to WebGL2 (`web/gl.js`), which shows the same and is what a browser without
WebGPU gets. When WebGPU stops while the world runs, WebGL2 takes over and the world goes on.

```
lychee get                        fetches the engine, once
lychee run build.lych red serve   http://localhost:8080/?scene=recife, and with &gl for WebGL2
lychee run tools/same.lych 400    a number for each world: equal before and after a change that should alter nothing
```

## Part by part

| part of the game | from the engine | gain | risk, and what is weaker |
|---|---|---|---|
| angles, smooth steps (`phys/solid`, `phys/bodies`, `life/frame`, `microbes`, `burrow`, `scene/land`, `cliffs`) | **done**: `math/scalar` | 5 helpers and their loops gone; speed the same | none found: all 34 worlds equal after 2500 ticks |
| picture of the world (`web/gl.js`) | **done**: `gpu/graph`, `gpu/page` | the first visit has its full picture in 3.3 s and not in 25; passes and textures by name | a pass has to be added in two places while both are kept; about 0.25 ms more for a picture on the card (below) |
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
- `red.lych` is the program of the engine: 25 textures, the passes in their order, the pictures of the page as textures.
- `wgsl.js` translates the shaders of `web/` from GLSL while the page opens (40 ms). There is one source: an effect that is
  added there is on both pages. It stops with a clear message at what it does not know. `stage.js` changes four places
  by text and stops too when they are gone.
- `web/lay.js` is what both renderers work out from the cells: depth, stirred water, ground, hollows, light of the sky,
  clouds that glide, weights on plants. It was a part of `gl.js`.
- `wgsl.js` also writes what the card would do by itself for WebGL: browsers compile WGSL under strict rules for numbers,
  so `a * b + c` becomes `fma`, a division by a number or a uniform a product, `clamp(x, 0.0, 1.0)` `saturate`, and
  `uGo` a plain 1, so that loops end where the browser can see it and get no guard. Nothing of this is asked of the GLSL.
- The softened canvas of animals, for near things, is a texture of its own (`uSoft`, pass `soften`), made only when the zoom needs it.
- In the endless world `lay.slide` moves what is kept in window cells, `lay.sky` places the sky, `lay.look` says which cells are seen.
- When the device is lost, a call to WebGPU is wrong or `stage.js` fails, `gpuFailed` in `app.js` puts a new canvas in
  place and WebGL2 draws the last state of the world. The worker never notices. It needs the time of a first visit of WebGL2
  to have its full picture, with the simple one until then.
- WebGL2 also draws from the start when there is no adapter or only one that the processor plays, when it does not answer within 5 s,
  when the device is refused, a file of `red/` is missing or the engine has not begun after 10 s. It takes over later when a shader or a
  texture is refused, when nothing can be shown after 8 s in view, and when the canvas stays one single colour: `check` in
  `stage.js` looks at the first simple and at the first full pictures.
- A new pass or uniform goes into `gl.js`, and into `red.lych` (pass) and `stage.js` (number). A number that is missing
  is an error with its name in the console, and WebGL2 draws.

## Compared

Both renderers in one page, fed with the same frames, the WebGL2 one with the files of the live page. Mean difference of
a colour (0 to 255) between the two canvases, and points that differ by more than 24:

| | mean | points |
|---|---|---|
| `floresta`, `recife`, `vulcao`, `savana`, `taiga`, `deserto`, `caatinga`, `pantano` at zoom 7, 16, 34 and 62, at 1366 x 768 and 1920 x 1080 | 0.42 at most | 0.01 % at most |
| rain, snow, fire, an explosion, the same zooms and sizes | 0.22 at most | 0.03 % at most |
| Sobreviver, seed 77: day, night, torches, the first picture after a slide, under the earth | 0.01 at most | 0.00 % |

The device lost while a person walks in Sobreviver: WebGL2 goes on with the same person, bag and world, slides go on too.

Measured on one PC (RTX 3060, hidden Edge), WebGL2 and WebGPU in turns:

| | WebGL2 | WebGPU |
|---|---|---|
| ms per picture, 1366 x 768: `floresta` / `recife` / `vulcao` / `savana` | 2.09 / 1.78 / 1.91 / 1.85 | 2.30 / 1.96 / 2.04 / 1.99 |
| Sobreviver, the same moment: day / night / from near | 2.25 / 2.25 / 2.54 | 2.49 / 2.38 / 2.57 |
| 1920 x 1080, the four scenes (stage 3) | 3.54 / 2.95 / 3.17 / 2.96 | 3.73 / 3.18 / 3.31 / 3.21 |
| first visit, simple picture | 2.9 to 4.2 s | 2.3 to 2.8 s |
| first visit, full picture | 24 to 26 s | 3.2 to 3.4 s |
| later visits, full picture | 0.4 to 0.6 s | 0.5 to 0.6 s |

Runs of 200 pictures without a pause. Pass by pass WebGPU is not slower. What is left is the canvas of animals and
plants: the browser paints it with D3D11, WebGPU is D3D12, and handing it over takes about 0.25 ms of each picture at any
size. No format or size changed that.

## Not known yet

1. Other cards and systems: AMD, Intel, Mac, phones, Firefox and Safari. Nothing of that was tried.
2. A test of the WGSL itself: `node red/check.mjs` runs on GitHub and translates all shaders, but compiles none.
3. Weak cards: the 0.25 ms may be more there.

Dice, noise, cells and bodies stay as they are.
