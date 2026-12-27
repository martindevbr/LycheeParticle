// All painters of the water in one place, for sprites.js. Each gets (g, species, pose) and paints in a space
// where the animal is 256 long, looks to the right and has its middle at 0,0. Everything that is seen from
// afar is kept in 12 poses by overlay.js, with whole numbers for the time: there only the beat moves, so
// that nothing trembles between two poses.
import { snail as landSnail, worm as landWorm } from "./soil.js";
import { spider } from "./arachnids.js";
import { oval } from "./paint.js";
import * as ordinary from "./fish.js";
import * as odd from "./fishodd.js";
import * as jellies from "./reefjelly.js";
import * as heads from "./reefhead.js";
import * as bed from "./reefbed.js";
import * as shells from "./reefshell.js";
import * as shrimps from "./reefshrimp.js";
import * as soft from "./reefsoft.js";

const steady = f => (g, s, p) => f(g, s, Number.isInteger(p.t) ? { ...p, t: 0.9 } : p);
const wet = (sea, land) => (g, s, p) => (s.group === "agua" ? sea : land)(g, s, p);      // shapes shared with the land
export const fish = steady(ordinary.fish), seahorse = steady(odd.seahorse), eel = steady(odd.eel), gardeneel = steady(odd.gardeneel), flatfish = steady(odd.flatfish);
export const jelly = steady(jellies.jelly), octopus = steady(heads.octopus), squid = steady(heads.squid);
export const star = steady(bed.star), urchin = steady(bed.urchin), clam = steady(bed.clam), fanworm = steady(bed.fanworm);
export const crab = steady(shells.crab), shrimp = steady(shrimps.shrimp), lobster = steady(shrimps.lobster), isopod = steady(shrimps.isopod);
export const axolotl = steady(soft.axolotl), tadpole = steady(soft.tadpole);
export const snail = wet(steady(bed.snail), landSnail), slug = wet(steady(soft.slug), landSnail), worm = wet(steady(soft.worm), landWorm);
export const waterbug = steady(shrimps.waterbug);
// The diving spider carries its air: a film of silver around the abdomen.
export function waterspider(g, s, p) {
  spider(g, s, p); const f = g.createRadialGradient(-62, -26, 3, -48, -4, 62); f.addColorStop(0, "rgba(255,255,255,.95)"); f.addColorStop(0.25, "rgba(226,240,248,.55)"); f.addColorStop(0.75, "rgba(170,205,225,.35)"); f.addColorStop(1, "rgba(245,252,255,.9)");
  oval(g, -48, -5, 59, 50, -0.12); g.fillStyle = f; g.fill(); oval(g, -22, 22, 12, 5, -0.7); g.fillStyle = "rgba(255,255,255,.55)"; g.fill();
}
