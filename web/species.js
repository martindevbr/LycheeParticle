import { shift } from "./slide.js";
// Which species a cell of a plant or coral belongs to, from its colour alone. The engine mixes the two
// leaf colours of the species (c1 and c3 of the catalog) by the grain of the cell, so each species has
// 256 possible colours, and some more for the stem. Without c3 in the catalog nothing is known.
let table = new Map(), list = [];
export function learn(catalog) {
  table = new Map(); list = catalog.plants;
  const rgb = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
  const put = (k, n) => { const o = table.get(k); if (!o) table.set(k, [n]); else if (!o.includes(n)) o.push(n); };
  list.forEach((p, n) => {
    if (!p.c3) return;
    for (const [from, to] of [[rgb(p.c1), rgb(p.c3)], p.stem ? [rgb(p.stem), rgb(p.stem)] : []]) if (from) for (let g = 0; g < 256; g++) { const f = g / 255, m = 1 + (f - 0.5) * 0.24; put(from.reduce((s, v, i) => s * 256 + Math.min(255, Math.trunc(Math.trunc(v * (1 - f) + to[i] * f) * m)), 0), n); }
  });
}
// The engine may say to which plant each cell belongs: for each cell the place of its plant + 1, and after
// the cells for each plant its place in the catalog + 1. Kept until the next one; without it colours decide.
let own = null, ownW = 0, ownH = 0;
export function setOwners(bytes, w, h) { if (bytes) { own = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1); ownW = w; ownH = h; } else if (w !== ownW || h !== ownH) own = null; }
export function slideOwners(dx, dy) { if (own) { const cells = own.subarray(0, ownW * ownH); shift(cells, ownW, ownH, dx, dy); } }
export const owned = () => own !== null;
export const ownerOf = i => own ? own[i] : 0;      // 0: none
export const speciesOf = i => { const o = own ? own[i] : 0; return o ? list[own[ownW * ownH + o - 1] - 1] || null : null; };
export const plant = n => list[n];
export const known = () => table.size > 0;
const NONE = [];
const all = (pix, i) => table.get((pix[i * 4] << 16) + (pix[i * 4 + 1] << 8) + pix[i * 4 + 2]) || NONE;
// Gives each leaf cell of a group its species, the place in the catalog: many greens belong to several, so
// it takes the one that most cells around it could be too. Flowers (extra 31) are left at -1 for the caller.
// In water only plants of the water count, on land the others first. Returns whether most cells were known.
export function sort(pix, w, group, out, wet) {
  const maybe = (pix, i) => { const c = all(pix, i); if (c.length < 2 && !wet) return c; const own = c.filter(n => list[n].group === "agua" === wet); return own.length || wet ? own : c; };
  if (own) { let some = 0; for (const i of group) { const o = own[i]; out[i] = o && pix[i * 4 + 3] !== 191 ? own[ownW * ownH + o - 1] - 1 : -1; if (out[i] >= 0) some++; } if (some > group.length * 0.3) return true; }
  let sure = 0, leaves = 0; for (const i of group) out[i] = -2;
  for (const i of group) {
    if (pix[i * 4 + 3] === 191) { out[i] = -1; continue; } leaves++;
    const c = maybe(pix, i); if (!c.length) { out[i] = -1; continue; } sure++; if (c.length === 1) { out[i] = c[0]; continue; }
    let best = c[0], most = -1; const near = []; for (let y = -3; y <= 3; y++) for (let x = -2; x <= 2; x++) { const j = i + x + y * w; if (j >= 0 && j < out.length && out[j] !== -9 && pix[j * 4 + 3] >> 5 === 5) near.push(maybe(pix, j)); }
    for (const n of c) { let v = 0; for (const o of near) if (o.includes(n)) v++; if (v > most) { most = v; best = n; } } out[i] = best;
  }
  for (let round = 0; round < 3; round++) for (const i of group) if (out[i] < 0 && pix[i * 4 + 3] !== 191) for (const d of [w, 1, -1, w + 1, w - 1, -w]) if (out[i + d] >= 0) { out[i] = out[i + d]; break; }
  return sure > leaves * 0.3;
}
// Whether a flower of this colour may be of the species: its own colour, lighter or darker by the grain.
export function flowers(p, c) { p.bloom ||= [1, 3, 5].map(k => parseInt(p.c2.slice(k, k + 2), 16)); for (let m = 0.86; m < 1.15; m += 0.04) if (p.bloom.every((v, k) => Math.abs(Math.min(255, v * m) - c[k]) < 9)) return true; return false; }
export const anyFlower = c => list.some(p => p.c2 !== p.c1 && flowers(p, c));
export function each(pix, i, fits) { for (const n of all(pix, i)) if (fits(list[n])) return n; return -1; }
// A petal that the engine sends as a plain leaf: no plant has leaves of this colour, some has such flowers.
const petals = new Map();
export function petal(pix, i) {
  if (!table.size || all(pix, i).length) return false;
  const c = [pix[i * 4], pix[i * 4 + 1], pix[i * 4 + 2]], k = c[0] << 16 | c[1] << 8 | c[2]; let v = petals.get(k);
  if (v === undefined) { if (petals.size > 20000) petals.clear(); petals.set(k, v = !(c[1] > c[0] * 1.06 && c[1] > c[2] * 1.1) && anyFlower(c)); } return v;
}
