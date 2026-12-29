// The form of the leaves of trees and bushes, by the name of the species, for the shader: one small number
// per cell of a crown. 0 oval, 1 needles, 2 narrow, 3 lobed, 4 feathers of small leaflets, 5 round, 6 strips,
// 10 moss, 11 lichen: crusts of their own, 7 none: the ribbed green body of a cactus, 8 small bell flowers: a crown in blossom, 9 the flat smooth joints of a prickly pear.
import { each, owned, speciesOf } from "./species.js";
import { shift } from "./slide.js";
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FORMS = [[/^liquen|hepatica|antocero/, 11], [/palma-forrageira/, 9], [/pinheiro|abeto|sequoia|araucaria|alecrim|urze|cipreste|larico/, 1], [/salgueiro|eucalipto|mangueira|oliveira|pessegueiro|bambu|lavanda|soja|cha$|jasmim/, 2], [/carvalho|bordo|videira|figueira$|algodo|mandioca|abobora|melancia|hibisco|mamoeiro|maracuja|tomateiro|manjerona/, 3], [/jacaranda|pau-brasil|flamboyant|acacia|jatoba|barbatimao|juca|cedro-rosa|aroeira|samambaia|alfafa|grao-de-bico|lentilha|amendoim|creosoto/, 4], [/ginkgo|alamo|betula|pata-de|ipe|juazeiro|hortensia|petunia|begonia|couve|alface|espinafre|mangue/, 5]];
const BLOSSOM = /^(jacaranda|ipe|flamboyant)/;
const kept = new Map();
function formOf(p) { let f = kept.get(p.key); if (f === undefined) kept.set(p.key, f = FORMS.find(([re]) => re.test(plain(p.name)))?.[1] ?? SHAPES[p.shape] ?? 0); return f; }
const SHAPES = { moss: 10, palm: 6, cactus: 7, conifer: 1, willow: 2, umbrella: 4, mimosa: 4 }, WOODY = new Set(["tree", "bush", "fern", ...Object.keys(SHAPES)]);

const lists = new Map(), NONE = [];
function greens(pix, i, v) { let l = lists.get(v); if (!l) { l = []; each(pix, i, p => { if (WOODY.has(p.shape)) l.push(p); return false; }); if (!l.length) l = NONE; if (lists.size > 30000) lists.clear(); lists.set(v, l); } return l; }

// Whether a leaf cell can be of a conifer.
export function needles(pix, i, v) { const s = speciesOf(i); if (s) return formOf(s) === 1; const l = greens(pix, i, v & 0xffffff); return l === NONE || l.some(p => formOf(p) === 1); }

// Fills `out` (4 bytes for each cell: form; for conifers how far from the trunk, 128 at it, and how long the
// bough is) from the picture of the engine. Many greens belong to several species: the leaves of a block vote,
// and each cell goes to the species it could be of that has most votes, so plants that touch stay apart.
// It is done in slices, one with each frame; returns true when a round is complete.
const SLICES = 12, ROUND = 30, OPENS = 32;      // a new leaf opens in some eight rounds
let open = new Uint8Array(0);
// The window has slid: a leaf stays as open as it was.
export function slideLeaves(w, h, dx, dy) { if (open.length === w * h) shift(open, w, h, dx, dy, 255); }
export function leafForms(pix, out, w, rows, count) {
  const at = count % ROUND; if (count && at >= SLICES) return false;
  const B = 16, sure = owned(), h = out.length / 4 / w, raw = new Uint32Array(pix.buffer, pix.byteOffset, w * h), leaf = i => raw[i] >>> 29 === 5 && raw[i] >>> 24 !== 191, bands = Math.ceil(h / B), part = count ? Math.ceil(bands / SLICES) : bands, y0 = at * part * B, yEnd = Math.min(h, y0 + part * B); if (y0 < h) out.fill(0, y0 * w * 4, yEnd * w * 4);
  // How far each leaf has opened, for the shader: 255 full size. What is there at the start is open.
  if (open.length !== w * h) open = new Uint8Array(w * h);
  let fresh = 0; for (let i = y0 * w; i < yEnd * w; i++) if (!leaf(i)) open[i] = 0; else if (!open[i]) fresh++;
  const sudden = !count || fresh > 500;      // a scene that has just been laid out
  for (let i = y0 * w; i < yEnd * w; i++) { if (leaf(i) && open[i] < 255) open[i] = sudden ? 255 : Math.min(255, open[i] + OPENS); out[i * 4 + 3] = leaf(i) ? open[i] : 255; }
  if (sure) { for (let i = y0 * w; i < yEnd * w; i++) if (leaf(i)) { const s = speciesOf(i); if (s) out[i * 4] = BLOSSOM.test(s.key) && pix[i * 4 + 1] < Math.max(pix[i * 4], pix[i * 4 + 2]) * 0.96 ? 8 : formOf(s); } }
  else for (let y = y0; y < yEnd; y += B) for (let x = 0; x < w; x += B) {
    const y1 = Math.min(h, y + B), x1 = Math.min(w, x + B), votes = new Map(); let any = false;
    for (let j = y; j < y1; j++) for (let i = j * w + x; i < j * w + x1; i++) if (leaf(i)) { const l = greens(pix, i, raw[i] & 0xffffff); any = true; votes.set(l, (votes.get(l) || 0) + 1); }
    if (!any) continue; const sum = new Map(); for (const [l, n] of votes) for (const p of l) sum.set(p, (sum.get(p) || 0) + n * (p.shape === "bush" || p.shape === "fern" ? 1 : 1.02));
    let top = 0, all = 0; for (const [p, n] of sum) if (n > top) { top = n; all = formOf(p); }
    const form = new Map(); for (const l of votes.keys()) { let most = 0, f = all; for (const p of l) if (sum.get(p) > most) { most = sum.get(p); f = formOf(p); } form.set(l, f); }
    for (let j = y; j < y1; j++) for (let i = j * w + x; i < j * w + x1; i++) if (leaf(i)) out[i * 4] = form.get(greens(pix, i, raw[i] & 0xffffff));
  }
  if (count && at < SLICES - 1) return false;
  const broad = i => leaf(i) && !needles(pix, i, raw[i]), near = [1, -1, w, -w, 2, -2, w + 1, w - 1, 1 - w, -w - 1];
  for (const [y, x, l, r] of rows) for (let k = Math.max(0, l - 5); k <= Math.min(w - 1, r + 5); k++) {
    const i = (y * w + k) * 4, long = Math.max(1, k < x ? x - l : r - x), t = Math.max(-1.55, Math.min(1.55, (k + 0.5 - x) / long)); if (broad(i / 4) || !leaf(i / 4) && near.some(d => broad(i / 4 + d)) || out[i + 2] && Math.abs(out[i + 1] - 128) < Math.abs(t * 80)) continue;      // the nearer of two trees has the cell, and the gaps in the crown of a broad tree are its own
    out[i] = 1; out[i + 1] = 128 + Math.round(t * 80); out[i + 2] = Math.min(255, long);
  }
  return true;
}
