// Painted small animals with shells, many legs or none: crab, shrimp, lobster, scorpion, beetle, ladybird,
// ant, spider, bee, fly, dragonfly, butterfly, grasshopper, mantis, worm, caterpillar, centipede, snail, slug.
import { TAU, sin, cos, css, dark, pale, blend, bright, chance, texture, stamp, shape, oval, skin, spots, ball, eye, fin, tube, hairline, limb, fur } from "./paint.js";

export function crab(g, s, p) {      // from the old laboratory, with the colours of the species
  const c = s.c1, k = 10.6; g.save(); g.scale(k, k); g.translate(0, 1.4);
  for (const a of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const q = sin(p.ph + i * 1.7 + (a > 0 ? 1.5 : 0)) * 1.1 * p.go, kx = a * (6.6 + i * 0.9), ky = -2.6 + i * 0.9 + q * 0.4, fx = a * (8.6 + i * 0.9) + q * 0.6; limb(g, [a * 4.2, -0.4 + i * 0.4, kx, ky], 1.4, dark(c, 0.3)); limb(g, [kx, ky, fx, 4.7], 0.95, dark(c, 0.08)); }
    limb(g, [a * 4.6, -1.6, a * 7.6, -3.2, a * 7.8, -5.2], 1.8, dark(c, 0.22), 0.9);
    const o = 0.35 + sin(p.ph * 0.5 + a) * 0.12, big = s.key === "chama_mare" && a > 0 ? 1.7 : 1; g.save(); g.translate(a * 7.9, -6); g.scale(a * big, big);
    const f = g.createRadialGradient(-1, -2.6, 0.3, 0, -1.4, 3.4); f.addColorStop(0, css(pale(s.c2, 0.25))); f.addColorStop(0.55, css(c)); f.addColorStop(1, css(dark(c, 0.5)));
    g.beginPath(); g.moveTo(-1.6, 0.9); g.quadraticCurveTo(-2.4, -2.6, -0.4, -4.2); g.quadraticCurveTo(-0.2, -2.4, 0.3, -1.4); g.lineTo(1.2 + o, -3.8); g.quadraticCurveTo(2.5, -1.6, 1.1, 0.9); g.closePath(); g.fillStyle = f; g.fill(); g.restore();
    limb(g, [a * 1.7, -3, a * 1.9, -4.5], 0.6, dark(c, 0.2)); oval(g, a * 1.9, -4.8, 0.66, 0.66); g.fillStyle = "#0c0a08"; g.fill(); oval(g, a * 1.9 + 0.2, -5, 0.2, 0.2); g.fillStyle = "#fff"; g.fill();
  }
  const f = g.createRadialGradient(-2.2, -3.6, 0.6, 0, -1, 7); f.addColorStop(0, css(pale(s.c2, 0.2))); f.addColorStop(0.5, css(c)); f.addColorStop(1, css(dark(c, 0.5)));
  g.beginPath(); g.moveTo(-6, -1.4); g.quadraticCurveTo(-4, -4.1, 0, -3.9); g.quadraticCurveTo(4, -4.1, 6, -1.4); g.quadraticCurveTo(5, 2.6, 0, 3); g.quadraticCurveTo(-5, 2.6, -6, -1.4); g.fillStyle = f; g.fill();
  for (let i = 0; i < 13; i++) { oval(g, sin(i * 2.3) * 4, -1 + cos(i * 3.1) * 1.8, 0.32, 0.32); g.fillStyle = i % 2 ? "rgba(255,230,195,.4)" : "rgba(40,16,8,.35)"; g.fill(); } g.restore();
}

// Shrimp, krill, lobster and scorpion are one long plated body.
export function shrimp(g, s, p) {
  const c = s.c1, claws = s.shape === "lobster" || s.shape === "scorpion", land = s.shape === "scorpion", arch = claws ? 0.35 : 1, at = u => land ? u < 0.5 ? [58 - u * 150, 14] : (a => [-28 - sin(a) * 62, 14 - (1 - cos(a)) * 48])((u - 0.5) * 6) : [66 - u * 176, 4 - sin(u * 2.5) * 36 * arch + u * u * 52 * arch];
  if (!land) for (const k of [-1, 0, 1]) hairline(g, [84, -16, 126, -58 + k * 14 + sin(p.ph + k) * 6, 100 - k * 40, -84 - k * 8 + sin(p.ph + k) * 9], 1.8, css(pale(c, 0.3), 0.8));
  for (let i = 0; i < (claws ? 4 : 9); i++) { const u = 0.10 + i * (claws ? 0.1 : 0.07), [x, y] = at(u), q = sin(p.ph + i * 0.9) * (4 + 7 * p.go); limb(g, claws ? [x, y + 6, x + 6 + q, y + 26, x - 4 + q * 1.6, y + 48] : [x, y + 8, x - 4 + q, y + 30, x + 4 + q, y + 42], claws ? 6 : 3.6, pale(c, 0.12)); }
  if (claws) for (const [f, y] of [[0.3, -8], [0, 10]]) { limb(g, [50, y, 78, y - 12, 92, y], 11, dark(c, f), 0.9); ball(g, 106, y, 19, 11, dark(c, f), 0.12); ball(g, 112, y - 9, 15, 5, dark(c, f * 0.7), 0.25); }
  if (!land) { const [x, y] = at(1); for (const a of [-0.6, -0.15, 0.35]) { g.save(); g.translate(x + 6, y); g.rotate(a); ball(g, -20, 0, 22, 8, blend(c, s.c2, 0.5)); g.restore(); } }
  for (let k = 11; k >= 0; k--) { const u = k / 11, [x, y] = at(u), r = land && u > 0.5 ? 11 - u * 3 : (claws ? 24 : 26) * (1 - u * 0.62); ball(g, x, y, r * (land && u > 0.5 ? 1 : 1.15), r, blend(c, s.c2, k % 2 ? 0.35 : 0.08)); }
  if (land) { const [x, y] = at(1); limb(g, [x, y, x + 14, y + 6, x + 20, y + 20], 8, dark(c, 0.3), 0.3); }
  ball(g, 62, 0, 34, claws ? 23 : 24, c, 0.12); if (!claws) limb(g, [78, -14, 112, -22], 6, c, 0.5); eye(g, 86, -8, 6, "#2a1c18");
}

const feet = (g, c, xs, y, len, w, p, spread = 1) => xs.forEach((x, i) => { const q = sin(p.ph + i * 2.1) * 9 * p.go, a = (i - (xs.length - 1) / 2) * 11 * spread; limb(g, [x, y, x + a + q * 0.4, y + len * 0.35, x + a * 1.9 + q, y + len], w, c); });
export function beetle(g, s, p) {
  const lady = s.shape === "ladybug", c = s.c1, black = lady ? "#17171a" : dark(c, 0.55), h = lady ? 74 : 56;
  feet(g, dark(black, 0.2), [-40, 4, 44], 22, 36, 7, p); for (const a of [0, 1]) hairline(g, [88, -6, 112, -34 + a * 10, 122, -18 + a * 14 + sin(p.ph) * 4], 3, css(black));
  ball(g, 82, 10, 27, 23, black); ball(g, 56, 0, 30, 34, lady ? black : dark(c, 0.2)); if (lady) { ball(g, 62, -18, 9, 7, "#f4f0e4"); } if (s.key === "besouro_rinoceronte") limb(g, [92, -4, 118, -14, 112, -44], 11, black, 0.4);
  stamp(g, texture("beetle " + s.key, 256, 200, x => {
    skin(x, x => shape(x, [58, 26, 60, -h * 0.5, 30, -h, -18, -h, -70, -h, -112, -10, -108, 26, -60, 38, 10, 38, 58, 26]), -h, 34, pale(c, 0.12), c, dark(c, 0.35), x => {
      hairline(x, [50, -h * 0.62, -20, -h * 0.72, -110, 14], 2.4, css(dark(c, 0.7), 0.75)); if (lady) for (const [a, b, r] of [[26, -26, 12], [-18, -48, 13], [-22, -4, 14], [-66, -22, 12], [18, 12, 9], [-62, 16, 9]]) { oval(x, a, b, r, r * 0.95); x.fillStyle = "#141216"; x.fill(); } else for (let k = 0; k < 6; k++) hairline(x, [54, -26 + k * 10, -20, -44 + k * 14, -106, 12 + k * 3], 1.4, css(k % 2 ? dark(c, 0.6) : s.c2, 0.4));
    });
    const f = x.createRadialGradient(-6, -h * 0.66, 1, -6, -h * 0.66, 42); f.addColorStop(0, "rgba(255,255,255,.75)"); f.addColorStop(0.35, "rgba(255,255,255,.22)"); f.addColorStop(1, "rgba(255,255,255,0)"); x.save(); x.translate(0, -h * 0.4); x.scale(1, 0.55); x.translate(0, h * 0.4); x.fillStyle = f; x.fillRect(-60, -h - 40, 120, 120); x.restore();
  }), 0, 6); eye(g, 94, 4, 5, "#2a2420");
}
export function ant(g, s, p) {
  const c = s.c1; g.save(); g.translate(0, 6); feet(g, dark(c, 0.15), [-8, 8, 26], 4, 48, 6, p, 1.8);
  for (const a of [0, 1]) limb(g, [92, -18, 112, -44 + a * 8, 126, -24 + a * 12 + sin(p.ph + a) * 4], 4, c); ball(g, -34, -4, 13, 11, c); ball(g, -76, -8, 46, 32, c, -0.12, 0.5); for (const k of [0, 1, 2]) { g.strokeStyle = css(dark(c, 0.6), 0.45); g.lineWidth = 2; g.beginPath(); g.ellipse(-76 - k * 15 + 8, -8, 9, 28 - k * 3, -0.1, -1.3, 1.3); g.stroke(); }
  ball(g, 12, -10, 34, 17, blend(c, s.c2, 0.3), 0.06, 0.45); ball(g, 74, -10, 28, 23, blend(c, s.c2, 0.2), 0.2, 0.5); limb(g, [96, 2, 110, 8, 102, 14], 5, dark(c, 0.3)); eye(g, 82, -16, 5.5, "#1c1412"); g.restore();
}
export function spider(g, s, p) {
  const c = s.c1, thin = s.key === "opiliao", w = thin ? 4 : s.key === "caranguejeira" ? 11 : 7, leg = (i, a, f) => { const q = sin(p.ph + i * 1.9 + a) * 8 * p.go, x = 22 + (i - 1.5) * 12, d = (i - 1.5) * 34; limb(g, [x, 6, x + d * 0.9 + q * 0.3, -46 - (i % 3 ? 14 : 0) - (thin ? 18 : 0), x + d * 1.75 + q, 0, x + d * 1.95 + q, 52], w, dark(c, f)); };
  for (let i = 0; i < 4; i++) leg(i, 3, 0.35);
  stamp(g, texture("spider " + s.key, 200, 200, x => skin(x, x => oval(x, -38, 0, thin ? 30 : 48, thin ? 26 : 40, -0.15), -40, 40, dark(c, 0.25), c, blend(c, s.c2, 0.4), x => { for (let k = 0; k < 5; k++) { oval(x, -22 - k * 11, -18 + k * 2, 9 - k, 6 - k * 0.6, 0.4); x.fillStyle = css(s.c2, 0.75); x.fill(); } fur(x, s.key, -90, 14, -42, 42, 420, 9, 0.2, 0.2); })), -8, -6);
  ball(g, 26, 2, 28, 22, blend(c, s.c2, 0.15)); for (let i = 0; i < 4; i++) leg(i, 0, 0); limb(g, [46, 8, 60, 16, 56, 26], 7, dark(c, 0.1)); for (const [x, y, r] of [[42, -8, 5.5], [32, -13, 3.6], [49, -1, 3]]) eye(g, x, y, r, "#1a1210");
}

const pane = (g, x, y, a, l, w, color, alpha) => { g.save(); g.translate(x, y); g.rotate(a); fin(g, [0, 0, l * 0.35, -w, l * 0.8, -w * 0.9, l * 1.1, -w * 0.2, l * 0.85, w * 0.35, l * 0.4, w * 0.5, 0, 0], color, alpha, 16); g.restore(); };
export function bee(g, s, p) {      // also wasps, flies, mosquitoes, cicadas, fireflies
  const fly = s.shape === "fly" || s.shape === "firefly", slim = /vespa|mosquito/.test(s.key), c = s.c1, buzz = p.go > 0.3 ? sin(p.ph * 5) : -0.4, hair = !slim && !fly, leg = fly ? dark(c, 0.3) : "#1c1612"; g.save(); g.rotate(0.12);
  pane(g, 8, -24, -2.1 + buzz * 0.5, slim ? 92 : 96, 34, "#dff0f4", 0.28); for (const [i, x] of [-6, 14, 32].entries()) limb(g, [x, 22, x - 6, 40, x - 16 - i * 2, (slim ? 66 : 54) + sin(p.ph + i) * 3], slim ? 3 : 5, leg);
  stamp(g, texture("bee " + s.key, 256, 200, x => {
    const b = slim ? 21 : 34; skin(x, x => shape(x, [-4, -4, -22, -b - 4, -70, -b - 2, -104, 4, -110, 12, -108, 18, -98, 20, -66, b + 8, -20, b + 2, -4, -4]), -b, b + 4, fly ? dark(c, 0.3) : c, c, dark(c, fly ? 0.1 : 0.2), x => { if (!fly) for (let k = 0; k < 4; k++) { x.strokeStyle = css(bright(c) > bright(s.c2) ? s.c2 : c === s.c1 && bright(c) < 0.25 ? s.c2 : dark(c, 0.8), 0.94); x.lineWidth = 11; x.beginPath(); x.ellipse(-20 - k * 23, 3, 11, 42, 0.16, -1.5, 1.6); x.stroke(); } else for (let k = 0; k < 5; k++) hairline(x, [-18 - k * 18, -36, -8 - k * 18, 0, -20 - k * 18, 40], 2.4, css(s.c2, 0.4)); if (hair) fur(x, s.key, -110, 0, -40, 44, 500, 8, 0.1, 0.22); });
    if (s.shape === "firefly") ball(x, -90, 10, 22, 17, "#f4ff9a", 0, 0.8);
    const t = hair ? blend(c, "#c89a4a", 0.35) : fly ? c : dark(c, 0.6); ball(x, 22, -6, slim ? 25 : 33, slim ? 22 : 30, t); if (hair) { x.save(); oval(x, 22, -6, 37, 33); x.clip(); fur(x, s.key + 1, -16, 66, -40, 30, 620, 10, 0.3, 0.32); x.restore(); }
    ball(x, 66, 0, slim ? 19 : 24, slim ? 18 : 22, fly ? dark(c, 0.15) : "#2a221c"); ball(x, 72, -5, 13, 16, fly ? s.c2 : "#1c1614", 0.2, 0.6); eye(x, 75, -6, 4, "#0c0a0a");
  }), 0, 0);
  if (slim && fly) limb(g, [80, 8, 118, 26], 3, leg); else for (const a of [0, 1]) limb(g, [80, -16, 98, -32 + a * 7, 112, -20 + a * 9], 3.4, leg);
  pane(g, 14, -22, -2.45 - buzz * 0.5, slim ? 96 : 104, 38, "#e8f6fa", 0.42); g.restore();
}
export function dragonfly(g, s, p) {
  const c = s.c1, q = sin(p.ph * 3) * 0.16 * (0.3 + p.go); for (const [x, a] of [[22, -1.95], [36, -1.35]]) pane(g, x, -10, a + q, 98, 20, "#dff2f6", 0.24);
  tube(g, 26, u => [18 - u * 138, 2 + sin(u * 2.4) * -8], u => u > 0.9 ? 6.5 : 6 - u * 1.6, u => (u * 9 | 0) % 2 ? c : dark(c, 0.45), 0.05); feet(g, "#1c1a1a", [28, 36, 44], 10, 24, 3, p, 0.5);
  ball(g, 32, 0, 25, 17, c); hairline(g, [16, -6, 32, -12, 48, -4], 2.5, css(s.c2, 0.6)); ball(g, 64, 0, 15, 14, dark(c, 0.2)); ball(g, 68, -4, 14, 13, blend(c, s.c2, 0.4), 0, 0.7);
  for (const [x, a] of [[20, -2.25], [34, -1.62]]) pane(g, x, -12, a - q, 108, 22, "#eefafc", 0.42);
}
export function butterfly(g, s, p) {
  const moth = /mariposa/.test(s.key), wing = texture("wing " + s.key, 140, 200, x => {
    const edge = bright(s.c2) < bright(s.c1) ? s.c2 : dark(s.c1, 0.72), spot = bright(s.c2) >= bright(s.c1) ? pale(s.c2, 0.2) : "#fdf6e6", r = chance(s.key);
    const half = (d, cx, cy) => { x.save(); shape(x, d); x.fillStyle = css(edge); x.fill(); x.clip(); x.save(); x.translate(-66, 6); x.scale(0.84, 0.84); x.translate(66, -6); shape(x, d); const f = x.createRadialGradient(-60, 6, 4, -60, 6, 140); f.addColorStop(0, css(dark(s.c1, 0.45))); f.addColorStop(0.35, css(s.c1)); f.addColorStop(0.8, css(pale(s.c1, 0.22))); f.addColorStop(1, css(dark(s.c1, 0.3))); x.fillStyle = f; x.fill(); x.restore(); for (let k = 0; k < 10; k++) hairline(x, [-66, 4, cx - 30, cy - 40 + k * 9, cx + 10, cy - 90 + k * 20], 1.5, css(edge, 0.7)); fur(x, s.key + cy, -70, 70, -100, 100, 700, 7, 3, 0.10); x.restore(); };
    half([-66, 8, -40, 30, -4, 44, 26, 44, 50, 52, 34, 92, 4, 94, -28, 96, -60, 50, -66, 8], 0, 60); half([-66, 6, -50, -40, 0, -98, 46, -96, 78, -88, 52, -20, 30, 6, 0, 26, -40, 24, -66, 6], 10, -40);
    for (const [a, b, q] of [[48, -80, 4], [50, -62, 4], [45, -44, 3.6], [38, -26, 3.4], [22, 58, 3.4], [16, 74, 3.6], [0, 84, 3.4]]) { oval(x, a, b, q, q * 0.9); x.fillStyle = css(spot, 0.9); x.fill(); }
    for (const [a, b] of moth || r() < 0.5 ? [[14, -48], [2, 54]] : []) { ball(x, a, b, 12, 12, s.c2); oval(x, a, b, 6, 6); x.fillStyle = "#14100e"; x.fill(); oval(x, a + 2, b - 2, 2, 2); x.fillStyle = "#fff"; x.fill(); }
  });
  const open = p.go > 0.3 ? 0.42 + 0.58 * Math.abs(cos(p.ph)) : 0.55 + 0.4 * cos(p.ph); g.save(); g.rotate(0.85); g.scale(0.86, 0.86);
  for (const k of [-1, 1]) { g.save(); g.scale(k * open, 1); stamp(g, wing, 70, 0); g.restore(); if (k < 0) { } }
  for (const k of [-1, 1]) { hairline(g, [k * 3, -48, k * 12, -80, k * 24, -98], 2.2, "#241a16"); ball(g, k * 24, -99, 3.4, 3.4, "#3a2a20"); }
  const b = moth ? s.c1 : dark(s.c1, 0.78); tube(g, 16, u => [0, -30 + u * 92], u => 8.5 - u * 5, () => b, 0.2); ball(g, 0, -22, 10, 17, b); ball(g, 0, -44, 9, 8.5, b); g.restore();
}
export function hopper(g, s, p) {      // grasshopper, cricket, mantis, stick insect
  const c = s.c1, mantis = s.shape === "mantis", stick = s.key === "bicho_pau", q = sin(p.ph) * 6 * p.go; g.save(); g.translate(0, 4);
  for (const x of mantis ? [-10, 14] : [22, 44]) limb(g, [x, 12, x + 10 + q, 34, x + 4 + q, 58], 5, dark(c, 0.25)); if (!mantis) limb(g, [-24, 4, -66 - q, -44, -80 - q, 54, -70 - q, 58], 9, dark(c, 0.35));
  if (mantis) { limb(g, [-6, 0, 74, -46], stick ? 9 : 14, c, 1); limb(g, [70, -40, 100, -20, 84, 2, 100, 14], 9, blend(c, s.c2, 0.4)); }
  stamp(g, texture("hopper " + s.key, 256, 120, x => { const h = stick ? 7 : mantis ? 15 : 21; skin(x, x => shape(x, [mantis ? 12 : 72, 4, 60 - mantis * 60, -h - 6, -20, -h - 2, -116, 0, -112, 10, -60, h, 10, h, 72 - mantis * 60, 4, 72 - mantis * 60, 4, 72 - mantis * 60, 4]), -h, h, pale(c, 0.1), c, blend(c, s.c2, 0.5), x => { for (let k = 0; k < 12; k++) hairline(x, [64 - k * 14, h, 60 - k * 14, 4, 66 - k * 14, -2], 1.6, "rgba(20,24,10,.25)"); if (!stick) { hairline(x, [54, -2, -20, 6, -116, 3], 2, css(dark(c, 0.5), 0.6)); for (let k = 0; k < 7; k++) hairline(x, [50 - k * 8, -16, -10 - k * 10, -14 + k * 2, -80 - k * 5, 0], 1, css(pale(c, 0.5), 0.35)); } }); }));
  if (mantis) { ball(g, 84, -56, 15, 11, c, 0.5); eye(g, 90, -62, 6, pale(c, 0.4)); for (const a of [0, 1]) hairline(g, [90, -66, 108, -96 + a * 10, 124, -92 + a * 16], 1.8, css(dark(c, 0.2))); limb(g, [64, -36, 98, -44, 106, -14, 92, -26], 9, c, 0.6); }
  else { ball(g, 58, -2, 25, 23, blend(c, s.c2, 0.3)); ball(g, 84, 0, 19, 23, c, 0.2); eye(g, 88, -8, 6.5, "#5a3a20"); for (const a of [0, 1]) hairline(g, [94, -18, 116, -58 + a * 8, 66 + a * 40, -86 + a * 10 + sin(p.ph) * 4], 2, css(dark(c, 0.3))); limb(g, [-12, 6, -58 - q, -52, -72 - q, 52, -60 - q, 58], 13, blend(c, s.c2, 0.25), 0.4); }
  g.restore();
}

// Everything that is a tube on the ground.
export function worm(g, s, p) {
  const c = s.c1, many = s.shape === "centipede", grub = s.shape === "caterpillar" || /larva|lagarta/.test(s.key), slug = s.shape === "slug", n = grub ? 11 : many ? 19 : 44, r = grub ? 21 : many ? 11 : slug ? 20 : 11.5, amp = grub ? 0 : many ? 7 : slug ? 0 : 15;
  const at = u => [112 - u * 224, (grub ? -Math.max(0, sin(u * 9 + p.ph)) * 9 : sin(u * 7 + p.ph) * amp * sin(u * 3.1 + 0.05)) + (grub || slug ? 10 : 6)], wide = u => r * (grub ? 1 - 0.3 * Math.abs(u - 0.4) : many ? 1 - u * 0.25 : Math.min(1, 0.35 + sin(Math.min(1, u * 1.03) * Math.PI) ** 0.45 * 0.7));
  if (many || grub) for (let k = 0; k <= n; k++) { const [x, y] = at(k / n), q = sin(p.ph * 2 + k * 0.9) * 6; if (many) limb(g, [x, y + 4, x - 4 + q, y + 20, x - 10 + q, y + 32], 4, s.c2); else if (k % 5 !== 3) ball(g, x, y + 19, 6, 8, dark(c, 0.3)); }
  tube(g, n, at, wide, u => grub ? c : many ? c : u > 0.24 && u < 0.34 && s.key === "minhoca" ? pale(s.c2, 0.15) : blend(c, s.c2, 0.25 + 0.25 * sin(u * 3)), grub ? 0 : 0.16);
  if (grub) for (let k = 0; k <= n; k++) { const [x, y] = at(k / n); ball(g, x - 3, y - 9, 4.5, 4.5, s.c2); hairline(g, [x, y - 16, x - 2, y - 28, x - 6, y - 34], 1.2, css(dark(c, 0.4), 0.6)); }
  if (slug) { spots(g, s.key, 34, [-80, -6, 160, 18], 2, 5, css(s.c2, 0.5)); for (const a of [0, 1]) limb(g, [98, 2, 112 + a * 10, -26 + a * 6], 5, c); }
  if (many || grub) { const [x, y] = at(0); ball(g, x + 4, y - 2, r * 0.95, r * 0.9, grub ? dark(c, 0.25) : dark(s.c1, 0.1)); eye(g, x + 11, y - 5, 4, "#201410"); for (const a of [0, 1]) hairline(g, [x + 12, y - 8, x + 22, y - 26 + a * 8, x + 28, y - 22 + a * 14], 2, css(dark(c, 0.3))); }
}
export function snail(g, s, p) {
  const c = s.c2, q = sin(p.ph) * 4; for (const a of [0, 1]) { limb(g, [92 - a * 8, 20, 108 - a * 4 + q * 0.4, -14 - a * 8], 5, c); oval(g, 108 - a * 4 + q * 0.4, -16 - a * 8, 4, 4); g.fillStyle = "#17110e"; g.fill(); }
  stamp(g, texture("snail " + s.key, 256, 200, x => {
    skin(x, x => shape(x, [106, 22, 116, 44, 104, 62, 80, 64, 10, 68, -70, 68, -124, 62, -90, 52, -60, 44, -30, 36, 20, 30, 60, 38, 74, 20, 84, 8, 100, 8, 106, 22]), 8, 68, pale(c, 0.1), c, dark(c, 0.15), x => spots(x, s.key, 90, [-120, 10, 236, 58], 1.2, 3, css(dark(c, 0.4), 0.22)));
    const X = -14, Y = -8, R = s.key === "caramujo_africano" ? 62 : 58; ball(x, X, Y, R, R * 0.96, s.c1);
    x.save(); oval(x, X, Y, R, R * 0.96); x.clip(); for (const [w, col, o] of [[13, css(dark(s.c1, 0.55), 0.32), 0], [4, css(dark(s.c1, 0.7), 0.7), 0], [5, css(pale(s.c1, 0.5), 0.5), 5]]) { x.beginPath(); for (let k = 0; k <= 150; k++) { const u = k / 150, a = u * 15.5 + 0.5, r = (R + 4) * (1 - u) ** 0.9 - o * (1 - u); x.lineTo(X + 4 * u + cos(a) * r, Y + 6 * u + sin(a) * r * 0.96); } x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    for (let k = 0; k < 46; k++) { const a = k / 46 * TAU; hairline(x, [X + cos(a) * R * 0.62, Y + sin(a) * R * 0.6, X + cos(a + 0.12) * R * 0.8, Y + sin(a + 0.12) * R * 0.78, X + cos(a + 0.12) * R, Y + sin(a + 0.12) * R], 1.5, "rgba(40,20,8,.2)"); }
    const f = x.createRadialGradient(X - 20, Y - 28, 1, X - 20, Y - 28, 34); f.addColorStop(0, "rgba(255,255,255,.6)"); f.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = f; x.fillRect(-120, -100, 200, 160); x.restore();
  }), 0, 0);
}
