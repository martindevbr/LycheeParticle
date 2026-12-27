// Algae and cyanobacteria under the microscope. A form has body(g, c, v, o, px), painted once per variant v
// and kept, and may have under / over (g, c, w, T, v, o, px, s), painted for every picture: w is a phase
// that turns once a second, T seconds, s the state of the microbe (micro.js).
import { TAU, sin, cos, abs, min, max, sqrt, hash, wash, el, dot, loop, smooth, pill, glass, grains, bead, gleam, whip, fringe, thin } from "./micro_kit.js";

const GREEN = (a, f = 1) => `rgba(${70 * f | 0},${150 * f | 0},${52 * f | 0},${a})`, RED = "rgba(226,64,38,.95)";

// A chain of cells of one thread: discs of Oscillatoria, grains of sulfur in Beggiatoa.
export const thread = {
  body(g, c, v, o) {
    const n = o.cells || 16, r = o.r || 0.055, bend = x => sin(x * 3 + v * 2) * 0.03 * (o.bend ?? 1);
    const path = () => { g.beginPath(); for (let k = 0; k <= 24; k++) { const x = -0.48 + k * 0.04; g.lineTo(x, bend(x) - r * (k === 24 || !k ? 0.55 : 1)); } for (let k = 24; k >= 0; k--) { const x = -0.48 + k * 0.04; g.lineTo(x, bend(x) + r * (k === 24 || !k ? 0.55 : 1)); } g.closePath(); };
    glass(g, c, path, { a: o.a || 0.75, grain: 0, edge: 0.01, inside() {
      g.lineWidth = 0.005; g.strokeStyle = c.m(0.4, 0, 0.6); g.beginPath();
      for (let k = 1; k < n; k++) { const x = -0.48 + k / n * 0.96, y = bend(x); g.moveTo(x, y - r); g.lineTo(x, y + r); } g.stroke();
      if (o.sulfur) for (let k = 0; k < 46; k++) { const x = -0.46 + hash(v, k) * 0.92, y = bend(x) + (hash(v, k + 60) - 0.5) * r * 1.4, s = 0.008 + hash(v, k + 9) * 0.009; dot(g, x, y, s, "rgba(40,36,30,.7)"); dot(g, x - s * 0.2, y - s * 0.25, s * 0.6, "rgba(255,250,214,.95)"); }
      else for (let k = 0; k < n * 3; k++) { const x = -0.47 + (k + 0.5) / n / 3 * 0.94; dot(g, x, bend(x) + (k % 3 - 1) * r * 0.5, 0.006, c.m(0.45, 0, 0.5)); }
    } });
  },
};
// Necklaces: Nostoc and Anabaena. Each tenth cell or so is a clear, thick heterocyst that binds nitrogen.
export const necklace = {
  body(g, c, v, o) {
    const n = o.n || 16, curl = o.curl || 0, p = [];
    let x = 0, y = 0, a = v; const r = 0.5 / n * (curl ? 1.25 : 1);
    for (let k = 0; k < n; k++) { p.push([x, y]); a = curl ? a + sin(k * 0.55 + v) * curl : sin(k * 0.5 + v) * 0.16; x += cos(a) * r * 1.86; y += sin(a) * r * 1.86; }
    const mx = (max(...p.map(q => q[0])) + min(...p.map(q => q[0]))) / 2, my = (max(...p.map(q => q[1])) + min(...p.map(q => q[1]))) / 2;
    if (curl) { g.lineCap = g.lineJoin = "round"; g.strokeStyle = c.m(0.5, 120, 0.13); for (const w of [r * 6, r * 4]) { g.lineWidth = w; g.beginPath(); for (const q of p) g.lineTo(q[0] - mx, q[1] - my); g.stroke(); } }
    p.forEach(([X, Y], k) => {
      const het = k % 7 === 4 - v, s = het ? r * 1.25 : r * (0.94 + 0.08 * hash(v, k)); X -= mx; Y -= my;
      glass(g, c, () => el(g, X, Y, s), { a: het ? 0.32 : 0.85, r: s, x: X, y: Y, edge: het ? r * 0.3 : r * 0.17, halo: r * 0.4 });
      if (!het) for (let j = 0; j < 4; j++) dot(g, X + cos(j * 1.6 + k) * s * 0.45, Y + sin(j * 1.6 + k) * s * 0.45, s * 0.16, c.m(0.42, 0, 0.6)); else for (const q of [-1, 1]) dot(g, X + q * s * 0.8, Y, s * 0.2, "rgba(255,252,230,.8)");
    });
  },
};
// The open screw of Spirulina: the far side of each turn is dimmer.
export const screw = {
  under(g, c, w, T, v, o, px) {
    const turns = o.turns || 5, at = f => [-0.48 + f * 0.96, sin(f * turns * TAU + w * 0.5) * 0.11];
    g.lineCap = g.lineJoin = "round";
    for (const [wide, color] of [[0.075, c.rim], [0.058, c.solid], [0.022, c.m(0.6, 110, 0.65)]]) { g.lineWidth = wide; g.strokeStyle = color; g.beginPath(); for (let k = 0; k <= 110; k++) { const [x, y] = at(k / 110); g.lineTo(x, y); } g.stroke(); }
    if (px < 70) return;
    thin(g, 0.005, px, c.m(0.35, 0, 0.6)); g.beginPath(); for (let k = 1; k < 48; k++) { const [x, y] = at(k / 48), [x2, y2] = at(k / 48 + 0.004), l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l * 0.027, ny = (x2 - x) / l * 0.027; g.moveTo(x - nx, y - ny); g.lineTo(x + nx, y + ny); } g.stroke();
  },
};
// Many small cells in one jelly, dark with gas: the scum of Microcystis.
export const colony = {
  body(g, c, v) {
    const edge = a => 0.42 + 0.05 * sin(a * 3 + v) + 0.04 * sin(a * 5 + v * 2);
    loop(g, 40, a => [cos(a) * edge(a) * 1.1, sin(a) * edge(a)]); g.fillStyle = c.m(0.5, 120, 0.14); g.fill(); g.strokeStyle = c.m(0.5, 120, 0.22); g.lineWidth = 0.01; g.stroke();
    for (let k = 0; k < 74; k++) {
      const a = k * 2.39996, d = sqrt((k + 0.5) / 74) * edge(a) * 0.86, x = cos(a) * d * 1.1, y = sin(a) * d, r = 0.034 + 0.006 * hash(v, k);
      bead(g, x, y, r, r, 0, c.m(0.95, 10, 0.8), c.m(0.4, 0, 0.7)); dot(g, x + 0.008, y + 0.006, r * 0.4, c.m(0.32, 0, 0.6)); dot(g, x - r * 0.35, y - r * 0.4, r * 0.24, "rgba(255,252,226,.75)");
      if (k % 9 === v) { bead(g, x + r * 1.1, y, r * 0.9, r * 0.9, 0, c.m(0.95, 10, 0.8), c.m(0.4, 0, 0.7)); }
    }
  },
};
// A single round alga with a cup of chloroplast: Chlorella (some hold four daughters), zooxanthella, snow alga.
export const ball = {
  body(g, c, v, o) {
    const R = o.r || 0.45;
    if (o.wall) { g.lineWidth = o.wall; g.strokeStyle = c.m(0.5, 130, 0.4); el(g, 0, 0, R + o.wall / 2); g.stroke(); for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; dot(g, cos(a) * (R + o.wall), sin(a) * (R + o.wall), 0.014, c.m(0.5, 130, 0.5)); } }
    if (o.split && v === 2) { glass(g, c, () => el(g, 0, 0, R), { a: 0.18, grain: 5 }); for (let k = 0; k < 4; k++) { const x = cos(k * 1.571 + 0.4) * 0.2, y = sin(k * 1.571 + 0.4) * 0.2; glass(g, c, () => el(g, x, y, 0.18, 0.17), { a: 0.8, r: 0.18, x, y, edge: 0.012, halo: 0, grain: 6, seed: k }); } return; }
    glass(g, c, () => el(g, 0, 0, R, R * 0.97), { a: o.a || 0.5, grain: 18, seed: v + 3, inside() {
      if (o.cup) { const x = cos(v * 2 + 0.6) * R * 0.52, y = sin(v * 2 + 0.6) * R * 0.52; g.fillStyle = c.m(0.72, 0, 0.7); g.beginPath(); g.arc(0, 0, R * 0.94, 0, TAU); g.moveTo(x + R * 0.46, y); g.ellipse(x, y, R * 0.46, R * 0.4, v, 0, TAU); g.fill("evenodd"); }
      if (o.lobes) for (let k = 0; k < 13; k++) { const a = k * 2.4 + v, d = R * sqrt(k / 13) * 0.82; bead(g, cos(a) * d, sin(a) * d, 0.1, 0.062, a, c.m(0.72, 0, 0.6), c.m(0.45, 0, 0.35)); }
      if (o.oil) for (let k = 0; k < 9; k++) { const a = k * 2.4 + v, d = R * sqrt(k / 9) * 0.75, s = 0.05 + 0.05 * hash(v, k); bead(g, cos(a) * d, sin(a) * d, s, s, 0, c.m(1, 10, 0.75), c.m(0.55, 0, 0.6)); dot(g, cos(a) * d - s * 0.3, sin(a) * d - s * 0.35, s * 0.22, "rgba(255,244,226,.85)"); }
    } });
    const a = v + 2.4; bead(g, cos(a) * R * 0.42, sin(a) * R * 0.42, 0.085, 0.085, 0, c.m(0.6, 105, 0.75), c.m(0.4, 0, 0.7));
    gleam(g, -R * 0.4, -R * 0.45, R * 0.3);
  },
};
// The smallest green being: rings of membrane, no more.
export const pico = {
  body(g, c, v) {
    glass(g, c, () => el(g, 0, 0, 0.42, 0.34, v * 0.3), { a: 0.6, r: 0.42, edge: 0.03, halo: 0.12, inside() { g.lineWidth = 0.028; for (const r of [0.3, 0.22, 0.14]) { g.strokeStyle = c.m(0.5, 0, 0.6); el(g, 0, 0, r, r * 0.8, v * 0.3); g.stroke(); } } });
  },
};
// Volvox: hundreds of cells on a turning ball, joined by threads, the daughters inside.
const SHELL = Array.from({ length: 170 }, (_, k) => { const y = 1 - (k + 0.5) / 85, r = sqrt(1 - y * y), a = k * 2.39996; return [r * cos(a), y, r * sin(a)]; });
export const globe = {
  flow: true,
  body(g, c) {
    const f = g.createRadialGradient(-0.1, -0.12, 0.05, 0, 0, 0.47); f.addColorStop(0, c.m(0.5, 130, 0.1)); f.addColorStop(0.8, c.m(0.7, 70, 0.2)); f.addColorStop(0.97, c.m(0.8, 40, 0.42)); f.addColorStop(1, c.m(0.6, 110, 0.12));
    g.fillStyle = f; el(g, 0, 0, 0.47); g.fill(); g.strokeStyle = "rgba(255,250,226,.35)"; g.lineWidth = 0.008; g.stroke();
  },
  over(g, c, w, T, v, o, px) {
    const a = T * 0.35, C = cos(a), S = sin(a), R = 0.455, s = max(0.0105, 0.9 / px), young = 3 + v;
    for (let k = 0; k < young; k++) {
      const b = k * 2.1 + v, X = cos(b) * 0.22, Z = sin(b) * 0.22, x = X * C + Z * S, y = sin(k * 2.7 + v) * 0.17, z = Z * C - X * S, r = 0.095 + 0.02 * (k % 2);
      g.fillStyle = c.m(0.62, 0, 0.42 + z * 0.8); el(g, x, y, r); g.fill(); g.strokeStyle = c.m(0.42, 0, 0.3); g.lineWidth = 0.012; g.stroke();
      if (px > 90) { g.fillStyle = c.m(0.9, 50, 0.7); g.beginPath(); for (let j = 0; j < 14; j++) { const q = j * 2.4 - a * 2, d = r * sqrt(j / 14) * 0.92; g.rect(x + cos(q) * d - 0.006, y + sin(q) * d - 0.006, 0.012, 0.012); } g.fill(); }
    }
    for (const side of px > 130 ? [-1, 1] : [1]) {
      g.fillStyle = side < 0 ? c.m(0.7, 10, 0.4) : c.m(0.5, 0, 0.95); g.beginPath();
      const last = []; for (const [x, y, z] of SHELL) { const Z = z * C - x * S; if (Z * side < 0) continue; const X = (x * C + z * S) * R, Y = y * R, q = s * (0.85 + 0.35 * abs(Z)); if (px < 240) g.rect(X - q * 0.85, Y - q * 0.85, q * 1.7, q * 1.7); else { g.moveTo(X + q, Y); g.arc(X, Y, q, 0, TAU); } if (side > 0) last.push(X, Y); }
      g.fill();
      if (side > 0 && px > 150) { thin(g, 0.002, px, c.m(0.6, 90, 0.28)); g.beginPath(); for (let k = 0; k + 27 < last.length; k += 2) for (const j of [16, 26]) if (Math.hypot(last[k] - last[k + j], last[k + 1] - last[k + j + 1]) < 0.13) { g.moveTo(last[k], last[k + 1]); g.lineTo(last[k + j], last[k + j + 1]); } g.stroke(); }
    }
    if (px > 110) { thin(g, 0.003, px, c.faint); g.beginPath(); fringe(g, f => { const q = f * TAU + a * 0.2, x = cos(q), y = sin(q); return [x * 0.468, y * 0.468, x, y]; }, 64, 0.035, w * 3, 6); g.stroke(); }
  },
};
// Chlamydomonas swims a breast stroke with two flagella.
export const breast = {
  under(g, c, w, T, v, o, px) {
    thin(g, 0.012, px, c.line); g.beginPath();
    for (const s of [-1, 1]) { const b = sin(w * 2), a = s * (0.75 + 0.7 * b); g.moveTo(0.22, s * 0.03); g.bezierCurveTo(0.36, s * 0.05, 0.3 + cos(a) * 0.25, sin(a) * 0.3, 0.26 + cos(a * 1.5) * 0.32, sin(a * 1.2) * 0.4 + s * 0.04 * cos(w * 2)); } g.stroke();
  },
  body(g, c, v) {
    glass(g, c, () => el(g, -0.08, 0, 0.32, 0.26), { a: 0.42, r: 0.34, x: -0.08, grain: 10, seed: v, inside() {
      g.fillStyle = c.m(0.78, 0, 0.78); g.beginPath(); g.moveTo(0.15, -0.26); g.bezierCurveTo(-0.52, -0.42, -0.52, 0.42, 0.15, 0.26); g.bezierCurveTo(0.02, 0.17, -0.06, 0.12, -0.06, 0); g.bezierCurveTo(-0.06, -0.12, 0.02, -0.17, 0.15, -0.26); g.fill();
    } });
    bead(g, -0.24, 0, 0.065, 0.065, 0, c.m(0.7, 90, 0.85), c.deep); bead(g, 0.03, 0, 0.075, 0.075, 0, c.m(0.4, 140, 0.6), c.core); dot(g, 0.02, -0.18, 0.03, RED); gleam(g, -0.14, -0.14, 0.08);
  },
};
// Euglena bends as it swims; the red spot shades its eye.
export const euglena = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    const bend = x => sin(T * 1.1 + x * 3.2) * 0.045, fat = 1 + 0.12 * sin(T * 0.7), half = x => max(0, (x < -0.2 ? (x + 0.5) / 0.3 : 1) ** 0.8 * (x > 0.15 ? sqrt(max(0, 1 - ((x - 0.15) / 0.23) ** 2)) : 1)) * 0.115 * (1 + (fat - 1) * cos(x * 5));
    thin(g, 0.01, px, c.line); g.beginPath(); whip(g, 0.34, bend(0.34), 0.25 * sin(T * 0.8), 0.42, 0.055, 1.6, w * 3, 16); g.stroke();
    const at = k => k < 34 ? -0.5 + k * 0.024 : 0.316 + (k - 34) * 0.0104; g.beginPath(); for (let k = 0; k <= 40; k++) g.lineTo(at(k), bend(at(k)) - half(at(k))); for (let k = 40; k >= 0; k--) g.lineTo(at(k), bend(at(k)) + half(at(k))); g.closePath();
    g.strokeStyle = "rgba(255,247,226,.2)"; g.lineWidth = 0.04; g.stroke(); g.fillStyle = wash(g, c); g.fill(); thin(g, 0.012, px, c.rim); g.stroke();
    g.fillStyle = c.m(0.62, 0, 0.72); g.beginPath(); for (let k = 0; k < 19; k++) { const x = -0.33 + k * 0.03, y = bend(x) + sin(k * 2.4) * half(x) * 0.68; g.moveTo(x + 0.036, y); g.ellipse(x, y, 0.036, 0.021, k * 0.9, 0, TAU); } g.fill();
    if (px > 80) { thin(g, 0.004, px, c.m(0.6, 110, 0.4)); g.beginPath(); for (let k = 0; k < 13; k++) { const x = -0.38 + k * 0.055, h = half(x); g.moveTo(x, bend(x) - h); g.quadraticCurveTo(x + 0.05, bend(x), x + 0.07, bend(x + 0.07) + half(x + 0.07)); } g.stroke(); }
    bead(g, -0.08, bend(-0.08), 0.055, 0.05, 0, c.m(0.45, 140, 0.75), c.deep); bead(g, 0.25, bend(0.25) + 0.02, 0.035, 0.03, 0, "rgba(240,250,235,.65)"); dot(g, 0.28, bend(0.28) - 0.035, 0.024, RED);
  },
};
// Boat of ribbed glass (Navicula), or the round pillbox of a centric diatom.
const boat = (g, L, h) => () => { g.beginPath(); g.moveTo(-L, 0); g.bezierCurveTo(-L * 0.62, -h * 1.02, -L * 0.3, -h, 0, -h); g.bezierCurveTo(L * 0.3, -h, L * 0.62, -h * 1.02, L, 0); g.bezierCurveTo(L * 0.62, h * 1.02, L * 0.3, h, 0, h); g.bezierCurveTo(-L * 0.3, h, -L * 0.62, h * 1.02, -L, 0); };
export const diatom = {
  body(g, c, v) {
    const plast = (x, y, rx, ry, a) => bead(g, x, y, rx, ry, a, c.m(0.85, 0, 0.72), c.m(0.55, 0, 0.5));
    if (v === 2) {
      glass(g, c, () => el(g, 0, 0, 0.45), { a: 0.3, edge: 0.022, inside() {
        for (let k = 0; k < 16; k++) { const a = k * 2.4, d = 0.08 + 0.29 * sqrt(k / 16); plast(cos(a) * d, sin(a) * d, 0.05, 0.032, a); }
        g.fillStyle = "rgba(255,250,226,.5)"; for (let r = 1; r < 13; r++) { const n = r * 6; for (let k = 0; k < n; k++) { const a = k / n * TAU + r * 0.13; g.fillRect(cos(a) * r * 0.034 - 0.006, sin(a) * r * 0.034 - 0.006, 0.012, 0.012); } }
      } });
      g.lineWidth = 0.006; g.strokeStyle = "rgba(255,250,226,.6)"; g.beginPath(); for (let k = 0; k < 72; k++) { const a = k / 72 * TAU; g.moveTo(cos(a) * 0.41, sin(a) * 0.41); g.lineTo(cos(a) * 0.45, sin(a) * 0.45); } g.stroke(); gleam(g, -0.18, -0.2, 0.13); return;
    }
    const L = 0.49, h = v ? 0.13 : 0.165, path = boat(g, L, h);
    glass(g, c, path, { a: 0.3, edge: 0.014, inside() {
      for (const s of [-1, 1]) { plast(-0.02, s * h * 0.62, 0.3, h * 0.24, 0); } bead(g, 0, 0, 0.05, 0.045, 0, c.m(0.5, 120, 0.8), c.core);
      for (const [x, y] of [[-0.24, 0], [0.24, 0]]) { bead(g, x, y, 0.032, 0.032, 0, "rgba(255,226,140,.85)", c.deep); }
      g.lineWidth = 0.0055; for (const [shift, color] of [[0, c.m(0.35, 0, 0.62)], [0.0055, "rgba(255,251,232,.62)"]]) { g.strokeStyle = color; g.beginPath(); for (let k = -27; k <= 27; k++) { const x = k * 0.0165 + shift, lean = x * 0.12; for (const s of [-1, 1]) { g.moveTo(x, s * h); g.lineTo(x - lean, s * (abs(k) < 3 ? h * 0.52 : h * 0.17)); } } g.stroke(); }
    } });
    g.strokeStyle = "rgba(255,252,236,.85)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(-L * 0.93, 0); g.lineTo(-0.028, 0); g.moveTo(0.028, 0); g.lineTo(L * 0.93, 0); g.stroke(); g.strokeStyle = c.rim; g.lineWidth = 0.004; g.stroke(); dot(g, -0.028, 0, 0.011, c.rim); dot(g, 0.028, 0, 0.011, c.rim);
  },
};
// Ribbons of ice diatoms, side by side as planks.
export const planks = {
  body(g, c, v) {
    const n = 8;
    for (let k = 0; k < n; k++) {
      const x = -0.43 + k * 0.123, y = sin(k * 0.6 + v) * 0.03; g.save(); g.translate(x, y); g.rotate(1.571 + sin(k * 0.6 + v) * 0.06);
      glass(g, c, () => { g.beginPath(); g.roundRect(-0.2, -0.058, 0.4, 0.116, 0.05); }, { a: 0.36, r: 0.2, edge: 0.01, halo: 0.02, inside() {
        for (const s of [-1, 1]) bead(g, s * 0.09, 0, 0.065, 0.034, 0, c.m(0.85, 0, 0.75), c.m(0.55, 0, 0.5));
        g.strokeStyle = "rgba(255,251,232,.55)"; g.lineWidth = 0.005; g.beginPath(); for (let j = -9; j <= 9; j++) { g.moveTo(j * 0.02, -0.058); g.lineTo(j * 0.02, 0.058); } g.stroke();
      } }); g.restore();
    }
  },
};
// Micrasterias: two mirrored halves cut into lobes, the nucleus in the bridge.
export const star = {
  body(g, c, v) {
    const half = s => { const p = [[0.02, 0.05]]; const lobes = [[0.32, 5], [0.92, 7], [1.57, 7]]; for (const [a, n] of lobes) for (const [q, m] of [[-0.24, 0.28], [-0.2, 0.46], [-0.1, 0.42], [-0.03, 0.47], [0, 0.36], [0.03, 0.47], [0.1, 0.42], [0.2, 0.46], [0.24, 0.28]]) { const b = a - 0.12 + q * 1.05; p.push([sin(b) * m, cos(b) * m * (a > 1.5 ? 0.98 : 1)]); }
      const all = p.map(([x, y]) => [max(0.012, y), x]), low = all.slice().reverse().map(([x, y]) => [x, -y]); return all.concat(low).map(([x, y]) => [x * s, y]); };
    for (const s of [-1, 1]) {
      const pts = half(s), path = () => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); };
      glass(g, c, path, { a: 0.62, r: 0.5, edge: 0.01, inside() {
        g.strokeStyle = c.m(0.6, 0, 0.55); g.lineWidth = 0.028; g.beginPath(); for (const a of [-1.45, -0.9, -0.32, 0.32, 0.9, 1.45]) { g.moveTo(s * 0.05, 0); g.lineTo(s * cos(a) * 0.36, sin(a) * 0.36); } g.stroke();
        for (let k = 0; k < 12; k++) dot(g, s * (0.07 + 0.25 * hash(v, k)), (hash(v, k + 30) - 0.5) * 0.45, 0.018, c.m(0.7, 90, 0.7));
      } });
    }
    bead(g, 0, 0, 0.055, 0.06, 0, c.m(0.4, 150, 0.8), c.core);
  },
};
// A dinoflagellate in plates of armour; one flagellum waves in the belt, one trails.
export const armour = {
  under(g, c, w, T, v, o, px) { thin(g, 0.011, px, c.line); g.beginPath(); whip(g, -0.24, 0.02, Math.PI, 0.5, 0.05, 1.5, w * 2, 16); g.stroke(); },
  body(g, c, v) {
    const top = [[0.03, -0.34], [0.14, -0.33], [0.3, -0.2], [0.42, -0.06], [0.42, 0.06], [0.3, 0.2], [0.14, 0.33], [0.03, 0.34]], low = [[-0.05, -0.34], [-0.17, -0.31], [-0.33, -0.16], [-0.4, -0.13], [-0.32, 0], [-0.4, 0.13], [-0.33, 0.16], [-0.17, 0.31], [-0.05, 0.34]];
    for (const p of [top, low]) { const path = () => { g.beginPath(); for (const q of p) g.lineTo(...q); g.closePath(); }; glass(g, c, path, { a: 0.62, r: 0.45, edge: 0.013, grain: 16, seed: v, inside() {
      for (let k = 0; k < 14; k++) bead(g, (hash(v, k) - 0.5) * 0.66, (hash(v, k + 40) - 0.5) * 0.5, 0.05, 0.028, k, c.m(0.72, 0, 0.55));
      g.strokeStyle = "rgba(255,240,214,.5)"; g.lineWidth = 0.007; g.beginPath(); for (const [a, b, d, e] of [[0.42, 0, 0.24, -0.1], [0.24, -0.1, 0.03, -0.14], [0.24, -0.1, 0.22, 0.12], [0.22, 0.12, 0.03, 0.17], [0.22, 0.12, 0.4, 0.05], [-0.05, -0.12, -0.2, -0.08], [-0.2, -0.08, -0.33, -0.14], [-0.2, -0.08, -0.18, 0.12], [-0.18, 0.12, -0.05, 0.16], [-0.18, 0.12, -0.33, 0.14]]) { g.moveTo(a, b); g.lineTo(d, e); } g.stroke();
      g.fillStyle = "rgba(60,16,8,.28)"; for (let k = 0; k < 70; k++) g.fillRect((hash(k, v) - 0.5) * 0.84, (hash(k, v + 5) - 0.5) * 0.7, 0.007, 0.007);
    } }); }
    bead(g, -0.12, 0.02, 0.09, 0.07, 1, c.m(0.5, 110, 0.5), c.core); g.fillStyle = c.m(0.4, 0, 0.55); g.fillRect(-0.05, -0.32, 0.08, 0.64);
  },
  over(g, c, w, T, v, o, px) { thin(g, 0.01, px, c.line); g.beginPath(); for (let k = 0; k <= 26; k++) { const f = k / 26; g.lineTo(-0.01 + sin(f * 22 - w * 3) * 0.022, -0.31 + f * 0.62); } g.stroke(); },
};
// Coccolithophore: a ball under shields of chalk.
export const shields = {
  body(g, c, v) {
    glass(g, c, () => el(g, 0, 0, 0.4), { a: 0.5 });
    const list = SHELL.filter((_, k) => k % 7 === v).concat(SHELL.filter((_, k) => k % 7 === v + 3)).filter(p => p[2] > -0.25).sort((a, b) => a[2] - b[2]);
    for (const [x, y, z] of list) {
      const a = Math.atan2(y, x), q = max(0.3, abs(z)), X = x * 0.385, Y = y * 0.385, R = 0.125;
      g.save(); g.translate(X, Y); g.rotate(a); g.scale(q, 1);
      g.fillStyle = "rgba(40,60,58,.35)"; el(g, 0.01, 0.012, R * 1.04); g.fill(); g.fillStyle = c.m(0.93, 10, 0.95); el(g, 0, 0, R); g.fill();
      g.strokeStyle = c.m(0.6, 0, 0.6); g.lineWidth = 0.005; g.beginPath(); for (let k = 0; k < 26; k++) { const b = k / 26 * TAU; g.moveTo(cos(b) * R * 0.42, sin(b) * R * 0.42); g.lineTo(cos(b + 0.25) * R * 0.96, sin(b + 0.25) * R * 0.96); } g.stroke();
      g.strokeStyle = c.m(0.5, 0, 0.7); g.lineWidth = 0.008; el(g, 0, 0, R); g.stroke(); g.fillStyle = c.m(0.62, 0, 0.8); el(g, 0, 0, R * 0.36, R * 0.27); g.fill(); g.fillStyle = "rgba(255,255,250,.7)"; g.fillRect(-R * 0.3, -0.005, R * 0.6, 0.01); g.restore();
    }
  },
};
// Noctiluca: a clear balloon with threads of plasma and a slow tentacle; it sparks blue.
export const lantern = {
  under(g, c, w, T, v, o, px) { const a = sin(T * 0.5) * 0.4; g.lineCap = "round"; g.lineWidth = 0.035; g.strokeStyle = c.m(0.6, 90, 0.6); g.beginPath(); g.moveTo(0.36, 0.02); g.bezierCurveTo(0.46, 0.04 + a * 0.1, 0.56, 0.12 * a + 0.1, 0.52, 0.28 + a * 0.12); g.stroke(); },
  body(g, c, v) {
    const f = g.createRadialGradient(-0.1, -0.1, 0.03, 0, 0, 0.43); f.addColorStop(0, "rgba(226,240,255,.08)"); f.addColorStop(0.85, "rgba(176,208,244,.22)"); f.addColorStop(1, "rgba(214,232,255,.6)");
    loop(g, 60, a => { const r = 0.43 - 0.09 * Math.exp(-((Math.atan2(sin(a), cos(a)) / 0.22) ** 2)); return [cos(a) * r, sin(a) * r]; }); g.fillStyle = f; g.fill(); g.strokeStyle = "rgba(56,84,120,.7)"; g.lineWidth = 0.008; g.stroke();
    g.strokeStyle = "rgba(235,240,226,.5)"; for (let k = 0; k < 17; k++) { const a = 0.45 + k / 17 * 5.4, m = 0.2 + hash(v, k) * 0.05; g.lineWidth = 0.007; g.beginPath(); g.moveTo(0.25, 0); g.quadraticCurveTo(cos(a) * m, sin(a) * m, cos(a) * 0.42, sin(a) * 0.42); g.stroke(); g.lineWidth = 0.004; g.beginPath(); for (const s of [-0.12, 0.12]) { g.moveTo(cos(a) * 0.3, sin(a) * 0.3); g.lineTo(cos(a + s) * 0.42, sin(a + s) * 0.42); } g.stroke(); }
    bead(g, 0.25, 0, 0.055, 0.07, 0, "rgba(238,226,190,.75)", "rgba(110,96,66,.7)"); for (let k = 0; k < 6; k++) { const a = 1 + k * 0.8; bead(g, cos(a) * 0.24, sin(a) * 0.24, 0.028, 0.028, 0, "rgba(156,170,70,.65)", "rgba(80,90,30,.6)"); } gleam(g, -0.2, -0.22, 0.12);
  },
  over(g, c, w, T, v, o, px) { const a = (T * 0.23 + v * 0.31) % 1; if (a > 0.12) return; const s = sin(a / 0.12 * 3.1416); g.fillStyle = `rgba(90,190,255,${0.7 * s})`; g.beginPath(); for (let k = 0; k < 16; k++) { const b = k * 2.4, d = 0.4 * sqrt((k + 1) / 16); g.moveTo(cos(b) * d + 0.018, sin(b) * d); g.arc(cos(b) * d, sin(b) * d, 0.018, 0, TAU); } g.fill(); g.strokeStyle = `rgba(120,205,255,${0.6 * s})`; g.lineWidth = 0.03; el(g, 0, 0, 0.42); g.stroke(); },
};
