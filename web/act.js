// What an animal does with its whole body: it bends to its food, dips its abdomen to lay, dances for a mate,
// crouches in fear, breathes in its sleep. The painters move the limbs; this moves the body around its feet,
// so it costs nothing and works for small cached pictures too. act() gives [dx, dy, tilt, width, height] in
// parts of the size; tilt is the nose down. Each action fades in and out, so no pose ever jumps.
import { WATER } from "./sprites.js";
const { sin, cos, max, exp } = Math;
const BIRD = new Set("bird parrot owl hen hummingbird".split(" ")), LONG = new Set("worm snail slug centipede caterpillar".split(" "));      // these bend by themselves
const PERCH = new Set(["bird", "parrot", "hen"]);      // these dip from the hip in their own painter
const FIXED = new Set("jelly star urchin clam seahorse fanworm gardeneel coral octopus".split(" "));
const FLOOR = new Set("crab lobster shrimp isopod snail slug worm star axolotl flatfish waterspider waterbug".split(" "));
const DANCE = new Set("bird parrot hen spider scorpion crab lizard frog fish mantis".split(" "));
// Small birds rise while they beat and sink while they rest: a line of long waves over the five beats of ph.
export const wave = (glide, ph) => glide === "bound" ? 0.09 * cos(ph / 5 - 0.6) : glide === "soar" ? 0.05 * sin(ph / 5) : 0;
export const NONE = [0, 0, 0, 1, 1];

export function act(a, shape, t, ms, foot) {
  const w = a.does ||= { eat: 0, lay: 0, show: 0, drink: 0, fear: 0, rest: 0, seek: 0, keen: 0, fight: 0, gasp: 0, angry: 0, hide: 0 }, still = a.go < 0.35 && !a.flying && !a.dug, near = 1 - exp(-ms / 280);
  const now = { eat: a.state === 1 && still, lay: a.state === 3 && still && !DANCE.has(shape), show: a.state === 3 && a.go < 0.6 && !a.dug && DANCE.has(shape), drink: a.state === 6 && still, fear: a.state === 2 && still, rest: a.state === 4,
    seek: a.hungry && !a.keen && a.state < 2 && !a.flying && !a.dug, keen: a.keen && !a.hooked && !a.dug, fight: a.hooked, gasp: a.gasps && a.water, angry: a.angry && !a.flying && !a.dug, hide: a.hides && still };      // hungry: it searches; keen: it has smelled food
  let any = 0; for (const k in w) { w[k] += (+now[k] - w[k]) * near; if (w[k] < 0.004) w[k] = 0; any += w[k]; }
  const fell = a.fell > 0.02 && !a.flying && a.foot != null ? a.fell : 0;
  // At rest each one has its own habits and its own time for them: it looks about, scratches, stretches.
  const own = a.own, turn = (t * (0.05 + 0.05 * own[1]) + own[0] * 7) % 1, idle = still && a.state === 0 && !a.fear && !a.dug, fit = idle && turn < 0.16 ? sin(turn / 0.16 * Math.PI) : 0;
  if (!any && !fell && !fit || FIXED.has(shape)) return NONE;
  const swims = WATER.has(shape) && !FLOOR.has(shape), limb = !swims && !LONG.has(shape), u = a.seed; let tilt = 0, wide = 1, high = 1, dx = 0, dy = 0;
  if (swims) {      // nibbles at the food with the nose down, spawns with the belly low, quivers beside its mate
    tilt += w.eat * (0.3 + 0.1 * sin(t * 2.6)) + w.show * 0.1 * sin(t * 1.7) - w.lay * 0.16; dx += w.eat * 0.035 * max(0, sin(t * 2.6 + 0.8)) ** 3 + w.show * 0.02 * sin(t * 3.4);
    high *= 1 + w.show * 0.05; high *= 1 + w.rest * 0.008 * sin(t * 1.6 + u);
    // looks for food along the ground in slow sweeps, thinner than one that is fed; quivers when it smells some
    tilt += w.seek * (0.13 * sin(t * 0.9 + u) + 0.05) + w.keen * 0.05 * sin(t * 7 + u); high *= 1 - w.seek * 0.07; dx += w.keen * 0.012 * sin(t * 9 + u);
    // on the line the whole body beats, by fits; without air the mouth is held to the surface and pumps
    // it spreads its fins before a rival and rams; hidden it hangs thin and quite still
    high *= 1 + w.angry * (0.12 + 0.05 * sin(t * 5 + u)) - w.hide * 0.1; dx += w.angry * 0.1 * max(0, sin(t * 4.2 + u)) ** 5; tilt += w.angry * 0.07 * sin(t * 11 + u);
    const fit = 0.45 + 0.55 * max(0, sin(t * 2.1 + u)); tilt += w.fight * (0.38 * sin(t * 17 + u) * fit); dy += w.fight * 0.05 * sin(t * 23) * fit;
    tilt -= w.gasp * (0.34 + 0.04 * sin(t * 5)); dx += w.gasp * 0.02 * max(0, sin(t * 5)); high *= 1 + w.gasp * 0.03 * sin(t * 5);
  } else {
    if (limb && !BIRD.has(shape)) tilt += w.eat * (0.06 + 0.035 * sin(t * 2.3 + sin(t * 0.6)));
    tilt += w.drink * (PERCH.has(shape) ? 0 : limb ? 0.13 + 0.02 * sin(t * 3) : 0.03);
    const push = 0.5 + 0.5 * sin(t * 1.4); tilt -= w.lay * (limb ? 0.08 + 0.04 * push : 0.04); wide *= 1 - w.lay * 0.03 * push;      // the tip of the abdomen goes down, and swells for every egg
    const beat = sin(t * 2.4), rise = max(0, sin(t * 0.8 + u)); tilt += w.show * (0.1 * beat * rise - 0.05); high *= 1 + w.show * 0.07 * rise; dx += w.show * 0.02 * beat * rise;
    if (limb && !BIRD.has(shape)) tilt += w.seek * (0.08 + 0.05 * sin(t * 1.1 + u) + 0.02 * sin(t * 8)); else if (BIRD.has(shape)) tilt += w.seek * 0.12 * max(0, sin(t * 0.9 + u)) ** 4;      // nose to the ground, sniffing
    dx += w.keen * 0.012 * sin(t * 6 + u); high *= 1 + w.keen * 0.025 * max(0, sin(t * 6 + u)); high *= 1 - fell * 0.16; wide *= 1 + fell * 0.09;      // knees give after a jump
    high *= 1 + w.angry * 0.07 - w.hide * 0.14; dx += w.angry * 0.09 * max(0, sin(t * 4.2 + u)) ** 5; tilt += w.angry * (limb ? 0.07 : 0.03) * max(0, sin(t * 4.2 + u)) ** 3;      // rises before a rival and butts; hidden it lies low
    tilt -= w.fear * 0.03; high *= 1 - w.fear * 0.08; wide *= 1 + w.fear * 0.03; const breath = sin(t * 1.5 + u); high *= 1 + w.rest * 0.014 * breath; wide *= 1 + w.rest * 0.005 * breath;
  }
  if (fit) { const habit = (t * (0.05 + 0.05 * own[1]) + own[0] * 7 | 0) % 3; if (habit === 0) tilt -= fit * (limb ? 0.10 : 0.03); else if (habit === 1) { tilt += fit * 0.04 * sin(t * 21); dx += fit * 0.008 * sin(t * 21); } else { wide *= 1 + fit * 0.05; high *= 1 - fit * 0.05; } }
  if (!swims) { const px = tilt > 0 ? 0.14 : -0.16; dx += px - px * cos(tilt) + foot * sin(tilt); dy += foot * (1 - high) + foot - px * sin(tilt) - foot * cos(tilt); }      // the feet stay where they are
  return [dx, dy, tilt, wide, high];
}
// Crumbs of earth thrown back by who digs (unit: size of the animal, facing right).
export function crumbs(g, t, go) {
  for (let i = 0; i < 6; i++) { const u = (t * 0.9 + i * 0.41) % 1, r = 0.02 + i % 3 * 0.009; g.globalAlpha = go * (1 - u) * 0.9; g.fillStyle = i % 2 ? "#7a5232" : "#a0744c"; g.beginPath(); g.ellipse(0.3 - u * 0.62 + sin(i * 9) * 0.05, 0.16 - sin(u * 3.1) * (0.1 + i % 4 * 0.05) + u * 0.08, r, r * 0.8, i, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
