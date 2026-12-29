# The mode "Sobreviver" (code name wild)

One person in an endless, chaotic world: mine, build, craft, fight, find hidden chests. It replaces Metamorfose
and Safari. The other modes stay as they are. All rules live in the engine; the page draws and sends keys.

## Sizes

- The **window**: the simulated World, 768 x 448 cells, borders of M_PAREDE as always. It slides over the endless world.
- **Absolute** cell = window cell + (`realm.ox`, `realm.oy`). x is endless on both sides; y goes down, the ground is
  about y 0 (hills to -90, seas and basins to +60), sky up to -400, depth to +4000, then unbreakable rock.
- A **region** is 64 x 64 cells, on absolute multiples of 64. The window always starts on a region border and
  slides by whole regions, so that the person stays 200 or more cells from the left and right, 130 from top and bottom.
- A **tile** is 4 x 4 cells, on absolute multiples of 4: the unit of mining and building. A person is 5 wide, 11 high.

## Who owns what

| Part | Files | Owner |
|---|---|---|
| sliding, storing and making regions, biomes, caves, structures, chests in the world | `src/play/realm.lych`, `realm_make.lych`, `realm_store.lych`, `src/data/biomes.lych`, light of a window deep in the earth | agent "realm" |
| the person, items, recipes, mining, building, fixtures, foes, loot, `info.wild`, commands | `src/play/person.lych`, `craft.lych`, `foes.lych`, `loot.lych`, `wild_state.lych`, `src/data/items.lych`, `recipes.lych` | main |
| picture of the person, foes, fixtures, drops; hud, bag, crafting, map, touch, pad, menu, sounds, saving in the browser | `web/wild.js` and other new `web/wild_*.js`, `web/wild.css`, `web/menu.js` | agent "page" |
| one good form of plants and ground at every zoom | `web/shaders.js`, `plants.js`, `detail.js`, `crowns.js`, ... | agent "zoom" |

Nobody edits the files of another; ask by a message, or put a wish at the end of this page.

## In the engine (src/core/world.lych)

`World.realm Realm` and `World.wild Wild`; both off in the other modes.

- `realm_new(seed int) World` (realm.lych): makes the window around a good starting place on dry land and sets
  `realm.start_x/start_y` (absolute). Under 1.5 s in wasm.
- `realm_step(s, x float, y float)`: called at each tick with the window cell of the person. When needed it slides
  the window by regions and then sets `realm.slid = [dx, dy]`, the cells that were added to every window coordinate.
  A slide may cost at most ~12 ms in one tick: regions ahead are made before they are needed, a part in each tick.
- It moves everything with coordinates (see `_things` in extend.lych) and calls `wild_moved(s, dx, dy)` (wild_move.lych, of main).
- `realm_save(s) str` / `realm_load(text) World?`: seed, changed regions packed, fixtures. Main adds the person around it (`wild_save`).
- `realm_biome(s, x int) str` of an absolute column, and `realm_layer(y int) int`: 0 sky, 1 surface, 2 earth, 3 rock, 4 deep, 5 fire.
- What the makers leave in the world are **fixtures**, by `fixture_add(s, kind, x, y, items)` (below, in realm.lych).

`Fixture`: kind (key of an item: `bau`, `bau_ouro`, `tocha`, `bancada`, `fornalha`, `bigorna`, `porta`, `cama`, `placa`,
`altar`), x and y absolute cell of its lower left corner, w and h in cells, items (pairs item number, count), secret
(true: behind a wall that looks whole), open, id. They stand still; the rules look at them, the page draws them.
Chests of the world get `loot int`: 0 none, 1 simple, 2 good, 3 secret, 4 deep; loot.lych fills them when first opened.

## Commands

```
wild new SEED                 a new world and a person
wild stop                     the mode ends, an empty small world is left
wild load TEXT                a saved world; wild save answers with a "save" message (as save does)
wild keys N X Y               at each picture: 1 left 2 right 4 up 8 down 16 jump 32 use (left button) 64 other (right button); aim in window cells
wild slot N                   what is in the hand, 0 to 9
wild move FROM TO N           N of a stack, or all with 0. 0-39 bag (0-9 the bar), 40-42 head body legs, 43-44 charms, 45 the other hand (a light), 100-129 the open chest
wild swap                     a light goes to the other hand, or back to the bag
wild quick FROM               all of a slot to the other side: open chest to bag, bag to open chest
wild sort                     the bag in order
wild arrow N                  the item number of the arrow that flies next (-1: the first in the bag); the picture tells it as `arrow`
wild make R N                 recipe number R, N times
wild open ID | wild open 0    a chest, or closes it
wild drop SLOT N
wild again                    after death, at the bed or the start
```

## info.wild (null in the other modes)

```
{ ox, oy, seed, slid: [dx, dy] since the last picture,
  me: { x, y (middle of the feet, window cells), vx, vy, dir, ground, pose: 0 stands 1 runs 2 jumps 3 falls 4 swims 5 climbs 6 crouches 7 lies under rubble, pin: [what is left of the load 1..0, push 1..0], swing 0..1 (use of the hand),
        hp, most, food, air (0..100), cold (-1 freezes .. 1 burns), soak (water in the clothes, 0..1), sick (what is left of a cold, 0..1), runs (true while it runs: key bit 128, takes breath and food), hurt (ticks), dead, armour, wear: [item of head, body, legs or -1] },
  hand: 0..9, bag: [[item, count, wear 0..1] or null, ... 46],
  aim: { x, y (window cell of the tile corner), ok, does: "mine" "build" "hit" "open" "", part 0..1, need (power of pick it lacks), at: place of what the hand would build, side: place of the light of the other hand } or null,
       the page shows at and side only while Ctrl is held, or on touch
  chest: null or { id, kind, items: [as bag, 30] },
  can: [numbers of recipes that can be made here and now], near: [keys of the stations in reach],
  fixtures: [[id, kind item number, x, y (window), w, h, open, light], ...] only those in the window,
  drops: [[id, x, y, item, count], ...], foes: [[id, kind number, x, y, vx, vy, dir, hp 0..1, state], ...], shots: [[kind, x, y, angle], ...],
  hits: [[x, y, amount, 0 on a foe 1 on me 2 healing], ...] since the last picture, sounds: [[key, x, y], ...] the same,
  day (number), biome key, layer, depth in tiles, goal: null or { text, part 0..1 } }
```

`catalog.wild`: `items: [{ key, name, kind, tint, about, stack, power, tool, place }]`, `recipes: [{ out, n, at, needs: [[item, n]] }]`,
`foes: [{ key, name, w, h, tint, way }]`, `biomes: [{ key, name }]`.
kind: block wall-less stuff `block`, `tool`, `weapon`, `armour`, `food`, `fixture`, `stuff`, `charm`, `bomb`.

More fields: chips [x, y, material, ...] pieces that fly from a plant that broke up; the state of a foe is 10 more while the day takes it;
me.buffs [[number 1-4, part left]], me.charge, me.hook null or [x, y], me.burning; aim.w and aim.h when it does "open";
a fixture row has the text of a sign as 9th field, the row of the serpent its parts [[x, y], ...] as 10th.
slid adds up all slides since the last picture; owners are sent again in the frame that slid. The catalog comes once, at the start.
In the catalog the numbers of an item are in `opt` (pow, spd, dmg, reach, def, w, h, light, ...), words in `word`, and an item of kind
`any` lists in `any` the items that count as it. A block has `mat`, the number of its material.

## Rules everybody can count on

- The world is alive and wild: sand falls, water and lava flow, trees fall when cut, fire burns, storms, meteors, quakes and
  small eruptions happen, more often with each day. The physics of the engine does this; nothing is faked.
- What a person builds stays where it is put (`held`), but burns, breaks and melts as its material does.
- Light: natural terrain in the depth is black without light. A torch is a fixture that gives light (the rules set s.er/eg/eb).
- Speed is 1x in this mode. Target: a tick below 4 ms and a picture below 6 ms of the main thread on this PC, 60 pictures a second.
- Texts for players Portuguese, short; code and comments simple English, no em dashes. No marks of AI in commits.

## The person in the picture

- `web/wild_person.js` makes the pose (`makePerson().step`), the blows and the grips. `BLOWS` moves the whole body: trunk, hips, feet,
  shoulders, hands and tool, key by key. `holdOf(item, p)` says how each item lies in the hand; both painters use it.
- `web/wild_body.js` paints that pose with volume in a WebGL2 canvas of its own: shapes, then buffers (colour, normal, roughness, metal,
  depth, thickness), then light. While its shaders are not ready, or without WebGL2, `figure()` draws the flat person.
- Its light comes from `lightOn` in `web/wild_scene.js`, which knows places only, never the zoom. In the dark a floor remains.
- Sweat, dirt and blood live in the picture only (`weather` in `web/wild_scene.js`); wetness is `me.soak` of the engine.

## The slide in the picture

- `web/slide.js` holds `origin`, the absolute cell of the window's first one. `renderer.setOrigin(ox, oy)` sets it. Every seed and every
  phase that comes from a place uses `seedAt(cell, w)`, `seedOn(x)` or `x + origin.x`; the shaders use `P` (`p + uFrom`). A hash, a noise or
  a tile read by a window coordinate is a fault: it jumps when the window slides.
- `renderer.slide` and `plants.slide` move what is kept in window cells. A module that keeps cells needs a `slide(dx, dy)` of its own.
- `renderer.setGround(land)` gives the natural line of the ground; without it the line is guessed from the first pictures.
- The sky (sun, moon, far land) goes with the camera, from absolute row 0 up.
- The origin begins anew every 16384 cells, so patterns change once there.

## Wishes

## Rules of the hand and of the night

- `dig_at` says which tile a tool works on: the one under the pointer when nothing lies before it, or else the way there, as wide as the body
  (a shaft under the feet, a tunnel before it). Work begun on a tile is kept in `dents`. A tool that wears out gives its place to the best other one of its sort.
- A trunk is cut through its whole width. When most of the tree was above the cut, it all falls away from the person (`life/topple.lych`), breaks
  on the ground and leaves wood, fibre and fruit to pick up; stump and leaves go too. A bough that is cut falls alone.
- Foes come and fight only at night, in caves too. In the morning those under the open sky melt, each a little after the other (`fade`, 260 ticks, told as state + 10); those in caves fade in 90 ticks (state + 20). They leave nothing and hurt nobody then. The two bosses, who come only when called, fight at any hour.

## Body, tools and size

- Down (S, arrow, stick) on the ground crouches: the body is `MY_LOW` high instead of `MY_HIGH`, at half the pace. It stands
  up by itself where there is room. All rules ask `my_high(s)`, never the constant.
- Worked wood (`M_MADEIRA`) is for the axe: 1.7 times as fast; other tools take twice as long. Wooden fixtures too.
- `beside_person` (life/species.lych) gives the animals their size next to a person of 170 cm. Other modes keep the larger sizes.
- Air is never hard: who breaks a cell must not set its phase afterwards.

## What is built carries its weight (src/play/strain.lych)

Tiles a person put (`wild.built`, kept with the world) and all worked wood hang together as a frame. Each tile hands its
load to the one that leads to the ground on the easiest way. Load times lever over what the joint bears gives its strain:
wood carries a beam of some eight tiles out from one post, stone less, metal more, two posts twice as far.
Over 0.72 a joint creaks and bends a little. Over 1 it sags, cracks and throws splinters, and breaks after 4 to 18
seconds: what it carried falls as one piece (phys/slab.lych). What nothing carries falls at once. A post in time saves it.
Grains that drift by carry nothing; a post stands on the ground through grass.

`info.wild.strains`: [[x, y, side, load over what it bears, 0 whole to 1 broken]], left out when there is none.
`aim.kg`: weight of the block in the hand (a cube of 64 cm); `aim.strain`: what the worst joint would bear with it there.
`aim.does` = "take": the other button takes back the thing of the same kind that lies there.
Sounds: `creak`, `snap`.

## The dead, the forest and what piles up

- Foes with a key that starts with `zumbi` are the dead (src/play/foes.lych): they rise from the ground (state 3 for 70 ticks,
  they bite nobody yet), and one that has found the person groans and brings those around. `zumbi_inchado` bursts when it falls,
  `zumbi_brasa` sets on fire. There are no slimes; resin (item `gel`) comes from felled trunks.
- A night lasts six usual ones. In the dark a plant burns a sixth of its usual energy, a rooted tree that nothing harms
  never starves (src/life/plants.lych), and wood stands more wind than in a made world (src/life/hold.lych).
- src/play/tidy.lych clears a little at each tick: equal things that lie side by side join, splinters out of sight go,
  and when more than 160 things lie about, the old, far and plain ones go first, never the gear.
- The person walks through water up to the chest, slower the deeper it is, and swims only from there on.
- Sky, sun, moon and stars keep their place on the screen here, whatever the view does.

## Water on the page

- `web/plants.js` (`level`) gives each column the line of its water, evened out over its neighbours and eased in time.
  `surface[x * 2] = -50` marks thin or running water without a line; the second number is then its top row.
- `web/shaders.js` draws running water that is taller than wide as one sheet with threads that slide down, over short breaks too.
- Dye (src/chem/stain.lych) wins over the blue of clean water: what is dissolved shows, and takes light away.

## Wet, cold, moss

- `src/play/soaked.lych`: rain under open sky and water soak the clothes; air dries them slowly, sun and flames soon. Some
  two minutes in wet clothes bring a cold (`sick`): slower, hungrier, no healing by itself, and sneezes that count as haste
  for the senses of the foes. Dry clothes by a fire shorten it, soup and the potion of life end it.
- `src/chem/moss.lych`: worked wood in the wet soaks (it darkens) and, when that lasts, moss grows on it; dry wood dries again.

## Back walls, doors, buildings

- Items of kind `wall` go behind (`realm.back`, one byte a tile): no weight, nobody stands on them; torches, lamps and signs hang on
  them. The right button with the same wall in the hand takes it back. Blasts open them.
- `src/play/realm_build.lych` draws the buildings: above cabins, chapels, towers, wells, camps; below caves of the first people and bunkers.
- How a built cell is laid stands over its colour in `s.v` (`lay_cell`, `laid_of` in `src/core/world.lych`); plain colours there, the joints
  are drawn by `wrought` in `web/shaders.js`. Plain rock put by the person becomes dressed stone.
- Back walls 13 (plaster between timbers) and 14 (a window: the sky shows). The page draws a back wall on behind the matter at its edge.
- Buildings have old ladders (`escada`: stands on a floor or another ladder, or leans on a wall) and no torches.
- Steps are named after the floor (`_floor` in `src/play/self.lych`): grass, leaves, mud, earth, stone, gravel, sand, snow, wood, water.
- A door opens by itself for the person and shuts behind them. One that was opened by hand stays open.

## Rain and loose bits

- A storm lasts some forty seconds. Rain that lies about goes into the ground, the sooner the more there is (`_drink` in
  `src/play/realm.lych`); lakes, caves and pools under 500 cells keep their water.
- Grains that lie in a crown or on water, and wood smaller than a tile, stop nobody (`solid` in `src/play/self.lych`).
- A crown under water follows the swell and takes its light; rain leaves beads and a shine on the blades (`web/shaders.js`).

## What is rare, and what stays small (tests/realm_keep_test.lych)

New worlds (head `R4`) decide each slot of 40 blocks by chance: lake 4 in a hundred (18 in wet lands, 1 in dry ones), well 1, tower 1,
hut 2, ruin 2, camp 2, buried chest 3, fallen house 3, wreck at sea 5. Mouths of caves are nature: 12. Below ground each kind has 1 to 5
per 32 x 32 blocks. Worlds saved before (`Desk.crowded`) keep the land they had.

The world is made, kept and saved in regions of 64 cells. Regions out of the window become packed text, the farthest first. A region of the
ring is made ahead one at a time with some ticks between, unless the person is about to reach it. The map of the page does the same with its
sheets: far from the person only the small picture stays, and a save packs again only the sheets that changed.

## Settings (web/settings.js)

- The pause has three tabs: pictures, sound, keys. Keys are looked up with `actionOf(key)`, never by letter. All is kept in the browser.
- Sounds are recorded takes only (`web/samples.js`, `sounds.mp3`, `ambience.mp3`); a key without a take is silent.

## Rules of the body and of the foes

- A leap is three tiles high. A tool gets 13.5 cells far (`STRIKE`), a hand that puts, opens or takes 18 (`REACH`).
- The right button with a tool in the hand puts the light of the other hand, where there is nothing to open or take back.
- What is cut loose falls: a piece of any solid that touches no land comes down with what stands on it (`strain.lych`).
- Foes (`senses.lych`) stand still until they feel something. Warmth is felt far and through walls: a torch in either hand
  100 cells, a lantern 60, a person on fire 160. Without warmth they see five tiles, only haste (a run, a leap, a blow)
  and only with nothing between. A light on the floor, a furnace, fire and lava draw them there. They look for a lost
  person for five seconds; a zombie calls the others to the place. A boss always knows.
- `litBy` of `web/paint.js` gives a colour under the light of its place: whatever is painted on the canvas uses it, so it
  agrees with the ground and the trees of the shader, by night and in caves too.
- Under the earth it is black without a light (`uTorch` in the shaders): only where the sky, a flame or lava reaches is
  anything seen. In `Criação` a little light remains.
- `sounds` of the state are "key" or "key:matter" (earth stone wood sand snow metal glass water), told by the material.
