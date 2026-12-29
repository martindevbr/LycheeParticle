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
  const p = { ph: 0, v: 0, run: 0, air: 0, swim: 0, climb: 0, turn: 0, lean: 0, c: 0, cv: 0, dead: 0, hurt: 0, t: 0, hair: [], scarf: [], hand: [1, 2.6], tool: -0.6, off: [-0.4, 2.8], look: 0, face: 1, fallen: 0, hem: 0, hemV: 0, feet: [0, 0], blinkAt: 2, bend: 0, low: 0, duck: 0, gait: 0, shift: 0, twist: 0, heel: 0, step2: [0, 0], lift: [0, 0], trail: [], pair: 0, pour: 0, wet: 0, sweat: 0, dirt: 0, blood: 0, pin: 0, push: 0, claw: 0 };
  // me: of info.wild; dx, dy: the way made since the last picture; floor(d): how much deeper the ground lies d cells ahead
  // side: what the other hand holds, a light
  p.step = (me, dx, dy, ms, aim, item, floor, side = null) => {
    p.side = side;    const s = Math.max(0.001, ms / 1000), ease = t => 1 - Math.exp(-ms / t), dir = me.dir < 0 ? -1 : 1; if (dir !== p.face) { p.face = dir; p.ph = (p.ph + 0.5) % 1; p.trail = []; } p.t += s;
    const way = dx * dir, speed = Math.abs(dx) / s, grounded = me.ground && me.pose !== 4 && me.pose !== 5; p.v = mix(p.v, speed, ease(70)); p.gait = clamp((p.v - 9) / 22, 0, 1) * (1 - p.duck); const stride = (5.5 + 14.5 * clamp(p.v / 36, 0, 1) + 5 * clamp((p.v - 38) / 14, 0, 1)) * (1 - 0.45 * p.duck);      // gait: 0 walks, 1 jogs. Faster means longer steps, not more of them
    p.run = mix(p.run, grounded ? clamp(p.v / 7, 0, 1) : 0, ease(65)); p.air = mix(p.air, !grounded && me.pose !== 4 && me.pose !== 5 ? 1 : 0, ease(grounded ? 55 : 90)); p.swim = mix(p.swim, me.pose === 4 ? 1 : 0, ease(160)); p.duck = mix(p.duck, me.pose === 6 ? 1 : 0, ease(70)); p.climb = mix(p.climb, me.pose === 5 ? 1 : 0, ease(110));
    if (grounded) p.ph = (p.ph + way / stride + 10) % 1; else if (me.pose === 5) p.ph = (p.ph - dy / 7 + 10) % 1; else if (me.pose === 4) p.ph = (p.ph + s * (0.8 + Math.min(1.6, p.v * 0.05))) % 1;
    // The knees give way on landing and spring back.
    if (grounded && p.wasAir && p.fallen > 0.25) p.cv += Math.min(26, p.fallen * 9); p.wasAir = !grounded; p.fallen = grounded ? 0 : Math.max(0, me.vy || 0); for (let k = 0; k < 3; k++) { p.cv += (-p.c * 260 - p.cv * 21) * s / 3; p.c = clamp(p.c + p.cv * s / 3, -0.4, 2.1); }
    p.lean = mix(p.lean, grounded ? clamp(way / s * (me.runs ? 0.0082 : 0.0066), -0.12, 0.40) : p.air * clamp(way / s * 0.003, -0.15, 0.2) - clamp(me.vy || 0, -1, 1) * 0.06, ease(110)); p.turn = mix(p.turn, me.pose === 4 ? clamp(Math.abs(me.vx) * 1.9, 0, 1.15) + clamp(me.vy, -0.5, 0.5) * 0.7 : 0, ease(220));
    p.vy = mix(p.vy || 0, clamp(me.vy || 0, -1.4, 1.4), ease(80)); p.hurt = me.hurt > 0 ? 1 : p.hurt * Math.exp(-ms / 130); p.dead = me.dead ? Math.min(1, p.dead + s * 2.4) : 0;
    const held = me.pin || [0, 0]; p.pin = mix(p.pin, held[0] > 0 ? 1 : 0, ease(held[0] > 0 ? 70 : 150)); if (held[1] > p.push + 0.3) p.claw++; p.push = mix(p.push, held[1], ease(45)); if (held[0] > 0) { side = null; p.side = null; }
    const a = clamp(aim, -1.45, 1.45), kind = item?.kind, use = me.swing > 0 ? Math.max(0.01, 1 - me.swing) : 0, bow = /^(arco|besta)/.test(item?.key || ""), staff = /^cajado/.test(item?.key || ""); p.look = mix(p.look, clamp(a * 0.45, -0.5, 0.5), ease(140)); p.charge = bow ? mix(p.charge || 0, me.charge || (use && use < 0.5 ? 0.3 : 0), ease(45)) : 0;
    // After a shot: a hand goes over the shoulder for the next arrow and sets it to the string; the string of a crossbow is pulled back first.
    const load = bow && me.load > 0 ? 1 - me.load : 0, cross = /^besta/.test(item?.key || ""); p.wind = !cross ? 0 : load ? clamp((load - 0.2) / 0.42, 0, 1) : 1;
    const beat = -cos((p.ph + 0.07) * 2 * PI) * p.run, breath = sin(p.pant = (p.pant || 0) + s * mix(1.7, 7, p.puffed = mix(p.puffed || 0, me.air < 70 && me.pose !== 4 ? 1 - me.air / 100 : 0, ease(400)))) * (0.05 + 0.16 * p.puffed), swingArm = b => { const q = p.gait * p.run; return [mix(0.05 + b * 1.7, 0.45 + b * 1.45, q), mix(3.25 - Math.abs(b) * 0.45, 1.95 - b * 0.75, q) + breath]; }, o = item && holdOf(item, p), chop = o?.grip && /^(espada|picareta|machado)/.test(item.key), carry = item && !o.grip && !o.hang; let act = null, hand, tool = -1.2, quick = 90, pair = 0;
    if (chop) { const sword = /^espada/.test(item.key), rest = sword ? [1.35 + beat * 0.45, 1.95 - Math.abs(beat) * 0.2 + breath, -1.02 + beat * 0.08] : [1.25 + beat * 0.35, 2.15 + breath, -1.0 + beat * 0.07]; pair = sword ? 0 : 1; if (use) { act = blow(use, rest, a, item.key.split("_")[0]); hand = act.slice(0, 2); tool = act[2]; quick = 9; } else { hand = rest.slice(0, 2); tool = rest[2]; } }
    else if (load && cross) { const k = Math.min(1, load / 0.15, (1 - load) / 0.12); hand = [mix(1.75, 1.6, k), mix(1.55, 1.9, k) + breath]; tool = mix(0.22, 1.12, k); quick = 60; }
    else if (load) { const k = Math.min(1, load / 0.2); hand = [mix(cos(a) * 2.9, 2.05, k), mix(sin(a) * 2.9, 1.2, k)]; tool = mix(a, 0.30, k); quick = 60; }
    else if (bow && (p.charge > 0.04 || use)) { hand = [cos(a) * 2.9, sin(a) * 2.9]; tool = a; quick = 45; }
    else if (/^lanca/.test(item?.key || "")) { if (use) { act = blow(use, [1.75, 1.0, -1.40], a, "lanca"); hand = act.slice(0, 2); tool = act[2]; quick = 9; pair = use > 0.1 && use < 0.9 ? 1 : 0; } else { hand = [1.75 + beat * 0.3, 1.0 + breath]; tool = -1.40 + beat * 0.05; } }
    else if (staff) { const k = use ? sin(use * PI) : 0; hand = use ? [cos(a) * (1.7 + k * 1.2), sin(a) * (1.7 + k * 1.2) + 0.5] : [1.75 + beat * 0.3, 1.25 + breath]; tool = use ? mix(-1.35, a * 0.8 - 0.35, k) : -1.42 + beat * 0.05; quick = use ? 30 : 90; }
    else if (use && kind === "food") { hand = [1.12, -0.35 + sin(p.t * 19) * 0.14]; quick = 50; }
    else if (use && kind === "bomb") { act = blow(use, [1.75, 1.75, 0], a * 0.6, "bomba"); hand = act.slice(0, 2); quick = 9; }
    else if (use && item) { const k = sin(use * PI); hand = [cos(a) * (1.6 + k * 1.35), sin(a) * (1.6 + k * 1.35) + 0.35]; quick = 30; }
    else if (use) { act = blow(use, [0.95, 0.9, 0], a, "punho"); hand = act.slice(0, 2); quick = 10; }
    else if (item?.key === "tocha") hand = [2.05 + beat * 0.3, 0.75 + breath]; else if (item?.key === "lampiao") hand = [2.1 + beat * 0.25, 0.7 + breath];
    else if (bow) { hand = /^besta/.test(item.key) ? [1.75 + beat * 0.3, 1.55 + breath] : [1.15 + beat * 0.4, 2.25 + breath]; tool = /^besta/.test(item.key) ? 0.22 : 0.42; }
    else if (o?.hang) hand = [0.75 + beat * 0.9, 3.0 - Math.abs(beat) * 0.3 + breath]; else if (o?.grip) { hand = [1.3 + beat * 0.6, 2.1 + breath]; tool = -1.1; }
    else if (o?.both) hand = [1.95 + beat * 0.15, 1.75 + breath + Math.abs(beat) * 0.1]; else if (item) hand = [1.75 + beat * 0.45, 1.75 + breath]; else hand = swingArm(beat);
    if (item?.key === "tocha") tool = -1.45 - p.lean;
    p.pour = mix(p.pour || 0, use && /^balde/.test(item?.key || "") ? sin(use * PI) * 1.9 : 0, ease(50)); p.pair = mix(p.pair || 0, pair, ease(40));
    let off = swingArm(-beat), hold = 60; if (bow && p.charge > 0.04) { const r = /^besta/.test(item.key) ? 3.5 : 2.28 - p.charge * 1.54; off = [cos(a) * r, sin(a) * r + (/^besta/.test(item.key) ? 0.12 : 0)]; hold = 20; } else if (/^besta/.test(item?.key || "")) off = [hand[0] + 1.0, hand[1] + 0.34];
    let shaft = false; if (load) { hold = 38; const along = k => [hand[0] + cos(tool) * k, hand[1] + sin(tool) * k];
      if (cross) { if (load < 0.2) off = along(1.6); else if (load < 0.64) off = along(mix(1.6, 0.2, p.wind)); else if (load < 0.78) off = [-0.9, 2.3]; else { off = along(1.0); shaft = true; } if (load > 0.7) shaft = load < 0.94; p.offTool = tool; }
      else if (load < 0.14) off = [-1.0, 0.5]; else if (load < 0.48) { off = [-1.15, -1.15]; shaft = load > 0.40; p.offTool = -1.1; } else { const k = clamp((load - 0.48) / 0.34, 0, 1); off = [mix(0.4, along(-0.55)[0], k), mix(-1.5, along(-0.55)[1], k)]; shaft = true; p.offTool = mix(-1.1, tool, k); } }
    if (pair) { const k = /^lanca/.test(item.key) ? -1.5 : sin(use * PI) * 0.25 + 1.15; off = [hand[0] + cos(tool) * k, hand[1] + sin(tool) * k]; hold = quick; } if (carry && o.both) off = [hand[0] + 0.1, hand[1] + 0.05];
    if (p.air > 0.3 && !use && !pair && !(carry && o.both)) { const u = p.vy; off = [mix(off[0], -1.9, p.air), mix(off[1], 0.7 - u * 1.4, p.air)]; if (!item) hand = [mix(hand[0], 1.9, p.air), mix(hand[1], 0.4 - u * 1.4, p.air)]; }
    if (p.swim > 0.3) { const q = p.ph * 2 * PI; if (!use) { hand = [1.3 + 1.5 * cos(q), 1.1 + 1.9 * sin(q)]; if (o?.grip) tool = 1.15 + 0.2 * sin(q); } if (!use || !pair) off = [1.2 + 1.5 * cos(q + PI), 1.1 + 1.9 * sin(q + PI)]; if (!use) p.pair = 0; } if (p.climb > 0.3) { const q = sin(p.ph * 2 * PI); if (!use) hand = [0.75, -1.6 + q * 1.1]; off = [0.75, -1.6 - q * 1.1]; if (!use) p.pair = 0; }
    // Under rubble it lies on its face: the arms reach ahead in turn and claw back, all of the body strains at each push.
    if (p.pin > 0.3) { const n = p.claw % 2, k = p.push, slow = sin(p.t * 1.9) * 0.18, one = [0.75 - k * 0.35, -2.75 + k * 2.1], two = [0.95, -2.0 - k * 0.6 + slow]; hand = n ? one : two; off = n ? two : one; quick = hold = 70; tool = -1.5; p.pair = 0; act = null; p.look = mix(p.look, -0.42 - k * 0.3 + slow * 0.4, ease(110)); }
    // The trunk, the hips and the feet: of a blow; else a little of them in all that is done, and a firm stance to draw a bow.
    if (!act) { const k = use ? sin(use * PI) : 0, q = bow ? p.charge : 0; act = [0, 0, 0, k * 0.10 - q * 0.06, 0.10 + k * 0.22 + q * 0.25, k * 0.35 - q * 0.12, k * 0.55 + q * 0.55, -k * 0.2 - q * 0.45, k * 0.6 - q * 0.7, k * 0.3]; }
    else if (!pair) off = [mix(off[0], act[8] < 0 ? 1.75 : -1.7, Math.abs(act[8])), mix(off[1], act[8] < 0 ? 0.75 : 1.35, Math.abs(act[8]))];
    const own = (1 - p.run) * (1 - p.air) * (1 - p.swim) * (1 - p.climb), b = ease(use ? 12 : 90); p.bend = mix(p.bend, act[3] * (1 - p.swim), b); p.low = mix(p.low, act[4] * own, b); p.shift = mix(p.shift, act[5] * own, b); p.twist = mix(p.twist, act[8], b); p.heel = mix(p.heel, act[9] * own, b);
    p.step2 = p.step2.map((v, n) => { const to = mix(v, act[6 + n] * own, b); p.lift[n] = mix(p.lift[n], Math.min(0.55, Math.abs(to - v) / s * 0.055), ease(35)); return to; });
    p.lit = side && !(bow && p.charge > 0.04) && !p.dead ? side : null; if (p.lit) { const hang = side.key === "lampiao", to = hang ? [1.55 + beat * 0.2, 1.0 + breath] : [1.95 + beat * 0.12, 0.35 + breath]; p.pair = 0; if (p.swim < 0.3 && p.climb < 0.3) { off = to; hold = 70; } p.offTool = -1.40 - p.lean * 0.6 + beat * 0.03; }
    if (load && !p.dead) p.lit = shaft ? me.arrow || null : null;
    const h = ease(quick); p.hand = [mix(p.hand[0], hand[0], h), mix(p.hand[1], hand[1], h)]; p.tool = mix(p.tool, tool, h); p.off = [mix(p.off[0], off[0], ease(hold)), mix(p.off[1], off[1], ease(hold))]; p.use = use;
    if (chop && use > 0.2 && use < 0.8) { p.trail.push([p.tool, p.t]); } p.trail = p.trail.filter(q => p.t - q[1] < 0.11 && p.t >= q[1]);
    p.feet = [0, 1].map(n => mix(p.feet[n], p.air > 0.5 ? 0 : clamp(floor((n ? -0.85 : 0.85) * dir) || 0, -1.6, 1.6), ease(60)));
    // The hem, the scarf and long hair hang on springs: they feel the way made and the air.
    const push = -way / s * 0.012 - p.run * 0.05; p.hemV += ((push - p.hem) * 170 - p.hemV * 15) * s; p.hem = clamp(p.hem + p.hemV * s, -0.8, 0.8);
    for (const [name, n, len] of [["hair", 5, 0.62], ["scarf", 5, 0.62]]) { const c = p[name]; while (c.length < n) c.push([-c.length * 0.1, c.length * len, 0, 0]); let x = 0, y = 0; c.forEach((o, k) => { if (!k) return; o[2] = (o[2] - way * (p.swim > 0.5 ? 1.2 : 2.3) - sin(p.t * 2.1 + k) * 0.05 * s * 60 * 0.1) * Math.exp(-s * 9); o[3] = (o[3] - dy * 2.2 + (p.swim > 0.5 ? 0.05 : 0.62) * s * 60 * 0.16) * Math.exp(-s * 9); o[0] += o[2] * s * 9; o[1] += o[3] * s * 9; const dx_ = o[0] - x, dy_ = o[1] - y, d = Math.hypot(dx_, dy_) || 1; o[0] = Math.min(x + dx_ / d * len, 0.35); o[1] = y + dy_ / d * len; x = o[0]; y = o[1]; }); }
    if (p.t > p.blinkAt + 0.13) p.blinkAt = p.t + 1.6 + Math.random() * 3.5; p.stride = stride;
  };
  return p;
}

// A blow is done with the whole body: weight goes back, the front foot steps in, hips drop and turn, the trunk folds over
// them, the arms follow bent, and the head of the tool comes last and overtakes the hands. Each key:
// time, hand x y, tool, bend of the trunk, how low, hips forward, front foot, back foot, turn of the shoulders, heel of the back foot.
const BLOWS = {
  espada: [[0.20, -0.75, -1.15, -2.70, -0.15, 0.30, -0.50, 0, -0.55, -1, 0], [0.33, 0.55, -1.75, -2.45, 0.02, 0.38, 0.05, 0.75, -0.65, -0.35, 0.2], [0.43, 2.15, -0.35, -0.80, 0.20, 0.62, 0.60, 1.30, -0.75, 0.7, 0.7], [0.52, 2.25, 1.15, 0.45, 0.31, 0.82, 0.78, 1.35, -0.75, 1, 1], [0.64, 1.35, 2.05, 1.25, 0.32, 0.78, 0.72, 1.35, -0.75, 1, 0.9], [0.78, 1.05, 2.15, 0.70, 0.18, 0.50, 0.42, 1.0, -0.6, 0.45, 0.4]],
  picareta: [[0.24, 0.15, -1.55, -2.55, -0.20, 0.02, -0.38, 0.15, -0.45, -0.7, 0], [0.38, 1.05, -2.00, -2.20, -0.02, 0.15, 0.05, 0.75, -0.5, -0.2, 0.3], [0.49, 2.15, -0.35, -0.75, 0.28, 0.65, 0.20, 0.95, -0.6, 0.4, 0.6], [0.57, 1.90, 1.25, 0.42, 0.48, 1.10, 0.12, 0.95, -0.65, 0.6, 0.8], [0.68, 1.85, 1.38, 0.50, 0.50, 1.15, 0.10, 0.95, -0.65, 0.6, 0.8], [0.80, 1.75, 1.30, -0.05, 0.32, 0.72, 0.10, 0.75, -0.5, 0.25, 0.3]],
  machado: [[0.24, -0.45, -0.85, -2.75, -0.13, 0.30, -0.50, 0.1, -0.6, -1, 0], [0.38, 0.85, -1.25, -2.35, 0.04, 0.42, 0.05, 0.85, -0.65, -0.4, 0.3], [0.49, 2.20, 0.05, -0.65, 0.24, 0.70, 0.52, 1.15, -0.75, 0.6, 0.7], [0.56, 2.15, 1.05, 0.18, 0.34, 0.86, 0.62, 1.2, -0.75, 1, 1], [0.67, 2.10, 1.12, 0.24, 0.35, 0.88, 0.62, 1.2, -0.75, 1, 0.9], [0.80, 1.65, 1.55, -0.25, 0.20, 0.55, 0.35, 0.9, -0.6, 0.35, 0.3]],
  punho: [[0.20, 0.45, 0.75, 0, -0.05, 0.28, -0.30, 0, -0.45, -0.9, 0], [0.38, 2.55, -0.10, 0, 0.20, 0.45, 0.50, 0.95, -0.65, 1, 0.8], [0.50, 2.75, -0.05, 0, 0.23, 0.48, 0.55, 1.0, -0.65, 1, 0.9], [0.76, 0.95, 0.65, 0, 0.08, 0.30, 0.2, 0.6, -0.45, 0, 0.3]],
  bomba: [[0.24, -1.05, -1.05, 0, -0.22, 0.32, -0.60, 0.15, -0.6, -1, 0], [0.38, 0.35, -2.30, 0, 0.02, 0.30, 0.10, 0.95, -0.65, -0.1, 0.4], [0.48, 2.25, -1.35, 0, 0.22, 0.42, 0.65, 1.25, -0.75, 0.8, 0.8], [0.62, 2.05, 1.05, 0, 0.36, 0.62, 0.80, 1.25, -0.75, 1, 1], [0.80, 1.60, 1.65, 0, 0.18, 0.40, 0.4, 0.9, -0.55, 0.5, 0.4]],
  lanca: [[0.24, 0.25, 0.85, 0, -0.08, 0.40, -0.65, 0, -0.55, -1, 0], [0.42, 2.45, 0.35, 0, 0.26, 0.72, 0.75, 1.45, -0.8, 1, 0.9], [0.56, 2.60, 0.35, 0, 0.29, 0.78, 0.85, 1.5, -0.8, 1, 1], [0.78, 1.45, 0.70, -0.3, 0.12, 0.45, 0.3, 0.9, -0.6, 0.2, 0.3]],
};
// Through the keys on a smooth way: at each one the pace is that of its neighbours, so nothing stops or jerks between them.
function blow(u, rest, a, kind) {
  const work = /^(picareta|machado|punho)$/.test(kind);      // breaking blocks is done upright, with arms and shoulders
  const base = [0, rest[0], rest[1], rest[2], 0, 0, 0, 0, 0, 0, 0], turn = a * 0.62, c = cos(turn), s = sin(turn), K = [base, ...BLOWS[kind].map((k, n) => { k = [...k]; if (work) { k[4] *= 0.6; k[5] *= 0.12; k[6] *= 0.55; k[7] *= 0.4; k[8] *= 0.5; } if (n && n < BLOWS[kind].length - 1 || kind === "lanca" || kind === "punho") { const [x, y] = [k[1], k[2]]; k[1] = c * x - s * y; k[2] = s * x + c * y; k[3] += kind === "lanca" ? a : turn; k[4] += turn * 0.16; k[5] = Math.max(0, k[5] + turn * (work ? 0.05 : 0.35)); const far = Math.hypot(k[1], k[2]); if (far > 3) { k[1] *= 3 / far; k[2] *= 3 / far; } } return k; }), [...base]]; K[K.length - 1][0] = 1;
  let n = 0; while (n < K.length - 2 && u > K[n + 1][0]) n++; const A = K[n], B = K[n + 1], w = B[0] - A[0], f = clamp((u - A[0]) / w, 0, 1), f2 = f * f, f3 = f2 * f, pace = (m, k) => m === 0 || m === K.length - 1 ? 0 : (K[m + 1][k] - K[m - 1][k]) / (K[m + 1][0] - K[m - 1][0]);
  return A.map((v, k) => k ? (2 * f3 - 3 * f2 + 1) * v + (f3 - 2 * f2 + f) * w * pace(n, k) + (3 * f2 - 2 * f3) * B[k] + (f3 - f2) * w * pace(n + 1, k) : u).slice(1);
}

export const thrown = (item, p) => item?.kind === "bomb" && p.use > 0.48;      // it has left the hand
// How a thing lies in the hand. turn, size, x and y: of its picture, whose 0,0 is the grip; tip: where its light sits.
// grip: the fingers close round a shaft; hang: it hangs from the fist; both: two hands carry it; else it lies in the palm.
export function holdOf(item, p) {
  const k = item.key, f = k.split("_")[0], o = { x: 0, y: 0, tip: [0, -0.3], turn: 0, size: heldSize(item) };
  if (f === "arco" || f === "besta") return { ...o, turn: p.tool, grip: true, bow: true };
  if (f === "flecha") return { ...o, turn: p.tool + PI / 2, grip: true, size: 3.9 };
  if (isLong(item)) return { ...o, turn: p.tool + PI / 2, grip: true, two: /^(picareta|machado|lanca)/.test(f), tip: [0, f === "cajado" ? -0.98 : -0.8] };
  if (k === "tocha") return { ...o, turn: p.tool + PI / 2, grip: true, tip: [0, -0.33], size: 5 };
  if (k === "lampiao") return { ...o, turn: (p.hem || 0) * 0.35, y: 0.38, hang: true, tip: [0, 0.02], size: 4.4 };
  if (f === "balde") return { ...o, turn: (p.hem || 0) * 0.3 + p.pour, y: 0.35, hang: true, tip: [0, -0.2], size: 4.6 };
  if (p.side && item !== p.side && (item.kind === "fixture" || item.kind === "block" || item.kind === "wall" || item.kind === "any")) return { ...o, x: 0.02, y: -0.10, size: 4.3, tip: [0, -0.2] };      // one hand is taken
  if (item.kind === "fixture") return { ...o, both: true, y: k === "corda" ? 0.04 : -0.08, size: 5, tip: [0, -0.2] };
  if (item.kind === "block" || item.kind === "wall" || item.kind === "any") return { ...o, both: true, y: -0.06, size: 5.2 };
  return { ...o, y: -0.05, x: 0.05, size: 3.7, tip: [0, -0.15] };
}
// The light in the other hand.
export const holdSide = p => holdOf(p.lit, { ...p, tool: p.offTool, pour: 0 });
export const tipOf = (o, at) => { const c = cos(o.turn), n = sin(o.turn), x = o.x + o.tip[0], y = o.y + o.tip[1]; return [at[0] + (c * x - n * y) * o.size, at[1] + (n * x + c * y) * o.size]; };
// A point of the upright body, where it is once the person swims or has fallen over.
// Lying under rubble: on its face, the middle over the place where it stood; a push lifts the back a little.
const flat = p => ({ a: 1.5 * p.pin - 0.10 * p.push * p.pin, x: -5.2 * p.pin, y: (-1.35 - 0.45 * p.push) * p.pin });
export function layFlat(g, p) { if (p.pin > 0.01) { const q = flat(p); g.translate(q.x, q.y); g.rotate(q.a); } }
export function onBody(p, [x, y]) { const turn = (X, Y, a) => [cos(a) * X - sin(a) * Y, sin(a) * X + cos(a) * Y]; if (p.pin > 0.01) { const q = flat(p); [x, y] = turn(x, y, q.a); x += q.x; y += q.y; } if (p.dead) { const k = p.dead ** 2; [x, y] = turn(x, y, -1.52 * k); y -= 0.8 * k; } if (p.swim > 0.01) { [x, y] = turn(x, y + 5.5, p.turn * p.swim); y -= 5.5; } return [x, y]; }
// The way of a blow: one crescent that fades towards where it began.
export function drawTrail(g, p, item, o, at) {
  if (p.trail.length < 2) return; const a1 = o.turn - PI / 2; let a0 = p.trail[0][0]; a0 = Math.max(a0, a1 - 1.9); if (a1 - a0 < 0.12) return; const R = o.size * (/^espada/.test(item.key) ? 1.18 : 0.98), l = g.createConicGradient(a0, at[0], at[1]), c = pale(rgb(item.tint), 0.7), full = (a1 - a0) / (2 * PI); l.addColorStop(0, css(c, 0)); l.addColorStop(full * 0.6, css(c, 0.16)); l.addColorStop(Math.min(1, full), css(c, 0.5)); l.addColorStop(Math.min(1, full + 0.001), css(c, 0));
  g.save(); g.fillStyle = l; g.beginPath(); g.arc(at[0], at[1], R, a0, a1); for (let k = 0; k <= 16; k++) { const u = 1 - k / 16, a = mix(a0, a1, u), r = R * (1 - 0.42 * u ** 1.3); g.lineTo(at[0] + cos(a) * r, at[1] + sin(a) * r); } g.closePath(); g.fill(); g.restore();
}

// The way of a foot through the air: time, place along the step (-1 behind, 1 ahead), height, angle of the foot. Walking it
// passes low over the ground; jogging the heel first swings up behind, then the knee brings it forward, and it reaches down.
const STEP = [[0, -1, 0, 0.5], [0.25, -0.72, -0.62, 0.72], [0.55, 0.22, -0.42, 0.22], [0.82, 0.97, -0.32, -0.24], [1, 1, 0, -0.16]];
const JOG = [[0, -1, 0, 0.7], [0.16, -1.16, -1.05, 1.15], [0.40, -0.52, -2.05, 1.20], [0.66, 0.60, -1.35, 0.35], [0.86, 1.08, -0.50, -0.14], [1, 1, 0, -0.16]];
function along(K, u) { let n = 0; while (n < K.length - 2 && u > K[n + 1][0]) n++; const A = K[n], B = K[n + 1], w = B[0] - A[0], f = (u - A[0]) / w, f2 = f * f, f3 = f2 * f, pace = (m, k) => { const a = K[Math.max(0, m - 1)], b = K[Math.min(K.length - 1, m + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); }; return [1, 2, 3].map(k => (2 * f3 - 3 * f2 + 1) * A[k] + (f3 - 2 * f2 + f) * w * pace(n, k) + (3 * f2 - 2 * f3) * B[k] + (f3 - f2) * w * pace(n + 1, k)); }

// The feet for a pose: standing, running on the ground, in the air, swimming, climbing.
export function footAt(p, n) {
  const back = n ? 0.5 : 0, u = (p.ph + back) % 1, q = p.gait || 0, hold = mix(0.62, 0.30, q), S = hold * (p.stride || 8) / 2, side = n ? -1 : 1; let run;
  // On the ground the foot stays where it is while the body goes over it, and rolls off over the toes.
  if (u < hold) { const k = u / hold; run = [(1 - 2 * k) * S, 0, k < 0.15 ? -0.16 * (1 - k / 0.15) : k > 0.6 ? (k - 0.6) / 0.4 * mix(0.5, 0.7, q) : 0]; }
  else { const k = (u - hold) / (1 - hold), a = along(STEP, k), b = along(JOG, k); run = [mix(a[0], b[0], q) * S, mix(a[1], b[1], q), mix(a[2], b[2], q)]; }
  if (p.duck) run = [run[0], run[1] * (1 - 0.82 * p.duck), run[2] * (1 - 0.5 * p.duck)];      // crouching, the feet stay low
  const stand = [side * 0.82 + p.step2[n], -p.lift[n] - (n ? p.heel * 0.20 : 0), n ? p.heel * 0.50 : p.lift[0] * -0.4], up = clamp(-p.vy, 0, 1), air = n ? [-1.35, -1.1 - 0.5 * (1 - up), 0.7] : [1.25, -2.1 * up - 0.9, 0.25], kick = sin(p.ph * 2 * PI + back * 2 * PI), swim = [kick * 0.85, -0.35 + Math.abs(kick) * 0.3, 0.9], climb = [0.75, -0.9 + kick * 1.15, 0.1];
  const f = [0, 1, 2].map(k => mix(mix(mix(mix(stand[k], run[k], p.run), air[k], p.air), swim[k], p.swim), climb[k], p.climb)); if (p.pin > 0.01) { const beat = (n ? 1 : -1) * p.push * 0.9; f[0] = mix(f[0], -0.35 + side * 0.25 + beat * 0.5, p.pin); f[1] = mix(f[1], -0.25 - Math.max(0, beat) * 1.3, p.pin); f[2] = mix(f[2], 0.95, p.pin); } f[1] += p.feet[n] * (1 - p.pin) * (1 - p.air) * (1 - p.swim) * (1 - p.climb); return f;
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
  layFlat(g, p); if (p.dead) { const k = p.dead ** 2; g.translate(0, -0.8 * k); g.rotate(-1.52 * k); }
  const F = [footAt(p, 0), footAt(p, 1)], bob = p.run * cos((p.ph - mix(0.31, 0.15, p.gait || 0)) * 4 * PI) * mix(-0.15, 0.36, p.gait || 0), hipY = Math.max(-5.55, -5.55 + p.c + p.low + p.duck * 2.75 + p.run * 0.45 + (p.feet[0] + p.feet[1]) * 0.25) + bob * 0.8 + p.air * -0.1, hipX = -(p.lean + p.bend) * 0.6 - p.c * 0.12 + p.shift - p.duck * 0.55;
  const lean = p.lean + p.bend + p.duck * 0.62 + p.c * 0.2 + p.hurt * -0.16, neckX = hipX + sin(lean) * TORSO, neckY = hipY - cos(lean) * TORSO + sin(p.t * 1.7) * 0.035, sx = hipX + sin(lean) * (TORSO - 0.38), sy = hipY - cos(lean) * (TORSO - 0.38);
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
  arm(p.off[0], p.off[1], true); if (p.lit && gear.sprite) { const o = holdSide(p), [ex, ey, wx, wy] = reach(sx - 0.1, sy + 0.12, sx + p.off[0], sy + p.off[1], ARM, FORE, 1), at = [wx + (wx - ex) * 0.12, wy + (wy - ey) * 0.12]; p.sideTip = onBody(p, tipOf(o, at)); g.save(); g.translate(...at); g.rotate(o.turn); g.scale(o.size, o.size); g.translate(o.x, o.y); gear.sprite(g, p.lit, 0); g.restore(); } leg(1);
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
  const item = gear.item, [ax, ay] = (() => { const [ex, ey, wx, wy] = reach(sx + 0.02, sy + 0.12, sx + p.hand[0], sy + p.hand[1], ARM, FORE, 1); return [wx + (wx - ex) * 0.12, wy + (wy - ey) * 0.12]; })();
  if (item && gear.sprite && !p.dead && !thrown(item, p)) { const o = holdOf(item, p); p.tip = onBody(p, tipOf(o, [ax, ay])); drawTrail(g, p, item, o, [ax, ay]); g.save(); g.translate(ax, ay); g.rotate(o.turn); g.scale(o.size, o.size); g.translate(o.x, o.y); gear.sprite(g, item, pullOf(item, p)); g.restore(); }
  arm(p.hand[0], p.hand[1], false); g.restore(); return [ax, ay];
}
export const pullOf = (item, p) => /^besta/.test(item.key) ? p.wind ?? 1 : p.charge || 0;
export const heldSize = item => /^espada/.test(item.key) ? 6.6 : /^lanca/.test(item.key) ? 7.5 : /^cajado/.test(item.key) ? 6.2 : isLong(item) ? 5.7 : /^besta/.test(item.key) ? 4.6 : /^(arco|besta)/.test(item.key) ? 5.6 : 4.4;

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
  return (g, item, pull) => { if (/^(arco|besta)/.test(item.key)) { paintHeld(g, item, pull); return; } const k = item.key + S; let c = kept.get(k); if (!c) { if (kept.size > 40) kept.clear(); c = mk(S * 1.2, S * 2.15); const q = c.getContext("2d"); q.setTransform(S, 0, 0, S, S * 0.6, S * 1.45); paintHeld(q, item); kept.set(k, c); } g.drawImage(c, -0.6, -1.45, 1.2, 2.15); };
}
export { itemOf };
