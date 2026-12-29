// Palms as painted pictures. read() takes from the frame (which must name the owners) the top of the trunk and how
// far the crown reaches; hear() keeps the line of each frond when the engine sends them (info.palms), else paint()
// makes them up from the size of the crown. A frond is a feather, a fan or a whole blade, by species. The picture
// is kept until the palm has changed. strip() takes the leaf cells away.
import { places } from "./slide.js";
import { repainted, phases, outgrown, slidePictures } from "./grow.js";
import { ownerOf, speciesOf, owned } from "./species.js";
import { mk, css, chance } from "./paint.js";
const { abs, min, max, round, sin, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f;
const SCALES = [5, 9, 16, 26], ROOM = 20e6, NIGHT = [14, 34, 58];
// Fronds, length of the leaflets, how much they hang: a date palm is dense and stiff, an açaí thin and loose.
const STYLE = { tamareira: [15, 0.12, 0.15], acai: [8, 0.17, 0.8], jucara: [8, 0.17, 0.8] }, USUAL = [11, 0.15, 0.5], FORM = { bananeira: "blade", buriti: "fan", carnauba: "fan", mamoeiro: "hand" };

const sizeOf = q => ({ x: q.x, foot: q.y, tall: max(1, q.up + q.low), wide: max(1, q.l + q.r) });
export function makePalms() {
  let trees = new Map(), hide = [], far = 0, w = 0, tick = 0, room = 0, turn = 0, lines = null, heard = 0;

  function hear(f) { if (f.info.tick < heard) lines = null; heard = f.info.tick; if (f.info.palms) lines = new Map(f.info.palms.map(([id, ...all]) => [id, all.filter(l => l.length > 3)])); }

  function read(f) {
    if (f.w !== w || f.info.tick < tick) { trees.clear(); room = 0; w = f.w; } tick = f.info.tick; hide = []; if (!owned()) { trees.clear(); room = 0; return; }
    const of = new Map();
    for (let i = 0, k = 3, n = f.w * f.h; i < n; i++, k += 4) {
      const a = f.pix[k], leaf = a >> 5 === 5; if (!leaf && a !== 32) continue; const id = ownerOf(i); if (!id) continue; let o = of.get(id);
      if (o === undefined) { const p = speciesOf(i); of.set(id, o = p?.shape === "palm" && (lines || !FORM[p.key]) ? { p, cells: [], wood: -1, foot: 0, c: [0, 0, 0] } : null); } if (!o) continue;
      if (!leaf) { if (o.wood < 0) o.wood = i; o.foot = i / w | 0; } else if (a !== 191) { o.cells.push(i); for (let q = 0; q < 3; q++) o.c[q] += f.pix[k - 3 + q]; }
    }
    const next = new Map();
    for (const [id, o] of of) {
      if (!o || o.wood < 0 || o.cells.length < 12) continue;
      const own = lines?.get(id); if (lines && !own?.length) continue;      // no fronds: dead, or falling
      const x = own ? own[0][0] : o.wood % w + 0.5, y = own ? Math.floor(own[0][1]) : o.wood / w | 0; let l = 2, r = 2, up = 1, low = 1; for (const [X, Y] of own ? own.flatMap(a => a.reduce((s, v, k) => (k & 1 ? s[s.length - 1].push(v) : s.push([v]), s), [])) : o.cells.map(i => [i % w + 0.5, i / w | 0])) { const d = X - x, v = Y - y; l = max(l, -d); r = max(r, d); up = max(up, -v); low = max(low, v); }
      if (l + r > 90) continue; for (const i of o.cells) hide.push(i);
      const t = trees.get(id) || { id, at: -999, pic: null, born: turn > 120 ? performance.now() : 0 }, color = o.c.map(v => round(v / o.cells.length / 10) * 10); t.want = { p: o.p, x, y, l, r, up, low, foot: max(o.foot, y + 1), color, own, print: [round(l / 2), round(r / 2), round(up / 2), round(low / 2), y, color, own ? own.map(a => a.length) : 0].join() }; next.set(id, t);
    }
    for (const [id, t] of trees) if (!next.has(id) && t.pic) room -= t.size; trees = next;
  }

  function paint(t, S, sun) {
    const o = t.want, M = o.own ? 7 : 5, W = o.l + o.r + M * 2, H = o.up + o.low + M * 2, x0 = o.x - o.l - M, y0 = o.y - o.up - M; S = min(S, Math.sqrt(2.5e6 / (W * H)));
    const c = mk(Math.ceil(W * S), Math.ceil(H * S)), g = c.getContext("2d"), rnd = chance(t.id * 13 + 5), [many, leaf, loose] = STYLE[o.p.key] || USUAL; g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineCap = "round";
    const line = (color, wide, f) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); f(); g.stroke(); }, size = (o.l + o.r) / 2;
    // The smooth curve through the points of a line, by the part of its length.
    const through = l => { const n = l.length / 2 - 1, q = k => { k = clamp(k, 0, n); return [l[k * 2], l[k * 2 + 1]]; }; return s => { const v = clamp(s, 0, 1) * n, k = min(n - 1, v | 0), t = v - k, [a, b, c, d] = [q(k - 1), q(k), q(k + 1), q(k + 2)]; return [0, 1].map(i => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t)); }; };
    const given = (l, light) => {
      const at = through(l), n = l.length / 2 - 1, side = l[n * 2] < l[0] ? -1 : 1; let long = 0; for (let k = 0; k < n; k++) long += hypot(l[k * 2 + 2] - l[k * 2], l[k * 2 + 3] - l[k * 2 + 1]);
      const dir = s => { const p = at(s - 0.03), q = at(s + 0.03), d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; }, form = FORM[o.p.key], tone = k => css(o.color.map(v => clamp(v * light * k, 0, 255)));
      if (!form) return leaflets(at, dir, long, side, light, false);
      const stem = to => { line(tone(0.7), 0.42, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10 * to)); }); line(tone(1.3), 0.18, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10 * to)); }); };
      if (form === "blade") {      // a banana: one broad blade, darker below its rib, torn here and there along the veins
        const wide = s => min(2.4, long * 0.17) * sin(Math.PI * clamp(s * 0.9 + 0.08, 0, 1)) ** 0.55; for (const way of [1, -1]) { const e = s => { const [x, y] = at(s), [a, b] = dir(s); return [x - b * way * side * wide(s), y + a * way * side * wide(s) + wide(s) * 0.25]; }; g.fillStyle = tone(way > 0 ? 0.78 : 1.08); g.beginPath(); g.moveTo(...at(0.14)); for (let s = 0.14; s < 1; s += 0.04) { g.lineTo(...e(s)); if (rnd() < 0.16) { const [x, y] = at(s), [p, q] = e(s); g.lineTo(mix(x, p, 0.35), mix(y, q, 0.35)); } } for (let s = 1; s > 0.14; s -= 0.05) g.lineTo(...at(s)); g.fill(); line(tone(way > 0 ? 0.62 : 0.86), 0.06, () => { for (let s = 0.18; s < 0.97; s += 0.035) { g.moveTo(...at(s)); g.lineTo(...e(min(1, s + 0.03))); } }); } return stem(1);
      }
      const to = form === "fan" ? 0.62 : 0.78; stem(to); const [x, y] = at(to), [a, b] = dir(to), turn = Math.atan2(b, a), R = long * (form === "fan" ? 0.42 : 0.3), ribs = form === "fan" ? 21 : 7, open = form === "fan" ? 2.1 : 2.5;      // a stalk, then ribs that spread like a hand
      for (const [wide, k] of form === "fan" ? [[0.34, 0.72], [0.15, 1.2]] : [[0.85, 0.8], [0.12, 1.35]]) line(tone(k), wide, () => { for (let q = 0; q < ribs; q++) { const v = (q / (ribs - 1) - 0.5) * 2, w = turn + v * open, L = R * (1 - 0.32 * abs(v)) * (0.92 + 0.16 * (q * 0.618 % 1)); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * L * 0.6, y + sin(w) * L * 0.6, x + Math.cos(w) * L, y + sin(w) * L + L * 0.16); } });
    };
    const frond = (u, light, dry) => {      // u: -1 far to the left, 0 straight up, 1 far to the right
      const reach = u < 0 ? o.l : o.r, side = u < 0 ? -1 : 1, a = abs(u), ex = o.x + side * reach * min(1, a * 1.05) * (0.9 + rnd() * 0.1), ey = o.y + mix(-o.up * 1.15, o.low * 0.95, a ** 1.9) * (0.75 + rnd() * 0.3), mx = o.x + side * reach * a * 0.58, my = o.y - (o.up + 2) * (1.5 - 0.35 * a) * (dry ? 0.1 : 1);
      const at = s => { const q = 1 - s; return [q * q * o.x + 2 * q * s * mx + s * s * ex, q * q * (o.y + 0.4) + 2 * q * s * my + s * s * ey]; }, dir = s => { const p = at(s - 0.02), q = at(s + 0.02), d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
      leaflets(at, dir, hypot(ex - o.x, ey - o.y) + abs(my - o.y) * 0.4, side, light, dry);
    };
    const leaflets = (at, dir, long, side, light, dry) => {
      const n = max(8, round(long / 0.34)), base = dry ? [150, 116, 70] : o.color, tone = k => css(base.map(v => clamp(v * light * k, 0, 255)));
      for (const way of [1, -1]) {      // the leaflets of the shaded side first
        const parts = []; for (let k = 0; k < n; k++) { const s = 0.13 + 0.87 * (k + rnd() * 0.5) / n, [x, y] = at(s), [dx, dy] = dir(min(0.97, s)), nx = -dy * way * side, ny = dx * way * side, L = long * leaf * (0.35 + 0.95 * sin(Math.PI * min(1, 0.12 + s * 0.86))) * (0.85 + rnd() * 0.3), f = 0.55 + s * 0.7, X = dx * f + nx * 0.8, Y = dy * f + ny * 0.8 + loose * 0.6, d = hypot(X, Y) || 1; parts.push([x, y, x + X / d * L * 0.55, y + Y / d * L * 0.5, x + X / d * L, y + Y / d * L + loose * L * 0.25]); }
        const draw = () => { for (const [a, b, p, q, e, v] of parts) { g.moveTo(a, b); g.quadraticCurveTo(p, q, e, v); } };
        line(tone(way > 0 ? 0.62 : 0.82), 0.27, draw); line(tone(way > 0 ? 0.92 : 1.22), 0.13, draw);
      }
      line(tone(0.75), 0.30, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10)); }); line(dry ? tone(1.25) : css(base.map((v, q) => clamp(v * light * 1.2 + [44, 34, 8][q], 0, 255))), 0.14, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10)); });
    };
    const lit = u => 0.95 + 0.2 * u * sun - 0.1 * abs(u), all = Array.from({ length: many }, (_, k) => clamp((k + 0.5) / many * 2 - 1 + (rnd() - 0.5) * 0.16, -1, 1));
    for (const [wide, k] of [[1, 0.8], [0.62, 1.15]]) { g.fillStyle = css([118, 96, 60].map(v => v * k)); g.beginPath(); g.ellipse(o.x - (1 - wide) * 0.3, o.y + 0.7, 0.72 * wide, 1.25 * wide, 0, 0, 7); g.fill(); }      // the bases of old stalks, behind the new ones
    if (o.own) { const far = l => l[l.length - 2] - l[0]; for (const l of o.own.slice().sort((a, b) => abs(far(b)) - abs(far(a)))) given(l, lit(clamp(far(l) / size, -1, 1)) * (0.86 + rnd() * 0.24)); }
    else {
    if (size > 6) for (const s of [-1, 1]) if (rnd() < 0.6) frond(s * 0.55, 0.8, true);      // an old dry one hangs by the trunk
    for (const u of all.slice().sort(() => rnd() - 0.5).slice(0, many / 3 | 0)) frond(clamp(u * 0.92 + 0.05, -1, 1), 0.55, false);      // those behind, in the shade
    for (const u of all.sort((a, b) => abs(b) - abs(a))) frond(u, lit(u) * (0.9 + rnd() * 0.2), false);
    }
    if (t.pic) room -= t.size; t.pic = c; t.size = c.width * c.height * 1.25; room += t.size; t.box = [x0, y0, W, H]; const grew = t.print !== undefined && t.print !== o.print; t.print = o.print; t.sun = sun; t.at = turn; repainted(t, sizeOf(o), grew);
  }

  function draw(g, box, z, ratio, t, light, wind, hour) {
    turn++; const S = SCALES.find(s => s >= z * ratio * 0.8) || 26, sun = round(clamp((0.5 - hour) * 5, -1, 1)), from = performance.now(); let painted = 0;
    for (const o of trees.values()) {
      const q = o.want; o.seen = q.x + q.r > box.left - 4 && q.x - q.l < box.right + 4 && q.y - q.up < box.bottom + 4 && q.y + q.low > box.top - 4; if (!o.seen) continue;
      const stale = o.print !== q.print && (turn - o.at > 240 || outgrown(o, sizeOf(q))) || o.sun !== sun && turn - o.at > 60; if (!o.pic ? performance.now() - from < 12 || !painted : !painted && (o.level !== S || stale)) { paint(o, S, sun); o.level = S; painted++; }
      if (!o.pic) continue; const l = light(q.x, q.y - 2, false), shade = clamp(1 - (0.15 + (l[0] + l[1] + l[2]) / 3 * 0.94) * l[3], 0, 0.96), lean = (sin(t * 0.9 + q.x * 0.1) * 0.5 + wind * 0.4) * 0.03;
      g.save(); g.transform(1, lean * 0.4, -lean, 1, lean * q.y, -lean * 0.4 * q.x); const plain = g.globalAlpha;      // it turns about the top of the trunk and rises with it
      for (const [p, [x, y, W, H], much] of phases(o, sizeOf(q))) { g.globalAlpha = plain * much; g.drawImage(p.pic, x, y, W, H);
      if (shade > 0.03) { if (!p.dark) { const c = p.dark = mk(max(1, p.pic.width >> 1), max(1, p.pic.height >> 1)), k = c.getContext("2d"); k.drawImage(p.pic, 0, 0, c.width, c.height); k.globalCompositeOperation = "source-in"; k.fillStyle = css(NIGHT); k.fillRect(0, 0, c.width, c.height); } g.globalAlpha = plain * much * shade; g.drawImage(p.dark, x, y, W, H); } } g.globalAlpha = plain;
      g.restore();
    }
    if (room > ROOM) for (const o of trees.values()) if (!o.seen && o.pic && room > ROOM * 0.6) { room -= o.size; o.pic = o.shown = o.last = null; }
  }
  function strip(all, raw) { for (const i of hide) if (raw[i] >>> 29 === 5) all[i] = 0; }
  function slide(dx, dy, h) {
    far += dx; hide = places(hide, w, h, dx, dy); for (const o of trees.values()) { const q = o.want; q.x += dx; q.y += dy; q.foot += dy; q.own = q.own?.map(l => l.map((v, k) => v + (k & 1 ? dy : dx))); if (o.box) { o.box[0] += dx; o.box[1] += dy; } slidePictures(o, dx, dy); } if (lines) for (const [id, all] of lines) lines.set(id, all.map(l => l.map((v, k) => v + (k & 1 ? dy : dx))));
  }
  return { slide, hear, read, draw, strip, get size() { return trees.size; }, get room() { return room; } };
}
