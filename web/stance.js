// How an animal holds itself: what is under its feet, whether it flies, falls, clings, hangs or digs, the
// slope it stands on, and what its young look like. cell(x, y) gives the class of a cell as in overlay.js.
import { AIR, WATER } from "./sprites.js";
const SOLID = c => c === 1 || c === 5 || c === 6, FROG = new Set(["frog", "salamander"]), LONG = new Set("caterpillar worm snail slug centipede woodlouse armadillo lizard salamander".split(" "));
export const HUNTER = new Set("spider scorpion mantis lizard salamander centipede predfish owl hedgehog molerat".split(" "));

export function youngShape(shape, water) {
  if (FROG.has(shape)) return water ? "tadpole" : shape; if (shape === "dragonfly") return "nymph"; if (shape === "fly") return water ? "nymph" : "grub";
  if (shape === "butterfly" || shape === "hummingbird") return "caterpillar"; return WATER.has(shape) ? water ? "tadpole" : shape : "grub";
}
// Distance from the middle to the top of what is under the feet; null when there is nothing near.
function surface(cell, x, y, foot, size) {
  const firm = d => { const c = cell(x, y + d); return c === 1 || c === 6; }, hard = d => firm(d) && (firm(d + 1) || SOLID(cell(x - 1, y + d)) && SOLID(cell(x + 1, y + d)));      // a grain that lies or flies alone is no ground
   for (let d = Math.max(0.5, foot - 1.5); d <= foot + 2; d += 0.5) if (hard(d) && !hard(d - 1)) { const top = Math.floor(y + d) - y; if (top > 0) return top; }      // firm ground first, also under low plants
  let d = foot + 1; if (SOLID(cell(x, y + d))) { while (d > 0 && SOLID(cell(x, y + d - 1))) d--; return d <= 0 ? -1 : Math.floor(y + d) - y; }
  for (const end = foot + 3 + size * 0.12; d < end;) if (SOLID(cell(x, y + ++d))) return Math.floor(y + d) - y; return null;
}
export function stance(a, s, shape, cell, holds) {
  const { x, y, size } = a, foot = size * 0.3, swims = WATER.has(shape) && (s.group === "agua" || shape !== s.shape), flies = AIR.has(shape); a.water = cell(x, y) === 2; a.hang = a.cling = a.dug = false; a.foot = null; a.slope = 0;
  if (s.group === "solo") { for (let u = size * 0.2 + 1; u < size * 0.5 + 6 && !a.dug; u++) a.dug = SOLID(cell(x, y - u)); if (a.dug && (SOLID(cell(x, y)) || surface(cell, x, y, foot, size) == null)) { a.flying = false; return; } }      // in the earth, or in its gallery
  if (swims) { a.flying = false; return; } const d = surface(cell, x, y, foot, size); if (d === -1) {      // in a wall it climbs; in a heap of loose grains it stands on the heap
    let up = 0; while (up < size * 0.6 && SOLID(cell(x, y - up))) up++; if (up < size * 0.6 && !holds(x, y) && !holds(x, y + 1)) a.foot = Math.floor(y - up) + 1 - y; else a.cling = true;
  } else a.foot = d;
  a.flying = flies && !a.water && a.state !== 4 && a.state !== 5 && (d == null || (a.want || 0) > (a.flying ? 0.12 : 0.3)); if (a.water && d == null || a.flying) { a.foot = null; return; }
  if (shape === "bat" && a.state === 4 && d != null) { let t = 0; const top = y + (d < 0 ? 0 : d) + 0.5; while (t < 5 && SOLID(cell(x, top + t))) t++; if (t < 5 && !SOLID(cell(x, top + t + size * 0.5)) && cell(x, top + t) === 0) { a.hang = true; a.foot = Math.floor(top + t) - y; a.cling = false; return; } }
  if (d != null && d >= 0) { // the line that lies best through the ground under the whole body
    const w = Math.max(1.5, size * 0.42); let n = 0, sum = 0; for (const u of size < 3 ? [1] : [1, 0.66, 0.33]) { const l = surface(cell, x - w * u, y, foot, size), r = surface(cell, x + w * u, y, foot, size); if (l > 0 && r > 0) { n += u * u; sum += (r - l) / 2 * u; } }
    if (n) a.slope = Math.max(-0.7, Math.min(0.7, Math.atan(sum / n / w) * (LONG.has(shape) ? 1 : 0.8))); }
}
// Drops that fall behind a fish out of the water.
export function drops(g, t) { g.fillStyle = "rgba(214,238,248,.85)"; for (let i = 0; i < 7; i++) { const u = (t * 1.6 + i * 0.37) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(-0.42 + i * 0.12 - u * 0.12, 0.08 + u * u * 0.75, 0.014 + i % 3 * 0.006, 0.02 + i % 3 * 0.008, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
// Slim plants are drawn as curves beside their cells: who rests on one is moved to the nearest part that is
// really seen (stem, leaf or flower). Gives [dx, dy] from the middle of the animal to that part, or null.
export function perch(list, a) {
  let best = null, d = 4 + a.size * 0.5; const fx = a.x, fy = a.y + a.size * 0.3, take = (x, y) => { const e = Math.hypot(x - fx, y - fy); if (e < d) { d = e; best = [x - a.x, y - a.y]; } };
  for (const p of list) {
    if (p.wet || p.stem || p.line || p.pads?.length || Math.abs(p.x - fx) > p.wide + 8 || fy > p.y + 2 || fy < p.y - p.tall - 5) continue;
    const at = up => p.x + p.lean * (up / p.tall) ** 2; for (let i = 3; i < 11; i++) take(at(p.tall * i / 10), p.y - p.tall * i / 10);
    for (const [dx, up] of p.leaves) { const root = Math.max(0.5, up - 1.6 - Math.abs(dx) * 0.25), x = at(root); take(p.x + dx, p.y - up + 0.2); take((x + p.x + dx) / 2, p.y - (root + up) / 2 - Math.abs(p.x + dx - x) * 0.2); } for (const q of p.flowers) take(p.x + q.dx, p.y - q.up - 0.8);
  }
  return best;
}
