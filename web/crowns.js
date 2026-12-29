// The form of the leaves of trees and bushes, by the name of the species, for the shader: one small number
// per cell of a crown. 0 oval, 1 needles, 2 narrow, 3 lobed, 4 feathers of small leaflets, 5 round, 6 strips,
// 10 moss, 11 lichen: crusts of their own, 7 none: the ribbed green body of a cactus, 8 small bell flowers: a crown in blossom, 9 the flat smooth joints of a prickly pear.
import { each, owned, speciesOf } from "./species.js";
import { shift, seedAt } from "./slide.js";
import { clock } from "./grow.js";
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
const SLICES = 12, ROUND = 30, OPENS = 2.6;      // seconds in which a new leaf opens
let open = new Uint8Array(0);
// The window has slid: a leaf stays as open as it was.
export function slideLeaves(w, h, dx, dy) { if (open.length === w * h) shift(open, w, h, dx, dy, 255); }
export function leafForms(pix, out, w, rows, count) {
  const at = count % ROUND; if (count && at >= SLICES) return false;
  const B = 16, sure = owned(), h = out.length / 4 / w, raw = new Uint32Array(pix.buffer, pix.byteOffset, w * h), leaf = i => raw[i] >>> 29 === 5 && raw[i] >>> 24 !== 191, bands = Math.ceil(h / B), part = count ? Math.ceil(bands / SLICES) : bands, y0 = at * part * B, yEnd = Math.min(h, y0 + part * B); if (y0 < h) out.fill(0, y0 * w * 4, yEnd * w * 4);
  for (let i = y0 * w; i < yEnd * w; i++) { const o = open[i]; if (o && o < 255) { const age = (clock.time * 8 - o + 1 + 1000) % 250; if (age > OPENS * 8 && age < 200) open[i] = 255; } out[i * 4 + 3] = o ? open[i] : 251; }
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

// Looks at every new picture for leaves that were not there in the last one. 255 is an open leaf, 1..250 the moment of its
// birth in eighths of a second: from that the shader works out its size, so it opens without steps. 251 is a place
// without a leaf: one that comes there is not seen before it has been given its time. What only moved (a
// leaf that falls, a whole tree) and what stands alone is open at once. Returns true when `out` has changed.
export function openLeaves(pix, out, w, h, sudden) {
  const n = w * h, raw = new Uint32Array(pix.buffer, pix.byteOffset, n); if (open.length !== n) { open = new Uint8Array(n); sudden = true; }
  const born = [], gone = []; for (let i = 0; i < n; i++) { const v = raw[i], leaf = v >>> 29 === 5 && v >>> 24 !== 191; if (leaf) { if (!open[i]) born.push(i); } else if (open[i]) { open[i] = 0; out[i * 4 + 3] = 251; gone.push(i); } }
  if (!born.length) return gone.length > 0; const all = sudden || born.length > 260, left = new Set(gone), near = [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1], wide = [2, -2, 2 * w, -2 * w, w + 2, w - 2, 2 - w, -w - 2];
  for (const i of born) {
    let from = -1; if (!all && !(left.size && (near.some(d => left.has(i + d)) || wide.some(d => left.has(i + d))))) for (const d of near) { const j = i + d; if (j >= 0 && j < n && (open[j] || raw[j] >>> 29 === 1 && raw[j] >>> 24 === 32)) { from = j; if (open[j]) break; } }
    if (from >= 0 && open[from]) for (let c = 0; c < 3; c++) out[i * 4 + c] = out[from * 4 + c];      // of the same kind, until the vote
    open[i] = out[i * 4 + 3] = from < 0 ? 255 : 1 + Math.floor((clock.time * 8 + seedAt(i, w) * 3) % 250);
  }
  return true;
}
