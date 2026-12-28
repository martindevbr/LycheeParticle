// The forms of corals and their kin. Each paints one colony with its foot at 0,0 and up at -y, in cells:
// paint(x, c, day, size) once, or live(g, c, day, t, px) for each picture. c has cells (their middles),
// left, right, tall, color, tip, seed; day(colour) gives the colour in the light of the place.
// wide: usual width of a colony compared with the height of the species; sway: how far it leans in the water.
import { chance, dark, pale, blend, rgb, ball, TAU, sin, cos } from "./paint.js";

const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const NAMES = [[/cerebro/, "brain"], [/estrela|cogumelo/, "star"], [/bolha|bola/, "bubble"], [/mesa/, "table"], [/folha|alface|placa/, "plates"], [/leque|gorgon/, "fan"], [/barril|vaso|cesto|esponja-tubo/, "sponge"], [/orgao|dedo-c|coral-de-dedo|chifre|fogo|coral-de-aguas/, "twigs"], [/anemona/, "anemone"], [/martelo|coral-sol|polipo|mole/, "polyps"], [/dedo|codium|halimeda/, "fingers"], [/chifre|fogo|negro|fria|coral/, "horn"]];
export function formOf(sp, cells) {
  const hit = sp && NAMES.find(([re]) => re.test(plain(sp.name))); if (hit) return hit[1];
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), a = Math.max(...xs) - Math.min(...xs) + 1, b = Math.max(...ys) - Math.min(...ys) + 1, full = cells.length / (a * b);
  return full > 0.72 ? a > b * 1.3 ? "brain" : "sponge" : a > b * 1.8 ? "table" : "horn";
}

// Points at the ends of the colony, from the top, at least `gap` apart.
function ends(c, gap, most = 40) { const out = []; for (const p of [...c.cells].sort((a, b) => a[1] - b[1])) if (out.length < most && p[1] < -1.2 && !out.some(q => Math.hypot(q[0] - p[0], (q[1] - p[1]) * 0.55) < gap)) out.push([p[0], p[1] - 0.4]); return out.length ? out : [[0, -c.tall + 0.4]]; }
// A tree from the root to all the ends: [from, bend, to, width at both sides, is an end].
function tree(root, tips, w, out = []) {
  if (tips.length === 1) { const [t] = tips; out.push([root, [t[0] + (root[0] - t[0]) * 0.25, (root[1] + t[1]) / 2 + 0.3], t, w, w * 0.62, true]); return out; }
  tips.sort((a, b) => a[0] - b[0]); let cut = 1, best = -1; for (let k = 1; k < tips.length; k++) { const v = (tips[k][0] - tips[k - 1][0] + 0.4) * Math.min(k, tips.length - k); if (v > best) { best = v; cut = k; } }
  const mx = tips.reduce((s, t) => s + t[0], 0) / tips.length, low = Math.max(...tips.map(t => t[1])), fork = [root[0] + (mx - root[0]) * 0.55, Math.min(root[1] - 0.2, root[1] + (low - root[1]) * 0.5)], big = w * tips.length ** 0.3;
  out.push([root, [root[0], (root[1] + fork[1]) / 2], fork, big * 1.12, big * 0.95, false]); tree(fork, tips.slice(0, cut), w, out); tree(fork, tips.slice(cut), w, out); return out;
}
function boughs(x, list, c, tip, day, r, polyps) {
  const at = ([a, m, b], u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]], N = 7;
  for (const [color, k, dx, dy] of [[dark(c, 0.55), 1, 0, 0], [dark(c, 0.12), 0.80, -0.05, -0.02], [pale(c, 0.22), 0.34, -0.20, -0.04]]) for (const s of list) for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, w = s[3] + (s[4] - s[3]) * v, a = at(s, u), b = at(s, v); x.strokeStyle = day(s[5] ? blend(color, tip, Math.max(0, v - 0.45) * 1.7) : color); x.lineWidth = w * k; x.beginPath(); x.moveTo(a[0] + dx * w, a[1] + dy * w); x.lineTo(b[0] + dx * w, b[1] + dy * w); x.stroke(); }
  if (polyps) for (const s of list) { const n = Math.hypot(s[2][0] - s[0][0], s[2][1] - s[0][1]) * 5 | 0; for (let i = 0; i < n; i++) { const u = r(), [px, py] = at(s, u), w = s[3] + (s[4] - s[3]) * u, o = (r() - 0.5) * w * 0.95; x.fillStyle = day(r() < 0.5 ? pale(c, 0.2) : dark(c, 0.28)); x.beginPath(); x.arc(px + o, py + (r() - 0.5) * 0.3, 0.055 + r() * 0.05, 0, TAU); x.fill(); } }
}
// How far the colony reaches in each direction from its foot, smoothed: for domes and fans.
function reach(c) { const n = 25, r = new Array(n).fill(1.4); for (const [a, b] of c.cells) { const k = Math.round((Math.atan2(a, -Math.min(-0.01, b)) / Math.PI + 0.5) * (n - 1)); r[k] = Math.max(r[k], Math.hypot(a, b) + 0.5); } for (let q = 0; q < 3; q++) for (let k = 0; k < n; k++) r[k] = Math.max(r[k] * 0.6, (r[Math.max(0, k - 1)] + r[k] + r[Math.min(n - 1, k + 1)]) / 3); return a => { const k = Math.max(0, Math.min(n - 1.001, (a / Math.PI + 0.5) * (n - 1))), i = k | 0; return r[i] + (r[i + 1] - r[i]) * (k - i); }; }

const noise = (() => { const r = chance("reef"), v = Array.from({ length: 4096 }, r), s = t => t * t * (3 - 2 * t); return (x, y) => { const a = Math.floor(x), b = Math.floor(y), f = s(x - a), g = s(y - b), at = (i, j) => v[(i & 63) + (j & 63) * 64]; return (at(a, b) * (1 - f) + at(a + 1, b) * f) * (1 - g) + (at(a, b + 1) * (1 - f) + at(a + 1, b + 1) * f) * g; }; })();
// A round head with a pattern on its skin: pattern(u, v, radius) gives 0 (groove) .. 1 (ridge).
function dome(x, c, day, size, pattern, low, high) {
  const W = Math.max(3.4, (c.right - c.left) * 0.54), H = Math.max(2.4, c.tall * 0.98), mx = (c.left + c.right) / 2, s = Math.min(size, 28), n = Math.ceil(W * 2 * s), m = Math.ceil((H + 0.6) * s), d = new ImageData(n, m), A = day(low).match(/\d+/g).map(Number), B = day(high).match(/\d+/g).map(Number);
  for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < n; i++, o += 4) {
    const a = i / s - W, b = j / s - H, edge = 1 + (noise(Math.atan2(b, a) * 2.2 + c.seed * 50, 3) - 0.5) * 0.16, u = a / W / edge, v = b / H / edge, q = u * u + (b < 0 ? v * v : (b / 0.7) ** 2); if (q > 1) continue;
    const up = Math.sqrt(1 - q), bend = 1 + (1 - up) * 0.55, p = pattern(a * bend + c.seed * 90, b * bend + c.seed * 40, a, b), lit = 0.42 + 0.62 * Math.max(0, up * 0.55 - v * 0.55 - u * 0.28) + 0.12 * up, k = lit * (0.66 + 0.42 * p);
    for (let e = 0; e < 3; e++) d.data[o + e] = Math.min(255, (A[e] + (B[e] - A[e]) * p) * k * 1.25); d.data[o + 3] = 255 * Math.min(1, (1 - q) * W * s * 0.35);
  }
  const t = document.createElement("canvas"); t.width = n; t.height = m; t.getContext("2d").putImageData(d, 0, 0); x.drawImage(t, mx - W, -H, W * 2, H + 0.6);
}
const cellular = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let best = 9, px = 0, py = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = a + i + 0.5 + (noise(a + i, b + j) - 0.5) * 0.7, cy = b + j + 0.5 + (noise(a + i + 31, b + j + 17) - 0.5) * 0.7, d = Math.hypot(x - cx, y - cy); if (d < best) { best = d; px = x - cx; py = y - cy; } } return [best, Math.atan2(py, px)]; };

// A tube that stands from [x, 0] to [X, Y], with an open mouth.
function tubeOf(x, [ax, ay], [X, Y], w, flare, c, day, r, ribs) {
  const top = w * flare, tone = x.createLinearGradient(X - top, 0, X + top, 0); tone.addColorStop(0, day(dark(c, 0.25))); tone.addColorStop(0.28, day(pale(c, 0.16))); tone.addColorStop(0.6, day(dark(c, 0.12))); tone.addColorStop(1, day(dark(c, 0.58)));
  const body = () => { x.beginPath(); x.moveTo(ax - w * 0.62, ay); x.quadraticCurveTo(ax - w * 1.15, (ay + Y) / 2, X - top, Y); x.lineTo(X + top, Y); x.quadraticCurveTo(ax + w * 1.15, (ay + Y) / 2, ax + w * 0.62, ay); x.closePath(); };
  body(); x.fillStyle = tone; x.fill(); x.save(); body(); x.clip(); const l = ay - Y;
  if (ribs) for (let k = -4; k <= 4; k++) { x.strokeStyle = k % 2 ? "rgba(10,12,30,.24)" : "rgba(255,250,235,.12)"; x.lineWidth = w * 0.13; x.beginPath(); x.moveTo(ax + k * w * 0.14, ay); x.quadraticCurveTo(ax + k * w * 0.27, (ay + Y) / 2, X + k * top * 0.24, Y); x.stroke(); }
  for (let k = 0; k < l * w * 5; k++) { x.fillStyle = r() < 0.6 ? "rgba(10,12,30,.26)" : "rgba(255,248,230,.20)"; x.beginPath(); x.ellipse(ax + (X - ax) * r() + (r() - 0.5) * w * 2.2, Y + r() * l, 0.07 + r() * 0.06, 0.05 + r() * 0.05, 0, 0, TAU); x.fill(); } x.restore();
  x.beginPath(); x.ellipse(X, Y, top, top * 0.36, 0, 0, TAU); x.fillStyle = day(pale(c, 0.34)); x.fill(); x.beginPath(); x.ellipse(X, Y + top * 0.03, top * 0.76, top * 0.24, 0, 0, TAU); const hole = x.createLinearGradient(0, Y - top * 0.25, 0, Y + top * 0.25); hole.addColorStop(0, day(dark(c, 0.92))); hole.addColorStop(1, day(dark(c, 0.55))); x.fillStyle = hole; x.fill();
}
// Two layers: the ends at the back are darker, so the colony has depth.
function layers(c, gap) { const all = ends(c, gap), r = chance(c.seed), back = [], front = []; for (const t of all) (r() < 0.34 && all.length > 3 ? back : front).push(t); return [back, front.length ? front : back, r]; }

// Arms that wave in the water, thinner to their ends. All arms of one colour are filled together: strokes
// one by one are slow. arms(g, list of [x, y, angle, length, width, seed], t, colour, colour of the ends).
function arms(g, list, t, c, tip) {
  const done = list.map(([x, y, a, l, w, s]) => { const p = [[x, y, a]]; for (let k = 1, q = a; k <= 7; k++) { q += sin(t * 0.9 + s - k * 0.55) * 0.13; const [u, v] = p[k - 1]; p.push([u + cos(q) * l / 7, v + sin(q) * l / 7, q]); } return [p, w]; });
  const fill = (from, color) => {
    g.fillStyle = color; g.beginPath();
    for (const [p, w] of done) { const at = (k, side) => { const [x, y, q] = p[k], r = w * (0.5 - k * 0.042) * side; return [x - sin(q) * r, y + cos(q) * r]; }; g.moveTo(...at(from, 1)); for (let k = from + 1; k <= 7; k++) g.lineTo(...at(k, 1)); const [x, y, q] = p[7]; g.arc(x, y, w * 0.206, q + Math.PI / 2, q - Math.PI / 2, true); for (let k = 7; k >= from; k--) g.lineTo(...at(k, -1)); g.closePath(); }
    g.fill();
  };
  fill(0, c); fill(4, tip); return done.map(d => d[0][7]);
}

export const FORMS = {
  // square twigs that fork at right angles, each lit on its left and its top: the clean coral of pixel art
  twigs: { wide: 0.8, paint(x, c, day) {
    const r = chance(c.seed), H = c.tall, W = Math.max(3.4, Math.min(H * 0.62, (c.right - c.left) * 0.6)), w0 = Math.max(1, Math.min(2.2, H * 0.12)), parts = [];
    const bar = (a, b, w, h, d) => parts.push([a, b, w, h, d]);
    const twig = (a, b, l, w, d, way) => { bar(a - w / 2, b - l, w, l, d); if (d > 2 || l < 2.2) return; for (const s of way ? [way, -way] : [-1, 1]) { if (r() < (way && s !== way ? 0.80 : 0.22)) continue; const at = b - l * (d ? 0.28 + r() * 0.36 : 0.5 + r() * 0.24), out = Math.max(w * 1.1, l * (0.20 + r() * 0.16)), X = a + s * out, v = Math.max(0.62, w * 0.84); if (Math.abs(X) > W) continue; bar(Math.min(a, X) - v / 2, at - v, out + v, v, d + 1); twig(X, at - v * 0.5, Math.max(1.2, l * (0.42 + r() * 0.22)), v, d + 1, s); } };
    bar(-w0 * 0.8, -0.7, w0 * 1.6, 0.9, 0); twig(0, 0, H * 0.94, w0 * 1.15, 0, 0); for (const s of [-1, 1]) { const X = s * W * (0.42 + r() * 0.2), at = -H * (0.12 + r() * 0.12), v = w0 * 0.95; bar(Math.min(0, X) - v / 2, at - v, Math.abs(X) + v, v, 1); twig(X, at - v * 0.5, H * (0.42 + r() * 0.24), v, 1, s); }
    const tip = pale(c.tip, 0.16), low = dark(c.color, 0.45), put = (color, k, dx, dy, trim) => { x.fillStyle = day(color); for (const [a, b, w, h] of parts) x.fillRect(a + dx, b + dy, w * k, h - trim); };
    put(dark(c.color, 0.62), 1, 0.16, 0.16, 0); put(low, 1, 0, 0, 0); put(c.color, 0.74, 0, 0, 0); x.fillStyle = day(tip); for (const [a, b, w, h] of parts) { x.fillRect(a, b, w, Math.min(0.42, h * 0.5)); if (h > w * 1.2) x.fillRect(a, b, w * 0.24, h * 0.8); }
  } },
  horn: { wide: 0.75, paint(x, c, day) { const [back, front, r] = layers(c, 1.9), tip = blend(pale(c.tip, 0.5), [255, 252, 240], 0.35); if (back.length) boughs(x, tree([0.4, 0], back, 0.62), dark(c.color, 0.38), dark(tip, 0.3), day, r); boughs(x, tree([0, 0], front, 0.72), c.color, tip, day, r, true); } },
  fingers: { wide: 0.75, paint(x, c, day) { const [back, front, r] = layers(c, 1.95), tip = pale(c.tip, 0.3); if (back.length) boughs(x, tree([0.4, 0], back, 0.95), dark(c.color, 0.36), dark(tip, 0.3), day, r); boughs(x, tree([0, 0], front, 1.12), c.color, tip, day, r, true); } },
  fan: { wide: 0.7, sway: 0.05, paint(x, c, day, size) {
    const far = reach(c), r = chance(c.seed), tips = []; for (let k = 0; k <= 34; k++) { const a = (k / 34 - 0.5) * 2.5, l = far(a) * (0.93 + r() * 0.12); tips.push([sin(a) * l, -cos(a) * l]); } for (let k = 0; k < 26; k++) { const a = (r() - 0.5) * 2.3, l = far(a) * (0.35 + r() * 0.5); tips.push([sin(a) * l, -cos(a) * l]); }
    x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 34; k++) x.lineTo(...tips[k]); x.closePath(); x.save(); x.globalAlpha = 0.22; x.fillStyle = day(dark(c.color, 0.3)); x.fill(); x.globalAlpha = 1; x.clip();
    x.strokeStyle = day(c.color); x.lineWidth = Math.max(0.07, 0.8 / size); x.beginPath(); const s = 0.52, W = c.right - c.left; for (let j = 0; j * s < c.tall + 1; j++) for (let i = -W / s; i < W / s; i++) { const at = (i, j) => [(i + j % 2 * 0.5 + (noise(i + 9, j) - 0.5) * 0.7) * s, -(j + (noise(i, j + 40) - 0.5) * 0.7) * s], [a, b] = at(i, j); x.moveTo(a, b); x.lineTo(...at(i + 1, j)); x.moveTo(a, b); x.lineTo(...at(i + (j % 2 ? 1 : 0), j + 1)); x.moveTo(a, b); x.lineTo(...at(i + (j % 2 ? 0 : -1), j + 1)); } x.stroke(); x.restore();
    boughs(x, tree([0, 0], tips, 0.15), c.color, pale(c.tip, 0.25), day, r);
  } },
  brain: { wide: 0.95, paint(x, c, day, size) { dome(x, c, day, size, (u, v) => { const n = noise(u * 0.42, v * 0.42) + noise(u * 0.9 + 7, v * 0.9) * 0.45; return Math.abs(sin(n * 15)) ** 0.7; }, dark(c.color, 0.45), pale(c.tip, 0.12)); } },
  star: { wide: 0.95, paint(x, c, day, size) { const one = /cogumelo/i.test(c.sp?.name || ""); dome(x, c, day, size, one ? (u, v, a, b) => 0.5 + 0.5 * sin(Math.atan2(b + c.tall * 0.85, a) * 44) * Math.min(1, Math.hypot(a, b + c.tall * 0.85)) : (u, v) => { const [d, a] = cellular(u * 1.15, v * 1.15); return d < 0.13 ? 1 : d < 0.33 ? 0.25 + 0.3 * sin(a * 9) : Math.min(1, 0.55 + (d - 0.33) * 2); }, dark(c.color, 0.35), pale(c.tip, 0.08)); } },
  bubble: { wide: 0.95, paint(x, c, day) { const r = chance(c.seed), far = reach(c), list = []; for (let k = 0; k < 46; k++) { const a = (r() - 0.5) * 3, l = far(a) * Math.sqrt(r()) * 0.92; list.push([sin(a) * l, -cos(a) * l - 0.2, 0.55 + r() * 0.5]); } list.sort((a, b) => b[1] * 0 + a[2] - b[2]); for (const [a, b, s] of list) { x.globalAlpha = 0.86; ball(x, a, b, s, s * 1.1, rgbOf(day(blend(c.color, c.tip, r()))), r() - 0.5, 0.42); x.globalAlpha = 0.8; x.fillStyle = "rgba(255,255,255,.7)"; x.beginPath(); x.ellipse(a - s * 0.32, b - s * 0.45, s * 0.2, s * 0.12, -0.5, 0, TAU); x.fill(); } x.globalAlpha = 1; } },
  table: { wide: 1.35, paint(x, c, day) {
    const r = chance(c.seed), W = (c.right - c.left) / 2 + 0.4, mx = (c.left + c.right) / 2, tiers = c.tall > 9 ? 3 : c.tall > 5 ? 2 : 1;
    x.strokeStyle = day(dark(c.color, 0.5)); x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0, -c.tall * 0.5, mx, -c.tall + 1); x.stroke(); x.strokeStyle = day(dark(c.color, 0.25)); x.lineWidth = 0.7; x.stroke();
    for (let k = 0; k < tiers; k++) { const y = -c.tall * (1 - (tiers - 1 - k) * 0.30) + 0.9, w = W * (k === tiers - 1 ? 1 : 0.62 + r() * 0.2), X = mx + (k === tiers - 1 ? 0 : (k % 2 ? 1 : -1) * W * 0.3), h = 0.8;
      x.fillStyle = day(dark(c.color, 0.62)); x.beginPath(); x.moveTo(X - w, y); x.quadraticCurveTo(X - w * 0.3, y + h * 1.8, X, y + h * 2.1); x.quadraticCurveTo(X + w * 0.3, y + h * 1.8, X + w, y); x.fill();
      x.fillStyle = day(dark(c.color, 0.1)); x.beginPath(); x.ellipse(X, y, w, h * 0.55, 0, 0, TAU); x.fill();
      for (let i = 0, n = w * 7 | 0; i < n; i++) { const u = (i + r()) / n * 2 - 1, a = X + u * w * 0.98, b = y + (r() - 0.6) * h * 0.8 * Math.sqrt(1 - u * u), l = 0.45 + r() * 0.5; x.lineWidth = 0.24; x.strokeStyle = day(dark(c.color, 0.25 * r())); x.beginPath(); x.moveTo(a, b); x.lineTo(a + u * 0.25, b - l); x.stroke(); x.lineWidth = 0.17; x.strokeStyle = day(pale(c.tip, 0.4)); x.beginPath(); x.moveTo(a + u * 0.2, b - l * 0.8); x.lineTo(a + u * 0.25, b - l); x.stroke(); }
    }
  } },
  plates: { wide: 1, paint(x, c, day) { const r = chance(c.seed), W = (c.right - c.left) / 2, n = Math.max(4, c.tall * 1.1 | 0); for (let k = 0; k < n; k++) { const u = k / (n - 1), y = -c.tall * (1 - u * 0.86) + 0.8, w = W * (0.42 + 0.5 * u) * (0.8 + r() * 0.4), X = (c.left + c.right) / 2 * (1 - u) + (r() - 0.5) * W * 0.8, h = w * 0.42, tone = x.createLinearGradient(0, y - h * 0.3, 0, y + h); tone.addColorStop(0, day(pale(c.color, 0.10))); tone.addColorStop(1, day(dark(c.color, 0.62))); const path = q => { x.beginPath(); x.moveTo(X - w * q, y); for (let i = 1; i <= 9; i++) x.lineTo(X - w * q + 2 * w * q * i / 9, y + sin(i * 1.9 + k) * h * 0.12 - sin(i / 9 * Math.PI) * h * 0.22 * q); x.quadraticCurveTo(X + w * 0.6 * q, y + h * q, X, y + h * 1.25 * q); x.quadraticCurveTo(X - w * 0.6 * q, y + h * q, X - w * q, y); x.closePath(); }; path(1); x.fillStyle = tone; x.fill(); x.strokeStyle = "rgba(255,250,240,.13)"; x.lineWidth = 0.08; for (const q of [0.85, 0.7, 0.55]) { path(q); x.stroke(); } x.beginPath(); x.moveTo(X - w, y); for (let i = 1; i <= 9; i++) x.lineTo(X - w + 2 * w * i / 9, y + sin(i * 1.9 + k) * h * 0.12 - sin(i / 9 * Math.PI) * h * 0.22); x.strokeStyle = day(pale(c.tip, 0.42)); x.lineWidth = 0.2; x.stroke(); } } },
  sponge: { wide: 0.7, paint(x, c, day) {
    const name = c.sp?.name || "", r = chance(c.seed), big = /barril|vaso/i.test(name), W = c.right - c.left, tips = big ? ends(c, Math.max(4, W * 0.55), 3) : ends(c, 2.3, 9), w = big ? Math.max(1.5, W / tips.length * 0.40) : 0.85;
    tips.sort((a, b) => a[1] - b[1]); for (const t of tips) tubeOf(x, [t[0] * 0.55, 0], t, w * (0.9 + r() * 0.25), /vaso/i.test(name) ? 1.3 : big ? 0.86 : 0.95, r() < 0.35 && tips.length > 2 ? dark(c.color, 0.25) : c.color, day, r, big || /cesto/i.test(name));
  } },
  pipes: { wide: 0.8, paint(x, c, day) { const r = chance(c.seed), tips = ends(c, 0.95, 60); tips.sort((a, b) => a[1] - b[1]); for (const t of tips) { const a = [t[0] * 0.72, 0], w = 0.34, m = [t[0] * 0.95, t[1] / 2]; for (const [k, f] of [[1, dark(c.color, 0.55)], [0.72, dark(c.color, 0.05)], [0.25, pale(c.color, 0.35)]]) { x.strokeStyle = day(f); x.lineWidth = w * 2 * k; x.beginPath(); x.moveTo(a[0] - (1 - k) * 0.14, 0); x.quadraticCurveTo(m[0] - (1 - k) * 0.14, m[1], t[0] - (1 - k) * 0.14, t[1]); x.stroke(); } for (let q = t[1] + 1.2; q < -1; q += 1.7) { x.strokeStyle = day(dark(c.color, 0.6)); x.lineWidth = 0.13; const u = q / t[1], X = a[0] + (t[0] - a[0]) * u; x.beginPath(); x.moveTo(X - 0.4, q); x.lineTo(X + 0.4, q); x.stroke(); } for (let k = 0; k < 8; k++) { const q = -Math.PI * (0.02 + k / 7 * 0.96); x.strokeStyle = day(k % 2 ? c.tip : pale(c.tip, 0.3)); x.lineWidth = 0.15; x.beginPath(); x.moveTo(t[0], t[1]); x.quadraticCurveTo(t[0] + cos(q) * 0.35, t[1] - 0.35, t[0] + cos(q) * 0.72, t[1] - 0.1 + sin(q) * 0.55); x.stroke(); } } } },
  anemone: { wide: 1.1, paint(x, c, day, size) { this.live(x, c, day, c.seed * 9, size); }, live(g, c, day, t, px) {
    const W = Math.max(1.6, Math.min(5, (c.right - c.left) * 0.42)), H = c.tall, n = px > 9 ? 44 : 24, foot = -H * 0.34, body = rgb(c.sp?.c1 || c.color); g.lineCap = "round";
    const f = g.createLinearGradient(-W, 0, W, 0); f.addColorStop(0, day(dark(body, 0.45))); f.addColorStop(0.35, day(dark(body, 0.1))); f.addColorStop(1, day(dark(body, 0.6))); g.fillStyle = f; g.beginPath(); g.moveTo(-W * 0.72, 0.3); g.quadraticCurveTo(-W * 0.6, foot * 0.5, -W * 0.95, foot); g.lineTo(W * 0.95, foot); g.quadraticCurveTo(W * 0.6, foot * 0.5, W * 0.72, 0.3); g.fill();
    const rows = [[], [], []];
    for (let k = 0; k < n; k++) { const back = k < n * 0.45, q = back ? k / (n * 0.45) : (k - n * 0.45) / (n * 0.55), u = (q * 2 - 1) * 0.98, e = Math.abs(sin(k * 91.7 + c.seed * 9)); rows[back ? 0 : 1 + k % 2].push([u * W * 0.9, foot + (back ? 0 : 0.25), -Math.PI / 2 + u * (back ? 1.0 : 1.35) + (e - 0.5) * 0.3, H * (back ? 0.82 : 0.62) * (0.75 + e * 0.45), 0.42, k * 1.7 + u * 2]); }
    rows.forEach((row, k) => { const ends = arms(g, row, t, day(dark(body, [0.4, 0.13, 0][k])), day(k ? pale(c.tip, 0.12) : dark(c.tip, 0.3))); if (k) { g.fillStyle = day(pale(c.tip, 0.4)); g.beginPath(); for (const [x, y] of ends) { g.moveTo(x + 0.2, y); g.arc(x, y, 0.2, 0, TAU); } g.fill(); } });
  } },
  polyps: { wide: 0.9, paint(x, c, day, size) { this.live(x, c, day, c.seed * 9, size); }, live(g, c, day, t, px) {
    const hammer = /martelo/i.test(c.sp?.name || ""), heads = c.heads ||= ends(c, hammer ? 1.7 : 1.9, 16).sort((a, b) => a[1] - b[1]); g.lineCap = "round";
    for (const [X, Y] of heads) { g.strokeStyle = day(dark(c.color, 0.55)); g.lineWidth = 0.9; g.beginPath(); g.moveTo(X * 0.5, 0.2); g.quadraticCurveTo(X * 0.9, Y * 0.4, X, Y + 0.8); g.stroke(); g.strokeStyle = day(dark(c.color, 0.15)); g.lineWidth = 0.5; g.stroke();
      const n = px > 9 ? 13 : 8, row = Array.from({ length: n }, (_, k) => [X, Y + 0.6, -Math.PI * (k / (n - 1) * 1.16 - 0.08), hammer ? 1.7 : 1.15, hammer ? 0.24 : 0.28, X + k]), tips = arms(g, row, t, day(c.color), day(pale(c.tip, 0.15)));
      if (hammer) { g.strokeStyle = day(pale(c.tip, 0.35)); g.lineWidth = 0.3; g.beginPath(); for (const [x, y, q] of tips) { g.moveTo(x - sin(q) * 0.24, y + cos(q) * 0.24); g.lineTo(x + sin(q) * 0.24, y - cos(q) * 0.24); } g.stroke(); }
      if (!hammer) { g.fillStyle = day(dark(c.color, 0.3)); g.beginPath(); g.ellipse(X, Y + 0.5, 0.42, 0.24, 0, 0, TAU); g.fill(); } }
  } },
};
const rgbOf = s => s.match(/\d+/g).slice(0, 3).map(Number);
