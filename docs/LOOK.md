# How each thing is drawn

The picture is meant to look real: natural forms, light that has a place it comes from, and no steps or square borders.
Animals and plants are paintings with fine detail; ground, water, gas and fire are shaded for each point of the screen.
When you add or change something, compare it with its line here, and look at it by day, at dusk, at night and in rain.

| Thing | Form | Light and effects | Where |
|---|---|---|---|
| Sky | haze to the horizon | blue at noon, red near a low sun, dither against bands | `backdrop` in shaders.js |
| Sun | disc, darker at its edge | bloom in two sizes, shafts through leaves and clouds, orange when low | shaders.js, light.js |
| Moon, stars | craters, phase | cool light, the dark part covers stars | shaders.js |
| Clouds | billows from noise, flat base | light is lost on its way through, bright rim before the sun, lightning inside | shaders.js, sky.lych |
| Rain, snow, hail | streaks in three depths, flakes | thin veil below the cloud, rings and splashes, wet ground shines | ambient.js |
| Far land | three planes: relief stone, crowns of leaf stamps, ruins | the farther, the softer and paler; moves slower than the front | distance.js (painted by three workers), `plane8` |
| Soil | humus, roots, veins, clay | relief from a normal, dark with depth, wet rim at water | shaders.js |
| Rock | faces, layers and clefts, chipped edges | relief, pits stay dark, the side at a fire is lit | cliffs.lych, shaders.js |
| Rock under the sea | the same | light from all the water around, darker with depth in the abyss | shaders.js (`uReef`) |
| Sand, powders | nine grains in a cell, each its own shade | sparkle, slope light | shaders.js |
| Gravel | pebbles that overlap | highlight on each | shaders.js |
| Snow, salt, marble | soft bank | light goes in and comes out blue | shaders.js |
| Metal | smooth edge | narrow reflection of sky, sun and fire | shaders.js |
| Glass, crystals | clear body | sheen, bright rim; deep in rock no sky behind it | shaders.js |
| Planks, brick, devices | straight edges (extra 4 in the frame) | grain of wood, matt light | render.lych, shaders.js |
| Water | one line for its face, waves that spread | depth takes red first, bends what is behind, nets of light, shafts, mirror near the face, foam | shaders.js, waves.js |
| Falling water, drops | drops with a tail that join in streams | highlight on each, mist at the foot | spray.js |
| Bubbles, gas in water | round, sway | bright rim | plants.js |
| Lava | plates of crust between bright seams | gives light, bloom, bends the air above it | shaders.js |
| Fire, embers | flames from noise | colour by heat, lights what is near, sparks that cool | shaders.js, ambient.js |
| Smoke, gas | carried by whirls | thick smoke hides, thin smoke shows shafts | shaders.js |
| Explosion | flash, ring | bends the picture, shakes it, glow that fades | light.js |
| Broad trees | trunk with bark, boughs, single leaves in tufts | leaf glows against the sun, dark heart, moss, seasons, char and embers | trunks.js, crowns.js, shaders.js |
| Palms, firs, willows, cacti | painted whole; columns of cacti are tubes with ribs and spines, pads have a smooth outline | light of the place, sway | palms.js, firs.js, willows.js, trunks.js, bark.js, shaders.js |
| Grass, flowers, ferns, lilies | single blades and petals | bend under weight and wind, dew when near | plants.js |
| Mushrooms, globe cactus | whole, in the form of the kind: cap, bolete, funnel, bracket, bell, veil | gills and pores when near | fungi.js |
| Moss, lichen | a crust on what it holds to: tiny pointed leaves, curled plates | light by the slope of the crust | `crust_` in shaders.js |
| Corals, kelp | round branches, fans, domes, ribbons | polyps when near, sway | corals.js, coralforms.js |
| Fish | scales, fins, sheen by kind | light of the place, shimmer | fish.js, portrait.js |
| Land animals, birds, insects | fur, feathers, plates | light of the place, own volume, soft shadow away from the sun, contact shadow at the feet | portrait.js, stance.js, light.js |
| Microbes | cells, only under the lens at true size | tint of the water where they swarm, some glow at night | micro.js |
| Balls, wheels, ropes, machines | plates painted once | shadow, volume, reflected light | overlay.js |

Rules that hold for all of it:

- Light never changes with the nearness of the view. Shades around animals grow with the zoom, so they keep their size.
- A thing has one form, measured in cells of the world, from the whole world in view to one leaf. Nearness adds finer detail to the same form and lets it fade in (`smoothstep` on uZoom, `comes()` in plants.js). No width in points of the screen, no `if (z > ...)` that brings a thing in at once, no layer laid over the picture from near.
- Shade is never black: `max(tone, ...)` in shaders.js keeps forms readable.
- Cells never show as squares. A new material needs the right `extra` in the frame (see PROTOCOL.md).
- A slow machine paints the world in parts (`GRADES` in gl.js); the look stays the same.
