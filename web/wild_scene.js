// Draws what the engine tells about "Sobreviver" among the animals of overlay.js: furniture behind, then drops,
// foes, the person and shots; above the finished picture the marks of the hand, numbers and bars.
import { S, clamp } from "./state.js";
import { mk, css, pale, rgb } from "./paint.js";
import { makePerson, figure, heldSprite, footAt } from "./wild_person.js";
import { paintBody, DAYLIGHT } from "./wild_body.js";
import { stepFoe, paintFoe, ownLight, forgetFoes } from "./wild_foes.js";
import { drawFixtures, drawDrop, drawShot, drawAim, drawStrains } from "./wild_things.js";
import { itemOf, halo, glows } from "./wild_items.js";
import { flame, sparks, gale } from "./wild_fire.js";
import { shove } from "./ambient.js";

const mix = (a, b, f) => a + (b - a) * f, calm = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)");
export const scene = { look: null, aim: 0, who: null, over: null };      // look: of the person; aim: angle of the hand, forward 0; over: cell under the pointer
let old = null, now = null, person = makePerson(), last = 0, shown = null, bits = [], numbers = [], dead = 0, foeAt = new Map();

export function pushScene(wild, tick) { old = now; now = wild; stepOf(wild, tick); const t = performance.now(); for (const [x, y, n, kind] of wild.hits || []) { numbers.push({ x: x + (Math.random() - 0.5) * 3, y, n, kind, t, v: (Math.random() - 0.5) * 6 }); if (kind < 2) for (let k = 0; k < 7; k++) bit(x, y, kind ? "#b8262e" : "#e6d2b0", 26, 0.5); } if (numbers.length > 40) numbers = numbers.slice(-40); }
export function clearScene() { old = now = shown = null; person = makePerson(); bits = []; numbers = []; dead = 0; foeAt.clear(); path.length = 0; even.at = null; }
export function slideScene(dx, dy) {
  const all = (l, k = 1) => l?.map(r => { const c = r.slice(); c[k] += dx; c[k + 1] += dy; return c; }); for (const o of [bits, numbers, foeAt.values()]) for (const b of o) { b.x += dx; b.y += dy; } if (shown) { shown.x += dx; shown.y += dy; }
  if (now) now = { ...now, me: { ...now.me, x: now.me.x + dx, y: now.me.y + dy, hook: now.me.hook && [now.me.hook[0] + dx, now.me.hook[1] + dy] }, foes: all(now.foes, 2), drops: all(now.drops), shots: all(now.shots) };      // it is about to become the old one
}
// Where the person is between two pictures of the engine.
// Pictures come at uneven times, but each knows its tick: the person is shown a little behind the newest one, by a
// clock that runs evenly. The feet go over the ground cell by cell; the body and the camera glide over these steps.
const path = []; let even = { y: 0, off: 0, t: 0, clock: 0, gap: 2, at: null };
function stepOf(wild, tick) {
  const { me } = wild, end = path.at(-1); if (end && (tick < end.k || Math.hypot(wild.ox + me.x - end.x, wild.oy + me.y - end.y) > 30)) path.length = 0; if (end && tick === end.k) path.pop();
  if (path.length) even.gap += (Math.min(8, tick - path.at(-1).k) - even.gap) * 0.08; path.push({ k: tick, x: wild.ox + me.x, y: wild.oy + me.y, t: performance.now() }); if (path.length > 9) path.shift();
}
export function whereNow() {
  if (!now?.me || !path.length) return null; const t = document.timeline.currentTime ?? performance.now(), dt = t - even.t, end = path.at(-1);
  if (dt > 0.5 || !even.at) {
    const want = end.k + Math.min(6, (t - end.t) * 0.06) - even.gap - 0.8, off = want - even.clock; even.clock = Math.abs(off) > 14 || dt > 250 ? want : even.clock + dt * 0.06 + off * (1 - Math.exp(-dt / 350)); even.clock = Math.min(even.clock, end.k);
    let n = path.length - 1; while (n > 0 && path[n - 1].k > even.clock) n--; const b = path[n], a = path[n - 1] || b, u = b.k > a.k ? clamp((even.clock - a.k) / (b.k - a.k), 0, 1) : 1, x = mix(a.x, b.x, u), y = mix(a.y, b.y, u), d = y - even.y;
    if (dt < 250 && now.me.ground && Math.abs(d) < 4.6) even.off = clamp(even.off - d, -3, 3); even.off *= Math.exp(-dt / 65); if (dt > 250 || Math.abs(even.off) < 0.01) even.off = 0; even.y = y; even.t = t; even.at = [x, y + even.off];
  }
  return { x: even.at[0] - now.ox, y: even.at[1] - now.oy };
}
// Small pieces that fly from what is hit, dug or trodden.
export function bit(x, y, color, speed = 20, life = 0.6, size = 0.34, up = 0.6) { if (bits.length > 220) bits.shift(); const a = Math.random() * 6.28; bits.push({ x, y, vx: Math.cos(a) * speed * Math.random(), vy: (Math.sin(a) - up) * speed * Math.random(), color, t: 0, life: life * (0.6 + Math.random() * 0.8), size: size * (0.6 + Math.random() * 0.8) }); }

// Light glides between the places where the engine measures it, or a walking person would flicker.
let look_ = null; const soft = (x, y, wet) => { const u = x / 4 - 0.5, v = y / 4 - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, l = (p, q) => look_(p * 4 + 2, q * 4 + 2, wet), [p, q, r, s] = [l(i, j), l(i + 1, j), l(i, j + 1), l(i + 1, j + 1)]; return [0, 1, 2, 3].map(k => mix(mix(p[k], q[k], a), mix(r[k], s[k], a), b)); };

// In the open, the blue of the sky reaches into every shadow by day.
const sky = () => 0.07 + ((now?.layer ?? 1) < 2 ? 0.42 * (S.info?.day || 0) : 0);

// The light on the person, as wild_body.js wants it: what comes from each side, and from where the strongest falls.
// It knows places only, never the zoom. In the dark a floor remains, so that one always sees oneself.
let lit = null;
function lightOn(x, y, wet, ms, lamp) {
  const least = 0.36, own = lamp ? 0.4 : 0, open = (now?.layer ?? 1) < 2 && !wet, day = S.info?.day || 0, cloudy = (S.info?.weather || 0) >= 2 ? 0.55 : 1, seen = (dx, dy, f = 1) => soft(x + dx, y + dy, wet).slice(0, 3).map((v, n) => clamp(v * f + own + sky() * [0.06, 0.08, 0.14][n], least * [0.90, 0.97, 1.10][n], 0.98));
  const l = seen(-5, -6), r = seen(5, -6), u = seen(0, -14), d = seen(0, -2, 0.72).map(v => v * 0.86), sum = c => c[0] + c[1] + c[2], a = ((S.info?.time ?? 0.5) - 0.25) * 2 * Math.PI, up = Math.sin(a), s = up > 0 ? 1 : -1, sun = open ? Math.min(1, Math.abs(up) * 4) * cloudy : 0;
  const best = [l, r, u].reduce((p, c) => sum(c) > sum(p) ? c : p), gx = sum(r) - sum(l), gy = sum(d) - sum(u), n = Math.hypot(gx, gy, 0.35), here = [gx / n * 0.85, Math.min(0.3, gy / n * 0.8 - 0.22), 0.62], sky_ = [-Math.cos(a) * s * 0.8, -Math.max(0.35, Math.abs(up)) * 0.9, 0.6], key = up > 0 ? [1.06, mix(0.74, 0.99, Math.min(1, up * 2)), mix(0.47, 0.88, Math.min(1, up * 2))].map(v => v * (0.55 + 0.45 * day)) : [0.56, 0.66, 0.84];
  const want = { l, r, u, d, key: best.map((v, n) => mix(v, Math.max(key[n], v * 0.8), sun)), to: here.map((v, n) => mix(v, sky_[n], sun)) }; if (!lit || ms <= 0) lit = want; else { const f = 1 - Math.exp(-ms / 130); for (const n in want) lit[n] = lit[n].map((v, q) => mix(v, want[n][q], f)); } return lit;
}
// What the day does to skin and clothes. It lives in the picture only: water washes, air dries, digging soils.
function weather(p, me, k, at, ms) {
  const s = ms / 1000, to = (n, v, pace) => { p[n] += clamp(v - p[n], -s / pace, s / pace); }, rain = (S.info?.weather === 2 || S.info?.weather === 4) && (now.layer ?? 1) < 2, deep = k.cell(at.x, at.y - 3) === 2, hot = me.cold > 0.4 || me.burning;
  to("wet", me.soak ?? (deep ? 1 : 0), 1); const work = (p.run > 0.7 ? 0.7 : 0) + (me.swing > 0 ? 0.6 : 0) + (hot ? 1 : 0); to("sweat", Math.min(1, work), work ? 25 : 14);
  if (deep) { to("dirt", 0, 5); to("blood", 0, 6); } else { if (rain) to("dirt", 0.1, 30); else if (me.swing > 0 && now.aim?.does === "mine") to("dirt", 0.75, 60); else if (p.run > 0.6) to("dirt", 0.35, 400); const left = me.hp / (me.most || 100); to("blood", clamp((0.55 - left) * 1.7, 0, 0.8), left < 0.55 ? 1.5 : 12); }
}

// Who moves is painted on a small canvas of its own, darkened there by the light of its place, then laid into the picture.
const pad = mk(8, 8), ink = pad.getContext("2d");
function stage(g, k, x, y, w, h, below, paint, { flip = 1, glow = 0, wet = false, wash = null, turn = 0, least = 0, bare = false } = {}) {
  const s = k.z * k.ratio, big = Math.min(1, 900 / (Math.max(w, h) * s)), q = s * big, W = Math.ceil(w * q), H = Math.ceil(h * q); if (W < 2 || H < 2) return;
  if (pad.width < W || pad.height < H) { pad.width = Math.max(pad.width, W); pad.height = Math.max(pad.height, H); } ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = "source-over"; ink.globalAlpha = 1; ink.clearRect(0, 0, W + 1, H + 1);
  ink.setTransform(q * flip, 0, 0, q, W / 2, H - below * q); if (turn) ink.rotate(turn); const from = glows.list?.length || 0; ink.save(); paint(ink); ink.restore(); ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalAlpha = 1; ink.globalCompositeOperation = "source-atop";
  if (bare) bare = paint.lit; const l = soft(x - 3, y - h * 0.35, wet), r = soft(x + 3, y - h * 0.35, wet), dim = c => bare ? 0 : clamp(1 - (c[0] + c[1] + c[2]) / 3 * 1.04 * (least ? 1 : c[3]), 0, 1 - Math.max(least, sky())) * (1 - glow), a = dim(l), b = dim(r); if (a > 0.03 || b > 0.03) { const n = ink.createLinearGradient(W * 0.3, 0, W * 0.7, 0); n.addColorStop(0, `rgba(9,20,38,${a})`); n.addColorStop(1, `rgba(9,20,38,${b})`); ink.fillStyle = n; ink.fillRect(0, 0, W, H); }
  const warm = c => Math.max(0, c[0] - (c[1] + c[2]) / 2); if (!bare && warm(l) + warm(r) > 0.08) { ink.fillStyle = `rgba(255,140,50,${Math.min(0.2, (warm(l) + warm(r)) * 0.22)})`; ink.fillRect(0, 0, W, H); }
  if (wash) { ink.fillStyle = wash; ink.fillRect(0, 0, W, H); } ink.globalCompositeOperation = "source-over";
  const left = Math.round(k.X(x) * k.ratio - W / 2 / big), top = Math.round(k.Y(y) * k.ratio - (H - below * q) / big); g.setTransform(1, 0, 0, 1, 0, 0); const rim = least > 0.2 ? Math.max(a, b) - 0.12 : 0; if (rim > 0) { g.shadowColor = `rgba(188,216,236,${Math.min(0.85, rim * 2.2)})`; g.shadowBlur = Math.max(1.5, s * 0.34); }
  const fall = k.cast(x, y - h * 0.3); if (fall?.[2] > 0.05) { g.save(); g.shadowColor = `rgba(3,6,14,${fall[2]})`; g.shadowOffsetX = fall[0] * s; g.shadowOffsetY = fall[1] * s; g.shadowBlur = s * 0.8; g.drawImage(pad, 0, 0, W, H, left, top, W / big, H / big); g.restore(); }
  g.drawImage(pad, 0, 0, W, H, left, top, W / big, H / big); if (rim > 0) { g.shadowColor = "transparent"; g.shadowBlur = 0; }
  if (glows.list) for (let n = from; n < glows.list.length; n++) glows.list[n][0] = new DOMMatrix([1 / big, 0, 0, 1 / big, left, top]).multiply(glows.list[n][0]);
}
let lights = []; const spots = new Map(), glowOf = c => { const k = rgb(c).map(v => v >> 3).join(); let p = spots.get(k); if (!p) { if (spots.size > 60) spots.clear(); p = mk(96, 96); halo(p.getContext("2d"), 48, 48, 48, c, 1); spots.set(k, p); } return p; };
let blot = null; function shadow(g, k, x, y, wide, a) { if (!blot) { blot = mk(128, 32); const q = blot.getContext("2d"); q.scale(1, 0.25); const r = q.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(4,10,14,.8)"); r.addColorStop(0.5, "rgba(4,10,14,.38)"); r.addColorStop(1, "rgba(4,10,14,0)"); q.fillStyle = r; q.fillRect(0, 0, 128, 128); } k.at(x, y); g.globalAlpha = a; g.drawImage(blot, -wide / 2, -wide * 0.07, wide, wide * 0.16); g.globalAlpha = 1; }
// Dust hangs in the air and is seen only where light falls into the dark. Each speck has its place in the world.
function motes(g, k, t) {
  if (k.z < 3.5 || (now.layer ?? 1) < 2) return; const { cam, box } = S, a = box.w / 2 / k.z, b = box.h / 2 / k.z, D = 9; g.fillStyle = "#ffe2b0";
  for (let j = Math.floor((cam.y - b + now.oy) / D); j <= (cam.y + b + now.oy) / D; j++) for (let i = Math.floor((cam.x - a + now.ox) / D); i <= (cam.x + a + now.ox) / D; i++) {
    const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r = h - Math.floor(h), x = (i + r) * D - now.ox + Math.sin(t * 0.23 + r * 40) * 2.4, y = (j + (r * 7.3) % 1) * D - now.oy + Math.sin(t * 0.17 + r * 70) * 2; if (k.cell(x, y) !== 0) continue; const l = k.lamp(x, y), v = l[0] - 0.22; if (v <= 0) continue;
    g.globalAlpha = Math.min(0.55, v) * (0.55 + 0.45 * Math.sin(t * (0.6 + r) + r * 50)); k.at(x, y); const s = 0.10 + r * 0.10; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill();
  } g.globalAlpha = 1;
}
const firm = c => c === 1 || c === 6;
// The flame of a torch in the hand: it trails behind who runs.
function burn(g, at, t, pace) { gale.v = clamp(-pace * 9, -0.8, 0.8) + shove(at.x, t); flame(g, 0, 0.35, 1.7, 3.6, t); sparks(g, 0, -0.6, 1.1, 6, 4, t); gale.v = 0; }
// Rubble lies over the back and the legs of who is under it; the head and the arms look out in front.
function under(i, k, at, p) {
  i.save(); i.globalCompositeOperation = "destination-out"; i.globalAlpha = Math.min(1, (p.pin - 0.3) * 2); const x0 = Math.floor(at.x) - 9, y0 = Math.floor(at.y) - 6;
  for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 18; x++) { const X = (x + 0.5 - at.x) * p.face; if (X < 1.6 && y < at.y - 0.6 && firm(k.cell(x + 0.5, y + 0.5))) { i.beginPath(); i.rect((x - at.x) * p.face - (p.face < 0 ? 1.04 : 0.02), y - at.y - 0.02, 1.06, 1.06); i.fill(); } }
  i.restore();
}

export const guest = {
  back(g, k) { if (!now) return; look_ = k.light; const t = k.t, ms = clamp((t - last) * 1000, 0, 60); this.ms = ms; last = t; glows.list = []; drawFixtures(g, now.fixtures || [], { ...k, ms, ground: (x, y, w) => shadow(g, k, x, y, w, 0.85) }); },
  front(g, k) {
    if (!now) return; look_ = k.light; const { f } = k, ms = this.ms || 16, s = ms / 1000, t = k.t;
    const was = (list, id) => (old?.[list] || []).find(o => o[0] === id), glide = (o, n, a) => o && Math.hypot(o[a] - n[a], o[a + 1] - n[a + 1]) < 30 ? [mix(o[a], n[a], f), mix(o[a + 1], n[a + 1], f)] : [n[a], n[a + 1]];
    for (const d of now.drops || []) { const [x, y] = glide(was("drops", d[0]), d, 1); if (k.seen(x, y, 4)) drawDrop(g, d[3], x, y, d[4], t, d[0], k); }
    for (const o of now.foes || []) {
      const kind = S.catalog.wild.foes[o[1]]; if (!kind) continue; const [x, y] = glide(was("foes", o[0]), o, 2), b = foeAt.get(o[0]) || { x, y }, q = stepFoe(o[0], kind, x - b.x, y - b.y, ms, o); foeAt.set(o[0], { x, y, t }); const boss = kind.way === "boss", r = Math.max(kind.w, kind.h) * (boss ? 1.6 : 1.2); if (!k.seen(x, y - kind.h / 2, r * 2)) continue;
      if (o[9]?.length) q.parts = o[9].map(p => [(p[0] - x) * q.face, p[1] - y]); const far = o[9]?.length ? Math.max(...q.parts.map(p => Math.hypot(...p))) + kind.w : 0, W = Math.max(kind.w * 2.6, far * 2, 12), H = Math.max(kind.h * 2.1, far * 2, 12), wash = q.hit > 0.06 ? `rgba(255,240,226,${q.hit * 0.7})` : null;
      if (!/fly|boss/.test(kind.way)) { let d = 0; while (d < 9 && !firm(k.cell(x, y + d))) d++; if (d < 9) shadow(g, k, x, y + d + 0.2, kind.w * 1.25, 0.5 * (1 - d / 9)); } stage(g, k, x, y, W, H, far ? H / 2 - kind.h / 2 : Math.max(2, H * 0.12), i => paintFoe(i, kind, q), { flip: q.face, glow: ownLight(kind), wet: k.cell(x, y - 2) === 2, wash });
    }
    if (foeAt.size > 60) for (const [id, b] of foeAt) if (b.t !== t) foeAt.delete(id); forgetFoes();
    // the rope of the hook, then the person
    const me = now.me, at = whereNow(); if (at && me) {
      const dx = shown ? at.x - shown.x : 0, dy = shown ? at.y - shown.y : 0, jump = Math.hypot(dx, dy) > 24, item = itemOf(now.bag?.[now.hand]?.[0]), floor = d => { if (firm(k.cell(at.x + d, at.y - 2.5))) return 0; for (let e = -2; e <= 2; e++) if (firm(k.cell(at.x + d, at.y + e + 0.5))) return Math.floor(at.y + e + 0.5) - at.y; return 1.6; }; me.arrow = itemOf(now.arrow); if (ms > 0) person.step(me, jump ? 0 : dx, jump ? 0 : dy, ms, scene.aim, item, floor, itemOf(now.bag?.[45]?.[0])); shown = { ...at }; weather(person, me, k, at, ms);
      if (me.hook) { const h = me.hook, x0 = k.X(at.x), y0 = k.Y(at.y - 7.5), x1 = k.X(h[0]), y1 = k.Y(h[1]); g.setTransform(k.ratio, 0, 0, k.ratio, 0, 0); for (const [w, c] of [[0.5, "#4a3826"], [0.26, "#c8a878"]]) { g.strokeStyle = c; g.lineWidth = Math.max(1, w * k.z); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } drawShot(g, 8, h[0], h[1], Math.atan2(y1 - y0, x1 - x0), t, k.at); }
      let d = 0; while (d < 14 && !firm(k.cell(at.x, at.y + d))) d++; d = Math.max(0, Math.floor(at.y + d) - at.y); if (d < 14 && me.pose !== 4) shadow(g, k, at.x, at.y + d + 0.15, 7.2 + d * 0.3, 0.55 * (1 - d / 14)); if (d < 2 && me.pose !== 4 && !me.dead) for (const n of [0, 1]) if (person.feet[n] > -0.5) shadow(g, k, at.x + person.face * (footAt(person, n)[0] + 0.3), at.y + d + 0.1, 3.0, 0.7); const buffs = me.buffs || [], lamp = buffs.some(b => b[0] === 3); if (lamp) { k.at(at.x, at.y - 6); halo(g, 0, 0, 17, [255, 232, 138], 0.34); }
      const gear = { item, wear: (me.wear || []).map(n => n >= 0 ? itemOf(n) : null), sprite: heldSprite(6 * k.z * k.ratio) }, wash = me.burning ? `rgba(255,110,30,${0.25 + 0.12 * Math.sin(t * 21)})` : person.hurt > 0.08 ? `rgba(220,30,30,${person.hurt * 0.16})` : buffs.some(b => b[0] === 1) ? "rgba(150,150,146,.32)" : me.cold < -0.4 ? `rgba(130,190,240,${(-me.cold - 0.4) * 0.45})` : null;
      const wet = k.cell(at.x, at.y - 8) === 2, bright = item && /^(tocha|lampiao|cajado|balde_lava)/.test(item.key), self = i => { self.lit = paintBody(i, person, scene.look, gear); if (!self.lit) figure(i, person, scene.look, gear); if (person.pin > 0.3) under(i, k, at, person); }; gear.light = lightOn(at.x, at.y, wet, ms, lamp);
      stage(g, k, at.x, at.y, 34, 34, 9, self, { flip: person.face, least: 0.5, bare: true, wash, glow: (lamp ? 0.7 : 0) + (person.lit || item && /tocha|lampiao/.test(item.key) ? 0.25 : 0), wet });
      if (bright && person.tip && !me.dead) { const fire = !/^cajado/.test(item.key); k.at(at.x + person.face * person.tip[0], at.y + person.tip[1]); halo(g, 0, 0, fire ? 9 : 4, fire ? [255, 160, 70] : rgb(item.tint), 0.42); if (item.key === "tocha") burn(g, at, t, dx / Math.max(1, ms)); }
      if (person.lit && person.sideTip && !me.dead) { k.at(at.x + person.face * person.sideTip[0], at.y + person.sideTip[1]); halo(g, 0, 0, 9, [255, 160, 70], 0.42); if (person.lit.key === "tocha") burn(g, at, t + 3, dx / Math.max(1, ms)); }
      if (me.burning) for (let n = 0; n < 2; n++) bit(at.x + (Math.random() - 0.5) * 4, at.y - Math.random() * 9, Math.random() < 0.5 ? "#ffb040" : "#ff6a20", 9, 0.5, 0.5, 2.4); scene.person = person; scene.at = at;
    }
    motes(g, k, t); drawStrains(g, now.strains, k.z, k.at);
    for (const o of now.shots || []) if (k.seen(o[1], o[2], 8)) drawShot(g, o[0], o[1] - (old?.shots?.length === now.shots.length ? (o[1] - near(old.shots, o)[1]) * (1 - f) : 0), o[2] - (old?.shots?.length === now.shots.length ? (o[2] - near(old.shots, o)[2]) * (1 - f) : 0), o[3], t, k.at);
    bits = bits.filter(b => (b.t += s) < b.life); for (const b of bits) { b.vy += 62 * s; const nx = b.x + b.vx * s, ny = b.y + b.vy * s; if (firm(k.cell(nx, ny))) { b.vx *= 0.4; b.vy *= -0.25; } else { b.x = nx; b.y = ny; } k.at(b.x, b.y); const l = k.light(b.x, b.y), v = Math.min(1, (l[0] + l[1] + l[2]) / 3 + 0.1); g.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2) * v; g.fillStyle = b.color; g.fillRect(-b.size / 2, -b.size / 2, b.size, b.size); } g.globalAlpha = 1; lights = glows.list; glows.list = null;
  },
  above(g, k) {
    if (!now) return; g.globalCompositeOperation = "lighter"; for (const [m, x, y, r, c, a] of lights) { const p = glowOf(c); g.setTransform(m); g.globalAlpha = Math.min(1, a) * 0.55; g.drawImage(p, x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const { z, ratio } = k, t = performance.now(), me = now.me; if (!me?.dead && !scene.busy) drawAim(g, now.aim, itemOf(now.bag?.[now.hand]?.[0]), t / 1000, z, { at: k.at, touch: coarse.matches, show: scene.placing || coarse.matches, side: itemOf(now.bag?.[45]?.[0]) });
    // What is left of the load over the person, and how to get out.
    if (me?.pin?.[0] > 0 && scene.at && !scene.busy) { g.setTransform(ratio, 0, 0, ratio, 0, 0); const x = clamp(k.X(scene.at.x), 130, S.box.w - 130), y = Math.max(64, k.Y(scene.at.y - 13)), w = 132, hop = me.pin[1] * 2, text = "Esquerda e direita para se soltar"; g.font = '600 13px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'; g.textAlign = "center"; const wide = g.measureText(text).width; g.fillStyle = "rgba(20,14,9,.86)"; g.fillRect(x - wide / 2 - 11, y - 25, wide + 22, 38); g.fillStyle = "#f4ead2"; g.fillText(text, x, y - 8); g.fillStyle = "#3a2a1b"; g.fillRect(x - w / 2, y + 1, w, 5); g.fillStyle = "#e0a050"; g.fillRect(x - w / 2, y + 1 - hop / 2, w * (1 - me.pin[0]), 5 + hop); }
    for (const o of now.foes || []) { const kind = S.catalog.wild.foes[o[1]], b = foeAt.get(o[0]); if (!kind || kind.way === "boss" || !b || o[7] >= 0.999) continue; g.setTransform(ratio, 0, 0, ratio, 0, 0); const w = Math.max(26, kind.w * z * 0.8), x = k.X(b.x) - w / 2, y = k.Y(b.y - kind.h * 1.12) - 9; g.fillStyle = "rgba(5,20,24,.7)"; g.beginPath(); g.roundRect(x - 1.5, y - 1.5, w + 3, 7, 3.5); g.fill(); g.fillStyle = "#ff7a59"; g.beginPath(); g.roundRect(x, y, Math.max(4, w * o[7]), 4, 2); g.fill(); }
    // what stands under the hand and can be opened, a quiet ring
    if (now.aim?.does === "open" && !scene.busy) { const o = (now.fixtures || []).find(q => q[2] === now.aim.x && Math.abs(q[3] - q[5] + 1 - now.aim.y) < 2); if (o) { k.at(o[2], o[3]); g.strokeStyle = "rgba(255,226,150,.85)"; g.lineWidth = 1.8 / z; g.beginPath(); g.roundRect(-0.6, -o[5] - 0.6, o[4] + 1.2, o[5] + 1.2, 0.9); g.stroke(); } }
    // the names of what lies under the pointer
    if (scene.over && !scene.busy) {
      const [ax, ay] = scene.over, under = (now.drops || []).filter(o => Math.abs(o[1] - ax) < 3 && Math.abs(o[2] - 2.6 - ay) < 3.2), sum = new Map(); for (const o of under) sum.set(o[3], (sum.get(o[3]) || 0) + o[4]);
      const rows = [...sum].slice(0, 4).map(([n, c]) => (itemOf(n)?.name || "") + (c > 1 ? ` × ${c}` : ""));
      if (rows.length) { g.setTransform(ratio, 0, 0, ratio, 0, 0); g.font = '600 13px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'; const wide = Math.max(...rows.map(r => g.measureText(r).width)), x = clamp(k.X(under[0][1]), wide / 2 + 18, S.box.w - wide / 2 - 18), y = Math.max(8, k.Y(Math.min(...under.map(o => o[2])) - 5.5) - 10 - rows.length * 18); g.fillStyle = "rgba(8,22,25,.82)"; g.beginPath(); g.roundRect(x - wide / 2 - 10, y - 5, wide + 20, rows.length * 18 + 9, 8); g.fill(); g.textAlign = "center"; g.fillStyle = "#f4ead2"; rows.forEach((r, n) => g.fillText(r, x, y + 12 + n * 18)); }
    }
    // the words of a sign, when the person stands by it
    if (me && !scene.busy) for (const o of now.fixtures || []) if (o[8] && Math.abs(o[2] + o[4] / 2 - me.x) < 16 && Math.abs(o[3] - me.y) < 14) {
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.font = '600 14px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'; const most = Math.min(300, S.box.w - 40), rows = [""]; for (const word of o[8].split(" ")) { const next = (rows.at(-1) + " " + word).trim(); if (g.measureText(next).width > most && rows.at(-1)) rows.push(word); else rows[rows.length - 1] = next; }
      const wide = Math.max(...rows.map(r => g.measureText(r).width)), x = clamp(k.X(o[2] + o[4] / 2), wide / 2 + 20, S.box.w - wide / 2 - 20), y = k.Y(o[3] - o[5]) - 14 - rows.length * 19; g.fillStyle = "rgba(8,22,25,.78)"; g.beginPath(); g.roundRect(x - wide / 2 - 12, y - 6, wide + 24, rows.length * 19 + 11, 10); g.fill(); g.textAlign = "center"; g.fillStyle = "#f4ead2"; rows.forEach((r, n) => g.fillText(r, x, y + 13 + n * 19));
    }
    g.setTransform(ratio, 0, 0, ratio, 0, 0); numbers = numbers.filter(n => t - n.t < 900); g.textAlign = "center"; g.lineJoin = "round"; for (const n of numbers) { const u = (t - n.t) / 900, big = clamp(13 + Math.sqrt(n.n) * 1.1, 13, 28) * (u < 0.12 ? 0.6 + u * 5 : 1.2 - Math.min(1, (u - 0.12) * 5) * 0.2); g.font = `700 ${big}px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif`; g.globalAlpha = 1 - u ** 3; const x = k.X(n.x + n.v * u), y = k.Y(n.y) - 26 - 34 * (1 - (1 - u) ** 2); g.strokeStyle = "rgba(6,20,24,.8)"; g.lineWidth = 4; const text = (n.kind === 2 ? "+" : "") + Math.max(1, Math.round(n.n)); g.strokeText(text, x, y); g.fillStyle = ["#fff3d6", "#ff8b7a", "#9be58a"][n.kind] || "#fff"; g.fillText(text, x, y); } g.globalAlpha = 1; g.textAlign = "start";
  },
};
const near = (list, o) => { let best = o, d = 14; for (const p of list) if (p[0] === o[0]) { const e = Math.hypot(p[1] - o[1], p[2] - o[2]); if (e < d) { d = e; best = p; } } return best; };

// The person alone, large, for the choice of a look.
const model = makePerson(); model.t = 1;
export function portrait(canvas, look, ms = 16, gear = {}) {
  const g = canvas.getContext("2d"), s = canvas.height / 12.6; model.step({ dir: 1, ground: true, pose: 0, vx: 0, vy: 0, hurt: 0 }, 0, 0, ms, 0, gear.item, () => 0); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height - s * 0.75); g.fillStyle = "rgba(2,14,18,.45)"; g.beginPath(); g.ellipse(0, 0.35, 2.6, 0.34, 0, 0, 7); g.fill(); if (!paintBody(g, model, look, { ...gear, light: DAYLIGHT })) figure(g, model, look, { ...gear, sprite: heldSprite(6 * s) });
}
