// The far land behind a scene: three planes painted once for each scene, the far one on top of the picture and the
// near one at its foot. Lengths are in dots, half a cell each; the picture has K points for a dot. Rock is painted as
// light and shade first and then gets its relief (relief), leaves are stamps of many single leaves (tufts), and the
// farther a plane is, the softer it lies out of focus. shaders.js draws them behind sky and water, slower the farther
// they are, and fades them into the air. LANDS says what stands in each scene; add a line for a new one.
import { chance, mk } from "./paint.js";

const WIDE = 1024, TALL = 384, K = 2, PAD = 260, SLOW = { willReadFrequently: true };      // the picture repeats sideways; what stands over its edge comes in at the other
const PLANES = 3, S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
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
const tone = (c, f) => f < 1 ? mix([14, 20, 34], c, f) : mix(c, [255, 246, 214], f - 1);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const wrap = v => ((v % WIDE) + WIDE) % WIDE;

// Height of rough stone, 512 x 512, and it repeats: soft swells, grain, and cracks where two cells of stone meet.
let rough = null;
function stoneMap() {
  if (rough) return rough; const N = 512, r = chance("stone"), v = Float32Array.from({ length: 4096 }, r), h = new Float32Array(N * N), s = t => t * t * (3 - 2 * t), pts = Float32Array.from({ length: 16 * 16 * 2 }, r);
  const at = (x, y, n) => { const a = Math.floor(x), b = Math.floor(y), f = s(x - a), g = s(y - b), q = (i, j) => v[((i % n + n) % n) + ((j % n + n) % n) * 64]; return (q(a, b) * (1 - f) + q(a + 1, b) * f) * (1 - g) + (q(a, b + 1) * (1 - f) + q(a + 1, b + 1) * f) * g; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sum = 0, a = 0.5; for (let n = 4; n <= 64; n *= 2) { sum += at(x / N * n, y / N * n, n) * a; a *= 0.56; }
    const bend = sum * 1.6, u = x / N * 16 + bend, w = y / N * 16 + bend; let d1 = 9, d2 = 9; const ci = Math.floor(u), cj = Math.floor(w); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = ((ci + i & 15) + (cj + j & 15) * 16) * 2, d = Math.hypot(ci + i + pts[o] - u, (cj + j + pts[o + 1] - w) * 0.8); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    h[y * N + x] = sum * 1.25 - 0.12 + Math.min(0.05, (d2 - d1) * 0.7) * 1.6 + (S((y + bend * 40) * TAU / 512 * 14) * 0.5) * 0.05;
  }
  return rough = h;
}

// Stone from a picture of light and shade: grey 128 is stone in plain light. The relief is lit from above and left; what
// is level catches the light and, on land, moss; crevices are dark. size: how large the forms of the stone are.
function relief(c, stone, lid, { size = 1, deep = 1, moss = 0, snow = 0, layers = 0 } = {}) {
  const g = c.getContext("2d"), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), p = d.data, h = stoneMap(), N = 511, warm = mix(stone, [196, 170, 132], 0.24), cool = mix(stone, [74, 96, 120], 0.26), f = 1 / size;
  const top = new Int16Array(W).fill(-9999);
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    if (p[o + 3] < 8) { top[x] = y; continue; }
    const X = x * f, Y = y * f, i = (Y & N) * 512, q = h[i + (X & N)], e = 2, dx = h[i + (X + e & N)] - h[i + (X - e & N)], dy = h[(Y + e & N) * 512 + (X & N)] - h[(Y - e & N) * 512 + (X & N)], big = h[((y * 0.31 * f | 0) & N) * 512 + ((x * 0.31 * f | 0) & N)];
    let k = p[o] / 128 * (0.80 + (q - 0.55) * 0.75 * deep) * (1 + (dx * 2.4 + dy * 3.2) * deep); if (layers) k *= 0.90 + 0.16 * S((y + big * 60) * 0.16 / layers + S(x * 0.01) * 2);
    const m = Math.max(0, Math.min(1, big * 1.6 - 0.45)); let a = warm[0] * m + cool[0] * (1 - m), b = warm[1] * m + cool[1] * (1 - m), z = warm[2] * m + cool[2] * (1 - m);
    const under = y - top[x], flat = under < 60 ? Math.max(0, 1 - under / (6 + q * 16)) : 0, green = Math.min(1, moss * (flat * 1.5 + Math.max(0, big + dy * 3 - 0.62) * 2.2)), white = snow ? Math.max(0, Math.min(1, (snow * H * (0.55 + big * 0.9) - y) / 26 + dy * 6)) : 0;
    if (green > 0) { a += (lid[0] - a) * green; b += (lid[1] - b) * green; z += (lid[2] - z) * green; } else if (flat > 0) k *= 1 + flat * 0.34;
    if (white > 0) { a += (232 - a) * white; b += (240 - b) * white; z += (248 - z) * white; k = k * (1 - white * 0.5) + white * 0.52; }
    k = Math.max(0.10, k); p[o] = a * k; p[o + 1] = b * k; p[o + 2] = z * k;
  }
  g.putImageData(d, 0, 0);
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
const shade = (g, x, w, a, b, c) => { const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, grey(a)); f.addColorStop(0.35, grey(b)); f.addColorStop(1, grey(c)); return f; };

// A pillar of rock with uneven sides, ledges and clefts, in light and shade only.
function pillar(g, r, x, y, w, h) {
  const n = Math.max(4, h / 13 | 0), left = [], right = []; let a = 0, b = 0; for (let k = 0; k <= n; k++) { const v = k / n, out = w * 0.10 * v; left.push([x - out + a, y - h + h * v]); right.push([x + w + out + b, y - h + h * v + r() * 3]); a = (r() - 0.5) * w * 0.20; b = (r() - 0.5) * w * 0.20; }
  const lean = (r() - 0.5) * 5, light = 0.88 + r() * 0.26; g.beginPath(); g.moveTo(left[0][0] + 2, left[0][1] + lean + 1); g.quadraticCurveTo(x + w / 2, y - h - 2 - r() * 3, right[0][0] - 2, right[0][1] - lean); for (const q of right) g.lineTo(...q); for (const q of left.reverse()) g.lineTo(...q); g.closePath();
  g.fillStyle = shade(g, x - w * 0.1, w * 1.2, 166 * light, 134 * light, 56 * light); g.fill(); g.save(); g.clip();
  for (let k = h / 20 | 0; k > 0; k--) { const Y = y - h + 8 + r() * h, q = 2 + r() * 4, X = x + r() * w * 0.4; g.fillStyle = grey(40, 0.34); g.beginPath(); g.ellipse(X + w * 0.3, Y + q, w * (0.3 + r() * 0.3), q, r() * 0.3 - 0.15, 0, TAU); g.fill(); g.fillStyle = grey(190, 0.26); g.beginPath(); g.ellipse(X + w * 0.3, Y - q * 0.6, w * (0.3 + r() * 0.3), q * 0.6, r() * 0.3 - 0.15, 0, TAU); g.fill(); }
  g.strokeStyle = grey(24, 0.5); for (let k = 1 + w / 16 | 0; k > 0; k--) { let X = x + r() * w, Y = y - h * (0.2 + r() * 0.8); g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(X, Y); for (let q = 0; q < 6; q++) g.lineTo(X += (r() - 0.5) * 6, Y += 6 + r() * 10); g.stroke(); }
  g.restore();
}
// A stone that a hand has cut: a soft lit edge above, a dark joint below, worn corners.
function cut(g, r, x, y, w, h, light = 1) { if (w < 0.4 || h < 0.4) return; const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, grey(178 * light)); f.addColorStop(Math.min(0.4, 3 / h), grey(136 * light)); f.addColorStop(1, grey(84 * light)); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, Math.min(1.4, h / 3)); g.fill(); g.fillStyle = shade(g, x, w, 255, 128, 0); g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1; }
function wall(g, r, x, y, w, h) { for (let b = y - h; b < y - 0.5;) { const t = Math.min(6 + r() * 3, y - b); for (let a = x; a < x + w - 0.5;) { const l = Math.min(9 + r() * 12, x + w - a); cut(g, r, a, b, l - 0.7, t - 0.7, 0.80 + r() * 0.36); a += l; } b += t; } }

// A temple: steps, a hall with pillars and doors, and a tower with a great face of stone.
function temple(g, r, x, y, k) {
  const put = (a, b, w, h) => { g.fillStyle = grey(38); g.fillRect(x + a * k, y - b * k, w * k, h * k); wall(g, r, x + a * k, y - (b - h) * k, w * k, h * k); }, dark = (a, b, w, h) => { const f = g.createLinearGradient(0, y - b * k, 0, y - (b - h) * k); f.addColorStop(0, grey(8)); f.addColorStop(1, grey(40)); g.fillStyle = f; g.beginPath(); g.roundRect(x + a * k, y - b * k, w * k, h * k + 1, [w * k * 0.4, w * k * 0.4, 0, 0]); g.fill(); };
  const column = (a, b, w, h) => { g.fillStyle = shade(g, x + a * k, w * k, 186, 146, 44); g.fillRect(x + a * k, y - b * k, w * k, h * k); g.strokeStyle = grey(50, 0.4); g.lineWidth = 0.5; for (let q = 1; q < 5; q++) { g.beginPath(); g.moveTo(x + (a + w * q / 5) * k, y - b * k); g.lineTo(x + (a + w * q / 5) * k, y - (b - h) * k); g.stroke(); } cut(g, r, x + (a - 1.5) * k, y - (b + 3) * k, (w + 3) * k, 5 * k, 1.1); cut(g, r, x + (a - 1.5) * k, y - (b - h + 3) * k, (w + 3) * k, 5 * k, 1); };
  put(-92, 6, 184, 60); put(-84, 13, 168, 60); put(-72, 56, 144, 46); put(-78, 64, 156, 9); for (const a of [-58, -20, 32]) dark(a, 48, a === -20 ? 38 : 22, 38); for (const a of [-70, -32, 20, 60]) column(a, 56, 9, 44);
  put(-50, 92, 24, 30); put(28, 92, 24, 30); for (const a of [-66, 54]) { column(a, 88, 5, 26); column(a + 10, 88, 5, 26); put(a - 3, 95, 21, 6); } put(-24, 136, 50, 76); put(-30, 143, 62, 9); put(-12, 160, 26, 18);
  // the face, worn by rain
  g.save(); g.translate(x + k, y - 104 * k); g.scale(k, k); const oval = (a, b, w, h, v, al = 1, t = 0) => { g.fillStyle = grey(v, al); g.beginPath(); g.ellipse(a, b, w, h, t, 0, TAU); g.fill(); };
  g.fillStyle = grey(44); g.beginPath(); g.roundRect(-17, -26, 34, 54, 9); g.fill(); let f = g.createRadialGradient(-5, -8, 2, 1, 0, 22); f.addColorStop(0, grey(206)); f.addColorStop(0.55, grey(150)); f.addColorStop(1, grey(62)); g.fillStyle = f; g.beginPath(); g.moveTo(-12, -15); g.quadraticCurveTo(-14, 6, -7, 17); g.quadraticCurveTo(0, 23, 7, 17); g.quadraticCurveTo(14, 6, 12, -15); g.quadraticCurveTo(0, -23, -12, -15); g.fill();
  for (let q = 0; q < 3; q++) cut(g, r, -13 + q * 2, -16 - q * 3.4, 26 - q * 4, 3.2, 1.25 - q * 0.1); for (const s of [-1, 1]) { oval(s * 5.6, -3.4, 4, 2.6, 40, 0.75); oval(s * 5.6, -2.8, 2.9, 1.5, 150); oval(s * 5.6, -1.6, 3.6, 0.9, 40, 0.7); oval(s * 5.4, -6.4, 4.2, 1, 200, 0.8, s * 0.14); oval(s * 12.8, 0, 1.8, 6, 110); oval(s * 6.6, 5, 2.6, 3.4, 60, 0.30, s * 0.3); }
  f = g.createLinearGradient(-2.4, 0, 2.8, 0); f.addColorStop(0, grey(210)); f.addColorStop(1, grey(58)); g.fillStyle = f; g.beginPath(); g.moveTo(-1, -4); g.lineTo(1, -4); g.lineTo(2.8, 6); g.lineTo(-2.6, 6); g.fill(); oval(0, 6.4, 3, 0.8, 34, 0.7); oval(0, 10, 4.6, 1.3, 46, 0.8); oval(0, 11.8, 3.6, 1.1, 176, 0.8); oval(0, 9, 3.8, 0.8, 180, 0.7); g.restore();
  put(-20, 78, 42, 13);
}

// ---- leaves: stamps with many single leaves, dark ones for the depth of a crown and lit ones for its top
const stamps = new Map();
function stamp(leaf, light, seed, long) {
  const key = leaf + "|" + light + seed + (long || ""); let c = stamps.get(key); if (c) return c; if (stamps.size > 120) stamps.clear(); c = mk(112, 112); const g = c.getContext("2d", SLOW), r = chance(key); g.translate(56, 56);
  for (let k = 0; k < 230; k++) { const a = r() * TAU, l = Math.sqrt(r()) * 46 * (0.72 + 0.28 * S(a * 3 + seed)), x = C(a) * l, y = S(a) * l, up = -(y + x * 0.45) / 60, v = light * (0.74 + up * 0.46 + (r() - 0.5) * 0.34), hue = r(); g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.7); g.fillStyle = css(tone(mix(leaf, hue < 0.2 ? [196, 180, 70] : [40, 104, 78], hue < 0.2 ? 0.22 : 0.16), v)); g.beginPath(); g.ellipse(0, 0, long ? 7.5 : 4.6, long ? 1.2 : 2.5, 0, 0, TAU); g.fill(); g.restore(); }
  stamps.set(key, c); return c;
}
const tuft = (g, r, x, y, q, leaf, light, flat = 0.8) => { g.save(); g.translate(x, y); g.scale(1, flat); g.rotate((r() - 0.5) * 0.8); g.drawImage(stamp(leaf, light, r() * 4 | 0), -q * 1.25, -q * 1.25, q * 2.5, q * 2.5); g.restore(); };

// A limb of wood that thins from its foot to its end, round in the light.
function limb(g, r, pts, w0, w1, bark) {
  const n = 14, P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, [a, m, b] = pts; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]]; }), side = (i, s) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * i / n) / 2 * s; return [P[i][0] - (b[1] - a[1]) / l * w, P[i][1] + (b[0] - a[0]) / l * w]; };
  const skin = (from, to, c) => { g.fillStyle = css(c); g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...side(i, from)); for (let i = n; i >= 0; i--) g.lineTo(...side(i, to)); g.fill(); };
  const dir = Math.abs(pts[2][0] - pts[0][0]) > Math.abs(pts[2][1] - pts[0][1]) ? (pts[2][0] > pts[0][0] ? -1 : 1) : -1;
  skin(-1, 1, tone(bark, 0.62)); for (let q = 0; q < 7; q++) skin(dir * (1 - q * 0.03) * 0.97, dir * (0.62 - q * 0.22), tone(bark, 0.70 + q * 0.065)); if (w0 > 5) { for (let q = w0 * 2 | 0; q > 0; q--) { const s = r() * 1.8 - 0.9, i = r() * (n - 3) | 0; g.strokeStyle = css(tone(bark, r() < 0.6 ? 0.40 : 1.10), 0.45); g.lineWidth = 0.4 + r() * 0.9; g.beginPath(); for (let e = 0; e < 4; e++) g.lineTo(...side(i + e, s + (r() - 0.5) * 0.08)); g.stroke(); } }
}
function giant(g, r, x, y, h, leaf, bark) {
  const w = h * (0.075 + r() * 0.035), lean = (r() - 0.5) * h * 0.16, top = y - h * 0.62, list = []; for (let k = 0; k < 46; k++) { const u = r() * 2 - 1, v = r(); list.push([x + lean + u * h * (0.43 - v * 0.12), top - h * (v * 0.30 * (1.15 - u * u) - 0.05 + Math.abs(u) * 0.02), h * (0.050 + r() * 0.045), v]); }
  for (const t of list.filter((_, k) => k % 2 === 0)) for (let e = 0; e < 2; e++) tuft(g, r, t[0] + (r() - 0.5) * 18, t[1] + h * 0.05, t[2] * 1.5, leaf, 0.42);
  for (const s of [-1, -0.45, 0.4, 1]) limb(g, r, [[x + s * w * 0.35, y - h * 0.13], [x + s * w * 0.6, y - 4], [x + s * w * (1.5 + r() * 0.6), y + 7]], w * 0.55, 2, bark);
  limb(g, r, [[x, y + 6], [x - lean * 0.2, y - h * 0.32], [x + lean, top - h * 0.04]], w * 1.35, w * 0.72, bark);
  for (const s of [-1, 1]) { limb(g, r, [[x + lean * 0.7, y - h * (0.42 + r() * 0.08)], [x + lean + s * h * 0.12, top], [x + lean + s * h * 0.32, top - h * 0.08]], w * 0.5, w * 0.10, bark); limb(g, r, [[x + lean, top], [x + lean + s * h * 0.05, top - h * 0.10], [x + lean + s * h * 0.17, top - h * 0.20]], w * 0.5, w * 0.1, bark); }
  list.sort((a, b) => a[3] - b[3]); for (const t of list) { const f = 0.62 + t[3] * 0.46; tuft(g, r, t[0], t[1] + t[2] * 0.4, t[2] * 1.15, leaf, f * 0.72); tuft(g, r, t[0] - t[2] * 0.2, t[1] - t[2] * 0.25, t[2] * 0.95, leaf, f); }
  for (let k = 0; k < 7; k++) { const X = x + lean + (r() - 0.5) * h * 0.72, l = h * (0.10 + r() * 0.26), b = (r() - 0.5) * 9; g.strokeStyle = css(tone(leaf, 0.55)); g.lineWidth = 0.8; g.beginPath(); g.moveTo(X, top - 4); g.quadraticCurveTo(X + b, top + l * 0.5, X + b * 0.4, top + l); g.stroke(); for (let q = 0; q < l / 3; q++) { const u = q / (l / 3); g.fillStyle = css(tone(leaf, 0.6 + r() * 0.4)); g.beginPath(); g.ellipse(X + b * 2 * u * (1 - u) + b * 0.4 * u * u + (r() - 0.5) * 3, top + l * u, 1.7, 0.9, r() * 3, 0, TAU); g.fill(); } }
}
const small = {
  round(g, r, x, y, leaf, bark) { const h = 38 + r() * 30; limb(g, r, [[x, y + 4], [x + 1, y - h * 0.3], [x + (r() - 0.5) * 6, y - h * 0.7]], 5, 2, bark); for (const f of [0.46, 0.68, 0.92]) for (let k = 0; k < 7; k++) tuft(g, r, x + (r() - 0.5) * h * 0.72 - (f > 0.8 ? 2 : 0), y - h * (0.40 + f * 0.26 + r() * 0.30), h * (0.17 + r() * 0.07), leaf, f, 0.9); return h * 1.1 + r() * 60; },
  acacia(g, r, x, y, leaf, bark) { const h = 50 + r() * 36, w = h * 0.66; limb(g, r, [[x, y + 4], [x + 3, y - h * 0.3], [x + 1, y - h * 0.52]], 5, 3.4, bark); for (const s of [-0.8, -0.4, 0, 0.42, 0.8]) limb(g, r, [[x + 1, y - h * 0.48], [x + s * w * 0.4, y - h * 0.72], [x + s * w, y - h * 0.93]], 3, 0.8, bark); for (const f of [0.5, 0.74, 0.98]) for (let k = 0; k < 13; k++) { const u = (k + r()) / 13 * 2 - 1; tuft(g, r, x + u * w * 1.08, y - h * (0.90 + f * 0.09 - u * u * 0.05), h * 0.15, leaf, f, 0.46); } return 120 + r() * 200; },
  palm(g, r, x, y, leaf, bark) { const h = 74 + r() * 62, d = (r() - 0.5) * 40, X = x + d, Y = y - h; limb(g, r, [[x, y + 5], [x + d * 0.1, y - h * 0.5], [X, Y]], 5.4, 3, bark); g.strokeStyle = css(tone(bark, 0.5), 0.6); g.lineWidth = 0.5; for (let k = 3; k < h; k += 3) { const u = k / h; g.beginPath(); g.moveTo(x + d * u * u - 2, y - k); g.lineTo(x + d * u * u + 2, y - k - 0.8); g.stroke(); }
    for (let k = 0; k < 13; k++) { const back = k < 5, a = Math.PI * (back ? 1.1 + k / 5 * 0.85 : 0.94 + (k - 5) / 7 * 1.12), l = 32 + r() * 12, ex = X + C(a) * l, ey = Y + S(a) * l * 0.55 + 15, mx = X + C(a) * l * 0.55, my = Y + S(a) * l * 0.85 - 7, at = u => [(1 - u) ** 2 * X + 2 * u * (1 - u) * mx + u * u * ex, (1 - u) ** 2 * Y + 2 * u * (1 - u) * my + u * u * ey]; for (let q = 2; q < 34; q++) { const u = q / 34, [i, j] = at(u), z = 11 * S(Math.min(1, u * 1.15 + 0.12) * Math.PI) + 2; for (const s of [-1, 1]) { g.strokeStyle = css(tone(leaf, (back ? 0.45 : s < 0 ? 1.02 : 0.68) + r() * 0.14)); g.lineWidth = 0.9; g.beginPath(); g.moveTo(i, j); g.quadraticCurveTo(i + C(a) * 3, j + s * 2, i + C(a) * 5 + s * 1.5, j + z * (s < 0 ? 0.55 : 1)); g.stroke(); } } } return 50 + r() * 130; },
  fir(g, r, x, y, leaf, bark) { const h = 76 + r() * 84, w = h * 0.21; limb(g, r, [[x, y + 4], [x, y - h * 0.5], [x, y - h]], 4, 0.6, bark); const n = 17; for (let k = 0; k < n; k++) { const u = k / n, a0 = y - h * (0.09 + 0.89 * u), l = w * (1 - u) ** 0.85 + 1.4; for (const back of [1, 0]) for (let q = 0; q < 34; q++) { const s = ((q + r()) / 17 - 1) * (0.72 + r() * 0.42), b = Math.abs(s), X = x + s * l, a = a0 + (r() - 0.5) * h / n * 1.7, drop = b * l * 0.34 + b * 2; g.strokeStyle = css(tone(leaf, back ? 0.36 : (s < 0 ? 0.92 : 0.60) + (1 - b) * 0.12 + r() * 0.2)); g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + s * l * 0.25, a + back * 2); g.lineTo(X, a + drop + back * 3); g.stroke(); g.lineWidth = 0.7; g.beginPath(); g.moveTo(X * 0.6 + x * 0.4, a + drop * 0.6); g.lineTo(X + s, a + drop + 3.5 + back * 2); g.stroke(); } } return w * 1.6 + r() * 26; },
  cactus(g, r, x, y, leaf) { const h = 44 + r() * 38, tube = (pts, w) => { for (const [k, f, o] of [[1, 0.5, 0], [0.8, 0.78, -0.05], [0.4, 1.05, -0.17]]) { g.strokeStyle = css(tone(leaf, f)); g.lineWidth = w * k; g.lineCap = g.lineJoin = "round"; g.beginPath(); pts.forEach(q => g.lineTo(q[0] + o * w, q[1])); g.stroke(); } }; for (const s of [-1, 1]) { const a = y - h * (0.35 + r() * 0.25); tube([[x, a], [x + s * 9, a - 1], [x + s * 12, a - 5], [x + s * 12, a - h * 0.34]], 5); } tube([[x, y + 4], [x, y - h]], 8); return 70 + r() * 170; },
  reed(g, r, x, y, leaf) { const h = 26 + r() * 40, d = (r() - 0.4) * 16; g.strokeStyle = css(tone(leaf, 0.6 + r() * 0.5)); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x, y - h * 0.6, x + d, y - h); g.stroke(); if (r() < 0.25) { g.strokeStyle = css([104, 70, 44]); g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); g.moveTo(x + d * 0.9, y - h * 0.94); g.lineTo(x + d, y - h - 5); g.stroke(); } return 1.5 + r() * 4; },
};
const CORAL = ["#c2508e", "#cf7a4a", "#8a5cc4", "#c84a5c", "#c9a04a", "#3f9a72"].map(hex);
function coral(g, r, x, y, h, c) {      // round branches that fork, or a fan
  g.lineCap = "round"; const arm = (a, b, l, w, t, n) => { const X = a + S(t) * l, Y = b - C(t) * l; for (const [k, f, o] of [[1, 0.52, 0], [0.72, 0.86, -0.08], [0.3, 1.22, -0.2]]) { g.strokeStyle = css(tone(c, f)); g.lineWidth = w * k; g.beginPath(); g.moveTo(a + o * w, b); g.lineTo(X + o * w, Y); g.stroke(); } if (n) for (const s of [-1, 1]) if (r() < 0.93) arm(X, Y, l * (0.62 + r() * 0.2), w * 0.76, t * 0.6 + s * (0.28 + r() * 0.4), n - 1); };
  if (r() < 0.25) { for (let k = 0; k < 44; k++) { const t = (k / 43 - 0.5) * 2, l = h * (0.75 + r() * 0.25) * (1 - t * t * 0.3); g.strokeStyle = css(tone(c, 0.6 + r() * 0.5), 0.85); g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + t * l * 0.35, y - l * 0.6, x + t * l * 0.8, y - l * C(t * 0.7)); g.stroke(); } return; }
  for (let k = 0; k < 3; k++) arm(x + (k - 1) * h * 0.08, y + 1, h * 0.30, Math.max(1.4, h * 0.10), (k - 1) * 0.42 + (r() - 0.5) * 0.2, 3);
}
const weed = (g, r, x, y, h, c) => { for (let k = 0; k < 4; k++) { const d = (r() - 0.5) * h * 0.4, w = 1.6 + r() * 1.8, a = x + (k - 1.5) * 3; g.fillStyle = css(tone(c, 0.55 + r() * 0.5)); g.beginPath(); g.moveTo(a - w / 2, y + 2); g.bezierCurveTo(a + d - w, y - h * 0.35, a - d - w, y - h * 0.7, a + d, y - h * (0.7 + r() * 0.3)); g.bezierCurveTo(a - d + w, y - h * 0.65, a + d + w, y - h * 0.35, a + w / 2, y + 2); g.fill(); } };

// Sums of waves that fit the width, so that the end meets the beginning.
function ridge(seed, sharp) { const r = chance(seed), W = Array.from({ length: 22 }, (_, k) => [k + 1 + (r() * 2 | 0), r() * TAU, 1 / (k + 1.4) ** (1.75 - Math.min(0.75, sharp * 0.28))]), sum = W.reduce((a, w) => a + w[2], 0) * 0.55; return x => { let v = 0; for (const [f, p, a] of W) { const s = S(x / WIDE * TAU * f + p); v += a * (sharp > 1.7 ? 1 - 2 * Math.abs(s) : s); } return 0.5 + 0.5 * v / sum; }; }
const GROUND = { hills: [0.9, 0.7], peaks: [2.4, 1], dunes: [0.5, 0.5], mesas: [0.7, 0.8], ice: [2.2, 0.6] };

function plane(key, n, what, stone, leaf, high) {
  const r = chance(key + "plane" + n), rock = hex(stone), green = hex(leaf), top = TALL * high * [1, 0.72, 0.42][n], foot = TALL - 34, bark = [104, 78, 58], sea = what.includes("walls"), lid = sea ? tone(rock, 1.35) : green, kind = what.find(k => GROUND[k]), out = mk(WIDE * K, TALL * K), o = out.getContext("2d", SLOW);
  const layer = f => { const c = mk((WIDE + PAD * 2) * K, TALL * K), g = c.getContext("2d", SLOW); g.scale(K, K); g.translate(PAD, 0); f(g); return c; };
  const lay = (c, stone_) => { const m = mk(WIDE * K, TALL * K), g = m.getContext("2d", SLOW), P = PAD * K, W = WIDE * K; g.drawImage(c, W, 0, P + W, TALL * K, -P + 0, 0, P + W, TALL * K); g.drawImage(c, 0, 0, P, TALL * K, W - P, 0, P, TALL * K); g.drawImage(c, -P, 0); g.drawImage(c, W, 0, P * 2, TALL * K, -P, 0, P * 2, TALL * K); if (stone_) relief(m, rock, lid, stone_); o.drawImage(m, 0, 0); };
  // the ground
  const floor = new Float32Array(WIDE), [sharp, part] = GROUND[kind] || [0.6, 0.16], f = ridge(key + n, sharp);
  for (let x = 0; x < WIDE; x++) { let v = f(x); if (kind === "mesas") { const q = S(x / WIDE * TAU * 3 + n * 2) * 0.5 + S(x / WIDE * TAU * 7 + 1) * 0.3 + v * 0.5, s = (a, b) => { const t = Math.max(0, Math.min(1, (q - a) / (b - a))); return t * t * (3 - 2 * t); }; v = 0.12 + 0.24 * s(0.30, 0.38) + 0.26 * s(0.47, 0.51) + 0.33 * s(0.60, 0.64) + v * 0.05; } if (kind === "dunes") v = v * 0.5 + 0.5 * Math.abs(S(x / WIDE * TAU * (2 + n))) ** 1.3; floor[x] = foot + 6 - top * part * (0.12 + 0.88 * v); }
  const stony = kind === "peaks" || kind === "mesas" || kind === "ice", at = x => floor[Math.floor(wrap(x))];
  { const c = mk(WIDE * K, TALL * K), g = c.getContext("2d", SLOW); g.scale(K, K);
    for (let x = 0; x < WIDE; x += 0.5) { const y = at(x) + (at(x + 1) - at(x)) * (x % 1), rise = at(x + 6) - at(x - 6), v = Math.max(46, Math.min(196, 132 - rise * (stony ? 7 : 5))), s = g.createLinearGradient(0, y, 0, y + (stony ? 150 : 70)); s.addColorStop(0, stony ? grey(v) : css(tone(kind === "dunes" ? green : green, v / 140))); s.addColorStop(1, stony ? grey(v * 0.72) : css(tone(green, v / 215))); g.fillStyle = s; g.fillRect(x, y, 0.55, TALL - y); }
    if (stony) relief(c, kind === "ice" ? [176, 208, 224] : rock, green, { size: kind === "peaks" ? 2.4 : 1.6, deep: kind === "ice" ? 0.7 : 1.5, moss: kind === "peaks" && !/vulcao|polo/.test(key) ? 0.35 : 0, snow: ["montanha", "taiga", "polo", "tundra"].includes(key) ? 0.62 : kind === "ice" ? 0.9 : 0, layers: kind === "mesas" ? 1.4 : 0 }); o.drawImage(c, 0, 0);
    if (!stony && kind !== "dunes") lay(layer(g => { for (let k = 0; k < WIDE * 1.6; k++) { const x = r() * WIDE, deep = r() ** 1.6 * 120; tuft(g, r, x, at(x) + deep + 1, 3 + r() * 4 + deep * 0.05, sea ? tone(rock, 0.8) : green, 0.52 + r() * 0.42 - deep * 0.0016, 0.6); } })); }
  const row = f => { for (let x = r() * 40; x < WIDE - 20;) x += Math.max(1.5, f(x)); };
  const cliffs = (many, tall) => { const seats = [];
    lay(layer(g => { for (let q = 0; q < many; q++) { const mid = (q + 0.2 + r() * 0.6) * WIDE / many, half = WIDE / many * (0.24 + r() * 0.16), peak = tall * (0.55 + r() * 0.45), list = []; for (let a = -half; a < half;) { const w = 20 + r() * 34; list.push([mid + a, Math.max(10, peak * Math.max(0.05, 1 - Math.abs(a + w / 2) / half) ** 0.8 * (0.75 + r() * 0.4)), w]); a += w * 0.72; } for (const [x, h, w] of list.sort((a, b) => b[1] - a[1])) { pillar(g, r, x, foot + 12, w, h + 4); seats.push([x + w * (0.25 + r() * 0.5), foot + 9 - h]); } } }), { size: 1.5, deep: 1.25, moss: sea ? 0 : 0.9 });
    lay(layer(g => { for (const [x, y] of seats) if (r() < (n ? 0.8 : 0.35)) { if (!sea) { tuft(g, r, x, y - 2, 5 + r() * 6, green, 0.8); if (r() < 0.4) small.reed(g, r, x, y, green); } else if (r() < 0.3) weed(g, r, x, y, 20 + r() * 30, [58, 128, 96]); else coral(g, r, x, y, 12 + r() * 18, CORAL[r() * 6 | 0]); } })); };
  if (sea) cliffs([5, 4, 3][n], top * [1, 0.8, 0.8][n]);
  if (what.includes("giants")) lay(layer(g => row(x => { giant(g, r, x + 40, at(x + 40) + 2, TALL * (n === 0 ? 0.62 : n === 1 ? 0.74 : 0.66) * (0.75 + r() * 0.3), n === 0 ? tone(green, 0.95) : green, bark); return [92, 170, 330][n] * (0.7 + r() * 0.7); })));
  if (what.includes("steps")) cliffs([4, 4, 3][n], TALL * [0.4, 0.34, 0.24][n]);
  if (what.includes("temple")) { const x = WIDE * (0.30 + r() * 0.4) | 0, k = n === 1 ? 1.25 : 1.1; lay(layer(g => temple(g, r, x, foot + 8, k)), { size: 0.8, deep: 0.9, moss: sea ? 0.12 : 0.55 }); lay(layer(g => { for (const [a, b] of [[-76, 64], [-56, 64], [-40, 92], [-24, 64], [28, 64], [40, 92], [60, 64], [74, 64], [2, 160], [-60, 95], [66, 95]]) sea ? coral(g, r, x + a * k, foot + 9 - b * k, (9 + r() * 14) * k, CORAL[r() * 6 | 0]) : tuft(g, r, x + a * k, foot + 7 - b * k, 6 + r() * 5, green, 0.85); if (!sea) for (let q = 0; q < 9; q++) { const a = x + (r() - 0.5) * 140 * k, l = 20 + r() * 40, b = foot + 8 - (62 + (Math.abs(a - x) < 28 * k ? 76 : 0)) * k; for (let e = 0; e < l; e += 2.4) tuft(g, r, a + S(e * 0.2 + q) * 2, b + e, 2.6, green, 0.55 + r() * 0.4); } })); }
  if (what.includes("ruin")) lay(layer(g => { for (let k = 0; k < 5; k++) { const x = WIDE * 0.62 + k * 24, h = 24 + r() * 44; for (let b = 0; b < h; b += 8) cut(g, r, x + (r() - 0.5), at(x) + 4 - b - 8, 9, 7.6, 1.1); if (k < 2) cut(g, r, x - 3, at(x) - h - 5, 34, 8, 1.2); } }), { size: 0.7, moss: 0.25 });
  if (what.includes("barn")) lay(layer(g => { const x = WIDE * 0.4, y = at(x) + 5; g.fillStyle = "#8c4638"; g.fillRect(x, y - 34, 52, 34); g.fillStyle = "rgba(30,14,16,.35)"; g.fillRect(x + 30, y - 34, 22, 34); for (let k = 0; k < 52; k += 4) { g.fillStyle = `rgba(30,12,12,${0.2 + r() * 0.25})`; g.fillRect(x + k, y - 34, 0.7, 34); } g.fillStyle = "#6a5650"; g.beginPath(); g.moveTo(x - 5, y - 33); g.lineTo(x + 6, y - 52); g.lineTo(x + 46, y - 52); g.lineTo(x + 57, y - 33); g.fill(); g.strokeStyle = "rgba(255,230,200,.16)"; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 4 + k * 1.8, y - 35 - k * 3); g.lineTo(x + 56 - k * 1.8, y - 35 - k * 3); g.stroke(); } g.fillStyle = "#3c2020"; g.fillRect(x + 18, y - 22, 16, 22); g.strokeStyle = "#c8b8a0"; g.strokeRect(x + 18, y - 22, 16, 22); }));
  for (const [name, form] of [["rounds", "round"], ["acacias", "acacia"], ["palms", "palm"], ["firs", "fir"], ["cacti", "cactus"], ["reeds", "reed"]]) if (what.includes(name)) lay(layer(g => row(x => small[form](g, r, x + 20, at(x + 20), green, bark) * (n === 1 ? 0.8 : 1))));
  if (what.includes("corals")) lay(layer(g => row(x => { r() < 0.3 ? weed(g, r, x, foot + 9, 40 + r() * 70, [58, 128, 96]) : coral(g, r, x, foot + 9, 16 + r() * 26, CORAL[r() * 6 | 0]); return 60 + r() * 120; })));
  return out;
}
// One plane, 0 far to 2 near, with soft edges that go round; WIDE x TALL dots.
export const SIDE = { w: WIDE * K, h: TALL * K, planes: PLANES };
export function paintLand(key, n) {
  const [planes, stone, leaf, , , high] = LANDS[key] || ANY, p = plane(LANDS[key] ? key : "campo", n, planes[n], stone, leaf, high), c = mk(SIDE.w, SIDE.h), g = c.getContext("2d");
  g.filter = `blur(${[2.6, 1.5, 0.7][n]}px)`; for (const x of [-SIDE.w, 0, SIDE.w]) g.drawImage(p, x, 0); return c;
}
