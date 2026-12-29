// Slender plants (grass, reeds, crops, flowers, water plants) drawn as smooth blades that sway, instead
// of cells. read(frame) finds them in the picture of the engine now and then: by species where the colours
// tell it, else groups of leaf cells with little inside, standing on soil. strip(frame) gives the picture without those cells to gl.js; crowns
// and bushes stay there and become leaves in the shader. draw() paints under the animals.
import { makeAmbient, gust } from "./ambient.js";
import { rgb, css, dark, pale, blend, litBy, TAU, sin } from "./paint.js";
import { plant, sort, petal, known, flowers, anyFlower, ownerOf, speciesOf } from "./species.js";
import { bloom, spike, ripeSun, trap, harvest, flowerWidth, flowerKind, isGreen, lotus, leafSkin } from "./flowers.js";
import { makeCorals } from "./corals.js";
import { makeTrunks } from "./trunks.js";
import { makeFungi, isFungus } from "./fungi.js";
import { makeFirs } from "./firs.js";
import { makePalms } from "./palms.js";
import { makeWillows } from "./willows.js";
import { makeContacts } from "./contact.js";
import { risen, toward } from "./grow.js";
import { places, moved, carry, origin, seedAt, seedOn } from "./slide.js";

const SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const comes = (z, a, b) => { const v = Math.max(0, Math.min(1, (z - a) / (b - a))); return v * v * (3 - 2 * v); };      // finer detail comes up softly between two nearnesses
const skins = new Map(), skinOf = g => { if (!skins.has(g)) { const p = g.createPattern(leafSkin(), "repeat"); p.setTransform(new DOMMatrix().scale(1 / 240)); skins.set(g, p); } return skins.get(g); };
export function makePlants() {
  let api = null;
  const corals = makeCorals(), trunks = makeTrunks(), firs = makeFirs(), palms = makePalms(), willows = makeWillows(), contacts = makeContacts(), fungi = makeFungi();
  const SLIM = new Set(["grass", "stalk", "kelp", "fern", "pad"]), TUBES = new Set(["sarracenia", "darlingtonia", "heliamphora"]), FLOWER = 191;      // leaf, extra 31
  let blossoms = [], leafy = [], blade_ = new Uint8Array(0), dust = [], litter = [], lastPix = null, who = new Int16Array(0), list = [], turf = [], hide = [], old = new Map(), count = 0, drawn = 0, w = 0, h = 0, out = null;

  // The search for the plants is long. It runs in slices on one frame, with lists of its apart, and what is shown
  // stays the last complete result; only a new world or a new nearness of the camera is read at once.
  const take = () => ({ blossoms, leafy, blade_, dust, litter, who, list, turf, hide }), give = s => { ({ blossoms, leafy, blade_, dust, litter, who, list, turf, hide } = s); };
  let work = null, apart = null, reading = null, until = 0; const late = () => performance.now() > until;
  function begin(f) { reading = f; work = read(f); apart = take(); apart.who = new Int16Array(f.w * f.h); }
  function go(ms) { const shown = take(); give(apart); until = performance.now() + ms; const end = work.next().done; if (end) { work = apart = reading = null; } else { apart = take(); give(shown); } return end; }
  function readNow(f) { work = null; begin(f); while (!go(1e9)); }

  let buds = [];
  function* read(f) {
    buds = blossoms;
    const { pix } = f; if (f.w !== w || f.h !== h) old.clear(); w = f.w; h = f.h;
    const n = w * h, seen = new Uint8Array(n), gone = new Uint8Array(n), kind = i => gone[i] ? 0 : pix[i * 4 + 3] >> 5; dust = []; list = []; hide = []; blossoms = []; leafy = []; dust = []; litter = []; const loose = []; if (who.length !== n) who = new Int16Array(n);
    blade_ = new Uint8Array(n);
    const wetAt = i => { for (const d of [-w, -1, 1, w, -2 * w]) if (i + d >= 0 && i + d < n && kind(i + d) === 2) return true; return false; };
    const soil = i => { for (const d of [w, w - 1, w + 1]) if (i + d < n && !gone[i + d] && pix[(i + d) * 4 + 3] === 33) return true; return false; };
    // earth to stand on: not a branch, not dead matter that lies on leaves
    const firm = i => { const x = i % w; let wide = 0; for (let d = 1; d < 7; d++) { const c = i + d * w < n ? kind(i + d * w) : 1; if (c === 5 || d < 3 && c !== 1 && c !== 6) return false; } for (let d = -9; d <= 9; d++) if (x + d >= 0 && x + d < w && i + 2 * w < n && kind(i + 2 * w + d) === 1) wide++; return wide > 12; };
    // Where something cut loose comes to rest: on the ground, or on the water when it falls from the air.
    const drop = (cells, wet, what = "leaf") => { hide.push(...cells); for (let k = 0; k < cells.length && k < 24; k += 3) put(cells[k], wet, what); };
    // Seeds, petals and dead matter that the leaves hold up would hang in the air among thin blades: they
    // lie on the ground instead, and nothing grows on them.
    const put = (i, wet, what) => { const x = i % w; let y = i / w | 0; for (; y < h - 1; y++) { const c = kind(y * w + x); if (c === 1 || c === 6 || c === 2 && !wet) break; } litter.push({ x: x + 0.5, y, c: [0, 1, 2].map(k => pix[i * 4 + k]), what, seed: seedAt(i, w) }); };
    for (let s = w; s < n - w; s++) {
      if (s % 4096 === 0 && late()) yield;
      if (seen[s] || pix[s * 4 + 3] !== 33 || kind(s + w) !== 5) continue;
      const q = [s]; seen[s] = 1; for (let k = 0; k < q.length && q.length < 500; k++) for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) { const j = q[k] + d; if (j >= 0 && j < n && !seen[j] && kind(j) === 1) { seen[j] = 1; q.push(j); } }
      if (q.length < 500) for (const i of q) if (pix[i * 4 + 3] === 33) { gone[i] = 1; dust.push(i); }
    }
    for (let k = 0; k < dust.length; k += 4) put(dust[k], false, "seed");
    const mush = new Map(); for (let i = 0; i < n; i++) if (pix[i * 4 + 3] >> 5 === 5) { const o = ownerOf(i); if (!o) continue; let is = mush.get(o); if (is === undefined) mush.set(o, is = isFungus(speciesOf(i))); if (is) gone[i] = 1; }      // fungi.js has them
    seen.fill(0); for (let i = 0; i < n; i++) if (i % 4096 === 0 && late()) yield; else if (kind(i) === 5 && pix[i * 4 + 3] !== FLOWER && petal(pix, i)) pix[i * 4 + 3] = FLOWER;
    for (let s = 0; s < n; s++) {
      if (s % 2048 === 0 && late()) yield;
      if (seen[s] || kind(s) !== 5) continue;
      const group = [s]; seen[s] = 1; let inner = 0, held = false;
      for (let k = 0; k < group.length; k++) { const i = group[k], x = i % w; let near = 0; for (let d = 0; d < 8; d++) { const X = x + SIDE[d][0], j = i + SIDE[d][0] + SIDE[d][1] * w; if (X < 0 || X >= w || j < 0 || j >= n) continue; const c = kind(j); if (c === 1 || c === 6) held = true; if (c !== 5) continue; if (d < 4) near++; if (!seen[j]) { seen[j] = 1; group.push(j); } } if (near === 4) inner++; }
      let damp = 0; for (let k = 0; k < group.length; k += 3) if (wetAt(group[k])) damp += 3;
      if (!held && !damp) { drop(group, false); continue; }
      if (known() && sort(pix, w, group, who, damp > group.length * 0.4)) { yield* bySpecies(group, f, firm, kind, loose, wetAt); if (late()) yield; continue; }
      const roots = group.filter(i => i + w < n && soil(i) && firm(i)).map(i => ({ i, x: i % w, y: i / w | 0, cells: [] }));
      if (!roots.length && wetAt(s)) { loose.push(group); continue; }
      if (!roots.length || inner / group.length > 0.30 || group.length > 30 && inner / group.length > 0.22 && roots.length < 3) continue;
      roots.sort((a, b) => a.x - b.x);
      for (const i of group) { const x = i % w, y = i / w | 0; let best = null, d = 1e9; for (const r of roots) { const e = Math.abs(r.x - x) + Math.max(0, y - r.y) * 9; if (e < d) { d = e; best = r; } } best.cells.push([x, y, i]); hide.push(i); }
      for (const r of roots) { shape(r, f); if (late()) yield; }
    }
    // In water a leaf may be bitten through: pieces near each other are one ribbon again, tied to the
    // plant where it is near. Larger pieces get a stem down to the bed, or drift when they are far from it.
    // from the lowest end, always on to the nearest piece
    const chain = cells => { const rest = [...cells], mx = rest.reduce((s, c) => s + c[0], 0) / rest.length, my = rest.reduce((s, c) => s + c[1], 0) / rest.length; let at = rest.reduce((a, b) => Math.hypot(b[0] - mx, b[1] - my) > Math.hypot(a[0] - mx, a[1] - my) ? b : a); cells.length = 0; while (rest.length) { let k = 0, d = 1e9; rest.forEach((c, i) => { const e = Math.hypot(c[0] - at[0], c[1] - at[1]); if (e < d) { d = e; k = i; } }); at = rest.splice(k, 1)[0]; cells.push(at); } };
    const near2 = (a, b) => { let best = null, d = 8; for (const p of a) for (const q of b) { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; best = q; } } return best; };
    const strands = [];
    for (const q of loose) {
      if (late()) yield;
      hide.push(...q); const cells = q.map(i => [i % w, i / w | 0, i]);
      if (q.length < 14 && q.sp?.shape !== "pad") { let s = { cells }; for (let k = strands.length - 1; k >= 0; k--) if (near2(strands[k].cells, s.cells)) { s = { cells: strands[k].cells.concat(s.cells) }; strands.splice(k, 1); } strands.push(s); continue; }
      let low = q[0]; for (const i of q) if (i > low) low = i; const x = low % w, y = low / w | 0;
      let bed = y + 1; while (bed < h - 1 && kind(bed * w + x) !== 1 && kind(bed * w + x) !== 6) bed++;
      shape({ i: low, x, y: bed - 1, cells, sp: q.sp?.shape === "pad" ? q.sp : null, free: true }, f);
    }
    for (let k = 0; k < strands.length; k++) { if (late()) yield;      // a wide gap in the chain: these are two leaves
      const { cells } = strands[k]; chain(cells); const cut = cells.findIndex((c, i) => i && Math.hypot(c[0] - cells[i - 1][0], c[1] - cells[i - 1][1]) > 4.5); if (cut > 0) strands.push({ cells: cells.splice(cut) });
      let tie = null, d = 1e9; for (const p of list) if (p.wet && Math.abs(p.x - cells[0][0]) < 40) { const q = near2(cells, p.cells); if (q) { const e = near2([q], cells), l = Math.hypot(q[0] - e[0], q[1] - e[1]); if (l < d) { d = l; tie = q; } } }
      if (tie && Math.hypot(tie[0] - cells[0][0], tie[1] - cells[0][1]) > Math.hypot(tie[0] - cells[cells.length - 1][0], tie[1] - cells[cells.length - 1][1])) cells.reverse();
      if (!tie) { drop(cells.map(c => c[2]), true); continue; }      // of no plant: it lies on the bed
      const way = (tie ? [tie] : []).concat(cells), line = []; for (const c of way) { const l = line[line.length - 1]; if (!l || Math.hypot(l[0] - c[0], l[1] - c[1]) >= 2.4) line.push([c[0], c[1]]); else if (c === way[way.length - 1]) line[line.length - 1] = [c[0], c[1]]; }
      const [a] = cells, c = [0, 1, 2].map(k => cells.reduce((v, q) => v + pix[q[2] * 4 + k], 0) / cells.length), xs = way.map(q => q[0]);
      list.push({ id: a[2], x: a[0] + 0.5, y: a[1] + 1, tall: 1 + Math.max(...way.map(q => q[1])) - Math.min(...way.map(q => q[1])), pads: [], lean: 0, wide: Math.max(...xs) - Math.min(...xs), color: c, wet: true, tied: !!tie, line, seed: seedAt(a[2], w), cells: [], leaves: [], flowers: [], many: cells.length });
    }
    // The edge of living soil in the open is grassy: near plants, not in water, not on sand or rock.
    if (late()) yield; turf = []; const alive = new Uint8Array(w); for (let i = 0; i < n; i++) if (kind(i) === 5 && (kind(Math.max(0, i - w)) !== 2)) alive[i % w] = 1;
    for (let x = 0; x < w; x++) {
      let near = 0; for (let d = -14; d <= 14; d++) near += alive[x + d] || 0; if (!near) continue;
      for (let y = 1, open = false; y < h; y++) { const i = y * w + x, c = kind(i); if (c === 0 || c === 3 || c === 5) { open = true; continue; } if (c !== 1) break; const a = pix[i * 4], b = pix[i * 4 + 1], q = pix[i * 4 + 2]; if (open && y + 6 < h && firm(i - w) && pix[i * 4 + 3] === 33 && a > q * 1.18 && a * 0.35 + b * 0.5 + q * 0.15 < 118) { turf.push([x, y, Math.min(1, near / 12)]); break; } break; }
    }
    const later = count > 40 && old.size, now = performance.now(), hold = new Map(); if (later) for (const o of old.values()) { const k = Math.round(o.x / 4); if (!hold.has(k)) hold.set(k, []); hold.get(k).push(o); }
    // The same plant by its cell, else one of its kind that stood within two cells: its lowest cell may have changed.
    const same = p => { if (old.has(p.id)) return old.get(p.id); let best = null, d = 2.6; for (let k = -1; k < 2; k++) for (const o of hold.get(Math.round(p.x / 4) + k) || []) { const e = Math.hypot(o.x - p.x, o.y - p.y); if (o.sp === p.sp && e < d) { d = e; best = o; } } return best; };
    const keep = new Map(); for (const p of list) { const o = same(p); p.now = o ? o.now : later && p.tall < 9 ? 0.2 : p.tall; p.to = p.lean; if (o) { p.lean = o.lean; p.seed = o.seed; }
      for (const l of p.leaves) { const b = o?.leaves.find(b => b[2] === l[2] && Math.abs(b[1] - l[1]) < 1.6 && !b.used); if (b) { b.used = true; l[3] = b[3]; l[4] = b[0]; l[5] = b[1]; } else { l[3] = o || later ? now : 0; l[4] = l[0]; l[5] = l[1]; } }
      for (const q of p.flowers) { const b = o?.flowers.length === 1 && p.flowers.length === 1 ? o.flowers[0] : o?.flowers.find(b => Math.hypot(b.x - q.x, b.y - q.y) < 3.2) || buds.find(b => b.sp === p.sp && Math.hypot(b.x - q.x, b.y - q.y) < 7); q.born = b ? b.born : o || later ? now : 0; }
      p.limp = o ? o.limp : 0; if (o) { p.squash = o.squash; p.aside = o.aside; p.shove = o.shove; p.blades = o.blades; p.half = o.half; for (const a of p.pads) { const b = o.pads.find(b => Math.abs(b[0] - a[0]) < 1.5); if (b) { a[2] = b[2]; a[3] = b[3]; } } }      // how it is bent now is not forgotten: it would jump up and sink again at each reading
      p.thirst = thirst(p); keep.set(p.id, p); } const before = [...old.values()].flatMap(p => p.flowers.map(q => ({ sp: p.sp, x: q.x, y: q.y, born: q.born, form: "" }))); old = keep;
    for (const b of blossoms) { const o = buds.find(o => o.sp === b.sp && Math.hypot(o.x - b.x, o.y - b.y) < (b.sp && SLIM.has(b.sp.shape) ? 7 : 2.4)) || before.find(o => o.sp === b.sp && Math.hypot(o.x - b.x, o.y - b.y) < 7); b.born = !o ? count > 40 ? now : 0 : o.form === b.form ? o.born : now - 900; }      // a fruit begins as big as the flower was
  }
  // Plants that grew into each other are told apart by species: slender ones become blades, the others
  // keep their crown and get flowers and fruit upon it.
  function* bySpecies(group, f, firm, kind, loose, wetAt) {
    const { pix } = f, parts = new Map(), n = w * h, near = [1, -1, w, -w, w + 1, w - 1, -w - 1, 1 - w], bunches = [];
    const open = new Set(group.filter(i => pix[i * 4 + 3] === FLOWER));
    for (const s of open) { if (late()) yield;      // each flower whole: its species is one around it that has this colour, or the nearest
      const q = [s], tally = new Map(); open.delete(s); for (let k = 0; k < q.length; k++) for (const d of near) if (open.has(q[k] + d) && q.length < 48 && Math.abs(pix[q[k] * 4] - pix[(q[k] + d) * 4]) + Math.abs(pix[q[k] * 4 + 2] - pix[(q[k] + d) * 4 + 2]) < 110) { open.delete(q[k] + d); q.push(q[k] + d); }
      const c = [0, 1, 2].map(k => q.reduce((v, i) => v + pix[i * 4 + k], 0) / q.length), first = [0, 1, 2].map(k => pix[s * 4 + k]);
      for (let r = 1; r < 5; r++) for (const i of q) for (const d of near) { const s = who[i + d * r]; if (s >= 0 && kind(i + d * r) === 5) tally.set(s, (tally.get(s) || 0) + 1 / r); }
      const red = first[0] > 140 && first[1] < 130 && Math.abs(first[1] - first[2]) < 28 && first[0] > first[1] * 1.5; if (red && ![...tally.keys()].some(s => plant(s).group === "carnivora" || flowers(plant(s), first))) for (const i of group) if (who[i] >= 0 && plant(who[i]).group === "carnivora" && Math.abs(i % w - s % w) < 9 && Math.abs((i / w | 0) - (s / w | 0)) < 12) { tally.set(who[i], 1); break; }
      let best = -1, most = 0; for (const [s, v] of tally) { const m = v * (flowers(plant(s), first) || red && plant(s).group === "carnivora" ? 20 : 1); if (m > most) { most = m; best = s; } }
      const xs = q.map(i => i % w), ys = q.map(i => i / w | 0), b = { s: best, cells: q, c, first, n: q.length, l: Math.min(...xs), r: Math.max(...xs), hi: Math.min(...ys), lo: Math.max(...ys) }; b.x = (b.l + b.r) / 2; b.y = (b.hi + b.lo) / 2;
      bunches.push(b);
    }
    // the seeds and the dry petals of a sunflower belong to its head, whatever else has their colour
    for (const a of bunches) if (a.s >= 0 && flowerKind(plant(a.s)) === "sun") for (const b of bunches) if (b.s !== a.s && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 6 && b.first[0] > b.first[2] * 1.4 && !isGreen(b.first) && (b.s < 0 || !flowers(plant(b.s), b.first))) b.s = a.s;
    for (const i of group) { const s = who[i]; if (s >= 0 && (SLIM.has(plant(s).shape) || TUBES.has(plant(s).key)) && pix[i * 4 + 3] !== FLOWER) { if (!parts.has(s)) parts.set(s, []); parts.get(s).push(i); } }
    for (const [s, all] of parts) {
      if (late()) yield;
      // Each plant stands on roots of its own. A neighbour of the same species whose foot has just lost its ground must not
      // hang its leaves on this one: they would be drawn as one blade from here to there, coming and going with the foot.
      const sp = plant(s), each = new Map(), roots = []; for (const i of all) { const o = ownerOf(i); if (!each.has(o)) each.set(o, []); each.get(o).push(i); }
      for (const cells of each.values()) {
        if (late()) yield;
        const foot = cells.filter(i => i + w < n && firm(i)).map(i => [i % w, i / w | 0, i]).sort((a, b) => a[0] - b[0]), own = [];
        if (!foot.length && cells.some(wetAt)) { loose.push(Object.assign(cells, { sp })); continue; }
        for (const [x, y, i] of foot) { const q = own[own.length - 1]; if (q && x - q.x1 <= 1 && x - q.x0 < (sp.shape === "grass" ? 4 : 2)) { q.x1 = x; q.y = Math.max(q.y, y); } else own.push({ i, x0: x, x1: x, y, cells: [], sp }); }
        if (sp.shape !== "grass") {      // a leaf that touches the ground beside the stem is no root
          const mine = new Set(cells), run = q => { let i = q.i, k = 0; while (mine.has(i)) { i -= w; k++; } return k; }; for (const q of own) q.run = run(q);
          for (let k = own.length - 1; k >= 0; k--) if (own.some((o, j) => j !== k && Math.abs(o.x0 - own[k].x0) < 5 && (o.run > own[k].run || o.run === own[k].run && j < k))) own.splice(k, 1);
        }
        const wide = sp.shape === "grass" ? 4 : 7, fits = (q, x, y) => Math.abs((q.x0 + q.x1) / 2 - x) <= wide + Math.max(0, q.y - y) * 0.8;
        let left = cells; while (left.length) {      // what is too far from every root has a foot of its own: its lowest cell
          left = left.filter(i => !own.some(q => fits(q, i % w, i / w | 0))); if (!left.length) break;
          const i = left.reduce((a, b) => b > a ? b : a); own.push({ i, x0: i % w, x1: i % w, y: i / w | 0, cells: [], sp });
        }
        for (const q of own) { q.x = q.x0 + q.x1 >> 1; q.girth = q.x1 - q.x0 + 1; }
        for (const i of cells) { const x = i % w, y = i / w | 0; let best = null, d = 1e9; for (const q of own) { const e = Math.abs(q.x - x) + Math.max(0, y - q.y) * 9 + (fits(q, x, y) ? 0 : 1e4); if (e < d) { d = e; best = q; } } hide.push(i); blade_[i] = 1; best.cells.push([x, y, i]); }
        roots.push(...own);
      }
      if (!roots.length) continue;
      const owner = (x, y) => { let best = null, d = 1e9; for (const q of roots) { const e = Math.abs(q.x - x) + Math.max(0, y - q.y) * 9; if (e < d) { d = e; best = q; } } return best; };
      for (const b of bunches) if (b.s === s && !b.own) { const o = owner(b.x, b.lo); if (Math.abs(o.x - b.x) > (sp.shape === "pad" ? 16 : sp.shape === "grass" ? 1.2 + (o.y - b.y) * 0.16 : 3 + (o.y - b.y) * 0.25)) continue; b.own = true; hide.push(...b.cells); (o.flowers ||= []).push(b); }
      for (const q of roots) if (q.cells.length > 1 || q.flowers || roots.length < 3) { shape(q, f); if (late()) yield; }
    }
    for (const b of bunches) if (!b.own) { crownFlower(b, pix, kind, bunches); if (late()) yield; }
  }
  // Flowers, fruit and traps of a crown: each hangs from the nearest leaf or branch by a stalk of its own,
  // and the crown closes over its cells. Without anything near it, it has fallen and lies on the ground.
  function crownFlower(b, pix, kind, bunches) {
    const sp = b.s >= 0 ? plant(b.s) : null, c = b.first, trapped = sp?.group === "carnivora", ripe = !trapped && !!sp && !flowers(sp, c) && !isGreen(c) && Math.max(...c) - Math.min(...c) > 60 && (c[0] > c[2] * 1.5 || !anyFlower(c));
    const sun = flowerKind(sp) === "sun"; if (sun && bunches.some(o => o !== b && o.s === b.s && (o.n > b.n || o.own) && Math.hypot(o.x - b.x, o.y - b.y) < 7)) { leafy.push(...b.cells.flatMap(i => [i, 0])); return; }      // one head for each stalk
    const wide = trapped ? 2.2 : ripe ? 2.4 : flowerWidth(sp), most = trapped || ripe ? 1 : Math.max(1, Math.min(3, Math.round(b.n / (wide * wide)))), spots = [];
    for (const i of b.cells) { const x = i % w + 0.5, y = (i / w | 0) + 0.5; if (spots.length < most && spots.every(q => Math.hypot(q.x - x, q.y - y) > wide * 0.8)) spots.push({ x, y, i }); }
    if (most === 1) { spots[0].x = b.x + 0.5; spots[0].y = b.y + 0.5; }
    for (const q of spots) {
      let best = null, d = 7, thin = false; const X = q.x | 0, Y = q.y | 0;
      for (let y = Math.max(0, Y - 6); y <= Math.min(h - 1, Y + 6); y++) for (let x = Math.max(0, X - 6); x <= Math.min(w - 1, X + 6); x++) { const j = y * w + x, k = kind(j); if (!(k === 5 && pix[j * 4 + 3] !== FLOWER) && k !== 1) continue; if (blade_[j]) { thin = true; continue; } const e = Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) + (ripe ? y > q.y : y < q.y) * 1.2 + (k === 1) * 1.5 + (k === 5 && who[j] !== b.s) * 0.8; if (e < d) { d = e; best = [x + 0.5, y + 0.5]; } }
      if (!best && thin && !trapped) { let y = Y; while (y < h - 1 && kind(y * w + X) !== 1) y++; best = [q.x + (seedAt(q.i, w) - 0.5) * 2, y + 0.4]; }      // among blades: a stem of its own from the ground
      if (!best) { let y = Y; while (y < h - 1 && ![1, 2, 6].includes(kind(y * w + X))) y++; litter.push({ x: q.x, y, c: b.c, what: ripe ? "fruit" : trapped ? "leaf" : "flower", sp, seed: seedAt(q.i, w) }); continue; }
      if (sp?.shape === "cactus") { const l = Math.hypot(q.x - best[0], q.y - best[1]) || 1; q.x = best[0] + (q.x - best[0]) / l * 0.9; q.y = best[1] + (q.y - best[1]) / l * 0.9; }      // it sits on the skin, without a stalk
      else { const l = Math.hypot(q.x - best[0], q.y - best[1]), most = ripe ? 9 : thin && l > 3 ? 99 : wide * 0.30 + 0.45; if (l > most) { q.x = best[0] + (q.x - best[0]) / l * most; q.y = best[1] + (q.y - best[1]) / l * most; } }      // close to its leaf: the stalk is short
      blossoms.push({ x: q.x, y: q.y, i: q.i, c: b.c, sp, n: b.n, form: trapped ? sp.shape : ripe ? sun ? "sun" : "ripe" : "", from: best, seed: seedAt(q.i, w) });
    }
    for (const i of b.cells) { let from = 0; for (const d of [1, -1, w, -w, w + 1, w - 1, -w - 1, 1 - w]) if (kind(i + d) === 5 && pix[(i + d) * 4 + 3] !== FLOWER) { from = i + d; break; } leafy.push(i, from); }
  }
  const green = c => c[1] >= c[0] * 0.92 && c[1] > c[2] * 1.05;
  function shape(r, f) {
    const c = i => [f.pix[i * 4], f.pix[i * 4 + 1], f.pix[i * 4 + 2]], leaves = [], bloom = []; let sum = [0, 0, 0], n = 0, top = r.y, tip = r.x;
    for (const [x, y, i] of r.cells) { const q = c(i); if (f.pix[i * 4 + 3] !== FLOWER) { sum = sum.map((v, k) => v + q[k]); n++; } else bloom.push([x, y, q]); if (y < top) { top = y; tip = x; } }
    const wetHere = r.free || [1, 2, 3, 5, 7].some(u => { const y = r.y - u; if (y < 0) return false; for (let d = 1; d < 7; d++) for (const x of [r.x - d, r.x + d]) { const k = x < 0 || x >= w ? 1 : f.pix[(y * w + x) * 4 + 3] >> 5; if (k === 2) return true; } return false; });
    const dryTop = r.sp && r.sp.shape !== "pad" && (r.sp.group !== "agua" || r.sp.shape === "stalk");      // it stands in the water and reaches out
    if (wetHere && !r.sp) { sum = [0, 0, 0]; n = r.cells.length; for (const [, , i] of r.cells) sum = sum.map((v, k) => v + c(i)[k]); bloom.length = 0; }
    let tall = r.y - top + 1.6; const color = n ? sum.map(v => v / n) : [96, 140, 60], wet = wetHere && !dryTop, seed = seedAt(r.i, w);
    // (no flower opens under water)
    // where leaves reach out from the stem
    if (tall > 7 && !wet) for (let y = r.y - 1; y > top; y -= 3) for (const side of [-1, 1]) { let far = null, d = 1.4; for (const [x, b] of r.cells) { if (b > y || b <= y - 3) continue; const e = (x - (r.x + (tip - r.x) * (r.y - b) / tall)) * side; if (e > d && Math.abs(x - r.x) < 3 + tall * 0.3) { d = e; far = [x, b]; } } if (far) leaves.push([far[0] - r.x, r.y - far[1], side]); }
    const flowers = r.flowers || []; for (const b of bloom) { const near = flowers.find(q => Math.abs(q.x - b[0]) < 3 && Math.abs(q.y - b[1]) < 5); if (near) { near.n++; near.x += (b[0] - near.x) / near.n; near.y += (b[1] - near.y) / near.n; near.hi = Math.min(near.hi, b[1]); near.lo = Math.max(near.lo, b[1]); near.l = Math.min(near.l, b[0]); near.r = Math.max(near.r, b[0]); } else flowers.push({ x: b[0], y: b[1], hi: b[1], lo: b[1], l: b[0], r: b[0], n: 1, c: b[2] }); if (near && isGreen(near.c)) near.c = b[2]; }
    const reach = flowerWidth(r.sp) * 0.7; for (let k = flowers.length - 1; k > 0; k--) { const a = flowers[k], b = flowers.slice(0, k).find(b => Math.hypot(a.x - b.x, a.y - b.y) < (flowerKind(r.sp) === "sun" ? 99 : reach)); if (!b) continue; b.x = (b.x * b.n + a.x * a.n) / (a.n + b.n); b.y = (b.y * b.n + a.y * a.n) / (a.n + b.n); if (a.n > b.n) b.c = a.c; b.n += a.n; b.hi = Math.min(a.hi, b.hi); b.lo = Math.max(a.lo, b.lo); b.l = Math.min(a.l, b.l); b.r = Math.max(a.r, b.r); flowers.splice(k, 1); }
    if (r.sp?.shape === "pad") {      // its leaves lie in the row that has most of its cells
      const rows = new Map(); for (const [, y] of r.cells) rows.set(y, (rows.get(y) || 0) + 1); let most = 0; for (const [y, n] of rows) if (n > most || n === most && y < top) { most = n; top = y; } tall = r.y - top + 1.3;
    } else for (const q of flowers) if (q.hi < top) { tall += top - q.hi; top = q.hi; tip = q.x; } const most = wet ? tall * 0.9 : tall * 0.3; tip = r.x + Math.max(-most, Math.min(most, tip - r.x));
    const pads = []; if (r.sp?.shape === "pad") { const row = [...new Set(r.cells.filter(q => Math.abs(q[1] - top) < 2).map(q => q[0]))].sort((a, b) => a - b); for (const x of row) { const o = pads[pads.length - 1]; if (o && x - o[1] < 2 && x - o[0] < 9) o[1] = x; else pads.push([x, x]); } }
    const wide = Math.max(...r.cells.map(q => q[0])) - Math.min(...r.cells.map(q => q[0]));
    list.push({ sp: r.sp, pads: pads.map(q => [(q[0] + q[1]) / 2 - r.x, (q[1] - q[0]) / 2 + 0.8]), girth: r.girth || 1, id: r.i, x: r.x + 0.5, y: r.y + 1.3, tall, lean: tip - r.x, free: r.free, stem: wet && (!green(color) || r.free), cells: r.cells.map(q => [q[0], q[1]]), wide, color, wet, seed, leaves, flowers: flowers.map(q => ({ ...q, dx: q.x - r.x, up: r.y - q.y + 0.5 })), many: r.cells.length });
  }
  const ASIDE = [-1, 1, -2, 2, -3, 3, -4, 4, -6, 6];
  let hour = 0.5, readAt = 0, dry = [];
  // Want of water, 0..1: a thirsty stem hangs over, and it rises again when it has drunk.
  const thirst = p => { let v = 0; if (dry.length && !p.wet) for (const [x, y, much] of dry) if (Math.abs(x + 0.5 - p.x) < 4 && Math.abs(y - p.y) < 5) v = Math.max(v, much / 100); return v; };
  const ambient = makeAmbient();
  function strip(f, on) {
    hour = f.info?.time ?? hour; if (f.info?.wilt) { dry = f.info.wilt; for (const p of list) p.thirst = thirst(p); }
    lastPix = f.pix; if (!on) { work = null; trunks.clear(); corals.read({ pix: [], w: 0, h: 0 }); fungi.read({ pix: [], w: 0, h: 0 }); list = []; turf = []; air = []; blossoms = []; leafy = []; dust = []; litter = []; surface = new Float32Array(0); return f.pix; }
    if ((f.info?.tick ?? 0) < tick) { near = null; w = 0; count = 0; trunks.clear(); } tick = f.info?.tick ?? 0;      // another world
    if (f.w !== w || f.h !== h || !near) {
      near = true; readNow(f); readAt = count + 10;
    } else if (work) { if (go(2)) readAt = count + 10; } else if (count >= readAt) begin(f);
    count++;
    palms.hear(f); if (count % 10 === 1) corals.read(f); if (count % 10 === 6 || count === 1) fungi.read(f); if (trunks.step(f, count % 24 === 3 || count < 3)) { firs.read(f, trunks.axes); palms.read(f); willows.read(f); }
    if (!out || out.length !== f.pix.length) out = new Uint8Array(f.pix.length); out.set(f.pix);
    const all = new Uint32Array(out.buffer), raw = new Uint32Array(f.pix.buffer, f.pix.byteOffset, f.pix.length / 4);
    for (const cells of [hide, fungi.hide]) for (const i of cells) { if (raw[i] >>> 29 !== 5) continue; let to = 0; for (let k = 0; k < 10; k++) { const v = raw[i + ASIDE[k]] || 0; if (v >>> 29 === 2) { to = v; break; } }
      if (!to) { let a = 0, b = 0; for (let d = 1; d < 6; d++) { if (!a && raw[i - d] >>> 29 === 1) a = raw[i - d]; if (!b && raw[i + d] >>> 29 === 1) b = raw[i + d]; } if (a && b) to = a; } all[i] = to; }      // a stem in front of a wall leaves the wall
    for (const i of dust) if (raw[i] >>> 29 === 1) all[i] = raw[i - 1] >>> 29 === 2 ? raw[i - 1] : raw[i + 1] >>> 29 === 2 ? raw[i + 1] : 0;
    for (let k = 0; k < leafy.length; k += 2) { const i = leafy[k], v = raw[leafy[k + 1]]; if (raw[i] >>> 29 === 5) all[i] = leafy[k + 1] && v >>> 29 === 5 ? v : 0; }
    corals.strip(all, raw); firs.strip(all, raw); palms.strip(all, raw); willows.strip(all, raw); trunks.hide(all, raw, w); bubbles(all, raw); level(all); ambient.push(f, out, surface, drops); contacts.push(f, out, surface, ambient.landed);
    return out;
  }

  // The window has slid: what is known of the plants moves with it, and the search begins again for the new land.
  function slide(dx, dy) {
    ambient.slide(dx, dy); contacts.slide(dx, dy); if (!w || !near) return; corals.slide(dx, dy); fungi.slide(dx, dy); trunks.slide(dx, dy, w, h); firs.slide(dx, dy, h); palms.slide(dx, dy, h); willows.slide(dx, dy, h);
    if (eye) eye = [eye[0] + dx, eye[1] + dy, eye[2] + dx, eye[3] + dy]; work = apart = reading = null; readAt = count; const at = i => moved(i, w, h, dx, dy), kept = new Map();
    for (const p of list) { p.id = at(p.id); p.x += dx; p.y += dy; for (const c of p.cells) { c[0] += dx; c[1] += dy; } for (const c of p.line || []) { c[0] += dx; c[1] += dy; } for (const q of p.flowers) { q.x += dx; q.y += dy; q.hi += dy; q.lo += dy; q.l += dx; q.r += dx; } if (p.id >= 0) kept.set(p.id, p); }
    list = list.filter(p => p.id >= 0); old = kept; for (const b of blossoms) { b.x += dx; b.y += dy; b.i = at(b.i); b.from = [b.from[0] + dx, b.from[1] + dy]; } blossoms = blossoms.filter(b => b.i >= 0); carry(litter, dx, dy); carry(air, dx, dy);
    hide = places(hide, w, h, dx, dy); dust = places(dust, w, h, dx, dy); turf = turf.map(([x, y, thick]) => [x + dx, y + dy, thick]).filter(q => q[0] >= 0 && q[0] < w); trace = trace.map(([x, y]) => [x + dx, y + dy]);
    const l = []; for (let k = 0; k < leafy.length; k += 2) { const a = at(leafy[k]); if (a >= 0) l.push(a, leafy[k + 1] ? Math.max(0, at(leafy[k + 1])) : 0); } leafy = l;
    const far = line.slice(); for (let x = 0; x < w; x++) { const v = x - dx < 0 || x - dx >= w ? -99 : far[x - dx]; line[x] = v < 0 || v + dy < 0 ? -99 : v + dy; } drops.length = 0; lastPix = null; dry = [];
  }

  // Small pockets of gas inside a liquid become round bubbles for draw(); the liquid closes over their cells.
  const drops = []; let eye = null;      // eye: left, top, right, bottom of the view
  let air = [], trace = [], near = null, tick = 0;
  const free = (all, i) => { const k = all[i] >>> 29; return k === 0 || k === 3; };
  function bubbles(all, raw) {
    // Only what is in view is looked at; now and then all, to know whether it rains.
    drops.length = 0; drops.all = !eye || count % 16 === 5; const found = [], [x0, y0, x1, y1] = drops.all ? [0, 0, w, h] : eye, l = Math.max(2, x0 - 24 | 0), r = Math.min(w - 2, x1 + 24 | 0), low = Math.min(h - 3, y1 + 24 | 0);
    // Most cells are air or earth far from any water: they cost one look. before: class of the cell to the left
    for (let y = Math.max(3, y0 - 24 | 0); y < low; y++) for (let i = y * w + l, n = y * w + r, wet = -9, before = 1; i < n && found.length < 600; i++) {      // wet: the last cell of liquid passed
      const v = all[i], c = v >>> 29, open = before === 0 || before === 3; before = c;
      if (c !== 2 && i - wet > 2 && (c !== 1 || !open)) continue;
      if (c === 1 && open && v >>> 25 === 16 && (v & 255) > 160 && (v >>> 16 & 255) > 160 && drops.length < 900 && free(all, i + 1) && free(all, i + w) && free(all, i - w) && free(all, i + 2 * w)) { drops.push(i % w + 0.5, (i / w | 0) + 0.5, v); all[i] = before = 0; continue; }      // a lone grain of snow in the air is a flake
      if (c === 2) {      // a drop alone in the air is drawn as a streak by ambient.js
        if (wet !== i - 1 && all[i + 1] >>> 29 !== 2 && drops.length < 900 && free(all, i - w) && free(all, i + w)) { drops.push(i % w + 0.5, (i / w | 0) + 0.5, v); all[i] = before = 0; continue; }
        wet = i; continue;
      }
      if (i - wet > 2) continue; const own = raw[i] >>> 29; if (own !== 0 && own !== 3) continue;
      const up = all[i - w] >>> 29 === 2 || all[i - 2 * w] >>> 29 === 2 || all[i - 3 * w] >>> 29 === 2; if (!up || !(all[i + 1] >>> 29 === 2 || all[i + 2] >>> 29 === 2)) continue;
      found.push([i % w + 0.5, (i / w | 0) + 0.5]); all[i] = all[wet]; wet = i; before = 2;
    }
    // The engine lets a bubble cross the water in a few ticks. Each one is shown at the pace the eye
    // expects: it starts where the gas was first seen and rises by itself (drawAir) up to the surface.
    const still = trace; trace = [];
    for (const [x, y] of found) { const k = still.findIndex(o => Math.abs(o[0] - x) < 4 && y - o[1] < 3 && o[1] - y < 45); if (k >= 0) still.splice(k, 1); else if (air.length < 260) { const e = Math.abs(sin(x * 91.7 + y * 47.3 + count)); air.push({ x, y, r: 0.25 + 0.35 * e * e, seed: e * 40, age: 0 }); } trace.push([x, y]); }
  }
  // The open surface of water moves by whole cells: all water that is joined gets one smooth line, also behind
  // stems, pads and floating things. Steps of a cell are left out, real waves stay, and changes come softly.
  // For the shader, in surface: [row where the cells are laid flat, difference to the line] of each column.
  let surface = new Float32Array(0), line = new Float32Array(0);
  function level(all) {
    if (surface.length !== w * 2) { surface = new Float32Array(w * 2); line = new Float32Array(w).fill(-99); }
    const top = new Float32Array(w).fill(-1), kind = i => all[i] >>> 29, LIQ = i => kind(i) === 2, loose = i => { const c = kind(i); return c === 0 || c === 3; };
    // First under what is in view: in a cave there is a roof over the water. Of several pools one above the other the one
    // of the last picture is kept, else the lowest that is seen. Then from the sky down.
    const y0 = Math.max(1, (eye ? eye[1] : 0) - 6 | 0), y1 = Math.min(h - 3, (eye ? eye[3] : 0) + 6 | 0);
    for (let x = 0; x < w; x++) {
      surface[x * 2] = -99; surface[x * 2 + 1] = 0; let best = -1, near = 1e9; const old = line[x];
      for (let y = y0, i = y0 * w + x, over = kind(i - w); y < y1; y++, i += w) { const c = all[i] >>> 29; if (c === 2 && (over === 0 || over === 3) && all[i + w] >>> 29 === 2 && all[i + 2 * w] >>> 29 === 2) { const d = old > 0 ? Math.abs(y - old) : h - y; if (d < near) { near = d; best = y; } } over = c; }
      if (best >= 0) { top[x] = best; continue; }
      const from = old > 16 && kind((old - 14 | 0) * w + x) === 0 ? old - 14 | 0 : 1;      // begins near the line of the last picture
      for (let y = from; y < h - 2; y++) { const i = y * w + x, c = kind(i); if (c === 2) { if (LIQ(i + w) && LIQ(i + 2 * w)) { top[x] = y; break; } } else if (c !== 0 && c !== 3 && c !== 5) break; }
    }
    // something stands or floats in the water: the line goes on behind it when there is water beneath
    for (let x = 1, from = -1; x < w; x++) {
      if (top[x] >= 0) { from = x; continue; } if (from < 0 || x - from > 1) continue; let b = x; while (b < w && top[b] < 0 && b - from < 30) b++;
      const thin = b - from < 6;      // a root or a stem from the top to the bed: the same water stands on both sides
      if (b >= w || top[b] < 0 || Math.abs(top[b] - top[from]) > (thin ? 8 : 3)) continue;
      let wet = true; for (let k = x; k < b && wet && !thin; k++) { wet = false; for (let y = Math.round(top[from]); y < Math.min(h, top[from] + 14); y++) if (LIQ(y * w + k)) { wet = true; break; } }
      if (wet) for (let k = x; k < b; k++) top[k] = top[from] + (top[b] - top[from]) * (k - from) / (b - from);
    }
    for (let a = 0; a < w; a++) {
      if (top[a] < 0) { line[a] = -99; continue; }
      let b = a; while (b < w && (b === a || top[b] >= 0 && Math.abs(top[b] - top[b - 1]) < 9)) b++;
      if (b - a < 6) { line.fill(-99, a, b); a = b - 1; continue; }
      // Each place takes the mean height of the water round it, twice, so a front that runs through is a slope and no
      // wall; and it goes there slowly, the slower the nearer it is, so that rain and single cells do not shake it.
      let s = top.subarray(a, b); const n = b - a, R = Math.min(14, n >> 2); for (let q = 0; q < 2; q++) { const add = new Float64Array(n + 1), out = new Float32Array(n); for (let k = 0; k < n; k++) add[k + 1] = add[k] + s[k]; for (let k = 0; k < n; k++) { const r = Math.min(R, k, n - 1 - k); out[k] = (add[k + r + 1] - add[k - r]) / (2 * r + 1); } s = out; }
      for (let k = a; k < b; k++) { const v = s[k - a], d = v - line[k], far = Math.abs(d); line[k] = line[k] < 0 || far > 12 ? v : line[k] + d * (0.02 + 0.08 * Math.min(1, far / 2)); }
      // The cells are laid flat to a row near the line; one row serves as far as it can.
      let base = Math.round(line[a]);
      for (let x = a; x < b; x++) {
        if (Math.abs(line[x] - base) > 1.2) base = Math.round(line[x]);
        const t = Math.round(top[x]); let fill = 0; for (let y = t + 1; y < Math.min(h, t + 14) && !fill; y++) if (LIQ(y * w + x)) fill = all[y * w + x]; surface[x * 2] = base; surface[x * 2 + 1] = line[x] - base; if (!fill) continue;
        for (let y = base; y < Math.max(t, base + 3); y++) if (loose(y * w + x) || y < t && kind(y * w + x) !== 5 && kind(y * w + x) !== 1) all[y * w + x] = fill; for (let y = Math.min(t, base - 3); y < base; y++) if (LIQ(y * w + x)) all[y * w + x] = 0;
      }
      a = b - 1;
    }
    join(top);
  }
  // Two stretches of water that touch meet at one height: round each joint the line is made smooth again, so that
  // no step is seen there. -50 marks water that is shown as it is; then the second number is its top row.
  function join(top) {
    const y = new Float32Array(w), near = new Uint8Array(w); let any = false;
    for (let x = 0; x < w; x++) y[x] = top[x] < 0 ? NaN : surface[x * 2] > 0 ? surface[x * 2] + surface[x * 2 + 1] : top[x];
    for (let x = 0; x < w - 1; x++) { const d = Math.abs(y[x + 1] - y[x]); if (d > 0.35 && d < 8) { any = true; const n = 5 + d * 3 | 0; for (let k = Math.max(0, x - n); k <= Math.min(w - 1, x + n + 1); k++) if (surface[k * 2] > 0) near[k] = 1; } }
    for (let q = 0; any && q < 40; q++) for (let s = 0; s < 2; s++) for (let x = s; x < w; x += 2) { if (!near[x]) continue; const l = x && Math.abs(y[x - 1] - y[x]) < 8 ? y[x - 1] : y[x], r = x < w - 1 && Math.abs(y[x + 1] - y[x]) < 8 ? y[x + 1] : y[x]; y[x] = (l + r + y[x] * 0.5) / 2.5; }
    for (let x = 0; x < w; x++) if (near[x]) surface[x * 2 + 1] = y[x] - surface[x * 2]; else if (top[x] >= 0 && surface[x * 2] <= 0) { surface[x * 2] = -50; surface[x * 2 + 1] = top[x]; }
  }
  function drawAir(g, cam, z, left, right, top, bottom, t, light, still) {
    const ms = still ? 0 : Math.min(60, (t - drawn) * 1000); drawn = t;
    const wet = b => { const x = b.x | 0, y = b.y - b.r | 0; return x >= 0 && x < w && y > 0 && y < h && out && [2, 5].includes(out[(y * w + x) * 4 + 3] >> 5); };
    air = air.filter(wet);
    for (const b of air) {
      b.y -= ms * (0.009 + b.r * 0.022) * Math.min(1, b.age + 0.3); b.age = Math.min(1, b.age + ms / 200); if (b.x < left - 1 || b.x > right + 1 || b.y < top - 1 || b.y > bottom + 1) continue;
      const w1 = sin(t * 9 + b.seed), x = b.x + sin(b.y * 0.55 + b.seed * 3) * 0.45, y = b.y, rx = b.r * b.age * (1 + w1 * 0.09), ry = b.r * b.age * (1 - w1 * 0.09), l = light(x, y, true), k = Math.min(1, 0.35 + (l[0] + l[1] + l[2]) / 3 * 0.7);
      const m = g.getTransform(), dots = m.a * rx; if (dots < 2.4) {      // few large dots make no ring: a small square with a bright corner
        const s = Math.max(1, Math.round(dots * 1.7)), px = Math.round(m.a * x + m.e - s / 2), py = Math.round(m.d * y + m.f - s / 2); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(150,214,226,${0.75 * k})`; if (s > 2) { g.fillRect(px + 1, py, s - 2, s); g.fillRect(px, py + 1, s, s - 2); } else g.fillRect(px, py, s, s); if (s > 1) { g.fillStyle = `rgba(236,252,253,${k})`; g.fillRect(px + (s > 2 ? 1 : 0), py + (s > 2 ? 1 : 0), 1, 1); } g.setTransform(m); continue;
      }
      if (b.r * z < 1.4) { g.fillStyle = `rgba(214,244,246,${0.6 * k})`; g.beginPath(); g.arc(x, y, b.r, 0, TAU); g.fill(); continue; }
      const f = g.createRadialGradient(x - rx * 0.2, y - ry * 0.25, 0, x, y, rx); f.addColorStop(0, `rgba(220,248,250,${0.10 * k})`); f.addColorStop(0.68, `rgba(190,236,240,${0.16 * k})`); f.addColorStop(0.9, `rgba(232,252,252,${0.72 * k})`); f.addColorStop(1, `rgba(232,252,252,${0.25 * k})`);
      g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = `rgba(255,255,255,${0.95 * k})`; g.beginPath(); g.ellipse(x - rx * 0.36, y - ry * 0.42, rx * 0.22, ry * 0.15, -0.6, 0, TAU); g.fill(); g.fillStyle = `rgba(255,255,255,${0.4 * k})`; g.beginPath(); g.arc(x + rx * 0.38, y + ry * 0.42, rx * 0.10, 0, TAU); g.fill();
    }
  }

  // A stem of the water with pairs of small leaves, closer and brighter at the tip.
  function stalk(g, p, l, tone, t, z, day) {
    const top = Math.min(...p.cells.map(c => c[1])), high = p.y - top, sway = u => (sin(t * 0.8 + p.seed * 40 + u * 2.2) * 0.07) * u * u * l + (p.free ? sin(t * 0.5 + p.seed * 9) * 0.5 : 0);
    const n = Math.max(1, Math.min(4, Math.round(p.cells.length / (l * 1.7)))), red = p.color[0] > p.color[1];
    for (let k = 0; k < n; k++) {
      const long = l * (k ? 0.92 - k * 0.14 : 1), lean = p.lean + (k ? (k % 2 ? -1 : 1) * (0.8 + p.wide * 0.16) * k * 0.7 : 0), at = u => [p.x + lean * u * u + sway(u) + sin(u * 5 + k) * 0.18, p.y - long * u];
      g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(...at(i / 10)); g.strokeStyle = tone[0]; g.lineWidth = 0.26; g.stroke();
      let u = 0.10; const old = red ? blend(p.color, [92, 120, 52], 0.55) : dark(p.color, 0.25), young = red ? blend(p.color, [214, 44, 40], 0.35) : pale(p.color, 0.18);
      for (let row = 0; u < 1; row++, u += (1.35 - u * 0.75) / Math.max(p.free ? 2.4 : 6, long)) {
        const [x, y] = at(u), a = (0.62 + 0.75 * sin(Math.PI * Math.min(1, u * 0.86 + 0.1))) * (row % 2 ? 1 : 0.72);
        for (const side of [-1, 1]) { const up = 0.10 + u * 0.75, X = x + side * a * 1.25, Y = y - a * up, c = blend(old, young, u); g.fillStyle = day(side < 0 ? c : dark(c, 0.22)); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + side * a * 0.55, y - a * (up + 0.52), X, Y); g.quadraticCurveTo(x + side * a * 0.75, y + a * 0.22, x, y); g.fill(); if (z > 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.strokeStyle = `rgba(255,240,210,${0.22 * comes(z, 6, 14)})`; g.lineWidth = 0.05; g.stroke(); } }
      }
      const [x, y] = at(1); for (const d of [-0.5, 0, 0.5]) { g.fillStyle = day(young); g.beginPath(); g.ellipse(x + d * 0.5, y - 0.35, 0.17, 0.52, d, 0, TAU); g.fill(); }
    }
  }

  // A leaf along the cells it is made of, thick at the start and thin at the tip.
  function ribbon(g, p, tone, t, z) {
    let P = p.line; if (P.length === 1) P = [[P[0][0] - 0.9, P[0][1] + 0.5], P[0], [P[0][0] + 0.9, P[0][1] - 0.4]];
    const n = P.length, q = P.map(([x, y], k) => [x + 0.5 + sin(t * 0.9 + p.seed * 40 + k * 0.5) * 0.10 * (p.tied ? k : 3), y + 0.5]), A = [], B = [];
    for (let k = 0; k < n; k++) { const a = q[Math.max(0, k - 1)], b = q[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = k / (n - 1), wide = 0.42 * (p.tied ? (1 - u) ** 0.6 : sin(Math.PI * Math.min(0.98, u * 0.9 + 0.06))) + 0.03, nx = (b[1] - a[1]) / l * wide, ny = -(b[0] - a[0]) / l * wide; A.push([q[k][0] + nx, q[k][1] + ny]); B.unshift([q[k][0] - nx, q[k][1] - ny]); }
    const curve = C => { for (let k = 1; k < C.length - 1; k++) g.quadraticCurveTo(C[k][0], C[k][1], (C[k][0] + C[k + 1][0]) / 2, (C[k][1] + C[k + 1][1]) / 2); g.lineTo(...C[C.length - 1]); };
    g.fillStyle = tone[1]; g.beginPath(); g.moveTo(...A[0]); curve(A); g.lineTo(...B[0]); curve(B); g.fill();
    if (z > 5) { g.beginPath(); g.moveTo(...q[0]); curve(q); g.strokeStyle = `rgba(225,245,185,${0.2 * comes(z, 5, 12)})`; g.lineWidth = 0.09; g.stroke(); }
  }

  // Water lilies and lotus open in the morning and close in the evening.
  const openAt = h => { const s = v => Math.max(0, Math.min(1, v)); return s((h - 0.23) * 12) * s((0.80 - h) * 12); };

  // Round leaves that float at the ends of thin stems, and their flowers above the water.
  function lily(g, p, l, tone, tone2, t, z, seen) {
    const lie = x => { const X = x | 0, s = surface[X * 2] > 0 ? surface[X * 2] + surface[X * 2 + 1] : -99, y = p.y - l; return s > 0 && s - y < 6 && y - s < 30 ? s - 0.05 : y; }, y = p.y - l, bob = x => sin(t * 1.1 + (p.x + x) * 0.3) * 0.12; g.strokeStyle = tone[0]; g.lineWidth = 0.2; g.beginPath();
    for (const [dx] of p.pads) { g.moveTo(p.x, p.y); g.bezierCurveTo(p.x + sin(t * 0.7 + p.seed * 9) * 0.5, p.y - l * 0.5, p.x + dx * 0.6, y + l * 0.4, p.x + dx, lie(p.x + dx) + bob(dx)); } g.stroke();
    for (const [k, [dx, r]] of p.pads.entries()) { const x = p.x + dx, Y = lie(x) + bob(dx), h = Math.min(0.75, 0.28 + r * 0.09), cut = k % 2 ? 0.45 : 2.5, o = p.pads[k]; let dip = 0, turn = 0;      // it sinks under a weight, more on the side where that lies
      const Q = api.press; for (let q = 0; q < Q.length; q += 4) if (Math.abs(Q[q] - x) < r + Q[q + 2] * 0.5 && Math.abs(Q[q + 1] - Y) < 4) { dip = Math.max(dip, Q[q + 3] * 1.1); turn += Math.max(-1, Math.min(1, (Q[q] - x) / r)) * Q[q + 3] * 0.34; }
      o[2] = (o[2] || 0) + (dip - (o[2] || 0)) * 0.08; o[3] = (o[3] || 0) + (Math.max(-0.4, Math.min(0.4, turn)) - (o[3] || 0)) * 0.08; g.save(); g.translate(x, Y + o[2]); g.rotate(o[3]); g.translate(-x, -Y); g.fillStyle = tone[0]; g.beginPath(); g.ellipse(x, Y + 0.2, r, h, 0, 0, TAU); g.fill(); g.fillStyle = k % 2 ? tone2[1] : tone[1]; g.beginPath(); g.moveTo(x, Y); g.ellipse(x, Y, r, h, 0, cut, cut + TAU - 0.3); g.closePath(); g.fill(); { g.save(); g.globalAlpha = comes(z, 4, 12); g.strokeStyle = tone[2]; g.lineWidth = 0.05; g.beginPath(); for (let i = 0; i < 9; i++) { const a = cut + 0.3 + i * 0.66; g.moveTo(x, Y); g.lineTo(x + Math.cos(a) * r * 0.9, Y + sin(a) * h * 0.9); } g.stroke(); g.restore(); } g.restore(); }
    const rings = comes(z, 4, 10); if (rings > 0) for (const [k, [dx, r]] of p.pads.entries()) { const v = (t * 0.22 + p.seed + k * 0.37) % 1, x = p.x + dx, Y = lie(x); g.strokeStyle = `rgba(226,248,248,${rings * 0.40 * (1 - v) * v * 4})`; g.lineWidth = 0.09; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * (r + v * 2.6), Y + 0.12); g.quadraticCurveTo(x + s * (r + v * 2.6 + 0.6), Y + 0.34, x + s * (r + v * 2.6 + 1.3), Y + 0.12); g.stroke(); } }      // small rings run from the leaves
    for (const q of p.flowers) {      // each on a short thick stalk of the nearest leaf
      let near = p.pads[0]; for (const o of p.pads) if (Math.abs(o[0] - q.dx) < Math.abs(near[0] - q.dx)) near = o;
      const dx = near[0] + Math.max(-near[1] * 0.6, Math.min(near[1] * 0.6, q.dx - near[0])), x = p.x + dx, Y = lie(p.x + near[0]) + bob(near[0]), s = flowerWidth(p.sp) / 2, own = p.sp?.c2 && !isGreen(rgb(p.sp.c2)) ? rgb(p.sp.c2) : q.c, bud = isGreen(own), up = 0.6 + (seedOn(q.x)) * 1.1, tilt = ((q.x * 0.61) % 1 - 0.5) * 0.5;
      g.strokeStyle = tone[1]; g.lineWidth = 0.42; g.beginPath(); g.moveTo(x, Y); g.quadraticCurveTo(x, Y - up * 0.6, x + tilt, Y - up - 0.2); g.stroke();
      g.save(); g.translate(x + tilt, Y - up - (bud ? 0.5 : s * 0.5)); if (bud) bloom(g, "cup", seen(blend(q.c, [236, 150, 180], 0.25)), 0.95, 0.3, tilt * 0.4); else { g.translate(0, s * 0.5); lotus(g, seen(own), Math.min(4.6, Math.max(s, near[1] * 0.95)), openAt(hour), tilt * 0.25, z); } g.restore();
    }
  }

  // The lower half in shade, the midrib with side veins, and the skin of a broad leaf that starts at x,y.
  function leafNear(g, x, y, mx, my, w, X, Y, side, z) {
    g.save(); const all = g.globalAlpha = comes(z, 5, 14);
    const path = low => { g.beginPath(); g.moveTo(x, y); if (low) g.quadraticCurveTo(mx, my, X + side * 0.7, Y + 0.4); else g.quadraticCurveTo(mx, my - w, X + side * 0.7, Y + 0.4); g.quadraticCurveTo(mx, my + w, x, y + 0.3); }; path(true); g.fillStyle = "rgba(8,30,16,.20)"; g.fill();
    g.strokeStyle = "rgba(228,246,190,.34)"; g.lineWidth = 0.08; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, X, Y + 0.4); g.stroke(); g.globalAlpha = all * comes(z, 11, 26);
    g.lineWidth = 0.035; g.beginPath(); for (let k = 1; k < 9; k++) { const u = k / 9.5, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u, px = x * a + mx * b + X * c, py = y * a + my * b + (Y + 0.4) * c, r = w * b * 0.86, f = side * r * 0.9; g.moveTo(px, py); g.quadraticCurveTo(px + f * 0.3, py - r * 0.6, px + f, py - r); g.moveTo(px, py); g.quadraticCurveTo(px + f * 0.3, py + r * 0.6, px + f, py + r); } g.stroke();
    if (z > 40) { path(false); g.globalAlpha = 0.5 * comes(z, 40, 110); g.fillStyle = skinOf(g); g.fill(); } g.restore();
  }
  // What a leaf or stem shows from near: fibres along it, then its skin of cells with stomata, dew at dawn.
  function near_(g, P, Q, at, half, l, z, seed) {
    const fade = comes(half * z, 5, 16), rib = [-0.62, -0.3, 0.3, 0.62], N = 10; g.lineWidth = half * 0.07;
    for (const o of rib) { g.strokeStyle = `rgba(20,50,14,${0.20 * fade})`; g.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, [X, Y] = at(u); g.lineTo(X + o * half * (1 - u) ** 0.55 * 1.15, Y); } g.stroke(); }
    if (z > 40) { g.save(); g.globalAlpha = 0.5 * comes(z, 40, 110); g.fillStyle = skinOf(g); g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); for (const q of Q) g.lineTo(q[0], q[1]); g.fill(); g.restore(); }
    dew(g, at, half, l, z, seed);
  }
  function dew(g, at, half, l, z, seed) {
    const much = Math.max(0, 1 - Math.abs(hour - 0.27) / 0.07); if (much <= 0 || z < 10) return; g.save(); g.globalAlpha = comes(z, 10, 20);
    for (let k = 0; k < Math.min(9, l * 0.7); k++) { const e = Math.abs(sin(seed * 9.1 + k * 7.7) * 437.5) % 1, u = 0.25 + 0.72 * e, [x, y] = at(u), r = (0.05 + 0.10 * (e * 7 % 1)) * much, X = x + (k % 2 ? 1 : -1) * half * (1 - u) ** 0.55 * 0.5; g.fillStyle = "rgba(214,238,240,.42)"; g.beginPath(); g.ellipse(X, y, r, r * 1.15, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(X - r * 0.35, y - r * 0.4, r * 0.24, 0, TAU); g.fill(); g.fillStyle = "rgba(255,240,200,.5)"; g.beginPath(); g.ellipse(X + r * 0.2, y + r * 0.55, r * 0.5, r * 0.22, -0.4, 0, TAU); g.fill(); } g.restore();
  }

  // One blade: root, length, how far its tip leans, half width, colours from the root to the tip.
  function blade(g, x, y, l, lean, half, c, sway, z) {
    const N = l < 3 ? 6 : 10, P = [], Q = [], at = t => [x + lean * t * t + sway(t), y - l * t * (1 - 0.10 * Math.abs(lean) / (l + 1) * t)];
    for (let i = 0; i <= N; i++) { const t = i / N, [a, b] = at(t), a2 = at(Math.min(1, t + 0.03))[0], w = half * (1 - t) ** 0.55 * (0.75 + 0.5 * Math.min(1, t * 4)) + 0.02; P.push(a - w, b - (a2 - a) * 0.6); Q.unshift([a + w, b + (a2 - a) * 0.6]); }
    const f = g.createLinearGradient(0, y, 0, y - l); f.addColorStop(0, c[0]); f.addColorStop(0.5, c[1]); f.addColorStop(1, c[2]); g.fillStyle = f;
    g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); for (const q of Q) g.lineTo(q[0], q[1]); g.fill();
    const far = comes(half * z, 1.6, 4); if (far > 0) { g.beginPath(); for (let i = 0; i <= N; i += 1) g.lineTo(...at(i / N * 0.96)); g.strokeStyle = `rgba(225,245,185,${0.24 * far})`; g.lineWidth = half * 0.20; g.stroke(); }
    if (half * z > 2) near_(g, P, Q, at, half, l, z, x);
  }
  // A pitcher plant of the bog: trumpets of different age that rise from one root, each with a red lip and a lid.
  function trumpets(g, p, l, day, move, z) {
    const n = Math.max(4, Math.min(8, 3 + p.girth + Math.round(Math.sqrt(p.many) * 0.5))), order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const k of order) {
      const e = Math.abs(sin((p.seed * 53 + k) * 12.99) * 43758.5) % 1, u = n > 1 ? k / (n - 1) * 2 - 1 : 0, long = l * (0.55 + 0.45 * e) * (1 - Math.abs(u) * 0.25), lean = u * long * 0.42 + move(k, 0.6)(1), R = Math.min(1.05, 0.34 + long * 0.055), x = p.x + u * 0.5, X = x + lean, Y = p.y - long, mx = x + lean * 0.25, my = p.y - long * 0.55, skin = blend([126, 164, 74], [168, 70, 58], 0.15 + e * 0.45);
      const f = g.createLinearGradient(X - R, 0, X + R, 0); f.addColorStop(0, day(dark(skin, 0.38))); f.addColorStop(0.38, day(pale(skin, 0.22))); f.addColorStop(1, day(dark(skin, 0.46))); g.fillStyle = f;
      g.beginPath(); g.moveTo(x - 0.14, p.y); g.quadraticCurveTo(mx - 0.18, my, X - R, Y); g.lineTo(X + R, Y); g.quadraticCurveTo(mx + 0.30, my, x + 0.14, p.y); g.fill();
      if (z > 5) { g.save(); g.globalAlpha = comes(z, 5, 13); g.strokeStyle = day([150, 44, 48]); g.lineWidth = 0.05; for (const o of [-0.55, -0.1, 0.4]) { g.beginPath(); g.moveTo(X + o * R, Y + 0.1); g.quadraticCurveTo(X + o * R * 0.7, Y + long * 0.16, mx + o * 0.2 + (X - mx) * 0.4, Y + long * 0.34); g.stroke(); } g.restore(); }
      g.fillStyle = day([58, 20, 26]); g.beginPath(); g.ellipse(X, Y, R, R * 0.3, 0, 0, TAU); g.fill(); g.strokeStyle = day([206, 92, 78]); g.lineWidth = 0.15; g.stroke();
      const s = u < 0 ? -1 : 1; g.fillStyle = day(blend(skin, [196, 70, 62], 0.45)); g.beginPath(); g.moveTo(X + s * R * 0.9, Y); g.bezierCurveTo(X + s * R * 1.5, Y - R * 1.7, X - s * R * 0.7, Y - R * 1.9, X - s * R * 0.75, Y - R * 0.85); g.quadraticCurveTo(X, Y - R * 0.75, X + s * R * 0.55, Y - 0.05); g.fill();
    }
  }
  // A clump of grass: many thin blades of different height that bend outwards, in three tones.
  function clump(g, p, l, tone, tone2, t, wind, z) {
    const to = Math.min(60, 12 + p.girth * 5 + Math.round(Math.sqrt(p.many || 0) * 2.2)), broad = p.girth / 2 + 0.35 + Math.min(1.2, p.now * 0.06); if (!(Math.abs(p.blades - to) < 6)) p.blades = to; p.half = p.half ? p.half + (broad - p.half) * 0.03 : broad; const n = p.blades, half = p.half;      // as many blades from far as from near, and as wide: all in cells of the world
    const veins = comes(z, 24, 80), ribs = [];
    for (let layer = 0; layer < 3; layer++) {
      const f = g.createLinearGradient(0, p.y, 0, p.y - l), c = layer === 1 ? tone2 : tone, soft = Math.min(0.3, 0.55 / l); f.addColorStop(0, css(dark(p.color, 0.62), 0)); f.addColorStop(soft, c[0]); f.addColorStop(0.6, layer ? c[1] : c[0]); f.addColorStop(1, layer === 2 ? c[2] : c[1]); g.fillStyle = f; g.beginPath();
      for (let k = layer; k < n; k += 3) {
        const e = Math.abs(sin((p.seed * 97 + k) * 12.9898) * 43758.5) % 1, d = Math.abs(sin((p.seed * 31 + k) * 78.233) * 12543.1) % 1, u = k / (n - 1) * 2 - 1, long = l * (0.42 + e * 0.62) * (1 - Math.abs(u) * 0.22), x = p.x + u * half, w = (0.085 + l * 0.0055) * (0.75 + d * 0.6);
        const s = (u * 0.30 + (d - 0.5) * 0.42) * long + (sin(t * 1.3 + (p.x + origin.x) * 0.12 + k * 0.4) * 0.05 + sin(t * 3.1 + k + p.seed * 50) * 0.012 + wind * 0.07) * long, X = x + s, Y = p.y - long * (1 - Math.abs(s) / long * 0.22), mx = x + s * 0.22, my = p.y - long * 0.58;
        g.moveTo(x - w, p.y); g.quadraticCurveTo(mx - w, my, X, Y); g.quadraticCurveTo(mx + w, my, x + w, p.y); if (veins > 0 && layer) ribs.push(x, 0, mx, my, X, Y, w);
      }
      g.fill();
    }
    if (veins > 0) for (const [o, ink, much] of [[0, "20,40,10", 0.34], [0.42, "240,250,200", 0.20], [-0.42, "20,40,10", 0.16], [-0.68, "240,250,200", 0.14]]) { g.strokeStyle = `rgba(${ink},${much * veins})`; g.lineWidth = 0.014; g.beginPath(); for (let k = 0; k < ribs.length; k += 7) { const w = ribs[k + 6] * o; g.moveTo(ribs[k] + w, p.y - 0.4); g.quadraticCurveTo(ribs[k + 2] + w, ribs[k + 3], ribs[k + 4], ribs[k + 5]); } g.stroke(); }
  }

  // The short grass at the edge of living soil: each blade starts broad and ends in a point, in three rows from dark to pale.
  const ROWS = [["#22400f", "#365c1e", 1.5, 0], ["#35601d", "#5c8f34", 1.25, 1], ["#4b7a28", "#93bd55", 0.95, 2]];
  function lawn(g, z, left, right, t, light, breeze) {
    const veins = comes(z, 14, 34);
    for (const [low, tip, long, row] of ROWS) {
      let ribs = null, base = 0; const done = () => { if (ribs === null) return; g.fill(); if (veins > 0) { const s = g.createLinearGradient(0, base + 0.3, 0, base - 0.5); s.addColorStop(0, "rgba(232,248,190,0)"); s.addColorStop(1, `rgba(232,248,190,${0.30 * veins})`); g.strokeStyle = s; g.lineWidth = 0.028; g.beginPath(); for (let k = 0; k < ribs.length; k += 6) { g.moveTo(ribs[k], ribs[k + 1]); g.quadraticCurveTo(ribs[k + 2], ribs[k + 3], ribs[k + 4], ribs[k + 5]); } g.stroke(); } };
      for (let k = 0; k < turf.length; k++) {
        const [x, y, thick] = turf[k]; if (x < left - 3 || x > right + 3) continue; const wind = breeze + (t ? gust(x, t, breeze) : 0);
        if (k % 8 === 0 || !ribs || Math.abs(y - base) > 0.5) { done(); base = y; const l = light(x, y - 2, false), c = g.createLinearGradient(0, y + 0.75, 0, y - long * 1.1), root = litBy(l, low); c.addColorStop(0, css(root, 0)); c.addColorStop(0.32, css(root));      // the foot goes into the soil without an edge
          c.addColorStop(1, css(litBy(l, tip))); g.fillStyle = c; g.beginPath(); ribs = []; }
        for (let b = 0; b < 4; b++) {
          const r = (Math.sin(((x + origin.x) * 4 + b) * 12.9 + row * 78.2) * 43758.5) % 1, e = Math.abs(r), d = e * 7.3 % 1, a = x + (b + e) / 4, l = long * (0.40 + e * 0.95) * thick, s = ((d - 0.5) * 1.5 + sin(t * 1.4 + (x + origin.x) * 0.12 + b) * 0.12 + wind * 0.08) * l, w = 0.065 + 0.05 * d, foot = y + 0.75, X = a + s, Y = y - l * (1 - Math.abs(s) / (l + 0.5) * 0.3) + 0.2, mx = a + s * 0.25, my = y - l * 0.55;
          g.moveTo(a - w, foot); g.quadraticCurveTo(mx - w * 1.15, my, X, Y); g.quadraticCurveTo(mx + w * 1.15, my, a + w, foot); if (veins > 0) ribs.push(a, foot, mx, my, a + s * 0.9, Y + (my - Y) * 0.16);
        }
      }
      done();
    }
  }
  // Thousands of blades are dear: they have a layer of their own, painted in every second picture while the
  // camera rests. Bubbles go straight to the canvas.
  const layer = document.createElement("canvas"), own = layer.getContext("2d"); let seenAt = "", turns = 0, shownLayer = null;
  function draw(g, cam, W, H, ratio, t, light, wind, still) {
    const at = [cam.x, cam.y, cam.z, g.canvas.width, g.canvas.height].join(), many = list.length + turf.length / 4 + blossoms.length / 2 + corals.size * 3 + fungi.size * 2 + (firs.size + palms.size + willows.size) * 4 > 60;
    shownLayer = many ? layer : null; eye = [cam.x - W / 2 / cam.z, cam.y - H / 2 / cam.z, cam.x + W / 2 / cam.z, cam.y + H / 2 / cam.z];
    if (!many) paintAll(g, cam, W, H, ratio, t, light, wind, still);
    else {
      if (at !== seenAt || turns++ % 2 === 0) { seenAt = at; if (layer.width !== g.canvas.width || layer.height !== g.canvas.height) { layer.width = g.canvas.width; layer.height = g.canvas.height; } else { own.setTransform(1, 0, 0, 1, 0, 0); own.clearRect(0, 0, layer.width, layer.height); } paintAll(own, cam, W, H, ratio, t, light, wind, still); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0);
    }
    const z = cam.z; g.setTransform(ratio * z, 0, 0, ratio * z, ratio * (W / 2 - cam.x * z), ratio * (H / 2 - cam.y * z));
    drawAir(g, cam, z, cam.x - W / 2 / z, cam.x + W / 2 / z, cam.y - H / 2 / z, cam.y + H / 2 / z, t, light, still); contacts.draw(g, z, light);
    ambient.draw(g, { left: cam.x - W / 2 / z, right: cam.x + W / 2 / z, top: cam.y - H / 2 / z, bottom: cam.y + H / 2 / z, z }, t, light, still, contacts.surface.length ? contacts.surface : surface, turf);
  }
  function paintAll(g, cam, W, H, ratio, t, light, breeze, still) {
    if (!list.length && !turf.length && !blossoms.length && !litter.length && !corals.size && !fungi.size && !firs.size && !palms.size && !willows.size) return;
    const z = cam.z, left = cam.x - W / 2 / z, right = cam.x + W / 2 / z, top = cam.y - H / 2 / z, bottom = cam.y + H / 2 / z;
    g.setTransform(ratio * z, 0, 0, ratio * z, ratio * (W / 2 - cam.x * z), ratio * (H / 2 - cam.y * z)); g.lineCap = "round";
    corals.draw(g, z, ratio, { left, right, top, bottom }, t, light, still);
    if (palms.size) palms.draw(g, { left, right, top, bottom }, z, ratio, t, light, still ? 0 : breeze, hour);
    if (willows.size) willows.draw(g, { left, right, top, bottom }, z, ratio, t, light, still ? 0 : breeze, hour);
    if (firs.size) firs.draw(g, { left, right, top, bottom }, z, ratio, t, light, still ? 0 : breeze, hour);
    lawn(g, z, left, right, t, light, breeze); fungi.draw(g, z, { left, right, top, bottom }, t, light, still);
    // Who goes through a plant pushes it aside and the water with it; it swings back behind him.
    const brushed = p => { let m = 0; for (const [x, y, size, vx] of api.passers || []) { const d = p.x - x, r = size * 0.6 + 2; if (d > r || d < -r || y > p.y + 3 || y < p.y - p.tall - size * 0.5) continue; m += (Math.sign(vx) * 0.6 + d / r * 0.5) * (1 - Math.abs(d) / r) * Math.min(1, 0.4 + Math.abs(vx) * 3) * Math.min(1, size / 9); } return Math.max(-0.45, Math.min(0.45, m)); };
    // What lies on a plant bends it: a blade of length l under a thing at height h lies sqrt(l² - h²) to the side.
    const weighed = p => {
      let side = 0, room = 1e9; const Q = api.press; for (let k = 0; k < Q.length; k += 4) {
        const d = p.x - Q[k], Y = Q[k + 1], half = Q[k + 2], give = Q[k + 3]; if (Y > p.y + 1 || Y < p.y - p.tall - 2) continue; const far = Math.max(0, Math.abs(d) - half), reach = 1.5 + p.tall * 0.25; if (far > reach) continue;
        const s = Math.abs(d) < 0.3 ? (p.seed < 0.5 ? -1 : 1) : Math.sign(d); side += s * (1 - far / reach) * (0.3 + 0.7 * give); if (far < 0.6) { const under = Math.max(0.8, (p.y - Y) * (1 - 0.45 * give)), much = Math.max(0, Math.min(1, (give - 0.33) / 0.27)); room = Math.min(room, Math.max(under, p.now + (under - p.now) * much)); }      // what only touches it does not press it down
      }
      return [Math.max(-1, Math.min(1, side)), room];
    };
    for (const p of list) {
      if (p.x < left - p.tall - p.wide || p.x > right + p.tall + p.wide || p.y - p.tall > bottom + 2 || p.y < top - 2) continue;
      const wind = breeze + (still || p.wet ? 0 : gust(p.x, t, breeze)), shove = p.shove = (p.shove || 0) + (still ? 0 : (brushed(p) - (p.shove || 0)) * 0.09); if (!still) p.limp = (p.limp || 0) + ((p.thirst || 0) - (p.limp || 0)) * 0.02; const limp = p.limp || 0; if (still) { p.now = p.tall * (1 - 0.30 * limp); p.lean = p.to ?? p.lean; } else { p.now = toward(p.now, p.tall * (1 - 0.30 * limp), 0.022, 0.004); p.lean = toward(p.lean, p.to ?? p.lean, 0.022, 0.002); } const [aside, under] = weighed(p), k9 = still ? 1 : 0.16; p.aside = (p.aside || 0) + (aside - (p.aside || 0)) * k9; p.squash = (p.squash ?? 1) + (Math.min(1, under / Math.max(1, p.now)) - (p.squash ?? 1)) * k9; const l = p.now * (p.pads.length ? 1 : p.squash), fold = (Math.sqrt(Math.max(0, p.now * p.now - l * l)) * 0.8 + Math.min(4, p.now * 0.35) * Math.abs(p.aside)) * Math.sign(p.aside || 1), lit = light(p.x, p.y - l * 0.6, p.wet), f = Math.min(1.05, (lit[0] + lit[1] + lit[2]) / 3), sunny = p.wet ? 0 : Math.max(0, Math.min(1, (f - 0.62) * 2.6)), warm = c => [c[0] * (1 + 0.07 * sunny), c[1] * (1 + 0.03 * sunny), c[2] * (1 - 0.20 * sunny)], day = c => css(litBy(lit, warm(blend(c, [20, 74, 84], p.wet ? 0.24 : 0))));      // light leans to yellow, shade to blue
      const base = p.color, tone = [day(dark(base, 0.62)), day(dark(base, 0.12)), day(pale(base, 0.24))], seen = c => litBy(lit, c), tone2 = [day(dark(base, 0.7)), day(dark(base, 0.32)), day(pale(base, 0.06))];
      const move = (k, amp = 1) => u_ => { const u = Math.min(1, u_), s = u * u * l * amp; return shove * u * Math.min(l, 9) + fold * u * (0.5 + 0.5 * u) + limp * u * u * u * Math.min(l, 14) * (p.seed < 0.5 ? -0.55 : 0.55) + (p.wet ? sin(t * 0.9 + p.seed * 40 + k * 1.3 + u * 2.6) * s * 0.075 : (sin(t * 1.3 + (p.x + origin.x) * 0.12 + k * 0.5 + u) * 0.035 + sin(t * 3.1 + p.seed * 50 + k) * 0.010 + wind * 0.06) * s); };
      if (p.pads.length) lily(g, p, l, tone, tone2, t, z, seen);
      else if (p.line) ribbon(g, p, tone, t, z);
      else if (p.stem) stalk(g, p, l, tone, t, z, day);
      else if (p.sp && TUBES.has(p.sp.key)) trumpets(g, p, l, day, move, z);
      else if (p.wet) { const n = l < 4 ? 2 : Math.min(6, 3 + (p.many / l | 0)); for (let k = n - 1; k >= 0; k--) { const a = (k * 3 % n + p.seed) / n, long = l * (1 - 0.16 * (k * 3 % n) * 5 / n); blade(g, p.x + (k - (n - 1) / 2) * 0.42, p.y, long, p.lean * 0.5 + (k - (n - 1) / 2) * long * 0.10 + (a - 0.5) * 0.5, Math.min(0.62, 0.20 + l * 0.022), k % 2 ? tone2 : tone, move(k), z); } }
      else if (p.sp ? p.sp.shape === "grass" : p.tall < 14 && !p.leaves.length && !p.flowers.length) {
        clump(g, p, l, tone, tone2, t, wind, z);
        for (const q of p.flowers) { const grow = risen(q.born, 2400); if (grow < 0.02) continue; const s = move(q.x)(1) * 0.8, x = p.x + q.dx + s, y = p.y - q.up - (q.lo - q.hi + 1) / 2, high = q.lo - q.hi + 1.6; g.strokeStyle = tone[1]; g.lineWidth = 0.13; g.beginPath(); g.moveTo(p.x + q.dx * 0.3, p.y); g.quadraticCurveTo(p.x + q.dx * 0.5, p.y - l * 0.6, x, y + high * 0.8); g.stroke(); const c = seen(q.c), ear = c[0] > c[2] * 1.5 && c[0] < 190 && !isGreen(c); g.save(); g.translate(x, y); g.rotate(s * 0.08); g.scale(grow, grow); if (high > 2.4 || ear) spike(g, c, high, 1.5, ear); else bloom(g, flowerKind(p.sp), c, flowerWidth(p.sp) / 2, seedOn(q.x)); g.restore(); }
      }
      else if (!p.sp && p.tall < 5) { const n = l < 3 ? 3 : 4; for (let k = 0; k < n; k++) { const q = (p.seed * (k + 3) * 7.3) % 1, long = l * (k ? 0.55 + q * 0.42 : 1.02); blade(g, p.x + (q - 0.5) * 0.9, p.y, long, (k ? (q - 0.5) * 1.5 * (0.6 + l * 0.14) : p.lean * 0.8 + (q - 0.5)), Math.min(0.30, 0.13 + l * 0.012), k % 2 ? tone2 : tone, move(k), z); } }
      else {
        const low = Math.min(1, l / Math.max(1, p.tall));      // pressed down or still coming up: its leaves and flowers go down with the stem
        const s = move(0, 0.7), at = up => { const u = Math.min(1, up / l); return [p.x + p.lean * u * u + s(u), p.y - l * u * 0.99]; };
        blade(g, p.x, p.y, l, p.lean, Math.min(0.42, 0.16 + l * 0.008), tone, s, z);
        for (const o of p.leaves) { const grow = risen(o[3], 2600), side = o[2]; if (grow < 0.02) continue; if (!still) { o[4] = toward(o[4], o[0], 0.03, 0.004); o[5] = toward(o[5], o[1], 0.03, 0.004); } const high = o[5] - 1.2 * (1 - grow), dx = o[4] * grow; const up = high * low, root = Math.max(0.5, up - 1.6 - Math.abs(dx) * 0.25), [x, y] = at(root), X = p.x + dx + s(up / l) + sin(t * 1.7 + up + p.seed * 9) * 0.12, Y = p.y - up, mx = (x + X) / 2, my = Math.min(y, Y) - Math.abs(X - x) * 0.32; const w = Math.min(0.9, 0.3 + Math.abs(dx) * 0.09); g.fillStyle = side < 0 ? tone2[1] : tone[1]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my - w, X + side * 0.7, Y + 0.4); g.quadraticCurveTo(mx, my + w, x, y + 0.3); g.fill(); if (z > 5) leafNear(g, x, y, mx, my, w, X, Y, side, z); }
        if (!p.leaves.length) for (let k = 0; k < Math.min(5, l / 2.6); k++) { const up = l * (0.16 + k * 0.15), [x, y] = at(up), side = k % 2 ? 1 : -1, a = (1.1 + l * 0.06) * Math.min(1, l / 2.6 - k), X = x + side * a * 1.3, Y = y - a * 0.7; g.fillStyle = k % 2 ? tone[1] : tone2[1]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + side * a * 0.4, y - a, X, Y); g.quadraticCurveTo(x + side * a * 0.9, y + 0.1, x, y); g.fill(); if (z > 5) leafNear(g, x, y, x + side * a * 0.65, y - a * 0.45, a * 0.5, X - side * 0.7, Y - 0.4, side, z); }
        for (const q of p.flowers) {
          const grow = risen(q.born, 2400); if (grow < 0.02) continue; const up = q.up * low, u = Math.min(1, up / l), [sx, sy] = at(up), x = p.x + q.dx + s(u), y = p.y - up - 0.6, high = q.lo - q.hi + 1, broad = q.r - q.l + 1;
          { g.strokeStyle = tone[1]; g.lineWidth = 0.24; g.beginPath(); g.moveTo(...at(Math.max(0, Math.min(l, up) - 2.2))); g.quadraticCurveTo(sx, sy, x, y); g.stroke(); }
          const c = seen(q.c); g.save(); g.translate(x, y); g.scale(grow, grow); const lean = clampLean((q.dx + p.lean * u) * 0.12 + sin(t + p.x) * 0.04);
          if (high > broad * 1.4 && broad < 3 && q.n > 3) { g.translate(0, -high / 2); g.rotate(lean); spike(g, c, high * 1.1, broad, c[0] > c[2] * 1.6 && c[0] < 190); }
          else { const kind = flowerKind(p.sp), s = flowerWidth(p.sp) / 2 * Math.min(1.1, 0.8 + q.n * 0.03); if (kind === "sun" && !isGreen(q.c) && q.c[1] < 150 && q.c[0] < 190) ripeSun(g, c, s, seedOn(q.x)); else bloom(g, kind, c, isGreen(q.c) ? Math.max(1.5, s) : s, seedOn(q.x), lean); } g.restore();
        }
      }
    }
    const shade = (o, wet) => { const l = light(o.x, o.y - 1, wet); return litBy(l, o.c); };
    for (const b of blossoms) {
      if (b.x < left - 4 || b.x > right + 4 || b.y < top - 4 || b.y > bottom + 4 || !lastPix || lastPix[b.i * 4 + 3] >> 5 !== 5 || b.sp?.shape === "conifer" && firs.size) continue;
      if (b.sp?.shape === "cactus" && b.on !== trunks.mesh.version) { b.on = trunks.mesh.version; const s = trunks.skin(b.x, b.y); if (s) { [b.x, b.y] = s; b.from = s; } }
      const grow = risen(b.born, 3000); if (grow < 0.02) continue; const c = shade(b, false), sway = b.sp?.shape === "cactus" ? 0 : sin(t * 1.4 + (b.x + origin.x) * 0.2) * 0.06, x = b.x + sway, [X, Y] = b.from, hang = b.form === "ripe", y = b.y - (hang ? 0.8 : 0);
      g.strokeStyle = css(shade({ x: X, y: Y, c: [74, 104, 42] }, false)); g.lineWidth = 0.15; g.beginPath(); g.moveTo(X, Y + (hang ? 0 : 0.6)); g.quadraticCurveTo((X + x) / 2, hang ? Math.min(y, Y) - 0.3 : Y - y > 4 ? (Y + y) / 2 : Math.max(y, Y) + 0.2, x, y + 0.1); g.stroke();
      g.save(); g.translate(x, y); g.scale(grow, grow); if (b.form === "sun") ripeSun(g, c, flowerWidth(b.sp) / 2, b.seed); else if (hang) harvest(g, b.sp, c, b.n, b.seed); else if (b.form) trap(g, b.form, c, b.seed); else bloom(g, flowerKind(b.sp), c, flowerWidth(b.sp) / 2, b.seed); g.restore();
    }
    for (const o of litter) {      // what was cut loose lies flat
      if (o.x < left - 2 || o.x > right + 2 || o.y < top - 2 || o.y > bottom + 2) continue;
      const c = shade(o, false); g.save(); g.translate(o.x, o.y - 0.1);
      if (o.what === "fruit") { g.translate(0, -1); harvest(g, o.sp, c, 3, o.seed); } else if (o.what === "flower") { g.scale(1, 0.4); bloom(g, flowerKind(o.sp), dark(c, 0.15), flowerWidth(o.sp) / 2, o.seed); }
      else if (o.what === "seed") { const r = 0.24 + o.seed * 0.16; g.fillStyle = css(c); g.beginPath(); g.ellipse(0, -r * 0.6, r * 1.3, r * 0.75, o.seed * 3, 0, TAU); g.fill(); }
      else { g.rotate((o.seed - 0.5) * 0.7); g.fillStyle = css(blend(c, [120, 88, 44], 0.45)); g.beginPath(); g.moveTo(-0.8, 0); g.quadraticCurveTo(0, -0.62, 0.8, 0); g.quadraticCurveTo(0, 0.28, -0.8, 0); g.fill(); }
      g.restore();
    }
  }
  const clampLean = v => Math.max(-0.5, Math.min(0.5, v));
  return api = { passers: [], press: [], layer: () => shownLayer, strip, slide, draw, corals, trunks, firs, palms, willows, ambient, get reading() { return reading; }, get list() { return list; }, contacts, step: t => contacts.step(t, surface), get surface() { return surface; }, get size() { return list.length; } };
}
