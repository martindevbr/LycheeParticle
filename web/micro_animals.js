// The smallest animals under the microscope: rotifer, water flea, copepod, brine shrimp, worm, tardigrade, hydra.
// The same kind of forms as in micro_algae.js.
import { TAU, sin, cos, abs, min, max, sqrt, hash, el, dot, loop, smooth, glass, bead, gleam, whip, fringe, thin, wash } from "./micro_kit.js";

const HALO = "rgba(255,247,226,.18)", BLACK = "rgba(24,14,18,.95)";
// A tube of changing width along a line: at(f) gives [x, y, half].
function tube(g, at, n) {
  const a = [], b = []; for (let k = 0; k <= n; k++) { const [x, y, h] = at(k / n), [x2, y2] = at(k / n + 0.01), l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l * h, ny = (x2 - x) / l * h; a.push([x + nx, y + ny]); b.push([x - nx, y - ny]); }
  g.beginPath(); for (const p of a) g.lineTo(p[0], p[1]); for (let k = n; k >= 0; k--) g.lineTo(b[k][0], b[k][1]); g.closePath();
}
const flesh = (g, c, px, a = 0.55) => { g.strokeStyle = HALO; g.lineWidth = 0.03; g.stroke(); g.fillStyle = c.m(0.85, 35, a); g.fill(); thin(g, 0.022, px, c.m(0.35, 0, 0.2)); g.stroke(); thin(g, 0.006, px, c.m(0.35, 0, 0.65)); g.stroke(); };

// Rotifer: two crowns that seem to turn as wheels, jaws that chew without end, a foot with toes.
export const rotifer = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const s = 1 + 0.035 * sin(T * 0.9), foot = sin(T * 0.6) * 0.05, at = f => [-0.5 + f * 0.86 * s, foot * (1 - f) ** 2, f < 0.32 ? 0.018 + f * 0.09 : f < 0.85 ? 0.05 + 0.115 * sin((f - 0.27) / 0.62 * 3.0) : 0.085 + (f - 0.85) * 0.24];
    g.strokeStyle = c.rim; thin(g, 0.012, px); g.beginPath(); for (const q of [-1, 1]) { g.moveTo(-0.49, foot); g.lineTo(-0.55, foot + q * 0.03); } g.stroke();
    tube(g, at, 26); flesh(g, c, px, 0.45);
    if (px > 60) { thin(g, 0.005, px, c.m(0.45, 0, 0.45)); g.beginPath(); for (const f of [0.08, 0.15, 0.22, 0.3, 0.42, 0.55, 0.68, 0.8]) { const [x, y, h] = at(f); g.moveTo(x, y - h); g.quadraticCurveTo(x + 0.02, y, x, y + h); } g.stroke(); }
    const X = f => at(f)[0]; bead(g, X(0.52), 0.02, 0.12, 0.06, 0, "rgba(140,150,60,.5)", c.m(0.5, 0, 0.45)); bead(g, X(0.44), -0.06, 0.075, 0.045, 0.2, c.m(0.7, 60, 0.75), c.core); dot(g, X(0.44), -0.06, 0.018, c.deep);
    const bite = 0.012 * abs(sin(w * 2)); for (const q of [-1, 1]) { bead(g, X(0.76), q * (0.02 + bite), 0.032, 0.018, q * 0.3, c.m(0.45, 0, 0.75)); } dot(g, X(0.93), -0.03, 0.013, "#d8343c"); dot(g, X(0.93), 0.03, 0.013, "#d8343c");
    const x = 0.36 * s + 0.005; for (const q of [-1, 1]) { const y = q * 0.085; el(g, x, y, 0.028, 0.07); g.fillStyle = c.m(0.6, 80, 0.75); g.fill(); thin(g, 0.008, px, c.rim); g.stroke(); thin(g, 0.007, px, c.m(0.5, 140, 0.85)); g.beginPath(); fringe(g, f => { const a = f * TAU; return [x + cos(a) * 0.028, y + sin(a) * 0.07, 0.75 + 0.3 * cos(a), sin(a) * 0.8]; }, px > 140 ? 26 : 16, 0.062, w * 3 * q, 3); g.stroke(); }
  },
};
// Water flea: a clear shell; inside, the gut, the legs that fan, the eggs, and a heart that beats fast.
export const flea = {
  flow: true,
  under(g, c, w, T, v, o, px) {
    const s = max(0, sin(w)) ** 2 * 0.17; thin(g, 0.017, px, c.m(0.7, 40, 0.85)); g.lineCap = "round"; g.beginPath(); g.moveTo(0.18, -0.1); g.lineTo(0.12, -0.27 - s * 0.6); const p = [0.12, -0.27 - s * 0.6];
    for (const [a, l] of [[-2.6 - s * 2, 0.2], [-1.9 - s * 2, 0.17]]) { g.moveTo(...p); g.lineTo(p[0] + cos(a) * l, p[1] + sin(a) * l); } g.stroke(); thin(g, 0.005, px, c.line); g.beginPath(); for (const [a, l] of [[-2.6 - s * 2, 0.2], [-1.9 - s * 2, 0.17]]) for (let k = 0; k < 5; k++) { const x = p[0] + cos(a) * l * (0.5 + k * 0.125), y = p[1] + sin(a) * l * (0.5 + k * 0.125); g.moveTo(x, y); g.lineTo(x + cos(a - 0.6) * 0.1, y + sin(a - 0.6) * 0.1); } g.stroke();
  },
  body(g, c, v) {
    g.strokeStyle = c.rim; g.lineWidth = 0.012; g.beginPath(); g.moveTo(-0.32, 0.03); g.lineTo(-0.52, 0.09); g.stroke();
    glass(g, c, () => { g.beginPath(); g.moveTo(-0.34, 0.04); g.bezierCurveTo(-0.33, -0.24, -0.06, -0.27, 0.1, -0.21); g.bezierCurveTo(0.24, -0.25, 0.4, -0.17, 0.38, -0.02); g.quadraticCurveTo(0.37, 0.05, 0.29, 0.1); g.lineTo(0.24, 0.05); g.bezierCurveTo(0.2, 0.3, -0.08, 0.33, -0.2, 0.22); g.quadraticCurveTo(-0.31, 0.14, -0.34, 0.04); }, { a: 0.3, edge: 0.009, halo: 0.03, inside() {
      g.strokeStyle = c.m(0.5, 100, 0.28); g.lineWidth = 0.0035; g.beginPath(); for (let k = -14; k < 16; k++) { g.moveTo(k * 0.034 - 0.3, -0.3); g.lineTo(k * 0.034 + 0.3, 0.35); g.moveTo(k * 0.034 + 0.3, -0.3); g.lineTo(k * 0.034 - 0.3, 0.35); } g.stroke();
    } });
    g.strokeStyle = "rgba(96,120,40,.72)"; g.lineWidth = 0.042; g.lineCap = "round"; g.beginPath(); g.moveTo(0.27, 0); g.bezierCurveTo(0.12, -0.12, -0.02, -0.02, -0.04, 0.08); g.bezierCurveTo(-0.06, 0.2, 0.02, 0.24, 0.07, 0.24); g.stroke(); g.strokeStyle = "rgba(60,70,20,.6)"; g.lineWidth = 0.014; g.stroke();
    for (let k = 0; k < 4 + v; k++) { const x = -0.2 + (k % 3) * 0.062, y = -0.1 + (k / 3 | 0) * 0.07; bead(g, x, y, 0.034, 0.031, 0, c.m(0.9, 20, 0.85), c.m(0.5, 0, 0.6)); dot(g, x + 0.008, y, 0.009, BLACK); }
  },
  over(g, c, w, T, v, o, px) {
    thin(g, 0.007, px, c.m(0.5, 120, 0.7)); g.beginPath(); for (let k = 0; k < 5; k++) { const x = 0.17 - k * 0.05, b = sin(w * 2 - k * 0.8) * 0.035; g.moveTo(x - 0.02, 0.06); g.quadraticCurveTo(x + b, 0.12, x + b * 1.6 - 0.01, 0.2); for (let j = 1; j < 4; j++) { const f = j / 4; g.moveTo(x + b * f * 1.5 - 0.01, 0.07 + f * 0.12); g.lineTo(x + b * f * 1.5 - 0.045, 0.1 + f * 0.12); } } g.stroke();
    const h = 0.8 + 0.25 * sin(w * 3); bead(g, 0.03, -0.155, 0.038 * h, 0.028 * (1.8 - h), 0.2, "rgba(232,96,80,.75)", "rgba(120,30,30,.7)");
    const e = 0.006 * sin(T * 3); dot(g, 0.3 + e, -0.075 + e, 0.036, BLACK); g.fillStyle = "rgba(255,250,235,.8)"; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.moveTo(0.3 + e + cos(a) * 0.035 + 0.007, -0.075 + e + sin(a) * 0.035); g.arc(0.3 + e + cos(a) * 0.035, -0.075 + e + sin(a) * 0.035, 0.007, 0, TAU); } g.fill();
  },
};
// Copepod: a drop with long antennae, one red eye and two bags of eggs.
export const drop = {
  flow: true,
  under(g, c, w, T, v, o, px) {
    const s = max(0, sin(w)) ** 6; g.lineCap = "round"; thin(g, 0.013, px, c.m(0.75, 40, 0.85)); g.beginPath(); for (const q of [-1, 1]) { g.moveTo(0.38, q * 0.04); g.bezierCurveTo(0.42, q * 0.2, 0.3 - s * 0.3, q * (0.34 - s * 0.12), 0.08 - s * 0.32, q * (0.46 - s * 0.26)); } g.stroke();
    thin(g, 0.008, px, c.line); g.beginPath(); for (const q of [-1, 1]) for (let k = 0; k < 5; k++) { const x = 0.22 - k * 0.055, a = q * (1.9 + 0.35 * sin(w * 2 - k * 0.7) + s * 0.7); g.moveTo(x, q * 0.09); g.lineTo(x + cos(a) * 0.12, q * 0.09 + sin(a) * 0.12); } g.stroke();
  },
  body(g, c, v) {
    g.strokeStyle = c.line; g.lineWidth = 0.006; g.beginPath(); for (const q of [-1, 1]) for (const a of [0.1, 0.25, 0.42]) { g.moveTo(-0.38, q * 0.022); g.lineTo(-0.38 - cos(a) * 0.14, q * (0.022 + sin(a) * 0.14)); } g.stroke();
    for (const q of [-1, 1]) for (let k = 0; k < 9; k++) bead(g, -0.17 - (k / 2 | 0) * 0.036, q * (0.085 + (k % 2) * 0.034), 0.021, 0.021, 0, c.m(0.85, 0, 0.85), c.m(0.45, 0, 0.6));
    glass(g, c, () => { g.beginPath(); g.moveTo(0.42, 0); g.bezierCurveTo(0.42, -0.13, 0.12, -0.17, -0.07, -0.08); g.lineTo(-0.13, -0.045); g.lineTo(-0.38, -0.028); g.lineTo(-0.38, 0.028); g.lineTo(-0.13, 0.045); g.lineTo(-0.07, 0.08); g.bezierCurveTo(0.12, 0.17, 0.42, 0.13, 0.42, 0); }, { a: 0.42, edge: 0.01, inside() { g.strokeStyle = c.m(0.4, 0, 0.5); g.lineWidth = 0.007; g.beginPath(); for (const x of [0.17, 0.1, 0.03, -0.04, -0.13, -0.2, -0.27, -0.33]) { g.moveTo(x, -0.16); g.quadraticCurveTo(x - 0.025, 0, x, 0.16); } g.stroke(); bead(g, 0.12, 0, 0.17, 0.034, 0, "rgba(130,140,50,.6)"); for (let k = 0; k < 5; k++) dot(g, 0.05 + k * 0.05, 0.05 * (k % 2 ? 1 : -1), 0.02, "rgba(255,150,60,.8)"); } });
    dot(g, 0.36, 0, 0.024, "#c81c24"); dot(g, 0.366, -0.007, 0.007, "#fff");
  },
};
// Brine shrimp: it swims on its back with eleven pairs of leaf legs, one after the other.
export const brine = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const bend = x => sin(x * 4 - T * 1.2) * 0.02; g.lineCap = "round";
    for (const q of [-1, 1]) { g.fillStyle = c.m(0.7, 80, 0.5); g.beginPath(); for (let k = 0; k < 11; k++) { const x = 0.27 - k * 0.033, a = q * (1.75 + 0.5 * sin(w * 2 - k * 0.55)), l = 0.13 + 0.05 * sin(k / 10 * 3.14), y = bend(x) + q * 0.03; g.moveTo(x, y); g.quadraticCurveTo(x + cos(a - 0.3 * q) * l * 0.7, y + sin(a - 0.3 * q) * l * 0.7, x + cos(a) * l, y + sin(a) * l); g.quadraticCurveTo(x + cos(a + 0.35 * q) * l * 0.6, y + sin(a + 0.35 * q) * l * 0.6, x - 0.01, y); } g.fill(); thin(g, 0.004, px, c.m(0.5, 20, 0.6)); g.stroke(); }
    tube(g, f => { const x = -0.46 + f * 0.84; return [x, bend(x), f < 0.45 ? 0.017 + f * 0.012 : 0.03 + 0.012 * sin((f - 0.45) * 5)]; }, 24); flesh(g, c, px, 0.75); thin(g, 0.012, px, "rgba(90,110,40,.7)"); g.beginPath(); for (let k = 0; k < 12; k++) { const x = -0.42 + k * 0.066; g.lineTo(x, bend(x)); } g.stroke();
    if (v < 2) bead(g, -0.13, bend(-0.13), 0.05, 0.05, 0, c.m(0.75, 0, 0.75), c.rim); bead(g, 0.37, bend(0.37), 0.055, 0.045, 0, c.m(0.9, 30, 0.85), c.rim); thin(g, 0.012, px, c.rim); g.beginPath(); for (const q of [-1, 1]) { g.moveTo(0.38, bend(0.38)); g.lineTo(0.4, bend(0.4) + q * 0.085); } g.stroke(); for (const q of [-1, 1]) dot(g, 0.402, bend(0.4) + q * 0.09, 0.023, BLACK); dot(g, 0.41, bend(0.4), 0.009, BLACK);
    thin(g, 0.007, px, c.line); g.beginPath(); for (const q of [-1, 1]) { g.moveTo(-0.46, bend(-0.46)); g.lineTo(-0.52, bend(-0.46) + q * 0.035); g.moveTo(0.42, bend(0.4) + q * 0.02); g.quadraticCurveTo(0.48, q * 0.05, 0.47, q * 0.12); } g.stroke();
  },
};
// Nematode: it bends only up and down, so it lashes in waves; the gut and the pumping throat show through.
export const worm = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const y = f => sin(f * 6.5 - w) * 0.085 * (0.75 + 0.25 * cos(f * 6)), at = f => [-0.46 + f * 0.92, y(f), 0.042 * min(1, (f * 5 + 0.02) ** 0.8, ((1 - f) * 16 + 0.3))];
    tube(g, at, 34); flesh(g, c, px, 0.6); const line = (a, b, wide, color) => { thin(g, wide, px, color); g.lineCap = "round"; g.beginPath(); for (let k = 0; k <= 16; k++) { const f = a + (b - a) * k / 16; g.lineTo(-0.46 + f * 0.92, y(f)); } g.stroke(); };
    line(0.12, 0.74, 0.03, "rgba(150,116,70,.5)"); line(0.76, 0.98, 0.014, c.m(0.45, 0, 0.7)); const p = 1 + 0.25 * sin(w * 3); for (const f of [0.78, 0.87]) bead(g, -0.46 + f * 0.92, y(f), 0.026 * p, 0.022, 0, c.m(0.5, 0, 0.6)); for (let k = 0; k < 4; k++) { const f = 0.38 + k * 0.05; bead(g, -0.46 + f * 0.92, y(f) + 0.008, 0.02, 0.015, 0, "rgba(255,250,232,.75)", c.m(0.5, 0, 0.5)); }
  },
};
// Tardigrade: eight stout legs with claws, stepping one after the other.
export const bear = {
  flow: true,
  under(g, c, w, T, v, o, px, s) {
    const go = s.act === 3 ? 0.4 : 1; for (const far of [1, 0]) for (let k = 0; k < 4; k++) {
      const a = w * go - k * 1.5 + far * 3.14, x = -0.29 + k * 0.165 + far * 0.035, step = sin(a) * 0.045, up = max(0, cos(a)) * 0.03, y = 0.265 - up - far * 0.03;
      g.beginPath(); g.moveTo(x - 0.055, 0.07); g.quadraticCurveTo(x - 0.06 + step, 0.2, x - 0.035 + step, y); g.lineTo(x + 0.03 + step, y); g.quadraticCurveTo(x + 0.06 + step, 0.18, x + 0.06, 0.07); g.closePath(); g.fillStyle = c.m(far ? 0.6 : 0.85, 25, 0.85); g.fill(); thin(g, 0.009, px, c.rim); g.stroke();
      thin(g, 0.007, px, c.m(0.3, 0, 0.9)); g.beginPath(); for (let j = 0; j < 4; j++) { const q = x - 0.028 + step + j * 0.018; g.moveTo(q, y); g.quadraticCurveTo(q + 0.012, y + 0.02, q + 0.004, y + 0.036); } g.stroke();
    }
  },
  body(g, c, v) {
    glass(g, c, () => { g.beginPath(); g.moveTo(-0.45, 0.07); g.bezierCurveTo(-0.45, -0.1, -0.34, -0.18, -0.24, -0.17); g.quadraticCurveTo(-0.17, -0.215, -0.08, -0.195); g.quadraticCurveTo(0.02, -0.225, 0.1, -0.18); g.quadraticCurveTo(0.2, -0.19, 0.27, -0.13); g.bezierCurveTo(0.38, -0.15, 0.47, -0.06, 0.465, 0.02); g.bezierCurveTo(0.46, 0.1, 0.36, 0.11, 0.28, 0.1); g.bezierCurveTo(0.1, 0.17, -0.2, 0.17, -0.45, 0.07); }, { a: 0.62, edge: 0.012, grain: 30, seed: v, inside() {
      g.fillStyle = "rgba(96,110,46,.5)"; g.beginPath(); g.ellipse(-0.06, -0.01, 0.24, 0.075, 0, 0, TAU); g.fill(); g.lineWidth = 0.008; g.strokeStyle = c.m(0.42, 0, 0.6); g.beginPath(); for (const x of [-0.27, -0.09, 0.09, 0.25]) { g.moveTo(x, -0.2); g.quadraticCurveTo(x + 0.035, -0.03, x + 0.005, 0.15); } g.stroke();
      g.strokeStyle = "rgba(255,250,230,.35)"; g.beginPath(); for (const x of [-0.255, -0.075, 0.105, 0.265]) { g.moveTo(x, -0.2); g.quadraticCurveTo(x + 0.035, -0.03, x + 0.005, 0.15); } g.stroke();
      bead(g, 0.27, 0, 0.042, 0.036, 0, c.m(0.55, 0, 0.7), c.deep); g.strokeStyle = c.m(0.35, 0, 0.7); g.lineWidth = 0.01; g.beginPath(); g.moveTo(0.31, 0.005); g.lineTo(0.45, 0.025); g.moveTo(0.33, -0.02); g.lineTo(0.43, 0.01); g.stroke();
    } });
    bead(g, 0.465, 0.03, 0.017, 0.027, 0, c.m(0.7, 30, 0.95), c.rim); dot(g, 0.37, -0.055, 0.017, BLACK); gleam(g, -0.15, -0.12, 0.1);
  },
};
// Hydra: a tube of two layers on a sticky foot; its arms hang, curl and sting.
export const hydra = {
  flow: true,
  over(g, c, w, T, v, o, px, s) {
    const q = 0.5 + 0.5 * sin(T * 0.13 + v * 2), L = 0.42 + 0.12 * q, bend = f => sin(T * 0.22 + f * 2) * 0.05 * f, eat = s.act === 2, top = -0.48 + L, y1 = bend(1); g.lineCap = "round";
    for (const [wide, color] of [[0.026, c.rim], [0.018, c.m(0.9, 45, 0.9)]]) { thin(g, wide, px, color); g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42, l = (0.3 + 0.18 * hash(v, k)) * (0.75 + 0.25 * sin(T * 0.3 + k * 1.9)); for (let j = 0; j <= 9; j++) { const f = j / 9, b = a + sin(T * 0.4 + k * 2 + f * 2.5) * 0.5 * f + (eat ? -a * 1.6 * f : 0), x = top + cos(b) * l * f, y = y1 + sin(a) * 0.05 + sin(b) * l * f; if (j) g.lineTo(x, y); else g.moveTo(x, y); } } g.stroke(); }
    if (px > 90) { g.fillStyle = "rgba(255,250,226,.85)"; g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42, l = (0.3 + 0.18 * hash(v, k)) * (0.75 + 0.25 * sin(T * 0.3 + k * 1.9)); for (let j = 2; j <= 9; j++) { const f = j / 9, b = a + sin(T * 0.4 + k * 2 + f * 2.5) * 0.5 * f + (eat ? -a * 1.6 * f : 0), x = top + cos(b) * l * f, y = y1 + sin(a) * 0.05 + sin(b) * l * f; g.moveTo(x + 0.009, y); g.arc(x, y, 0.009, 0, TAU); } } g.fill(); }
    if (v !== 1) { const f = 0.45, x = -0.48 + L * f, y = bend(f), l = 0.1 + 0.03 * sin(T * 0.2); tube(g, e => [x + e * l * 0.5, y + e * l, 0.032 - e * 0.008], 8); flesh(g, c, px, 0.8); thin(g, 0.009, px, c.solid); g.beginPath(); for (let k = -2; k < 3; k++) { g.moveTo(x + l * 0.5, y + l); g.lineTo(x + l * 0.5 + 0.02 + k * 0.02, y + l + 0.06 - abs(k) * 0.008); } g.stroke(); }
    tube(g, f => [-0.48 + f * L, bend(f), 0.036 + 0.024 * sin(f * 2.6) + (eat ? 0.03 * Math.exp(-(((f - 0.6) / 0.2) ** 2)) : 0) + (f < 0.04 ? 0.014 : 0)], 20); flesh(g, c, px, 0.6);
    thin(g, 0.03, px, c.m(0.55, 0, 0.35)); g.beginPath(); for (let k = 1; k < 12; k++) g.lineTo(-0.48 + k / 12 * L, bend(k / 12)); g.stroke(); bead(g, top + 0.015, y1, 0.026, 0.034, 0, c.m(0.8, 40, 0.95), c.rim);
  },
};
