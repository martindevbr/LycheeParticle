// Spider webs and the nests of bees, wasps and ants, drawn in cells before the animals. A web is spun as it ages:
// a first thread, the frame and the spokes, then the spiral from the rim inwards; `hurt` tears holes in it.
// drawCall shows an animal that sings, in parts of its length: the throat of a frog swells, faint rings go out.
import { css } from "./paint.js";
const TAU = Math.PI * 2, { sin, cos, min, max, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const lit = (c, l) => css(c.map((v, k) => clamp(v * l[k], 0, 255)));

function orb(g, [x0, y0, x1, y1, , age, hurt], l, z, t, wind) {
  const d = hypot(x1 - x0, y1 - y0), R = min(11, d * 0.42), seed = x0 * 3.1 + y0, sway = sin(t * 0.9 + seed) * (0.10 + Math.abs(wind) * 0.10), cx = (x0 + x1) / 2 + sway, cy = (y0 + y1) / 2, n = 17, thin = max(0.035, 0.7 / z), frame = clamp((age - 150) / 90, 0, 1), spun = clamp((age - 240) / 360, 0, 1);
  const rim = k => R * (0.90 + 0.12 * hash(seed, k % n)), at = (k, r) => { const a = (k + (hash(seed + 5, k % n) - 0.5) * 0.35) / n * TAU; return [cx + cos(a) * r, cy + sin(a) * r * 0.96]; }, gone = (k, r) => hurt > 0.02 && hash(seed + (k % n) * 7, Math.floor(r / R * 5)) < hurt;
  const stroke = (a, w, f) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  g.strokeStyle = lit([232, 238, 242], l); g.lineCap = "round";
  const first = clamp(age / 150, 0, 1); stroke(0.75, thin * 1.3, () => { g.moveTo(x0, y0); if (first < 1 || !frame) g.lineTo(x0 + (x1 - x0) * first, y0 + (y1 - y0) * first + sin(first * Math.PI) * 0.6); else { const a = atan2(y0 - cy, x0 - cx), b = atan2(y1 - cy, x1 - cx); g.lineTo(cx + cos(a) * R * 0.88, cy + sin(a) * R * 0.85); g.moveTo(x1, y1); g.lineTo(cx + cos(b) * R * 0.88, cy + sin(b) * R * 0.85); } });
  if (!frame) return;
  stroke(0.62, thin, () => { for (let k = 0; k < n * frame; k++) { if (hash(seed + 9, k) < hurt * 0.8) continue; g.moveTo(cx, cy); g.lineTo(...at(k, rim(k))); } for (let k = 0; k < Math.floor(n * frame); k++) { if (gone(k, R * 0.99)) continue; g.moveTo(...at(k, rim(k))); g.lineTo(...at(k + 1, rim(k + 1))); } });
  const step = max(0.42, 2.6 / z), turns = Math.floor((R * 0.9 - 1.2) / step), all = turns * n;      // the sticky spiral, each piece sagging a little between two spokes
  if (spun > 0 && turns > 1) stroke(0.42, thin * 0.8, () => { for (let i = 0; i < all * spun; i++) { const r = R * 0.9 - i / n * step, k = i % n; if (gone(k, r)) continue; const p = at(k, r * rim(k) / R), q = at(k + 1, (r - step / n) * rim(k + 1) / R), sag = 0.05 * r; g.moveTo(...p); g.quadraticCurveTo((p[0] + q[0]) / 2 + (cx - (p[0] + q[0]) / 2) / r * sag, (p[1] + q[1]) / 2 + (cy - (p[1] + q[1]) / 2) / r * sag, ...q); } });
  stroke(0.7, thin, () => { for (let r = 0.25; r < 0.9; r += 0.3) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } });
  if (z > 12 && spun > 0.5) { g.globalAlpha = 0.55; g.fillStyle = lit([255, 255, 255], l); for (let i = 0; i < 26; i++) { const k = Math.floor(hash(seed, i + 40) * n), r = R * (0.3 + 0.6 * hash(seed, i + 80)); if (gone(k, r)) continue; const [x, y] = at(k, r); g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); } }      // dew
}
function tangle(g, [x0, y0, x1, y1, , age, hurt], l, z) {
  const d = hypot(x1 - x0, y1 - y0), R = min(11, d * 0.42), seed = x0 * 1.7 + y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, many = Math.round(46 * clamp(age / 600, 0.04, 1));
  g.strokeStyle = lit([226, 230, 232], l); g.lineWidth = max(0.03, 0.6 / z); g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  for (let k = 0; k < many; k++) { if (hash(seed, k + 200) < hurt) continue; const a = hash(seed, k) * TAU, b = a + 1.6 + hash(seed, k + 60) * 2.6, r = R * (0.55 + 0.45 * hash(seed, k + 90)), q = R * (0.4 + 0.6 * hash(seed, k + 120)); g.moveTo(cx + cos(a) * r, cy + sin(a) * r * 0.7); g.lineTo(cx + cos(b) * q, cy + sin(b) * q * 0.7); }
  g.stroke();
}
export function drawWebs(g, webs, z, light, t, wind) {
  g.save(); for (const w of webs) { const l = light((w[0] + w[2]) / 2, (w[1] + w[3]) / 2); (w[4] === 1 ? tangle : orb)(g, w, l, z, t, wind); } g.restore();
}

const blob = (g, x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, TAU); g.fill(); };
const NESTS = {
  1(g, x, y, stock, c) {      // combs of wax, side by side under the branch
    for (const [dx, h, k] of [[-1.5, 2.6, 0.78], [1.4, 2.9, 0.86], [0, 3.8, 1]]) { g.fillStyle = c([222 * k, 164 * k, 70 * k]); g.beginPath(); g.moveTo(x + dx - 1.3, y); g.bezierCurveTo(x + dx - 1.7, y + h, x + dx - 0.5, y + h * 1.15, x + dx, y + h * 1.15); g.bezierCurveTo(x + dx + 0.5, y + h * 1.15, x + dx + 1.7, y + h, x + dx + 1.3, y); g.fill(); }
    for (let r = 0; r < 7; r++) for (let k = -2; k <= 2; k++) { const px = x + (k + (r & 1) * 0.5) * 0.46, py = y + 0.5 + r * 0.46; if (Math.abs(px - x) < 1.15 - r * 0.07) blob(g, px, py, 0.17, 0.17, c(r * 5 + k + 2 < stock * 1.75 ? [255, 190, 60] : [138, 88, 36])); }
  },
  2(g, x, y, stock, c) {      // a ball of grey paper in layers, its door below
    const Y = y + 2.4; blob(g, x, Y, 2.3, 2.7, c([176, 164, 142])); g.lineWidth = 0.16; for (let k = 0; k < 7; k++) { g.strokeStyle = c(k & 1 ? [206, 196, 174] : [138, 126, 106]); g.beginPath(); const v = -2.1 + k * 0.68, w = 2.3 * Math.sqrt(max(0, 1 - (v / 2.7) ** 2)); g.moveTo(x - w, Y + v); g.quadraticCurveTo(x, Y + v + 0.75, x + w, Y + v); g.stroke(); } blob(g, x - 0.7, Y - 0.9, 0.7, 1, c([200, 190, 168])); blob(g, x + 0.3, Y + 2.1, 0.55, 0.38, c([42, 32, 24]));
  },
  3(g, x, y, stock, c) { blob(g, x, y, 0.95, 1.25, c([40, 26, 18])); blob(g, x, y, 0.7, 0.95, c([20, 13, 10])); g.lineCap = "round"; g.strokeStyle = c([196, 142, 74]); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y + 0.2); g.quadraticCurveTo(x + 0.9, y + 0.1, x + 1.5, y - 0.5); g.stroke(); blob(g, x + 1.6, y - 0.6, 0.42, 0.5, c([226, 178, 104]), 0.8); blob(g, x + 1.66, y - 0.65, 0.24, 0.31, c([52, 32, 20]), 0.8); },
  4(g, x, y, stock, c) { blob(g, x, y + 0.35, 1.5, 0.5, c([136, 102, 70])); blob(g, x, y + 0.2, 0.8, 0.3, c([30, 20, 14])); for (let k = 0; k < 14; k++) blob(g, x + (hash(x, k) - 0.5) * 4, y + 0.55 + hash(y, k) * 0.25, 0.17, 0.13, c([158, 122, 84])); },
  5(g, x, y, stock, c) {      // a hill of crumbs that grows with the store
    const w = 2.6 + stock * 0.05, h = 1.3 + stock * 0.035; g.fillStyle = c([124, 88, 58]); g.beginPath(); g.moveTo(x - w, y + 0.8); g.quadraticCurveTo(x - w * 0.45, y + 0.5 - h, x, y + 0.5 - h); g.quadraticCurveTo(x + w * 0.45, y + 0.5 - h, x + w, y + 0.8); g.fill();
    for (let k = 0; k < 70; k++) { const u = hash(x, k) * 2 - 1, top = y + 0.7 - h * (1 - Math.abs(u) ** 1.4), v = hash(y, k); blob(g, x + u * w * 0.92, top + v * (y + 0.7 - top), 0.15, 0.12, c([[156, 114, 76], [98, 68, 44], [182, 142, 98]][k % 3])); } blob(g, x, y + 0.62 - h, 0.5, 0.26, c([28, 18, 12]));
  },
};
export function drawNests(g, nests, light) { g.save(); for (const [x, y, kind, , stock] of nests) { const l = light(x, y); NESTS[kind]?.(g, x, y, stock || 0, v => lit(v, l)); } g.restore(); }
export function drawCall(g, frog, how, t, color, shade, px) {
  const beat = frog ? max(0, sin(t * 5)) ** 0.7 * (sin(t * 0.7) > -0.4 ? 1 : 0) : 0.5 + 0.5 * sin(t * 40), x = frog ? 0.29 : 0.05, y = frog ? 0.08 : -0.12; g.save();
  if (frog && beat > 0.05) { const r = 0.15 * beat * how; blob(g, x, y, r * 1.08, r, color); const l = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r * 1.1); l.addColorStop(0, "rgba(255,252,232,.75)"); l.addColorStop(0.6, "rgba(255,246,210,.18)"); l.addColorStop(1, "rgba(40,30,20,.35)"); blob(g, x, y, r * 1.08, r, l); if (shade > 0.02) blob(g, x, y, r * 1.08, r, `rgba(14,34,58,${shade})`); }
  g.strokeStyle = "#fff6dc"; g.lineWidth = 1.2 / px; for (let k = 0; k < 3; k++) { const u = (t * 0.9 + k / 3) % 1; g.globalAlpha = 0.34 * how * (1 - u) * min(1, u * 6); g.beginPath(); g.arc(x, y, 0.25 + u * 0.75, -0.95, 0.35); g.stroke(); } g.restore();
}
