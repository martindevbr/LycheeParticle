// Bacteria, archaea, yeasts, moulds and viruses under the microscope. The same kind of forms as in micro_algae.js.
import { TAU, sin, cos, abs, min, max, sqrt, hash, tint, wash, el, dot, loop, pill, glass, bead, gleam, whip, thin, cloud } from "./micro_kit.js";

// The pale cloud of DNA in the middle and the ribosomes around it.
const inside = (g, c, x, y, l, r, seed) => () => {
  for (let k = 0; k < 70; k++) dot(g, x + (hash(seed, k) - 0.5) * l * 2, y + (hash(seed, k + 90) - 0.5) * r * 2, r * (0.035 + 0.05 * hash(seed, k + 40)), k % 4 ? c.m(0.42, 0, 0.3) : c.m(0.5, 140, 0.4));
  for (let k = 0; k < 3; k++) cloud(g, x + (k - 1) * l * 0.32, y + sin(k * 2 + seed) * r * 0.2, l * 0.34, r * 0.42, sin(seed + k) * 0.5, c.m(0.42, 150, 0.42), c.m(0.42, 150, 0));
};
const cellOf = (g, c, x, y, l, r, seed, a = 0.7) => glass(g, c, () => pill(g, x, y, l, r), { a, r: l, x, y, edge: r * 0.1, halo: r * 0.5, inside: inside(g, c, x, y, l, r, seed) });
const spore = (g, x, y, rx, ry) => { bead(g, x, y, rx, ry, 0, "rgba(255,253,240,.95)", "rgba(70,52,36,.8)"); dot(g, x - rx * 0.25, y - ry * 0.25, ry * 0.3, "#fff"); };

// Rods, alone, in pairs or in chains. o: r radius, n cells, tail (tuft at one end) or hairs (all around, one bundle).
export const rod = {
  under(g, c, w, T, v, o, px) {
    if (!o.tail && !o.hairs) return;
    thin(g, o.tail ? 0.018 : 0.012, px, o.hairs ? c.faint : c.line); g.beginPath();
    if (o.tail) for (let k = 0; k < o.tail; k++) whip(g, -0.24, (k - (o.tail - 1) / 2) * 0.03, Math.PI + (k - (o.tail - 1) / 2) * 0.22, 0.6, 0.055, 2, w * 3 + k * 0.5, 18);
    else for (let k = 0; k < o.hairs; k++) { const x = -0.2 + k / o.hairs * 0.42, s = k % 2 ? 1 : -1; g.moveTo(x, s * 0.1); g.quadraticCurveTo(x - 0.12, s * 0.2, -0.34, s * 0.05); whip(g, -0.34, s * 0.05, Math.PI - s * 0.05, 0.42, 0.045, 1.8, w * 3 + k * 0.12, 14); }
    g.stroke();
  },
  body(g, c, v, o) {
    const n = o.n || 1, r = o.r || 0.13, L = o.l || (o.tail || o.hairs ? 0.3 : 0.44), l = L / n;
    for (let k = 0; k < n; k++) {
      const x = -L + l * (2 * k + 1), turn = o.bent ? (k % 2 ? 1 : -1) * o.bent : sin(k * 1.3 + v) * 0.05 * (n > 1);
      g.save(); g.translate(x, o.bent ? 0.03 : sin(k * 0.9 + v) * 0.03 * (n > 1)); g.rotate(turn + (o.curve || 0) * (k ? -1 : 1)); cellOf(g, c, 0, 0, l * 0.98, r, v + k * 3, o.a);
      if (o.pinch) { g.strokeStyle = c.rim; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.16, 0, 0, r); g.stroke(); }
      if (o.gas) for (let q = 0; q < 6; q++) bead(g, (q - 2.5) * l * 0.3, (q % 2 - 0.5) * r * 0.7, r * 0.24, r * 0.14, 0.5, "rgba(255,244,250,.85)", c.rim);
      if (o.spore && (k + v) % 2 === 0) spore(g, o.spore === 2 ? l * 0.98 : 0, 0, o.spore === 2 ? r * 1.15 : l * 0.42, o.spore === 2 ? r * 1.05 : r * 0.72);
      g.restore();
    }
    if (o.rust) for (let k = 0; k < 9; k++) { const a = k * 2.4 + v, d = 0.2 + 0.24 * hash(v, k), s = 0.03 + 0.035 * hash(v, k + 4); g.fillStyle = "rgba(176,82,26,.8)"; loop(g, 6, (q, j) => [cos(a) * d + cos(q) * s * (0.7 + 0.3 * hash(k, j)), sin(a) * d * 0.6 + sin(q) * s]); g.fill(); g.strokeStyle = "rgba(80,30,8,.6)"; g.lineWidth = 0.006; g.stroke(); }
    if (o.waxy) { g.strokeStyle = "rgba(255,226,214,.45)"; g.lineWidth = 0.02; pill(g, 0, 0, L + 0.03, r + 0.03); g.stroke(); }
  },
};
// Balls: in chains, fours, packets, or lobed as the archaea of hot acid.
export const cocci = {
  body(g, c, v, o) {
    const ball = (x, y, r, k) => glass(g, c, () => el(g, x, y, r), { a: 0.75, r, x, y, edge: r * 0.1, halo: r * 0.35, inside: inside(g, c, x, y, r * 0.95, r * 0.95, k + v) });
    if (o.kind === "chain") { const n = 7; for (let k = 0; k < n; k++) ball(-0.42 + k * 0.14, sin(k * 0.7 + v * 2) * 0.07, 0.076, k); }
    else if (o.kind === "pair") { ball(-0.17, 0.02, 0.2, 1); ball(0.17, -0.02, 0.19, 2); }
    else if (o.kind === "four") { g.fillStyle = c.m(0.6, 90, 0.2); el(g, 0, 0, 0.47); g.fill(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ball(x * 0.19, y * 0.185, 0.205, x + y); }
    else if (o.kind === "packet") for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) ball((x - 1.5) * 0.225 + (y % 2) * 0.03, (y - 1) * 0.22 + sin(x + v) * 0.02, 0.128, x * 3 + y);
    else {
      const f = a => 0.4 + 0.035 * sin(a * 2 + v) + 0.03 * sin(a * 3 + v * 2) + 0.012 * sin(a * 7 + v);
      glass(g, c, () => loop(g, 40, a => [cos(a) * f(a), sin(a) * f(a)]), { a: 0.7, edge: 0.024, halo: 0.1, inside: inside(g, c, 0, 0, 0.4, 0.38, v + 2) });
      g.strokeStyle = c.m(0.45, 120, 0.7); g.lineWidth = 0.016; g.beginPath(); for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; g.moveTo(cos(a) * f(a), sin(a) * f(a)); g.lineTo(cos(a) * (f(a) + 0.045), sin(a) * (f(a) + 0.045)); } g.stroke();
    }
  },
};
// A comma with one fast flagellum: cholera, Azospirillum.
export const comma = {
  under(g, c, w, T, v, o, px) { thin(g, 0.018, px, c.line); g.beginPath(); whip(g, -0.24, 0.07, Math.PI - 0.3, 0.55, 0.055, 1.8, w * 4, 18); g.stroke(); },
  body(g, c, v, o) {
    const r = o.r || 0.1, line = () => { g.beginPath(); g.moveTo(-0.2, 0.08); g.quadraticCurveTo(0.02, -0.15, 0.28, 0.05); }; g.lineCap = "round";
    for (const [w, color] of [[r * 2.6, "rgba(255,247,226,.2)"], [r * 2.15, c.rim], [r * 1.85, c.m(0.95, 25, 0.95)], [r * 1.1, c.m(0.6, 90, 0.35)], [r * 0.6, c.m(0.5, 135, 0.4)]]) { line(); g.lineWidth = w; g.strokeStyle = color; g.stroke(); }
    for (let k = 0; k < 9; k++) { const f = k / 8, x = -0.2 + f * 0.48; dot(g, x, 0.08 - sin(f * 3.14) * 0.11 + (k % 2 - 0.5) * r, r * 0.13, c.deep); }
  },
};
// Leptospira: a hair-thin corkscrew with hooked ends that spins around itself.
export const corkscrew = {
  under(g, c, w, T, v, o, px) {
    g.lineCap = "round"; for (const [wide, color] of [[0.05, c.rim], [0.03, c.m(0.9, 60, 0.95)]]) { thin(g, wide, px, color); g.beginPath(); for (let k = 0; k <= 80; k++) { const f = k / 80, e = min(1, 6 * min(f, 1 - f)), hook = (abs(f - 0.5) - 0.38) * 6; g.lineTo((f - 0.5) * 0.9, sin(f * 13 * TAU - w * 3) * 0.02 * e + (hook > 0 ? hook * hook * 0.12 * (f > 0.5 ? 1 : -1) : sin(f * 5 + T) * 0.01)); } g.stroke(); }
  },
};
// Slender gliders that bend and move as a pack.
export const pack = {
  flow: true,
  over(g, c, w, T, v, o, px) {
    g.lineCap = "round"; const n = 6;
    for (const [wide, color] of [[0.058, c.rim], [0.044, c.solid], [0.014, c.m(0.5, 130, 0.7)]]) { g.lineWidth = wide; g.strokeStyle = color; g.beginPath(); for (let k = 0; k < n; k++) { const x0 = -0.3 + (k * 0.37 % 0.3) + sin(T * 0.3 + k) * 0.03, y0 = (k - 2.5) * 0.085; for (let j = 0; j <= 8; j++) { const x = x0 + j * 0.04, y = y0 + sin(j * 0.45 + T * 0.5 + k) * 0.022; if (j) g.lineTo(x, y); else g.moveTo(x, y); } } g.stroke(); }
  },
};
// Threads that branch: Streptomyces with chains of spores, Frankia with round vesicles.
export const branches = {
  body(g, c, v, o) {
    g.lineCap = g.lineJoin = "round"; const lines = [], ends = [];
    const grow = (x, y, a, len, deep, seed) => { const p = [[x, y]]; for (let k = 0; k < 6; k++) { a += (hash(seed, k) - 0.5) * 0.7; x += cos(a) * len / 6; y += sin(a) * len / 6; p.push([x, y]); if (deep && k % 2 === 1) grow(x, y, a + (k % 4 === 1 ? 0.9 : -0.9), len * 0.6, deep - 1, seed * 3 + k + 1); } lines.push(p); ends.push([x, y, a]); };
    for (let k = 0; k < 4; k++) grow(0, 0, k * 1.571 + v * 0.5 + 0.3, 0.36, 1, k + v * 7 + 1);
    for (const [w, color] of [[0.034, "rgba(255,247,226,.22)"], [0.024, c.rim], [0.016, c.solid]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); for (const p of lines) { g.moveTo(...p[0]); for (const q of p) g.lineTo(...q); } g.stroke(); }
    ends.forEach(([x, y, a], k) => { if (o.vesicle) { if (k % 2) glass(g, c, () => el(g, x, y, 0.045), { a: 0.7, r: 0.045, x, y, edge: 0.008, halo: 0.012 }); } else for (let q = 0; q < 5; q++) { a += 0.35; x += cos(a) * 0.026; y += sin(a) * 0.026; bead(g, x, y, 0.015, 0.013, a, c.m(0.95, 40, 0.95), c.rim); } });
  },
};
// Moulds: the brush of Penicillium, the mop of Aspergillus, the black ball of Rhizopus.
export const mould = {
  body(g, c, v, o) {
    const pale = tint("#dfe6d6"), stalk = (p, w) => { g.lineCap = "round"; for (const [q, color] of [[w * 1.5, "rgba(255,247,226,.2)"], [w, pale.m(0.45, 0, 0.8)], [w * 0.72, pale.m(1, 0, 0.75)]]) { g.lineWidth = q; g.strokeStyle = color; g.beginPath(); g.moveTo(...p[0]); g.quadraticCurveTo(...p[1], ...p[2]); g.stroke(); } };
    const beads = (x, y, a, n, r) => { for (let k = 0; k < n; k++) { x += cos(a) * r * 1.8; y += sin(a) * r * 1.8; bead(g, x, y, r, r, 0, c.m(1, 15, 0.95), c.m(0.42, 0, 0.85)); dot(g, x - r * 0.3, y - r * 0.3, r * 0.28, "rgba(255,255,240,.7)"); a += 0.05 * sin(k + x * 30); } };
    if (o.kind === "brush") {
      stalk([[-0.5, 0.03], [-0.3, -0.02], [-0.08, 0]], 0.036);
      for (const s of [-1, 0, 1]) { const x = 0.03, y = s * 0.085; stalk([[-0.08, 0], [-0.02, y * 0.6], [x, y]], 0.03); for (const q of [-1, 0, 1]) { const a = s * 0.3 + q * 0.24, X = x + cos(a) * 0.09, Y = y + sin(a) * 0.09; stalk([[x, y], [x + 0.04, y], [X, Y]], 0.022); beads(X, Y, a * 0.8, 8 + (q + v) % 2, 0.02); } }
    } else if (o.kind === "mop") {
      stalk([[-0.5, 0], [-0.25, 0.03], [0.02, 0]], 0.045); glass(g, pale, () => el(g, 0.12, 0, 0.12), { a: 0.5, r: 0.12, x: 0.12, edge: 0.01 });
      for (let k = 0; k < 23; k++) { const a = -2.5 + k / 22 * 5; stalk([[0.12 + cos(a) * 0.11, sin(a) * 0.11], [0.12 + cos(a) * 0.13, sin(a) * 0.13], [0.12 + cos(a) * 0.16, sin(a) * 0.16]], 0.016); beads(0.12 + cos(a) * 0.155, sin(a) * 0.155, a, 6, 0.0155); }
    } else {
      stalk([[-0.42, 0.02], [-0.15, -0.05], [0.1, 0]], 0.04); g.strokeStyle = pale.m(0.8, 0, 0.7); g.lineWidth = 0.013; g.beginPath(); for (let k = 0; k < 6; k++) { const a = 1.9 + k * 0.48; g.moveTo(-0.42, 0.02); g.quadraticCurveTo(-0.42 + cos(a) * 0.05, 0.02 + sin(a) * 0.1, -0.42 + cos(a) * 0.13 , 0.02 + sin(a) * 0.17); } g.stroke();
      glass(g, tint("#3a3a42"), () => el(g, 0.27, 0, 0.21), { a: 0.75, r: 0.21, x: 0.27, edge: 0.012, inside() { for (let k = 0; k < 95; k++) { const a = k * 2.4, d = 0.2 * sqrt(k / 95); bead(g, 0.27 + cos(a) * d, sin(a) * d, 0.014, 0.011, a, "rgba(74,70,78,.95)", "rgba(20,18,24,.8)"); } } }); gleam(g, 0.2, -0.08, 0.07);
      for (let k = 0; k < 7; k++) bead(g, 0.2 + hash(v, k) * 0.3, 0.24 + hash(v, k + 9) * 0.1, 0.013, 0.01, k, "rgba(90,86,96,.9)", "rgba(20,18,24,.8)");
    }
  },
};
// Yeasts bud: the daughter swells at one end, and scars stay where others left.
export const yeast = {
  flow: true,
  under(g, c, w, T, v, o, px, s) {
    const f = s.div ? s.div / 7 : (T * 0.02 + v * 0.31) % 1, r = 0.05 + 0.14 * sqrt(f), x = 0.17 + r * 0.72, y = -0.1 - r * 0.4;
    el(g, x, y, r, r * 0.9, -0.5); g.fillStyle = c.m(0.92, 20, 0.7); g.fill(); thin(g, 0.02, px, c.rim); g.stroke(); dot(g, x - r * 0.3, y - r * 0.35, r * 0.25, "rgba(255,252,236,.7)");
  },
  body(g, c, v, o) {
    const rx = o.lemon ? 0.33 : 0.3, ry = o.lemon ? 0.19 : 0.245, x = -0.1, path = o.lemon ? () => { g.beginPath(); g.moveTo(x - rx, 0); g.bezierCurveTo(x - rx * 0.75, -ry * 0.35, x - rx * 0.6, -ry, x, -ry); g.bezierCurveTo(x + rx * 0.6, -ry, x + rx * 0.75, -ry * 0.35, x + rx, 0); g.bezierCurveTo(x + rx * 0.75, ry * 0.35, x + rx * 0.6, ry, x, ry); g.bezierCurveTo(x - rx * 0.6, ry, x - rx * 0.75, ry * 0.35, x - rx, 0); } : () => el(g, x, 0.03, rx, ry, -0.2);
    if (o.hypha) for (let k = 0; k < 2; k++) { g.save(); g.translate(-0.34, 0.12 + k * 0.05); g.rotate(2.7 - k * 0.7); cellOf(g, c, 0.09, 0, 0.13, 0.045, k, 0.6); g.restore(); }
    glass(g, c, path, { a: 0.6, r: rx, x, edge: 0.02, halo: 0.05, grain: 16, seed: v + 5 });
    bead(g, x - 0.09, 0.05, 0.11, 0.1, 0, c.m(0.4, 150, 0.6), c.m(0.6, 0, 0.5)); dot(g, x - 0.06, 0.07, 0.016, c.deep); bead(g, x + 0.1, -0.02, 0.055, 0.05, 0, c.m(0.75, 0, 0.5), c.m(0.5, 0, 0.5)); for (const [a, b] of [[0.04, 0.13], [0.15, 0.09]]) dot(g, x + a, b, 0.018, "rgba(255,226,150,.8)");
    g.strokeStyle = c.m(0.5, 0, 0.55); g.lineWidth = 0.008; el(g, x - 0.18, -0.09, 0.03, 0.02, 0.8); g.stroke(); gleam(g, x - 0.1, -0.12, 0.09);
  },
};
// The fungus that kills frogs: a sporangium with its tube, roots, and zoospores that wait inside.
export const chytrid = {
  body(g, c, v) {
    g.strokeStyle = c.m(0.6, 90, 0.7); g.lineWidth = 0.012; g.beginPath(); for (let k = 0; k < 7; k++) { const a = 2 + k * 0.38; g.moveTo(cos(a) * 0.25 - 0.02, sin(a) * 0.25); g.quadraticCurveTo(cos(a) * 0.36, sin(a) * 0.34, cos(a + 0.2) * 0.47, sin(a + 0.2) * 0.45); } g.stroke();
    glass(g, c, () => { g.beginPath(); g.arc(-0.02, 0, 0.29, 0.28, TAU - 0.28); g.lineTo(0.38, -0.055); g.lineTo(0.38, 0.055); g.closePath(); }, { a: 0.45, r: 0.33, edge: 0.018, inside() { for (let k = 0; k < 20; k++) { const a = k * 2.4 + v, d = 0.24 * sqrt(k / 20); bead(g, cos(a) * d, sin(a) * d, 0.042, 0.04, 0, c.m(0.95, 40, 0.85), c.rim); dot(g, cos(a) * d - 0.01, sin(a) * d - 0.01, 0.012, "rgba(255,250,240,.9)"); } } });
  },
  over(g, c, w, T, v, o, px) { for (let k = 0; k < 2; k++) { const f = (T * 0.12 + k * 0.5 + v * 0.2) % 1, x = 0.42 + f * 0.25, y = sin(k * 3 + f * 4) * 0.12 * f; thin(g, 0.008, px, c.line); g.beginPath(); whip(g, x, y, Math.PI, 0.14, 0.018, 1.2, w * 3 + k, 8); g.stroke(); bead(g, x, y, 0.036, 0.032, 0, c.m(0.95, 40, 0.9 * (1 - f)), c.m(0.4, 0, 1 - f)); } },
};
// Malaria: the ring and the grains of pigment inside a red blood cell.
export const blood = {
  body(g, c, v) {
    const red = tint("#d86858"), f = g.createRadialGradient(0, 0, 0.04, 0, 0, 0.46); f.addColorStop(0, red.m(1, 60, 0.35)); f.addColorStop(0.45, red.m(1, 25, 0.6)); f.addColorStop(0.8, red.m(1, 0, 0.85)); f.addColorStop(1, red.m(0.75, 0, 0.85));
    loop(g, 40, a => [cos(a) * (0.44 + 0.012 * sin(a * 5 + v)), sin(a) * 0.43]); g.fillStyle = f; g.fill(); g.strokeStyle = red.m(0.45, 0, 0.8); g.lineWidth = 0.014; g.stroke();
    if (v === 2) { for (let k = 0; k < 12; k++) { const a = k * 2.4, d = 0.3 * sqrt((k + 1) / 12); bead(g, cos(a) * d, sin(a) * d, 0.065, 0.045, a, c.m(0.9, 30, 0.9), c.rim); dot(g, cos(a) * d, sin(a) * d, 0.02, "rgba(130,20,70,.9)"); } for (let k = 0; k < 5; k++) dot(g, cos(k) * 0.03, sin(k * 2) * 0.03, 0.014, "rgba(60,34,12,.9)"); }
    else for (const [x, y, s] of v ? [[0.1, -0.12, 1], [-0.14, 0.12, 0.8]] : [[0.08, 0.06, 1.2]]) { g.strokeStyle = c.m(0.8, 0, 0.95); g.lineWidth = 0.032 * s; el(g, x, y, 0.1 * s, 0.085 * s); g.stroke(); dot(g, x + 0.1 * s, y - 0.03, 0.035 * s, "rgba(150,16,70,.95)"); }
    gleam(g, -0.2, -0.24, 0.1);
  },
};

// ---- viruses, as an electron microscope shows them ----

const gem = (g, c, x, y, r) => {
  const p = k => [x + cos(k * TAU / 6 + TAU / 12) * r, y + sin(k * TAU / 6 + TAU / 12) * r], t = [[0, -0.52], [0.45, 0.26], [-0.45, 0.26]].map(([a, b]) => [x + a * r, y + b * r]);
  const tri = (a, b, d, f) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...d); g.closePath(); g.fillStyle = c.m(f, 25, 0.95); g.fill(); g.strokeStyle = c.m(0.4, 0, 0.7); g.lineWidth = r * 0.05; g.lineJoin = "round"; g.stroke(); };
  tri(t[0], t[1], t[2], 1.05); tri(p(4), p(5), t[0], 0.95); tri(p(5), t[1], t[0], 0.75); tri(p(5), p(0), t[1], 0.62); tri(p(0), p(1), t[1], 0.52); tri(p(1), t[2], t[1], 0.6); tri(p(1), p(2), t[2], 0.62); tri(p(2), p(3), t[2], 0.85); tri(p(3), t[0], t[2], 0.95); tri(p(3), p(4), t[0], 1.1);
};
export const phage = {
  body(g, c, v, o) {
    g.lineCap = g.lineJoin = "round"; const legs = o.legs ?? 3, long = o.long;
    if (long) { g.lineWidth = 0.035; g.strokeStyle = c.rim; g.beginPath(); g.moveTo(0, -0.12); g.bezierCurveTo(0.03, 0.1, -0.05 + v * 0.03, 0.2, 0.01, 0.42); g.stroke(); g.lineWidth = 0.022; g.setLineDash([0.012, 0.022]); g.strokeStyle = c.m(0.8, 80, 0.95); g.stroke(); g.setLineDash([]); g.lineWidth = 0.01; g.strokeStyle = c.line; g.beginPath(); g.moveTo(0.01, 0.42); g.lineTo(0.015, 0.49); g.stroke(); }
    else {
      const low = o.short ? 0.08 : 0.26; g.strokeStyle = c.line; g.lineWidth = 0.016; g.beginPath(); for (const s of [-1, 1]) for (let k = 0; k < legs; k++) { const f = 1 - k * 0.36; g.moveTo(s * 0.04, low); g.lineTo(s * 0.21 * f, low - 0.13 * f); g.lineTo(s * 0.31 * f, low + 0.2); } g.stroke();
      g.fillStyle = c.m(0.75, 30, 0.95); g.strokeStyle = c.rim; g.lineWidth = 0.008; for (let y = -0.1; y < low - 0.01; y += 0.03) { g.beginPath(); g.roundRect(-0.045, y, 0.09, 0.028, 0.01); g.fill(); g.stroke(); }
      g.beginPath(); g.moveTo(-0.08, low); g.lineTo(0.08, low); g.lineTo(0.055, low + 0.035); g.lineTo(-0.055, low + 0.035); g.closePath(); g.fill(); g.stroke();
    }
    g.save(); g.translate(0, -0.29); g.scale(1, o.tall ? 1.2 : 1); gem(g, c, 0, 0, o.tall ? 0.18 : 0.2); g.restore();
  },
};
export const crown = {
  body(g, c, v, o) {
    const L = o.long && v === 1 ? 0.2 : 0, R = L ? 0.17 : 0.31, edge = f => { const a = f * TAU; return [cos(a) * R + Math.sign(cos(a)) * L, sin(a) * R, cos(a), sin(a)]; };
    g.lineWidth = 0.014; for (let k = 0; k < 34; k++) { const [x, y, nx, ny] = edge((k + 0.5) / 34), l = 0.075; g.strokeStyle = c.m(0.75, 60, 0.9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + nx * l, y + ny * l); g.stroke(); if (k % 4) bead(g, x + nx * l, y + ny * l, 0.017, 0.017, 0, c.m(1, 30, 0.95), c.rim); else { bead(g, x + nx * l * 1.1, y + ny * l * 1.1, 0.026, 0.02, 0, "rgba(255,214,120,.95)", c.rim); } }
    glass(g, c, () => { g.beginPath(); for (let k = 0; k <= 48; k++) { const q = edge(k / 48); g.lineTo(q[0], q[1]); } g.closePath(); }, { a: 0.62, r: R + L, edge: 0.024, halo: 0, inside() { g.lineWidth = 0.03; g.strokeStyle = c.m(0.42, 0, 0.75); for (let k = 0; k < 7; k++) { const a = k * TAU / 7, d = k ? R * 0.55 : 0; g.beginPath(); for (let j = 0; j < 7; j++) g.lineTo(cos(a) * d + (j - 3) * 0.016, sin(a) * d + (j % 2 ? 0.02 : -0.02)); g.stroke(); } } });
    gleam(g, -R * 0.4, -R * 0.5, 0.1);
  },
};
export const bullet = {
  body(g, c) {
    const path = () => { g.beginPath(); g.moveTo(-0.42, -0.16); g.lineTo(0.2, -0.16); g.bezierCurveTo(0.46, -0.16, 0.46, 0.16, 0.2, 0.16); g.lineTo(-0.42, 0.16); g.closePath(); };
    g.strokeStyle = c.line; g.lineWidth = 0.012; g.beginPath(); for (let k = 0; k < 21; k++) { const x = -0.4 + k * 0.032; for (const s of [-1, 1]) { g.moveTo(x, s * 0.16); g.lineTo(x, s * 0.21); } } for (let k = -4; k < 5; k++) { const a = k * 0.32; g.moveTo(0.2 + cos(a) * 0.19, sin(a) * 0.16); g.lineTo(0.2 + cos(a) * 0.25, sin(a) * 0.21); } g.stroke();
    glass(g, c, path, { a: 0.7, edge: 0.02, halo: 0, inside() { g.lineWidth = 0.016; g.strokeStyle = c.m(0.4, 0, 0.7); g.beginPath(); for (let k = 0; k < 17; k++) { const x = -0.38 + k * 0.042; g.moveTo(x, -0.12); g.lineTo(x + 0.02, 0.12); } g.stroke(); } });
  },
};
export const crystal = { body(g, c) { gem(g, c, 0, 0, 0.44); g.fillStyle = c.m(1, 70, 0.4); for (let k = 0; k < 30; k++) { const a = k * 2.4, d = 0.38 * sqrt(k / 30); el(g, cos(a) * d, sin(a) * d, 0.026); g.fill(); } } };

// Waiting for better times: a thick round wall, or the bright grain of a spore.
export const cyst = {
  body(g, c, v, o) {
    if (o.spore) { bead(g, 0, 0, 0.3, 0.19, 0, c.m(0.7, 40, 0.8), c.rim); spore(g, 0, 0, 0.23, 0.14); return; }
    g.strokeStyle = c.m(0.6, 90, 0.35); g.lineWidth = 0.05; el(g, 0, 0, 0.3); g.stroke(); glass(g, c, () => el(g, 0, 0, 0.27), { a: 0.85, r: 0.27, edge: 0.025, grain: 26, seed: v }); gleam(g, -0.1, -0.12, 0.09);
  },
};
