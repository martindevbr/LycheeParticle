// The person of "Sobreviver", drawn from a small skeleton: step() turns what the engine tells into a pose, figure()
// paints a pose. Units are cells, 0,0 lies between the feet, up is negative and it faces right; a person is 11 high.
import { css, dark, pale, blend, rgb, ball, oval, mk } from "./paint.js";
import { itemOf, isLong, paintHeld } from "./wild_items.js";

const sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;
export const SKINS = ["#f3cfb3", "#e2ae88", "#c98d63", "#a56a44", "#7b4b30", "#523220"];
export const HAIRS = ["#1d1719", "#4a2d1e", "#8a5730", "#d2a55c", "#b5482c", "#c9ccd2", "#4f7f9e", "#a0527e"];
export const CUTS = ["Curto", "Ondulado", "Longo", "Preso", "Cacheado", "Raspado"];
export const CLOTHES = [["#3f7a78", "#4b4238", "#d9783f"], ["#a8453b", "#37424f", "#e2c27c"], ["#5d6f3f", "#594632", "#c9552f"], ["#47598f", "#393c44", "#e8dcc2"], ["#b98a45", "#43382f", "#48707f"], ["#6d4a72", "#34363f", "#8fbf9a"]];
export const LOOK = { skin: 2, hair: 1, cut: 1, clothes: 0 };

// Two bones from a to the target: where the joint between them goes.
export function reach(ax, ay, tx, ty, l1, l2, side) { let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 0.01; const most = (l1 + l2) * 0.998; if (d > most) { dx *= most / d; dy *= most / d; d = most; } const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = Math.atan2(dy, dx) + a * side; return [ax + cos(b) * l1, ay + sin(b) * l1, ax + dx, ay + dy]; }

export const THIGH = 2.62, SHIN = 2.5, ARM = 1.72, FORE = 1.62, TORSO = 3.35;
export function makePerson() {
  const p = { ph: 0, v: 0, run: 0, air: 0, swim: 0, climb: 0, turn: 0, lean: 0, c: 0, cv: 0, dead: 0, hurt: 0, t: 0, hair: [], scarf: [], hand: [1, 2.6], tool: -0.6, off: [-0.4, 2.8], look: 0, face: 1, fallen: 0, hem: 0, hemV: 0, feet: [0, 0], blinkAt: 2 };
  // me: of info.wild; dx, dy: the way made since the last picture; floor(d): how much deeper the ground lies d cells ahead
  p.step = (me, dx, dy, ms, aim, item, floor) => {
    const s = Math.max(0.001, ms / 1000), ease = t => 1 - Math.exp(-ms / t), dir = me.dir < 0 ? -1 : 1; if (dir !== p.face) { p.face = dir; p.ph = (p.ph + 0.5) % 1; } p.t += s;
    const way = dx * dir, speed = Math.abs(dx) / s, grounded = me.ground && me.pose !== 4 && me.pose !== 5; p.v = mix(p.v, speed, ease(70)); const stride = 5 + 8.5 * clamp(p.v / 48, 0, 1);
    p.run = mix(p.run, grounded ? clamp(p.v / 7, 0, 1) : 0, ease(65)); p.air = mix(p.air, !grounded && me.pose !== 4 && me.pose !== 5 ? 1 : 0, ease(grounded ? 55 : 90)); p.swim = mix(p.swim, me.pose === 4 ? 1 : 0, ease(160)); p.climb = mix(p.climb, me.pose === 5 ? 1 : 0, ease(110));
    if (grounded) p.ph = (p.ph + way / stride + 10) % 1; else if (me.pose === 5) p.ph = (p.ph - dy / 7 + 10) % 1; else if (me.pose === 4) p.ph = (p.ph + s * (0.8 + Math.min(1.6, p.v * 0.05))) % 1;
    // The knees give way on landing and spring back.
    if (grounded && p.wasAir && p.fallen > 0.25) p.cv += Math.min(26, p.fallen * 9); p.wasAir = !grounded; p.fallen = grounded ? 0 : Math.max(0, me.vy || 0); for (let k = 0; k < 3; k++) { p.cv += (-p.c * 260 - p.cv * 21) * s / 3; p.c = clamp(p.c + p.cv * s / 3, -0.4, 2.1); }
    p.lean = mix(p.lean, grounded ? clamp(way / s * 0.0052, -0.12, 0.30) : p.air * clamp(way / s * 0.003, -0.15, 0.2) - clamp(me.vy || 0, -1, 1) * 0.06, ease(110)); p.turn = mix(p.turn, me.pose === 4 ? clamp(Math.abs(me.vx) * 1.9, 0, 1.15) + clamp(me.vy, -0.5, 0.5) * 0.7 : 0, ease(220));
    p.vy = mix(p.vy || 0, clamp(me.vy || 0, -1.4, 1.4), ease(80)); p.hurt = me.hurt > 0 ? 1 : p.hurt * Math.exp(-ms / 130); p.dead = me.dead ? Math.min(1, p.dead + s * 2.4) : 0;
    const a = clamp(aim, -1.45, 1.45), kind = item?.kind, use = me.swing > 0 ? Math.max(0.01, 1 - me.swing) : 0, bow = /^(arco|besta)/.test(item?.key || ""), staff = /^cajado/.test(item?.key || ""), long = item && isLong(item); p.look = mix(p.look, clamp(a * 0.45, -0.5, 0.5), ease(140)); p.charge = bow ? mix(p.charge || 0, me.charge || (use && use < 0.5 ? 0.3 : 0), ease(45)) : 0;
    const beat = sin(p.ph * 2 * PI) * p.run, breath = sin(p.t * 1.7) * 0.05; let hand, tool, quick = 90;
    if (bow && (p.charge > 0.04 || use)) { hand = [cos(a) * 3.1, sin(a) * 3.1]; tool = a; quick = 45; }
    else if (use && (staff || kind === "block" || kind === "fixture" || kind === "stuff")) { const k = sin(use * PI); hand = [cos(a) * (1.7 + k * 1.4), sin(a) * (1.7 + k * 1.4) + 0.3]; tool = staff ? a * 0.5 - 0.6 + k * 0.3 : -1.2; quick = 30; }
    else if (use && kind === "food") { hand = [0.95, -0.75 + sin(p.t * 19) * 0.16]; tool = -1.6; quick = 50; }
    else if (use && kind === "bomb") { const u = clamp(use * 1.6, 0, 1), b = mix(-2.7, -0.3, u); hand = [cos(b) * 3, sin(b) * 3]; tool = b; quick = 25; }
    else if (use) { const u = use < 0.22 ? -use / 0.22 * 0.16 : 1 - (1 - (use - 0.22) / 0.78) ** 2.4, b = mix(-2.15, 0.85, Math.max(0, u)) + Math.min(0, u) + a * 0.45, stab = /^lanca/.test(item?.key || ""); if (stab) { const k = 1.2 + sin(use * PI) * 1.9; hand = [cos(a) * k, sin(a) * k + 0.4]; tool = a; } else { hand = [cos(b) * 2.95, sin(b) * 2.95]; tool = b - 0.55 + Math.max(0, u) * 1.05; } quick = 18; p.lean += (Math.max(0, u) * 0.22 - 0.05) * ease(60); }
    else if (item?.key === "tocha" || item?.key === "lampiao") { hand = [2 + beat * 0.3, 0.75 + breath]; tool = -1.42 - p.lean; }
    else if (bow) { hand = [0.9 + beat * 0.5, 2.55 + breath]; tool = 0.5; }
    else if (long) { hand = [0.95 + beat * 0.8, 2.6 - Math.abs(beat) * 0.3 + breath]; tool = /^(espada|lanca)/.test(item.key) ? -0.35 + beat * 0.12 : -0.72 + beat * 0.14; }
    else if (item) { hand = [1.35 + beat * 0.8, 2.15 + breath]; tool = -1.35; } else { hand = [0.35 + beat * 2, 2.85 - Math.abs(beat) * 0.75 + breath]; tool = -1.2; }
    let off = [-0.25 - beat * 2, 2.85 - Math.abs(beat) * 0.75 + breath]; if (bow && p.charge > 0.04) off = [cos(a) * (2.4 - p.charge * 2.5), sin(a) * (2.4 - p.charge * 2.5) + 0.05];
    if (p.air > 0.3 && !use) { const u = p.vy; off = [mix(off[0], -1.9, p.air), mix(off[1], 0.7 - u * 1.4, p.air)]; if (!item) hand = [mix(hand[0], 1.9, p.air), mix(hand[1], 0.4 - u * 1.4, p.air)]; }
    if (p.swim > 0.3) { const q = p.ph * 2 * PI; if (!use) hand = [1.3 + 1.5 * cos(q), 1.1 + 1.9 * sin(q)]; off = [1.2 + 1.5 * cos(q + PI), 1.1 + 1.9 * sin(q + PI)]; } if (p.climb > 0.3) { const q = sin(p.ph * 2 * PI); if (!use) hand = [0.75, -1.6 + q * 1.1]; off = [0.75, -1.6 - q * 1.1]; }
    const h = ease(quick); p.hand = [mix(p.hand[0], hand[0], h), mix(p.hand[1], hand[1], h)]; p.tool = mix(p.tool, tool, h); p.off = [mix(p.off[0], off[0], ease(60)), mix(p.off[1], off[1], ease(60))]; p.use = use;
    p.feet = [0, 1].map(n => mix(p.feet[n], p.air > 0.5 ? 0 : clamp(floor((n ? -0.85 : 0.85) * dir) || 0, -1.6, 1.6), ease(60)));
    // The hem, the scarf and long hair hang on springs: they feel the way made and the air.
    const push = -way / s * 0.012 - p.run * 0.05; p.hemV += ((push - p.hem) * 170 - p.hemV * 15) * s; p.hem = clamp(p.hem + p.hemV * s, -0.8, 0.8);
    for (const [name, n, len] of [["hair", 5, 0.62], ["scarf", 5, 0.62]]) { const c = p[name]; while (c.length < n) c.push([-c.length * 0.1, c.length * len, 0, 0]); let x = 0, y = 0; c.forEach((o, k) => { if (!k) return; o[2] = (o[2] - way * (p.swim > 0.5 ? 1.2 : 2.3) - sin(p.t * 2.1 + k) * 0.05 * s * 60 * 0.1) * Math.exp(-s * 9); o[3] = (o[3] - dy * 2.2 + (p.swim > 0.5 ? 0.05 : 0.62) * s * 60 * 0.16) * Math.exp(-s * 9); o[0] += o[2] * s * 9; o[1] += o[3] * s * 9; const dx_ = o[0] - x, dy_ = o[1] - y, d = Math.hypot(dx_, dy_) || 1; o[0] = Math.min(x + dx_ / d * len, 0.35); o[1] = y + dy_ / d * len; x = o[0]; y = o[1]; }); }
    if (p.t > p.blinkAt + 0.13) p.blinkAt = p.t + 1.6 + Math.random() * 3.5; p.stride = stride;
  };
  return p;
}

// The feet for a pose: standing, running on the ground, in the air, swimming, climbing.
export function footAt(p, n) {
  const back = n ? 0.5 : 0, u = (p.ph + back) % 1, hold = 0.42, L = p.stride || 8, side = n ? -1 : 1; let run;
  if (u < hold) run = [(0.5 - u / hold) * hold * L, 0, u > hold * 0.75 ? (u / hold - 0.75) * 2.2 : 0]; else { const k = (u - hold) / (1 - hold); run = [(-0.5 + k) * hold * L * 1.06, -sin(k * PI) * (0.7 + 1.9 * p.run) - (1 - k) * 0.5 * sin(k * PI), 0.85 * (1 - k * 1.5)]; }
  const stand = [side * 0.82, 0, 0], up = clamp(-p.vy, 0, 1), air = n ? [-1.35, -1.1 - 0.5 * (1 - up), 0.7] : [1.25, -2.1 * up - 0.9, 0.25], kick = sin(p.ph * 2 * PI + back * 2 * PI), swim = [kick * 0.85, -0.35 + Math.abs(kick) * 0.3, 0.9], climb = [0.75, -0.9 + kick * 1.15, 0.1];
  const f = [0, 1, 2].map(k => mix(mix(mix(mix(stand[k], run[k], p.run), air[k], p.air), swim[k], p.swim), climb[k], p.climb)); f[1] += p.feet[n] * (1 - p.air) * (1 - p.swim) * (1 - p.climb); return f;
}

// ---- painting ----

export function bone(g, x0, y0, x1, y1, w0, w1, c, bulge = 0) {      // one part of a limb, lit from the front above
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = dy / d, ny = -dx / d, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = Math.max(w0, w1) / 2, l = g.createLinearGradient(mx + nx * w, my + ny * w, mx - nx * w, my - ny * w); l.addColorStop(0, css(pale(c, 0.16))); l.addColorStop(0.35, css(c)); l.addColorStop(1, css(dark(c, 0.48))); g.fillStyle = l;
  const m = (w0 + w1) / 4 + bulge; g.beginPath(); g.arc(x0, y0, w0 / 2, 0, 7); g.arc(x1, y1, w1 / 2, 0, 7); g.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); g.quadraticCurveTo(mx + nx * m, my + ny * m, x1 + nx * w1 / 2, y1 + ny * w1 / 2); g.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); g.quadraticCurveTo(mx - nx * m * 1.06, my - ny * m * 1.06, x0 - nx * w0 / 2, y0 - ny * w0 / 2); g.fill();
}
const metal = (g, x0, y0, x1, y1, c) => { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, css(pale(c, 0.6))); l.addColorStop(0.28, css(c)); l.addColorStop(0.5, css(pale(c, 0.3))); l.addColorStop(1, css(dark(c, 0.55))); return l; };

// gear: { item, wear: [head, body, legs] items or null, sprite(item, pull) that draws the thing in the hand }
export function figure(g, p, look, gear = {}) {
  const skin = rgb(SKINS[look.skin] || look.skin), hair = rgb(HAIRS[look.hair] || look.hair), [top, legs, accent] = (CLOTHES[look.clothes] || look.clothes).map(rgb), [helm, plate, greaves] = (gear.wear || []).map(i => i && { c: rgb(i.tint), soft: /couro/.test(i.key) }), leather = [92, 62, 42], far = c => dark(c, 0.30);
  g.save(); if (p.swim > 0.01) { g.translate(0, -5.5); g.rotate(p.turn * p.swim); g.translate(0, 5.5); }
  if (p.dead) { const k = p.dead ** 2; g.translate(0, -0.8 * k); g.rotate(-1.52 * k); }
  const F = [footAt(p, 0), footAt(p, 1)], bob = p.run * (Math.abs(cos(p.ph * 2 * PI + 0.5)) * 0.5 - 0.3), hipY = Math.max(-5.55, -5.55 + p.c + p.run * 0.45 + (p.feet[0] + p.feet[1]) * 0.25) + bob * 0.8 + p.air * -0.1, hipX = -p.lean * 0.6 - p.c * 0.12;
  const lean = p.lean + p.c * 0.2 + p.hurt * -0.16, neckX = hipX + sin(lean) * TORSO, neckY = hipY - cos(lean) * TORSO + sin(p.t * 1.7) * 0.035, sx = hipX + sin(lean) * (TORSO - 0.38), sy = hipY - cos(lean) * (TORSO - 0.38);
  const leg = n => {
    const f = F[n], shade = n ? far : c => c, x0 = hipX + (n ? -0.22 : 0.22), ankle = [f[0] - sin(f[2]) * 0.2, f[1] - 0.55], [kx, ky, ax, ay] = reach(x0, hipY, ...ankle, THIGH, SHIN, -1), c = shade(legs), boot = shade(leather);
    bone(g, x0, hipY, kx, ky, 1.42, 1.04, c, 0.05); bone(g, kx, ky, ax, ay, 1.02, 0.7, c, 0.12);
    if (greaves) { const m = shade(greaves.c); bone(g, mix(x0, kx, 0.22), mix(hipY, ky, 0.22), mix(x0, kx, 0.86), mix(hipY, ky, 0.86), 1.46, 1.16, m, 0.05); ball(g, kx + 0.08, ky, 0.62, 0.62, m, 0, 0.5); }
    g.save(); g.translate(ax, ay); const s = Math.atan2(ay - ky, ax - kx) - PI / 2; g.save(); g.rotate(s); bone(g, 0, -1.35, 0, 0.1, 1.02, 0.86, greaves && !greaves.soft ? shade(greaves.c) : boot); g.fillStyle = css(pale(boot, 0.12)); g.beginPath(); g.roundRect(-0.56, -1.55, 1.12, 0.34, 0.14); g.fill(); g.restore();
    g.rotate(f[2]); const l = g.createLinearGradient(0, -0.4, 0, 0.6); l.addColorStop(0, css(pale(boot, 0.14))); l.addColorStop(1, css(dark(boot, 0.45))); g.fillStyle = l; g.beginPath(); g.moveTo(-0.52, -0.3); g.quadraticCurveTo(0.4, -0.52, 0.78, -0.04); g.quadraticCurveTo(1.32, 0.08, 1.3, 0.46); g.lineTo(-0.56, 0.46); g.quadraticCurveTo(-0.66, 0, -0.52, -0.3); g.fill(); g.fillStyle = "#201611"; g.beginPath(); g.roundRect(-0.6, 0.38, 1.94, 0.2, 0.08); g.fill(); g.restore();
  };
  const arm = (hx, hy, back) => {
    const shade = back ? far : c => c, x0 = sx + (back ? -0.1 : 0.02), y0 = sy + 0.12, [ex, ey, wx, wy] = reach(x0, y0, sx + hx, sy + hy, ARM, FORE, 1), c = shade(top); bone(g, x0, y0, ex, ey, 1.02, 0.78, c, 0.05); bone(g, ex, ey, mix(ex, wx, 0.5), mix(ey, wy, 0.5), 0.78, 0.68, c); bone(g, mix(ex, wx, 0.42), mix(ey, wy, 0.42), wx, wy, 0.56, 0.46, shade(skin)); bone(g, mix(ex, wx, 0.5), mix(ey, wy, 0.5), mix(ex, wx, 0.92), mix(ey, wy, 0.92), 0.66, 0.6, shade(leather));
    if (plate) { const m = shade(plate.c); ball(g, x0 + 0.02, y0 - 0.02, 0.78, 0.7, m, 0, plate.soft ? 0.15 : 0.55); if (!plate.soft) bone(g, mix(ex, wx, 0.15), mix(ey, wy, 0.15), mix(ex, wx, 0.85), mix(ey, wy, 0.85), 0.84, 0.72, m); }
    ball(g, wx + (wx - ex) * 0.12, wy + (wy - ey) * 0.12, 0.38, 0.35, shade(skin), 0, 0.15); return [wx + (wx - ex) * 0.12, wy + (wy - ey) * 0.12];
  };
  const headX = neckX + sin(lean) * 0.5 + 0.12, headY = neckY - 1.12, tilt = p.look * 0.55 + lean * 0.4 + p.hurt * -0.2;
  const strand = (c, x, y, w, color) => { g.strokeStyle = css(color); g.lineCap = g.lineJoin = "round"; for (let k = 1; k < c.length; k++) { g.lineWidth = w * (1 - (k - 1) / c.length * 0.75); g.beginPath(); g.moveTo(x + c[k - 1][0], y + c[k - 1][1]); g.lineTo(x + c[k][0], y + c[k][1]); g.stroke(); } };
  const zero = [[0, 0], ...p.hair.slice(1)], cut = look.cut;
  arm(p.off[0], p.off[1], true); leg(1);
  if (cut === 2 && p.hair.length) { strand(zero, headX - 0.55, headY - 0.3, 1.5, dark(hair, 0.28)); strand(zero, headX - 0.38, headY - 0.4, 0.9, hair); } if (cut === 3 && p.hair.length) { strand(zero.slice(0, 4), headX - 0.95, headY - 0.35, 0.72, hair); }
  if (p.scarf.length) { strand([[0, 0], ...p.scarf.slice(1)], neckX - 0.45, neckY + 0.12, 0.72, dark(accent, 0.2)); }
  leg(0);
  // the tunic: chest, belt and a hem that swings
  g.save(); g.translate(hipX, hipY); g.rotate(lean); const T = -TORSO, l = g.createLinearGradient(1.1, 0, -1.2, 0); l.addColorStop(0, css(pale(top, 0.16))); l.addColorStop(0.4, css(top)); l.addColorStop(1, css(dark(top, 0.5))); g.fillStyle = l; const h = p.hem;
  g.beginPath(); g.moveTo(-0.5, T + 0.05); g.bezierCurveTo(-1.35, T + 0.15, -1.3, T + 1.4, -1.02, -0.9); g.bezierCurveTo(-1.05, -0.3, -1.25 + h, 0.7, -1.18 + h * 1.5, 1.35); g.quadraticCurveTo(0.1 + h, 1.7, 1.12 + h * 0.7, 1.25); g.bezierCurveTo(1.15 + h * 0.4, 0.5, 0.95, -0.2, 0.98, -0.9); g.bezierCurveTo(1.32, T + 1.7, 1.18, T + 0.2, 0.5, T + 0.05); g.fill();
  g.strokeStyle = css(dark(top, 0.6), 0.5); g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.45, -0.2); g.quadraticCurveTo(-0.6 + h, 0.6, -0.5 + h * 1.2, 1.4); g.moveTo(0.45, -0.2); g.quadraticCurveTo(0.4 + h * 0.5, 0.6, 0.55 + h, 1.4); g.moveTo(0.6, T + 1.2); g.quadraticCurveTo(0.1, T + 1.75, -0.5, T + 1.6); g.stroke();
  if (plate) { g.fillStyle = plate.soft ? css(plate.c) : metal(g, 1.1, T + 0.3, -1.1, -0.6, plate.c); g.beginPath(); g.moveTo(-0.62, T + 0.12); g.quadraticCurveTo(0, T + 0.55, 0.62, T + 0.12); g.bezierCurveTo(1.55, T + 0.5, 1.4, T + 1.9, 1.05, -0.72); g.quadraticCurveTo(0, -0.42, -1.08, -0.72); g.bezierCurveTo(-1.5, T + 1.6, -1.45, T + 0.4, -0.62, T + 0.12); g.fill(); g.strokeStyle = css(dark(plate.c, 0.6), 0.65); g.lineWidth = 0.12; g.beginPath(); g.moveTo(1.2, T + 1.5); g.quadraticCurveTo(0.4, T + 2.05, -0.3, T + 1.7); g.moveTo(1.1, -1.35); g.quadraticCurveTo(0, -1.05, -1.1, -1.35); g.stroke(); if (!plate.soft) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 0.11; g.beginPath(); g.moveTo(1.12, T + 0.75); g.quadraticCurveTo(1.22, T + 1.1, 1.12, T + 1.4); g.stroke(); } }
  g.fillStyle = css(leather); g.beginPath(); g.roundRect(-1.08, -0.68, 2.12, 0.5, 0.14); g.fill(); g.fillStyle = "#d9b05c"; g.beginPath(); g.roundRect(0.28, -0.72, 0.48, 0.58, 0.1); g.fill(); g.fillStyle = css(leather); g.fillRect(0.42, -0.56, 0.2, 0.26); ball(g, -0.7, -0.05, 0.42, 0.5, leather, 0, 0.15); g.restore();
  // neck, scarf, head
  bone(g, neckX, neckY + 0.25, headX - 0.12, headY + 0.6, 0.74, 0.66, dark(skin, 0.16)); g.fillStyle = css(accent); g.beginPath(); g.ellipse(neckX + 0.04, neckY + 0.14, 0.92, 0.42, 0.12 + lean, 0, 7); g.fill(); g.fillStyle = css(dark(accent, 0.35), 0.7); g.beginPath(); g.ellipse(neckX - 0.1, neckY + 0.3, 0.8, 0.2, 0.12 + lean, 0, 7); g.fill();
  g.save(); g.translate(headX, headY); g.rotate(tilt); head(g, p, skin, hair, cut, helm); g.restore();
  // what the hand holds, then the arm over it
  const item = gear.item, [ax, ay] = (() => { const [ex, ey, wx, wy] = reach(sx + 0.02, sy + 0.12, sx + p.hand[0], sy + p.hand[1], ARM, FORE, 1); return [wx + (wx - ex) * 0.12, wy + (wy - ey) * 0.12]; })(), bow = /^(arco|besta)/.test(item?.key || "");
  if (item && gear.sprite && !p.dead) { const s = heldSize(item); if (p.use > 0.25 && /^(espada|machado|picareta)/.test(item.key)) { const r = s * 1.12, a = p.tool; g.save(); g.translate(ax, ay); for (let k = 0; k < 5; k++) { g.strokeStyle = css(pale(rgb(item.tint), 0.6), 0.16 * (1 - k / 5)); g.lineWidth = s * 0.34; g.beginPath(); g.arc(0, 0, r * 0.84, a - 0.3 * (k + 1), a - 0.3 * k); g.stroke(); } g.restore(); } g.save(); g.translate(ax, ay); g.rotate(bow ? p.tool : p.tool + PI / 2); g.scale(s, s); gear.sprite(g, item, p.charge || 0); if (bow && p.charge > 0.04) { g.scale(0.011, 0.011); g.strokeStyle = "#c8a46c"; g.lineWidth = 3; g.beginPath(); g.moveTo(-10 - p.charge * 34, 0); g.lineTo(42 - p.charge * 20, 0); g.stroke(); g.fillStyle = "#c4ccd4"; g.beginPath(); g.moveTo(52 - p.charge * 20, 0); g.lineTo(40 - p.charge * 20, -5); g.lineTo(40 - p.charge * 20, 5); g.fill(); } g.restore(); }
  arm(p.hand[0], p.hand[1], false); g.restore(); return [ax, ay];
}
export const heldSize = item => /^espada/.test(item.key) ? 6.6 : /^lanca/.test(item.key) ? 7.5 : /^cajado/.test(item.key) ? 6.2 : isLong(item) ? 5.7 : /^(arco|besta)/.test(item.key) ? 5.6 : 4.4;

function head(g, p, skin, hair, cut, helm) {
  const l = g.createLinearGradient(1, -0.6, -1, 0.5); l.addColorStop(0, css(pale(skin, 0.18))); l.addColorStop(0.5, css(skin)); l.addColorStop(1, css(dark(skin, 0.42))); g.fillStyle = l;
  g.beginPath(); g.moveTo(-0.72, -0.5); g.bezierCurveTo(-0.6, -1.35, 0.7, -1.3, 0.82, -0.42); g.quadraticCurveTo(0.84, -0.22, 0.9, -0.08); g.quadraticCurveTo(1.06, 0.12, 0.88, 0.17); g.quadraticCurveTo(0.9, 0.42, 0.8, 0.46); g.quadraticCurveTo(0.78, 0.86, 0.36, 0.86); g.quadraticCurveTo(-0.24, 0.72, -0.46, 0.3); g.quadraticCurveTo(-0.8, 0.1, -0.72, -0.5); g.fill();
  const shut = p.t > p.blinkAt || p.dead > 0.5, pain = p.hurt > 0.3; if (shut || pain) { g.strokeStyle = css(dark(skin, 0.75)); g.lineWidth = 0.09; g.beginPath(); g.moveTo(0.36, -0.1); g.lineTo(0.68, pain ? -0.2 : -0.09); g.stroke(); } else { g.fillStyle = "#fbf7f0"; oval(g, 0.53, -0.14, 0.17, 0.15); g.fill(); g.fillStyle = "#33241c"; oval(g, 0.59, -0.13, 0.095, 0.13); g.fill(); g.fillStyle = "#fff"; oval(g, 0.62, -0.18, 0.03, 0.03); g.fill(); g.strokeStyle = css(dark(skin, 0.7)); g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.36, -0.22); g.quadraticCurveTo(0.54, -0.33, 0.7, -0.22); g.stroke(); }
  g.strokeStyle = css(dark(hair, 0.15)); g.lineWidth = 0.11; g.lineCap = "round"; g.beginPath(); g.moveTo(0.32, -0.4); g.quadraticCurveTo(0.54, -0.52, 0.74, -0.38); g.stroke(); g.strokeStyle = css(dark(blend(skin, [170, 60, 50], 0.35), 0.3)); g.lineWidth = 0.09; g.beginPath(); g.moveTo(0.5, 0.45); g.quadraticCurveTo(0.68, pain ? 0.36 : 0.5, 0.82, 0.42); g.stroke(); g.fillStyle = css(blend(skin, [220, 90, 70], 0.4), 0.35); oval(g, 0.36, 0.16, 0.22, 0.14); g.fill();
  if (helm) { helmet(g, helm); return; }
  const h = g.createLinearGradient(0.6, -1.3, -0.9, 0.4); h.addColorStop(0, css(pale(hair, 0.3))); h.addColorStop(0.35, css(hair)); h.addColorStop(1, css(dark(hair, 0.45))); g.fillStyle = h; g.beginPath();
  if (cut === 5) { g.globalAlpha = 0.45; g.moveTo(0.62, -0.72); g.bezierCurveTo(0.3, -1.3, -0.8, -1.25, -0.8, -0.3); g.quadraticCurveTo(-0.7, 0.05, -0.42, 0.1); g.quadraticCurveTo(-0.3, -0.4, 0.62, -0.72); g.fill(); g.globalAlpha = 1; }
  else if (cut === 4) { for (const [x, y, r] of [[-0.75, 0.15, 0.4], [-0.9, -0.35, 0.46], [-0.72, -0.86, 0.48], [-0.2, -1.2, 0.5], [0.35, -1.12, 0.42], [0.7, -0.78, 0.3], [-0.35, -0.7, 0.55], [0.1, -0.85, 0.45]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); g.strokeStyle = css(pale(hair, 0.35), 0.5); g.lineWidth = 0.08; for (const [x, y] of [[-0.6, -0.95], [-0.1, -1.2], [0.4, -1.1], [-0.9, -0.4]]) { g.beginPath(); g.arc(x, y, 0.22, 3.4, 5.4); g.stroke(); } }
  else {
    const low = cut === 0 ? 0.12 : 0.42; g.moveTo(0.86, -0.42); g.bezierCurveTo(0.98, -0.95, 0.5, -1.55, -0.15, -1.42); g.bezierCurveTo(-1.05, -1.4, -1.18, -0.6, -0.98, -0.05); g.quadraticCurveTo(-0.92, low, -0.62, low + 0.08); g.quadraticCurveTo(-0.28, 0.12, -0.2, -0.3); g.quadraticCurveTo(-0.02, -0.12, -0.02, -0.5); g.quadraticCurveTo(0.3, -0.62, 0.42, -0.86); g.quadraticCurveTo(0.62, -0.62, 0.86, -0.42); g.fill();
    g.strokeStyle = css(pale(hair, 0.4), 0.5); g.lineWidth = 0.09; for (const [a, b, c, d, e, f] of [[0.3, -1.22, -0.3, -1.3, -0.75, -0.7], [0.4, -1.05, -0.1, -1, -0.45, -0.35]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); } if (cut === 3) { ball(g, -0.98, -0.62, 0.34, 0.32, hair, 0, 0.2); g.fillStyle = "#d9b05c"; oval(g, -0.8, -0.5, 0.1, 0.2, 0.5); g.fill(); }
  }
  g.fillStyle = css(dark(skin, 0.18)); oval(g, -0.12, 0.0, 0.15, 0.22, -0.1); g.fill();
}
function helmet(g, { c, soft }) {
  if (soft) { g.fillStyle = css(c); g.beginPath(); g.moveTo(0.72, -0.7); g.bezierCurveTo(0.6, -1.5, -0.9, -1.6, -1.08, -0.4); g.quadraticCurveTo(-1.15, 0.7, -0.5, 1); g.quadraticCurveTo(0.1, 1.1, 0.34, 0.86); g.quadraticCurveTo(-0.2, 0.5, 0, -0.2); g.quadraticCurveTo(0.2, -0.66, 0.72, -0.7); g.fill(); g.strokeStyle = css(pale(c, 0.35), 0.7); g.lineWidth = 0.1; g.setLineDash([0.18, 0.16]); g.beginPath(); g.moveTo(0.6, -0.8); g.quadraticCurveTo(-0.3, -0.7, -0.12, 0.6); g.stroke(); g.setLineDash([]); return; }
  g.fillStyle = metal(g, 0.7, -1.4, -0.9, 0.7, c); g.beginPath(); g.moveTo(0.98, -0.36); g.bezierCurveTo(1.05, -1.65, -1.05, -1.8, -1.06, -0.3); g.quadraticCurveTo(-1.1, 0.5, -0.78, 0.86); g.lineTo(-0.1, 0.76); g.quadraticCurveTo(-0.2, 0.1, 0.02, -0.34); g.fill(); g.fillStyle = css(dark(c, 0.35)); g.beginPath(); g.roundRect(-0.12, -0.52, 1.16, 0.2, 0.08); g.fill(); g.fillStyle = css(c); g.beginPath(); g.moveTo(0.7, -0.4); g.lineTo(0.92, -0.38); g.lineTo(0.94, 0.16); g.lineTo(0.8, 0.12); g.fill(); g.strokeStyle = "rgba(255,255,255,.65)"; g.lineWidth = 0.1; g.beginPath(); g.moveTo(0.6, -1.1); g.quadraticCurveTo(0.1, -1.5, -0.4, -1.3); g.stroke(); g.fillStyle = css(dark(c, 0.2)); g.beginPath(); g.moveTo(0.5, -1.4); g.quadraticCurveTo(-0.5, -1.9, -1.15, -0.7); g.quadraticCurveTo(-0.5, -1.55, 0.5, -1.22); g.fill();
}

// The things in the hand are painted once for each size; only a bow bends and is painted anew.
const kept = new Map();
export function heldSprite(scale) {
  const S = [40, 80, 160, 260].find(s => s >= scale) || 260;
  return (g, item, pull) => { if (/^(arco|besta)/.test(item.key)) { paintHeld(g, item, pull); return; } const k = item.key + S; let c = kept.get(k); if (!c) { if (kept.size > 40) kept.clear(); c = mk(S * 1.2, S * 1.9); const q = c.getContext("2d"); q.setTransform(S, 0, 0, S, S * 0.6, S * 1.45); paintHeld(q, item); kept.set(k, c); } g.drawImage(c, -0.6, -1.45, 1.2, 1.9); };
}
export { itemOf };
