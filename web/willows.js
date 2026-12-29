// Weeping willows as painted pictures. read() gathers the leaf cells of each one (the frame must name the owners) and
// takes the line of its crown from above and from below; paint() hangs long twigs with narrow leaves from that line,
// in layers from the shaded inside to the lit outside. The picture is kept until the tree has changed. strip() takes
// the cells away, draw() lets the curtain sway, most at its low ends.
import { places } from "./slide.js";
import { repainted, phases, outgrown, slidePictures, hideNew } from "./grow.js";
import { ownerOf, speciesOf, owned } from "./species.js";
import { mk, css, chance } from "./paint.js";
const { abs, min, max, round, sin } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f;
const SCALES = [5, 9, 16, 26, 38], ROOM = 30e6, NIGHT = [14, 34, 58], STRIPS = 14;

const sizeOf = q => ({ x: q.x, foot: q.foot, tall: max(1, q.foot - min(...q.T)), wide: max(1, q.n) });
export function makeWillows() {
  let trees = new Map(), hide = [], far = 0, w = 0, tick = 0, room = 0, turn = 0;

  function read(f) {
    if (f.w !== w || f.info.tick < tick) { trees.clear(); room = 0; w = f.w; } tick = f.info.tick; hide = []; if (!owned()) { trees.clear(); room = 0; return; }
    const of = new Map();
    for (let i = 0, k = 3, n = f.w * f.h; i < n; i++, k += 4) {
      const a = f.pix[k], leaf = a >> 5 === 5; if (!leaf && a !== 32) continue; const id = ownerOf(i); if (!id) continue; let o = of.get(id);
      if (o === undefined) { const p = speciesOf(i); of.set(id, o = p?.shape === "willow" ? { p, cells: [], foot: 0, wood: 0, sum: 0, c: [0, 0, 0] } : null); } if (!o) continue;
      if (!leaf) { o.foot = i / w | 0; o.wood++; o.sum += i % w; } else { o.cells.push(i); for (let q = 0; q < 3; q++) o.c[q] += f.pix[k - 3 + q]; }
    }
    const next = new Map();
    for (const [id, o] of of) {
      if (!o || o.cells.length < 30 || !o.wood) continue;
      let l = w, r = 0; for (const i of o.cells) { l = min(l, i % w); r = max(r, i % w); } const n = r - l + 1; if (n < 8 || n > 110) continue;
      const top = new Array(n).fill(1e9), low = new Array(n).fill(-1), many = new Array(n).fill(0); for (const i of o.cells) { const x = i % w - l, y = i / w | 0; top[x] = min(top[x], y); low[x] = max(low[x], y); many[x]++; hide.push(i); }
      // The crown is one round line: a gap between two boughs is closed, a wide one (a broken bough) stays open.
      const near = (v, pick, far, k) => pick(...v.slice(max(0, k - far), k + far + 1)), even = (v, far) => v.map((_, k) => { const q = v.slice(max(0, k - far), k + far + 1); return q.reduce((a, b) => a + b, 0) / q.length; });
      const has = many.map((_, k) => near(many, max, 3, k) > 1), T0 = top.map((_, k) => near(top, min, 4, k)), sky = min(...T0), T = even(T0.map((v, k) => (v > 1e8 ? sky + 12 : v) + min(9, n * 0.2) * abs((k + 0.5) / n * 2 - 1) ** 2.6), 4), B = even(low.map((_, k) => max(near(low, max, 2, k), T[k] + 3)), 2);
      const color = o.c.map(v => round(v / o.cells.length / 10) * 10), full = clamp(o.cells.length / (T.reduce((s, t, k) => s + (has[k] ? B[k] - t : 0), 0) || 1) * 2.4, 0.2, 1), t = trees.get(id) || { id, at: -999, pic: null, born: turn > 120 ? performance.now() : 0 };
      t.want = { l, n, T, B, has, foot: o.foot, x: o.sum / o.wood + 0.5, color, full, print: [round(l / 2), round(n / 2), round(sky / 2), round(T.reduce((a, b) => a + b, 0) / n), round(B.reduce((a, b) => a + b, 0) / n / 2), has.filter(Boolean).length >> 1, color, round(full * 4)].join() }; next.set(id, t);
    }
    for (const [id, t] of trees) if (!next.has(id) && t.pic) room -= t.size; trees = next;
  }

  function paint(t, S, sun) {
    const o = t.want, M = 4, sky = min(...o.T), W = o.n + M * 2, H = max(...o.B) - sky + M * 2 + 3, x0 = o.l - M, y0 = sky - M; S = min(S, Math.sqrt(5e6 / (W * H)));
    const c = mk(Math.ceil(W * S), Math.ceil(H * S)), g = c.getContext("2d"), rnd = chance(t.id * 11 + 7), at = (v, x) => { const k = clamp(x - o.l - 0.5, 0, o.n - 1), a = k | 0; return mix(v[a], v[min(o.n - 1, a + 1)], k - a); }, fine = S > 7;
    g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineCap = "round"; g.lineJoin = "round";
    const tone = (light, warm = 0) => css(o.color.map((v, q) => clamp(v * light + [26, 20, -8][q] * warm, 0, 255)));
    // One twig: out of the crown in a small arch, then straight down, thinner and looser towards its end.
    const twig = (x, from, to, swing) => { const side = x < o.x ? -1 : 1, out = min(4.5, abs(x - o.x) * 0.35 + 0.6), arch = min(3.2, (to - from) * 0.3), l = []; for (let k = 0; k <= 5; k++) { const s = k / 5; l.push([x - side * out * (1 - s) ** 2, from + arch * s ** 1.9]); } const n = max(3, round((to - from) / 2.2)); for (let k = 1; k <= n; k++) { const s = k / n; l.push([x + sin(s * 2.6 + swing * 6) * 0.45 * s + side * s * 0.5, mix(from + arch, to, s)]); } return l; };
    const line = l => { g.moveTo(...l[0]); for (let k = 1; k < l.length - 1; k++) g.quadraticCurveTo(...l[k], (l[k][0] + l[k + 1][0]) / 2, (l[k][1] + l[k + 1][1]) / 2); g.lineTo(...l[l.length - 1]); };
    const bunch = (all, light, warm, wide) => {
      g.strokeStyle = tone(light * 0.62); g.lineWidth = wide; g.beginPath(); all.forEach(line); g.stroke();
      const leaves = []; for (const l of all) { let side = 1; for (let k = 1; k < l.length; k++) { const [a, b] = l[k - 1], [p, q] = l[k], long = Math.hypot(p - a, q - b), step = fine ? 0.42 : 0.9; for (let s = 0; s < long; s += step) { const e = s / long, end = k / l.length, L = (0.95 + rnd() * 0.6) * (1.15 - end * 0.4); side = -side; const x = mix(a, p, e), y = mix(b, q, e); leaves.push([x, y, x + side * L * (0.34 + rnd() * 0.22), y + L * 0.95]); } } }
// Each leaf is a slender blade, broad in its middle: a soft shade below it, one of three tones, a pale rib.
      const blade = ([a, b, p, q], w, dx, dy) => { const l = Math.hypot(p - a, q - b) || 1, u = -(q - b) / l * w, v = (p - a) / l * w, m = mix(a, p, 0.62) + dx, n = mix(b, q, 0.40) + dy; g.moveTo(a + dx, b + dy); g.quadraticCurveTo(m + u, n + v, p + dx, q + dy); g.quadraticCurveTo(m - u, n - v, a + dx, b + dy); };
      if (fine) { g.fillStyle = tone(light * 0.50); g.beginPath(); for (const o of leaves) blade(o, 0.30, 0.07, 0.10); g.fill(); }
      for (const [k, part] of [[0.80, 0], [1.0, 1], [1.24, 2]]) { g.fillStyle = tone(light * k, warm * (0.3 + part * 0.35)); g.beginPath(); leaves.forEach((o, j) => { if ((j * 7 + (j >> 2)) % 3 === part) blade(o, 0.27, 0, 0); }); g.fill(); }
      if (S > 12) { g.strokeStyle = tone(light * 1.42, warm); g.lineWidth = 0.035; g.beginPath(); for (const [a, b, p, q] of leaves) { g.moveTo(a, b); g.quadraticCurveTo(mix(a, p, 0.62), mix(b, q, 0.40), mix(a, p, 0.9), mix(b, q, 0.88)); } g.stroke(); }
      g.strokeStyle = tone(light * 1.3, warm); g.lineWidth = 0.09; g.beginPath(); all.forEach(line); g.stroke();
    };
    // Layers from the back to the front; in each the twigs hang in locks, and every lock has its own light and length.
    for (const [layer, light, apart, deep, wide] of [[0, 0.46, 1.9, 0.10, 0.62], [1, 0.70, 2.5, 0.45, 0.40], [2, 0.92, 3.0, 0.60, 0.28], [3, 1.12, 3.8, 0.34, 0.22]]) {
      const locks = []; for (let x = o.l + rnd() * apart; x < o.l + o.n; x += apart * (0.7 + rnd() * 0.6)) locks.push(x); locks.sort(() => rnd() - 0.5);
      for (const X of locks) {
        const k = clamp(X - o.l | 0, 0, o.n - 1); if (!o.has[k] || rnd() > 0.35 + o.full) continue;
        const T = at(o.T, X), B = at(o.B, X), start = T + (B - T) * deep * rnd() ** 1.4, end = mix(start, B, layer === 3 ? 0.45 + rnd() * 0.45 : 0.78 + rnd() * 0.30) + rnd() * 2.2, u = clamp((X - o.x) / (o.n / 2), -1, 1), all = [];
        if (end - start < 2.5) continue; const n = layer === 0 ? 4 : 3 + rnd() * 3 | 0; for (let q = 0; q < n; q++) { const x = X + (q / n - 0.5) * apart * 1.15 + (rnd() - 0.5) * 0.5; all.push(twig(x, max(start, at(o.T, x)) + rnd() * 0.8, min(o.foot - 2, mix(start, end, 0.80 + rnd() * 0.22 - abs(q / n - 0.5) * 0.3)), rnd())); }
        bunch(all, light * (0.86 + rnd() * 0.28) * (1 + 0.16 * u * sun) * (1.06 - 0.22 * clamp((start - T) / (B - T + 1), 0, 1)), layer > 1 ? 0.5 + 0.5 * rnd() : 0, wide);
      }
    }
    // Light from above on the dome, cool shade where the curtain is deep.
    g.globalCompositeOperation = "source-atop"; const low = max(...o.B), shade = g.createLinearGradient(0, sky, 0, low); shade.addColorStop(0, "rgba(250,246,170,.20)"); shade.addColorStop(0.35, "rgba(250,246,170,0)"); shade.addColorStop(0.55, "rgba(10,36,40,0)"); shade.addColorStop(1, "rgba(10,36,40,.30)"); g.fillStyle = shade; g.fillRect(x0, y0, W, H);
    if (t.pic) room -= t.size; t.pic = c; t.size = c.width * c.height * 1.25; room += t.size; t.box = [x0, y0, W, H]; const grew = t.print !== undefined && t.print !== o.print; t.print = o.print; t.sun = sun; t.at = turn; repainted(t, sizeOf(o), grew);
  }

  function draw(g, box, z, ratio, t, light, wind, hour) {
    turn++; const S = SCALES.find(s => s >= z * ratio * 0.8) || 38, sun = round(clamp((0.5 - hour) * 5, -1, 1)), from = performance.now(); let painted = 0;
    for (const o of trees.values()) {
      const q = o.want, high = min(...q.T); o.seen = q.l + q.n > box.left - 5 && q.l < box.right + 5 && high < box.bottom + 4 && q.foot > box.top - 4; if (!o.seen) continue;
      const stale = o.print !== q.print && (turn - o.at > 240 || outgrown(o, sizeOf(q))) || o.sun !== sun && turn - o.at > 60; if (!o.pic ? performance.now() - from < 12 || !painted : !painted && (o.level !== S || stale)) { paint(o, S, sun); o.level = S; painted++; }
      if (!o.pic) continue; const l = light(q.x, high + o.box[3] * 0.4, false), shade = clamp(1 - (0.15 + (l[0] + l[1] + l[2]) / 3 * 0.94) * l[3], 0, 0.96);
      const plain = g.globalAlpha; for (const [p, [x, y, W, H], much] of phases(o, sizeOf(q))) { g.globalAlpha = plain * much;
      const m = g.getTransform(), on = v => (round((y + v * H) * m.d + m.f) - m.f) / m.d;      // strips meet on whole points of the screen, or a seam shows
      const hang = pic => { const h = pic.height / STRIPS; for (let k = 0; k < STRIPS; k++) { const d = (k + 0.5) / STRIPS, a = round(k * h), b = round((k + 1) * h), sway = d * d * (sin(t * 0.8 + (q.x - far) * 0.1 - d * 1.6) * (0.5 + abs(wind) * 0.8) + wind * 1.6); const from = on(a / pic.height), to = on(b / pic.height); if (to > from) g.drawImage(pic, 0, a, pic.width, b - a, x + sway, from, W, to - from); } };
      hang(p.pic);
      if (shade > 0.03) { if (!p.dark) { const c = p.dark = mk(max(1, p.pic.width >> 1), max(1, p.pic.height >> 1)), k = c.getContext("2d"); k.drawImage(p.pic, 0, 0, c.width, c.height); k.globalCompositeOperation = "source-in"; k.fillStyle = css(NIGHT); k.fillRect(0, 0, c.width, c.height); } g.globalAlpha = plain * much * shade; hang(p.dark); } } g.globalAlpha = plain;
    }
    if (room > ROOM) for (const o of trees.values()) if (!o.seen && o.pic && room > ROOM * 0.6) { room -= o.size; o.pic = o.shown = o.last = null; }
  }
  function strip(all, raw) { for (const i of hide) if (raw[i] >>> 29 === 5) all[i] = 0; hideNew(trees, all, raw, w, ownerOf); }
  function slide(dx, dy, h) {
    far += dx; hide = places(hide, w, h, dx, dy); for (const o of trees.values()) { const q = o.want; q.l += dx; q.x += dx; q.foot += dy; q.T = q.T.map(v => v + dy); q.B = q.B.map(v => v + dy); if (o.box) { o.box[0] += dx; o.box[1] += dy; } slidePictures(o, dx, dy); }
  }
  return { slide, read, draw, strip, get size() { return trees.size; }, get room() { return room; } };
}
