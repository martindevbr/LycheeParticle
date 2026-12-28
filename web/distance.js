// The far land behind a scene: three planes of pixel art, painted once for each scene, the far one on top of the
// picture and the near one at its foot. A dot is half a cell. shaders.js draws them behind sky and water, slower the
// farther they are, and fades them into the air. LANDS says what stands in each scene; add a line for a new one.
import { chance, mk } from "./paint.js";

export const WIDE = 1024, TALL = 384, PLANES = 3, HIGH = TALL * PLANES;      // the picture; it repeats sideways
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
// what stands on each plane (far, middle, near), ground under it, leaves, and the tint shaders.js mixes in
const SEA = [["walls"], ["walls", "temple"], ["walls", "corals"]];
const LANDS = {
  floresta: [[["hills", "giants"], ["giants", "steps"], ["steps", "temple", "giants"]], "#5a4a40", "#4f8a48", "#3c7466", 1, .46],
  amazonia: [[["giants"], ["giants", "palms"], ["giants", "palms", "steps"]], "#54443a", "#478248", "#35705c", 1, .46],
  outono: [[["hills", "rounds"], ["giants"], ["giants", "steps"]], "#5c4a3c", "#b8783a", "#8a6444", .9, .42],
  jardim: [[["hills"], ["rounds"], ["rounds", "ruin"]], "#5a5046", "#639a48", "#4a7450", .8, .34], campo: [[["hills"], ["hills", "rounds"], ["rounds"]], "#5a5046", "#6ca04a", "#527a50", .3, .30],
  fazenda: [[["hills"], ["hills", "rounds"], ["rounds", "barn"]], "#5e5040", "#769a46", "#5c7a48", .5, .30],
  taiga: [[["peaks"], ["firs"], ["firs"]], "#4c5054", "#3f6a56", "#3c5c5c", 1, .46], montanha: [[["peaks"], ["peaks", "firs"], ["firs"]], "#5c6470", "#4a6e54", "#4a6474", .9, .55],
  tundra: [[["peaks"], ["hills"], ["hills"]], "#666860", "#7c8468", "#6c7868", .5, .34], polo: [[["ice"], ["ice"], ["ice"]], "#8fb4c8", "#dcecf2", "#86a4b4", 0, .36],
  savana: [[["hills"], ["hills", "acacias"], ["acacias"]], "#7c6444", "#8f8a44", "#8a7c50", .5, .30], cerrado: [[["mesas"], ["hills", "acacias"], ["acacias", "rounds"]], "#7c5a40", "#86903f", "#7a7648", .7, .32],
  caatinga: [[["mesas"], ["hills"], ["cacti"]], "#8c6444", "#8a8c50", "#8c7452", .6, .32], deserto: [[["mesas"], ["dunes"], ["dunes", "ruin"]], "#b48a5a", "#d2ac74", "#b08c5c", 0, .34],
  pantano: [[["giants"], ["giants"], ["giants", "reeds"]], "#46463a", "#5c7c42", "#4a6a50", .8, .42], mangue: [[["hills"], ["giants"], ["giants", "palms"]], "#4c463c", "#4f8448", "#41684e", .9, .38],
  restinga: [[["hills"], ["hills"], ["palms"]], "#8a7a5c", "#6e9a54", "#6a8470", .5, .30], vulcao: [[["peaks"], ["peaks"], ["steps"]], "#4c4648", "#5a6a48", "#5a5a58", .5, .50],
  recife: [SEA, "#3f6f94", "#2f9a86", "#2c6a80", 1, .62], paredao: [SEA, "#3f6f94", "#2f9a86", "#2c6a80", 1, .66], abismo: [[["walls"], ["walls"], ["walls", "temple"]], "#22405c", "#2c5a6a", "#0c2836", 0, .60],
};
const ANY = LANDS.campo;
const old = l => [null, null, null, l[0] === SEA ? "reef" : "", l[3], l[4]];
export const land = key => old(LANDS[key] || ANY);

const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
const mix = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f);
const tone = (c, f) => f < 1 ? mix([18, 26, 44], c, f) : mix(c, [255, 252, 232], f - 1);

// A plane is a grid of dots. All forms are made of whole dots with a few flat tones, light from above and left.
function sheet() {
  const d = new Uint8ClampedArray(WIDE * TALL * 4), W = WIDE - 1;
  const dot = (x, y, c, a = 255) => { x = Math.floor(x) & W; y = Math.floor(y); if (y < 0 || y >= TALL) return; const o = (y * WIDE + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = a; };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
  const disc = (x, y, a, b, f) => { for (let j = -b | 0; j <= b; j++) for (let i = -a | 0; i <= a; i++) { const q = (i / a) ** 2 + (j / b) ** 2; if (q <= 1) f(x + i, y + j, i / a, j / b, q); } };
  const line = (x0, y0, x1, y1, w0, w1, c) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let k = 0; k <= n; k++) { const u = k / n, w = w0 + (w1 - w0) * u, X = x0 + (x1 - x0) * u, Y = y0 + (y1 - y0) * u; for (let i = -w / 2; i < w / 2; i++) dot(X + i, Y, tone(c, i < -w / 6 ? 1.12 : i > w / 5 ? 0.66 : 0.9)); } };
  return { d, dot, box, disc, line };
}

// One block of stone: a lid in the light, faces with flat tones, a side in shade. green: moss hangs over the edge.
function block(p, r, x, y, w, h, stone, lid, green) {
  const base = tone(stone, 0.88 + r() * 0.24), side = Math.max(2, w * 0.2 | 0), lip = Math.max(2, Math.min(4, h * 0.12 | 0));
  p.box(x, y, w, h, base); p.box(x + w - side, y, side, h, tone(base, 0.78));
  for (let k = w * h / 160 | 0; k > 0; k--) { const a = 3 + r() * w * 0.3 | 0, b = 3 + r() * h * 0.2 | 0; p.box(x + r() * (w - side - a), y + lip + r() * Math.max(1, h - b - lip), Math.min(a, w - side), b, tone(base, r() < 0.5 ? 0.90 : 1.07)); }
  for (let j = y + lip + 7 + (r() * 8 | 0); j < y + h; j += 8 + r() * 10 | 0) p.box(x, j, w, 1, tone(base, 0.76));      // joints
  p.box(x, y + h - 1, w, 1, tone(base, 0.70)); p.box(x + w - 1, y, 1, h, tone(base, 0.62));
  p.box(x - 1, y, w + 2, lip, lid); p.box(x - 1, y, w + 2, 1, tone(lid, 1.22)); p.box(x, y + lip, w, 1, tone(base, 0.72));
  if (green) for (let i = -1; i < w + 1; i++) { const l = r() < 0.12 ? 5 + r() * 14 | 0 : r() * 3 | 0; for (let j = 0; j < l; j++) p.dot(x + i, y + lip + j, tone(lid, j ? 0.80 : 0.94)); if (r() < 0.3) p.dot(x + i, y - 1, lid); }
}
const sprout = (p, r, x, y, c) => { const h = 5 + r() * 9 | 0; for (let k = -2; k <= 2; k++) for (let j = 0; j < h - Math.abs(k) * 2; j++) p.dot(x + k * j / h * 2.4, y - j, tone(c, 0.8 + 0.08 * (k + 2))); };
const branchy = (p, r, x, y, h, c) => {      // a coral or a kelp of square twigs
  const arm = (X, Y, l, way, w) => { for (let j = 0; j < l; j++) { p.box(X, Y - j, w, 1, tone(c, 1.0)); p.dot(X + w - 1, Y - j, tone(c, 0.74)); } p.box(X, Y - l, w, 1, tone(c, 1.3)); if (l > 5) for (const s of [-1, 1]) if (r() < 0.86) { const at = Y - l * (0.35 + r() * 0.3) | 0, reach = 2 + l * 0.25 | 0; p.box(s < 0 ? X - reach : X + w, at, reach, Math.max(1, w - 1), tone(c, 0.9)); arm(s < 0 ? X - reach : X + w + reach - 1, at, l * (0.4 + r() * 0.2) | 0, s, Math.max(1, w - 1)); } };
  arm(x, y, h, 0, Math.max(2, h / 9 | 0));
};
const CORAL = ["#c2508e", "#cf7a4a", "#8a5cc4", "#c84a5c", "#3f9a72", "#3f9a72"].map(hex);

// A temple: steps, a hall with pillars and doors, and a tower with a great face of stone.
function temple(p, r, x, y, k, stone, lid, green, sea) {
  const u = v => Math.max(1, Math.round(v * k)), put = (a, b, w, h) => block(p, r, x + u(a), y - u(b), u(w), u(h), stone, lid, green), door = (a, b, w, h) => { const c = tone(stone, 0.34); p.box(x + u(a), y - u(b), u(w), u(h), c); p.box(x + u(a) + 1, y - u(b) - 1, u(w) - 2, 1, c); p.box(x + u(a), y - u(b), 1, u(h), tone(stone, 0.55)); };
  put(-84, 12, 168, 60); put(-72, 56, 144, 46); put(-78, 62, 156, 8);
  for (const a of [-60, -22, 30]) door(a, 50, a === -22 ? 40 : 24, 40); for (const a of [-68, -32, 20, 58]) put(a, 58, 10, 48);
  put(-50, 92, 24, 32); put(28, 92, 24, 32); for (const a of [-66, 54]) { put(a, 88, 5, 28); put(a + 9, 88, 5, 28); put(a - 3, 94, 20, 7); }
  put(-22, 136, 46, 78); put(-28, 142, 58, 9); put(-10, 158, 22, 17);
  // the face
  const f = tone(stone, 1.10), cx = x + u(1), cy = y - u(104); p.box(cx - u(16), cy - u(24), u(32), u(50), tone(stone, 0.60)); p.disc(cx, cy, u(13), u(19), (a, b, i, j) => p.dot(a, b, tone(f, i > 0.45 ? 0.74 : i < -0.3 ? 1.10 : 0.98)));
  for (let q = 0; q < 3; q++) p.box(cx - u(12 - q * 2), cy - u(15 + q * 3), u(24 - q * 4), Math.max(1, u(2)), tone(f, q % 2 ? 1.12 : 0.84));
  for (const s of [-1, 1]) { p.box(cx + s * u(6) - u(3), cy - u(4), u(6), Math.max(1, u(1)), tone(f, 0.62)); p.box(cx + s * u(6) - u(3), cy - u(1), u(6), Math.max(1, u(2)), tone(f, 0.48)); } p.box(cx - u(1.5), cy - u(3), Math.max(1, u(3)), u(9), tone(f, 1.18)); p.box(cx + u(1.5), cy - u(2), 1, u(8), tone(f, 0.66)); p.box(cx - u(4), cy + u(9), u(8), Math.max(1, u(1.5)), tone(f, 0.55)); p.box(cx - u(3), cy + u(12), u(6), 1, tone(f, 0.8));
  p.box(cx - u(18), cy + u(20), u(36), u(12), f); p.box(cx + u(10), cy + u(20), u(8), u(12), tone(f, 0.76)); p.box(cx - u(18), cy + u(20), u(36), 1, tone(f, 1.25));
  for (let q = 0; q < 9; q++) { const a = [-76, -56, -40, -26, 26, 40, 58, 72, 0][q], b = [62, 62, 92, 62, 62, 92, 62, 62, 158][q]; if (sea) branchy(p, r, x + u(a), y - u(b), 5 + r() * 9 * k | 0, CORAL[r() * 6 | 0]); else sprout(p, r, x + u(a), y - u(b), lid); }
  if (green) for (const s of [-1, 1]) { let X = x + s * u(20), Y = y - u(140); for (let q = 0; q < 26; q++) { const nx = X + s * u(1 + r() * 2.6), ny = Y + u(4); p.line(X, Y, nx, ny, u(4) * (1 - q / 40), u(4) * (1 - q / 40), [104, 76, 52]); X = nx; Y = ny; } }
}
// A great tree: roots, a thick trunk, boughs, and a crown of round tufts lit from above; lianas hang from it.
function giant(p, r, x, y, h, leaf, bark) {
  const w = h * (0.075 + r() * 0.035), lean = (r() - 0.5) * h * 0.14, top = y - h * 0.66;
  const tufts = []; for (let k = 0; k < 34; k++) { const u = r() * 2 - 1, v = r(); tufts.push([x + lean + u * h * (0.40 - v * 0.10), top - h * (v * 0.27 * (1.15 - u * u) - 0.03 + Math.abs(u) * 0.02), h * (0.045 + r() * 0.045)]); }
  tufts.sort((q, e) => q[1] - e[1] + (r() - 0.5) * h * 0.1);
  // leaves in small bunches: dark below, a lit cap above, the border torn into single leaves
  const tuft = ([a, b, q], f) => { for (let e = 0; e < 9; e++) { const w = e / 9 * TAU + r(), l = q * (0.5 + r() * 0.5), X = a + C(w) * l * 1.35, Y = b + S(w) * l * 0.75, z = q * (0.42 + r() * 0.2); p.disc(X, Y, z * 1.3, z * 0.8, (i, j, u, v, o) => { if (o > 0.6 && (i * 5 + j * 3 & 3) === 0) return; const m = (b - j) / q * 0.55 - v * 0.55 - u * 0.25; p.dot(i, j, tone(leaf, f * (m > 0.62 ? 1.20 : m > 0.15 ? 0.98 : m > -0.35 ? 0.74 : 0.54))); }); } };
  for (const t of tufts.filter((_, k) => k % 3 === 0)) tuft([t[0], t[1] + h * 0.05, t[2] * 1.2], 0.62);
  for (const s of [-1, -0.5, 0.45, 1]) p.line(x + s * w * 0.4, y - h * 0.10, x + s * w * 1.7, y + 6, w * 0.5, 2, bark);
  p.line(x, y + 4, x + lean * 0.4, y - h * 0.34, w * 1.35, w, bark); p.line(x + lean * 0.4, y - h * 0.34, x + lean, top, w, w * 0.75, bark);
  for (const s of [-1, 1]) { p.line(x + lean * 0.6, y - h * (0.44 + r() * 0.08), x + lean + s * h * 0.28, top - h * 0.06, w * 0.55, w * 0.2, bark); p.line(x + lean, top, x + lean + s * h * 0.14, top - h * 0.16, w * 0.5, w * 0.2, bark); }
  tufts.forEach((t, k) => { if (k % 3) tuft(t, 1); });
  for (let k = 0; k < 5; k++) { const X = x + lean + (r() - 0.5) * h * 0.66, l = h * (0.10 + r() * 0.22); for (let j = 0; j < l; j++) { p.dot(X + S(j * 0.09 + k) * 2, top + j, tone(leaf, 0.7)); if (j % 5 === 0) p.dot(X + S(j * 0.09 + k) * 2 + 1, top + j, leaf); } }
}
const small = {
  round(p, r, x, y, leaf) { const h = 34 + r() * 26; p.line(x, y + 3, x, y - h * 0.5, 5, 3, [96, 72, 52]); for (let k = 0; k < 6; k++) { const q = h * (0.20 + r() * 0.08); p.disc(x + (r() - 0.5) * h * 0.6, y - h * (0.55 + r() * 0.35), q * 1.15, q, (i, j, u, v, e) => { if (e > 0.7 && r() < 0.5) return; const l = -v - u * 0.35 + (r() - 0.5) * 0.4; p.dot(i, j, tone(leaf, l > 0.5 ? 1.2 : l > -0.1 ? 0.98 : 0.72)); }); } return h * 1.1 + r() * 60; },
  acacia(p, r, x, y, leaf) { const h = 46 + r() * 34, w = h * 0.62, b = [92, 70, 50]; p.line(x, y + 3, x + 2, y - h * 0.5, 5, 4, b); for (const s of [-0.7, -0.2, 0.35, 0.8]) p.line(x + 2, y - h * 0.5, x + s * w, y - h * 0.92, 3, 1.5, b); for (let k = 0; k < 9; k++) p.disc(x + (k / 8 - 0.5) * w * 2, y - h * (0.95 + r() * 0.08), w * 0.24, h * 0.07, (i, j, u, v) => p.dot(i, j, tone(leaf, v < -0.2 ? 1.18 : v < 0.4 ? 0.95 : 0.7))); return 120 + r() * 200; },
  palm(p, r, x, y, leaf) { const h = 70 + r() * 60, d = (r() - 0.5) * 34; let X = x, Y = y + 4; for (let k = 1; k <= 12; k++) { const u = k / 12, a = x + d * u * u, b = y - h * u; p.line(X, Y, a, b, 5 - u * 2, 5 - u * 2, k % 2 ? [122, 94, 66] : [104, 80, 58]); X = a; Y = b; } for (let k = 0; k < 9; k++) { const a = Math.PI + (k + 0.5) / 9 * Math.PI, l = 26 + r() * 10; for (let q = 0; q < 26; q++) { const u = q / 26, i = X + C(a) * l * u, j = Y + S(a) * l * u * 0.8 + u * u * 22, t = 5 * (1 - u) * Math.min(1, u * 5); for (let e = 0; e <= t; e++) p.dot(i, j + e, tone(leaf, e < 1 ? 1.2 : e < 3 ? 0.95 : 0.7)); } } return 50 + r() * 130; },
  fir(p, r, x, y, leaf) { const h = 64 + r() * 70, w = h * 0.19; p.box(x - 2, y - h * 0.12, 4, h * 0.12 + 4, [78, 60, 48]); const n = 7; for (let k = 0; k < n; k++) { const a = y - h * (0.08 + 0.80 * k / n), l = h * 0.2; for (let j = 0; j < l; j++) { const q = w * (1 - k / n * 0.85) * (1 - j / l) + 1; for (let i = -q; i <= q; i++) p.dot(x + i, a - j + (Math.abs(i) > q - 2 ? 1 : 0), tone(leaf, j < 3 ? 0.62 : i < -q * 0.25 ? 1.12 : i > q * 0.4 ? 0.72 : 0.92)); } } return w * 1.5 + r() * 24; },
  cactus(p, r, x, y, leaf) { const h = 40 + r() * 34; p.line(x, y + 3, x, y - h, 7, 6, leaf); for (const s of [-1, 1]) { const a = y - h * (0.35 + r() * 0.25); p.line(x, a, x + s * 11, a, 4, 4, leaf); p.box(x + Math.min(0, s * 11), a - 2, 11, 4, tone(leaf, 0.85)); p.line(x + s * 11, a, x + s * 11, a - h * 0.32, 5, 4, leaf); } return 70 + r() * 170; },
  reed(p, r, x, y, leaf) { const h = 22 + r() * 34, d = (r() - 0.4) * 12; for (let j = 0; j < h; j++) p.dot(x + d * (j / h) ** 2, y - j + 2, tone(leaf, 0.8 + 0.4 * j / h)); if (r() < 0.25) p.box(x + d - 1, y - h, 2, 7, [110, 78, 50]); return 2 + r() * 6; },
};
// Sums of waves that fit the width, so that the end meets the beginning.
function ridge(seed, rough) { const r = chance(seed), W = Array.from({ length: 16 }, (_, k) => [k + 1 + (r() * 2 | 0), r() * TAU, 1 / (k + 1.4) ** (1.75 - Math.min(0.75, rough * 0.28))]), sum = W.reduce((a, w) => a + w[2], 0) * 0.55; return x => { let v = 0; for (const [f, p, a] of W) { const s = S(x / WIDE * TAU * f + p); v += a * (rough > 1.7 ? 1 - 2 * Math.abs(s) : s); } return 0.5 + 0.5 * v / sum; }; }

const GROUND = {
  hills: [0.9, 0.7], peaks: [2.4, 1], dunes: [0.5, 0.5], mesas: [0.7, 0.8], ice: [2.2, 0.6],
};
function plane(key, n, what, stone, leaf, high) {
  const p = sheet(), r = chance(key + "plane" + n), rock = hex(stone), green = hex(leaf), top = TALL * high * [1, 0.72, 0.42][n], foot = TALL - 34, bark = [112, 80, 56], floor = new Float32Array(WIDE).fill(foot + 6);
  const sea = what.includes("walls"), lid = sea ? tone(rock, 1.42) : green, land1 = what.find(k => GROUND[k]);
  { const [rough, part] = GROUND[land1] || [0.6, 0.16], f = ridge(key + n, rough), snow = key === "polo" || key === "montanha" || key === "taiga";
    for (let x = 0; x < WIDE; x++) { let v = f(x); if (land1 === "mesas") { const q = S(x / WIDE * TAU * 3 + n * 2) * 0.5 + S(x / WIDE * TAU * 7 + 1) * 0.3 + v * 0.5; v = q > 0.62 ? 0.95 : q > 0.5 ? 0.62 : q > 0.38 ? 0.36 : 0.12 + v * 0.1; } if (land1 === "dunes") v = v * 0.5 + 0.5 * Math.abs(S(x / WIDE * TAU * (2 + n))); const y = Math.round(foot + 6 - top * part * (0.12 + 0.88 * v)); floor[x] = y; }
    for (let x = 0; x < WIDE; x++) { const y = floor[x], rise = floor[(x + 5) % WIDE] - floor[(x + WIDE - 5) % WIDE], lit = rise < -1 ? 1.12 : rise > 1 ? 0.74 : 0.94, stony = land1 === "peaks" || land1 === "mesas"; for (let j = y; j < TALL; j++) { const d = j - y; let c = stony ? rock : green, f = lit * (d < 2 ? 1.16 : 1) * (1 - Math.min(0.3, d / 380)); if (stony && ((x >> 3) * 7 + (j >> 3) * 13) % 11 < 3) f *= 0.9; if (stony && land1 === "mesas" && j % 13 < 2) f *= 0.84; if (snow && stony && d < 16 + (x * 7 % 9) + (y < foot - top * 0.5 ? 26 : 0)) c = [226, 236, 242]; if (land1 === "ice") c = d < 7 ? [236, 246, 250] : mix(rock, [214, 236, 244], ((x >> 4) + (j >> 5)) % 3 * 0.28); p.dot(x, j, tone(c, f)); } }
  }
  const row = (f, gap) => { for (let x = r() * 40; x < WIDE - 20;) x += Math.max(2, f(x) * (gap || 1)); }, at = x => floor[Math.floor(x) & WIDE - 1];
  const cliffs = (many, tall) => {      // stairs of blocks, high at their middle, with open space between them
    for (let g = 0; g < many; g++) { const mid = (g + 0.2 + r() * 0.6) * WIDE / many, half = WIDE / many * (0.24 + r() * 0.16), peak = tall * (0.55 + r() * 0.45), list = [];
      for (let a = -half; a < half;) { const w = 18 + r() * 26 | 0; list.push([mid + a, Math.max(10, peak * (1 - Math.abs(a + w / 2) / half) ** 0.8 * (0.8 + r() * 0.35)) | 0, w]); a += w * 0.92; }
      for (const [x, h, w] of list.sort((a, b) => b[1] - a[1])) { for (let y = h; y > 0; y -= 46) block(p, r, x + (y === h ? 0 : (r() * 5 | 0) - 2), foot + 8 - y, w, Math.min(y + 30, 52), rock, y === h ? lid : tone(rock, 1.12), !sea && y === h); if (r() < (n ? 0.75 : 0.3)) sea ? branchy(p, r, x + w * (0.25 + r() * 0.4) | 0, foot + 7 - h, 8 + r() * 14 | 0, CORAL[r() * 6 | 0]) : sprout(p, r, x + w * 0.5, foot + 7 - h, green); } } };
  if (what.includes("walls")) cliffs([5, 4, 3][n], top * [1, 0.8, 0.8][n]);
  if (what.includes("giants")) row(x => { giant(p, r, x + 40, at(x + 40) + 2, TALL * (n === 0 ? 0.62 : n === 1 ? 0.74 : 0.66) * (0.75 + r() * 0.3), n === 0 ? tone(green, 0.9) : green, bark); return [92, 170, 330][n] * (0.7 + r() * 0.7); });
  if (what.includes("steps")) cliffs([4, 4, 3][n], TALL * [0.4, 0.34, 0.24][n]);
  if (what.includes("temple")) temple(p, r, WIDE * (0.30 + r() * 0.4) | 0, foot + 6, n === 1 ? 1.25 : 1.1, sea ? tone(rock, 1.10) : tone(mix(rock, [128, 124, 100], 0.6), 1), sea ? lid : tone(green, 1.02), !sea, sea);
  if (what.includes("ruin")) for (let k = 0; k < 5; k++) { const x = WIDE * 0.62 + k * 24, h = 20 + r() * 40 | 0; block(p, r, x, at(x) + 4 - h, 9, h + 4, tone(rock, 1.1), tone(rock, 1.35), false); if (k < 2) block(p, r, x - 3, at(x) - h - 4, 34, 8, tone(rock, 1.1), tone(rock, 1.35), false); }
  if (what.includes("barn")) { const x = WIDE * 0.4 | 0, y = at(x) + 5; p.box(x, y - 34, 52, 34, [150, 70, 56]); for (let j = 0; j < 20; j++) p.box(x - 4 + j * 1.5, y - 34 - j, 60 - j * 3, 1, j % 4 ? [92, 74, 70] : [112, 90, 84]); p.box(x + 18, y - 22, 16, 22, [84, 44, 40]); for (let k = 0; k < 52; k += 6) p.box(x + k, y - 34, 1, 34, [128, 58, 48]); }
  for (const [name, form] of [["rounds", "round"], ["acacias", "acacia"], ["palms", "palm"], ["firs", "fir"], ["cacti", "cactus"], ["reeds", "reed"]]) if (what.includes(name)) row(x => small[form](p, r, x + 20, at(x + 20), form === "palm" ? tone(green, 1.05) : green), n === 1 ? 0.8 : 1);
  if (what.includes("corals")) row(x => { branchy(p, r, x, foot + 8, 12 + r() * 22 | 0, CORAL[r() * 6 | 0]); return 70 + r() * 150; });
  return p.d;
}
export function paintLand(key) {
  const [planes, stone, leaf, , , high] = LANDS[key] || ANY, c = mk(WIDE, HIGH), g = c.getContext("2d");
  planes.forEach((what, n) => g.putImageData(new ImageData(plane(LANDS[key] ? key : "campo", n, what, stone, leaf, high), WIDE, TALL), 0, n * TALL));
  return c;
}
