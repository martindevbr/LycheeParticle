// What moves over the cells: animals, balls, microbes, rays, lightning, formulas, and the marks of the
// tools. It is a 2D canvas above the one of gl.js. push(frame) gives a new state; draw() paints between
// the last two states, matching animals by id. Speed, tilt and turning are eased, so nothing jumps.
import { drawRod, stow } from "./rod.js";
import { S, phone } from "./state.js";
import { drawWebs, drawNests, drawCall } from "./webs.js";
import { drawBody, shine, shapeFor, WATER } from "./sprites.js";
import { order, free, alone } from "./studio.js";
import { drawBox, drawWheel, drawPlate, drawTies } from "./things.js";
import { stance, youngShape, drops, perch, HUNTER } from "./stance.js";
import { act, crumbs, wave } from "./act.js";
import { buildOf, glideOf } from "./birdbuild.js";
import { drawMicrobe, drawField, shapeOf, lengthOf, trueLengthOf } from "./micro.js";
import { drawDetail, wetness } from "./detail.js";
import { drawGhost } from "./ghost.js";
import { fillOf } from "./lengths.js";
import { drawTimber } from "./timber.js";

const mix = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// low: the canvas of the dots, for animals, plants and things (light.js puts it into the picture); canvas: the one
// above the picture, sharp, for the lens, words and marks.
export function makeOverlay(canvas, plants, under_, low) {
  const sharp = canvas.getContext("2d"), dots = low.getContext("2d"); let g = dots;
  let catalog = null, now = null, before = null, at = 0, gap = 16, kinds = [], felt = 0;
  let animals = new Map(), labels = [], bolts = [], flash = 0, ambient = [1, 1, 1], sun = [1, 1, 1], clock = 0, painted = 0;
  const TAU = Math.PI * 2;

  function setCatalog(c) { catalog = c; kinds = c.microbes.map(m => ({ shape: shapeOf(m), length: lengthOf(m), real: trueLengthOf(m), color: m.color, rgb: [1, 3, 5].map(k => parseInt(m.color.slice(k, k + 2), 16)), glows: m.key === "noctiluca" })); }

  function push(f, time) {
    if (before && (f.w !== now.w || f.h !== now.h)) { animals.clear(); labels = []; now = null; }
    if (S.scene !== scene) { scene = S.scene; poses.clear(); looks.clear(); kept = 0; }      // other animals live there
    before = now; now = f;
    gap = clamp(mix(gap, time - at, 0.2), 8, 120); at = time;
    const i = f.info, next = new Map();
    for (const [id, sp, x, y, dir, size, state, sick, age, does, , , load, mood = 0, coat = 0] of i.animals || []) {
      const old = animals.get(id), a = old && old.sp === sp ? old : { sp, x, y, dir, size, go: 0, sink: 0, turn: 0, face: dir < 0 ? -1 : 1, ph: id * 1.7 % 6.28, seed: id * 1.7 % 10, own: [id * 0.618 % 1, id * 0.414 % 1, id * 0.732 % 1] };
      const far = Math.hypot(x - a.x, y - a.y) > 24;
      a.x0 = far ? x : a.xs ?? x; a.y0 = far ? y : a.ys ?? y;      // where it was last drawn
      const px0 = a.x, py0 = a.y, speed = far ? 0 : Math.hypot(x - a.x, y - a.y) / Math.max(1, f.steps || gap / 16);      // for each step of the engine, so that slow motion has the same gait
      if (f.steps !== 0) { if (Math.abs(x - a.x) > 0.01) a.run = Math.sign(x - a.x); a.want = clamp(speed / (0.02 * size + 0.02), 0, 1); a.tilt = clamp((y - a.y) / (Math.abs(x - a.x) + 0.06) * 0.5, -0.5, 0.5) * Math.min(1, speed * 14); }
      if (state === 2 && a.state !== 2 && old) a.bolt = 1;      // the start of a flight: one hard bend
      const kind = catalog.animals[sp] || { shape: "bug" }, form = kind.birth === "m" && age < 0.15 && state !== 5 ? youngShape(kind.shape, under(x, y)) : kind.shape;      // lengths.js: the drawing is as long as the animal
      Object.assign(a, { hungry: mood & 1, keen: mood & 2, hooked: mood & 4, gasps: mood & 8, coat, angry: mood & 16, hides: mood & 32, x, y, dir: dir < 0 ? -1 : 1, size: size * fillOf(kind, form), state, sick, age, stuck: does === 11, sings: does === 10, inside: does === 12, load: load || 0 });
      const s = catalog.animals[sp] || { shape: "bug" }; if (f.steps !== 0) { a.mx = mix(a.mx || 0, far ? 0 : x - px0, 0.2); a.my = mix(a.my || 0, far ? 0 : y - py0, 0.2); }
      a.shape = s.birth === "m" && age < 0.15 && state !== 5 ? youngShape(s.shape, under(x, y)) : s.shape; stance(a, s, a.shape, cell, holds);
      if (!a.hang && !a.flying && !a.water && (a.state === 4 && s.group === "ar" || size < 5 && s.group !== "solo" && !(a.want > 0.05) && cell(x, y + size * 0.3 + 1.5) === 5)) { if (!a.seat || a.seat.x !== a.x || a.seat.n !== plants.list) a.seat = { x: a.x, n: plants.list, at: plants.list ? perch(plants.list, a) : null }; if (a.seat.at) a.foot = a.seat.at[1]; } else a.seat = null;
      // On a stem or a wall it holds on with all its feet and the head leads: up or down, not flat in the air.
      const legs = !a.flying && !a.water && !a.dug && !a.hang && s.group !== "solo" && s.group !== "agua" && a.state !== 5, stem = legs && (a.cling || holds(x, y) || holds(x - size * 0.3, y) || holds(x + size * 0.3, y)), v = Math.abs(a.my || 0), u = Math.abs(a.mx || 0);
      const low = stem && size > 3 && !(a.my < -0.004) && [0.3, 0.42, 0.54].some(k => { const c = cell(x, y + size * k + 1), d = cell(x, y + size * k + 2); return (c === 1 || c === 6) && (d === 1 || d === 6 || y + size * k + 3 > now.h); });      // down on the ground it stands on its feet again
      if (!stem || low) { a.up = 0; if (low && !holds(x, y)) a.cling = false; } else if (v > 0.004 && v > u * 1.4) a.up = a.my < 0 ? 1 : -1; else if (u > 0.004 && u > v * 1.4) a.up = 0; else if (a.cling && u < 0.002) a.up = a.up || 1; if (a.up) { a.foot = null; a.slope = 0; a.seat = null; a.cling = true; }
      a.floor = a.foot != null && a.foot < size * 0.3 && !a.seat ? a.foot : ground(x, y, size + 6);
      next.set(id, a);
    }
    animals = next;
    for (const [x, y, text] of i.labels || []) if (labels.length < 40) labels.push({ x, y, text, t: time });
    if (i.bolts && i.bolts.length) {
      let line = [];
      for (let k = 0; k < i.bolts.length; k += 2) { if (i.bolts[k] < 0) { if (line.length) bolts.push({ line, t: time }); line = []; } else line.push([i.bolts[k], i.bolts[k + 1]]); }
      if (line.length) bolts.push({ line, t: time });
      if (!calm.matches) flash = 1;
    }
    // the same light as in shaders.js
    const e = Math.sin((i.time - 0.25) * 6.2832), day = clamp((e + 0.12) / 0.47, 0, 1), dusk = Math.exp(-(((e - 0.04) / 0.2) ** 2)), grey = i.weather > 3 ? 0.75 : i.weather > 1 ? 0.5 : 0, s = i.day * (1 - grey * 0.45) * 0.57;
    ambient = [mix(0.23 + 0.12 * dusk, 0.44, day), mix(0.32 + 0.04 * dusk, 0.48, day), mix(0.50 + 0.05 * dusk, 0.54, day)];
    sun = [s, mix(0.95, 0.62, dusk) * s, mix(0.86, 0.38, dusk) * s];
  }

  // A long fish at a bank is shown further out in the water, by as much of it as would stick in the ground.
  const LONG = new Set(["fish", "predfish", "shark", "whale", "dolphin", "ray", "eel"]);
  function clear(a) {
    const half = a.size * 0.7, step = Math.max(0.5, half / 6); let l = 0, r = 0; for (let d = step; d <= half; d += step) { if (!r && cell(a.x + d, a.y) === 1) r = half - d + step; if (!l && cell(a.x - d, a.y) === 1) l = half - d + step; }
    return l && r ? (l - r) / 2 : l - r;
  }
  // Something to climb: a plant or a firm wall. Loose grains are none, whoever stands in a heap stands on its slope.
  const holds = (x, y) => { const c = cell(x, y); if (c !== 1) return c === 5; const k = now.pix[((y | 0) * now.w + (x | 0)) * 4 + 3] & 31; return k !== 1 && k !== 5; };
  const cell = (x, y) => { x |= 0; y |= 0; return x < 0 || y < 0 || x >= now.w || y >= now.h ? 0 : now.pix[(y * now.w + x) * 4 + 3] >> 5; };
  const under = (x, y) => cell(x, y) === 2;
  // How far below its middle an animal of the land finds the ground, or null in the air.
  function ground(x, y, size) { const end = size * 0.6 + 3; for (let d = 0; d < end; d++) { const c = cell(x, y + d); if (c === 1 || c === 6) return d; } return null; }

  // The light that things of hands are seen in: what light() tells, with all of its darkness; never quite black, a deep blue is left.
  const DEEP = [0.045, 0.06, 0.10];
  function lamp(x, y) { const l = light(x, y, false); return [0, 1, 2].map(k => clamp((l[k] - 0.05) * 1.22 * l[3], DEEP[k], 1)); }
  // Is there a wall of hands behind? Shadows fall on it, away from the strongest light: [dx, dy, how dark], in cells.
  function cast(x, y) {
    if (!now.aux || !now.aux[(clamp(y >> 2, 0, now.ch - 1) * now.cw + clamp(x >> 2, 0, now.cw - 1)) * 4 + 3]) return null;
    const v = (a, b) => { const l = lamp(x + a, y + b); return l[0] + l[1] + l[2]; }, gx = v(-7, 0) - v(7, 0), gy = v(0, -7) - v(0, 7), n = Math.hypot(gx, gy, 0.25), here = v(0, 0); return [gx / n * 1.7, Math.max(-0.5, gy / n * 1.2 + 0.35), clamp(here * 0.42, 0, 0.6)];
  }
  // Red, green, blue, and how much of any light gets there at all: 0 deep in a cave, 1 under the sky, by night too.
  function light(x, y, water) {
    const o = (clamp(y >> 2, 0, now.ch - 1) * now.cw + clamp(x >> 2, 0, now.cw - 1)) * 4, l = now.light, r = Math.sqrt(l[o] / 255);
    const lit = [0, 1, 2].map(k => Math.max(0.2, (ambient[k] * (0.45 + 0.55 * r) + sun[k] * r + l[o + 1 + k] / 255 * 1.45 + 0.06 + 0.105 * r + flash * 0.3)) * (water ? [0.72, 0.9, 1][k] : 1) * 1.02);
    lit.push(water ? 1 : clamp(Math.max(r * 3, Math.max(l[o + 1], l[o + 2], l[o + 3]) / 255 * 5), 0.05, 1)); return lit;
  }

  // Crates, balls, wheels and what ties them; at(x, y, sx, sy, turn) sets the canvas, in cells.
  function paintBodies(g, things, ties, at) {
    if (ties.length) { at(0, 0, 1, 1); drawTies(g, ties); }
    for (const [kind, x, y, r, angle, hx, hy, id] of things) if (kind !== 9 && kind !== 10) {
      if (kind === 14 || kind === 19) { at(x, y, 1, 1, angle); drawPlate(g, hx, hy); continue; }
      if (hx) { at(x, y, 1, 1, angle); drawBox(g, kind, hx, hy, angle); continue; }
      if (kind > 10) { at(x, y, 1, 1, angle); drawWheel(g, kind, r, angle); continue; }
      const press = calm.matches ? null : plants.contacts.pressed("b" + id), squeeze = () => { if (press) { g.rotate(press[0]); g.scale(press[1], press[2]); g.rotate(-press[0]); } };      // an elastic ball flattens where it strikes
      at(x, y, r, r); squeeze(); if (kind !== 5) g.rotate(angle); drawBody(g, kind);
      at(x, y, r, r); squeeze(); shine(g, kind);
    }
  }

  function draw(cam, ratio, time, seconds, tool, still) {
    g = dots; g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, low.width, low.height);
    if (!now || !catalog) return;
    clock = seconds;
    const W = low.width / ratio, H = low.height / ratio, z = cam.z, f = clamp((time - at) / gap, 0, 1);
    const X = x => (x - cam.x) * z + W / 2, Y = y => (y - cam.y) * z + H / 2;
    const seen = (x, y, r) => { const a = X(x), b = Y(y), d = r * z; return a > -d && b > -d && a < W + d && b < H + d; };
    const place = (x, y, sx, sy, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn); g.setTransform(ratio * sx * c, ratio * sx * s, -ratio * sy * s, ratio * sy * c, ratio * X(x), ratio * Y(y)); };


    plants.draw(g, cam, W, H, ratio, calm.matches ? 0 : seconds, light, now.info.wind || 0, still);
    drawDetail(g, now, catalog, cam, W, H, ratio, light, calm.matches ? 0 : seconds);
    // things glide between two pictures of the engine, as animals do
    const old = new Map((before?.info.bodies || []).map(b => [b[7], b])), part = still ? 1 : f, near2 = (a, b) => Math.abs(a - b) < 14, turned = (a, b) => { const d = (b - a) % TAU; return Math.abs(d) > 2 ? b : a + d * part; };
    const things = (now.info.bodies || []).map(b => { const o = old.get(b[7]); return o && near2(o[1], b[1]) && near2(o[2], b[2]) ? [b[0], mix(o[1], b[1], part), mix(o[2], b[2], part), b[3], turned(o[4], b[4]), ...b.slice(5)] : b; }), ends = before?.info.ties;
    const lines = (now.info.ties || []).map((t, k) => { const o = ends?.length === now.info.ties.length ? ends[k] : null; return o && [0, 1, 2, 3].every(q => near2(o[q], t[q])) ? [...[0, 1, 2, 3].map(q => mix(o[q], t[q], part)), ...t.slice(4)] : t; });
    const ties = lines.filter(t => t[4] !== 1 && (seen(t[0], t[1], 20) || seen(t[2], t[3], 20)));
    const scaled = (x, y, sx, sy, turn) => place(x, y, sx * z, sy * z, turn);
    paintBodies(g, things.filter(b => seen(b[1], b[2], b[3] * 3)), ties, scaled);
    if (now.info.falls?.length || felt) { felt = now.info.falls?.length; drawTimber(g, now.info.falls || [], catalog.plants, clamp(time - painted, 0, 60), light, (x, y, a) => place(x, y, z, z, a)); }
    const kit = guest && { X, Y, z, ratio, W, H, f: part, t: seconds, light, lamp, cast, cell, seen, at: (x, y) => place(x, y, z, z) }; guest?.back(g, kit);

    const webs = (now.info.webs || []).filter(w => seen((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, 32)), nests = (now.info.nests || []).filter(n => seen(n[0], n[1], 6)), glow = (x, y) => light(x, y, false);
    if (nests.length) { place(0, 0, z, z); const earth = n => { if (n[2] < 4) return n; let y = n[1] - 2 | 0; while (y < n[1] + 7 && !(cell(n[0], y) === 1 && cell(n[0], y + 1) === 1 && cell(n[0] - 1, y + 1) === 1 && cell(n[0] + 1, y + 1) === 1)) y++; return [n[0], y - 0.2, ...n.slice(2)]; }; drawNests(g, nests.map(earth), glow, z, calm.matches ? 0 : seconds); }
    if (webs.length) { place(0, 0, z, z); drawWebs(g, webs, z, glow, calm.matches ? 0 : seconds, now.info.wind || 0); }

    plants.press = now.info.press || [];
    plants.passers = calm.matches ? [] : [...animals.values()].filter(a => a.size > 3 && !a.dug && a.want > 0.05).map(a => [a.x, a.y, a.size, a.mx || 0]);
    let count = 0; spent = 0; const ms = clamp(time - painted, 0, 60), ease = t => 1 - Math.exp(-ms / t); painted = time;
    for (const a of animals.values()) {
      const xWas = a.xs ?? a.x0, yWas = a.ys ?? a.y0, x = a.xs = mix(a.x0, a.x, f), y = a.ys = mix(a.y0, a.y, f), px = a.size * z, s = catalog.animals[a.sp];
      if (!s || a.inside) continue;
      const shape = a.shape, form = shapeFor(shape), swims = WATER.has(shape) && (s.group === "agua" || shape !== s.shape), air = a.flying, leap = swims && !a.water && (a.state === 1 || cell(a.x, a.y + a.size * 0.4 + 1.5) === 0);
      const loose = !swims && !air && !a.water && !a.dug && !a.cling && a.foot == null, feet = a.hang ? -form.foot : form.foot;
      const paws = !swims && !air && !loose && !a.water || swims && CRAWLS.has(shape) && a.floor != null && a.floor < a.size * 0.7, goes = a.state === 4 ? 0 : air || leap ? 1 : paws && a.want > 0.015 ? Math.max(0.5, a.want) : a.want || 0, was = a.go;      // who walks slowly takes few steps, but whole ones
      a.go = mix(a.go, goes, ease(goes > a.go ? 160 : 420));
      a.face = leap && a.run || a.dir;      // it turns round at once; in a leap the head leads the arc
       a.turn = mix(a.turn, leap ? a.tilt * 2.2 : swims || air || a.dug ? a.tilt || 0 : a.foot != null && !a.hang ? a.slope * a.dir : 0, ease(leap ? 90 : 260));
      a.side = mix(a.side || 0, a.seat?.at ? a.seat.at[0] : LONG.has(shape) && a.water ? clear(a) : 0, ease(260));
      // The engine keeps its middle out of a wall; its head and its rump are kept out here.
      let out = 0; if (a.size > 3 && !swims && !air && !a.water && !a.dug && !a.inside && s.group !== "solo") { const reach = a.size * (a.up ? 0.24 : 0.44), h = a.up ? 0 : a.size * 0.06, into = d => { for (let u = 1; u <= reach; u++) if (cell(x + d * u, y - h) === 1 && cell(x + d * u, y - h - 1) === 1) return reach - u + 1; return 0; }, l = into(-1), r = into(1); out = l && r ? (l - r) / 2 : l - r; } a.shift = mix(a.shift || 0, out, ease(120));
      const seat = a.foot != null ? a.foot - feet * a.size + (a.seat?.at ? 0 : 0.45 + (a.state === 4 ? 0.045 * a.size : 0)) : 0;
      // The body hangs on its legs as on springs: it follows the ground late, goes a little too far and settles.
      if (a.size > 3 && a.foot != null && !still && !calm.matches) { const w = 26 - Math.min(12, a.size * 0.6); for (let k = 0; k < 3; k++) { const d = ms / 3000; a.sv = ((a.sv || 0) + (seat - a.sink) * w * w * d) * Math.exp(-2 * 0.55 * w * d); a.sink += a.sv * d; } a.sink = clamp(a.sink, seat - 2.5, seat + 1.2); } else { a.sink = mix(a.sink, seat, ease(120)); a.sv = 0; } a.lift = mix(a.lift || 0, loose ? 1 : 0, ease(110)); a.wing = mix(a.wing ?? +air, +air, ease(130)); const curve = swims ? clamp(((a.tilt || 0) - a.turn) * 1.6, -0.8, 0.8) : 0; a.curve = mix(a.curve || 0, curve, ease(200)); a.fear = mix(a.fear || 0, a.state === 2 ? 1 : 0, ease(260)); a.bolt = (a.bolt || 0) * Math.exp(-ms / 150); if (swims) { a.curve = clamp(a.curve + a.bolt * 0.5 * (a.own[1] < 0.5 ? 1 : -1) + (a.hooked ? Math.sin(clock * 19 + a.seed) * 0.5 : 0), -1.2, 1.2); if (a.hooked) a.go = Math.max(a.go, 0.9); else if (a.keen) a.go = Math.max(a.go, 0.35); }
      if (a.lift > 0.5) a.fell = 1; else if (!loose) a.fell = (a.fell || 0) * Math.exp(-ms / 110);
      // Who walks or crawls turns its legs by the way it makes, never by the clock; a fish beats its tail so, too,
      // and sculls a little at rest. Wings follow the clock.
      if (!calm.matches && !still) {
        const way = Math.min(a.size, Math.hypot(x - xWas, y - yWas)), walks = paws;
        const turns = air || leap || loose ? ms / 1000 * mix(form.slow, form.fast, a.go) * clamp(1.5 - a.size * 0.05, 0.8, 1.4) * (0.88 + a.own[0] * 0.24) : Math.min(ms / 1000 * 5, way / (a.size * (walks ? (STRIDE[shape] || 0.29) * clamp(a.go * 2, 0.3, 1) : 0.62))) + (walks ? 0 : ms / 1000 * form.slow * 0.6);
        const step = a.ph / Math.PI | 0; a.ph = (a.ph + TAU * turns) % (TAU * 5);
        if (paws && !swims && a.foot != null && a.size > 2.5 && px > 9 && (a.ph / Math.PI | 0) !== step) plants.contacts.tread(x + a.dir * a.size * (step & 1 ? 0.2 : -0.14), y + a.foot, a.size, way / Math.max(1, ms) * 1000, a.dir);
        chain(a, y + a.sink, px); stains(a, s, x, y, swims, ms);
      }
      if (!seen(x, y, a.size)) continue;
      const buried = a.size < 3.5 && !a.water && !air && (a.dug || cell(x, y - a.size - 1) === 1 && cell(x, y + a.size + 1) === 1 && cell(x, y - a.size - 4) === 1), near = buried ? clamp((px - 15) / 13, 0, 1) : 1; if (near < 0.02) continue;      // small life inside the earth, and its eggs, is seen only from near
      const t = calm.matches ? a.seed : clock + a.seed, lit = light(x, y, a.water);
      if (a.floor != null && !air && !a.dug && !a.hang && !a.cling && px > 4) shadow(X(x + a.side + a.shift), Y(y + a.floor + 0.4), px, clamp(1 - (a.floor - form.foot * a.size) / (a.size * (swims ? 1 : 0.5) + 5), 0, 1) * clamp((px - 4) / 8, 0, 1), ratio, a.foot != null ? a.slope : 0, now.info.time ?? 0.5, Math.max(lit[0], lit[1], lit[2]));
      const bob = swims && a.floor > a.size * 0.5 ? Math.sin(t * 1.3) * 0.02 * (1 - a.go) : 0, stands = ["jelly", "star", "urchin", "clam", "seahorse", "fanworm", "gardeneel"].includes(shape);
      g.globalAlpha = near;
      const bite = a.state === 1 && a.go < 0.4 && HUNTER.has(shape) ? Math.max(0, Math.sin(t * 5.5)) ** 8 * 0.1 : 0;      // a short lunge at the prey
      const flier = air && (shape === "bird" || shape === "parrot" || shape === "owl"), rests = flier ? glideOf(s.key, a.ph) : 0, sway = flier ? wave(buildOf(s.key).glide, a.ph) : 0, [ax, ay, tilt, wide, high] = act(a, shape, t, ms, feet); if (a.stuck && !calm.matches) a.turn += Math.sin(t * 23) * 0.09 * Math.max(0, Math.sin(t * 1.7));      // it struggles by fits
      a.bend = clamp(a.turn, leap ? -1.1 : -0.6, leap ? 1.1 : 0.6) + tilt - (a.rise = mix(a.rise || 0, a.up || 0, ease(110))) * 1.42; let hx = 0, hy = 0;
      a.hung = mix(a.hung || 0, a.hooked ? a.water ? 0.4 : 1.25 : 0, ease(220)); if (a.hooked) { a.bend -= a.hung; const m = 0.42 * a.size * a.dir, turn = a.bend * a.dir; hx = m - m * Math.cos(turn); hy = -m * Math.sin(turn); }      // it hangs by its mouth
      // It leans back when it starts and dips its head when it stops.
      a.push = mix(a.push || 0, paws ? clamp((goes - was) * (goes > was ? 1 : 0.8), -1, 1) : 0, ease(90)); if (!swims && !air) a.bend -= a.push * 0.13;
      const spot = [x + a.side + a.shift + hx + (bite + ax) * a.size * a.dir, y + a.sink + hy + (bob + ay + sway) * a.size, px * (stands ? 1 : a.face) * (1 + bite * 0.5) * wide * (0.94 + a.own[1] * 0.12), px * high * (0.92 + a.own[2] * 0.14), stands ? 0 : a.bend * a.dir];
      // Its shadow lies on the leaf, stem or thing behind it, close when it sits there and further off in flight.
      const cast = a.pic?.dark || a.desk?.dark; if (cast && px > 4 && !buried) { const off = air || leap ? 0.16 * a.size + 0.8 : swims ? 0.10 * a.size + 0.3 : 0.05 * a.size + 0.16; g.globalCompositeOperation = "source-atop"; g.globalAlpha = (air ? 0.26 : 0.46) * clamp((px - 4) / 8, 0, 1) * clamp((lit[0] + lit[1] + lit[2]) / 2.4, 0.35, 1); place(spot[0] + Math.cos(((now.info.time ?? 0.5) - 0.25) * TAU) * off, spot[1] + off * 0.85, ...spot.slice(2)); lay(cast); g.globalCompositeOperation = "source-over"; g.globalAlpha = near; }
      place(...spot);
      if (leap) drops(g, t); if (a.dug && a.go > 0.15 && px > 26 && !calm.matches) crumbs(g, t, Math.min(1, a.go * 1.5));
      const shade = buried || a.dug ? clamp(1 - (lit[0] + lit[1] + lit[2]) / 3, 0.45, 0.8) : clamp(1 - (lit[0] + lit[1] + lit[2]) / 3 * lit[3], 0, lit[3] < 1 ? 0.93 - 0.31 * lit[3] : 0.62 - 0.22 * (now.info.day || 0)), pose = { ph: a.ph, go: a.go, state: a.state, t, shape, young: a.age < 0.25, old: a.age > 0.72, fly: a.wing, air: a.lift, wet: a.water && !swims, hang: a.hang, fear: a.fear, glide: rests, bend: a.curve, kin: a.burnt > 0.3 ? 9 : a.mud > 0.4 ? 8 : a.coat ? 4 + a.coat : a.own[0] * 5 | 0, px };
      if (px > 40 && paws && a.foot != null && !a.seat?.at) { pose.ground = footing(a, x, y, ms); pose.tail = a.links?.map(l => clamp((l.y - y - a.sink) / a.size * 256, -26, 26)); }
      if (px > 110 || px > 40 && busy < 9) { count++; live(a, s, pose, px * ratio, shade); } else { small(a, s, pose, a.go, px * ratio, shade); }
      if (a.soak > 0.05 && !a.water && !swims) { const d = a.pic?.dark || a.desk?.dark; if (d) { g.globalAlpha = 0.30 * a.soak; lay(d); g.globalAlpha = 1; } if (a.soak > 0.45 && px > 16) drops(g, t); }
      if (a.foot != null && !a.hang && !a.seat?.at && !a.rise && !swims && !a.dug && px > 12) tuft(a, x, y + (a.floor ?? form.foot * a.size), z, X, Y, ratio);
      g.globalAlpha = 1; a.song = mix(a.song || 0, a.sings ? 1 : 0, ease(300)); if (a.song > 0.03 && px > 12) { place(x + a.side, y + a.sink, px * Math.sign(a.face || 1), px); drawCall(g, shape === "frog", a.song, calm.matches ? 0.6 : t, s.c2, shade, px); }
      if (a.load && s.shape === "ant" && px > 8) { const c = catalog.materials[a.load]?.color; if (c) { place(x + a.size * 0.52 * a.dir, y + a.sink - a.size * 0.04, px, px); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 0.13, 0.1, 0.4, 0, 7); g.fill(); g.fillStyle = `rgba(14,34,58,${shade})`; g.fill(); } }
    }

    guest?.front(g, kit);
    turn++; busy = busy < 9 ? count : crowd(cam, W, H);
    blooms(z, X, Y, ratio); microbes(z, ms, seen, X, Y, ratio, W, H, null);
    rays(z, f, X, Y, ratio);
    if (now.info.hook) { const h = now.info.hook, o = before?.info.hook, q = o ? [mix(o[0], h[0], f), mix(o[1], h[1], f), h[2], h[3]] : h; drawRod(g, q, X, Y, z, W, ratio, cell, ms, calm.matches ? 0 : seconds); } else stow();
    if (tool?.ghost) drawGhost(g, scaled, tool.ghost[0], tool.ghost[1], ground);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    lightning(time, X, Y, z);
    flash = flash < 0.02 ? 0 : flash * 0.86;
  }
  // What lies above the finished picture.
  function drawAbove(cam, ratio, time, tool) {
    g = sharp; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); if (!now || !catalog) return;
    const W = canvas.width / ratio, H = canvas.height / ratio, z = cam.z, X = x => (x - cam.x) * z + W / 2, Y = y => (y - cam.y) * z + H / 2;
    if (tool?.lens) microbes(z, 0, () => false, X, Y, ratio, W, H, tool);
    g.setTransform(ratio, 0, 0, ratio, 0, 0); floating(time, X, Y); marks(tool, X, Y, z);
    guest?.above(g, { X, Y, z, ratio, W, H, f: clamp((time - at) / gap, 0, 1), t: clock, light, cell, at: (x, y) => g.setTransform(ratio * z, 0, 0, ratio * z, ratio * X(x), ratio * Y(y)) });
  }

  // Some blades of the grass it walks through pass before its legs: the same blades that stand there, taken from the
  // layer of the plants. Which ones is fixed to the place, so they stay when the animal goes on.
  function tuft(a, x, y, z, X, Y, ratio) {
    const grass = plants.layer(); if (!grass) return; g.setTransform(1, 0, 0, 1, 0, 0);
    const wide = a.size * 0.5, step = 0.4, low = Math.round(Y(y + 0.8) * ratio), W = grass.width, H = grass.height;
    for (let k = Math.floor((x - wide) / step); k <= (x + wide) / step; k++) {
      const r = Math.abs(Math.sin(k * 127.1) * 43758.5) % 1; if (r < 0.60) continue;
      const left = Math.round(X(k * step) * ratio), right = Math.round(X((k + 1) * step) * ratio), top = Math.round(low - (a.size * (0.10 + 0.20 * r) + 0.8) * z * ratio);
      if (right <= left || left < 0 || right > W || top < 0 || low > H || low <= top) continue; g.drawImage(grass, left, top, right - left, low - top, left, top, right - left, low - top);
    }
  }

  // How many near animals are in view: with nine or more, only the largest are painted live.
  let busy = 0;
  const crowd = (cam, W, H) => { let n = 0; for (const a of animals.values()) if (a.size * cam.z > 40 && Math.abs(a.x - cam.x) * cam.z < W / 2 && Math.abs(a.y - cam.y) * cam.z < H / 2) n++; return n < 7 ? n : 9; };
  // Painting an animal is dear: painters do it apart (studio.js). An animal is shown as it was last painted until
  // its new picture comes; one that has none yet borrows the last one of its species, and its own is ordered at once. Without painters all of them together get
  // a few ms for each picture of the page.
  const ENOUGH = 1.6; let spent = 0, turn = 0;
  const looks = new Map(), room = a => alone() ? spent < ENOUGH || !shows(a) : free() || !shows(a), shows = a => a.pic || a.desk?.bench;      // looks: a picture of each species
  const timed = f => { const t = performance.now(); f(); spent += performance.now() - t; };
  const lay = p => g.drawImage(p, -0.75, -0.75, 1.5, 1.5);
  // Near animals are painted anew again and again, each on a picture of its own that can be darkened alone.
  function live(a, s, pose, size, shade) {
    const e = Math.min(900, Math.ceil(size * 1.5 / 32) * 32), d = a.desk ||= { bench: null, at: -9, busy: false };
    if (!d.busy && room(a) && (d.at < 0 || turn - d.at > 1 + Math.min(4, busy >> 1))) {
      d.busy = true; d.at = turn; timed(() => order({ s, pose, e, wash: KIN[pose.kin], apart: true }, p => { d.busy = false; if (!p) return; d.bench?.close?.(); d.dark?.close?.(); d.bench = p.body; d.dark = p.dark; }));
    }
    if (d.bench) { a.pic = null; shaded({ body: d.bench, dark: d.dark }, shade); } else borrowed(a, s, shade);
  }
  const KIN = ["rgba(255,196,110,.13)", "rgba(40,30,30,.13)", null, "rgba(120,190,230,.13)", "rgba(255,244,220,.15)", "rgba(255,250,244,.72)", "rgba(16,14,20,.62)", "rgba(240,176,40,.5)", "rgba(96,66,38,.42)", "rgba(18,14,14,.62)"];      // three mutants, one covered with earth, one singed
  // Small animals are many: each pose is painted once and kept, with a dark copy for the shade.
  const SHOAL = new Set(["fish", "predfish", "tadpole", "shrimp", "bird", "mouse", "frog"]), poses = new Map(), asked = new Set(), ROOM = 18e6; let kept = 0, scene = "";      // kept: pixels in all the pictures
  function small(a, s, pose, go, size, shade) {
    const pace = go > 0.55 ? 2 : go > 0.12 ? 1 : 0, e = size > 60 ? 224 : size > 26 ? 128 : 64, steps = e > 128 ? 16 : e > 64 ? 12 : 8, phase = (pose.ph / TAU % 1) * steps | 0, up = pose.fly > 0.5 ? 1 : 0, loose = pose.air > 0.5 ? 1 : 0, fear = e > 64 ? Math.round(pose.fear) : 0, glide = Math.round(pose.glide), bend = e > 128 ? Math.round(pose.bend * 3.4) / 3.4 : e > 64 ? Math.round(pose.bend * 2.4) / 2.4 : 0, kin = pose.kin > 4 ? pose.kin : SHOAL.has(pose.shape) && e > 64 ? [1, 2, 3, 2, 4][pose.kin] : 2, lamp = pose.shape === "firefly" ? (pose.t * 2.4 / TAU % 1) * 12 | 0 : -1;
    const mode = pose.state === 3 || pose.state === 6 ? 0 : pose.state, key = `${s.key} ${pose.shape} ${mode} ${pace} ${phase} ${e} ${up}${loose}${+pose.wet}${+pose.hang} ${fear}${glide} ${lamp} ${bend} ${kin} ${e > 64 ? +pose.young - +pose.old : 0}`;
    const p = poses.get(key);
    if (!p && !asked.has(key) && room(a)) {
      asked.add(key); const { px, ...rest } = pose;
      timed(() => order({ s, e, wash: kin === 2 ? null : KIN[kin], apart: true, pose: { ...rest, young: rest.young && e > 64, old: rest.old && e > 64, go: pace / 2, ph: (phase + 0.5) / steps * TAU, t: lamp >= 0 ? (lamp + 0.5) / 12 * TAU / 2.4 : WATER.has(pose.shape) ? phase : 0.9, fly: up, air: loose, fear, glide, bend, px: Math.min(size, e / 1.5) } }, p => {
        asked.delete(key); if (!p) return;
        if (kept > ROOM) for (const [k, o] of poses) { poses.delete(k); kept -= o.e ** 2 * 1.25; if (kept < ROOM * 0.7) break; }
        poses.set(key, { body: p.body, dark: p.dark, e }); kept += e * e * 1.25;
      }));
    }
    if (p) { a.pic = p; looks.set(s.key + pose.shape, p); if (a.desk && !a.desk.busy) { a.desk.bench?.close?.(); a.desk.dark?.close?.(); a.desk = null; } }
    if (!a.pic && a.desk?.bench) shaded({ body: a.desk.bench, dark: a.desk.dark }, shade); else borrowed(a, s, shade);
  }
  function borrowed(a, s, shade) { const p = a.pic || looks.get(s.key + a.shape); if (p) shaded(p, shade); }
  function shaded(p, shade) {
    lay(p.body); if (shade <= 0.04) return;
    const whole = g.globalAlpha; g.globalAlpha = shade * whole; lay(p.dark); g.globalAlpha = whole;
  }
  // How far, in lengths of its body, an animal gets with one turn of its legs or one wave of its body.
  // The heights of the ground under the feet, for the painters: see sole() in reefshell.js.
  function footing(a, x, y, ms) {
    const q = a.under ||= [0, 0, 0, 0, 0], plane = y + a.foot, reach = Math.max(1.5, a.size * 0.12), k0 = 1 - Math.exp(-ms / 70), firm = (u, v) => { const c = cell(u, v); return c === 1 || c === 6; };
    for (let k = 0; k < 5; k++) { const dx = (k - 2) * 50 / 256 * a.size * a.dir, base = plane + Math.tan(a.slope) * dx; let d = 0; for (let e = -reach; e <= reach; e += 0.5) if (firm(x + dx, base + e) && firm(x + dx, base + e + 1)) { d = Math.floor(base + e) - base; break; } q[k] += (clamp(d / a.size * 256, -24, 24) - q[k]) * k0; }
    return [...q];
  }
  // The tail as a chain: each point keeps its way (Verlet) and is held near the one before it.
  function chain(a, y, px) {
    if (px < 40 || !TAILS.has(a.shape)) { a.links = null; return; } const q = a.links ||= [0, 1, 2, 3].map(() => ({ y, o: y })); let top = y;
    for (const l of q) { const v = (l.y - l.o) * 0.88; l.o = l.y; l.y += v + (top - l.y) * 0.24; const m = a.size * 0.05; l.y = clamp(l.y, top - m, top + m); top = l.y; }
  }
  // It leaves the water wet, the earth dirty and the fire singed; water washes it, time dries it.
  function stains(a, s, x, y, swims, ms) {
    if (swims) return; const s_ = ms / 1000; a.soak = a.water ? 1 : Math.max(0, (a.soak || 0) - s_ / 9);
    a.mud = a.water ? 0 : (a.dug || a.stuck) && s.group !== "solo" ? 1 : Math.max(0, (a.mud || 0) - s_ / 30);
    a.burnt = a.water ? 0 : cell(x, y) === 4 || cell(x + a.size * 0.4, y) === 4 || cell(x - a.size * 0.4, y) === 4 ? 1 : Math.max(0, (a.burnt || 0) - s_ / 60);
  }
  const TAILS = new Set(["mouse", "squirrel", "molerat", "lizard", "salamander"]);
  const STRIDE = { mouse: 0.41, squirrel: 0.41, hedgehog: 0.41, bird: 0.31, hen: 0.31, owl: 0.31, spider: 0.29, lizard: 0.354, salamander: 0.354, grasshopper: 0.25, scorpion: 0.27, firefly: 0.31, bug: 0.31, ant: 0.31, worm: 0.34, caterpillar: 0.30, snail: 0.34, slug: 0.34, centipede: 0.22 }, CRAWLS = new Set("crab lobster isopod snail slug worm star shrimp axolotl salamander octopus".split(" "));
  let blot = null, gloom = null;
  // Dark earth around who digs, so that it reads against the brown.
  function halo(x, y, px, ratio) {
    if (!gloom) { gloom = document.createElement("canvas"); gloom.width = gloom.height = 96; const k = gloom.getContext("2d"), r = k.createRadialGradient(48, 48, 6, 48, 48, 48); r.addColorStop(0, "rgba(20,10,6,.62)"); r.addColorStop(0.55, "rgba(20,10,6,.4)"); r.addColorStop(1, "rgba(20,10,6,0)"); k.fillStyle = r; k.fillRect(0, 0, 96, 96); }
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.drawImage(gloom, x - px * 0.66, y - px * 0.42 + px * 0.08, px * 1.32, px * 0.84);
  }
  // On the ground under it: a wide soft one that the sun pushes to the other side, and a dark core where the feet stand.
  function shadow(x, y, px, near, ratio, slope, hour, lit) {
    if (near < 0.05) return;
    if (!blot) { blot = document.createElement("canvas"); blot.width = 128; blot.height = 32; const k = blot.getContext("2d"); k.scale(1, 0.25); const r = k.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(6,14,18,.8)"); r.addColorStop(0.5, "rgba(6,14,18,.36)"); r.addColorStop(1, "rgba(6,14,18,0)"); k.fillStyle = r; k.fillRect(0, 0, 128, 128); }
    const day = clamp(Math.sin((hour - 0.25) * TAU) * 3, 0, 1), away = clamp(Math.cos((hour - 0.25) * TAU), -1, 1) * day, w = px * (0.86 + 0.4 * (1 - near) + 0.3 * Math.abs(away)), core = px * 0.56, dim = clamp(0.35 + lit * 0.65, 0.35, 1), cs = Math.cos(slope), sn = Math.sin(slope);
    g.setTransform(ratio * cs, ratio * sn, -ratio * sn, ratio * cs, x * ratio, y * ratio);
    g.globalAlpha = near * (0.30 + 0.28 * day) * dim; g.drawImage(blot, -w / 2 + away * px * 0.2, -w * 0.035, w, w * 0.15);
    g.globalAlpha = near ** 3 * 0.62 * dim; g.drawImage(blot, -core / 2, -core * 0.05, core, core * 0.13); g.globalAlpha = 1;
  }

  // Microbes are too small for the naked eye: they show from very near, in scenes about them, or inside
  // the lens, which enlarges its place. Places and headings follow slowly, so that they glide.
  let own = new Float32Array(0), kindOf = [];
  let aims = new Float32Array(0), seenOf = null;
  // The list has no ids and changes order when one dies: each microbe is matched with the one of its species
  // that was nearest to its place, so a drawing never jumps to another animal.
  function match(m, n) {
    const next = new Float32Array(n * 4), goal = new Float32Array(n * 2), kind = new Array(n), used = new Uint8Array(kindOf.length), grid = new Map(), key = (x, y) => (x >> 1) + (y >> 1) * 4096, wait = [];
    for (let k = 0; k < n; k++) {
      const o = k * 6, x = goal[k * 2] = (m[o + 2] | m[o + 3] << 8) / 32, y = goal[k * 2 + 1] = (m[o + 4] | m[o + 5] << 8) / 64; kind[k] = m[o];
      if (kindOf[k] === m[o] && Math.abs(aims[k * 2] - x) + Math.abs(aims[k * 2 + 1] - y) < 1.6) { used[k] = 1; next.set(own.subarray(k * 4, k * 4 + 4), k * 4); } else wait.push(k);
    }
    if (wait.length) for (let k = 0; k < kindOf.length; k++) if (!used[k]) { const q = key(aims[k * 2], aims[k * 2 + 1]); if (grid.has(q)) grid.get(q).push(k); else grid.set(q, [k]); }
    for (const k of wait) {
      const x = goal[k * 2], y = goal[k * 2 + 1]; let best = -1, d = 3;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const q of grid.get(key(x + i * 2, y + j * 2)) || []) if (!used[q] && kindOf[q] === kind[k]) { const e = Math.hypot(aims[q * 2] - x, aims[q * 2 + 1] - y); if (e < d) { d = e; best = q; } }
      if (best >= 0) { used[best] = 1; next.set(own.subarray(best * 4, best * 4 + 4), k * 4); } else next.set([x, y, k * 2.4 % 6.28, (k * 7919 % 97) * 10], k * 4);
    }
    own = next; aims = goal; kindOf = kind;
  }
  function follow(ms) {
    const m = now.microbes, n = m.length / 6 | 0, e = 1 - Math.exp(-ms / 300); if (seenOf !== m) { seenOf = m; match(m, n); }
    for (let k = 0; k < n; k++) {
      const q = k * 4, dx = aims[k * 2] - own[q], dy = aims[k * 2 + 1] - own[q + 1]; own[q] += dx * e; own[q + 1] += dy * e;
      if (Math.hypot(dx, dy) > 0.12) { let a = Math.atan2(dy, dx) - own[q + 2]; a = Math.atan2(Math.sin(a), Math.cos(a)); own[q + 2] += a * (1 - Math.exp(-ms / 700)); }
    }
    return n;
  }
  const SUBJECT = new Set(["petri", "sopa", "gota"]);
  function microbes(z, ms, seen, X, Y, ratio, W, H, tool) {
    const lens = S.tool === "lens" && tool && tool.lens || null, slide = SUBJECT.has(S.scene), open = slide ? clamp((z - 4) / 3, 0, 1) : clamp((z - 12) / 6, 0, 1);      // slide: the whole scene is under the microscope
    if (!open && !lens) return;
    const n = follow(ms), paint = (zoom, X, Y, inside, alpha, large = true) => {
      const least = large ? 15 : 2, full = large ? 11 : 2; let drawn = 0;
      for (let k = 0; k < n && drawn < 900; k++) {
        const kind = kinds[kindOf[k]], x = own[k * 4], y = own[k * 4 + 1]; if (!kind || !inside(x, y)) continue; drawn++;
        const px = (large ? kind.length : kind.real) * zoom; if (px < least) continue;      // a mere dash tells nothing
        const born = own[k * 4 + 3], seed = born / 10 | 0, t = calm.matches ? seed : clock * 0.5 + seed, a = own[k * 4 + 2]; g.globalAlpha = alpha * 0.92 * clamp((px - least) / full, 0, 1);
        g.setTransform(ratio * px * Math.cos(a), ratio * px * Math.sin(a), -ratio * px * Math.sin(a), ratio * px * Math.cos(a), ratio * X(x), ratio * Y(y));
        if (!large && px < 14) { const whole = g.globalAlpha; g.globalAlpha = whole * 0.7 * clamp((14 - px) / 7, 0, 1); g.fillStyle = kind.color; g.beginPath(); g.ellipse(0, 0, 0.34, 0.25, 0, 0, TAU); g.fill(); g.globalAlpha = whole; }      // a speck, until its form can be seen
        drawMicrobe(g, kind.shape, now.microbes[k * 6 + 1] & 1 ? "#d060b0" : kind.color, t, seed, now.microbes[k * 6 + 1]);
      }
      g.globalAlpha = 1;
    };
    if (open && slide && !lens) { g.setTransform(ratio, 0, 0, ratio, 0, 0); drawField(g, W, H, open * wetness(), S.cam, calm.matches ? 0 : clock); }
    const R = phone() ? 62 : 84, x0 = lens ? X(lens[0]) : 0, y0 = lens ? Y(lens[1]) : 0, under = (x, y) => lens && Math.hypot(X(x) - x0, Y(y) - y0) < R;
    if (open && !lens) paint(z, X, Y, (x, y) => seen(x, y, 3) && !under(x, y), open, slide);
    if (lens) {
      // A glass that enlarges everything under it alike: the ground, the animal and the microbes on it.
      const big = slide ? clamp(z * 2.4, 34, 160) : clamp(z * 4, 48, 1040), m = big / z, side = R * 2 / m, [cx, cy] = lens;
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.save(); g.beginPath(); g.arc(x0, y0, R, 0, TAU); g.clip();
      if (!glass) glass = document.createElement("canvas"); const e = glass.width = glass.height = Math.ceil(R * 2 * ratio), q = glass.getContext("2d");
      const under = under_(), k = under.width / W; q.imageSmoothingEnabled = false; q.drawImage(under, (x0 - R / m) * k, (y0 - R / m) * k, side * k, side * k, 0, 0, e, e);
      g.drawImage(glass, x0 - R, y0 - R, R * 2, R * 2);
      paint(big, x => x0 + (x - cx) * big, y => y0 + (y - cy) * big, (x, y) => Math.hypot(x - cx, y - cy) * big < R + 40, 1, slide); g.setTransform(ratio, 0, 0, ratio, 0, 0); g.restore();
      const edge = g.createRadialGradient(x0, y0, R * 0.8, x0, y0, R); edge.addColorStop(0, "rgba(234,246,244,0)"); edge.addColorStop(1, "rgba(234,246,244,.28)"); g.fillStyle = edge; g.beginPath(); g.arc(x0, y0, R, 0, TAU); g.fill(); g.strokeStyle = "rgba(234,246,244,.9)"; g.lineWidth = 2; g.stroke();
    }
  }
  let glass = null, guest = null;      // guest: what else is drawn among the animals (wild_scene.js): back, front and above
  // The window of the endless world has slid by (dx, dy) cells: all that is kept here moves with it.
  function slide(dx, dy) {
    for (const a of animals.values()) { for (const k of ["x", "x0", "xs"]) if (a[k] != null) a[k] += dx; for (const k of ["y", "y0", "ys"]) if (a[k] != null) a[k] += dy; for (const l of a.links || []) { l.y += dy; l.o += dy; } if (a.seat) { a.seat.x += dx; if (a.seat.at) a.seat.at = null; } }
    for (const l of labels) { l.x += dx; l.y += dy; } for (const b of bolts) b.line = b.line.map(([x, y]) => [x + dx, y + dy]); for (let k = 0; k < own.length; k += 4) { own[k] += dx; own[k + 1] += dy; } for (let k = 0; k < aims.length; k += 2) { aims[k] += dx; aims[k + 1] += dy; }
    if (!now) return; const i = now.info, both = p => [p[0] + dx, p[1] + dy]; now = { ...now, info: { ...i, bodies: i.bodies?.map(b => [b[0], b[1] + dx, b[2] + dy, ...b.slice(3)]), ties: i.ties?.map(t => [t[0] + dx, t[1] + dy, t[2] + dx, t[3] + dy, ...t.slice(4)]), hook: i.hook && [...both(i.hook), ...i.hook.slice(2)] } };
  }
  // A crowd of microbes colours its water, long before one of them can be seen: green soup, red tide, and at night
  // the blue light of noctiluca. One soft spot for each chunk of 4 x 4 cells.
  let tint = null, tintOf = null, glows = null;
  function blooms(z, X, Y, ratio) {
    const m = now.microbes, w = now.w >> 2, h = now.h >> 2; if (SUBJECT.has(S.scene) || !m || m.length < 60) return;
    if (tintOf !== m) {
      tintOf = m; tint ||= document.createElement("canvas"); glows ||= document.createElement("canvas"); const sum = new Float32Array(w * h * 5);
      for (let k = 0; k < m.length; k += 6) { const x = (m[k + 2] | m[k + 3] << 8) / 32, y = (m[k + 4] | m[k + 5] << 8) / 64, kind = kinds[m[k]], c = ((y >> 2) * w + (x >> 2)) * 5; if (!kind || c < 0 || c >= sum.length || cell(x, y) !== 2) continue; for (let q = 0; q < 3; q++) sum[c + q] += kind.rgb[q]; sum[c + 3]++; if (kind.glows) sum[c + 4]++; }
      for (const [to, at, most, full] of [[tint, 3, 0.42, 14], [glows, 4, 0.8, 5]]) {
        to.width = w; to.height = h; const q = to.getContext("2d"), d = q.createImageData(w, h);
        for (let c = 0; c < w * h; c++) { const o = c * 5, n = sum[o + at], a = clamp((n - 2) / full, 0, 1) * most; if (!a) continue; for (let b = 0; b < 3; b++) d.data[c * 4 + b] = at === 4 ? [70, 150, 255][b] : sum[o + b] / sum[o + 3]; d.data[c * 4 + 3] = a * 255; }
        q.putImageData(d, 0, 0);
      }
    }
    const put = c => { g.setTransform(ratio, 0, 0, ratio, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, X(0), Y(0), w * 4 * z, h * 4 * z); };
    put(tint); const night = clamp(1 - now.info.day * 1.6, 0, 1); if (night > 0.05) { g.globalCompositeOperation = "lighter"; g.globalAlpha = night; put(glows); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  }

  const RAYS = [["#bfd4ff", 1.3, 1], ["#c084ff", 1.4, 3], ["#ffb45c", 2.4, 1], ["#6fd0ff", 1.2, 2], ["#fff2b0", 1.4, 3]];
  function rays(z, f, X, Y, ratio) {
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
    const list = now.info.rays || [], many = clamp(260 / (list.length + 1), 0.45, 1), s = clamp(z / 2, 1, 3) * many;
    RAYS.forEach(([c, w, len], n) => {      // each kind in one stroke: a reactor has thousands
      const own = list.filter(r => r[0] === n); if (!own.length) return;
      const trail = (part, width, alpha) => { g.globalAlpha = alpha; g.lineWidth = width; g.beginPath(); for (const [, x, y, vx, vy] of own) { const a = X(x + vx * (f - 1)), b = Y(y + vy * (f - 1)); g.moveTo(a, b); g.lineTo(a - vx * z * part, b - vy * z * part); } g.stroke(); };
      g.strokeStyle = c; trail(len, w * s * 2, 0.30 * many); trail(len * 0.35, w * s, 1);
    });
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }

  function lightning(time, X, Y, z) {
    bolts = bolts.filter(b => time - b.t < 280);
    g.lineJoin = "round"; g.globalCompositeOperation = "lighter";
    for (const b of bolts) for (const [w, c] of [[9, "rgba(120,140,255,.25)"], [4, "rgba(190,205,255,.6)"], [1.6, "#ffffff"]]) {
      g.globalAlpha = 1 - (time - b.t) / 280; g.strokeStyle = c; g.lineWidth = w * clamp(z / 2.5, 0.8, 3); g.beginPath(); b.line.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.stroke();
    }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }

  function floating(time, X, Y) {
    labels = labels.filter(l => time - l.t < 1900);
    g.font = "650 13px 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.lineJoin = "round";
    for (const l of labels) {
      const f = (time - l.t) / 1900, y = Y(l.y) - 10 - 34 * (1 - (1 - f) ** 2);
      g.globalAlpha = Math.min(1, f * 10) * (1 - f ** 3); g.strokeStyle = "rgba(6,24,28,.8)"; g.lineWidth = 3.5; g.strokeText(l.text, X(l.x), y); g.fillStyle = "#eaf6f4"; g.fillText(l.text, X(l.x), y);
    }
    g.globalAlpha = 1; g.textAlign = "start";
  }

  // tool: { x, y, r, color, pin: [x, y] }, in cells; r 0 is a cross
  // What the animal under the lens remembers: a thin line to each place, paler the less sure it is.
  function memory(p, X, Y) {
    const kinds = { 1: ["#ffd166", "comida"], 2: ["#5cc8f2", "água"], 3: ["#ff6b5e", "perigo"], 4: ["#8fe388", "abrigo"] }, x0 = X(p.from[0]), y0 = Y(p.from[1]); g.save(); g.font = "600 11px system-ui, sans-serif"; g.textAlign = "center"; g.lineJoin = "round";
    for (const [kind, x, y, sure] of p.marks) {
      const k = kinds[kind]; if (!k) continue; const px = X(x), py = Y(y), far = Math.hypot(px - x0, py - y0); g.globalAlpha = 0.35 + 0.65 * sure;
      if (far > 24) { g.setLineDash([2, 6]); g.lineCap = "round"; g.lineWidth = 2; g.strokeStyle = k[0]; g.beginPath(); g.moveTo(x0 + (px - x0) * 14 / far, y0 + (py - y0) * 14 / far); g.lineTo(px - (px - x0) * 9 / far, py - (py - y0) * 9 / far); g.stroke(); g.setLineDash([]); }
      g.lineWidth = 3; g.strokeStyle = "rgba(6,24,28,.7)"; g.beginPath(); g.arc(px, py, 6, 0, 7); g.stroke(); g.fillStyle = k[0]; g.fill(); g.strokeText(k[1], px, py - 12); g.fillText(k[1], px, py - 12);
    }
    g.restore();
  }
  function marks(tool, X, Y, z) {
    if (!tool) return;
    const ring = (x, y, r, c) => { g.lineWidth = 3; g.strokeStyle = "rgba(6,24,28,.5)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = c; g.stroke(); };
    if (tool.pin) { const x = X(tool.pin[0]), y = Y(tool.pin[1]); ring(x, y, 7, "#eaf6f4"); g.fillStyle = "#ff7a59"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    if (S.memory) memory(S.memory, X, Y);
    if (tool.x != null) ring(X(tool.x), Y(tool.y), Math.max(4, tool.r * z), "rgba(234,246,244,.75)");
  }

  return { setCatalog, push, draw, drawAbove, paintBodies, who: id => animals.get(id), set guest(v) { guest = v; }, slide, part: time => clamp((time - at) / gap, 0, 1), light, cell, get shown() { return now; }, get microbes() { return own; }, get flash() { return flash; }, find(x, y) { let best = null, d = 1; for (const [id, a] of animals) { const e = Math.hypot(a.x - x, a.y - y) / (a.size * 0.55 + 1); if (e < d) { d = e; best = { id, ...a }; } } return best; }, clear() { animals.clear(); labels = []; bolts = []; } };
}
