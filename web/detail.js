// What lives in the earth and is seen only from very near: nematodes between the crumbs. The matter itself (crumbs, grains,
// veins, bark) is drawn by shaders.js and plants.js at every nearness, so that nothing changes its form when one comes near.
// Here is also told how much of the view is water, for the lamp of the microscope.
import { TAU, sin, cos, min, max, hash, tint } from "./micro_kit.js";
import { worm } from "./micro_animals.js";
import { origin } from "./slide.js";

const FROM = 32, FULL = 60;      // zoom at which they begin to show, and at which they are all there
const clamp = (v, a, b) => max(a, min(b, v)), wrap = (k, n) => (k % n + n) % n;

// ---- which material a cell is ----

// The picture has colours, not names: the nearest solid of the catalogue tells it, whatever its shade.
const KIND = { areia: 1, terra: 2, humus: 2, turfa: 2, argila: 2, silte: 2, lodo: 2, madeira: 3 }, SOIL = 2, WOOD = 3, WATER = 5;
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

let seen = null, seenAt = "", box = null, soil = 0, water = 0;
function look(now, x0, y0, w, h) {
  box = [x0, y0, w, h]; soil = water = 0; const kinds = new Uint8Array(w * h), p = now.pix;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= now.w || Y >= now.h) continue;
    const o = (Y * now.w + X) * 4, a = p[o + 3], c = a >> 5; kinds[i] = c === 2 ? (a & 31) < 22 ? WATER : 0 : c === 1 && (a & 31) < 2 ? solidKind(p[o], p[o + 1], p[o + 2], a & 1) : 0;
  }
  // Pressed earth is as firm and as brown as a trunk: what lies under the face of the ground is earth.
  if (kinds.includes(WOOD)) for (let x = 0; x < w; x++) { const face = ground(now, x + x0); for (let y = max(0, Math.ceil(face) - y0); y < h; y++) if (kinds[y * w + x] === WOOD) kinds[y * w + x] = SOIL; }
  for (const k of kinds) if (k === SOIL) soil++; else if (k === WATER) water++;
  seen = kinds;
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
  if (at !== seenAt) { seenAt = at; look(now, x0, y0, w, h); }
  wet += (clamp(water / (w * h) * 2.2 - 0.3, 0, 1) - wet) * 0.06;
  if (on && soil) { g.save(); worms(g, cam, W, H, z, ratio, on, seconds, light); g.restore(); }
}

// Nematodes live between the crumbs: each stretch of earth has its own, which goes to and fro in its place.
const PALE = tint("#e8d8c4");
function worms(g, cam, W, H, z, ratio, on, seconds, light) {
  const step = 5, X = cam.x + origin.x, Y = cam.y + origin.y, X0 = Math.floor((X - W / 2 / z) / step), X1 = Math.ceil((X + W / 2 / z) / step), Y0 = Math.floor((Y - H / 2 / z) / step), Y1 = Math.ceil((Y + H / 2 / z) / step);
  for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
    const s = wrap(i, 997) * 31 + wrap(j, 991) * 57; if (hash(s, 3) > 0.34) continue;
    const a = hash(s, 4) * TAU + 0.5 * sin(seconds * 0.05 + s), d = sin(seconds * 0.07 + s) * 0.9, x = (i + 0.2 + 0.6 * hash(s, 5)) * step + cos(a) * d - origin.x, y = (j + 0.2 + 0.6 * hash(s, 6)) * step + sin(a) * d - origin.y, cx = Math.floor(x) - box[0], cy = Math.floor(y) - box[1];
    const home = (dx, dy) => { const q = cx + dx, r = cy + dy; return q >= 0 && r >= 0 && q < box[2] && r < box[3] && seen[r * box[2] + q] === SOIL; }; if (!home(0, 0) || !home(1, 0) || !home(-1, 0) || !home(0, 1) || !home(0, -1)) continue;
    const l = light(x, y, false), px = z * (1.1 + 0.5 * hash(s, 7)), c = cos(a), n = sin(a); g.setTransform(ratio * px * c, ratio * px * n, -ratio * px * n, ratio * px * c, ((x - cam.x) * z + W / 2) * ratio, ((y - cam.y) * z + H / 2) * ratio);
    g.globalAlpha = on * clamp((l[0] + l[1] + l[2]) / 3 + 0.15, 0.25, 0.95); worm.over(g, PALE, seconds * 1.7 + s, seconds, s % 3, {}, px * ratio, {});
  }
  g.globalAlpha = 1;
}
