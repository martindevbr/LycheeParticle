// Conifers as painted pictures. read() gathers the leaf cells of each one (the frame must name the owners) and
// takes the outline of its crown; a picture of tiers of drooping boughs with needles is painted from it once and
// kept until the tree has changed. strip() takes the cells away, draw() shows the pictures before the trunks.
import { places } from "./slide.js";
import { repainted, phases, outgrown, slidePictures, hideNew } from "./grow.js";
import { ownerOf, owned } from "./species.js";
import { mk, blend, css, chance } from "./paint.js";
const { abs, min, max, round, sin } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f;
const SCALES = [5, 9, 16, 26, 42], ROOM = 42e6, NIGHT = [14, 34, 58];
// How the boughs of a species hang: droop, distance of the tiers, how thick the needles stand, turn of the tip.
const STYLE = { pinheiro: [0.16, 1.15, 0.9, 0.22], larico: [0.24, 1.25, 0.6, 0.16], cipreste: [-1.1, 0.7, 1.1, 0], sequoia: [0.34, 1.1, 1, 0.1], abeto: [0.42, 1, 1, 0.16] };

const sizeOf = q => ({ x: q.x, foot: q.foot, tall: max(1, q.foot - q.top), wide: max(1, max(...q.l) + max(...q.r)) });
export function makeFirs() {
  let trees = new Map(), hide = [], far = 0, w = 0, room = 0, turn = 0, tick = 0;

  function read(f, axes) {
    if (f.w !== w || f.info.tick < tick) { trees.clear(); room = 0; w = f.w; } tick = f.info.tick; hide = []; if (!owned()) { trees.clear(); room = 0; return; }
    const of = new Map(); for (const a of axes) if (a.owner && (!of.has(a.owner) || of.get(a.owner).a.foot - of.get(a.owner).a.top < a.foot - a.top)) of.set(a.owner, { a, cells: [], cones: 0, c: [0, 0, 0] });
    if (of.size) for (let i = 0, k = 3, n = f.w * f.h; i < n; i++, k += 4) if (f.pix[k] >> 5 === 5) { const t = of.get(ownerOf(i)); if (!t) continue; hide.push(i); if (f.pix[k] === 191) { t.cones++; continue; } t.cells.push(i); t.c[0] += f.pix[k - 3]; t.c[1] += f.pix[k - 2]; t.c[2] += f.pix[k - 1]; }
    const next = new Map();
    for (const [id, { a, cells, cones, c }] of of) {
      if (cells.length < 6) { if (cells.length) { const gone = new Set(cells); hide = hide.filter(i => !gone.has(i)); } continue; }
      const top = cells[0] / w | 0, low = cells[cells.length - 1] / w | 0, n = low - top + 1, L = new Float32Array(n), R = new Float32Array(n), axis = y => { let k = a.y.findIndex(v => v <= y); if (k < 0) k = a.y.length - 1; return a.x[k]; };
      for (const i of cells) { const y = (i / w | 0) - top, d = i % w + 0.5 - axis(y + top); if (d < 0) L[y] = max(L[y], -d + 0.5); else R[y] = max(R[y], d + 0.5); }
      const even = v => { const big = v.map((_, k) => max(...v.subarray(max(0, k - 2), k + 3))); return big.map((_, k) => { const s = big.subarray(max(0, k - 3), k + 4); return s.reduce((p, q) => p + q, 0) / s.length; }); };
      const l = even(L), r = even(R), color = c.map(v => round(v / cells.length / 10) * 10), area = l.reduce((p, q) => p + q, 0) + r.reduce((p, q) => p + q, 0), full = clamp(cells.length / area * 1.6, 0.15, 1), side = k => round(k.reduce((p, q) => p + q, 0) / n);
      const old = trees.get(id), print = [round(n / 2), side(l), side(r), color, round(full * 4), min(3, cones >> 2)].join();
      const t = old || { id, at: -999, pic: null, born: turn > 120 ? performance.now() : 0 }; t.want = { p: a.p, top, l, r, n, axis: Array.from(l, (_, y) => axis(y + top)), foot: a.foot, x: a.x[0], color, full, cones, print }; next.set(id, t);
    }
    for (const [id, t] of trees) if (!next.has(id) && t.pic) room -= t.size; trees = next;
  }

  function paint(t, S, sun) {
    const o = t.want, { l, r, n, axis } = o, wide = max(...l), broad = max(...r), M = 3; S = min(S, Math.sqrt(6e6 / ((wide + broad + M * 2) * (n + M * 2)))); const x0 = o.x - wide - M - 2, W = wide + broad + M * 2 + 4, H = n + M * 2 + 2, y0 = o.top - M;
    const c = mk(Math.ceil(W * S), Math.ceil(H * S)), g = c.getContext("2d"), rnd = chance(t.id * 7 + 3), key = o.p.key, [droop, gap, thick, tip] = STYLE[key] || STYLE.abeto; g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineCap = "round"; g.lineJoin = "round";
    const big = clamp(n / 45, 0.45, 1.5), few = S < 7 ? 2 : S < 12 ? 1.5 : S < 20 ? 1 : 0.62, tiers = []; for (let y = 0.5; y < n; y += mix(0.9, 2.1, (y / n) ** 0.8) * gap * big * (0.75 + rnd() * 0.5)) tiers.push(y);
    const tone = (light, k = 1) => css(o.color.map((v, q) => clamp(v * light * k * (q === 2 && light < 0.8 ? 1.12 : 1), 0, 255)));
    const bough = (y, side, long, light, back) => {      // one branch: wood, the hanging mass of its twigs, needles, light on its back
      const u = y / n, X = axis[clamp(y | 0, 0, n - 1)] - side * 0.35, Y = o.top + y, d = (0.65 + rnd() * 0.7) * long * (u < 0.12 ? -0.35 : droop < 0 ? droop : droop * mix(0.35, 1.25, u)), at = s => [X + side * long * s, Y + d * s ** 1.25 - tip * long * s ** 3], hang = s => (0.55 * big + long * 0.17) * thick * (1 - s) ** 0.55 * (0.5 + s * 1.1) + 0.12, steps = max(3, round(long / 0.5));
      g.strokeStyle = back ? "rgb(38,32,28)" : "rgb(82,64,50)"; g.lineWidth = 0.16 * big; g.beginPath(); for (let k = 0; k <= 5; k++) g.lineTo(...at(k / 5)); g.stroke();
      if (rnd() > o.full * 1.5) return;      // bare branches of a larch in winter
      const twigs = []; for (let k = 0; k <= steps; k++) { const s = (k + rnd() * 0.6) / (steps + 0.6), [x, v] = at(s), h = hang(s) * (0.7 + rnd() * 0.6), lean = 0.25 + s * 0.75; twigs.push([x, v, x + side * h * lean, v + h * (1.05 - lean * 0.35), h, lean]); }
      // Each twig is a slender spray: a soft dark body that runs to a point, and needles on both sides of it, the upper ones in the light.
      g.fillStyle = tone(light, back ? 0.50 : 0.55); g.beginPath(); for (const [a, b, p, q, h] of twigs) { const l = Math.hypot(p - a, q - b) || 1, m = (back ? 0.34 : 0.22) * big ** 0.5, u = -(q - b) / l * m, v = (p - a) / l * m; g.moveTo(a + u * 0.5, b + v * 0.5); g.quadraticCurveTo(mix(a, p, 0.45) + u * 1.3, mix(b, q, 0.45) + v * 1.3, p, q); g.quadraticCurveTo(mix(a, p, 0.45) - u * 1.3, mix(b, q, 0.45) - v * 1.3, a - u * 0.5, b - v * 0.5); } g.fill();
      for (const [part, k, thin] of back ? [[0, 0.58, 0.12]] : [[0, 0.74, 0.115], [1, 1.02, 0.085], [2, 1.38, 0.06]]) {
        g.strokeStyle = tone(light, k); g.lineWidth = thin * few; g.beginPath();      // few: from far some needles stand for more
        for (const [a, b, p, q, h] of twigs) {
          const l = Math.hypot(p - a, q - b) || 1, ux = (p - a) / l, uy = (q - b) / l, gap_ = (back ? 0.26 : 0.19) * few / l;
          for (let e = 0.04 + part * gap_ * 0.33; e <= 1.02; e += gap_) {
            const x = mix(a, p, e), v = mix(b, q, e), m = (0.46 - 0.05 * part) * (1 - e * 0.45) * (0.85 + 0.3 * abs(sin(x * 41 + v * 17))), c1 = 0.62, s1 = 0.78;
            if (part < 2 || side * uy > -0.2) { g.moveTo(x, v); g.lineTo(x + (ux * c1 + uy * s1) * m, v + (uy * c1 - ux * s1) * m); }
            if (part < 2) { g.moveTo(x, v); g.lineTo(x + (ux * c1 - uy * s1) * m, v + (uy * c1 + ux * s1) * m); }
          }
          g.moveTo(p, q); g.lineTo(p + ux * 0.26, q + uy * 0.26);
        }
        g.stroke();
      }
      if (back) return;
      g.strokeStyle = "rgba(92,70,48,.75)"; g.lineWidth = 0.075 * big; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(...at(k / 6 * 0.96)); g.stroke();
      for (const [k, thin, off] of [[1.05, 0.10, 0], [1.42, 0.06, 0.09]]) {      // needles on the back of the bough, seen from above and against the light
        g.strokeStyle = tone(light, k); g.lineWidth = thin * min(1, few); g.beginPath(); const step = 0.15 * min(1, few) / max(0.4, long); for (let s = 0.05 + off * step; s < 1.02; s += step) { const [x, v] = at(s), m = 0.40 * (1 - s * 0.35); g.moveTo(x, v); g.lineTo(x + side * m * 0.80, v - m * (0.52 + off)); g.moveTo(x, v); g.lineTo(x + side * m * 0.9, v + m * 0.32); } g.stroke();
      }
    };
    const lit = (side, u) => 0.86 + 0.24 * side * sun + 0.14 * (0.5 - u);
    tiers.slice(0, -2).forEach((y, k) => { for (const s of [-1, 1]) bough(y + 0.8, s, (s < 0 ? l : r)[min(n - 1, y | 0)] * 0.72, 0.62 - k * 0.002, true); });
    for (let k = tiers.length - 1; k >= 0; k--) {      // from below, so that each tier lies over the one beneath
      const y = tiers[k], first = rnd() < 0.5 ? -1 : 1; for (const s of [first, -first]) { const v = clamp(y + (rnd() - 0.5) * 1.8 * gap * big, 0.3, n - 1), long = (s < 0 ? l : r)[v | 0] * (0.68 + rnd() ** 0.6 * 0.42); if (long > 0.6) bough(v, s, long, lit(s, y / n) * (0.88 + rnd() * 0.30), false); }
      const s = rnd() < 0.5 ? -1 : 1; if (k > 1) bough(min(n - 1, y + 0.5), s, max(0.8, (s < 0 ? l : r)[y | 0] * (0.22 + rnd() * 0.22)), lit(s * 0.3, y / n), false);      // one that comes towards us
    }
    { const x = axis[0], y0 = o.top - 1.2 * big, y1 = o.top + 2.2;      // the leader: a thin shoot with needles that point up
      g.strokeStyle = "rgb(92,72,50)"; g.lineWidth = 0.11 * big; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0 + 0.2); g.stroke();
      for (const [k, thin, at_] of [[0.7, 0.12, 0], [1.2, 0.07, 0.08]]) { g.strokeStyle = tone(1, k); g.lineWidth = thin; g.beginPath(); g.moveTo(x, y0 + 0.3); g.lineTo(x, y0 - 0.15); for (let y = y0 + 0.2 + at_; y < y1; y += 0.17) { const m = 0.22 + 0.34 * min(1, (y - y0) / 2.4); for (const e of [-1, 1]) { g.moveTo(x, y + m * 0.6); g.lineTo(x + e * m * 0.75, y - m * 0.3); } } g.stroke(); }
    }
    if (o.cones) for (let k = 0; k < min(9, 1 + o.cones / 2); k++) { const y = n * (0.15 + rnd() * 0.55), s = rnd() < 0.5 ? -1 : 1, x = axis[y | 0] + s * (s < 0 ? l : r)[y | 0] * (0.45 + rnd() * 0.4), v = o.top + y + 1.2; g.fillStyle = "rgb(112,74,46)"; g.beginPath(); g.ellipse(x, v, 0.32, 0.62, 0, 0, 7); g.fill(); g.fillStyle = "rgba(190,146,98,.7)"; g.beginPath(); g.ellipse(x - 0.09, v - 0.1, 0.12, 0.36, 0, 0, 7); g.fill(); }
    if (t.pic) room -= t.size; t.pic = c; t.size = c.width * c.height * 1.25; room += t.size; t.box = [x0, y0, W, H]; const grew = t.print !== undefined && t.print !== o.print; t.print = o.print; t.S = S; t.sun = sun; t.at = turn; repainted(t, sizeOf(o), grew);
  }

  function draw(g, box, z, ratio, t, light, wind, hour) {
    turn++; const need = z * ratio, S = SCALES.find(s => s >= need * 0.8) || SCALES[SCALES.length - 1], sun = round(clamp((0.5 - hour) * 5, -1, 1)), from = performance.now(); let painted = 0;
    for (const o of trees.values()) {
      const q = o.want, a = q.axis[q.n >> 1]; o.seen = a > box.left - 30 && a < box.right + 30 && q.top < box.bottom + 4 && q.top + q.n > box.top - 4; if (!o.seen) continue;
      const other = o.level !== S, stale = o.print !== q.print && (turn - o.at > 240 || outgrown(o, sizeOf(q))) || o.sun !== sun && turn - o.at > 60; if (!o.pic ? performance.now() - from < 16 || !painted : !painted && (other || stale)) { paint(o, S, sun); o.level = S; painted++; }
      if (!o.pic) continue; const l = light(a, q.top + q.n * 0.35, false), shade = clamp(1 - (0.15 + (l[0] + l[1] + l[2]) / 3 * 0.94) * l[3], 0, 0.96), lean = (sin(t * 0.8 + (a - far) * 0.1) * 0.35 + wind * 0.25) * 0.006;
      g.save(); g.transform(1, 0, -lean, 1, lean * q.foot, 0); const plain = g.globalAlpha; for (const [p, [x, y, W, H], much] of phases(o, sizeOf(q))) { g.globalAlpha = plain * much; g.drawImage(p.pic, x, y, W, H);
      if (shade > 0.03) { if (!p.dark) { const c = p.dark = mk(max(1, p.pic.width >> 1), max(1, p.pic.height >> 1)), k = c.getContext("2d"); k.drawImage(p.pic, 0, 0, c.width, c.height); k.globalCompositeOperation = "source-in"; k.fillStyle = css(NIGHT); k.fillRect(0, 0, c.width, c.height); } g.globalAlpha = plain * much * shade; g.drawImage(p.dark, x, y, W, H); } } g.globalAlpha = plain;
      g.restore();
    }
    if (room > ROOM) for (const o of trees.values()) if (!o.seen && o.pic && room > ROOM * 0.6) { room -= o.size; o.pic = o.shown = o.last = null; }
  }
  // Behind the needles is the air, or the leaves of a broad tree beside them.
  function strip(all, raw) { for (const i of hide) if (raw[i] >>> 29 === 5) all[i] = 0; hideNew(trees, all, raw, w, ownerOf); }
  function slide(dx, dy, h) {
    far += dx; hide = places(hide, w, h, dx, dy); for (const o of trees.values()) { const q = o.want; q.top += dy; q.foot += dy; q.x += dx; q.axis = q.axis.map(v => v + dx); if (o.box) { o.box[0] += dx; o.box[1] += dy; } slidePictures(o, dx, dy); }
  }
  return { slide, read, draw, strip, get size() { return trees.size; }, get room() { return room; } };
}
