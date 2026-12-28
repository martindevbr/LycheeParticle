// Microbes as a good light microscope shows them. shapeOf(species) gives the drawing of a species, lengthOf its
// length in cells, drawMicrobe paints it in a space where the longest side is 1 and x is forward.
// Each species has a line in BOOK: a form (micro_algae, _bacteria, _protists, _animals) and its options.
// What stands still is painted once and kept; cilia, flagella, hearts and feet are painted for every picture
// when the microbe is large, and taken from a short film when it is small. Some are out of focus.
import { TAU, hash, tint, whip, thin, dot } from "./micro_kit.js";
import * as A from "./micro_algae.js";
import * as B from "./micro_bacteria.js";
import * as P from "./micro_protists.js";
import * as Z from "./micro_animals.js";

const BOOK = {
  ciano: [A.thread, { cells: 24 }], diatomea: [A.diatom], euglena: [A.euglena], proclorococo: [A.pico], nostoc: [A.necklace, { n: 26, curl: 0.62 }], espirulina: [A.screw], microcystis: [A.colony],
  clorela: [A.ball, { cup: 1, split: 1 }], volvox: [A.globe], clamidomonas: [A.breast], alga_neve: [A.ball, { r: 0.37, a: 0.7, wall: 0.06, oil: 1 }], diatomea_polar: [A.planks], desmidia: [A.star], noctiluca: [A.lantern],
  mare_vermelha: [A.armour], zooxantela: [A.ball, { lobes: 1 }], cocolitoforo: [A.shields], halobacterium: [B.rod, { l: 0.34, r: 0.12, tail: 2, gas: 1 }], anabaena: [A.necklace, { n: 13 }], beggiatoa: [A.thread, { cells: 11, r: 0.06, a: 0.3, sulfur: 1, bend: 2 }],
  bacilo: [B.rod, { r: 0.12, hairs: 5 }], ecoli: [B.rod, { r: 0.125, hairs: 7 }], subtilis: [B.rod, { n: 3, r: 0.085, spore: 1 }], pseudomonas: [B.rod, { r: 0.1, tail: 1 }], rizobio: [B.rod, { r: 0.13, tail: 2, pinch: 1 }], lacto: [B.rod, { n: 3, r: 0.06 }],
  celulomonas: [B.rod, { n: 2, r: 0.09, bent: 0.45 }], azotobacter: [B.rod, { n: 2, r: 0.2 }], acetobacter: [B.rod, { n: 2, r: 0.13 }], clostridio: [B.rod, { r: 0.1, l: 0.34, spore: 2, hairs: 5 }], termofilo: [B.rod, { n: 4, r: 0.05 }], metano_b: [B.rod, { n: 2, r: 0.1, curve: 0.12 }],
  metanopirus: [B.rod, { r: 0.09, l: 0.32, tail: 3 }], ferro_bac: [B.rod, { r: 0.13, l: 0.28, rust: 1, tail: 1 }], salmonela: [B.rod, { r: 0.11, hairs: 9 }], tuberculose: [B.rod, { n: 2, r: 0.055, curve: 0.1, waxy: 1 }], psicrobacter: [B.cocci, { kind: "pair" }], estreptococo_leite: [B.cocci, { kind: "chain" }],
  deinococo: [B.cocci, { kind: "four" }], metanossarcina: [B.cocci, { kind: "packet" }], termo: [B.cocci, { kind: "lobed" }], sulfolobo: [B.cocci, { kind: "lobed" }], colera: [B.comma, { r: 0.09 }], azospirillum: [B.comma, { r: 0.13 }], leptospira: [B.corkscrew], mixobacteria: [B.pack],
  estreptomices: [B.branches], frankia: [B.branches, { vesicle: 1 }], penicillium: [B.mould, { kind: "brush" }], aspergillus: [B.mould, { kind: "mop" }], rhizopus: [B.mould, { kind: "ball" }], levedura: [B.yeast], levedura_selvagem: [B.yeast, { lemon: 1 }], candida: [B.yeast, { hypha: 1 }],
  quitridio: [B.chytrid], plasmodio: [B.blood], fago: [B.phage, { short: 1, legs: 2 }], fago_t4: [B.phage, { tall: 1 }], fago_lambda: [B.phage, { long: 1 }], cianofago: [B.phage, { legs: 1 }], gripe: [B.crown], gripe_aviaria: [B.crown, { long: 1 }], raiva: [B.bullet], aftosa: [B.crystal],
  ameba: [P.amoeba], paramecio: [P.paramecium], estentor: [P.trumpet], didinium: [P.barrel], vorticela: [P.bell], heliozoario: [P.sun], foraminifero: [P.chambers], radiolario: [P.lattice], tripanossomo: [P.ribbon], giardia: [P.face],
  rotifero: [Z.rotifer], dafnia: [Z.flea], copepode: [Z.drop], artemia: [Z.brine], nematoide: [Z.worm], tardigrado: [Z.bear], hidra: [Z.hydra],
};
// A species without a line gets the drawing of a relative.
const LIKE = { light: "clorela", rot: "bacilo", fix: "rizobio", ferment: "levedura", methane: "metano_b", chemo: "termo", hunt: "paramecio", graze: "rotifero", tough: "deinococo", virus: "fago", germ: "gripe" };
const NAKED = new Set([B.phage, B.crown, B.bullet, B.crystal]), ANIMAL = new Set(Object.values(Z)), own = new Map();      // own: the colour of each species

export function shapeOf(m) { const key = BOOK[m.key] ? m.key : LIKE[m.role] || "bacilo"; own.set(key, m.color); return key; }
// Real sizes go from 0.1 to 120 µm. The order is kept; the smallest are helped to be seen.
export const lengthOf = m => Math.max(0.34, 0.42 * (m.size || 1) ** 0.45);
// Beside fish and plants a cell is some 14 mm: a water flea of 3 mm is a speck there, and only the lens enlarges it.
export const trueLengthOf = m => 0.0023 * (m.size || 1);

const FILMS = 12, SIZES = [64, 128, 256, 512, 1024], REST = { sick: 0, div: 0, act: 0 };
// A budget for each picture on the screen: "spent" ms went into new kept pictures, "alive" into what is painted anew.
// Where many are large, only the largest are painted anew: "least" is how many pixels long they must be.
let bytes = 0, spent = 0, alive = 0, last = 0, least = 96;
const CYST = [B.cyst, {}], SPORE = [B.cyst, { spore: 1 }];

// The byte of the engine (microbe_state in src/life/microbes.lych): 1 infected, 2..8 how far a division is,
// 16..64 what it does: 1 conjugation, 2 a meal, 3 holds on to something, 4 a cyst or a spore.
const read = n => n ? { sick: n & 1, div: n >> 1 & 7, act: n >> 4 & 7 } : REST;

function whole(g, c, [form, o = {}], w, T, v, px, s) { form.under?.(g, c, w, T, v, o, px, s); form.body?.(g, c, v, o, px); form.over?.(g, c, w, T, v, o, px, s); }

// Living matter is never smooth: fine grain over what is painted, as proteins and tiny vesicles look.
let grain = null;
function speckle(g, e) {
  if (!grain) {
    grain = document.createElement("canvas"); grain.width = grain.height = 256; const k = grain.getContext("2d"), d = k.createImageData(256, 256);
    const at = (x, y, s) => hash((x / s | 0) + 7, (y / s | 0) * 1.7 + s);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const o = (y * 256 + x) * 4, n = at(x, y, 1) * 0.35 + at(x, y, 2) * 0.4 + at(x, y, 5) * 0.25 - 0.5; d.data[o] = n > 0 ? 255 : 30; d.data[o + 1] = n > 0 ? 250 : 26; d.data[o + 2] = n > 0 ? 226 : 24; d.data[o + 3] = Math.abs(n) * 210; }
    k.putImageData(d, 0, 0);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.6; const s = Math.max(256, e); g.drawImage(grain, 0, 0, s, s); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
}

// Kept pictures of 1.6 x 1.6 of a drawing, the newest last. Each look (species, variant, rest) has a list with a
// place for each size, sharp or soft, and frame of the film.
const kept = new Set(), looks = new Map();
const lookOf = (shape, color, rest, v) => { let m = looks.get(shape); if (!m) looks.set(shape, m = []); const k = rest * 3 + v; return m[k] ||= { c: tint(color), page: rest ? BOOK[shape][0] === B.rod ? SPORE : CYST : BOOK[shape], v, list: [] }; };
function make(look, at, e, soft, paint) {      // without time left in this picture it gives nothing
  if (spent > 0.6) return null;
  const t = performance.now(), c = document.createElement("canvas"); c.width = c.height = e; const g = c.getContext("2d"); let p = c;
  g.setTransform(e / 1.6, 0, 0, e / 1.6, e / 2, e / 2); paint(g); if (e > 64) speckle(g, e);
  if (soft) { p = document.createElement("canvas"); p.width = p.height = e; const k = p.getContext("2d"); k.filter = `blur(${e * 0.012}px)`; k.drawImage(c, 0, 0); }
  bytes += e * e * 4; for (const old of kept) { if (bytes < 1.4e8) break; kept.delete(old); delete old.look.list[old.at]; bytes -= old.e * old.e * 4; }
  kept.add({ look, at, e }); look.list[at] = p; spent += performance.now() - t;
  return p;
}
const FILM = 8;      // places 0..7 are for the bodies of what is painted anew, then one film for each size, then the soft one
function still(look, form, o, px) {
  const n = px > 330 ? 4 : px > 165 ? 3 : px > 80 ? 2 : 1, l = look.list;
  return l[n] || make(look, n, SIZES[n], false, k => form.body(k, look.c, look.v, o, SIZES[n] / 1.6)) || l[4] || l[3] || l[2] || l[1];
}
function film(look, moves, soft, px, T) {
  const n = soft ? 4 : px > 165 ? 3 : px > 80 ? 2 : px > 40 ? 1 : 0, e = soft ? 160 : SIZES[n], frame = moves ? T % 1 * FILMS | 0 : 0, l = look.list, at = FILM + n * FILMS;
  let p = l[at + frame] || make(look, at + frame, e, soft, k => whole(k, look.c, look.page, frame / FILMS * TAU, look.v * 7.3 + 1, look.v, e / 1.6, REST));
  for (let k = 1; !p && k < FILMS; k++) p = l[at + (frame + k) % FILMS];
  for (let k = 0; !p && k < 4; k++) p = l[FILM + k * FILMS];
  return p;
}

function one(g, look, soft, px, w, T, s) {
  const form = look.page[0], o = look.page[1] || {}, moves = form.under || form.over;
  if (moves && !soft && px >= (form.flow ? least * 0.5 : least)) {
    const t = performance.now(), had = spent; form.under?.(g, look.c, w, T, look.v, o, px, s);
    if (form.body) { const b = still(look, form, o, px); if (b) g.drawImage(b, -0.8, -0.8, 1.6, 1.6); }
    form.over?.(g, look.c, w, T, look.v, o, px, s); alive += performance.now() - t - spent + had;
  } else { const p = film(look, moves, soft, px, T); if (p) g.drawImage(p, -0.8, -0.8, 1.6, 1.6); }
}

export function drawMicrobe(g, shape, color, t, seed, state = 0) {
  if (!BOOK[shape]) shape = "bacilo";
  const s = read(state), m = g.getTransform(), px = Math.hypot(m.a, m.b), natural = own.get(shape) || color, v = px < 96 ? 0 : seed % 3, T = t * 2, w = T % 1 * TAU, look = lookOf(shape, natural, s.act === 4 && !NAKED.has(BOOK[shape][0]) ? 1 : 0, v), form = look.page[0];
  if (g.canvas.width < 300) { whole(g, look.c, look.page, w, T, v, px, s); return; }      // an icon
  const now = performance.now();
  if (now - last > 4) { if (alive > 0.7) least = Math.min(900, least * 1.12); else if (alive < 0.4 && least > 96) least *= 0.985; spent = alive = 0; }
  last = now;
  // Smaller than this it would be a dot or a dash and no living thing: it fades in as it gets near.
  const near = Math.min(1, (px / Math.min(2, globalThis.devicePixelRatio || 1) - 7) / 7); if (near <= 0) return;
  const before = g.globalAlpha, alpha = before * near; g.globalAlpha = alpha; const soft = !form.flow && px > 24 && hash(seed, 5) > 0.8; if (soft) g.globalAlpha = alpha * 0.62;
  // A dividing cell grows long, narrows in the middle, and is two.
  if (s.div && !ANIMAL.has(form) && form !== B.yeast && !NAKED.has(form)) { const f = s.div / 7, k = 1 - 0.14 * f, d = (0.05 + 0.33 * f) / k; g.scale(k, k); g.translate(-d, 0); one(g, look, soft, px, w, T, s); g.translate(d * 2, 0); one(g, look, soft, px, w, T, s); g.translate(-d, 0); g.scale(1 / k, 1 / k); }
  else one(g, look, soft, px, w, T, s);
  if (s.act === 1) { thin(g, 0.02, px, look.c.line); g.beginPath(); whip(g, 0.3, 0, 0, 0.6, 0.02, 0.8, T * 0.6, 8); g.stroke(); }      // the bridge of a conjugation
  if (s.sick || color !== natural) for (let k = 0; k < 5; k++) { const a = k * 1.3 + v, x = Math.cos(a) * 0.34, y = Math.sin(a) * 0.17; dot(g, x * 0.6, y * 0.5, 0.026, "rgba(110,20,90,.8)"); dot(g, x, y, 0.036, "#e070c8"); thin(g, 0.014, px, "#e070c8"); g.beginPath(); g.moveTo(x, y); g.lineTo(x * 0.84, y * 0.8); g.stroke(); }
  g.globalAlpha = before;
}

// The light of the lamp under the glass and the dust that floats in the water, to be painted before the microbes:
// W x H in pixels of the page, open 0..1, cam and seconds make the dust drift with the view.
export function drawField(g, W, H, open, cam, seconds) {
  if (open <= 0) return;
  const f = g.createRadialGradient(W * 0.47, H * 0.44, 0, W / 2, H / 2, Math.hypot(W, H) * 0.56); f.addColorStop(0, `rgba(255,240,206,${0.4 * open})`); f.addColorStop(0.55, `rgba(214,214,180,${0.24 * open})`); f.addColorStop(1, `rgba(26,34,36,${0.45 * open})`);
  g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 46; k++) {
    const deep = 0.35 + 0.65 * hash(k, 1), x = ((hash(k, 2) * W * 1.2 - cam.x * cam.z * deep + Math.sin(seconds * 0.11 + k) * 9) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1, y = ((hash(k, 3) * H * 1.2 - cam.y * cam.z * deep + Math.cos(seconds * 0.09 + k * 2) * 9) % (H * 1.2) + H * 1.2) % (H * 1.2) - H * 0.1, r = 1 + 5 * (1 - deep) * hash(k, 4) * 2;
    g.fillStyle = `rgba(${k % 3 ? "255,248,226" : "70,60,40"},${(0.05 + 0.09 * deep) * open})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}
