// Protozoa under the microscope: amoebas, ciliates, suns and shells. The same kind of forms as in micro_algae.js.
import { TAU, sin, cos, abs, min, max, sqrt, hash, tint, wash, el, dot, loop, smooth, glass, bead, gleam, whip, fringe, thin } from "./micro_kit.js";

const HALO = "rgba(255,247,226,.18)", FOOD = ["rgba(150,120,60,.55)", "rgba(110,140,70,.55)", "rgba(170,140,90,.5)"];
// It fills slowly and empties at once, as a heart that pumps out water. 0..1
const pump = (T, period, shift = 0) => { const f = (T / period + shift) % 1; return f < 0.88 ? sqrt(f / 0.88) : 1 - (f - 0.88) / 0.12; };
function vacuole(g, x, y, r, f, px) {      // with the canals that fill it
  if (f < 0.75 && px > 70) { thin(g, 0.008, px, `rgba(240,250,250,${0.7 * (1 - f)})`); g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, d = r * (1.2 + f * 0.4); g.moveTo(x + cos(a) * d, y + sin(a) * d); g.lineTo(x + cos(a) * d * 1.8, y + sin(a) * d * 1.8); } g.stroke(); }
  el(g, x, y, r * (0.25 + 0.75 * f)); g.fillStyle = "rgba(236,248,250,.62)"; g.fill(); thin(g, 0.007, px, "rgba(60,76,84,.55)"); g.stroke();
}

// Amoeba: feet flow out in front and are drawn in behind; the grains stream into them.
export const amoeba = {
  flow: true,
  over(g, c, w, T, v, o, px, s) {
    const feet = [], n = 5, r = 0.2;
    for (let k = 0; k < n; k++) { const f = (T * 0.045 + k / n) % 1, a = (k * 2.4 + Math.floor(T * 0.045 + k / n) * 1.7) % 2.6 - 1.3, l = sin(f * 3.1416) ** 1.4; feet.push([a * (1 + f * 0.9), l * (0.3 - 0.03 * k % 0.07), 0.25 + 0.06 * (k % 2)]); }
    const R = a => { let d = r + 0.02 * sin(a * 3 + T * 0.4) + 0.012 * sin(a * 7 - T * 0.5); for (const [b, l, wide] of feet) { const q = Math.atan2(sin(a - b), cos(a - b)) / wide; d += l * Math.exp(-q * q); } return d; };
    const p = [], N = px > 150 ? 46 : 30; for (let k = 0; k < N; k++) { const a = k / N * TAU, d = R(a); p.push([cos(a) * d - 0.08, sin(a) * d * 0.95]); }
    smooth(g, p); g.strokeStyle = HALO; g.lineWidth = 0.035; g.stroke(); g.fillStyle = c.m(0.6, 95, 0.36); g.fill(); thin(g, 0.009, px, c.m(0.4, 0, 0.7)); g.stroke();
    smooth(g, p.map(([x, y]) => [-0.08 + (x + 0.08) * 0.86, y * 0.84])); g.fillStyle = c.m(0.72, 20, 0.42); g.fill();
    if (px > 40) {      // the stream
      const dark = [], light = []; for (let k = 0; k < (px > 150 ? 54 : 24); k++) { const b = k % 9 < 5 ? feet[k % 9][0] : hash(v, k) * TAU, f = (T * (0.05 + 0.03 * hash(v, k + 3)) + hash(v, k + 60)) % 1, d = f * R(b) * 0.82, y = (hash(v, k + 20) - 0.5) * 0.11 * (1 - f * 0.4); (k % 3 ? dark : light).push(cos(b) * d - sin(b) * y - 0.08, sin(b) * d + cos(b) * y, 0.006 + 0.007 * hash(v, k + 8)); }
      for (const [list, color] of [[dark, c.m(0.35, 0, 0.55)], [light, "rgba(255,248,220,.75)"]]) { g.fillStyle = color; g.beginPath(); for (let k = 0; k < list.length; k += 3) { g.moveTo(list[k] + list[k + 2], list[k + 1]); g.arc(list[k], list[k + 1], list[k + 2], 0, TAU); } g.fill(); }
    }
    for (let k = 0; k < 3 + (s.act === 2); k++) { const a = k * 2.1 + T * 0.1, x = cos(a) * 0.13 - 0.12, y = sin(a) * 0.11; bead(g, x, y, k === 3 ? 0.06 : 0.034, k === 3 ? 0.055 : 0.034, 0, FOOD[k % 3], "rgba(70,60,40,.5)"); }
    bead(g, -0.04 + 0.02 * sin(T * 0.3), 0.04, 0.072, 0.062, 0.4, c.m(0.55, 60, 0.75), c.m(0.4, 0, 0.7)); dot(g, -0.03 + 0.02 * sin(T * 0.3), 0.045, 0.024, c.m(0.35, 0, 0.7)); vacuole(g, -0.22, -0.05, 0.055, pump(T, 14), 0);
  },
};

// Paramecium. The slipper turns on its long axis as it swims, so the groove moves over it.
const slipper = f => { const a = f * TAU, x = cos(a), h = 0.135 + 0.035 * -x + (x > 0.6 ? -0.02 : 0), y = sin(a) * h * (1 + 0.1 * cos(a * 2)); return [x * 0.48, y, x * 0.55, sin(a) * 0.95]; };
export const paramecium = {
  under(g, c, w, T, v, o, px) { thin(g, 0.0045, px, c.m(0.5, 130, 0.62)); g.beginPath(); fringe(g, slipper, px > 170 ? 108 : 60, 0.045, w * 3, 9); g.stroke(); thin(g, 0.004, px, c.faint); g.beginPath(); for (let k = -3; k < 4; k++) whip(g, -0.475, k * 0.008, Math.PI + k * 0.13, 0.085, 0.006, 0.7, w * 2 + k, 4); g.stroke(); },
  body(g, c, v) {
    glass(g, c, () => loop(g, 60, a => slipper(a / TAU)), { a: 0.46, edge: 0.01, halo: 0.03, grain: 52, seed: v + 2, inside() {
      g.strokeStyle = c.m(0.5, 130, 0.35); g.lineWidth = 0.004; for (let k = -5; k <= 5; k++) { g.beginPath(); g.moveTo(-0.47, k * 0.006); g.quadraticCurveTo(0, k * 0.036, 0.47, k * 0.007); g.stroke(); }
      g.strokeStyle = c.m(0.35, 0, 0.35); g.lineWidth = 0.004; g.beginPath(); for (let k = 0; k < 90; k++) { const [x, y] = slipper(k / 90); g.moveTo(x * 0.99, y * 0.98); g.lineTo(x * 0.95, y * 0.84); } g.stroke();
    } });
    bead(g, -0.03, -0.03, 0.105, 0.055, 0.15, c.m(0.62, 20, 0.7), c.m(0.4, 0, 0.6)); bead(g, 0.06, 0.012, 0.022, 0.018, 0, c.m(0.35, 0, 0.8));
    g.fillStyle = c.m(0.45, 0, 0.34); g.beginPath(); g.moveTo(0.4, 0.045); g.bezierCurveTo(0.24, 0.02, 0.12, 0.07, 0.02, 0.07); g.bezierCurveTo(0.12, 0.13, 0.26, 0.125, 0.4, 0.045); g.fill(); g.strokeStyle = "rgba(255,250,230,.6)"; g.lineWidth = 0.006; g.stroke();
  },
  over(g, c, w, T, v, o, px) {
    vacuole(g, -0.29, 0.0, 0.04, pump(T, 5), px); vacuole(g, 0.24, -0.045, 0.04, pump(T, 5, 0.5), px);
    for (let k = 0; k < 6; k++) { const a = T * 0.12 + k * 1.047; bead(g, cos(a) * 0.27 - 0.03, sin(a) * 0.075 + 0.005, 0.024, 0.022, 0, FOOD[k % 3], "rgba(70,60,40,.4)"); }
    if (px > 110) { thin(g, 0.004, px, "rgba(255,252,236,.7)"); g.beginPath(); fringe(g, f => [0.38 - f * 0.34, 0.05 + 0.02 * sin(f * 3), -0.3, 0.9], 16, 0.032, w * 3, 2); g.stroke(); }
  },
};

// Stentor: a trumpet on a foot. A ring of plates sweeps food to the mouth; now and then it shrinks to a ball.
const shy = (T, every, shift) => { const f = (T + shift * every) % every; return f < 0.25 ? f / 0.25 : f < 3 ? 1 - (f - 0.25) / 2.75 : 0; };
export const trumpet = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const q = shy(T, 23, v * 0.31 + 0.2), L = 1 - 0.5 * q, x = f => -0.48 + f * 0.86 * L, half = f => (0.022 + 0.21 * f ** 2.6) * (1 - 0.15 * q) + 0.12 * q * sin(f * 3.1), bend = f => sin(T * 0.4) * 0.06 * f * f * (1 - q), top = x(1), y1 = bend(1), rim = half(1);
    g.beginPath(); for (let k = 0; k <= 14; k++) g.lineTo(x(k / 14), bend(k / 14) - half(k / 14)); for (let k = 14; k >= 0; k--) g.lineTo(x(k / 14), bend(k / 14) + half(k / 14)); g.closePath();
    g.strokeStyle = HALO; g.lineWidth = 0.035; g.stroke(); g.fillStyle = c.m(0.85, 25, 0.66); g.fill(); thin(g, 0.01, px, c.rim); g.stroke();
    if (px > 60) { thin(g, 0.007, px, c.m(0.5, 0, 0.42)); g.beginPath(); for (let j = -3; j <= 3; j++) for (let k = 0; k <= 8; k++) { const f = k / 8, X = x(f), Y = bend(f) + half(f) * j / 3.6; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }
    g.fillStyle = "rgba(240,246,226,.7)"; g.beginPath(); for (let k = 0; k < 9; k++) { const f = 0.3 + k * 0.065, X = x(f), Y = bend(f) + half(f) * 0.3; g.moveTo(X + 0.022, Y); g.ellipse(X, Y, 0.022, 0.017, 0, 0, TAU); } g.fill();
    vacuole(g, x(0.82), y1 - rim * 0.5, 0.035, pump(T, 9), 0);
    el(g, top, y1, 0.05, rim); g.fillStyle = c.m(0.5, 10, 0.7); g.fill(); thin(g, 0.012, px, c.m(0.6, 90, 0.85)); g.stroke();
    if (q < 0.6) { thin(g, 0.007, px, c.m(0.5, 140, 0.8)); g.beginPath(); fringe(g, f => { const a = f * TAU; return [top + cos(a) * 0.05, y1 + sin(a) * rim, 0.8 + cos(a) * 0.3, sin(a) * 0.7]; }, px > 150 ? 46 : 28, 0.075, w * 3, 5); g.stroke(); }
    thin(g, 0.003, px, c.faint); g.beginPath(); for (let k = 0; k < 14; k++) { const f = 0.15 + k * 0.055, s = k % 2 ? 1 : -1; g.moveTo(x(f), bend(f) + s * half(f)); g.lineTo(x(f) + 0.012, bend(f) + s * (half(f) + 0.022 + 0.004 * sin(w * 2 + k))); } g.stroke();
  },
};
// Didinium: a barrel with two belts of cilia and a snout made to stab paramecia.
export const barrel = {
  body(g, c, v) {
    glass(g, c, () => { g.beginPath(); g.moveTo(0.48, -0.03); g.lineTo(0.3, -0.09); g.bezierCurveTo(0.28, -0.32, -0.02, -0.33, -0.14, -0.32); g.bezierCurveTo(-0.5, -0.3, -0.5, 0.3, -0.14, 0.32); g.bezierCurveTo(-0.02, 0.33, 0.28, 0.32, 0.3, 0.09); g.lineTo(0.48, 0.03); g.closePath(); }, { a: 0.55, edge: 0.012, grain: 60, seed: v });
    g.strokeStyle = c.m(0.4, 150, 0.6); g.lineWidth = 0.006; g.beginPath(); for (let k = -4; k <= 4; k++) { g.moveTo(0.46, k * 0.006); g.lineTo(0.2, k * 0.019); } g.stroke();
    g.strokeStyle = c.m(0.6, 0, 0.75); g.lineWidth = 0.055; g.lineCap = "round"; g.beginPath(); g.arc(-0.06, 0, 0.15, 1.1, 5.1); g.stroke(); g.strokeStyle = c.m(0.4, 0, 0.35); g.lineWidth = 0.014; g.beginPath(); for (const x of [0.24, -0.14]) { g.moveTo(x, -0.25 - (x < 0) * 0.07); g.quadraticCurveTo(x + 0.06, 0, x, 0.25 + (x < 0) * 0.07); } g.stroke();
  },
  over(g, c, w, T, v, o, px) {
    vacuole(g, -0.36, 0, 0.05, pump(T, 6), 0); thin(g, 0.008, px, c.m(0.5, 135, 0.8)); g.beginPath();
    for (const [x, h] of [[0.24, 0.25], [-0.14, 0.32]]) fringe(g, f => { const y = (f * 2 - 1), e = sqrt(1 - y * y * 0.9); return [x + e * 0.03, y * h, 0.35 - (1 - e) * 0.6, y * 0.9]; }, 26, 0.08, w * 4, 3); g.stroke();
  },
};
// Vorticella: a bell on a spring. The stalk coils in a blink and unrolls slowly.
export const bell = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const q = shy(T, 11, v * 0.37 + 0.3), x0 = 0.02 - 0.27 * q, open = 1 - 0.75 * q, turns = 2 + 4 * q, amp = 0.012 + 0.04 * q, sway = sin(T * 0.5) * 0.03;
    g.lineCap = "round"; for (const [wide, color] of [[0.03, c.m(0.5, 120, 0.4)], [0.012, c.m(0.5, 40, 0.9)]]) { thin(g, wide, px, color); g.beginPath(); for (let k = 0; k <= 40; k++) { const f = k / 40; g.lineTo(-0.5 + f * (x0 + 0.5), sin(f * turns * TAU) * amp * sin(f * 3.14) + sway * f * f); } g.stroke(); }
    g.save(); g.translate(x0, sway); const R = 0.1 + 0.085 * open;
    g.beginPath(); g.moveTo(0, -0.02); g.bezierCurveTo(0.04, -0.19, 0.2, -0.15, 0.3, -R); g.quadraticCurveTo(0.35, 0, 0.3, R); g.bezierCurveTo(0.2, 0.15, 0.04, 0.19, 0, 0.02); g.closePath();
    g.strokeStyle = HALO; g.lineWidth = 0.035; g.stroke(); g.fillStyle = c.m(0.75, 55, 0.6); g.fill(); thin(g, 0.01, px, c.rim); g.stroke();
    g.strokeStyle = c.m(0.6, 0, 0.7); g.lineWidth = 0.034; g.beginPath(); g.arc(0.15, 0, 0.075, 1.2, 4.6); g.stroke(); for (let k = 0; k < 4; k++) { const a = T * 0.3 + k * 1.57; bead(g, 0.16 + cos(a) * 0.05, sin(a) * 0.08, 0.018, 0.018, 0, FOOD[k % 3]); } vacuole(g, 0.23, -0.05, 0.026, pump(T, 6), 0);
    el(g, 0.3, 0, 0.026, R); g.fillStyle = c.m(0.5, 70, 0.7); g.fill(); thin(g, 0.01, px, c.m(0.5, 130, 0.85)); g.stroke();
    if (q < 0.7) { thin(g, 0.006, px, c.m(0.5, 145, 0.8)); g.beginPath(); fringe(g, f => { const a = f * TAU; return [0.3 + cos(a) * 0.026, sin(a) * R, 0.75, sin(a) * 0.75]; }, 34, 0.075 * open, w * 4, 4); g.stroke(); }
    g.restore();
  },
};
// Actinophrys: a foamy ball with stiff rays; grains run along them to the body.
export const sun = {
  body(g, c, v) {
    g.strokeStyle = c.m(0.5, 130, 0.65); g.lineWidth = 0.005; g.beginPath(); for (let k = 0; k < 46; k++) { const a = k / 46 * TAU + hash(v, k) * 0.08, l = 0.42 + 0.08 * hash(v, k + 50); g.moveTo(cos(a) * 0.18, sin(a) * 0.18); g.lineTo(cos(a) * l, sin(a) * l); } g.stroke();
    glass(g, c, () => el(g, 0, 0, 0.2), { a: 0.42, r: 0.2, edge: 0.007 });
    for (let k = 0; k < 44; k++) { const a = k * 2.4, d = 0.2 * sqrt((k + 0.5) / 44), s = 0.02 + 0.014 * d / 0.2; bead(g, cos(a) * d, sin(a) * d, s, s, 0, c.m(0.6, 95, 0.4), c.m(0.45, 0, 0.45)); } bead(g, 0, 0, 0.055, 0.055, 0, c.m(0.65, 10, 0.75), c.deep);
  },
  over(g, c, w, T, v, o, px) { g.fillStyle = "rgba(255,248,220,.85)"; g.beginPath(); for (let k = 0; k < 24; k++) { const a = (k * 2 + 1) / 46 * TAU + hash(v, k * 2 + 1) * 0.08, f = 1 - (T * 0.1 + hash(v, k + 9)) % 1, d = 0.2 + f * 0.24, r = max(0.0065, 0.7 / px); g.moveTo(cos(a) * d + r, sin(a) * d); g.arc(cos(a) * d, sin(a) * d, r, 0, TAU); } g.fill(); vacuole(g, 0.17, -0.12, 0.035, pump(T, 8), 0); },
};
// Foraminifer: chambers of chalk in a spiral, full of pores, and a net of threads where grains run both ways.
export const chambers = {
  under(g, c, w, T, v, o, px) { thin(g, 0.004, px, "rgba(255,250,232,.55)"); g.beginPath(); for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + 0.1, l = 0.42 + 0.09 * hash(v, k), b = a + 0.12 * sin(T * 0.25 + k); g.moveTo(cos(a) * 0.24, sin(a) * 0.24); g.quadraticCurveTo(cos(a) * 0.36, sin(a) * 0.36, cos(b) * l, sin(b) * l); g.moveTo(cos(a) * 0.34, sin(a) * 0.34); g.lineTo(cos(a + 0.2) * 0.42, sin(a + 0.2) * 0.42); } g.stroke(); },
  body(g, c, v) {
    const n = 13; for (let k = 0; k < n; k++) {
      const a = k * 0.62 + v, r = 0.028 * 1.115 ** k * 1.05, d = 0.03 + 0.0165 * k ** 1.05, x = cos(a) * d * 0.95, y = sin(a) * d * 0.95;
      glass(g, c, () => el(g, x, y, r * 1.25, r * 1.05, a), { a: 0.85, r: r * 1.25, x, y, edge: 0.009, halo: 0.008, inside() { g.fillStyle = "rgba(110,70,44,.4)"; const m = 6 + k * 3; for (let j = 0; j < m; j++) { const b = j * 2.4, e = r * sqrt(j / m); g.fillRect(x + cos(b) * e, y + sin(b) * e, 0.007, 0.007); } } }); gleam(g, x - r * 0.4, y - r * 0.4, r * 0.55);
    }
  },
};
// Radiolarian: a lattice ball of glass inside another, with long spines.
export const lattice = {
  body(g, c, v) {
    g.lineJoin = "round"; const spine = (a, l, w) => { g.beginPath(); g.moveTo(cos(a + w) * 0.27, sin(a + w) * 0.27); g.lineTo(cos(a) * l, sin(a) * l); g.lineTo(cos(a - w) * 0.27, sin(a - w) * 0.27); g.closePath(); g.fillStyle = c.m(0.95, 0, 0.8); g.fill(); g.strokeStyle = c.m(0.4, 0, 0.7); g.lineWidth = 0.005; g.stroke(); };
    for (let k = 0; k < 12; k++) spine(k / 12 * TAU + v * 0.2, k % 2 ? 0.4 : 0.5, 0.07); for (let k = 0; k < 40; k++) spine(k / 40 * TAU, 0.315, 0.012);
    const f = g.createRadialGradient(0, 0, 0.02, 0, 0, 0.28); f.addColorStop(0, "rgba(214,120,70,.75)"); f.addColorStop(0.45, "rgba(226,160,100,.35)"); f.addColorStop(1, c.m(0.7, 20, 0.3)); g.fillStyle = f; el(g, 0, 0, 0.28); g.fill();
    for (let k = 0; k < 91; k++) { const a = k * 2.39996, d = sqrt((k + 0.5) / 91), q = sqrt(max(0.05, 1 - d * d * 0.92)), x = cos(a) * d * 0.268, y = sin(a) * d * 0.268; g.save(); g.translate(x, y); g.rotate(a); g.scale(q, 1); loop(g, 6, b => [cos(b) * 0.0265, sin(b) * 0.0265]); g.strokeStyle = c.m(0.98, 0, 0.92); g.lineWidth = 0.0075; g.stroke(); g.restore(); }
    g.strokeStyle = c.m(0.4, 0, 0.75); g.lineWidth = 0.008; el(g, 0, 0, 0.28); g.stroke(); g.strokeStyle = c.m(1, 0, 0.6); g.lineWidth = 0.006; el(g, 0, 0, 0.12); g.stroke(); gleam(g, -0.1, -0.12, 0.1);
  },
};
// Trypanosome: a ribbon that swims by the waves of its membrane.
export const ribbon = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const y = x => sin(x * 9 - w * 2) * 0.05 * (1.1 - x) + sin(x * 3 - w) * 0.03, half = x => 0.052 * sqrt(max(0, 1 - ((x + 0.06) / 0.4) ** 2)), at = k => -0.45 + k * 0.034, wave = x => y(x) - half(x) - 0.045 * (0.6 + 0.4 * sin(x * 26 - w * 3)) * min(1, 3 * (x + 0.46));
    g.beginPath(); for (let k = 0; k <= 23; k++) g.lineTo(at(k), wave(at(k))); for (let k = 23; k >= 0; k--) g.lineTo(at(k), y(at(k))); g.closePath(); g.fillStyle = c.m(0.6, 100, 0.4); g.fill();
    thin(g, 0.012, px, c.line); g.beginPath(); for (let k = 0; k <= 23; k++) g.lineTo(at(k), wave(at(k))); for (let k = 1; k < 7; k++) { const x = 0.34 + k * 0.032; g.lineTo(x, y(x)); } g.stroke();
    g.beginPath(); for (let k = 0; k <= 23; k++) g.lineTo(at(k), y(at(k)) - half(at(k))); for (let k = 23; k >= 0; k--) g.lineTo(at(k), y(at(k)) + half(at(k))); g.closePath(); g.fillStyle = c.m(0.9, 35, 0.85); g.fill(); thin(g, 0.01, px, c.rim); g.stroke();
    bead(g, -0.02, y(-0.02), 0.055, 0.034, 0, c.m(0.45, 0, 0.8)); dot(g, -0.38, y(-0.38), 0.02, c.m(0.3, 0, 0.95));
  },
};
// Giardia: a face with two eyes, and four pairs of flagella.
export const face = {
  under(g, c, w, T, v, o, px) { thin(g, 0.011, px, c.line); g.beginPath(); for (const s of [-1, 1]) { whip(g, 0.2, s * 0.2, s * 1.9, 0.36, 0.04, 1.1, w * 2 * s, 12); whip(g, -0.05, s * 0.2, s * 2.4, 0.36, 0.045, 1.1, w * 3 * s, 12); whip(g, -0.18, s * 0.08, Math.PI - s * 0.35, 0.36, 0.04, 1.2, w * 3 * s + 1, 12); whip(g, -0.38, s * 0.02, Math.PI - s * 0.12, 0.3, 0.035, 1.1, w * 2 * s + 2, 12); } g.stroke(); },
  body(g, c, v) {
    glass(g, c, () => { g.beginPath(); g.moveTo(-0.46, 0); g.bezierCurveTo(-0.28, -0.1, -0.2, -0.27, 0.1, -0.27); g.bezierCurveTo(0.44, -0.27, 0.44, 0.27, 0.1, 0.27); g.bezierCurveTo(-0.2, 0.27, -0.28, 0.1, -0.46, 0); }, { a: 0.55, edge: 0.014, grain: 22, seed: v });
    for (const s of [-1, 1]) { el(g, 0.17, s * 0.11, 0.13, 0.095); g.fillStyle = c.m(0.6, 90, 0.4); g.fill(); g.strokeStyle = c.m(0.4, 0, 0.55); g.lineWidth = 0.01; g.stroke(); bead(g, 0.16, s * 0.105, 0.06, 0.048, 0, c.m(0.62, 0, 0.8), c.rim); dot(g, 0.16, s * 0.105, 0.022, c.m(0.25, 0, 0.9)); }
    g.strokeStyle = c.m(0.35, 0, 0.75); g.lineWidth = 0.012; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(0.24, s * 0.012); g.lineTo(-0.42, s * 0.01); } g.stroke(); g.lineWidth = 0.026; g.beginPath(); g.moveTo(-0.1, -0.075); g.quadraticCurveTo(-0.15, 0, -0.09, 0.075); g.stroke();
  },
};
