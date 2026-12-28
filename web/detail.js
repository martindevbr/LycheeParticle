// What large things are made of, seen from very near: the cells of a leaf with chloroplasts and stomata, sand as
// crystals, soil as crumbs with threads of fungus and worms, wood as fibres, light that dances in water.
// Each has a seamless tile, painted once in small slices of time. drawDetail lays the tiles over what is in view,
// through a mask with one pixel for each cell of the world, so that they end softly where the material ends.
import { TAU, sin, cos, min, max, hypot, sqrt, hash, tint, el, dot, bead, thin } from "./micro_kit.js";
import { worm } from "./micro_animals.js";
import { petal } from "./species.js";

const SIDE = 1024, FROM = 32, FULL = 44;      // zoom at which it begins, and at which it is all there
const clamp = (v, a, b) => max(a, min(b, v));

// ---- the tiles: cells is how many cells of the world a tile covers ----

// Paints something at (x, y) and again over the other borders it touches, so that the tile repeats without a seam.
function around(g, x, y, r, paint) { for (const a of [0, -SIDE, SIDE]) for (const b of [0, -SIDE, SIDE]) if (x + a > -r && x + a < SIDE + r && y + b > -r && y + b < SIDE + r) { g.save(); g.translate(x + a, y + b); paint(g); g.restore(); } }
const wrap = (k, n) => (k % n + n) % n;
function angular(g, seed, r, n, flat = 1) { g.beginPath(); for (let k = 0; k < n; k++) { const a = (k + 0.7 * hash(seed, k)) / n * TAU, d = r * (0.72 + 0.28 * hash(seed, k + 20)); g.lineTo(cos(a) * d, sin(a) * d * flat); } g.closePath(); }

// The skin of a leaf: cells that lock into each other as a puzzle. The corners are shared, so the walls fit.
const LEAF = 20, STEP = SIDE / LEAF;
const corner = (i, j) => { const a = wrap(i, LEAF), b = wrap(j, LEAF); return [(i + (j & 1 ? 0.5 : 0) + (hash(a, b) - 0.5) * 0.72) * STEP, (j + (hash(b, a + 40) - 0.5) * 0.66) * STEP]; };
const PORES = []; for (let j = 0; j < LEAF; j++) for (let i = 0; i < LEAF; i++) if ((i * 3 + j * 7) % 11 === 0) PORES.push([i, j]);
const middle = (i, j) => { const p = [corner(i, j), corner(i + 1, j), corner(i + (j & 1), j + 1), corner(i + 1 + (j & 1), j + 1)]; return [p.reduce((s, q) => s + q[0], 0) / 4, p.reduce((s, q) => s + q[1], 0) / 4]; };
function* leaf(g) {
  g.lineCap = "round";
  const wall = (p, q, seed) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1; g.moveTo(...p); for (let k = 1; k <= 14; k++) { const f = k / 14, e = sin(f * TAU * 2 + (seed & 1) * 3.14) * 5.5 * sin(f * 3.14); g.lineTo(p[0] + dx * f - dy / l * e, p[1] + dy * f + dx / l * e); } };
  for (let j = 0; j < LEAF; j++) { for (let i = 0; i < LEAF; i++) {
    const [x, y] = middle(i, j), seed = i * 31 + j * 57;
    around(g, x, y, STEP, g => {
      const f = g.createRadialGradient(-3, -4, 1, 0, 0, STEP * 0.5); f.addColorStop(0, "rgba(236,255,190,.26)"); f.addColorStop(1, "rgba(236,255,190,0)"); g.fillStyle = f; g.fillRect(-STEP / 2, -STEP / 2, STEP, STEP);
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + hash(seed, k), d = STEP * (0.24 + 0.1 * hash(seed, k + 9)); bead(g, cos(a) * d, sin(a) * d * 0.9, 4.6, 3.2, a + 1.57, "rgba(38,112,26,.62)"); dot(g, cos(a) * d - 1, sin(a) * d * 0.9 - 1, 1.2, "rgba(214,246,140,.6)"); }
    }); }
    yield; }
  for (const [shift, w, color] of [[0, 3.4, "rgba(20,62,18,.42)"], [1.3, 1.1, "rgba(238,255,196,.5)"]]) {
    g.strokeStyle = color; g.lineWidth = w;
    for (let j = -1; j <= LEAF; j++) { g.beginPath(); for (let i = -1; i <= LEAF; i++) { const at = (a, b) => { const p = corner(a, b); return [p[0] + shift, p[1] + shift]; }, s = wrap(i, LEAF) + wrap(j, LEAF) * 3; wall(at(i, j), at(i + 1, j), s); wall(at(i, j), at(i + (j & 1), j + 1), s + 1); } g.stroke(); yield; }
  }
}
// A mouth of the leaf: two guard cells that bend apart when there is light.
const pores = open => function* (g) {
  for (const [i, j] of PORES) { const [x, y] = middle(i, j), a = hash(i, j) * 3; around(g, x, y, STEP, g => {
    g.rotate(a); el(g, 0, 0, 23, 17 + open * 3); g.fillStyle = "rgba(150,190,96,.9)"; g.fill(); g.strokeStyle = "rgba(24,64,20,.65)"; g.lineWidth = 2; g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(0, s * (6 + open * 4), 20, 6.6, 0, 0, TAU); g.fillStyle = "rgba(108,166,64,.95)"; g.fill(); g.strokeStyle = "rgba(30,76,22,.8)"; g.lineWidth = 1.4; g.stroke(); for (let k = -2; k < 3; k++) { dot(g, k * 6.4, s * (6.4 + open * 4), 2.7, "rgba(34,104,28,.85)"); dot(g, k * 6.4 - 0.8, s * (6.4 + open * 4) - 0.8, 0.9, "rgba(220,250,160,.7)"); } }
    el(g, 0, 0, 13, 0.8 + open * 4.6); g.fillStyle = "rgba(10,26,12,.92)"; g.fill();
  }); }
  yield;
};

// Grains of sand: clear quartz, pink feldspar, black mica, a garnet, a bit of shell.
const MINERALS = [["#e8dcc0", 0.82], ["#f2ead8", 0.7], ["#d8c49c", 0.9], ["#e2b49c", 0.92], ["#c8b48c", 0.95], ["#4a4038", 0.95], ["#f6f0e2", 0.62], ["#a03c34", 0.9]];
function* sand(g) {
  g.fillStyle = "rgba(92,70,42,.6)"; g.fillRect(0, 0, SIDE, SIDE);
  const n = 17, step = SIDE / n;
  for (let turn = 0; turn < 2; turn++) for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const s = i * 13 + j * 71 + turn * 997, q = hash(s, 1), kind = q > 0.985 ? 7 : q > 0.93 ? 5 : q * 6.4 | 0, [color, a] = MINERALS[kind % 8] , c = tint(color), r = step * (turn ? 0.46 : 0.64) * (0.7 + 0.55 * hash(s, 2)), sides = 6 + (hash(s, 4) * 3 | 0);
    around(g, (i + turn * 0.5 + 0.5 + (hash(s, 5) - 0.5) * 0.6) * step, (j + turn * 0.5 + 0.5 + (hash(s, 6) - 0.5) * 0.6) * step, r * 1.3, g => {
      const flat = 0.75 + 0.25 * hash(s, 7); g.rotate(hash(s, 8) * TAU); g.save(); g.translate(r * 0.08, r * 0.1); angular(g, s, r * 1.05, sides, flat); g.fillStyle = "rgba(40,26,12,.4)"; g.fill(); g.restore();
      angular(g, s, r, sides, flat); const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, c.m(0.7, 78, a)); f.addColorStop(0.5, c.m(0.95, 0, a)); f.addColorStop(1, c.m(0.62, 0, a)); g.fillStyle = f; g.fill(); g.save(); g.clip();
      for (let k = 0; k < 3; k++) { const b = hash(s, k + 30) * TAU; g.beginPath(); g.moveTo(cos(b) * r, sin(b) * r); g.lineTo(cos(b + 1.4) * r * 0.25, sin(b + 1.4) * r * 0.25); g.lineTo(cos(b + 1.1) * r * 1.1, sin(b + 1.1) * r * 1.1); g.closePath(); g.fillStyle = k % 2 ? "rgba(255,252,238,.26)" : "rgba(60,40,20,.13)"; g.fill(); }
      for (let k = 0; k < 6; k++) dot(g, (hash(s, k + 50) - 0.5) * r * 1.4, (hash(s, k + 60) - 0.5) * r, r * 0.03, "rgba(70,48,30,.5)"); g.restore();
      g.strokeStyle = c.m(0.4, 0, 0.5); g.lineWidth = 1.4; g.stroke(); el(g, -r * 0.3, -r * 0.28, r * 0.17, r * 0.07, -0.6); g.fillStyle = "rgba(255,255,248,.75)"; g.fill();
    }); }
    yield; }
}
// Crumbs of earth glued by life, dark pores between them, small minerals, and hyphae from one crumb to the next.
function* soil(g) {
  g.fillStyle = "rgba(20,12,8,.72)"; g.fillRect(0, 0, SIDE, SIDE);
  const n = 11, step = SIDE / n, BROWN = ["#5c4028", "#6e4e30", "#4a3220", "#7a5a38", "#543a26"];
  for (let turn = 0; turn < 2; turn++) for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const s = i * 17 + j * 53 + turn * 611, c = tint(BROWN[hash(s, 1) * 5 | 0]), r = step * (turn ? 0.34 : 0.55) * (0.7 + 0.5 * hash(s, 2));
    around(g, (i + turn * 0.5 + 0.5 + (hash(s, 5) - 0.5) * 0.5) * step, (j + turn * 0.5 + 0.5 + (hash(s, 6) - 0.5) * 0.5) * step, r * 1.4, g => {
      g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * TAU, d = r * (0.86 + 0.1 * sin(a * 3 + s) + 0.07 * sin(a * 7 + s * 2)); g.lineTo(cos(a) * d, sin(a) * d); } g.closePath();
      const f = g.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r); f.addColorStop(0, c.m(1.15, 26, 0.95)); f.addColorStop(0.7, c.m(0.9, 0, 0.95)); f.addColorStop(1, c.m(0.5, 0, 0.92)); g.fillStyle = f; g.fill(); g.save(); g.clip();
      for (let k = 0; k < 46; k++) { const x = (hash(s, k + 10) - 0.5) * r * 2, y = (hash(s, k + 70) - 0.5) * r * 2; dot(g, x, y, 1.2 + 3.4 * hash(s, k + 130), k % 3 ? c.m(0.45, 0, 0.5) : c.m(1, 52, 0.45)); }
      for (let k = 0; k < 3; k++) { g.save(); g.translate((hash(s, k + 200) - 0.5) * r * 1.5, (hash(s, k + 210) - 0.5) * r * 1.5); angular(g, s + k, 4 + 6 * hash(s, k + 220), 6); g.fillStyle = k ? "rgba(214,190,150,.8)" : "rgba(168,164,158,.85)"; g.fill(); dot(g, -2, -2, 1.5, "rgba(255,250,236,.8)"); g.restore(); } g.restore();
    }); }
    yield; }
  g.lineCap = g.lineJoin = "round";
  for (let k = 0; k < 15; k++) {
    let x = hash(k, 1) * SIDE, y = hash(k, 2) * SIDE, a = hash(k, 3) * TAU; const x0 = x, y0 = y, p = [[0, 0]], twigs = []; for (let q = 0; q < 26; q++) { a += (hash(k, q + 9) - 0.5) * 0.7; x += cos(a) * 15; y += sin(a) * 15; p.push([x - x0, y - y0]); if (q % 6 === 4) twigs.push([x - x0, y - y0, a + (q % 12 === 4 ? 0.8 : -0.8)]); }
    around(g, x0, y0, 400, g => { for (const [w, color] of [[4.2, "rgba(30,20,12,.35)"], [2.4, "rgba(236,226,204,.75)"], [0.8, "rgba(255,253,244,.85)"]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); for (const q of p) g.lineTo(...q); for (const [tx, ty, b] of twigs) { g.moveTo(tx, ty); g.quadraticCurveTo(tx + cos(b) * 26, ty + sin(b) * 26, tx + cos(b + 0.5) * 54, ty + sin(b + 0.5) * 54); } g.stroke(); } if (k % 3 === 0) for (const [tx, ty, b] of twigs) bead(g, tx + cos(b + 0.5) * 56, ty + sin(b + 0.5) * 56, 5.5, 5.5, 0, "rgba(226,196,128,.95)", "rgba(90,60,24,.8)"); });
    yield;
  }
}
// Wood: long hollow fibres side by side, with their round pits, crossed by the short cells of the rays.
function* wood(g) {
  const n = 22, step = SIDE / n, sway = (x, y) => sin(y / SIDE * TAU + x / SIDE * TAU) * 7;
  for (let i = -1; i <= n; i++) {
    const s = wrap(i, n), x = i * step, late = 0.5 + 0.5 * sin(s / n * TAU * 2), w = step * 0.5, joint = hash(s, 1) * SIDE, line = d => { g.beginPath(); for (let k = 0; k <= 16; k++) { const y = k * 64; g.lineTo(x + d + sway(s * step, y), y); } };
    line(w); g.lineWidth = step * (0.92 - late * 0.1); g.strokeStyle = `rgba(${214 - late * 70 | 0},${168 - late * 66 | 0},${108 - late * 50 | 0},.5)`; g.stroke(); line(w * 0.75); g.lineWidth = step * 0.22; g.strokeStyle = "rgba(255,238,196,.22)"; g.stroke();
    line(0); g.lineWidth = 3 + late * 3.5; g.strokeStyle = "rgba(62,34,16,.6)"; g.stroke(); line(2.4 + late * 1.6); g.lineWidth = 1.1; g.strokeStyle = "rgba(255,232,186,.42)"; g.stroke();
    around(g, x + w + sway(s * step, joint), joint, 60, g => { g.beginPath(); g.moveTo(-w, -46); g.quadraticCurveTo(w * 0.2, 0, w, 46); g.strokeStyle = "rgba(62,34,16,.6)"; g.lineWidth = 2.6; g.stroke(); });
    if (s % 2) for (let k = 0; k < 11; k++) { const y = (k + hash(s, k + 5) * 0.4) * SIDE / 11; around(g, x + w + sway(s * step, y), y, 12, g => { bead(g, 0, 0, 7, 7, 0, "rgba(226,182,120,.7)", "rgba(70,40,18,.75)"); dot(g, 0, 0, 2.3, "rgba(48,26,12,.85)"); }); }
    yield;
  }
  for (let k = 0; k < 7; k++) { const y0 = (k + hash(k, 3) * 0.6) * SIDE / 7, x0 = hash(k, 4) * SIDE; around(g, x0, y0, 200, g => { for (let q = -4; q < 5; q++) for (const r of [-1, 0, 1]) { g.beginPath(); g.roundRect(q * 36 - 18 + r * 8, r * 13 - 6.5, 35, 12.5, 4); g.fillStyle = "rgba(150,98,54,.3)"; g.fill(); g.strokeStyle = "rgba(62,34,16,.3)"; g.lineWidth = 1.5; g.stroke(); } }); yield; }
}
// The bright net that small waves throw into the water.
function* net(g) {
  const N = 256, d = g.createImageData(N, N), p = Array.from({ length: 26 }, (_, k) => [hash(k, 1) * N, hash(k, 2) * N]);
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) {
    let a = 1e9, b = 1e9; const X = x + 6 * sin(y / N * TAU * 2), Y = y + 6 * sin(x / N * TAU * 2);
    for (const q of p) { let dx = Math.abs(X - q[0]) % N, dy = Math.abs(Y - q[1]) % N; dx = min(dx, N - dx); dy = min(dy, N - dy); const e = dx * dx + dy * dy; if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    const v = max(0, 1 - (sqrt(b) - sqrt(a)) / 11) ** 2.2, o = (y * N + x) * 4; d.data[o] = 214; d.data[o + 1] = 246; d.data[o + 2] = 240; d.data[o + 3] = v * 255;
  } if (y % 12 === 0) yield; }
  g.putImageData(d, 0, 0);
}

const TILES = { leaf: [leaf, 9], shut: [pores(0), 9], half: [pores(0.5), 9], open: [pores(1), 9], sand: [sand, 8], soil: [soil, 9], wood: [wood, 6], net: [net, 11, 256] }, made = new Map();
let queue = null;
function tile(g, name) {      // null until it is ready
  const t = made.get(name); if (t) return t.ready ? t : null;
  if (queue) return null;
  const [paint, cells, side = SIDE] = TILES[name], c = document.createElement("canvas"); c.width = c.height = side;
  const k = c.getContext("2d", { willReadFrequently: true }); queue = { name, c, k, work: paint(k), cells: cells / side };
  return null;
}
// Each slice is painted for good (the read asks for it): a tile that kept its thousands of strokes would be painted
// again by the graphics card with each use.
function build(ms) {
  if (!queue) return; const t = performance.now(), q = queue;
  do {
    if (q.done) return;
    if (q.work.next().done) { q.done = true; createImageBitmap(q.c).then(b => { const c = document.createElement("canvas"); c.width = c.height = b.width; c.getContext("2d").drawImage(b, 0, 0); made.set(q.name, { ready: true, look: c, cells: q.cells * b.width }); if (queue === q) queue = null; }, () => { queue = null; }); return; }
    q.k.getImageData(0, 0, 1, 1);
  } while (performance.now() - t < ms);
}

// ---- which material a cell is ----

// The picture has colours, not names: the nearest solid of the catalogue tells it, whatever its shade.
const KIND = { areia: 1, terra: 2, humus: 2, turfa: 2, argila: 2, silte: 2, lodo: 2, madeira: 3 }, SAND = 1, SOIL = 2, WOOD = 3, GREEN = 4, WATER = 5, FLOWER = 191;
let book = null, known = null, bookOf = null;
function learn(catalog) {
  bookOf = catalog; known = new Int8Array(65536).fill(-1); book = []; const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  for (const m of catalog.materials) { const c = rgb(m.color), kind = KIND[m.key] || 0; book.push([c, kind]); if (kind === SOIL) for (const f of [0.15, 0.3, 0.45]) book.push([c.map((v, k) => v + ([42, 26, 16][k] - v) * f), kind]); }
  for (const p of catalog.plants) if (p.stem) book.push([rgb(p.stem), WOOD]);
}
function solidKind(r, g, b, loose) {      // loose grains are earth or sand, what is firm may be wood
  const k = loose << 15 | r >> 3 << 10 | g >> 3 << 5 | b >> 3; if (known[k] >= 0) return known[k];
  let best = 0, d = 1e9, s = r + g + b + 1; for (const [c, kind] of book) { if (kind && loose === (kind === WOOD ? 1 : 0)) continue; const t = c[0] + c[1] + c[2] + 1, f = s / t, e = ((r / s - c[0] / t) ** 2 + (g / s - c[1] / t) ** 2 + (b / s - c[2] / t) ** 2) * 60 + max(0, Math.abs(f - 1) - 0.13) ** 2 * 6 + (f - 1) ** 2 * 0.02; if (e < d) { d = e; best = kind; } }
  return known[k] = d < 0.05 && (best !== WOOD || r > g * 1.04 && r > b * 1.25) ? best : 0;
}

// The height of the ground around a column: where loose earth begins there and in the columns beside it.
let faces = null, facesAt = -1, facesOf = 0;
function ground(now, x) {
  const { w, h, pix } = now, at = now.info.tick >> 6; if (facesAt !== at || facesOf !== w * h) {
    facesAt = at; facesOf = w * h; const top = new Float32Array(w).fill(h);
    for (let a = 0; a < w; a++) for (let y = 1; y < h; y++) { const o = (y * w + a) * 4; if (pix[o + 3] === 33 && solidKind(pix[o], pix[o + 1], pix[o + 2], 1)) { top[a] = y; break; } }
    faces = new Float32Array(w); for (let a = 0; a < w; a++) { const near = Array.from(top.subarray(max(0, a - 20), a + 21)).sort((p, q) => p - q); faces[a] = near[near.length * 0.3 | 0]; }
  }
  return faces[clamp(x, 0, w - 1)];
}

// ---- what is in view ----

const sheet = () => { const c = document.createElement("canvas"); return { c, g: c.getContext("2d", { willReadFrequently: false }) }; };
let masks = null, shade = null, benches = [], seen = null, seenAt = "", box = null, amount = [];
function look(now, x0, y0, w, h, light) {
  masks ||= [null, sheet(), sheet(), sheet(), sheet(), sheet()]; shade ||= sheet(); amount = [0, 0, 0, 0, 0, 0]; box = [x0, y0, w, h];
  const data = masks.map(m => { if (!m) return null; if (m.c.width !== w || m.c.height !== h) { m.c.width = w; m.c.height = h; } return m.g.createImageData(w, h); }), kinds = new Uint8Array(w * h), p = now.pix;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= now.w || Y >= now.h) continue;
    const o = (Y * now.w + X) * 4, a = p[o + 3], c = a >> 5; kinds[i] = c === 5 ? a !== FLOWER && !petal(p, Y * now.w + X) ? 8 : 9 : c === 2 ? (a & 31) < 22 ? WATER : 0 : c === 1 && (a & 31) < 2 ? solidKind(p[o], p[o + 1], p[o + 2], a & 1) : 0;
  }
  // Pressed earth is as firm and as brown as a trunk: what lies under the face of the ground is earth.
  if (kinds.includes(WOOD)) for (let x = 0; x < w; x++) { const face = ground(now, x + x0); for (let y = max(0, Math.ceil(face) - y0); y < h; y++) if (kinds[y * w + x] === WOOD) kinds[y * w + x] = SOIL; }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const k = kinds[i]; if (!k || k > 5) continue; let n = 0; if (x && kinds[i - 1] !== k) n++; if (x < w - 1 && kinds[i + 1] !== k) n++; if (y && kinds[i - w] !== k) n++; if (y < h - 1 && kinds[i + w] !== k) n++; if (k < 4) { let q = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (kinds[i + a + b * w] === k) q++; if (q < 5 || k === WOOD && q < 9) n = 4; }
    data[k].data[i * 4 + 3] = [255, 120, 50, 10, 0][n]; amount[k]++; }
  // Plants that are pictures get cells, but no petal does. Crowns have them from the shader.
  const far = new Uint8Array(w * h); for (let i = 0; i < kinds.length; i++) if (kinds[i] === 9) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (a * a + b * b < 18) far[i + a + b * w] = 1;
  for (let i = 0; i < kinds.length; i++) { if (kinds[i] === 8) { amount[GREEN]++; const x = i % w, y = i / w | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && !far[i + a + b * w]) data[GREEN].data[(i + a + b * w) * 4 + 3] = 255; } }
  data.forEach((d, k) => { if (d && amount[k]) masks[k].g.putImageData(d, 0, 0); });
  const cw = Math.ceil(w / 4) + 1, ch = Math.ceil(h / 4) + 1; if (shade.c.width !== cw || shade.c.height !== ch) { shade.c.width = cw; shade.c.height = ch; } const s = shade.g.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const l = light(clamp(x0 + x * 4, 0, now.w - 1), clamp(y0 + y * 4, 0, now.h - 1), false), o = (y * cw + x) * 4; s.data[o] = 10; s.data[o + 1] = 16; s.data[o + 2] = 30; s.data[o + 3] = clamp(0.96 - (l[0] + l[1] + l[2]) / 3, 0, 0.8) ** 1.35 * 255; }
  shade.g.putImageData(s, 0, 0); seen = kinds;
}

// How much of the view is water, 0..1: the lamp of the microscope belongs there and not in the garden.
let wet = 0;
export const wetness = () => wet;

// One call for the overlay, right after the plants are painted and before all that moves. now is the last frame,
// light the function of the overlay that tells how bright a place is.
export function drawDetail(g, now, catalog, cam, W, H, ratio, light, seconds) {
  const z = cam.z, on = clamp((z - FROM) / (FULL - FROM), 0, 1); if (z < 22) { seenAt = ""; return; }
  if (bookOf !== catalog) learn(catalog);
  const x0 = Math.floor(cam.x - W / 2 / z) - 1, y0 = Math.floor(cam.y - H / 2 / z) - 1, w = Math.ceil(W / z) + 3, h = Math.ceil(H / z) + 3, at = `${x0} ${y0} ${w} ${h} ${now.info.tick >> 5} ${now.w}`;
  if (at !== seenAt) { seenAt = at; look(now, x0, y0, w, h, light); }
  const share = amount[WATER] / (w * h); wet += (clamp(share * 2.2 - 0.3, 0, 1) - wet) * 0.06;
  build(2.5); const X = (box[0] - cam.x) * z + W / 2, Y = (box[1] - cam.y) * z + H / 2;
  // from the world to the picture; the tiles stand still in the world
  const lay = (k, t, dx = 0, dy = 0) => {      // whole pixels, so that no line shows between two tiles
    const e = t.cells * z * ratio, x = ((dx - cam.x) * z + W / 2) * ratio, y = ((dy - cam.y) * z + H / 2) * ratio, a = Math.floor(-x / e), b = Math.floor(-y / e), C = k.canvas; k.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = b; y + j * e < C.height; j++) for (let i = a; x + i * e < C.width; i++) { const X = Math.round(x + i * e), Y = Math.round(y + j * e); k.drawImage(t.look, X, Y, Math.round(x + (i + 1) * e) - X, Math.round(y + (j + 1) * e) - Y); }
  };
  const pore = now.info.day > 0.6 ? "open" : now.info.day > 0.2 ? "half" : "shut";
  g.save();
  const through = (kind, tiles, alpha) => {
    if (!on || !amount[kind]) return; const ready = tiles.map(([n, ...r]) => [tile(g, n), ...r]).filter(t => t[0]); if (!ready.length) return;
    // Only moving water is put together in each frame; the others keep their picture until the view or the matter changes.
    if (kind === WATER && amount[WATER] > w * h * 0.96) { g.globalAlpha = on * alpha; g.globalCompositeOperation = "lighter"; lay(g, ...ready[0]); g.setTransform(1, 0, 0, 1, 0, 0); return; }
    const b = benches[kind] ||= sheet(), c = b.c, k = b.g, as = kind === WATER ? "" : `${seenAt} ${cam.x} ${cam.y} ${z} ${g.canvas.width} ${g.canvas.height} ${ready.length} ${tiles[tiles.length - 1][0]}`;
    if (!as || b.as !== as) {
      b.as = as; if (c.width !== g.canvas.width || c.height !== g.canvas.height) { c.width = g.canvas.width; c.height = g.canvas.height; }
      k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, c.width, c.height); for (const t of ready) lay(k, ...t);
      k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "destination-in";
      k.drawImage(masks[kind].c, X * ratio, Y * ratio, box[2] * z * ratio, box[3] * z * ratio); k.globalCompositeOperation = "source-atop";
      if (kind < 4) { k.setTransform(1, 0, 0, 1, 0, 0); k.drawImage(shade.c, X * ratio, Y * ratio, shade.c.width * 4 * z * ratio, shade.c.height * 4 * z * ratio); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = on * alpha; g.globalCompositeOperation = kind === WATER ? "lighter" : kind === GREEN ? "source-atop" : "destination-over"; g.drawImage(c, 0, 0);
  };
  through(GREEN, [["leaf"], [pore]], 0.6);      // over the plants of this canvas, and only there
  through(SAND, [["sand"]], 0.86); through(SOIL, [["soil"]], 0.84); through(WOOD, [["wood"]], 0.8);
  through(WATER, [["net", seconds * 0.22, sin(seconds * 0.13) * 1.4]], 0.13 * clamp(now.info.day + 0.1, 0, 1));
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  if (on && amount[SOIL]) worms(g, cam, W, H, z, ratio, on, seconds, light);
  g.restore();
  if (z > 24 && !queue) for (const [k, name] of [[SAND, "sand"], [SOIL, "soil"], [WOOD, "wood"], [GREEN, "leaf"], [GREEN, pore], [WATER, "net"]]) if (amount[k] && !made.has(name)) { tile(g, name); break; }
}

// Nematodes live between the crumbs: each stretch of earth has its own, which goes to and fro in its place.
const PALE = tint("#e8d8c4");
function worms(g, cam, W, H, z, ratio, on, seconds, light) {
  const step = 5, X0 = Math.floor((cam.x - W / 2 / z) / step), X1 = Math.ceil((cam.x + W / 2 / z) / step), Y0 = Math.floor((cam.y - H / 2 / z) / step), Y1 = Math.ceil((cam.y + H / 2 / z) / step);
  for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
    const s = wrap(i, 997) * 31 + wrap(j, 991) * 57; if (hash(s, 3) > 0.34) continue;
    const a = hash(s, 4) * TAU + 0.5 * sin(seconds * 0.05 + s), d = sin(seconds * 0.07 + s) * 0.9, x = (i + 0.2 + 0.6 * hash(s, 5)) * step + cos(a) * d, y = (j + 0.2 + 0.6 * hash(s, 6)) * step + sin(a) * d, cx = Math.floor(x) - box[0], cy = Math.floor(y) - box[1];
    const home = (dx, dy) => { const q = cx + dx, r = cy + dy; return q >= 0 && r >= 0 && q < box[2] && r < box[3] && seen[r * box[2] + q] === SOIL; }; if (!home(0, 0) || !home(1, 0) || !home(-1, 0) || !home(0, 1) || !home(0, -1)) continue;
    const l = light(x, y, false), px = z * (1.1 + 0.5 * hash(s, 7)), c = cos(a), n = sin(a); g.setTransform(ratio * px * c, ratio * px * n, -ratio * px * n, ratio * px * c, ((x - cam.x) * z + W / 2) * ratio, ((y - cam.y) * z + H / 2) * ratio);
    g.globalAlpha = on * clamp((l[0] + l[1] + l[2]) / 3 + 0.15, 0.25, 0.95); worm.over(g, PALE, seconds * 1.7 + s, seconds, s % 3, {}, px * ratio, {});
  }
  g.globalAlpha = 1;
}
