// The form of the leaves of trees and bushes, by the name of the species, for the shader: one small number
// per cell of a crown. 0 oval, 1 needles, 2 narrow, 3 lobed, 4 feathers of small leaflets, 5 round, 6 strips,
// 7 none: the ribbed green body of a cactus.
import { each } from "./species.js";
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FORMS = [[/pinheiro|abeto|sequoia|araucaria|alecrim|urze|cipreste|larico/, 1], [/salgueiro|eucalipto|mangueira|oliveira|pessegueiro|bambu|lavanda|soja|cha$|jasmim/, 2], [/carvalho|bordo|videira|figueira$|algodo|mandioca|abobora|melancia|hibisco|mamoeiro|maracuja|tomateiro|manjerona/, 3], [/jacaranda|pau-brasil|flamboyant|acacia|jatoba|barbatimao|juca|cedro-rosa|aroeira|samambaia|alfafa|grao-de-bico|lentilha|amendoim|creosoto/, 4], [/ginkgo|alamo|betula|pata-de|ipe|juazeiro|hortensia|petunia|begonia|couve|alface|espinafre|mangue/, 5]];
const kept = new Map();
function formOf(p) { let f = kept.get(p.key); if (f === undefined) kept.set(p.key, f = FORMS.find(([re]) => re.test(plain(p.name)))?.[1] ?? SHAPES[p.shape] ?? 0); return f; }
const SHAPES = { palm: 6, cactus: 7, conifer: 1, willow: 2, umbrella: 4, mimosa: 4 }, WOODY = new Set(["tree", "bush", "fern", ...Object.keys(SHAPES)]);

// Fills `out` (4 bytes for each cell: form; for conifers how far from the trunk, 128 at it, and how long the
// bough is) from the picture of the engine. Many greens belong to several species: the leaves of a block vote,
// and each cell goes to the species it could be of that has most votes, so plants that touch stay apart.
export function leafForms(pix, out, w, rows) {
  const B = 16, h = out.length / 4 / w, leaf = i => pix[i * 4 + 3] >> 5 === 5 && pix[i * 4 + 3] !== 191; let votes = new Map(), best = null, most = 0; out.fill(0);
  const vote = p => { if (WOODY.has(p.shape)) votes.set(p, (votes.get(p) || 0) + (["bush", "fern"].includes(p.shape) ? 1 : 1.02)); return false; }, pick = p => { const v = votes.get(p) || 0; if (v > most) { most = v; best = p; } return false; };
  for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
    const y1 = Math.min(h, y + B), x1 = Math.min(w, x + B); votes = new Map();
    for (let j = y; j < y1; j++) for (let i = j * w + x; i < j * w + x1; i++) if (leaf(i)) each(pix, i, vote);
    let top = 0, all = 0; for (const [p, n] of votes) if (n > top) { top = n; all = formOf(p); }
    for (let j = y; j < y1; j++) for (let i = j * w + x; i < j * w + x1; i++) if (leaf(i)) { most = 0; best = null; each(pix, i, pick); out[i * 4] = best ? formOf(best) : all; }
  }
  for (const [y, x, l, r] of rows) for (let k = Math.max(0, l - 5); k <= Math.min(w - 1, r + 5); k++) {
    const i = (y * w + k) * 4, long = Math.max(1, k < x ? x - l : r - x), t = Math.max(-1.55, Math.min(1.55, (k + 0.5 - x) / long)); if ((k < l || k > r) && (out[i] !== 1 && leaf(i / 4)) || out[i + 2] && Math.abs(out[i + 1] - 128) < Math.abs(t * 80)) continue;      // the nearer of two trees has the cell
    out[i] = 1; out[i + 1] = 128 + Math.round(t * 80); out[i + 2] = Math.min(255, long);
  }
}
