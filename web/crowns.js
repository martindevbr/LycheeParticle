// The form of the leaves of trees and bushes, by the name of the species, for the shader: one small number
// per cell of a crown. 0 oval, 1 needles, 2 narrow, 3 lobed, 4 feathers of small leaflets, 5 round, 6 strips,
// 7 none: the ribbed green body of a cactus.
import { each } from "./species.js";
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FORMS = [[/pinheiro|abeto|sequoia|araucaria|alecrim|urze|cipreste|larico/, 1], [/salgueiro|eucalipto|mangueira|oliveira|pessegueiro|bambu|lavanda|soja|cha$|jasmim/, 2], [/carvalho|bordo|videira|figueira$|algodo|mandioca|abobora|melancia|hibisco|mamoeiro|maracuja|tomateiro|manjerona/, 3], [/jacaranda|pau-brasil|flamboyant|acacia|jatoba|barbatimao|juca|cedro-rosa|aroeira|samambaia|alfafa|grao-de-bico|lentilha|amendoim|creosoto/, 4], [/ginkgo|alamo|betula|pata-de|ipe|juazeiro|hortensia|petunia|begonia|couve|alface|espinafre|mangue/, 5]];
const kept = new Map();
function formOf(p) { let f = kept.get(p.key); if (f === undefined) kept.set(p.key, f = FORMS.find(([re]) => re.test(plain(p.name)))?.[1] ?? SHAPES[p.shape] ?? 0); return f; }
const SHAPES = { palm: 6, cactus: 7, conifer: 1, willow: 2, umbrella: 4, mimosa: 4 }, WOODY = new Set(["tree", "bush", "fern", ...Object.keys(SHAPES)]);

// Fills `out` (one byte for each cell) from the picture of the engine. Many greens belong to several species, so
// all leaves of a block vote: each for every species it could be of, and the form of the winner counts.
export function leafForms(pix, out, w) {
  const B = 14, h = out.length / w, leaf = i => pix[i * 4 + 3] >> 5 === 5 && pix[i * 4 + 3] !== 191;
  for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
    const votes = new Map(), vote = p => { if (WOODY.has(p.shape)) votes.set(p, (votes.get(p) || 0) + (["bush", "fern"].includes(p.shape) ? 1 : 1.02)); return false; }, y1 = Math.min(h, y + B), x1 = Math.min(w, x + B);
    for (let j = y; j < y1; j++) for (let i = j * w + x; i < j * w + x1; i++) if (leaf(i)) each(pix, i, vote);
    if (!votes.size) continue; let best = null, most = 0; for (const [p, n] of votes) if (n > most) { most = n; best = p; }
    const form = formOf(best); for (let j = y; j < y1; j++) out.fill(form, j * w + x, j * w + x1);
  }
}
