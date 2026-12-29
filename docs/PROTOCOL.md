# Page and engine

The engine (`src/`, Lychee, WebAssembly) runs in a Web Worker (`web/worker.js`). The page (`web/`) sends lines of text and gets buffers. No other coupling: the page never knows how anything is simulated, the engine never knows how it is drawn.

## From the engine

`worker.js` posts `{type: "frame", w, h, cw, ch, pix, light, aux, microbes, info}` after each request, and `{type: "catalog", ...}` once, `{type: "save", text}` on demand, `{type: "error", text}` when the program ended.

- `pix`, Uint8, `w * h * 4`, top row first: R G B colour without light, A = `class << 5 | extra` with extra 0..31.

  | class | what | extra |
  |---|---|---|
  | 0 | air: the sky or the background shows; RGB undefined | 0 |
  | 1 | opaque solid | 1 loose grains (sand, salt, soil, metal powder), 5 pebbles (gravel), 2 rigid metal, 3 coral, 4 made in a workshop (straight edges), 8 to 15 laid by hands (straight edges, the page draws the joints): 8 boards, 9 dressed stones, 10 bricks, 11 poured concrete, 12 shingles, 13 upright beam, 14 plaster, 15 thatch; 0 the rest |
  | 2 | liquid, translucent | opacity |
  | 3 | gas or smoke, translucent | opacity |
  | 4 | gives light itself (fire, lava, plasma, lamp): not darkened, blooms | strength |
  | 5 | foliage: a solid that sways in the wind | height over the ground, at most 30; 31 is a flower or a fruit |
  | 6 | glass, ice, crystal: translucent solid with highlights | opacity |
  | 7 | raw colour of a view mode (temperature ...): no light, no effects | 0 |

  Water that falls fast and the surface where something fell in are foam: the engine whitens their RGB and raises the opacity (class 2, extra 15 to 28), so the page need not do anything. Waves are drawn by the engine too: near a wave the drawn surface stands up to 3 cells over or under the real one and comes back by itself, while the cells of the world stay where they are. Damp sand and earth come darker in RGB. The page may add sparkle to pale cells of class 2 with extra over 22.

- `light`, Uint8, `cw * ch * 4` (one texel per 4 × 4 cells; sample it with linear filtering): R how much sunlight arrives (0..255, without the hour of the day: multiply by `info.day`), G B A light of fire and lamps as red, green, blue (255 is 1.6).
- `aux`, same size: R vapour (clouds high up where it is over ~70), G radioactivity, B wind x (128 is none, 16 per cell and tick), A air pressure (128 is normal); in the endless world A is the back wall instead: low four bits the sort, high bits its marks (src/play/realm_sheet.lych).
- `microbes`, Uint8, 6 bytes each: species, state (1 infected by a virus, 2 to 14 stage of division, 16 joined, 32 eating, 48 holding on, 64 cyst), x low, x high, y low, y high; x is in 1/32 cell, y in 1/64.
- `owners`, Uint8 buffer to be read as little endian Uint16 (`page.send` kind 8); only there when plants have changed, looked at every 30 frames, so keep the last one and drop it when the size of the world changes. The first `w * h` entries say to which plant each cell belongs: its index + 1, 0 for none (also for a trunk that is falling). After them one entry for each plant: its place in `catalog.plants` + 1, 0 when it is dead.
- `info`, an object:

```
w, h (cells), tick, time (0 midnight .. 0.5 noon), day (daylight 0..1), season 0..3 (spring summer autumn winter),
moon (phase 0 new .. 0.5 full .. 1), weather 0 natural 1 clear 2 rain 3 snow 4 storm, wind, gravity, temp (base °C), sealed, clock, swing (how much the seasons matter here, 0..1)
animals  [[id, species, x, y, dir, size, state, sick, age01, act, vy, ground, load, mood, coat], ...]   x, y: middle; size: length in cells now;
         state 0 wander 1 eat 2 flee 3 mate 4 sleep 5 egg 6 drink; age01 < 0.15 is young, larva where the species has birth "m"
         act: 0 goes, 1 stands or sits still, 2 crouches before a jump, 3 in the air by its weight alone (jump, fall, leap of a fish),
         4 eats, 5 strikes at prey, 6 flies to its seat, 7 hovers, 8 courts, 9 broods or feeds its young,
         10 sings (throat of a frog, wings of a cricket), 11 hangs stuck in a web and struggles, 12 is inside its nest (do not draw it);
         vy: cells per tick, down is positive; ground: 1 when something holds its feet (wings folded, legs on the ground)
         load: 0, or for ants the number of the material they carry home in their jaws; for bees the flowers visited since the last time in the nest
webs     [[x0, y0, x1, y1, kind, age, hurt], ...]   from hold to hold; kind 0 orb, 1 tangle near the ground. The sheet is a disc round the middle
         with radius min(11, 0.42 * distance of the holds). age in ticks: until 600 it is being spun (up to 150 the first thread goes from x0, y0
         to x1, y1, then the spiral from the rim to the middle); hurt 0 whole .. 1 gone (holes)
nests    [[x, y, kind, species, stock], ...]   one for each species; 1 combs under a branch, 2 paper ball under a branch, 3 hollow trunk with a
         wax tube, 4 hole in the ground, 5 hill of ants; x, y: the entrance; stock: honey up to 20, crumbs up to 40
         mood: 1 hungry + 2 after food or bait that was given + 4 on the hook + 8 without air in the water
         + 16 threatens or fights + 32 hides
         coat: 0 as its kind, 1 white, 2 dark, 3 golden: a mutation; ants of a second and third colony wear 2 and 3
wild     null, or in the mode "Sobreviver" an object, described in docs/WILD.md; the catalog has `wild` with its items, recipes, foes and biomes
hook     null, or [x, y, id of the fish on it or 0, pull 0..1]
bodies   [[kind, x, y, r, angle, half length, half height (0 for a ball), id, id of the one it is tied to or 0], ...]
ties     [[x0, y0, x1, y1, joint, kind of body], ...]   0 rope or chain, 1 hinge (nothing to draw), 2 spring, 3 rope of a pulley
falling  [[x, y, kind, colour, number], ...]   what has just let go, sent for its first 30 ticks; the page lets it sail, the engine lays
         down the litter. 0 leaf, 1 petal, 2 winged seed, 3 tuft, 5 ripe fruit (4 is a snowflake of the page); colour 0xRRGGBB; number: its own
rays     [[kind, x, y, vx, vy], ...]    0 neutron 1 gamma 2 alpha 3 beta 4 light
labels   [[x, y, text], ...]            new formulas to float over the place; the page animates and drops them
clouds   [[x, y, wide, grey, seed, rains, soot, sour, brown, stir], ...]  stir: how hard it reacts, 0..1;  grey 0 white .. 1.4 storm; they shade the light and rain
falls    [[key, x, y, angle, species, [dx, dy, kind, ...]], ...]   trees that fall: foot, turn (right positive); species and cells only in
         the first three pictures; kind 0 wood 1 leaf 2 flower or fruit. Their cells look like air in `pix`
booms    [x, y, power, ...]             explosions since the last picture
blows    [x, y, speed, mass, metal, ...]   what struck hard since the last picture; metal 0 or 1: sound, dust and shake
press    [x, y, half, give, ...]        what presses on plants now: middle, half its width, give 0..1; the page bends them aside
bolts    [x, y, x, y, -1, -1, ...]      new lightning, -1 between two
news     [text, ...]                    new messages for the log
stats    null, or every 30 frames: {animals: {key: n}, microbes: {key: n}, plants: n, o2, co2, water, mean temp as t, fissions, births, deaths}
palms    null, or with stats: [[plant, [x, y, x, y, ...], ...], ...]   plant: the number of `owners`; then one line for each frond, from
         the top of the trunk along its arch to the tip as far as it is there, a point every 3 cells (the middle of a cell is .5)
wilt     only with stats: [[x, y, how much], ...]   the plants that droop for want of water, by their foot, 1..100
place    only after `place`: [x, y, ok], where the thing in hand would stand and whether it can
ghost    only after `ghost`: a plant {key, cells: [dx, dy, colour, what, ...]}, what 0 wood 1 leaf 2 flower or fruit, dy 0 is its lowest cell;
         a body {key, bodies, ties}, as above, round 0, 0
probe    null, or the answer to `probe`: {title, formula, lines: [text, ...], color}; of an animal also from: [x, y] and
         marks: [[kind, x, y, sure], ...], the places it remembers (1 food, 2 water, 3 danger, 4 shelter, 5 nothing there)
```

- `catalog`: `{materials: [{key, name, formula, group, form, color, desc, facts}], presets: [{key, name, group, color, desc, facts}], elements: [{z, sym, name, fam, desc, gas, color, facts}], plants: [{key, name, group, shape, color, c1, c3 (leaves), stem, desc}], animals: [{key, name, group, shape, c1, c2, birth, size, desc}], microbes: [{key, name, role, color, size, desc}], bodies: [name], body_facts: [facts], body_shapes: [text, the JSON that `ghost` gives], scenes: [{key, name, desc}]}`. Colours are `"#rrggbb"`. Elements are materials too, with their symbol as key. `facts` is a list of a few words: weight, floats or sinks, melts, burns.

## To the engine

`worker.postMessage({type: "frame", steps, commands: "line\nline"})` runs the commands, then `steps` ticks (60 a second is normal speed; 0 while paused), then answers with a frame. Ask for the next one only after the answer. It may carry `buffers`, a list of `ArrayBuffer`s of earlier frames that the page no longer reads (transferred): the worker fills them again instead of making new ones. Coordinates are cells, may be fractions.

```
scene KEY SEED              a landscape; the size of the world may change
new W H                     an empty world (multiples of 16)
grow SIDE N                 adds N cells at the left, right, up or down, at most 2048 x 768; the next info has
                            grown: [cells added at the left, cells added at the top]
paint KEY T BLOCK R X0 Y0 X1 Y1   a stroke with radius R; KEY a material, an element or a preset, "ar" erases;
                            T a temperature or "-" for its own; BLOCK 1 makes a solid that does not fall
tool NAME R X Y DX DY       held tools, once per frame: heat cool stir wind spark neutron laser water-dry fertilize
plant KEY X Y               animal KEY N X Y        microbe KEY N X Y        body KIND X Y
grab X Y / drag X Y / drop  a body or an animal
click X Y                   toggles a switch, touches a plant
feed N X Y                  throws N grains of what the animals near by eat; they smell it and come
hook X Y                    a hook on a line hangs there, sent again whenever the hand moves; a hungry fish bites and pulls
hook off                    takes it in and lets go of what hangs on it
wild ...                    the mode "Sobreviver", see docs/WILD.md
event NAME X Y              raio meteoro terremoto tornado vulcao tsunami eclipse praga
set NAME VALUE              gravity temp wind weather season time clock(0/1) sealed(0/1) life(0/1)
view NAME                   normal temp pressao o2 co2 nutrientes ph radiacao luz umidade eletrica toxinas
plant KEY SEED X Y          comes up whole, as `ghost` showed it
animal KEY 1 SIDE [AGE] X Y just there, looks to the left when SIDE is below 0; AGE: 0 young, 1 grown (default), 2 old
place KIND KEY X Y          where a plant, animal or body would stand, in info.place
ghost plant KEY SEED ROW    how it will look with its lowest cell in that row, in info.ghost;  ghost body KIND 0 0
probe X Y                   what is there, in info.probe of this frame
save / load TEXT
```

While the program loads, `catalog` comes first, then frames are answered.

## Shapes of animals

The page draws each animal from its `shape`, its two colours, its size and its state; a species is only a line in `src/data/animals.lych`. These are the shapes:

water: `fish predfish flatfish eel ray shark whale dolphin seahorse jelly octopus squid crab lobster shrimp turtle star urchin clam slug seal gardeneel fanworm isopod axolotl waterbug waterspider`
land: `frog salamander croc lizard snake snail worm centipede ant bug ladybug spider scorpion mantis grasshopper mouse squirrel rabbit hedgehog armadillo capybara pig sheep cow horse zebra deer giraffe elephant rhino hippo tapir anteater sloth monkey ape kangaroo cat jaguar lion wolf fox bear hen ostrich penguin caterpillar tadpole`
air: `bee butterfly fly firefly dragonfly hummingbird bird parrot toucan owl hawk duck flamingo bat`

A species with birth `m` is drawn as `caterpillar` (land, air) or `tadpole` (water edge) while `age01 < 0.15`, one with birth `o` in state 5 as an egg. An unknown shape is drawn as `bug`.
