// Microbes as under a microscope. shapeOf(species) chooses a body from its name, role and size;
// drawMicrobe paints it in a space where the longest side is 1.

const TAU = Math.PI * 2, { sin, cos } = Math;
let g;

const plain = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const NAMES = [
  [/fago|phage/, "phage"], [/virus|gripe|corona|influen/, "spiky"], [/ameb|amoeb|foramin|radiol/, "amoeba"], [/param|cili|stentor|colpod|tetrahym/, "ciliate"],
  [/vortic|sino/, "bell"], [/rotif/, "rotifer"], [/dafn|daphn|copep|pulga/, "daphnia"], [/tardi/, "tardigrade"], [/nemat|verme/, "wormlet"],
  [/diatom|navicul|silic/, "diatom"], [/euglen|flagel|dinofl|clamid|chlamyd|giard|tripan/, "flagellate"], [/espir|spiri|trepon|borrel|leptosp|helic/, "spiral"],
  [/vibri/, "comma"], [/coco|cocc|estaf|estrep|metano|halo/, "cocci"], [/levedur|sacchar|candid/, "yeast"], [/ciano|anabaen|nostoc|oscil|espirul|filament/, "beads"], [/volvo|clorel|alga/, "green"],
];
export function shapeOf(m) {
  const name = plain(m.key + " " + m.name), hit = NAMES.find(([re]) => re.test(name));
  if (hit) return hit[1];
  const s = m.size || 1;
  return { light: s > 12 ? "green" : s > 5 ? "diatom" : "beads", rot: "rod", fix: "rod", ferment: s > 3 ? "yeast" : "rod", methane: "cocci", chemo: "spiral", hunt: s > 28 ? "amoeba" : "ciliate", graze: s > 60 ? "daphnia" : "rotifer", tough: "tardigrade", virus: "phage", germ: "spiky" }[m.role] || "rod";
}
// Length in cells: real sizes go from 0.1 to 100 µm, here the small ones are helped to be seen.
export const lengthOf = m => 0.42 + Math.log2(1 + (m.size || 1)) * 0.27;

function el(x, y, rx, ry, turn = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); }
function body(c) { g.fillStyle = c.fill; g.fill(); g.strokeStyle = c.rim; g.stroke(); }
function tail(x, y, len, amp, t, n = 14) { g.beginPath(); for (let k = 0; k <= n; k++) { const f = k / n; g.lineTo(x - f * len, y + sin(f * 7 - t * 9) * amp * (0.3 + f)); } g.stroke(); }
function rod(l, r) { g.beginPath(); g.roundRect(-l, -r, l * 2, r * 2, r); }
function loop(n, f) { g.beginPath(); for (let k = 0; k <= n; k++) { const a = k / n * TAU, r = f(a); g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); }
function dots(list, r, color) { g.fillStyle = color; for (const [x, y] of list) { el(x, y, r, r); g.fill(); } }

const DRAW = {
  rod(c, t, k) { g.lineWidth = 0.025; g.strokeStyle = c.rim; tail(-0.3, 0, 0.5, 0.05, t + k); tail(-0.3, 0.05, 0.42, 0.05, t + k + 2); g.lineWidth = 0.04; rod(0.32, 0.14); body(c); dots([[-0.12, 0.01], [0.02, -0.03], [0.14, 0.02]], 0.05, c.core); },
  comma(c, t, k) { g.lineWidth = 0.025; g.strokeStyle = c.rim; tail(-0.28, 0.08, 0.55, 0.06, t + k); g.lineCap = "round"; g.beginPath(); g.moveTo(-0.24, 0.1); g.quadraticCurveTo(0, -0.2, 0.26, 0.08); g.lineWidth = 0.27; g.stroke(); g.lineWidth = 0.19; g.strokeStyle = c.fill; g.stroke(); },
  spiral(c, t, k) { for (const [w, s] of [[0.15, c.rim], [0.08, c.solid]]) { g.lineWidth = w; g.strokeStyle = s; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 26; i++) { const f = i / 26; g.lineTo(-0.44 + f * 0.88, sin(f * 17 - t * 7 + k) * 0.12); } g.stroke(); } },
  cocci(c, t, k) { g.lineWidth = 0.035; for (const [x, y] of [[-0.18, -0.08], [0.1, -0.17], [0.03, 0.12], [0.28, 0.06], [-0.24, 0.19]].slice(0, 2 + k % 4)) { el(x, y, 0.155, 0.155); body(c); dots([[x - 0.03, y - 0.03]], 0.045, c.core); } },
  beads(c, t, k) { g.lineWidth = 0.025; const n = 6 + k % 3; for (let i = 0; i < n; i++) { const x = -0.44 + i * 0.88 / (n - 1), y = sin(i * 0.8 + t * 0.8 + k) * 0.05, r = i === 3 ? 0.1 : 0.08; el(x, y, r, r); g.fillStyle = i === 3 ? c.core : c.fill; g.fill(); g.strokeStyle = c.rim; g.stroke(); } },
  green(c, t) { g.lineWidth = 0.025; el(0, 0, 0.45, 0.45); body(c); for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.15, r = 0.09 + i * 0.03; dots([[cos(a) * r, sin(a) * r]], 0.065, c.core); } },
  yeast(c, t, k) { g.lineWidth = 0.03; if (k % 3) { el(0.3, -0.16, 0.14, 0.12, 0.4); body(c); } el(-0.05, 0.02, 0.32, 0.25); body(c); dots([[-0.12, 0]], 0.1, c.core); dots([[0.1, 0.06]], 0.06, c.pale); },
  diatom(c, t, k) {
    g.lineWidth = 0.025;
    if (k % 3 === 0) { el(0, 0, 0.42, 0.42); body(c); g.lineWidth = 0.014; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.moveTo(cos(a) * 0.17, sin(a) * 0.17); g.lineTo(cos(a) * 0.38, sin(a) * 0.38); } g.stroke(); el(0, 0, 0.15, 0.15); g.fillStyle = c.core; g.fill(); return; }
    g.beginPath(); g.moveTo(-0.5, 0); g.quadraticCurveTo(0, -0.31, 0.5, 0); g.quadraticCurveTo(0, 0.31, -0.5, 0); body(c);
    g.fillStyle = c.core; el(-0.2, 0, 0.13, 0.055); g.fill(); el(0.2, 0, 0.13, 0.055); g.fill();
    g.lineWidth = 0.012; g.beginPath(); for (let i = -8; i <= 8; i++) { const x = i * 0.05, h = 0.145 * (1 - (x / 0.5) ** 2); g.moveTo(x, -h); g.lineTo(x, -h * 0.35); g.moveTo(x, h); g.lineTo(x, h * 0.35); } g.moveTo(-0.44, 0); g.lineTo(0.44, 0); g.stroke();
  },
  flagellate(c, t, k) { g.strokeStyle = c.rim; g.lineWidth = 0.022; g.save(); g.scale(-1, 1); tail(-0.36, 0, 0.5, 0.08, t + k); g.restore(); const w = 0.02 * sin(t * 2 + k); g.beginPath(); g.moveTo(0.4, 0); g.quadraticCurveTo(0.2, -0.24 - w, -0.12, -0.14); g.quadraticCurveTo(-0.34, -0.06, -0.52, 0.02); g.quadraticCurveTo(-0.3, 0.1, -0.1, 0.16); g.quadraticCurveTo(0.22, 0.22 + w, 0.4, 0); g.lineWidth = 0.025; body(c); for (let i = 0; i < 6; i++) { g.fillStyle = c.core; el(-0.22 + i * 0.09, (i % 2 - 0.5) * 0.11, 0.05, 0.03, i); g.fill(); } dots([[0.27, -0.04]], 0.04, "#e03a2c"); },
  amoeba(c, t, k) { g.lineWidth = 0.02; loop(48, a => 0.33 + 0.09 * sin(a * 3 + t * 0.5 + k) + 0.07 * sin(a * 5 - t * 0.7) + 0.03 * sin(a * 8 + t)); body(c); loop(36, a => 0.25 + 0.07 * sin(a * 3 + t * 0.5 + k) + 0.05 * sin(a * 5 - t * 0.7)); g.fillStyle = c.pale; g.fill(); dots([[0.07, 0.03]], 0.09, c.core); dots([[-0.13, -0.08], [-0.05, 0.14], [0.16, -0.12], [-0.18, 0.06]], 0.035, c.rim); },
  ciliate(c, t, k) { const edge = a => { const f = cos(a); return [f * 0.47, sin(a) * (0.17 + 0.05 * f) + (f > 0 ? 0.02 : 0)]; }; g.lineWidth = 0.012; g.strokeStyle = c.rim; g.beginPath(); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, [x, y] = edge(a), s = sin(t * 10 - i * 0.6) * 0.03; g.moveTo(x, y); g.lineTo(x * 1.08 - 0.03 + s, y * 1.35); } g.stroke(); g.lineWidth = 0.022; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...edge(i / 40 * TAU)); body(c); g.fillStyle = c.core; el(-0.03, -0.02, 0.12, 0.065, 0.2); g.fill(); g.strokeStyle = c.rim; g.beginPath(); g.moveTo(0.33, 0.05); g.quadraticCurveTo(0.17, 0.13, 0.05, 0.06); g.stroke(); const p = 0.04 + 0.02 * sin(t * 1.4 + k); for (const x of [-0.3, 0.26]) { el(x, -0.03, p, p); g.fillStyle = c.pale; g.fill(); } },
  bell(c, t, k) { const s = 0.05 * sin(t * 1.2 + k); g.lineWidth = 0.02; g.strokeStyle = c.rim; tail(-0.05, 0, 0.45, 0.05, t * 0.1); g.beginPath(); g.moveTo(-0.08, 0); g.quadraticCurveTo(0.05, -0.28, 0.4, -0.24 - s); g.quadraticCurveTo(0.33, 0, 0.4, 0.24 + s); g.quadraticCurveTo(0.05, 0.28, -0.08, 0); body(c); g.beginPath(); for (let i = -6; i <= 6; i++) { g.moveTo(0.39, i * 0.036); g.lineTo(0.48, i * 0.05 + sin(t * 12 + i) * 0.02); } g.stroke(); dots([[0.13, 0.02]], 0.07, c.core); },
  rotifer(c, t, k) { const s = 0.03 * sin(t * 2 + k); g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.5, 0.05 + s); g.quadraticCurveTo(-0.3, -0.05, -0.15, -0.17); g.quadraticCurveTo(0.12, -0.25, 0.32, -0.13); g.lineTo(0.32, 0.13); g.quadraticCurveTo(0.12, 0.25, -0.15, 0.17); g.quadraticCurveTo(-0.3, 0.08, -0.5, 0.05 + s); body(c); for (const y of [-0.1, 0.1]) { el(0.36, y, 0.05, 0.1); body(c); g.lineWidth = 0.012; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 5; g.moveTo(0.38 + cos(a) * 0.05, y + sin(a) * 0.1); g.lineTo(0.42 + cos(a) * 0.07, y + sin(a) * 0.14); } g.stroke(); } g.fillStyle = c.core; el(-0.02, 0.02, 0.13, 0.08); g.fill(); dots([[0.24, 0]], 0.022, "#d8343c"); },
  daphnia(c, t, k) { const s = sin(t * 5 + k) * 0.1; g.lineWidth = 0.02; g.strokeStyle = c.rim; g.beginPath(); for (const e of [0, 0.07, -0.07]) { g.moveTo(0.16, -0.16); g.quadraticCurveTo(0.1, -0.4 - s, -0.08 + e, -0.48 - s + Math.abs(e)); } g.stroke(); g.beginPath(); g.moveTo(-0.5, 0.14); g.lineTo(-0.3, 0.07); g.quadraticCurveTo(-0.24, -0.26, 0.05, -0.27); g.quadraticCurveTo(0.38, -0.26, 0.36, -0.04); g.quadraticCurveTo(0.35, 0.05, 0.24, 0.05); g.quadraticCurveTo(0.12, 0.33, -0.12, 0.29); g.quadraticCurveTo(-0.27, 0.25, -0.3, 0.12); g.closePath(); body(c); g.strokeStyle = c.core; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.24, -0.04); g.quadraticCurveTo(0.05, -0.12, 0, 0.06); g.quadraticCurveTo(-0.02, 0.2, 0.1, 0.18); g.stroke(); dots([[-0.15, -0.06], [-0.18, 0.04], [-0.11, 0.05]], 0.045, c.core); dots([[0.27, -0.12]], 0.05, "#1c1618"); },
  tardigrade(c, t, k) { g.lineWidth = 0.025; for (let i = 0; i < 4; i++) { const x = -0.27 + i * 0.17, s = sin(t * 3 + i * 1.6 + k) * 0.03; g.beginPath(); g.moveTo(x - 0.05, 0.08); g.quadraticCurveTo(x - 0.04 + s, 0.27, x + s, 0.27); g.quadraticCurveTo(x + 0.07 + s, 0.27, x + 0.06, 0.08); body(c); g.beginPath(); for (const e of [0, 0.025, 0.05]) { g.moveTo(x + s + e - 0.02, 0.26); g.lineTo(x + s + e, 0.31); } g.stroke(); } g.beginPath(); g.moveTo(-0.44, 0.06); g.quadraticCurveTo(-0.42, -0.2, -0.05, -0.22); g.quadraticCurveTo(0.3, -0.22, 0.45, -0.04); g.quadraticCurveTo(0.47, 0.08, 0.32, 0.11); g.quadraticCurveTo(0, 0.2, -0.32, 0.15); g.closePath(); body(c); g.lineWidth = 0.014; g.beginPath(); for (const x of [-0.22, -0.05, 0.12, 0.27]) { g.moveTo(x, -0.19); g.quadraticCurveTo(x + 0.035, -0.03, x, 0.13); } g.stroke(); el(0.45, 0.02, 0.028, 0.04); body(c); dots([[0.35, -0.05]], 0.02, "#1c1618"); },
  wormlet(c, t, k) { for (const [w, s] of [[0.13, c.rim], [0.085, c.solid]]) { g.lineWidth = w; g.lineCap = "round"; g.strokeStyle = s; g.beginPath(); for (let i = 0; i <= 20; i++) { const f = i / 20; g.lineTo(-0.46 + f * 0.92, sin(f * 6 - t * 4 + k) * 0.11); } g.stroke(); } },
  phage(c) { g.lineWidth = 0.03; g.strokeStyle = c.rim; g.beginPath(); for (const s of [-1, 1]) for (const f of [1, 0.55]) { g.moveTo(0, 0.2); g.lineTo(s * 0.22 * f, 0.08); g.lineTo(s * 0.33 * f, 0.44); } g.stroke(); g.lineWidth = 0.09; g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0, 0.24); g.stroke(); g.lineWidth = 0.02; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + TAU / 12; g.lineTo(cos(a) * 0.19, -0.27 + sin(a) * 0.2); } g.closePath(); body(c); g.beginPath(); g.moveTo(-0.16, -0.17); g.lineTo(0, -0.33); g.lineTo(0.16, -0.17); g.closePath(); g.stroke(); },
  spiky(c, t, k) { g.lineWidth = 0.03; g.strokeStyle = c.rim; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + t * 0.3 + k; g.beginPath(); g.moveTo(cos(a) * 0.3, sin(a) * 0.3); g.lineTo(cos(a) * 0.43, sin(a) * 0.43); g.stroke(); dots([[cos(a) * 0.45, sin(a) * 0.45]], 0.045, c.solid); } el(0, 0, 0.32, 0.32); body(c); dots([[-0.08, -0.05], [0.1, 0.06], [-0.02, 0.13]], 0.055, c.core); },
};

const kept = new Map();
function colours(hex) {
  let c = kept.get(hex);
  if (c) return c;
  const [r, gg, b] = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)), mix = (f, a, add = 0) => `rgba(${[r, gg, b].map(v => Math.min(255, Math.round(v * f + add)))},${a})`;
  // clear in the middle and brighter to the rim, as a cell with light behind it
  const f = g.createRadialGradient(-0.05, -0.06, 0.02, 0, 0, 0.48); f.addColorStop(0, mix(1, 0.22, 90)); f.addColorStop(0.45, mix(1, 0.34, 30)); f.addColorStop(1, mix(0.9, 0.66));
  c = { fill: f, solid: mix(1, 0.9), rim: mix(1.05, 0.95, 40), core: mix(0.55, 0.85), pale: mix(1, 0.35, 70) };
  kept.set(hex, c);
  return c;
}

export function drawMicrobe(ctx, shape, color, t, seed) { g = ctx; DRAW[shape](colours(color), t, seed); }
