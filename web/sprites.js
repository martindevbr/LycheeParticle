// Which painter draws each shape of docs/PROTOCOL.md, how fast it beats and where its feet are.
// drawAnimal(g, species, pose) paints in a space where the animal is 1 long, looks to the right and has
// its middle at 0,0. pose: { ph 0..2 pi, go 0..1, t seconds, state, shape (when a larva), young }.
import { css, dark, pale, blend, texture, stamp, ball, oval, skin, shape as contour, hairline, spots, fur, TAU, sin, cos } from "./paint.js";
import { fish, tadpole, seahorse, eel, gardeneel, flatfish, jelly, octopus, squid, star, urchin, clam, fanworm, crab, shrimp, lobster, isopod, axolotl, slug, snail, worm, waterbug, waterspider } from "./swimmers.js";
import { spider, scorpion } from "./arachnids.js";
import { centipede, woodlouse, grub, springtail, molecrab } from "./soil.js";
import { bee, dragonfly, nymph } from "./flies.js";
import { butterfly, hawkmoth, caterpillar } from "./moths.js";
import { beetle, ant } from "./bugs.js";
import { hopper, mantis } from "./hoppers.js";
import { bird } from "./birds.js";
import { hummingbird, owl } from "./birdmore.js";
import { frog, lizard } from "./frogs.js";
import { beast } from "./mammals.js";
import { bat } from "./bats.js";

// painter, beats a second at rest and in motion, height of the feet below the middle (0.25 is 64 of 256)
const T = (f, slow, fast, foot = 0.25) => ({ f, slow, fast, foot });
const SWIM = T(fish, 0.45, 2.3), WALK = T(beast, 0.25, 2.2, 0.25), FLY = T(bird, 0.2, 3.2), HOP = T(hopper, 0.25, 2), INSECT = T(ant, 0.3, 2.6);
export const SHAPES = {
  fish: SWIM, predfish: SWIM, flatfish: T(flatfish, 0.3, 1.5), eel: T(eel, 0.4, 1.8), gardeneel: T(gardeneel, 0.2, 0.4), tadpole: T(tadpole, 0.7, 2.6), seahorse: T(seahorse, 0.35, 0.8), jelly: T(jelly, 0.42, 0.65), octopus: T(octopus, 0.22, 0.8), squid: T(squid, 0.4, 1.2), star: T(star, 0.1, 0.5), urchin: T(urchin, 0, 0, 0.27), clam: T(clam, 0, 0.7), fanworm: T(fanworm, 0, 0), axolotl: T(axolotl, 0.2, 1.3), isopod: T(isopod, 0.25, 1.6), waterbug: T(waterbug, 0.25, 1.4), waterspider: T(waterspider, 0.2, 1.8),
  crab: T(crab, 0.25, 1.8, 0.25), lobster: T(lobster, 0.3, 1.6), shrimp: T(shrimp, 0.4, 1.8), scorpion: T(scorpion, 0.2, 2), slug: T(slug, 0.12, 0.3), snail: T(snail, 0.15, 0.35), worm: T(worm, 0.15, 0.7), centipede: T(centipede, 0.2, 1.6), woodlouse: T(woodlouse, 0.2, 1.4), grub: T(grub, 0.12, 0.5), springtail: T(springtail, 0.2, 2), molecrab: T(molecrab, 0.3, 2), caterpillar: T(caterpillar, 0.2, 0.9),
  bug: T(beetle, 0.25, 2.4), ladybug: T(beetle, 0.25, 2.4), ant: INSECT, spider: T(spider, 0.2, 1.8), mantis: T(mantis, 0.25, 1.6), molecricket: HOP, grasshopper: HOP, bee: T(bee, 0.4, 3), fly: T(bee, 0.4, 3.2), firefly: T(bee, 0.4, 2.4), dragonfly: T(dragonfly, 0.4, 3), butterfly: T(butterfly, 0.3, 2.2), hawkmoth: T(hawkmoth, 0.3, 3), nymph: T(nymph, 0.3, 1.8),
  bird: FLY, parrot: FLY, hen: T(bird, 0.2, 2), hummingbird: T(hummingbird, 0.3, 3), owl: T(owl, 0.2, 2.4), bat: T(bat, 0.3, 3.4),
  mouse: WALK, squirrel: WALK, hedgehog: WALK, armadillo: T(woodlouse, 0.2, 1.4), frog: T(frog, 0.2, 1.5), lizard: T(lizard, 0.2, 2), salamander: T(lizard, 0.2, 1.3), molerat: WALK,
};
export const shapeFor = name => SHAPES[name] || SHAPES.bug;
export const AIR = new Set("bee butterfly fly firefly dragonfly hummingbird bird parrot owl bat".split(" "));
export const WATER = new Set("fish predfish flatfish eel ray shark seahorse jelly octopus squid turtle star urchin clam slug tadpole gardeneel fanworm isopod axolotl waterbug waterspider".split(" "));

export function drawAnimal(g, s, p) {
  const px = p.px || Math.hypot(g.getTransform().a, g.getTransform().b); g.save(); g.scale(1 / 256, 1 / 256); g.imageSmoothingQuality = "high";
  if (p.state === 5) egg(g, s); else { const form = p.shape && p.shape !== s.shape ? { ...s, shape: p.shape, key: s.key + " young" } : s; shapeFor(form.key === "esfinge" ? "hawkmoth" : form.shape).f(g, form, { go: 0, ph: 0, t: 0, fly: 0, air: 0, rest: p.state === 4, fat: px < 22 ? 1.9 : px < 36 ? 1.5 : px < 60 ? 1.2 : 1, ...p }); }
  g.restore();
}
const INSECT_EGGS = new Set("bug ladybug ant bee fly firefly dragonfly grasshopper mantis molecricket spider centipede armadillo snail slug worm grub springtail molecrab".split(" "));
function egg(g, s) {      // stands on y = 64 like the animals
  if (WATER.has(s.shape)) { for (const [x, y] of [[-34, 10], [0, 20], [32, 8], [-18, -20], [18, -22]]) pearl(g, x, y, 26, s.c1); return; }
  if (s.shape === "frog" || s.shape === "salamander") { stamp(g, texture("spawn " + s.key, 230, 160, x => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((26 - i) / 26) * 74; pearl(x, cos(a) * r, 14 + sin(a) * r * 0.56, 17, "#3a3226"); } })); return; }      // a ball of jelly with dark yolks
  if (s.shape === "butterfly" || s.shape === "hummingbird" && s.key === "esfinge") { stamp(g, texture("leaf egg " + s.key, 230, 160, x => {      // one ribbed egg on a leaf
    x.beginPath(); x.moveTo(-104, 62); x.quadraticCurveTo(-20, 20, 104, 48); x.quadraticCurveTo(20, 82, -104, 62); x.fillStyle = "#5c9c38"; x.fill(); hairline(x, [-100, 61, 0, 48, 100, 49], 2.4, "#a8d478"); for (let i = 0; i < 6; i++) hairline(x, [-60 + i * 26, 54, -40 + i * 26, 46 - i % 2 * 5], 1.2, "#8cc060");
    skin(x, x => oval(x, 0, 12, 27, 38), -28, 50, "#fffbe4", "#f0ecb0", "#c8b868"); for (let i = -3; i < 4; i++) { x.beginPath(); x.ellipse(0, 12, Math.abs(i) * 8 + 0.5, 37, 0, i < 0 ? Math.PI / 2 : -Math.PI / 2, i < 0 ? Math.PI * 1.5 : Math.PI / 2); x.strokeStyle = "rgba(140,120,50,.45)"; x.lineWidth = 1.6; x.stroke(); } })); return; }
  if (INSECT_EGGS.has(s.shape)) { stamp(g, texture("clutch " + s.key, 230, 160, x => { for (const [X, Y] of [[-24, 14], [22, 12], [-50, 38], [-2, 36], [46, 38]]) skin(x, x => oval(x, X, Y, 23, 26), Y - 26, Y + 26, "#fffdf4", blend("#f4e8c8", s.c2, 0.18), blend("#b09c74", s.c2, 0.2)); })); return; }
  g.translate(0, -8); g.scale(0.86, 0.86); stamp(g, texture("egg " + s.key, 200, 200, x => { skin(x, x => oval(x, 0, 10, 58, 74), -64, 84, "#fff8ea", "#f0e4d0", "#d8c6ac", x => spots(x, s.key, 40, [-58, -60, 116, 140], 2, 6, css(blend(s.c1, "#8a6a4a", 0.5), 0.4))); }));
}
function pearl(g, x, y, r, c) { oval(g, x, y, r, r); g.fillStyle = css(pale(c, 0.6), 0.35); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1; g.stroke(); ball(g, x + 2, y + 2, r * 0.36, r * 0.36, dark(c, 0.3)); oval(g, x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.15, -0.6); g.fillStyle = "rgba(255,255,255,.75)"; g.fill(); }

const cached = new Map();      // colours for the drawings of plants in the palette
export function palette(c1, c2 = c1) { const k = c1 + c2; let p = cached.get(k); if (!p) cached.set(k, p = { a: c1, b: c2, d: css(dark(c1, 0.35)), l: css(pale(c1, 0.35)), w: "#ffffff", k: "#1c1618" }); return p; }

// Things that float and roll: cork, steel, rubber, wood, stone, balloon, beach ball; 1 is the radius.
const BODIES = ["#c08a4c", "#8b989f", "#cc3a44", "#8a5c34", "#8a8682", "#e04a58", "#f4f0e6"];
export function drawBody(g, kind) {
  const c = BODIES[kind] || "#a8a49a";
  g.save(); g.scale(1 / 100, 1 / 100); if (kind === 5) { hairline(g, [0, 100, 12, 150, -5, 210], 3, "rgba(240,240,235,.7)"); g.beginPath(); g.moveTo(-10, 112); g.lineTo(10, 112); g.lineTo(0, 94); g.fillStyle = css(dark(c, 0.3)); g.fill(); }
  stamp(g, texture("body " + kind, 208, 208, x => {
    x.save(); oval(x, 0, 0, 100, 100); x.clip(); x.fillStyle = css(c); x.fillRect(-104, -104, 208, 208);
    if (kind === 0) for (let i = 0; i < 60; i++) { oval(x, cos(i * 2.4) * i * 1.6, sin(i * 2.4) * i * 1.6, 7, 4, i); x.fillStyle = i % 3 ? "rgba(90,55,22,.45)" : "rgba(255,230,190,.25)"; x.fill(); }
    if (kind === 1) for (let i = 0; i < 80; i++) hairline(x, [-100, -98 + i * 2.5, 100, -96 + i * 2.5], 1, i % 2 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.06)");
    if (kind === 3) for (let i = 1; i < 11; i++) { x.strokeStyle = `rgba(50,26,10,${0.25 + i % 3 * 0.1})`; x.lineWidth = 2.5; x.beginPath(); x.ellipse(6, 4, i * 10, i * 9.4, 0.3, 0, TAU); x.stroke(); }
    if (kind === 4) { spots(x, "stone", 160, [-100, -100, 200, 200], 1, 5, "rgba(30,30,34,.3)"); spots(x, "stone2", 120, [-100, -100, 200, 200], 1, 4, "rgba(255,255,250,.25)"); }
    if (kind === 6) ["#d8404a", "#e8b23a", "#3f86c4"].forEach((q, k) => { x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 104, k * TAU / 3, k * TAU / 3 + TAU / 6); x.fill(); });
    x.restore();
  })); g.restore();
}
export function shine(g, kind) {     // light that does not turn with the ball
  const c = g.createRadialGradient(-0.35, -0.42, 0.04, 0, 0, 1.02), gloss = kind === 1 || kind === 5;
  c.addColorStop(0, `rgba(255,255,255,${gloss ? 0.85 : 0.36})`); c.addColorStop(gloss ? 0.3 : 0.5, "rgba(255,255,255,.05)"); c.addColorStop(1, "rgba(8,14,24,.55)"); oval(g, 0, 0, 1, 1); g.fillStyle = c; g.fill();
}
