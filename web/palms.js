// Palms as painted pictures. read() takes from the frame (which must name the owners) the top of the trunk and how
// far the crown reaches; paint() draws from that a crown of arching fronds, each a curved midrib with narrow
// leaflets on both sides, and keeps the picture until the palm has changed. strip() takes the leaf cells away.
import { ownerOf, speciesOf, owned } from "./species.js";
import { mk, css, chance } from "./paint.js";
const { abs, min, max, round, sin, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, f) => a + (b - a) * f;
const SCALES = [5, 9, 16, 26], ROOM = 20e6, NIGHT = [14, 34, 58];
// Fronds, length of the leaflets, how much they hang: a date palm is dense and stiff, an açaí thin and loose.
const STYLE = { tamareira: [15, 0.12, 0.15], acai: [8, 0.17, 0.8], jucara: [8, 0.17, 0.8] }, USUAL = [11, 0.15, 0.5], OTHER = /^(bananeira|mamoeiro)/;

export function makePalms() {
  let trees = new Map(), hide = [], w = 0, tick = 0, room = 0, turn = 0;

  function read(f) {
    if (f.w !== w || f.info.tick < tick) { trees.clear(); room = 0; w = f.w; } tick = f.info.tick; hide = []; if (!owned()) { trees.clear(); room = 0; return; }
    const of = new Map();
    for (let i = 0, k = 3, n = f.w * f.h; i < n; i++, k += 4) {
      const a = f.pix[k], leaf = a >> 5 === 5; if (!leaf && a !== 32) continue; const id = ownerOf(i); if (!id) continue; let o = of.get(id);
      if (o === undefined) { const p = speciesOf(i); of.set(id, o = p?.shape === "palm" && !OTHER.test(p.key) ? { p, cells: [], wood: -1, foot: 0, c: [0, 0, 0] } : null); } if (!o) continue;
      if (!leaf) { if (o.wood < 0) o.wood = i; o.foot = i / w | 0; } else if (a !== 191) { o.cells.push(i); for (let q = 0; q < 3; q++) o.c[q] += f.pix[k - 3 + q]; }
    }
    const next = new Map();
    for (const [id, o] of of) {
      if (!o || o.wood < 0 || o.cells.length < 12) continue;
      const x = o.wood % w + 0.5, y = o.wood / w | 0; let l = 2, r = 2, up = 1, low = 1; for (const i of o.cells) { const d = i % w + 0.5 - x, v = (i / w | 0) - y; l = max(l, -d); r = max(r, d); up = max(up, -v); low = max(low, v); }
      if (l + r > 90) continue; for (const i of o.cells) hide.push(i);
      const t = trees.get(id) || { id, at: -999, pic: null }, color = o.c.map(v => round(v / o.cells.length / 10) * 10); t.want = { p: o.p, x, y, l, r, up, low, foot: max(o.foot, y + 1), color, print: [round(l / 2), round(r / 2), round(up / 2), round(low / 2), y, color].join() }; next.set(id, t);
    }
    for (const [id, t] of trees) if (!next.has(id) && t.pic) room -= t.size; trees = next;
  }

  function paint(t, S, sun) {
    const o = t.want, M = 5, W = o.l + o.r + M * 2, H = o.up + o.low + M * 2, x0 = o.x - o.l - M, y0 = o.y - o.up - M; S = min(S, Math.sqrt(2.5e6 / (W * H)));
    const c = mk(Math.ceil(W * S), Math.ceil(H * S)), g = c.getContext("2d"), rnd = chance(t.id * 13 + 5), [many, leaf, loose] = STYLE[o.p.key] || USUAL; g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineCap = "round";
    const line = (color, wide, f) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); f(); g.stroke(); }, size = (o.l + o.r) / 2;
    const frond = (u, light, dry) => {      // u: -1 far to the left, 0 straight up, 1 far to the right
      const reach = u < 0 ? o.l : o.r, side = u < 0 ? -1 : 1, a = abs(u), ex = o.x + side * reach * min(1, a * 1.05) * (0.9 + rnd() * 0.1), ey = o.y + mix(-o.up * 1.15, o.low * 0.95, a ** 1.9) * (0.75 + rnd() * 0.3), mx = o.x + side * reach * a * 0.58, my = o.y - (o.up + 2) * (1.5 - 0.35 * a) * (dry ? 0.1 : 1);
      const at = s => { const q = 1 - s; return [q * q * o.x + 2 * q * s * mx + s * s * ex, q * q * (o.y + 0.4) + 2 * q * s * my + s * s * ey]; }, dir = s => { const p = at(s - 0.02), q = at(s + 0.02), d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
      const long = hypot(ex - o.x, ey - o.y) + abs(my - o.y) * 0.4, n = max(8, round(long / 0.34)), base = dry ? [150, 116, 70] : o.color, tone = k => css(base.map(v => clamp(v * light * k, 0, 255)));
      for (const way of [1, -1]) {      // the leaflets of the shaded side first
        const parts = []; for (let k = 0; k < n; k++) { const s = 0.13 + 0.87 * (k + rnd() * 0.5) / n, [x, y] = at(s), [dx, dy] = dir(min(0.97, s)), nx = -dy * way * side, ny = dx * way * side, L = long * leaf * (0.35 + 0.95 * sin(Math.PI * min(1, 0.12 + s * 0.86))) * (0.85 + rnd() * 0.3), f = 0.55 + s * 0.7, X = dx * f + nx * 0.8, Y = dy * f + ny * 0.8 + loose * 0.6, d = hypot(X, Y) || 1; parts.push([x, y, x + X / d * L * 0.55, y + Y / d * L * 0.5, x + X / d * L, y + Y / d * L + loose * L * 0.25]); }
        const draw = () => { for (const [a, b, p, q, e, v] of parts) { g.moveTo(a, b); g.quadraticCurveTo(p, q, e, v); } };
        line(tone(way > 0 ? 0.62 : 0.82), 0.27, draw); line(tone(way > 0 ? 0.92 : 1.22), 0.13, draw);
      }
      line(tone(0.75), 0.30, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10)); }); line(dry ? tone(1.25) : css(base.map((v, q) => clamp(v * light * 1.2 + [44, 34, 8][q], 0, 255))), 0.14, () => { for (let k = 0; k <= 10; k++) g.lineTo(...at(k / 10)); });
    };
    const lit = u => 0.95 + 0.2 * u * sun - 0.1 * abs(u), all = Array.from({ length: many }, (_, k) => clamp((k + 0.5) / many * 2 - 1 + (rnd() - 0.5) * 0.16, -1, 1));
    if (size > 6) for (const s of [-1, 1]) if (rnd() < 0.6) frond(s * 0.55, 0.8, true);      // an old dry one hangs by the trunk
    for (const u of all.slice().sort(() => rnd() - 0.5).slice(0, many / 3 | 0)) frond(clamp(u * 0.92 + 0.05, -1, 1), 0.55, false);      // those behind, in the shade
    for (const u of all.sort((a, b) => abs(b) - abs(a))) frond(u, lit(u) * (0.9 + rnd() * 0.2), false);
    g.fillStyle = "rgb(112,92,58)"; g.beginPath(); g.ellipse(o.x, o.y + 0.5, 0.95, 1.1, 0, 0, 7); g.fill();
    if (t.pic) room -= t.size; t.pic = c; t.dark = null; t.size = c.width * c.height * 1.25; room += t.size; t.box = [x0, y0, W, H]; t.print = o.print; t.sun = sun; t.at = turn;
  }

  function draw(g, box, z, ratio, t, light, wind, hour) {
    turn++; const S = SCALES.find(s => s >= z * ratio * 0.8) || 26, sun = round(clamp((0.5 - hour) * 5, -1, 1)), from = performance.now(); let painted = 0;
    for (const o of trees.values()) {
      const q = o.want; o.seen = q.x + q.r > box.left - 4 && q.x - q.l < box.right + 4 && q.y - q.up < box.bottom + 4 && q.y + q.low > box.top - 4; if (!o.seen) continue;
      const stale = o.print !== q.print && turn - o.at > 240 || o.sun !== sun && turn - o.at > 60; if (!o.pic ? performance.now() - from < 12 || !painted : !painted && (o.level !== S || stale)) { paint(o, S, sun); o.level = S; painted++; }
      if (!o.pic) continue; const [x, y, W, H] = o.box, l = light(q.x, q.y - 2, false), shade = clamp(1 - (0.26 + (l[0] + l[1] + l[2]) / 3 * 0.82), 0, 0.8), lean = (sin(t * 0.9 + q.x * 0.1) * 0.5 + wind * 0.4) * 0.03;
      g.save(); g.transform(1, lean * 0.4, -lean, 1, lean * q.y, -lean * 0.4 * q.x); g.drawImage(o.pic, x, y, W, H);      // it turns about the top of the trunk
      if (shade > 0.03) { if (!o.dark) { const c = o.dark = mk(max(1, o.pic.width >> 1), max(1, o.pic.height >> 1)), k = c.getContext("2d"); k.drawImage(o.pic, 0, 0, c.width, c.height); k.globalCompositeOperation = "source-in"; k.fillStyle = css(NIGHT); k.fillRect(0, 0, c.width, c.height); } const old = g.globalAlpha; g.globalAlpha = shade; g.drawImage(o.dark, x, y, W, H); g.globalAlpha = old; }
      g.restore();
    }
    if (room > ROOM) for (const o of trees.values()) if (!o.seen && o.pic && room > ROOM * 0.6) { room -= o.size; o.pic = o.dark = null; }
  }
  function strip(all, raw) { for (const i of hide) if (raw[i] >>> 29 === 5) all[i] = 0; }
  return { read, draw, strip, get size() { return trees.size; }, get room() { return room; } };
}
