// The thing in hand, shown under the pointer just as it will be before it is put down: an animal by the painters,
// a plant and a body from the cells and parts that the engine sends (`ghost` of docs/PROTOCOL.md). asks() gives
// the lines for the engine, heard() takes its answers, puts() is the line that puts the thing there.
import { S } from "./state.js";
import { order } from "./studio.js";
import { mk } from "./paint.js";
import { shapeFor } from "./sprites.js";
import { fillOf, lengthAt } from "./lengths.js";

let item = null, seed = 1, side = 1, row = 199, asked = "", at = null, pic = null, turn = 0;
const fresh = () => { seed = 1 + Math.random() * 2e9 | 0; };
const name = () => item.kind === "plant" ? `${item.key} ${seed} ${row}` : `${item.key} 0 0`;
export const holds = i => !!i && (i.kind === "plant" || i.kind === "animal" || i.kind === "body");
export const flip = () => { side = -side; };

export function asks(i, x, y) {
  if (i !== item) { item = i; pic = at = null; asked = ""; fresh(); }
  const out = [`place ${i.kind} ${i.key} ${x.toFixed(1)} ${y.toFixed(1)}`];
  if (i.kind === "animal") { if (asked !== i.key + S.age) { asked = i.key + S.age; portraitOf(i, S.age); } return out; }
  // a plant stops growing under the edge of the world: there its picture depends on the row
  if (i.kind === "plant") { const r = at ? at[1] - 7 < i.size ? at[1] : 199 : 199; if (r !== row) row = r; }
  if (asked !== name()) { asked = name(); out.push(`ghost ${i.kind} ${asked}`); }
  return out;
}
export function heard(info, paintBodies) {
  if (info.place) at = info.place;
  const o = info.ghost; if (!o || !item || o.key !== item.key) return;
  pic = framed(o.cells ? plant(o.cells) : body(o, paintBodies));
}
export function puts(i, x, y) {
  const p = `${x.toFixed(1)} ${y.toFixed(1)}`;
  if (i.kind === "plant") { const line = `plant ${i.key} ${seed} ${p}`; fresh(); return line; }      // the next one is another
  return i.kind === "animal" ? `animal ${i.key} 1 ${side} ${S.age} ${p}` : `body ${i.key} ${p}`;
}

const long = i => i.size * fillOf(i) * lengthAt(i, S.age);
function portraitOf(a, age) {
  const e = 384, mine = ++turn;
  order({ s: { key: a.key, shape: a.shape, c1: a.c1, c2: a.c2, size: a.size, group: a.group, birth: a.birth }, e, pose: { ph: 1, go: 0, t: 0.6, state: 0, shape: a.shape, young: age === 0, old: age === 2 } }, p => { if (p && mine === turn && item === a) pic = framed({ c: p.body, x: e / 2, y: e / 2, k: e / 1.5 / long(a) }); });
}
const hex = n => "#" + n.toString(16).padStart(6, "0");
function plant(cells) {
  let l = 0, r = 0, t = 0, b = 0; for (let i = 0; i < cells.length; i += 4) { l = Math.min(l, cells[i]); r = Math.max(r, cells[i]); t = Math.min(t, cells[i + 1]); b = Math.max(b, cells[i + 1]); }
  const w = r - l + 5, h = b - t + 5, k = Math.max(4, Math.min(12, 1400 / Math.max(w, h))), c = mk(Math.ceil(w * k), Math.ceil(h * k)), g = c.getContext("2d"), x0 = 2 - l, y0 = 2 - t; g.scale(k, k);
  let n = 9; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (const pass of [0, 1, 2]) for (let i = 0; i < cells.length; i += 4) {
    if (cells[i + 3] !== pass) continue; const x = cells[i] + x0 + 0.5, y = cells[i + 1] + y0 + 0.5; g.fillStyle = hex(cells[i + 2]);
    if (pass === 0) { g.beginPath(); g.arc(x, y, 0.72, 0, 7); g.fill(); }
    else if (pass === 1) for (let q = 0; q < 2; q++) { g.fillStyle = hex(cells[i + 2]); const u = x + (rnd() - 0.5) * 0.9, v = y + (rnd() - 0.5) * 0.9, a = rnd() * 6.28; g.beginPath(); g.ellipse(u, v, 0.95, 0.42, a, 0, 7); g.fill(); g.fillStyle = q ? "rgba(255,255,210,.16)" : "rgba(0,30,20,.14)"; g.fill(); }
    else { for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.257) * 0.5, y + Math.sin(q * 1.257) * 0.5, 0.42, 0, 7); g.fill(); } g.fillStyle = "rgba(255,240,150,.9)"; g.beginPath(); g.arc(x, y, 0.26, 0, 7); g.fill(); }
  }
  return { c, x: x0 * k, y: y0 * k, k };
}
export function body({ bodies, ties }, paintBodies) {
  let l = 0, r = 0, t = 0, b = 0; for (const [, x, y, q] of bodies) { l = Math.min(l, x - q); r = Math.max(r, x + q); t = Math.min(t, y - q); b = Math.max(b, y + q); }
  const pad = 2, w = r - l + pad * 2, h = b - t + pad * 2, k = Math.max(6, Math.min(24, 900 / Math.max(w, h))), c = mk(Math.ceil(w * k), Math.ceil(h * k)), g = c.getContext("2d"), X = (pad - l) * k, Y = (pad - t) * k;
  paintBodies(g, bodies, ties, (x, y, sx, sy, a = 0) => { const p = Math.cos(a) * k, q = Math.sin(a) * k; g.setTransform(sx * p, sx * q, -sy * q, sy * p, X + x * k, Y + y * k); });
  return { c, x: X, y: Y, k, w, h };
}
// A fine light line round it, and a red one with a red wash where it cannot stand.
function framed(p) {
  const m = 5, look = (line, wash) => {
    const c = mk(p.c.width + m * 2, p.c.height + m * 2), g = c.getContext("2d"), s = mk(p.c.width, p.c.height), q = s.getContext("2d");
    q.drawImage(p.c, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = line; q.fillRect(0, 0, s.width, s.height);
    for (let a = 0; a < 12; a++) g.drawImage(s, m + Math.cos(a * 0.5236) * 3, m + Math.sin(a * 0.5236) * 3);
    g.globalCompositeOperation = "destination-out"; g.drawImage(p.c, m, m); g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.82; g.drawImage(p.c, m, m);
    if (wash) { g.globalAlpha = 1; g.globalCompositeOperation = "source-atop"; g.fillStyle = wash; g.fillRect(0, 0, c.width, c.height); }
    return c;
  };
  return { good: look("#f4fffb"), bad: look("#ff5a4a", "rgba(214,44,34,.45)"), x: p.x + m, y: p.y + m, k: p.k };
}

// place(x, y, sx, sy) sets the canvas in cells; ground(x, y, size): cells down to the ground, or null.
export function drawGhost(g, place, x, y, ground) {
  if (!pic || !item) return;
  const tall = item.kind === "plant", c = !at || at[2] ? pic.good : pic.bad;
  let X = x, Y = y, dir = 1;
  if (tall && at) { X = (x | 0); Y = at[2] ? at[1] : y | 0; }
  if (item.kind === "animal") {
    dir = side; if (at && Math.abs(at[1] - y) < 24) Y = at[1];
    const d = item.group === "agua" || item.group === "ar" ? null : ground(X, Y, long(item) + 6); if (d != null) Y = (Y | 0) + d - shapeFor(item.shape).foot * long(item);
  }
  place(X, Y, dir / pic.k, 1 / pic.k); g.drawImage(c, -pic.x, -pic.y);
}
