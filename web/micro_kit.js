// What all drawings of the microscope share: colours from one hex, bodies of glass with light behind
// them, grains, whips (flagella) and fringes (cilia). The longest side of a microbe is 1, x is forward.
export const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, sqrt, PI } = Math;
export const hash = (k, n = 0) => { const v = sin(k * 127.1 + n * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

const kept = new Map();
export function tint(hex) {
  let c = kept.get(hex); if (c) return c;
  const rgb = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
  const m = (f, add, a) => `rgba(${rgb.map(v => max(0, min(255, Math.round(v * f + add)))).join()},${a})`;
  c = { hex, m, rim: m(0.4, 0, 0.85), deep: m(0.5, 0, 0.85), core: m(0.72, 0, 0.75), solid: m(1, 0, 0.92), body: m(1, 20, 0.5), pale: m(0.7, 95, 0.5), clear: m(0.45, 150, 0.45), line: m(0.55, 110, 0.75), faint: m(0.55, 110, 0.38) };
  kept.set(hex, c);
  return c;
}
// Clear in the middle, denser to the rim: a cell with a warm lamp under it. Kept, for what is painted live.
export function wash(g, c, r = 0.48) {
  const w = c.wash ||= {}; if (w[r]) return w[r];
  const f = w[r] = g.createRadialGradient(-0.06, -0.08, 0, 0, 0, r);
  f.addColorStop(0, c.m(0.5, 135, 0.3)); f.addColorStop(0.55, c.m(0.9, 45, 0.44)); f.addColorStop(1, c.m(0.72, 5, 0.72));
  return f;
}
export const el = (g, x, y, rx, ry = rx, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); };
export const dot = (g, x, y, r, color) => { g.fillStyle = color; el(g, x, y, r); g.fill(); };
export function loop(g, n, f) { g.beginPath(); for (let k = 0; k < n; k++) { const [x, y] = f(k / n * TAU, k); g.lineTo(x, y); } g.closePath(); }
// A closed smooth line through points.
export function smooth(g, p) {
  const n = p.length; g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
  for (let k = 0; k < n; k++) { const a = p[k], b = p[(k + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  g.closePath();
}
export const pill = (g, x, y, l, r) => { g.beginPath(); g.roundRect(x - l, y - r, l * 2, r * 2, r); };

// A translucent body for a texture: halo, colour, grains, the bright and the dark side of its edge.
export function glass(g, c, path, { a = 0.5, r = 0.5, grain = 0, seed = 1, edge = 0.014, halo = 0.045, x = 0, y = 0, inside } = {}) {
  g.save(); g.lineJoin = "round";
  for (const k of halo ? [1.5, 1, 0.55] : []) { path(); g.strokeStyle = "rgba(255,247,226,.075)"; g.lineWidth = halo * k; g.stroke(); }
  const f = g.createRadialGradient(x - r * 0.2, y - r * 0.25, 0, x, y, r);
  f.addColorStop(0, c.m(0.5, 130, a * 0.62)); f.addColorStop(0.55, c.m(0.92, 40, a * 0.95)); f.addColorStop(1, c.m(0.72, 0, min(0.95, a * 1.5)));
  path(); g.fillStyle = f; g.fill();
  g.save(); path(); g.clip();
  grains(g, c, grain, r, seed, x, y);
  if (inside) inside();
  g.translate(edge * 0.9, edge * 1.1); path(); g.strokeStyle = "rgba(255,250,232,.38)"; g.lineWidth = edge * 1.1; g.stroke();
  g.restore();
  rim(g, c, path, edge); g.restore();
}
// The edge of a clear body bends the light: a soft dark line, not an outline drawn with a pen.
export function rim(g, c, path, w) { for (const [k, a] of [[2.2, 0.13], [1.25, 0.27], [0.5, 0.55]]) { path(); g.strokeStyle = c.m(0.32, 0, a); g.lineWidth = w * k; g.stroke(); } }
// A cloud without an edge.
export function cloud(g, x, y, rx, ry, turn, color, clear) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, color); f.addColorStop(0.5, color); f.addColorStop(1, clear); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
export function grains(g, c, n, r, seed, x = 0, y = 0) {
  for (let k = 0; k < n; k++) {
    const a = hash(seed, k) * TAU, d = sqrt(hash(seed, k + 99)) * r, s = (0.007 + 0.016 * hash(seed, k + 7) ** 2) * min(1, r * 2.4);
    dot(g, x + cos(a) * d, y + sin(a) * d, s, k % 3 ? c.m(0.55, 0, 0.4) : c.m(0.5, 140, 0.55));
  }
}
// A round organelle: a nucleus, a chloroplast, a drop of oil.
export function bead(g, x, y, rx, ry, turn, fill, rim) { el(g, x, y, rx, ry, turn); g.fillStyle = fill; g.fill(); if (rim) { g.strokeStyle = rim; g.lineWidth = min(rx, ry) * 0.16; g.stroke(); } }
export const gleam = (g, x, y, r) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, "rgba(255,252,238,.75)"); f.addColorStop(1, "rgba(255,252,238,0)"); g.fillStyle = f; el(g, x, y, r); g.fill(); };

// Adds a beating flagellum to the path: from (x, y) towards the angle, the wave grows to the tip.
export function whip(g, x, y, angle, len, amp, waves, phase, n = 14) {
  const c = cos(angle), s = sin(angle);
  for (let k = 0; k <= n; k++) { const f = k / n, d = f * len, e = sin(f * waves * TAU - phase) * amp * min(1, 0.15 + f * 1.6); const px = x + c * d - s * e, py = y + s * d + c * e; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
}
// Adds a row of cilia to the path; edge(f) gives [x, y, nx, ny]. They beat one after the other, as wheat in wind.
export function fringe(g, edge, n, len, phase, waves = 5) {
  for (let k = 0; k < n; k++) {
    const f = k / n, [x, y, nx, ny] = edge(f), b = sin(f * waves * TAU - phase), l = len * (0.86 + 0.14 * b), s = b * len * 0.75;
    g.moveTo(x, y); g.quadraticCurveTo(x + nx * l * 0.6, y + ny * l * 0.6, x + nx * l - ny * s, y + ny * l + nx * s);
  }
}
// Lines are never thinner than most of a pixel, or they flicker.
export const thin = (g, w, px, color) => { g.lineWidth = max(w, 0.8 / px); if (color) g.strokeStyle = color; };
