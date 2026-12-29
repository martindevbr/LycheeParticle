# Working on LycheeParticle

A world of cells in Lychee, compiled to WebAssembly, and a page in plain JavaScript that draws it. Read this file, then only the file you need: each one starts with a comment that says what it is for.

```
lychee test FILE.lych          tests of that file and of what it imports (a second or two)
lychee run build.lych serve    builds dist/ and serves http://localhost:8080
lychee run tools/report.lych savana 2      populations, air and time per tick over 2 days
lychee run tools/snapshot.lych savana 300 out.ppm      a picture without the page
lychee run tools/stress.lych "water rain"      the time per tick of the hardest cases, all of them without a name
```

The engine RedLychee is a package (`lychee.mod`): `lychee get` fetches it once.

Language: `lychee spec` (short), `lychee spec full`, `lychee spec MODULE`.

## What to change where

| To ... | go to |
|---|---|
| add a plant, animal, microbe | one line in `src/data/plants.lych`, `animals.lych`, `microbes.lych` |
| add a material | one line in `src/data/materials.lych` (at the end), then `lychee run tools/ids.lych` |
| add a reaction between two materials | one line in `src/data/reactions.lych` |
| change the life of a flower, fruit or trap | `src/data/organs.lych`, a table of stages |
| bring back a large animal | move its line from `src/data/animals_large.txt` to `animals.lych` |
| add a component (pump, magnet, sensor ...) | `src/phys/gadgets.lych`; sources and logic in `src/phys/electric.lych` |
| change how the world is made larger | `src/extend.lych` |
| change what animals remember and learn | `src/life/memory.lych`; plans and interception in `plan.lych`, ways round obstacles in `route.lych` |
| change where eggs are laid | `src/life/nest.lych` |
| change how a kind of animal moves | its line in `src/data/gaits.lych`; the code is in `walk`, `fly`, `swim`, `burrow` and `limbs.lych` of `src/life/` |
| change boxes, ropes, machines | kinds in `src/data/bodies.lych`, `src/phys/bodies.lych`; contacts and joints in `solid.lych`; drawing in `web/things.js` |
| change instincts: hunger, sun and shade, rain, watch, buried seeds, beds of fish, fire; and mud, sand and ice under the feet | `src/life/needs.lych` |
| change what a stream carries away | `_scour`, `_carries` in `src/phys/move.lych` |
| change how water levels, leaks through plants | `_calm`, `_vessels`, `through_plants` in `src/phys/move.lych`; ground water in `weather.lych` |
| change clouds: their water, wind, shadow and rain | `src/phys/sky.lych`, what reacts inside them `src/phys/brew.lych`; drawn by `heaps()` in `web/shaders.js` |
| change the mode "Sobreviver" (contract: `docs/WILD.md`): how the person moves, lives and dies, events | `src/play/person.lych`; what is solid and how a body moves `self.lych`; mining, building, weapons `hand.lych`; bag, recipes, chests `craft.lych`; foes `foes.lych`; goals `goals.lych`; tested by `tests/wild_*_test.lych` |
| add an item, recipe, foe or what chests hold | one line in `src/data/items.lych`, `recipes.lych`, `foes.lych`, `loot.lych` |
| change the endless land: biomes, caves, buildings, secret places, keeping | `src/play/realm*.lych`, `src/data/biomes.lych`; tested by `tests/realm_test.lych` |
| change how that mode looks and is played on the page | `web/wild.js` (keys, order), `web/wild_*.js`, `web/wild.css` |
| change the first screen, its modes and the settings | `web/menu.js`, looks in `web/modes.css` |
| change how trees branch, thicken, prune or heal | `src/life/frame.lych` (the skeleton of nodes); all other plants grow by tips in `src/life/grow.lych` |
| change what falls when it loses its hold | `src/phys/fall.lych` finds it; `src/phys/slab.lych` moves it as a rigid body (weight, turning, friction, bounce, craters, breaking); trees in `src/life/topple.lych` |
| change how plants give under a weight | `src/life/press.lych`; leaves that part: `_part` in `src/phys/slab.lych`; branches: `limb_bears` in `src/phys/blast.lych`; on the page `weighed` in `web/plants.js` |
| change what a material is like (friction, bounce, ...) | options in `src/data/materials.lych`; what is left out follows from its kind: `_sheet` in `src/core/mats.lych` |
| change the crater, lava lake and bursts | `src/phys/volcano.lych` |
| change the meteor | `src/phys/meteor.lych` |
| change falling leaves, mist | `web/ambient.js`; light shafts: `web/light.js`; trunks and bark: `web/trunks.js`, `bark.js` |
| change falling leaves, petals, seeds and fruit | `src/life/drift.lych`; who sheds and when is in `src/life/plants.lych` |
| tell the page which plant a cell belongs to | `src/view/owners.lych` |
| change spider webs | `src/life/webs.lych` |
| change nests of bees, wasps and ants | `src/life/colony.lych` |
| change trunks, their feet on slopes, palms | `src/life/grow_wood.lych` |
| change digging and galleries | `src/life/gallery.lych` |
| keep plants from hanging in the air, floating leaves | `src/life/hold.lych` |
| change which animals come in from outside | `src/life/visit.lych` |
| add a landscape | one line in `src/data/scenes.lych` |
| add a built scene | a function in `src/scene/labs.lych` and its line in `data_labs` |
| change the blocks of the coral wall | `src/scene/cliffs.lych` |
| change the far land behind a scene (ruins, great trees, hills) | `web/distance.js`, drawn by `plane8` in `web/shaders.js` |
| change what a substance does to living things | `data_bio` in `src/life/bio.lych` |
| add a command of the page | `src/commands.lych`, `docs/PROTOCOL.md` |
| change colours or what the page gets | `src/view/render.lych`, `state.lych`, `probe.lych` |
| change how an acid thins out in water | `_dilute`, `_neutral`, `_weak` in `src/chem/react.lych` |
| change how animal portraits are painted | `web/portrait.js`; `studio.js` hands them to workers (`painter.js`) |
| change what the first visit shows while the card makes the full picture ready | `PLAIN` in `web/shaders.js`, `finished()` in `web/gl.js` |
| change how stirred water and drops look | `findChurn` in `web/lay.js`, the liquid part of `web/shaders.js`; drops: `web/spray.js` |
| work out something from the cells before they are drawn (depth, ground, hollows, clouds that glide) | `web/lay.js`, for both renderers |
| add or change a pass, a texture or a uniform | `web/gl.js`, and the same in `red/red.lych` (passes) and `red/stage.js` (numbers); the shaders are shared: `red/wgsl.js` translates them |
| draw the page with the engine RedLychee (WebGPU; `?gl` for WebGL2) | `red/`, `docs/REDLYCHEE.md` |
| see whether a change left all worlds as they were | `lychee run tools/same.lych 400` before and after |
| change light, fog, bloom, shadows of animals and things, or the film curve | `web/light.js` |
| see how each thing in the world is drawn and lit | `docs/LOOK.md` |
| change light that spreads, trails, exposure or colour grading | `web/glow.js` |
| change what is seen where things meet (splash, dust, sparks, squeezed balls) | `web/contact.js`; the swinging surface: `web/waves.js` |
| add an animal shape | `web/sprites.js`, `docs/PROTOCOL.md` |
| change how an animal pushes loose grains aside | `src/life/shove.lych` |
| change the drawn length of a species or its three ages | `web/lengths.js`; in the engine `stage`, `by_age` in `src/life/body.lych` |
| change where feet and tails go | `sole` in `web/reefshell.js`, `footing` and `chain` in `web/overlay.js`; footprints: `tread` in `web/contact.js` |
| change wind waves on water | `TRAINS` in `web/waves.js` |
| place, turn, tint and cache the animals | `web/overlay.js`; what they stand on: `web/stance.js`; whole-body actions (eat, drink, lay, sleep): `web/act.js` |
| paint fur, scales, light, eyes of land animals | `web/landkit.js`; of water animals: `web/fishkit.js`; grain of the skin: `web/grain.js` |
| change a bird | colours in `web/birdbook.js`, body and wings of its family in `web/birdbuild.js`, drawing in `web/birds.js`, hummingbird and owl in `web/birdmore.js` |
| change a fish | its page in `web/fishbook.js`, `fishbook2.js`, `fishbook3.js`; drawing in `web/fish.js`, eels and flat fish in `fishodd.js`, candiru in `fishslim.js`, deep sea in `fishdeep.js` |
| change another water animal | `web/reef*.js`: `reefjelly`, `reefhead` (octopus, squid), `reefshrimp`, `reefshell` (crabs), `reefsoft` and `reefnudi` (slugs, worms), `reefbed` (stars, urchins, shells); `web/swimmers.js` is their index |
| change another land animal | `web/mammals.js`, `bats.js`, `frogs.js` (and lizards), `bugs.js`, `hoppers.js`, `flies.js`, `moths.js`, `arachnids.js`, `soil.js` (worms, centipedes) |

## Parts

- `src/sim.lych`: the order of a tick. Start here.
- `src/core/`: `world.lych` has the state (all structs) and the basic operations; `mats.lych` the registry of materials; `ids.lych` is generated.
- `src/phys/`: movement, heat, chunks (sums of 4 × 4 cells), air, light, weather, electricity, nuclear, explosions, bodies.
- `src/chem/`: `react.lych` sends each contact to who handles it; `pairs.lych` computes the compound of any two elements; `elements.lych` water, acids, displacement, precipitation; `burn.lych` fire.
- `src/life/`: plants (`plants`, `grow`, `grow_special`, `organs`), animals (`animals`, `body`, `mind`, `feed`, `breed`, `walk`), `microbes`, `bio`.
- `src/page.lych`: the program for the browser. `web/`: the page.
- `tests/`: whole worlds. Each scene runs, random commands stop nothing, a saved world comes back, the control rods hold the reactor.

## Commits

Conventional Commits in English: `feat(life): ...`, `fix(phys): ...`, `perf(web): ...`, `test: ...`, `docs: ...`, `ci: ...`. One subject per commit, only the author's name, no co-author lines.

## Rules

- Data in `src/data/`, code elsewhere. Before writing an `if` for one species or one substance, look for a column.
- Inner loops (`move`, `heat`, `chunks`, `render`) see 300,000 cells per tick: plain numbers, no texts, no new lists.
- What acts on air, light, nutrients or poison works on chunks, not on cells.
- Ordered output is not needed, but the same seed must give the same world: chance comes only from `rnd(s)`.
- A cell of a living plant has `ax = place in World.plants + species * 4096`; when the cell is taken away the plant notices by itself.
- Commands and saved worlds come from outside: check every number (`tests/fuzz_test.lych`).
- Texts for the user are in Portuguese, code and comments in English.
