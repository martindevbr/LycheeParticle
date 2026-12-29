// Spider webs and the nests of bees, wasps and ants, drawn in cells before the animals. A web is spun as it ages:
// a first thread, the frame and the spokes, then the spiral from the rim inwards; `hurt` tears holes in it.
// drawCall shows an animal that sings, in parts of its length: the throat of a frog swells, faint rings go out.
import { css } from "./paint.js";
import { origin } from "./slide.js";
const TAU = Math.PI * 2, { sin, cos, min, max, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const lit = (c, l) => css(c.map((v, k) => clamp(v * l[k], 0, 255)));

function orb(g, [x0, y0, x1, y1, , age, hurt], l, z, t, wind) {
  const d = hypot(x1 - x0, y1 - y0), R = min(11, d * 0.42), seed = (x0 + origin.x) * 3.1 + y0 + origin.y, sway = sin(t * 0.9 + seed) * (0.10 + Math.abs(wind) * 0.10), cx = (x0 + x1) / 2 + sway, cy = (y0 + y1) / 2, n = 17, thin = max(0.035, 0.7 / z), frame = clamp((age - 150) / 90, 0, 1), spun = clamp((age - 240) / 360, 0, 1);
  const rim = k => R * (0.90 + 0.12 * hash(seed, k % n)), at = (k, r) => { const a = (k + (hash(seed + 5, k % n) - 0.5) * 0.35) / n * TAU; return [cx + cos(a) * r, cy + sin(a) * r * 0.96]; }, gone = (k, r) => hurt > 0.02 && hash(seed + (k % n) * 7, Math.floor(r / R * 5)) < hurt;
  const stroke = (a, w, f) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  g.strokeStyle = lit([232, 238, 242], l); g.lineCap = "round";
  const first = clamp(age / 150, 0, 1); stroke(0.75, thin * 1.3, () => { g.moveTo(x0, y0); if (first < 1 || !frame) g.lineTo(x0 + (x1 - x0) * first, y0 + (y1 - y0) * first + sin(first * Math.PI) * 0.6); else { const a = atan2(y0 - cy, x0 - cx), b = atan2(y1 - cy, x1 - cx); g.lineTo(cx + cos(a) * R * 0.88, cy + sin(a) * R * 0.85); g.moveTo(x1, y1); g.lineTo(cx + cos(b) * R * 0.88, cy + sin(b) * R * 0.85); } });
  if (!frame) return;
  stroke(0.62, thin, () => { for (let k = 0; k < n * frame; k++) { if (hash(seed + 9, k) < hurt * 0.8) continue; g.moveTo(cx, cy); g.lineTo(...at(k, rim(k))); } for (let k = 0; k < Math.floor(n * frame); k++) { if (gone(k, R * 0.99)) continue; g.moveTo(...at(k, rim(k))); g.lineTo(...at(k + 1, rim(k + 1))); } });
  const step = max(0.42, 2.6 / z), turns = Math.floor((R * 0.9 - 1.2) / step), all = turns * n;      // the sticky spiral, each piece sagging a little between two spokes
  if (spun > 0 && turns > 1) stroke(0.42, thin * 0.8, () => { for (let i = 0; i < all * spun; i++) { const r = R * 0.9 - i / n * step, k = i % n; if (gone(k, r)) continue; const p = at(k, r * rim(k) / R), q = at(k + 1, (r - step / n) * rim(k + 1) / R), sag = 0.05 * r; g.moveTo(...p); g.quadraticCurveTo((p[0] + q[0]) / 2 + (cx - (p[0] + q[0]) / 2) / r * sag, (p[1] + q[1]) / 2 + (cy - (p[1] + q[1]) / 2) / r * sag, ...q); } });
  stroke(0.7, thin, () => { for (let r = 0.25; r < 0.9; r += 0.3) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } });
  if (z > 9 && spun > 0.5) { g.globalAlpha = 0.55 * Math.min(1, (z - 9) / 9); g.fillStyle = lit([255, 255, 255], l); for (let i = 0; i < 26; i++) { const k = Math.floor(hash(seed, i + 40) * n), r = R * (0.3 + 0.6 * hash(seed, i + 80)); if (gone(k, r)) continue; const [x, y] = at(k, r); g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); } }      // dew
}
function tangle(g, [x0, y0, x1, y1, , age, hurt], l, z) {
  const d = hypot(x1 - x0, y1 - y0), R = min(11, d * 0.42), seed = (x0 + origin.x) * 1.7 + y0 + origin.y, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, many = Math.round(46 * clamp(age / 600, 0.04, 1));
  g.strokeStyle = lit([226, 230, 232], l); g.lineWidth = max(0.03, 0.6 / z); g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  for (let k = 0; k < many; k++) { if (hash(seed, k + 200) < hurt) continue; const a = hash(seed, k) * TAU, b = a + 1.6 + hash(seed, k + 60) * 2.6, r = R * (0.55 + 0.45 * hash(seed, k + 90)), q = R * (0.4 + 0.6 * hash(seed, k + 120)); g.moveTo(cx + cos(a) * r, cy + sin(a) * r * 0.7); g.lineTo(cx + cos(b) * q, cy + sin(b) * q * 0.7); }
  g.stroke();
}
export function drawWebs(g, webs, z, light, t, wind) {
  g.save(); for (const w of webs) { const l = light((w[0] + w[2]) / 2, (w[1] + w[3]) / 2); (w[4] === 1 ? tangle : orb)(g, w, l, z, t, wind); } g.restore();
}

const blob = (g, x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, TAU); g.fill(); };
const NESTS = {
  1(g, x, y, stock, c, z, t) {      // round combs of wax side by side, grown fast to the branch; the front one shows its cells
    const combs = [[-3.1, 2.3, 0.85, 0.7], [3.0, 2.7, 0.9, 0.76], [-1.75, 3.6, 1.1, 0.86], [1.65, 4.1, 1.15, 0.92], [-0.05, 4.8, 1.3, 1]], full = clamp(stock / 20, 0, 1), rise = 1.1;
    g.fillStyle = c([112, 74, 34]); g.beginPath(); g.moveTo(x - 4, y - rise + 0.2); g.quadraticCurveTo(x, y - rise - 1.1, x + 4, y - rise + 0.2); g.quadraticCurveTo(x, y - rise + 1.5, x - 4, y - rise + 0.2); g.fill();      // dark wax that holds them
    combs.forEach(([dx, h, w, k], n) => {
      const X = x + dx, Y = y - rise, shape = () => { g.beginPath(); g.moveTo(X - w * 0.35, Y); g.bezierCurveTo(X - w * 1.35, Y + h * 0.12, X - w * 1.1, Y + h * 0.95, X, Y + h); g.bezierCurveTo(X + w * 1.1, Y + h * 0.95, X + w * 1.35, Y + h * 0.12, X + w * 0.35, Y); g.closePath(); };
      const wax = g.createLinearGradient(X, Y, X, Y + h); wax.addColorStop(0, c([186 * k, 122 * k, 48 * k])); wax.addColorStop(0.45, c([238 * k, 176 * k, 72 * k])); wax.addColorStop(1, c([250 * k, 214 * k, 128 * k])); shape(); g.fillStyle = wax; g.fill();
      g.save(); shape(); g.clip(); const side = 0.155, sx = side * 1.732, sy = side * 1.5;
      if (z > 7) for (let r = 0; r * sy < h; r++) for (let q = -7; q <= 7; q++) { const u = (q + (r & 1) * 0.5) * sx, v = 0.35 + r * sy; if (Math.abs(u) > w * 1.15) continue; const honey = v / h < 0.15 + full * 0.55 + (hash(q + n * 9, r) - 0.5) * 0.2, brood = !honey && hash(q, r + n * 5) > 0.72; g.beginPath(); for (let e = 0; e < 6; e++) g.lineTo(X + u + cos((e + 0.5) * 1.0472) * side * 0.80, Y + v + sin((e + 0.5) * 1.0472) * side * 0.80); g.fillStyle = c(honey ? [236 * k, 158 * k, 34 * k] : brood ? [206 * k, 160 * k, 96 * k] : [158 * k, 100 * k, 40 * k]); g.fill(); if (honey && z > 18) blob(g, X + u - 0.04, Y + v - 0.05, 0.035, 0.025, c([255, 232, 160])); }
      const round = g.createLinearGradient(X - w * 1.15, 0, X + w * 1.15, 0); round.addColorStop(0, "rgba(50,24,6,.5)"); round.addColorStop(0.3, "rgba(50,24,6,0)"); round.addColorStop(0.62, "rgba(255,240,190,.10)"); round.addColorStop(1, "rgba(50,24,6,.42)"); g.fillStyle = round; g.fillRect(X - w * 1.3, Y, w * 2.6, h); g.restore();
      shape(); g.strokeStyle = c([255 * k, 222 * k, 142 * k]); g.lineWidth = 0.07; g.stroke();
    });
    if (z > 5) for (let b = 0; b < 9; b++) {      // bees that crawl over it
      const s = t * (0.05 + 0.04 * hash(b, 1)) + b * 2.4, bx = x + sin(s * 1.3 + b) * 2.1, by = y - 0.2 + (0.5 + 0.5 * sin(s * 0.9 + b * 1.7)) * 2.9, a = atan2(cos(s * 0.9 + b * 1.7) * 1.3, cos(s * 1.3 + b) * 2.7); g.save(); g.translate(bx, by); g.rotate(a); blob(g, -0.13, 0, 0.21, 0.12, c([196, 128, 30])); g.fillStyle = c([44, 28, 14]); g.fillRect(-0.2, -0.11, 0.055, 0.22); g.fillRect(-0.09, -0.115, 0.055, 0.23); blob(g, 0.12, 0, 0.12, 0.11, c([120, 84, 38])); blob(g, 0.26, 0, 0.07, 0.075, c([40, 28, 18])); g.globalAlpha = 0.45; blob(g, -0.10, -0.09, 0.19, 0.055, c([235, 240, 244]), 0.35); blob(g, -0.10, 0.09, 0.19, 0.055, c([235, 240, 244]), -0.35); g.globalAlpha = 1; g.restore();
    }
  },
  2(g, x, y, stock, c) {      // a ball of grey paper in layers, its door below
    const Y = y + 2.4; blob(g, x, Y, 2.3, 2.7, c([176, 164, 142])); g.lineWidth = 0.16; for (let k = 0; k < 7; k++) { g.strokeStyle = c(k & 1 ? [206, 196, 174] : [138, 126, 106]); g.beginPath(); const v = -2.1 + k * 0.68, w = 2.3 * Math.sqrt(max(0, 1 - (v / 2.7) ** 2)); g.moveTo(x - w, Y + v); g.quadraticCurveTo(x, Y + v + 0.75, x + w, Y + v); g.stroke(); } blob(g, x - 0.7, Y - 0.9, 0.7, 1, c([200, 190, 168])); blob(g, x + 0.3, Y + 2.1, 0.55, 0.38, c([42, 32, 24]));
  },
  3(g, x, y, stock, c) { blob(g, x, y, 0.95, 1.25, c([40, 26, 18])); blob(g, x, y, 0.7, 0.95, c([20, 13, 10])); g.lineCap = "round"; g.strokeStyle = c([196, 142, 74]); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y + 0.2); g.quadraticCurveTo(x + 0.9, y + 0.1, x + 1.5, y - 0.5); g.stroke(); blob(g, x + 1.6, y - 0.6, 0.42, 0.5, c([226, 178, 104]), 0.8); blob(g, x + 1.66, y - 0.65, 0.24, 0.31, c([52, 32, 20]), 0.8); },
  4(g, x, y, stock, c) {      // a dark opening in the soil, that goes down and fades, with a thin rim of crumbs
    const Y = y + 0.5, hole = g.createLinearGradient(x, Y - 0.2, x, Y + 1.9); hole.addColorStop(0, "rgba(18,11,7,.95)"); hole.addColorStop(0.5, "rgba(22,14,9,.75)"); hole.addColorStop(1, "rgba(22,14,9,0)"); g.fillStyle = hole; g.beginPath(); g.moveTo(x - 0.62, Y - 0.12); g.quadraticCurveTo(x, Y + 0.12, x + 0.62, Y - 0.12); g.quadraticCurveTo(x + 0.6, Y + 1.0, x + 0.25, Y + 1.9); g.lineTo(x - 0.3, Y + 1.9); g.quadraticCurveTo(x - 0.5, Y + 0.9, x - 0.62, Y - 0.12); g.fill();
    for (let k = 0; k < 16; k++) { const s = k & 1 ? 1 : -1, d = hash(x + origin.x, k); blob(g, x + s * (0.62 + d * 0.7), Y - 0.12 - (1 - d) * 0.14 * hash(y + origin.y, k), 0.12, 0.09, c([[112, 80, 52], [84, 58, 38], [138, 102, 68]][k % 3])); }
  },
  5(g, x, y, stock, c) {      // a hill of crumbs that grows with the store
    const w = 2.6 + stock * 0.05, h = 1.3 + stock * 0.035; g.fillStyle = c([124, 88, 58]); g.beginPath(); g.moveTo(x - w, y + 0.8); g.quadraticCurveTo(x - w * 0.45, y + 0.5 - h, x, y + 0.5 - h); g.quadraticCurveTo(x + w * 0.45, y + 0.5 - h, x + w, y + 0.8); g.fill();
    for (let k = 0; k < 70; k++) { const u = hash(x + origin.x, k) * 2 - 1, top = y + 0.7 - h * (1 - Math.abs(u) ** 1.4), v = hash(y + origin.y, k); blob(g, x + u * w * 0.92, top + v * (y + 0.7 - top), 0.15, 0.12, c([[156, 114, 76], [98, 68, 44], [182, 142, 98]][k % 3])); } blob(g, x, y + 0.62 - h, 0.5, 0.26, c([28, 18, 12]));
  },
};
export function drawNests(g, nests, light, z, t) { g.save(); for (const [x, y, kind, , stock] of nests) { const l = light(x, y); NESTS[kind]?.(g, x, y, stock || 0, v => lit(v, l), z, t); } g.restore(); }
export function drawCall(g, frog, how, t, color, shade, px) {
  const beat = frog ? max(0, sin(t * 5)) ** 0.7 * (sin(t * 0.7) > -0.4 ? 1 : 0) : 0.5 + 0.5 * sin(t * 40), x = frog ? 0.29 : 0.05, y = frog ? 0.08 : -0.12; g.save();
  if (frog && beat > 0.05) { const r = 0.15 * beat * how; blob(g, x, y, r * 1.08, r, color); const l = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r * 1.1); l.addColorStop(0, "rgba(255,252,232,.75)"); l.addColorStop(0.6, "rgba(255,246,210,.18)"); l.addColorStop(1, "rgba(40,30,20,.35)"); blob(g, x, y, r * 1.08, r, l); if (shade > 0.02) blob(g, x, y, r * 1.08, r, `rgba(14,34,58,${shade})`); }
  g.strokeStyle = "#fff6dc"; g.lineWidth = 1.2 / px; for (let k = 0; k < 3; k++) { const u = (t * 0.9 + k / 3) % 1; g.globalAlpha = 0.34 * how * (1 - u) * min(1, u * 6); g.beginPath(); g.arc(x, y, 0.25 + u * 0.75, -0.95, 0.35); g.stroke(); } g.restore();
}
