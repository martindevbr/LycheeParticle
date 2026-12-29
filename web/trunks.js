// Trunks and branches as smooth tubes. read() finds the cells of wood of each tree in the picture of the
// engine, walks from the foot upwards in short steps, and joins the middle of each step to a tree of lines
// that get thinner; hide() takes the cells away; mesh() gives the strips of triangles that bark.js draws.
// Conifers also say where their axis is, so that the shader can hang their boughs from it.
import { moved, seedAt, origin } from "./slide.js";
import { needles } from "./crowns.js";
import { each, owned, ownerOf, speciesOf } from "./species.js";

const WOODY = new Set(["tree", "conifer", "palm", "willow", "umbrella", "bush"]), BALL = /^(palma|coroa_frade)$/, WOOD = 32, STEP = 3;      // class 1, extra 0
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const column = p => p && p.shape === "cactus" && !BALL.test(p.key);      // the columns of a cactus are tubes too, made of cells of leaf
// 0 deep furrows, 1 pale with dark marks, 2 rings of a palm, 3 plates of a pine, 4 smooth, 5 cactus
const barkOf = p => p.shape === "cactus" ? 5 : p.shape === "palm" ? 2 : p.shape === "conifer" || /araucaria/.test(plain(p.name)) ? 3 : /betula|alamo|embauba/.test(plain(p.name)) ? 1 : /faia|eucalipto|sumauma|guapuruvu|goiaba|jabutic|figueira|baoba|barriguda|mamoeiro|flamboyant|pata-de/.test(plain(p.name)) ? 4 : 0;
export const FLOATS = 7;      // of a corner: x, y, across, along, radius, angle, place in the palette

const lists = new Map();      // the species whose wood may have a colour, looked up once for each colour
function woods(pix, i, v) { let l = lists.get(v); if (l === undefined) { l = []; each(pix, i, p => { if (WOODY.has(p.shape)) l.push(p); return false; }); if (!l.length) l = null; if (lists.size > 30000) lists.clear(); lists.set(v, l); } return l; }

const BESIDE = [-1, 1, -2, 2, -4, 4, -7, 7];
export function makeTrunks() {
  let boughs = [], fill = [], cells = [], was = [], mark = 0, axes = [], columns = [], thorns = [], front = [], rear = [], tubes = [], known = new Uint8Array(0), knownAt = null, reach = [0, -1, 0, -1], own = 0, sudden = true, still = true, last = 0, data = new Float32Array(0), used = 0, palette = [], version = 0;

  // With the owners from the engine each plant is one group and nothing has to be guessed.
  function readOwned(f) {
    const { pix, w, h } = f, n = w * h, n0 = n, of = new Map(), raw = new Uint32Array(pix.buffer, pix.byteOffset, n), pegs = []; let print = 7;
    for (let i = 0, a = 3; i < n; i++, a += 4) if (pix[a] === WOOD) { const o = ownerOf(i); if (!o || buried(pix, i, o)) continue; let g = of.get(o); if (!g) { const p = speciesOf(i); of.set(o, g = p && (WOODY.has(p.shape) || column(p)) ? { p, cells: [], low: 0 } : { p: null }); } if (g.p) { g.cells.push(i); g.low = i / w | 0; print = Math.imul(print, 31) + i | 0; } }
    for (let i = 0, a = 3; i < n; i++, a += 4) if (pix[a] >> 5 === 5 && pix[a] !== 191) { const o = ownerOf(i); if (!o) continue; let g = of.get(o); if (g === undefined) { const p = speciesOf(i); of.set(o, g = column(p) ? { p, cells: [], low: 0 } : { p: null }); } if (g.p && g.p.shape === "cactus") { g.cells.push(i); g.low = i / w | 0; print = Math.imul(print, 31) + i | 0; } }
    for (let i = ((-origin.y * w - origin.x) % 3 + 3) % 3, k = i * 4 + 3; i < n; i += 3, k += 12) if (pix[k] >> 5 === 5 && pix[k] !== 191) { const g = of.get(ownerOf(i)); if (g && g.p && g.p.shape !== "cactus") (g.calls ||= []).push(i); }
    // short brown stems of a tree that stand on the ground: the roots of a mangrove that breathe
    for (let i = n - w - 1, a = i * 4 + 3; i > 5 * w; i--, a -= 4) if (pix[a] >> 5 === 5 && pix[a - 3] > pix[a - 2] && pix[a + 4 * w] >> 5 === 1 && pix[a + 4 * w] !== WOOD && ownerOf(i)) { const p = speciesOf(i); if (!p || p.shape !== "tree") continue; const o = ownerOf(i), q = [i]; while (q.length < 6 && pix[a - 4 * w * q.length] >> 5 === 5 && ownerOf(i - w * q.length) === o) q.push(i - w * q.length); if (q.length < 5) { pegs.push([q, p]); print = Math.imul(print, 31) + i | 0; } }
    if (print === mark && w === read.w) return; mark = print; read.w = w; cells = []; was = []; axes = []; used = 0; front = []; rear = []; thorns = []; columns = []; palette = []; version++; many.clear(); const drawn = new Set(), near = [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1];
    for (const g of [...of.values()].filter(g => g.p && g.cells.length).sort((a, b) => b.low - a.low)) {
      const left = new Set(g.cells), parts = []; for (const s of g.cells) { if (!left.delete(s)) continue; const q = [s]; for (let k = 0; k < q.length; k++) for (const d of near) if (left.delete(q[k] + d)) q.push(q[k] + d); parts.push(q); }
      twigs.from = front.length; own = ownerOf(g.cells[0]); many.set(own, g.cells.length);
      parts.sort((a, b) => b.length - a.length); const foot = Math.max(...parts[0]) / w | 0; parts.forEach((q, n) => {      // the largest piece is the trunk; what is loose joins it, or is a short root that breathes above the mud
        if (n && q.length > 4 && Math.min(...q) / w > foot - 1 && q.filter(i => [w, -w, 1, -1].some(d => { const c = pix[(i + d) * 4 + 3]; return c >> 5 === 1 && c !== WOOD; })).length > q.length * 0.4) return;      // a root under the foot stays with the ground
        if (q.length < 5 && n && !peg(q, g.p, pix, w, h)) return; for (const i of q) { cells.push(i); was.push(raw[i]); } const low = Math.max(...q), lost = n && q.length < 40 && low + w < n0 && pix[(low + w) * 4 + 3] >> 5 !== 1;      // a bit of a bough whose join is under the leaves would be a stub in the air
        if (q.length > 4 && !lost) tree(q, g.p, pix, w, h, drawn); for (const i of q) drawn.add(i);
      });
      // The leaves that call for twigs are chosen by their place: one leaf less does not turn them all.
      if (g.calls?.length > 12 && (g.p.shape === "tree" || g.p.shape === "umbrella")) { const part = 130 / g.calls.length, calls = []; for (const i of g.calls) if (seedAt(i, w) < part) calls.push([i % w + 0.5, (i / w | 0) + 0.5]); twigs(calls, place(g.cells, g.p, pix)); }
    }
    for (const [q, p] of pegs) if ((own = ownerOf(q[0])) !== -1 && peg(q, p, pix, w, h)) for (const i of q) { cells.push(i); was.push(raw[i]); }
  }
  // Roots under the ground lie between soil on both sides: they stay with the picture of the ground.
  function buried(pix, i, o) { for (const d of [-1, 1]) { let k = 1; while (k < 6 && pix[(i + d * k) * 4 + 3] === WOOD && ownerOf(i + d * k) === o) k++; const c = pix[(i + d * k) * 4 + 3]; if (k === 6 || c >> 5 !== 1 || c === WOOD) return false; } return true; }
  function read(f) {
    if (owned()) return readOwned(f);
    const { pix, w, h } = f, n = w * h, sp = new Map(), tally = new Map(), raw = new Uint32Array(pix.buffer, pix.byteOffset, n);
    for (let i = 0, a = 3; i < n; i++, a += 4) if (pix[a] === WOOD) { const all = woods(pix, i, raw[i]); if (all) sp.set(i, all); }
    let print = sp.size; for (const i of sp.keys()) print = Math.imul(print, 31) + i | 0; if (print === mark && w === read.w) return; mark = print; read.w = w; for (const all of sp.values()) for (const p of all) tally.set(p, (tally.get(p) || 0) + 1);
    cells = []; was = []; axes = []; used = 0; own = 0; many.clear(); front = []; rear = []; palette = []; version++;
    const groups = [], near = [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1], left = new Set(sp.keys());
    const flood = (s, fits) => { const q = [s]; for (let k = 0; k < q.length; k++) for (const d of near) { const j = q[k] + d; if (fits.has(j) && Math.abs(j % w - q[k] % w) < 2) { fits.delete(j); q.push(j); } } return q; };
    for (let round = 0; round < 3 && left.size; round++) for (const s of [...left]) {      // round after round for trees of several species that touch
      if (!left.has(s)) continue; left.delete(s); const all = flood(s, left); if (all.length < 5) continue;
      // wood of one colour may be of several species: the one that most cells of this piece could be
      const votes = new Map(); for (const i of all) for (const p of sp.get(i)) votes.set(p, (votes.get(p) || 0) + 1); let p = null, most = 0; for (const [q, n] of votes) if (n > most || n === most && tally.get(q) > tally.get(p)) { most = n; p = q; }
      const mine = new Set(), rest = []; for (const i of all) if (sp.get(i).includes(p)) mine.add(i); else rest.push(i);
      for (const i of [...mine]) { if (!mine.has(i)) continue; mine.delete(i); const group = flood(i, mine); if (group.length < 5) continue;
        let deep = 0; for (const j of group) for (let d = 1; d < 9; d++) if (j - d * w >= 0 && pix[(j - d * w) * 4 + 3] === 33) { deep++; break; } if (deep > group.length * 0.3) continue;      // walls of a gallery have the colour of wood
        const own = new Set(group); let edge = 0, walls = 0; for (const j of group) for (const d of [1, -1, -w]) { const k = j + d; if (k < 0 || own.has(k)) continue; edge++; if (pix[k * 4 + 3] >> 5 === 1 && !sp.has(k)) walls++; } if (walls > edge * 0.5) continue;      // so have grains of snow and stone, but they lie among others
        for (const j of group) { cells.push(j); was.push(raw[j]); } groups.push([group, p, Math.max(...group.map(j => j / w | 0))]);
      }
      for (const i of rest) left.add(i);
    }
    const drawn = new Set(); for (const [group, p] of groups.sort((a, b) => b[2] - a[2])) { tree(group, p, pix, w, h, drawn); for (const i of group) drawn.add(i); }      // from the ground up: a loose piece joins the wood below it
  }

  const place = (group, p, pix) => { let slot = palette.findIndex(q => q.p === p); if (slot < 0) { if (palette.length < 32) palette.push({ p, color: [0, 1, 2].map(c => group.reduce((v, i) => v + pix[i * 4 + c], 0) / group.length), bark: barkOf(p) }); slot = palette.length - 1; } return slot; };
  // A small upright stick on the ground.
  function peg(q, p, pix, w, h) {
    const low = Math.max(...q), high = Math.min(...q), x = q.reduce((v, i) => v + i % w, 0) / q.length + 0.5, y = low / w | 0, top = high / w | 0; if (low + w >= w * h || pix[(low + w) * 4 + 3] >> 5 !== 1) return false;
    const lean = Math.sin(low * 1.7) * 0.35, tall = y - top + 1.2; strip([[x, y + 1.6], [x + lean * 0.4, y + 1 - tall * 0.5], [x + lean, y + 1 - tall]], [0.42, 0.34, 0.16], place(q, p, pix), 0.3); return true;
  }
  function tree(group, p, pix, w, h, drawn) {
    const mine = new Map(group.map(i => [i, -1])), near = [w, -w, 1, -1, w + 1, w - 1, 1 - w, -w - 1]; let low = 0, high = h; for (const i of group) { const y = i / w | 0; low = Math.max(low, y); high = Math.min(high, y); }
    // the feet: lowest cells of the wood that stand on something
    let queue = group.filter(i => { const y = i / w | 0; if (mine.has(i + w) || y < low - Math.max(3, (low - high) * 0.3)) return false; const c = i + w < w * h ? pix[(i + w) * 4 + 3] >> 5 : 1; return y > low - 2 || c === 1; });
    // beside a stout trunk the thin feet are stilt roots: they are followed from the trunk down to the mud
    const runs = [], arches = []; for (const i of [...queue].sort((a, b) => a % w - b % w)) { const l = runs[runs.length - 1]; if (l && i % w - l[l.length - 1] % w <= 1 && Math.abs((i / w | 0) - (l[l.length - 1] / w | 0)) < 3) l.push(i); else runs.push([i]); }
    if (runs.length > 1) { const most = Math.max(...runs.map(l => l.length)); if (most > 2) { const main = runs.find(l => l.length === most), X = main.reduce((v, i) => v + i % w, 0) / most, m0 = Math.min(...main.map(i => i % w)) - 1, m1 = Math.max(...main.map(i => i % w)) + 1; queue = main;
      if (owned() && p.shape === "tree" && most < 8) for (const l of runs) {      // a stout trunk has ribs, no stilts
        if (l === main || l.length > 2) continue; let i = l[0]; const fx = i % w, fy = i / w | 0; for (let go = true; go;) { go = false; for (const d of [-w, -w + 1, -w - 1]) if (mine.has(i + d) && Math.abs((i + d) % w - fx) < 7) { i += d; go = true; break; } }
        const ty = i / w | 0, side = fx < X ? -1 : 1, edge = side < 0 ? m0 : m1; if (fy - ty < 2 || side * (fx - edge) < 1) continue;
        arches.push([X, edge, fx, fy, ty]); for (const j of [...mine.keys()]) { const x = j % w; if ((j / w | 0) >= ty - 1 && side * (x - edge) > 0 && side * (x - fx) < 3) mine.delete(j); }
      } } }
    for (const i of queue) mine.set(i, 0); for (let k = 0; k < queue.length; k++) for (const d of near) { const j = queue[k] + d; if (mine.get(j) === -1) { mine.set(j, mine.get(queue[k]) + 1); queue.push(j); } }
    // each step of the way up in connected pieces; a piece hangs on the one below that it touches most
    const nodes = [], of = new Map(), band = i => mine.get(i) / STEP | 0;
    for (const s of queue) {
      if (of.has(s)) continue; const b = band(s), q = [s], node = { b, kids: [], size: 1 }, below = new Map(); of.set(s, node); let sx = 0, sy = 0;
      for (let k = 0; k < q.length; k++) { sx += q[k] % w; sy += q[k] / w | 0; for (const d of near) { const j = q[k] + d, m = mine.get(j); if (m === undefined) continue; if (band(j) === b) { if (!of.has(j)) { of.set(j, node); q.push(j); } } else if (band(j) === b - 1 && of.has(j)) below.set(of.get(j), (below.get(of.get(j)) || 0) + 1); } }
      node.x = sx / q.length + 0.5; node.y = sy / q.length + 0.5; node.n = q.length; node.foot = b === 0;
      let best = null, most = 0; for (const [o, c] of below) if (c > most) { most = c; best = o; } node.up = best; nodes.push(node); if (best) best.kids.push(node);
    }
    for (let k = nodes.length - 1; k >= 0; k--) { const o = nodes[k]; if (o.up) o.up.size += o.size; o.far = Math.max(1, ...o.kids.map(c => c.far + 1)); }
    const slot = place(group, p, pix);
    for (const [X, edge, fx, fy, ty] of arches) { const a = edge + 0.5, b = fx + 0.5, d = b - a, tall = fy - ty; strip([[(X + a) / 2 + 0.25, ty - tall * 0.22], [a + d * 0.3, ty - tall * 0.05], [a + d * 0.68, ty + tall * 0.16], [a + d * 0.92, ty + tall * 0.5], [b, fy + 0.4], [b + d * 0.04, fy + 2.2]], [0.62, 0.56, 0.5, 0.46, 0.44, 0.3], slot, 0); }
    const lines = []; let joint = null, close = 82; if (!queue.some(i => mine.get(i) === 0 && i + w < w * h && pix[(i + w) * 4 + 3] >> 5 === 1 && !drawn.has(i + w))) for (const i of queue) { if (mine.get(i)) break; for (let y = -3; y <= 9; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y < close && drawn.has(i + y * w + x)) { close = x * x + y * y; joint = { x: i % w + x + 0.5, y: (i / w | 0) + y + 0.5, i }; } }
    if (joint) { const a = joint.i % w + 0.5, b = (joint.i / w | 0) + 0.5, l = Math.hypot(joint.x - a, joint.y - b) || 1, u = (joint.x - a) / l, v = (joint.y - b) / l; let k = 0; while (k < 6 && drawn.has((joint.y + v * (k + 1) | 0) * w + (joint.x + u * (k + 1) | 0))) k++; joint.deep = k; joint.x += u * k * 0.7; joint.y += v * k * 0.7; }
    const follow = (node, from) => {
      const line = from ? [from] : []; while (node) { line.push(node); const kids = node.kids.sort((a, b) => b.far * b.n ** 0.5 - a.far * a.n ** 0.5); for (const c of kids.slice(1)) if (c.far > 1) follow(c, node); node = kids[0]; }
      if (line.length > 1) lines.push({ line, root: !from });
    };
    for (const o of nodes) if (!o.up) follow(o, null); if (joint) for (const l of lines) if (l.root) { l.root = false; l.trunk = true; l.line.unshift({ ...joint, n: l.line[0].n, r: Math.max(0.5, l.line[0].n / STEP / 2) }); }
    const under = arches.length ? Math.min(...arches.map(a => a[4])) - 1 : 1e9;
    lines.reverse();      // each trunk before its limbs, which start inside it
    for (const { line, root, trunk } of lines) {
      if (!root && !trunk && line.every(o => o.y > under)) continue;      // the rest of an arch that another plant cuts off
      if (!root && !trunk && line.length < 6 && (p.shape !== "cactus" || line.length < 3)) { const a = line[0], b = line[line.length - 1]; if (Math.hypot(b.x - a.x, b.y - a.y) < 4.5 + (a.r || a.n / STEP / 2)) continue; }      // a lump on the side of a thick bough, not a branch
      const fork = !root && !trunk && line[0].up?.r ? line[0] : null; if (fork) line.unshift({ x: fork.up.x, y: fork.up.y, n: Math.min(fork.n, line[1].n), r: fork.r });      // a limb leaves along the trunk and bends out of it
      let r = line.map(o => Math.max(0.42, o.n / STEP / 2)); r = r.map((v, k) => [r[Math.max(0, k - 1)], v, r[Math.min(r.length - 1, k + 1)]].sort((a, b) => a - b)[1]);
      if (!root) r[0] = Math.min(line[0].r || 9, r[1] * 1.15); if (fork) { const own = Math.max(0.42, line[2].n / STEP / 2); r[1] = Math.min(fork.r, own * 1.12); r[0] = r[1] * 0.8; } if (root && r.length > 3) r[0] = Math.max(r[1], Math.min(r[0], r[1] * 1.3));
      for (let k = fork ? 2 : 1; k < r.length; k++) r[k] = Math.min(r[k], r[k - 1]); for (let t = 0; t < 3; t++) r = r.map((v, k) => k && k < r.length - 1 ? (r[k - 1] + 2 * v + r[k + 1]) / 4 : v);
      let P = line.map(o => [o.x, o.y]); for (let t = 0; t < 4; t++) P = P.map((q, k) => k && k < P.length - 1 ? [(P[k - 1][0] + 2 * q[0] + P[k + 1][0]) / 4, (P[k - 1][1] + 2 * q[1] + P[k + 1][1]) / 4] : q);
      if (p.shape === "cactus") { const all = line.slice(from_(line)).map(o => o.n / STEP / 2).sort((a, b) => a - b), R = Math.max(0.9, all[all.length * 0.3 | 0] || 1); r = r.map((v, k) => R * (1 - 0.10 * (k / r.length) ** 3)); if (fork) r[0] = Math.min(fork.r, R) * 0.8; }      // one thickness from end to end; rows where an arm leaves are wider and do not count
      if (p.shape !== "cactus" && p.shape !== "palm" && (!root && !trunk || group.length < 90 && !stands(P[0], r[0], pix, w, h))) r = r.map((v, k) => v * (1 - 0.72 * (k / (r.length - 1)) ** 1.6));      // a limb runs out to a twig, it is not a peg
      line.forEach((o, k) => { if (!o.r) { o.r = r[k]; o.x = P[k][0]; o.y = P[k][1]; } }); const ends = !root || line.length > 2; if (ends && p.shape !== "cactus") r[r.length - 1] *= 0.55;
      // The foot ends on the ground at its left and at its right separately, as a slope wants it.
      let feet = null, land = null; if (root) {
        const R = r[0] + 0.2, start = P[0][1]; land = x => { x = Math.max(0, Math.min(w - 1, x | 0)); for (let y = Math.max(0, start - 9 | 0); y < Math.min(h, start + 14); y++) { const a = pix[(y * w + x) * 4 + 3]; if (a >> 5 === 1 && a !== WOOD) return y + 0.7; } return low + 1.4; };
        feet = [-1, 1].map(s => Math.max(...[0.1, 0.35, 0.6, 0.9].map(f => land(P[0][0] + s * R * f)))); const most = 1.6 * R + 1.5, mid = land(P[0][0]); feet = feet.map(y => Math.max(mid - most, Math.min(mid + most, y)) + 1.1);      // a little into the soil, where the wood fades
        const top = Math.min(...feet) - 1.2; P[0][1] = (feet[0] + feet[1]) / 2;
        while (P.length > 2 && P[1][1] > top) { P.splice(1, 1); r.splice(1, 1); } if (P[1][1] > top) P[1][1] = top - 0.4;
      }
      if (root || trunk) { if (p.shape === "conifer") axes.push({ p, owner: owned() ? ownerOf(group[0]) : 0, x: P.map(q => q[0]), y: P.map(q => q[1]), top: P[P.length - 1][1], foot: P[0][1] }); }
      const stout = root && r[0] > 2.3 && P.length > 2 && p.shape !== "palm" && p.shape !== "cactus"; if (root && !stout && p.shape !== "cactus" && r[0] > 0.8 && stands(P[0], r[0], pix, w, h)) {
        const under = x => { x |= 0; for (let y = P[0][1] - 5 | 0; y < P[0][1] + 8; y++) { if (x < 0 || x >= w || y < 0 || y >= h) return null; const a = pix[(y * w + x) * 4 + 3]; if (a >> 5 === 1 && a !== WOOD) return y; } return null; }, R = Math.min(r[0], 2.6);
        for (const side of [-1, 1]) for (const o of [0.55, 1]) {      // roots run out from the foot, each down to the ground on its side
          const y = feet[side < 0 ? 0 : 1] - 1.8, x = P[0][0] + side * (r[0] - R), X = x + side * R * (1.3 + o * 1.3), to = under(X), end = to === null ? y + 0.9 : to + 0.6, drop = end - y - 0.9; strip([[x + side * R * 0.35 * o, y - R * 2.1 * o], [x + side * R * 0.9 * o, y - R * 0.7 * o + drop * 0.25], [x + side * R * (1.0 + o * 0.6), y + 0.1 + drop * 0.65], [X, end]], [0.14, R * 0.36, R * 0.28, 0.12], slot, 0);
        }
      }
      const n = P.length - 1, R = r[n]; if (ends && R > 0.7 && n > 0) { const l = Math.hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1]) || 1, u = (P[n][0] - P[n - 1][0]) / l, v = (P[n][1] - P[n - 1][1]) / l; for (const [far, wide] of [[0.5, 0.85], [0.85, 0.55], [1, 0.15]]) { P.push([P[n][0] + u * R * far, P[n][1] + v * R * far]); r.push(R * wide); } }      // a thick end is round
      const inner = fork ? fork.r > r[1] * 1.15 : trunk && line[0].deep >= r[0]; if (!root && !inner) { P.unshift([P[0][0] * 1.2 - P[1][0] * 0.2, P[0][1] * 1.2 - P[1][1] * 0.2]); r.unshift(r[0] * 0.3); }      // no thicker wood covers this end: it is round
      (inner ? behind : strip)(P, r, slot, root && p.shape !== "cactus" ? 0.28 * Math.min(1, 2.2 / r[0]) : 0, feet); if (p.shape === "cactus") { thorns.push(signed([P, r, slot, 0, feet, true])); columns.push([P, r]); }      // its spines, behind all bodies
      if (stout && stands([P[0][0], (feet[0] + feet[1]) / 2 - 1.1], r[0], pix, w, h)) buttress(P[0][0], r[0], land, slot, 1 + seedAt(group[0], w) * 977);
    }
  }

  // Broad ground under a foot: a loose piece of a branch that hangs in a crown has none, and gets no roots.
  function stands([x, y], r, pix, w, h) { const far = Math.ceil(r + 4), Y = Math.min(h - 1, y + 3 | 0); let n = 0; for (let d = -far; d <= far; d++) { const X = (x | 0) + d; if (X < 0 || X >= w || pix[(Y * w + X) * 4 + 3] >> 5 === 1) n++; } return n > far * 1.4; }

  // One line as a ribbon of triangles, through a smooth curve of its points.
  // The foot of a stout trunk: ribs that come down its side and spread, and roots that run out over the ground and sink in.
  function buttress(x, R, land, slot, seed) {
    const any = k => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, big = Math.min(R, 6);
    for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
      const n = k + (side > 0 ? 2 : 0), reach = R + big * (0.9 + k * 0.7 + any(n) * 0.5), even = X => (land(X - 1.6) + 2 * land(X) + land(X + 1.6)) / 4, at = f => { const X = x + side * (R * 0.8 + (reach - R * 0.8) * f); return [X, even(X) - 0.55 + (any(n + f * 9) - 0.5) * 0.5 + f * f * 1.5]; };
      const from = land(x + side * R * 0.8); strip([[x + side * R * 0.30, from - big * (0.36 + 0.12 * k)], [x + side * R * 0.66, from - big * 0.16], at(0.22), at(0.45), at(0.7), at(1)], [0.12, big * 0.13, big * 0.18, big * 0.15, big * 0.10, 0.14], slot, 0);
    }
    for (const [f, tall, out, wide] of [[-0.56, 2.0, -1.30, 0.17], [0.58, 1.8, 1.36, 0.17], [-0.36, 1.7, -0.66, 0.14], [0.30, 1.9, 0.56, 0.15], [-0.02, 1.2, -0.10, 0.12]]) {
      const X = x + out * R, end = land(X) + 0.9, high = end - big * tall * (0.85 + any(f * 50) * 0.3), top = x + f * R * 0.72; strip([[top, high], [top + (X - top) * 0.10, high + (end - high) * 0.35], [top + (X - top) * 0.36, high + (end - high) * 0.70], [X, end]], [0.12, big * wide * 0.75, big * wide * 1.15, big * wide * 1.3], slot, 0);
    }
  }
  // Lines are kept until all are known: a limb lies behind the wood it grows from, which covers its inner end.
  // Twigs that the engine is too coarse for, by space colonization: leaves call, the nearest wood grows towards those that
  // call it, and a leaf that is reached falls silent. The forks come out as in a real crown.
  function twigs(calls, slot) {
    const nodes = []; for (const [P, r] of front.slice(twigs.from)) for (let k = 1; k < P.length; k++) if (r[k] < 2.6) nodes.push({ x: P[k][0], y: P[k][1], r: Math.min(0.34, r[k] * 0.7), up: null, kids: 0 }); if (!nodes.length) return; const old = nodes.length;
    for (let round = 0; round < 22 && calls.length && nodes.length < old + 170; round++) {
      const pull = new Map(); calls = calls.filter(c => { let best = null, near = 196; for (const o of nodes) { const d = (o.x - c[0]) ** 2 + (o.y - c[1]) ** 2; if (d < near) { near = d; best = o; } } if (!best) return round < 6; if (near < 3.2) return false; const v = pull.get(best) || [0, 0], l = Math.sqrt(near); v[0] += (c[0] - best.x) / l; v[1] += (c[1] - best.y) / l; pull.set(best, v); return true; });
      if (!pull.size) break; for (const [o, v] of pull) { const l = Math.hypot(v[0], v[1]) || 1; if (l < 0.05 || o.kids > 2) continue; o.kids++; nodes.push({ x: o.x + v[0] / l * 1.5, y: o.y + v[1] / l * 1.5 - 0.06, r: Math.max(0.13, o.r * 0.94), up: o, kids: 0 }); }
    }
    const done = new Set(); for (let k = nodes.length - 1; k >= old; k--) { let o = nodes[k]; if (done.has(o)) continue; const line = [], r = []; while (o) { line.unshift([o.x, o.y]); r.unshift(o.r); if (done.has(o) || !o.up) break; done.add(o); o = o.up; } if (line.length > 2) { r[r.length - 1] = 0.09; front.unshift(signed([line, r, slot, 0])); } }
  }
  const from_ = line => Math.min(2, line.length - 1);
  const signed = l => { l.own = own; return l; }, strip = (...line) => front.push(signed(line)), behind = (...line) => rear.unshift(signed(line));
  // ---- growth: each line goes from where the wood was shown to where it is now ----
  const guess = new Map(), many = new Map(), CELL = 4; let heads = new Int32Array(0);
  function weave() {
    const all = [...thorns, ...rear, ...front]; thorns = []; front = []; rear = []; const old = tubes, W = Math.ceil(read.w / CELL) + 1; tubes = []; used = 0; still = true;
    // all points of the wood as it is shown at this moment, by their place
    const px = [], py = [], pr = [], who = [], ends = [], next = [], before = new Set(); let rows = 1; for (const o of old) for (const q of o.now) rows = Math.max(rows, q[1] / CELL + 2 | 0);
    if (!sudden) { if (heads.length < W * rows) heads = new Int32Array(W * rows); heads.fill(-1); for (const o of old) { before.add(o.own); o.now.forEach((q, k) => { const i = px.length; px.push(q[0]); py.push(q[1]); pr.push(q[2]); who.push(o.own); ends.push(k === o.now.length - 1); const c = Math.max(0, q[1] / CELL | 0) * W + Math.max(0, Math.min(W - 1, q[0] / CELL | 0)); next.push(heads[c]); heads[c] = i; }); } }
    const seek = (x, y, own) => {      // the nearest place on the old lines of the same plant, not only the nearest point
      let best = -1, d = 100; const X = x / CELL | 0, Y = y / CELL | 0; for (let j = Math.max(0, Y - 2); j <= Y + 2 && j < rows; j++) for (let i = Math.max(0, X - 2); i <= X + 2 && i < W; i++) for (let k = heads[j * W + i]; k >= 0; k = next[k]) { if (who[k] !== own) continue; const e = (px[k] - x) ** 2 + (py[k] - y) ** 2; if (e < d) { d = e; best = k; } }
      if (best < 0) return null; let out = [px[best], py[best], pr[best], Math.sqrt(d)];
      for (const [a, b] of [[best - 1, best], [best, best + 1]]) { if (a < 0 || b >= px.length || ends[a]) continue; const u = px[b] - px[a], v = py[b] - py[a], l = u * u + v * v; if (l < 1e-6) continue; const t = Math.max(0, Math.min(1, ((x - px[a]) * u + (y - py[a]) * v) / l)), gx = px[a] + u * t, gy = py[a] + v * t, e = Math.hypot(gx - x, gy - y); if (e < out[3]) out = [gx, gy, pr[a] + (pr[b] - pr[a]) * t, e]; }
      return out;
    };
    for (const l of all) {
      const [P, r, slot, flare, feet, spines] = l, to = curve(P, r, flare), tube = { slot, feet, spines, own: l.own, to, now: to, at: used, rest: true }, fresh = !sudden && !before.has(l.own) && (many.get(l.own) || 99) < 60 && l.own;
      if (!sudden && (fresh || before.has(l.own))) {
        const from = to.map(q => { if (fresh) return [to[0][0], to[0][1], 0.05]; const o = seek(q[0], q[1], l.own); return !o ? null : o[3] < 0.8 ? o : [o[0], o[1], Math.min(o[2], q[2] * 0.3)]; });
        if (from.every(Boolean) && from.some((o, k) => Math.abs(o[0] - to[k][0]) + Math.abs(o[1] - to[k][1]) + Math.abs(o[2] - to[k][2]) > 0.05)) { tube.now = from.map((o, k) => [o[0], o[1], o[2], to[k][3]]); tube.rest = still = false; }
      }
      tubes.push(tube); used += (to.length - 1) * 6;
    }
    if (data.length < used * FLOATS) data = new Float32Array(used * FLOATS * 1.5 | 0); for (const o of tubes) ribbon(o); sudden = false;
  }
  // Called for every picture: the wood stretches and thickens.
  function stretch() {
    const t = performance.now(), k = 1 - Math.exp(-Math.min(100, t - last) / 620); last = t; if (still) return; still = true;
    for (const o of tubes) { if (o.rest) continue; let far = 0; for (let j = 0; j < o.to.length; j++) { const a = o.now[j], b = o.to[j]; for (let c = 0; c < 3; c++) { const d = b[c] - a[c]; a[c] += d * k; far = Math.max(far, Math.abs(d)); } } if (far < 0.012) { o.now = o.to; o.rest = true; } else still = false; ribbon(o); }
    version++;
  }
  function curve(P, r, flare) {
    const pts = []; let along = 0;
    for (let k = 0; k < P.length - 1; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; for (let q = 0; q < 3 || k === P.length - 2 && q === 3; q++) { const t = q / 3, m = i => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t), o = [m(0), m(1), r[k] + (r[k + 1] - r[k]) * t], l = pts[pts.length - 1]; if (l) along += Math.hypot(o[0] - l[0], o[1] - l[1]); o[2] *= 1 + flare * Math.exp(-along / (r[0] * 1.2)); o.push(along); pts.push(o); } }
    return pts;
  }
  function ribbon({ now: pts, slot, feet, spines, at }) {
    let old = null, to = at * FLOATS; pts.forEach((q, k) => {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, R = Math.max(0.02, q[2]), wide = R + (spines ? 0.55 : 0.2), u = wide / R, tag = slot + (spines ? 0.5 : 0), angle = Math.atan2(ny, nx);
      const L = [q[0] - nx * wide, q[1] - ny * wide, -u, q[3], R, angle, tag], Q = [q[0] + nx * wide, q[1] + ny * wide, u, q[3], R, angle, tag];
      if (feet && !k) { L[1] = feet[0]; Q[1] = feet[1]; }
      if (old) for (const c of [old[0], old[1], L, old[1], Q, L]) { data.set(c, to); to += FLOATS; } old = [L, Q];
    });
  }

  // Fresh wood is looked for now and then, and at once when many of its cells have moved (a tree that falls).
  function step(f, due, first) { let lost = 0; if (!due && cells.length) { const raw = new Uint32Array(f.pix.buffer, f.pix.byteOffset, f.pix.length / 4); for (let k = 0; k < cells.length; k += 5) if (was[k] >>> 29 === 5 ? raw[cells[k]] >>> 29 !== 5 : raw[cells[k]] !== was[k]) lost += 5; due = lost > cells.length * 0.02 + 6; if (due) sudden = true; }      // it falls: nothing of that is growth
    if (first) sudden = true; if (due) { const v = version; read(f); if (version !== v) weave(); sudden = false; if (owned()) { boughs = []; fill = []; } else hang(f); } return due; }
  // The boughs of conifers, row by row: how far they reach from the trunk, and the gaps in them to be closed.
  function hang(f) {
    const { pix, w, h } = f, raw = new Uint32Array(pix.buffer, pix.byteOffset, w * h), leaf = i => raw[i] >>> 29 === 5 && raw[i] >>> 24 !== 191 && needles(pix, i, raw[i]); boughs = []; fill = [];
    for (const a of axes) {
      const rows = []; let bare = 0; for (let y = Math.max(1, a.top - 5 | 0); y < Math.min(h, a.foot); y++) {
        let k = a.y.findIndex(v => v <= y); if (k < 0) k = a.y.length - 1; const x = a.x[k] | 0, side = d => { let far = 0; for (let q = 1; q < 26 && q - far < 5; q++) { const X = x + d * q; if (X < 0 || X >= w) break; if (leaf(y * w + X)) far = q; } return far; };
        const l = side(-1), r = side(1); if (l + r > 1) { rows.push([y, x, x - l, x + r]); bare = 0; } else if (rows.length > 6 && ++bare > 2) break;      // below the crown other plants stand
      }
      rows.forEach((q, n) => { const some = rows.slice(Math.max(0, n - 4), n + 5), m = k => Math.round(some.reduce((v, o) => v + o[k] - o[1], 0) / some.length) + q[1], l = Math.max(0, m(2)), r = Math.min(w - 1, m(3)), o = [q[0], q[1], l, r]; boughs.push(o); let from = 0; for (let k = l; k <= r; k++) { const i = q[0] * w + k; if (leaf(i)) from = i; else if (from || leaf(i + 1)) fill.push(i, from || i + 1); } });
    }
  }
  // Wood with soil on two of its sides leaves soil behind, never the water or the air beyond it.
  function earth(raw, i) { let n = 0, to = 0; for (const d of [-1, 1, read.w]) for (let k = 1; k < 5; k++) { const v = raw[i + d * k] >>> 24; if (v === WOOD) continue; if (v >> 5 === 1) { n++; to = raw[i + d * k]; } break; } return n > 1 ? to : 0; }
  // Roots stay with the ground: there is soil within two cells of them.
  function inSoil(raw, i) { for (let y = -1; y <= 2; y++) for (let x = -2; x <= 2; x++) { const v = raw[i + y * read.w + x] >>> 24; if (v >> 5 === 1 && v !== WOOD) return true; } return false; }
  function hide(all, raw, w) { for (let k = 0; k < cells.length; k++) { const i = cells[k], soft = was[k] >>> 29 === 5; if (soft ? raw[i] >>> 29 !== 5 : raw[i] !== was[k]) continue; let to = earth(raw, i); if (to) { all[i] = to; continue; } for (let q = 0; q < 8; q++) if (raw[i + BESIDE[q]] >>> 29 === 2) { to = raw[i + BESIDE[q]]; break; }
    if (!to && !soft) { let a = 0, b = 0; for (let d = 1; d < 9 && !(a && b); d++) { const l = raw[i - d], r = raw[i + d]; if (l >>> 29 === 5 && l >>> 24 !== 191) a ||= l; if (r >>> 29 === 5 && r >>> 24 !== 191) b ||= r; } if (a && b && seedAt(i, w) < 0.6) to = a; } all[i] = to; }      // inside a crown some leaves are before the wood
    // Wood that has come since the last reading is not shown as cells: the tube will stretch there. What
    // comes in a heap was built, and what has no owner after a while is no tree: both are shown.
    if (known.length !== raw.length) known = new Uint8Array(raw.length); if (knownAt !== cells) { known.fill(0); let l = w, r = 0, t = raw.length, b = 0; for (const i of cells) { known[i] = 1; const x = i % w; if (x < l) l = x; if (x > r) r = x; if (i < t) t = i; if (i > b) b = i; } reach = [Math.max(1, l - 16), Math.min(w - 2, r + 16), Math.max(1, (t / w | 0) - 24), Math.min(raw.length / w - 2, (b / w | 0) + 2)]; knownAt = cells; for (const i of guess.keys()) if (known[i] || raw[i] >>> 24 !== WOOD) guess.delete(i); }
    const fresh = []; for (let y = reach[3]; y >= reach[2]; y--) for (let i = y * w + reach[1], end = y * w + reach[0]; i >= end; i--) if (raw[i] >>> 24 === WOOD && known[i] !== 1 && (known[i + 1] || known[i - 1] || known[i + w] || known[i - w]) && !inSoil(raw, i)) { const c = guess.get(i) || 0; if (!c) fresh.push(i); guess.set(i, c + 1); if (c < (ownerOf(i) ? 90 : 26)) { known[i] = 2; all[i] = 0; } }
    if (fresh.length > 9) for (const i of fresh) { guess.set(i, 999); known[i] = 0; all[i] = raw[i]; }
    for (let k = 0; k < fill.length; k += 2) { const c = raw[fill[k]] >>> 29; if ((c === 0 || c === 1 && all[fill[k]] === 0) && raw[fill[k + 1]] >>> 29 === 5) all[fill[k]] = raw[fill[k + 1]]; } }
  function slide(dx, dy, w, h) {
    const c = [], v = []; cells.forEach((i, k) => { const j = moved(i, w, h, dx, dy); if (j >= 0) { c.push(j); v.push(was[k]); } }); cells = c; was = v; mark = 0; guess.clear();
    const f = []; for (let k = 0; k < fill.length; k += 2) { const a = moved(fill[k], w, h, dx, dy), b = moved(fill[k + 1], w, h, dx, dy); if (a >= 0 && b >= 0) f.push(a, b); } fill = f;
    boughs = boughs.map(o => [o[0] + dy, o[1] + dx, o[2] + dx, o[3] + dx]).filter(o => o[0] >= 0 && o[0] < h && o[2] >= 0 && o[3] < w); for (const a of axes) { a.x = a.x.map(q => q + dx); a.y = a.y.map(q => q + dy); a.top += dy; a.foot += dy; }
    for (let k = 0; k < used * FLOATS; k += FLOATS) { data[k] += dx; data[k + 1] += dy; } for (const o of tubes) { for (const l of o.now === o.to ? [o.to] : [o.to, o.now]) for (const q of l) { q[0] += dx; q[1] += dy; } o.feet = o.feet?.map(y => y + dy); } for (const [P] of columns) for (const p of P) { p[0] += dx; p[1] += dy; } version++;
  }
  // The place on the skin of the nearest column of a cactus, for its flowers: they sit at the tip or on a rib.
  function skin(x, y) {
    let best = null, d = 49; for (const [P, r] of columns) for (let k = 0; k < P.length; k++) { const [a, b] = P[k], e = (a - x) ** 2 + (b - y) ** 2 - (k === P.length - 1 ? 9 : 0); if (e < d) { d = e; best = [a, b, r[k], k === P.length - 1]; } }
    if (!best) return null; const [a, b, r, tip] = best, l = Math.hypot(x - a, y - b) || 1; return tip ? [a, b + 0.1] : [a + (x - a) / l * r * 0.95, b + (y - b) / l * r * 0.95];
  }
  return { step, hide, skin, slide, clear() { if (cells.length) version++; cells = []; was = []; axes = []; boughs = []; fill = []; columns = []; tubes = []; sudden = true; used = 0; mark = 0; }, stretch, get boughs() { return boughs; }, get axes() { return axes; }, get mesh() { return { data, used, palette, version }; } };
}
