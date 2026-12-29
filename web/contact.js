// What is seen where things meet. A contact is found by its physics: a body whose speed changes at once against
// its way was struck, and the change is the impulse. From it follows the rest:
//   dry ground     energy ½mv² throws grains out of loose soil (as a crater does), dust or chips from hard ground,
//                  sparks where steel strikes stone
//   water          Weber number ρv²r/σ: how many drops the crown has; Froude number v²/(g r): whether the hollow
//                  closes and throws up a jet, about 1.2·√(2r/g) later; the surface itself swings (waves.js)
//   elastic things a damped spring pressed at speed v/r, at constant volume: flat along the blow, wide across it
// Drops and grains fly with weight and the drag of the air, bounce or burst again, and strike the water in turn.
// Units: cells and seconds of the world (60 ticks), so all slows down with it.
import { makeWaves } from "./waves.js";
import { carry } from "./slide.js";
import { S } from "./state.js";

const G = 1620, MOST = 420, TICK = 60, { sqrt, abs, min, max, hypot, random, sin, cos, exp, PI } = Math;
const DENSE = [0.24, 7.8, 1.1, 0.65, 2.7, 0.02, 0.05, 0.65, 0.65, 0.9, 5], STEEL = new Set([1, 10, 15, 18, 19]);
const SPRING = { 0: [60, 0.35, 0.08], 2: [38, 0.13, 0.22], 5: [20, 0.16, 0.30], 6: [27, 0.14, 0.24], 17: [44, 0.2, 0.14] };      // kind: how fast it swings, how soon it rests, how far it gives
const DROP = 0, GRAIN = 1, DUST = 2, SPARK = 3, CHIP = 4, CROWN = 5, BUBBLE = 6, MIST = [236, 244, 248];
const LIGHT = 430;      // weight in "Sobreviver": who jumps there falls slower than a painted block, and so does the water thrown up

export function makeContacts() {
  const waves = makeWaves(), soft = new Map(); let list = [], later = [], before = new Map(), pix = null, w = 0, h = 0, last = 0;
  const at = (x, y) => { x |= 0; y |= 0; return x < 0 || y < 0 || x >= w || y >= h ? 0 : pix[(y * w + x) * 4 + 3]; }, kind = (x, y) => at(x, y) >> 5, hard = c => c === 1 || c === 6;
  const face = x => { const s = waves.shown, k = (x | 0) * 2; return k >= 0 && s[k] > 0 ? s[k] + s[k + 1] : null; };
  const add = (type, x, y, vx, vy, size, color, life = 3) => { if (list.length < MOST) list.push({ type, x, y, vx, vy, size, color, life, age: 0, wet: vy >= 0, turn: random() * 6 }); };

  // Something of half width r enters or leaves the water at x with speed v (cells a second).
  function enter(x, r, v, dens = 1) {
    const y = face(x); if (y == null || v < 4) return; const we = min(60, v * v * r * min(2, 0.5 + dens) / 5200), froude = v * v / (G * r);
    waves.knock(x, r * 0.9, min(110, v * (0.35 + 0.65 * min(1, dens)) * min(1.6, 0.35 + r * 0.16)));
    const n = min(46, we * 1.5 + (v > 24 ? 2 : 0)) | 0;
    for (let k = 0; k < n; k++) {      // the crown: a thin wall that leans outwards and breaks into drops, the fastest are the smallest
      const side = k % 2 ? 1 : -1, e = random(), lean = 0.18 + 0.75 * random(), up = v * (0.35 + 0.75 * e) * min(1, 0.55 + we * 0.02); add(DROP, x + side * r * (0.8 + 0.4 * random()), y - 0.2, side * up * sin(lean), -up * cos(lean), (0.16 + 0.34 * (1 - e)) * min(1.5, 0.7 + r * 0.1));
    }
    if (froude > 1.2 && r > 1.4) later.push({ wait: 1.2 * sqrt(2 * r / G), x, r, v: min(150, v * 0.62 * min(1.5, sqrt(froude) * 0.6)) });
  }
  function jet(o) { const y = face(o.x); if (y == null) return; waves.knock(o.x, o.r * 0.55, -o.v * 0.7); for (let k = 0, n = min(12, 3 + o.r); k < n; k++) { const u = (k + 1) / n; add(DROP, o.x + (random() - 0.5) * o.r * 0.25, y - 0.3, (random() - 0.5) * 7, -o.v * (0.3 + 0.7 * u), 0.5 - 0.28 * u); if (o.g && list.length) list[list.length - 1].g = o.g; } }

  // Someone or something of "Sobreviver" goes into the water: the wall of the crown that opens and falls back, drops torn
  // from its rim, the hollow that closes and shoots up, fine spray, and air dragged down that comes up again.
  function plunge(x, r, v, deep) {
    const y = face(x); if (y == null) return; const e = min(1, deep / 9), high = min(17, (2.2 + v * v / 1700) * (0.45 + 0.13 * r)) * (0.5 + 0.5 * e), u = sqrt(2 * LIGHT * high), few = min(1, r / 3);
    waves.knock(x, r * (0.9 + 0.7 * e), min(170, v * (0.6 + 0.8 * e) * min(1.4, 0.4 + r * 0.17)));
    if (r > 1.4 && v > 32) add(CROWN, x, y, 0, u * 0.86, r, null, 1.9 * u * 0.86 / LIGHT);
    const drop = (X, vx, vy, size) => { add(DROP, X, y - 0.3, vx, vy, size, null, 2.5); const o = list[list.length - 1]; if (o) o.g = LIGHT; };
    for (let k = 0, n = min(80, 9 + v * 0.42 * few * (0.5 + 0.5 * e)) | 0; k < n; k++) { const side = k % 2 ? 1 : -1, q = random(), lean = 0.12 + 0.62 * random(), up = u * (0.45 + 0.72 * q); drop(x + side * r * (0.75 + 0.5 * random()), side * up * sin(lean), -up * cos(lean), (0.14 + 0.30 * (1 - q)) * min(1.3, 0.7 + r * 0.12)); }
    if (v > 60) for (let k = 0; k < 5 * few; k++) add(DUST, x + (random() * 2 - 1) * r * 1.4, y - 1 - random() * high * 0.4, (random() - 0.5) * 22, -8 - random() * 12, 1.1 + random() * 1.2, MIST, 0.8);
    if (e > 0.5 && v > 50 && r > 1.2) later.push({ wait: 0.16 + 0.05 * r, x, r, v: u * 0.85, g: LIGHT });
    for (let k = 0, n = min(22, v * 0.12 * few * e) | 0; k < n; k++) add(BUBBLE, x + (random() * 2 - 1) * r * 0.9, y + 1 + random() * min(deep - 1, 2 + v * 0.03), (random() - 0.5) * 10, 10 + random() * v * 0.12, 0.16 + random() * 0.32, null, 3);
  }
  const depth = (x, top) => { let y = top + 0.6 | 0; const end = y + 12; while (y < end && kind(x, y) === 2) y++; return y - top; };
  // x, y: the feet; high: how tall it is
  function dip(id, x, y, r, high, ticks) {
    const old = before.get(id), vx = old ? (x - old.x) / ticks * TICK : 0, vy = old ? (y - old.y) / ticks * TICK : 0, top = face(x), o = { x, y, vx, vy, side: old?.side || 0, wait: max(0, (old?.wait || 0) - ticks), drip: max(0, (old?.drip || 0) - ticks) };
    if (!old || hypot(x - old.x, y - old.y) > 14 + 14 * ticks) return o; if (top == null) { if (vy > 40 && kind(x, y - 0.5) === 2 && !o.wait && old.side <= 0) { burst(x, y - 1, vy * 0.35, 7, 0.2); o.wait = 14; } o.side = kind(x, y - 0.5) === 2 ? 1 : -1; }
    else {
      const under = y - top; o.side = under > 0.4 ? 1 : under < -0.4 ? -1 : o.side;
      if (old.side < 0 && o.side > 0 && max(vy, old.vy) > 22 && !o.wait) { plunge(x, r, max(vy, old.vy), depth(x, top)); o.wait = 12; }
      else if (under > 0.4 && under < high && !o.wait && hypot(vx, vy) > 8) {      // it wades, swims or comes up through the surface
        const v = hypot(vx, vy); waves.knock(x + Math.sign(vx) * r * 0.7, r * 0.6, min(16, 3 + v * 0.28)); o.wait = 9;
        for (let k = 0, n = min(5, v * 0.07) | 0; k < n; k++) { add(DROP, x + Math.sign(vx) * r * (0.5 + random()), top - 0.2, vx * (0.3 + random() * 0.6), -v * (0.25 + random() * 0.5) - 8, 0.12 + random() * 0.14, null, 1.5); const q = list[list.length - 1]; if (q) q.g = LIGHT; }
      }
      if (under > 1) o.drip = 110;
    }
    if (o.side < 0 && o.drip && random() < o.drip / 110 * 0.5 * ticks) { add(DROP, x + (random() * 2 - 1) * r * 0.8, y - random() * high * 0.7, vx * 0.5, 0, 0.13 + random() * 0.1, null, 1.5); const q = list[list.length - 1]; if (q) q.g = LIGHT; }
    return o;
  }

  // Struck at x, y; n points out of the ground, v is the lost speed, side the speed along the ground.
  function strike(x, y, nx, ny, v, side, r, dens, steel) {
    const i = ((y | 0) * w + (x | 0)) * 4, a = pix[i + 3], c = a >> 5, color = [pix[i], pix[i + 1], pix[i + 2]], energy = 0.5 * min(6, dens) * r * r * v * v / 5000; if (energy < 0.05) return;
    if (energy > 8) { thuds.push({ x, y, t: last, power: min(2.4, sqrt(energy) * 0.22) }); if (thuds.length > 6) thuds.shift(); }      // a heavy blow is felt: app.js shakes the picture
    const throwOut = (type, n, push, size, life) => { for (let k = 0; k < n; k++) { const out = (random() * 2 - 1), rise = push * (0.35 + 0.65 * random() ** 2), tx = -ny, ty = nx, flat = out * rise * 0.85 + side * 0.25, m = 0.82 + random() * 0.36; add(type, x + tx * out * r * 0.7 + nx * 0.6, y + ty * out * r * 0.7 + ny * 0.6, tx * flat + nx * rise, ty * flat + ny * rise, size * (0.6 + random() * 0.8), color.map(q => min(255, q * m) | 0), life); } };
    if (c === 5) return throwOut(CHIP, min(10, 1 + sqrt(energy)), v * 0.35, 0.4, 1.4);
    if (c === 1 && ((a & 31) === 1 || (a & 31) === 5)) { throwOut(GRAIN, min(34, 2 + sqrt(energy) * 2.6), v * 0.55, 0.20, 2.2); throwOut(DUST, min(9, sqrt(energy)), v * 0.10, 1.3, 1.3); return; }
    if (c === 1) { throwOut(DUST, min(7, sqrt(energy) * 0.8), v * 0.09, 1.1, 1.1); if (energy > 5) throwOut(GRAIN, min(9, sqrt(energy) * 0.7), v * 0.5, 0.15, 1.4); }
    if (steel && v > 45 && c === 1) for (let k = 0, n = min(16, v * 0.12); k < n; k++) { const out = random() * 2 - 1, u = v * (0.5 + random()); add(SPARK, x, y - 0.3, out * u + side * 0.4, -abs(1 - abs(out)) * u * 0.9, 0.13, null, 0.25 + random() * 0.3); }
  }

  function move(id, x, y, r, dens, spring, steel, ticks, soft_) {
    const old = before.get(id), vx = old ? (x - old.x) / ticks * TICK : 0, vy = old ? (y - old.y) / ticks * TICK : 0, o = { x, y, vx, vy, side: 0, wait: max(0, (old?.wait || 0) - ticks) }; if (old && hypot(x - old.x, y - old.y) > 14 + 14 * ticks) { return o; }
    const top = face(x); if (top != null) { const d = (y - top) / max(0.5, r); o.side = d > 0 ? 1 : -1; const v = hypot(vx, vy); if (old?.side && old.side !== o.side && abs(vy) > 3) { enter(x, r * (soft_ ? 0.7 : 0.9), max(abs(old.vy), abs(vy)) * (soft_ ? 0.7 : 1) * (o.side < 0 ? 0.6 : 1), dens); o.wait = 10; } else if (old && abs(d) < 0.9 && v > 2.5 && !o.wait) { waves.knock(x + Math.sign(vx) * r * 0.6, r * 0.5, min(9, v * 0.16)); o.wait = 5; } }
    if (!old || !old.known) { o.known = !!old; return o; } o.known = true;
    const dx = vx - old.vx, dy = vy - old.vy - (soft_ ? 0 : G * ticks / TICK), lost = hypot(dx, dy), was = hypot(old.vx, old.vy); if (lost < 16 || was < 14 || dx * old.vx + dy * old.vy > -0.3 * lost * was || o.wait > 8) return o;
    const nx = dx / lost, ny = dy / lost; for (let d = r * 0.4; d < r + 3.5; d += 0.5) { const X = x - nx * d, Y = y - ny * d; if (kind(X, Y) === 2) break; if (hard(kind(X, Y)) || kind(X, Y) === 5) { later.push({ wait: ticks / TICK, go: () => strike(X, Y, nx, ny, lost * 0.75, old.vx * -ny + old.vy * nx, r, dens, steel) }); break; } }
    if (spring) { const p = soft.get(id) || { s: 0, v: 0, spring }; p.nx = nx; p.ny = ny; soft.set(id, p); later.push({ wait: ticks / TICK, go: () => { p.v += min(11, lost / r * 0.6); } }); }      // seen when the picture gets there
    return o;
  }

  // A foot comes down: a dent in loose ground, grains and dust when it runs.
  let prints = []; const thuds = [];
  function tread(x, y, size, speed, dir) {
    const i = ((y | 0) * w + (x | 0)) * 4, a = pix?.[i + 3]; if (!(a >> 5 === 1)) return; const loose = (a & 31) === 1 || (a & 31) === 5, color = [pix[i], pix[i + 1], pix[i + 2]], quick = speed / (size * 1.6);
    if (loose && size > 3) { prints.push({ x, y: y | 0, r: min(1.5, 0.22 + size * 0.05), age: 0, color }); if (prints.length > 160) prints.shift(); }
    if (quick > 0.8 && size > 4) { for (let k = 0, n = loose ? min(7, size * 0.5) : 0; k < n; k++) add(GRAIN, x, y - 0.3, -dir * speed * (0.2 + random() * 0.5), -min(40, speed * 0.6 + 8) * (0.4 + random() * 0.6), 0.08 + random() * 0.10, color, 1.4); if (random() < 0.5) add(DUST, x, y - 0.4, -dir * speed * 0.15, -3, min(1.2, size * 0.08), color, 0.9); }
  }

  function push(f, out, surface, landed) {
    if (f.w !== w || f.h !== h) { list = []; later = []; prints = []; before.clear(); soft.clear(); w = f.w; h = f.h; } pix = out; waves.push(surface, depth); waves.wind = f.info.wind; const ticks = f.steps ?? 1; if (!ticks) return;
    if (!waves.alive) waves.step(last, surface);
    const now = new Map();
    for (const [id, , x, y, , size, state] of f.info.animals || []) if (state !== 5 && size > 3) now.set(id, move(id, x, y, size * 0.32, 0.9, null, false, ticks, true));
    for (const b of f.info.bodies || []) if (b[0] !== 9 && b[0] !== 10) { const id = "b" + b[7]; now.set(id, move(id, b[1], b[2], b[5] ? max(b[6], b[5] * 0.6) : b[3], DENSE[b[0]] ?? 0.8, SPRING[b[0]], STEEL.has(b[0]), ticks, false)); }
    for (let k = 0, b = f.info.booms || []; k < b.length; k += 3) burstOut(b[k], b[k + 1], b[k + 2]);
    const hits = f.info.blows || []; for (let k = 0; k < hits.length; k += 5) { const [X, Y, v, mass, metal] = hits.slice(k, k + 5); strike(X, Y, 0, -1, min(120, v * TICK), 0, min(14, sqrt(mass / 6)), 2.5, metal > 0); }      // painted blocks
    const wild = f.info.wild; if (wild) { const { me } = wild; if (!me.dead) now.set("me", dip("me", me.x, me.y, 3.4, 16, ticks)); for (const o of wild.foes) { const k = S.catalog?.wild?.foes[o[1]]; if (k && k.way !== "fly" && o[8] < 10) now.set("f" + o[0], dip("f" + o[0], o[2], o[3], min(9, k.w * 0.45), k.h, ticks)); } for (let k = 0, p = wild.plops || []; k < p.length; k += 3) { const v = p[k + 2] * TICK; enter(p[k], 0.7, min(170, v * 0.8), 0.7); waves.knock(p[k], 1.6, min(24, v * 0.12)); } for (const o of wild.shots || []) if (o[0] < 3 && kind(o[1], o[2]) === 2) for (let k = 0; k < 2; k++) add(BUBBLE, o[1] - cos(o[3]) * (1 + random() * 3), o[2] - sin(o[3]) * (1 + random() * 3), cos(o[3]) * 8, (random() - 0.5) * 6, 0.10 + random() * 0.2, null, 2.6); for (const o of wild.drops) now.set("d" + o[0], dip("d" + o[0], o[1], o[2], 0.9, 1, ticks)); }
    before = now; for (const id of soft.keys()) if (!now.has(id)) soft.delete(id);
    // drops of the engine that came down since the last picture
    let n = 0; for (const o of landed) { if (n++ > 40) break; let y = o.y | 0; for (const end = y + 9; y < end && kind(o.x, y) !== 2 && !hard(kind(o.x, y)); y++); const c = kind(o.x, y), v = min(110, max(20, o.vy * TICK)); if (c === 2) { const top = face(o.x); if (top != null && abs(top - y) < 4) { waves.knock(o.x, 1.2, v * 0.055); burst(o.x, top, v * 0.42, 3, 0.18); if (v > 55 && random() < 0.3) add(DUST, o.x, top - 0.6, (random() - 0.5) * 9, -5, 1.7, [236, 244, 248], 1.5); } } else if (hard(c)) burst(o.x, y, v * 0.38, 4, 0.16); }
  }
  // An explosion: embers that fly far, dust driven low along the ground both ways, water pushed off.
  function burstOut(x, y, power) {
    const big = min(8, sqrt(power)); let floor = y | 0; for (const end = floor + 26; floor < end && !hard(kind(x, floor)); floor++); const i = (min(h - 1, floor) * w + (x | 0)) * 4, color = hard(kind(x, floor)) ? [pix[i], pix[i + 1], pix[i + 2]] : [120, 104, 88];
    for (let k = 0, n = 12 + big * 9; k < n; k++) { const a = random() * PI * 2, v = (30 + big * 26) * (0.3 + random()); add(SPARK, x + cos(a) * big, y + sin(a) * big, cos(a) * v, sin(a) * v - 20 - big * 5, 0.10 + random() * 0.13, null, 0.5 + random() * 1.3); }
    for (let k = 0, n = 4 + big * 3; k < n; k++) { const side = k % 2 ? 1 : -1; add(DUST, x + side * big * (1 + random()), min(floor, y + big * 3) - 0.6 - random() * 1.5, side * (24 + random() * 60) * (0.5 + big * 0.14), -2 - random() * 10, 1 + random() * 1.6, color, 0.9 + random() * 0.9); }
    for (const side of [-1, 1]) waves.knock(x + side * big * 3, 2 + big, min(110, 16 * big)); if (kind(x, y) === 2) for (let k = 0; k < 8 + big * 3; k++) add(BUBBLE, x + (random() - 0.5) * big * 5, y + (random() - 0.5) * big * 4, (random() - 0.5) * 30, -random() * 20, 0.2 + random() * 0.5, null, 3);
  }
  function burst(x, y, v, n, size) { for (let k = 0; k < n; k++) add(DROP, x, y - 0.3, (random() * 2 - 1) * v, -v * (0.4 + random() * 0.7), size * (0.6 + random() * 0.8), null, 0.9); }

  function step(t, surface) {
    const dt = max(0, min(0.06, t - last)); last = t; if (!pix) return 0; for (const o of prints) o.age += dt; prints = prints.filter(o => o.age < 24);
    for (const [id, p] of soft) { const [turn, rest, most] = p.spring; for (let k = 0; k < 4; k++) { p.v -= (turn * turn * p.s + 2 * rest * turn * p.v) * dt / 4; p.s = max(-most * 0.6, min(most, p.s + p.v * dt / 4)); } if (p.v || p.s) p.on = true; if (p.on && abs(p.s) < 0.004 && abs(p.v) < 0.1) soft.delete(id); }
    later = later.filter(o => { if ((o.wait -= dt) > 0) return true; if (o.go) o.go(); else jet(o); return false; });
    if (dt) list = list.filter(o => fly(o, dt));
    return surface.length === w * 2 ? waves.step(t, surface) : 0;
  }
  function fly(o, dt) {
    if ((o.age += dt) > o.life) return false; if (o.rest) return true;
    if (o.type === DUST) { const k = exp(-dt * 3.2); o.vx *= k; o.vy = o.vy * k - 1.2 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.size += dt * 1.6; return true; }
    if (o.type === CROWN) return true;
    if (o.type === BUBBLE) { const top = face(o.x); o.vy += (-15 - o.size * 26 - o.vy) * min(1, dt * 7); o.vx *= exp(-dt * 4); o.x += (o.vx + sin(o.age * 9 + o.turn) * 3) * dt; o.y += o.vy * dt; if (top == null || kind(o.x, o.y) !== 2 && o.y > top + 1) return false; if (o.y > top + o.size) return true; waves.knock(o.x, 1, 2); return false; }
    const drag = min(0.5, hypot(o.vx, o.vy) * dt * (o.type === CHIP ? 0.06 : 0.0022 / max(0.1, o.size))); o.vx -= o.vx * drag; o.vy += (o.g || (o.type === CHIP ? G * 0.25 : G)) * dt - o.vy * drag;
    const X = o.x + o.vx * dt, Y = o.y + o.vy * dt; if (X < 0 || X >= w || Y >= h) return false; const top = o.vy > 0 ? face(X) : null;
    if (top != null && Y >= top && o.y < top + 1.5) { waves.knock(X, 1, min(14, o.vy * o.size * 0.22)); return false; }
    const c = kind(X, Y); if (c === 2 && o.vy > 0 && o.age > 0.08) return false;
    if (hard(c)) {
      const from = kind(X, o.y), wall = hard(from) && !hard(kind(o.x, Y));
      if (o.type === DROP) { if (o.size > 0.2 && hypot(o.vx, o.vy) > 30) burst(o.x, o.y, abs(o.vy) * 0.3, 2, o.size * 0.5); return false; }
      if (wall) o.vx *= -0.35; else { if (abs(o.vy) < 14) { o.rest = true; o.life = min(o.life, o.age + 0.6); } o.vy *= o.type === SPARK ? -0.45 : -0.28; o.vx *= 0.6; } return true;
    }
    o.x = X; o.y = Y; return true;
  }

  function draw(g, z, light) {
    if (z < 2) return; g.globalAlpha = 1; g.lineCap = "round";
    if (prints.length) for (const o of prints) { if (kind(o.x, o.y - 1) === 1 || !hard(kind(o.x, o.y))) { o.age = 99; continue; } if (kind(o.x, o.y - 1) === 5) continue; g.globalAlpha = 0.16 * min(1, (24 - o.age) / 8); g.fillStyle = `rgb(${o.color.map(q => q * 0.42 | 0)})`; for (const e of [1, 0.78, 0.55]) { g.beginPath(); g.ellipse(o.x, o.y + 0.18, o.r * e, o.r * 0.30 * e, 0, 0, 7); g.fill(); } } g.globalAlpha = 1; if (!list.length) return;
    for (const o of list) {
      const l = o.type === SPARK ? null : light(o.x, o.y, false), k = l ? min(1.05, 0.3 + (l[0] + l[1] + l[2]) / 3 * 0.75) : 1, fade = min(1, (o.life - o.age) / o.life * 2.5), v = hypot(o.vx, o.vy);
      if (o.type === DUST) { const u = o.age / o.life; const c = o.color.map(q => (q * 0.6 + 80) * k | 0), a = 0.42 * (1 - u) ** 1.4 * min(1, o.age * 12), R = o.size * 1.7, f = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, R); f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(0.45, `rgba(${c},${a * 0.5})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.beginPath(); g.arc(o.x, o.y, R, 0, 7); g.fill(); continue; }
      if (o.type === SPARK) { const u = o.age / o.life; g.strokeStyle = `rgba(255,${235 - 130 * u | 0},${170 - 150 * u | 0},${1 - u * u})`; g.lineWidth = max(1 / z, o.size); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x - o.vx * 0.014, o.y - o.vy * 0.014); g.stroke(); continue; }
      if (o.type === BUBBLE) { const R = max(1.2 / z, o.size); g.strokeStyle = `rgba(${[206, 240, 246].map(q => q * k | 0)},${0.75 * fade})`; g.lineWidth = max(0.8 / z, R * 0.22); g.beginPath(); g.arc(o.x, o.y, R, 0, 7); g.stroke(); g.fillStyle = `rgba(255,255,255,${0.7 * k * fade})`; g.beginPath(); g.arc(o.x - R * 0.35, o.y - R * 0.35, R * 0.26, 0, 7); g.fill(); continue; }
      if (o.type === CROWN) { crown(g, o, k); continue; }
      const size = max(0.6 / z, o.size);
      if (o.type === DROP) { const long = min(3, 1 + v * 0.014), a = Math.atan2(o.vy, o.vx); g.fillStyle = `rgba(${[186, 222, 236].map(q => q * k | 0)},${0.82 * fade})`; g.beginPath(); g.ellipse(o.x, o.y, size * long, size / sqrt(long), a, 0, 7); g.fill(); { g.fillStyle = `rgba(255,255,255,${0.85 * k * fade * min(1, max(0, size * z - 0.8))})`; g.beginPath(); g.arc(o.x - size * 0.25, o.y - size * 0.3, size * 0.28, 0, 7); g.fill(); } continue; }
      g.fillStyle = `rgba(${o.color.map(q => q * k | 0)},${0.88 * fade})`;      // under 0.9 a grain gets no outline: light.js
      g.beginPath(); if (o.type === CHIP) g.ellipse(o.x, o.y, size, size * (0.25 + 0.5 * abs(sin(o.age * 9 + o.turn))), o.turn + o.age * 5, 0, 7); else g.arc(o.x, o.y, size, 0, 7); g.fill();
    }
  }
  // The wall of water: two thin sheets that rise from the hollow, lean outwards, tear at the rim and sink back.
  function crown(g, o, k) {
    const base = face(o.x) ?? o.y, t = o.age, tall = max(0, o.vy * t - LIGHT * t * t / 2), u = t / o.life, thin = 1 - u * 0.75; if (tall < 0.15) return;
    for (const side of [-1, 1]) {
      const inner = o.x + side * (o.size * (0.62 + 0.5 * u)), rim = inner + side * tall * (0.34 + 0.30 * u), foot = inner + side * (0.9 + o.size * 0.55) * thin, at0 = (face(inner) ?? base) + 0.25, at1 = (face(foot) ?? base) + 0.25, N = 7;
      const fill = g.createLinearGradient(0, base, 0, base - tall), a = 0.80 * (1 - u * u); fill.addColorStop(0, `rgba(${[120, 206, 220].map(q => q * k | 0)},${a})`); fill.addColorStop(0.7, `rgba(${[178, 230, 238].map(q => q * k | 0)},${a * 0.85})`); fill.addColorStop(1, `rgba(${[246, 252, 254].map(q => q * k | 0)},${a * 0.9})`); g.fillStyle = fill;
      g.beginPath(); g.moveTo(inner, at0); g.quadraticCurveTo(inner + side * tall * 0.05, base - tall * 0.62, rim, base - tall);
      for (let n = 1; n <= N; n++) { const q = n / N, bump = (n % 2 ? 0.16 : -0.05) * tall * (0.4 + 0.6 * abs(sin(o.turn * 3 + n * 2.1))), X = rim + side * q * 0.8 * thin + (n % 2 ? side * 0.25 : 0), Y = base - tall * (1 - q * 0.22) - bump * (1 - q); g.lineTo(X, Y); }      // the torn rim
      g.quadraticCurveTo(inner + side * (tall * 0.16 + 0.8 * thin), base - tall * 0.36, foot, at1); g.closePath(); g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.6 * a * k})`; g.lineWidth = 0.22; g.beginPath(); g.moveTo(inner + side * 0.2, at0 - 0.4); g.quadraticCurveTo(inner + side * tall * 0.08, base - tall * 0.6, rim, base - tall); g.stroke();
    }
  }
  // How a thing is pressed now: [direction of the blow, scale along it, scale across it], null when it has its own shape.
  const pressed = id => { const p = soft.get(id); if (!p) return null; const k = 1 - p.s; return [Math.atan2(p.ny, p.nx), k, 1 / k]; };
  function slide(dx, dy) { for (const l of [list, later.filter(o => o.x != null), before.values(), prints, thuds]) carry(l, dx, dy); later = later.filter(o => !o.go); waves.slide(dx); }
  return { push, step, draw, slide, pressed, tread, thuds, get surface() { return waves.shown; } };
}
