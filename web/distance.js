// The far land behind a scene, painted once as soft dark shapes in three layers: far hills in red, the middle
// distance in green, the nearest line of trees, reeds or dunes in blue. shaders.js gives them the colour of the
// air and moves them at different paces. LANDS says what stands in each scene; add a line for a new one.
import { chance, mk } from "./paint.js";

export const WIDE = 2048, HIGH = 384;      // the picture; it repeats sideways
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
// hills: height of the three ridges (0..1) and how rugged; what grows on the second and third; tint of the land
const LANDS = {
  floresta: [[.62, .46, .30], 1, "crown", "crown", "#3c6650", 1], amazonia: [[.50, .40, .28], .7, "crown", "palm", "#35644c", 1], outono: [[.58, .42, .26], 1, "crown", "round", "#8a6444", .9],
  taiga: [[.80, .50, .28], 1.8, "fir", "fir", "#3c5c5c", 1], montanha: [[.95, .62, .30], 2.4, "", "fir", "#4a6474", .9], tundra: [[.60, .34, .16], 1.3, "", "tuft", "#6c7868", .5], polo: [[.62, .36, .18], 2.6, "", "", "#86a4b4", 0],
  savana: [[.34, .22, .12], .6, "acacia", "acacia", "#8a7c50", .5], cerrado: [[.42, .26, .15], .8, "round", "acacia", "#7a7648", .7], caatinga: [[.46, .28, .16], 1.1, "tuft", "cactus", "#8c7452", .6], deserto: [[.50, .32, .18], .5, "dune", "dune", "#b08c5c", 0],
  pantano: [[.34, .24, .10], .6, "crown", "reed", "#4a6a50", .8], mangue: [[.34, .26, .16], .6, "crown", "crown", "#41684e", .9], fazenda: [[.50, .32, .16], .8, "round", "field", "#5c7a48", .5], jardim: [[.46, .30, .20], .7, "round", "round", "#4a7450", .8], campo: [[.52, .34, .19], .9, "round", "round", "#527a50", .3],
  restinga: [[.30, .20, .13], .7, "", "palm", "#6a8470", .5], recife: [[.42, .32, .24], 1.4, "", "reef", "#2c6a80", 1], paredao: [[.42, .32, .24], 1.4, "", "reef", "#2c6a80", 1], abismo: [[.4, .3, .2], 1.6, "", "", "#0c2836", 0], vulcao: [[.85, .45, .2], 2, "", "crown", "#5a5a58", .5],
};
const ANY = LANDS.campo;
export const land = key => LANDS[key] || ANY;

const THINGS = {
  crown(g, x, y, r) { const h = 26 + r() * 40; g.fillRect(x - 1.5, y - h * .7, 3, h); for (let k = 0; k < 9; k++) blob(g, x + (r() - .5) * h * .9, y - h * (.55 + r() * .5), h * (.14 + r() * .14), r); return h * .5; },
  round(g, x, y, r) { const h = 16 + r() * 22; g.fillRect(x - 1, y - h * .6, 2, h); for (let k = 0; k < 6; k++) blob(g, x + (r() - .5) * h * .6, y - h * (.55 + r() * .4), h * (.2 + r() * .14), r); return h * .55 + r() * 40; },
  fir(g, x, y, r) { const h = 30 + r() * 46, w = h * .17; g.beginPath(); g.moveTo(x, y - h); for (let k = 1; k <= 7; k++) { const v = k / 7; g.lineTo(x + w * v, y - h * (1 - v * .92)); g.lineTo(x + w * v * .55, y - h * (1 - v * .94) - 1); } g.lineTo(x, y + 4); for (let k = 7; k; k--) { const v = k / 7; g.lineTo(x - w * v * .55, y - h * (1 - v * .94) - 1); g.lineTo(x - w * v, y - h * (1 - v * .92)); } g.fill(); return w * .9 + r() * 8; },
  acacia(g, x, y, r) { const h = 24 + r() * 26, w = h * (.6 + r() * .35); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 1, y - h * .5); g.lineTo(x - w * .5, y - h * .9); g.moveTo(x + 1, y - h * .5); g.lineTo(x + w * .5, y - h * .92); g.stroke(); for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + (k / 7 - .5) * w * 1.7, y - h * (.95 + r() * .1), w * .24, h * .085, 0, 0, TAU); g.fill(); } return 60 + r() * 190; },
  palm(g, x, y, r) { const h = 34 + r() * 46, d = (r() - .5) * 16; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x, y - h * .6, x + d, y - h); g.stroke(); g.lineWidth = 1.6; for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI, l = 13 + r() * 6; g.beginPath(); g.moveTo(x + d, y - h); g.quadraticCurveTo(x + d + C(a) * l * .7, y - h + S(a) * l * .8, x + d + C(a) * l * 1.2, y - h + S(a) * l * .2 + 4); g.stroke(); } return 14 + r() * 60; },
  reed(g, x, y, r) { const h = 10 + r() * 26; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x, y - h * .6, x + (r() - .4) * 9, y - h); g.stroke(); if (r() < .22) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y - h * .8); g.lineTo(x + .5, y - h * 1.05); g.stroke(); } return 1.4 + r() * 3.4; },
  tuft(g, x, y, r) { const h = 4 + r() * 9; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + (r() - .5) * h, y - h); g.stroke(); } return 3 + r() * 9; },
  cactus(g, x, y, r) { const h = 20 + r() * 24; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - h); for (const s of [-1, 1]) { const a = h * (.3 + r() * .3); g.moveTo(x, y - a); g.quadraticCurveTo(x + s * 9, y - a, x + s * 9, y - a - h * .3); } g.stroke(); return 24 + r() * 110; },
  field(g, x, y, r) { g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 1, y - 7 - r() * 3); g.stroke(); return 2.5; },
  reef(g, x, y, r) { const h = 14 + r() * 30; if (r() < .4) { for (let k = 0; k < 5; k++) blob(g, x + (r() - .5) * h, y - r() * h * .5, h * .22, r); return h * .8; } g.lineWidth = 4; for (let k = 0; k < 6; k++) { const a = -Math.PI * (.2 + .6 * k / 5); g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x + C(a) * h * .3, y - h * .3, x + C(a) * h * .8, y + S(a) * h); g.stroke(); } return h * .9 + r() * 30; },
};
function blob(g, x, y, a, r) { g.beginPath(); for (let k = 0; k < 9; k++) { const t = k / 9 * TAU, d = a * (.85 + r() * .3); g.lineTo(x + C(t) * d, y + S(t) * d * .86); } g.fill(); }

// Sums of waves that fit the width, so that the end meets the beginning.
function ridge(seed, rough) { const r = chance(seed), W = Array.from({ length: 16 }, (_, k) => [k + 1 + (r() * 2 | 0), r() * TAU, 1 / (k + 1.4) ** (1.75 - Math.min(.75, rough * .28))]), sum = W.reduce((a, w) => a + w[2], 0) * .55; return x => { let v = 0; for (const [f, p, a] of W) { const s = S(x / WIDE * TAU * f + p); v += a * (rough > 1.7 ? 1 - 2 * Math.abs(s) : s); } return .5 + .5 * v / sum; }; }
export function paintLand(key) {
  const [high, rough, on2, on3, , thick] = land(key), c = mk(WIDE, HIGH), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, WIDE, HIGH); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  high.forEach((top, n) => {
    g.fillStyle = g.strokeStyle = ["#f00", "#0f0", "#00f"][n]; const f = ridge(key + n, n === 2 ? Math.min(rough, 1) : rough), y = x => HIGH - 40 - top * HIGH * .72 * (.35 + .65 * f((x + WIDE) % WIDE)), dune = [on2, on2, on3][n] === "dune";
    g.beginPath(); g.moveTo(0, HIGH); for (let x = 0; x <= WIDE; x += 4) g.lineTo(x, dune ? y(x) + 9 * Math.abs(S(x / WIDE * TAU * (5 + n * 3))) : y(x)); g.lineTo(WIDE, HIGH); g.fill();
    const what = THINGS[[null, on2, on3][n]], r = chance(key + "t" + n); if (!what) return;
    const small = n === 1 ? .55 : 1; for (let x = 0; x < WIDE;) { const step = () => { let d = 0; for (const o of x < 90 ? [0, WIDE] : [0]) { g.save(); g.translate(x + o, y(x) + 2); g.scale(small, small); d = what(g, 0, 0, chance(key + n + x)); g.restore(); } return d; }; const clear = S(x / WIDE * TAU * 3 + n * 2) * .5 + .5; if (r() < .25 + thick * .75 || clear > .7) x += Math.max(1, step() * small); else x += 10 + r() * 50; }
  });
  return c;
}
