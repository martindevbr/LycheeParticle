// Crabs and what looks like them: each has its own shell, claws and legs, that walk in turns.
// A leg is two bones between hip, knee and foot; bones are painted once and laid where they are needed.
import { TAU, sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief as light, rays, wetEye, through, mottle, line } from "./fishkit.js";
const relief = (x, box, f, o) => light(x, box, f, { grain: "skin", rough: 0.55, ...o });

export const bone = (key, c, w0, w1, o = {}) => sheet("bone " + key, 112, Math.max(w0, w1) * 2 + 12, x => relief(x, [-54, -w0 - 4, 54, w0 + 4], q => {
  through(q, [[-52, -w0 * 0.8], [-44, -w0], [0, -(w0 + w1) * 0.47], [44, -w1], [52, -w1 * 0.6], [52, w1 * 0.6], [44, w1], [0, (w0 + w1) * 0.47], [-44, w0], [-52, w0 * 0.8]]); q.fillStyle = css(c); q.fill(); q.globalCompositeOperation = "source-atop"; if (o.bands) for (let i = 0; i < 3; i++) { q.fillStyle = css(o.bands, 0.9); q.fillRect(-36 + i * 32, -30, 13, 60); } if (o.tip) { q.fillStyle = css(o.tip); q.fillRect(26, -30, 40, 60); } if (o.dots) for (let i = 0; i < 16; i++) { oval(q, -48 + i * 41 % 96, -w0 * 0.6 + i * 23 % (w0 * 1.2), w0 * 0.17, w0 * 0.17); q.fillStyle = css(o.dots); q.fill(); }
  if (o.hair) { q.globalCompositeOperation = "source-over"; for (let i = 0; i < 46; i++) line(q, [-46 + i * 2, (i % 2 ? 1 : -1) * w0 * 0.5, -40 + i * 2, (i % 2 ? 1 : -1) * (w0 + 5)], 1.1, css(o.hair, 0.85)); }
}, { round: Math.max(3, w0 * 0.95), gloss: o.gloss ?? 0.6 }));
export function put(g, b, x0, y0, x1, y1, w = 1) { const m = g.getTransform(), l = Math.hypot(x1 - x0, y1 - y0) / 100; g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.scale(l, w); lay(g, b); g.setTransform(m); }
// One step: the foot stands while the body passes, then is lifted forward. Returns [shift, lift].
// One step of a leg: [forward, up]. For six tenths of the turn the foot stands and the body passes over it at an
// even pace, then it is lifted and swings to the front. overlay.js turns ph by the way the animal has made
// (STRIDE), so that a foot on the ground stays on its place.
export const DUTY = 0.6, REACH = 1.6;
// The ground under a foot. p.ground: five heights at x = -100, -50, 0, 50, 100, how much lower than the plane the body
// stands on. sole() gives the height for a foot at x; with g it also lays the dark spot where the foot presses.
export const sole = (p, x, g, lift = 9, w = 9) => {
  const q = p.ground; let y = 0; if (q) { const u = Math.max(0, Math.min(3.999, (x + 100) / 50)), k = u | 0; y = q[k] + (q[k + 1] - q[k]) * (u - k); }
  if (g && lift < 5 && !(p.air > 0.3) && !p.hang) { g.fillStyle = `rgba(8,14,16,${0.34 * (1 - lift / 5)})`; g.beginPath(); g.ellipse(x, 65 + y, w, 2.6, 0, 0, 6.3); g.fill(); }
  return y;
};
export const gait = (ph, go, reach, lift) => {
  const u = ((ph / 6.28319) % 1 + 1) % 1, much = Math.min(1, go * 2), v = (u - DUTY) / (1 - DUTY), far = reach * REACH * much;
  return u < DUTY ? [far * (1 - 2 * u / DUTY), 0] : [far * (v * v * (3 - 2 * v) * 2 - 1), sin(v * Math.PI) * lift * much];
};

// w, h half the shell; y its middle; legs [upper, lower half width, knee height, first foot, distance of feet]; claw size
const CRABS = {
  siri: { w: 62, h: 33, y: 14, legs: [6.6, 5.4, 30, 74, 17], claw: 1.0, horns: 1, paddle: 1 }, uca: { w: 52, h: 38, y: 12, legs: [8.4, 6, 36, 64, 18], claw: 0.98, leg: "#a83c48", hair: "#4a2a2c", tip: "#f0e4d8" },
  chama_mare: { w: 40, h: 28, y: 18, legs: [5.8, 4.2, 28, 50, 15], claw: 0.55, giant: 1, stalk: 30, leg: "#7a5a4a" }, caranguejo_neve: { w: 38, h: 36, y: 6, legs: [6, 4.4, 60, 72, 19], claw: 0.75, slim: 1 },
  caranguejo_yeti: { w: 40, h: 28, y: 20, legs: [6.6, 5, 26, 54, 17], claw: 1.05, slim: 1, hair: "#e8dcb4", blind: 1 }, caranguejo_porcelana: { w: 44, h: 36, y: 18, legs: [6.6, 5, 22, 52, 14], claw: 1.15, flat: 1, dots: "#c03828", fans: 1 },
  caranguejo_boxeador: { w: 40, h: 30, y: 18, legs: [6, 4.4, 30, 48, 17], claw: 0.5, poms: 1, bands: "#6a2c1c", net: "#6a2c1c" }, caranguejo_flecha: { w: 15, h: 34, y: -8, legs: [3, 2.4, 78, 52, 24], claw: 0.42, slim: 1, arrow: 1 },
};
const claw = (key, c, tone, o) => sheet("claw " + key, 100, 110, x => {      // points up; the thumb is a second picture
  relief(x, [-34, -46, 34, 42], q => { through(q, o.flat ? [[-8, 38], [-26, 20], [-28, -8], [-16, -32], [0, -44], [6, -40], [2, -18], [12, 2], [14, 24], [8, 38]] : [[-7, 38], [-20, 22], [-23, 0], [-19, -24], [-6, -44], [-1, -40], [-4, -20], [2, -4], [16, 4], [16, 22], [7, 38]]); q.fillStyle = css(c); q.fill(); q.globalCompositeOperation = "source-atop"; const f = q.createLinearGradient(0, -46, 0, 36); f.addColorStop(0, css(tone)); f.addColorStop(0.5, css(blend(c, tone, 0.25), 0.6)); f.addColorStop(1, css(c, 0)); q.fillStyle = f; q.fillRect(-40, -50, 80, 96); if (o.dots) for (let i = 0; i < 22; i++) { oval(q, -26 + (i * 0.618 % 1) * 44, -36 + (i * 0.47 % 1) * 72, 2.2, 2.2); q.fillStyle = css(o.dots); q.fill(); } mottle(q, key, [-26, -40, 20, 36], 20, 8, 0.16); }, { round: 15, gloss: 0.7 });
  if (o.hair) for (let i = 0; i < 60; i++) { const v = i / 60, y = 34 - v * 74, X = (i % 2 ? 1 : -1) * 15 * sin(0.5 + v * 2.2) - 5; line(x, [X, y, X + (i % 2 ? 1 : -1) * (6 + i * 7 % 5), y + 7 + i * 5 % 5], 1, css(o.hair, 0.7)); }
}), thumb = (key, c, tone) => sheet("thumb " + key, 60, 70, x => relief(x, [-16, -28, 16, 26], q => { through(q, [[-6, 22], [6, 22], [11, 4], [8, -14], [-3, -27], [-5, -24], [0, -8], [-4, 6]]); q.fillStyle = css(blend(c, tone, 0.45)); q.fill(); }, { round: 8, gloss: 0.7 }));

export function crab(g, s, p) {
  if (s.key === "eremita") return hermit(g, s, p);
  const k = CRABS[s.key] || CRABS.siri, t = p.t || 0, c = s.c1, lc = k.leg || c, [w0, w1, knee, first, gap] = k.legs, up = bone(s.key + " up", lc, w0, w0 * 0.8, { bands: k.bands, dots: k.dots, hair: k.hair && !k.tip ? 0 : k.hair }), low = bone(s.key + " low", blend(lc, s.c2, 0.2), w1, 0.9, { bands: k.bands }), bob = sin(p.ph * 2) * 1.5 * p.go, y = k.y + bob; g.lineCap = "round";
  const leg = (a, i) => { const [d, l] = gait(p.ph + i * Math.PI * 0.9 + (a > 0 ? 0.6 : 0), p.go, 11, 13), X = a * k.w * (0.84 - i * 0.07), Y = y + i * 5, fx = a * (first + (3 - i) * gap) + d, fy = 64 - l, kx = X + (fx - X) * (0.5 + 0.06 * (3 - i)), ky = Math.min(Y, fy) - knee * (0.3 + (3 - i) * 0.24) - l * 0.4; put(g, up, X, Y, kx, ky); if (k.paddle && i === 0) { g.save(); g.translate(kx, ky); g.rotate(a * 0.9 + sin(p.ph * 2 + a) * 0.35 * p.go); oval(g, a * 17, 7, 18, 9, a * 0.5); g.fillStyle = css(blend(c, s.c2, 0.4)); g.fill(); g.strokeStyle = css(dark(c, 0.4), 0.6); g.lineWidth = 1.6; g.stroke(); g.restore(); } else put(g, low, kx, ky, fx, fy); };
  for (const a of [-1, 1]) for (const i of [0, 1, 2, 3]) leg(a, i);
  const pincer = a => { const big = k.giant ? (a > 0 ? 1.75 : 0.6) : 1, z = k.claw * big, wave = k.giant && a > 0 ? Math.max(0, sin(t * 1.4)) ** 2 : 0, X = a * k.w * 0.72, Y = y + 2, ex = X + a * (k.arrow ? 20 : 24 + 10 * z), ey = Y - 2 - (k.slim ? 6 : 0), hx = ex + a * (k.arrow ? -8 : wave * 12 - 2), hy = ey - 20 - z * 12 - wave * 26 + sin(t * 1.1 + a) * 3; put(g, up, X, Y, ex, ey, 1.15); put(g, up, ex, ey, hx, hy + 16 * z, 1.1); g.save(); g.translate(hx, hy - 16 * z); g.scale(-a * z, z); g.rotate(k.giant && a > 0 ? 0.55 - wave * 0.5 : -0.12); if (k.poms) { for (let i = 0; i < 17; i++) { const b = -Math.PI / 2 + (i / 16 - 0.5) * 4.4 + sin(t * 1.6 + i) * 0.12; line(g, [0, -46, cos(b) * 34, -52 + sin(b) * 34], 9, i % 2 ? "#e8f4e0" : "#c0d8b0"); oval(g, cos(b) * 36, -52 + sin(b) * 36, 6, 6); g.fillStyle = "#f8c8e0"; g.fill(); } }
    const snap = 0.18 + 0.16 * (0.5 + 0.5 * sin(t * 0.9 + a * 2)); g.save(); g.translate(9, 2); g.rotate(snap); lay(g, thumb(s.key, k.tip ? lc : c, s.c2), 0, -20); g.restore(); lay(g, claw(s.key, k.tip ? lc : c, k.tip || (k.giant ? "#f8e0b0" : s.c2), k)); g.restore(); if (k.fans) { const f = sin(t * 2.6 + a) * 0.6; for (let i = 0; i < 7; i++) { const b = -Math.PI / 2 + a * (0.2 + i * 0.13) + f * 0.4; line(g, [a * 9, y + 6, a * 9 + cos(b) * 24, y - 10 + sin(b) * 24], 1, "rgba(250,240,225,.8)"); } } };
  pincer(-1); pincer(1);
  for (const a of [-1, 1]) { const X = a * k.w * 0.32, h = k.stalk || 9, sw = sin(t * 0.8 + a) * 2; if (!k.arrow) { line(g, [X, y - k.h * 0.6, X + sw, y - k.h * 0.8 - h], 4.6, css(dark(c, 0.2))); if (k.blind) continue; oval(g, X + sw, y - k.h * 0.84 - h, 5.8, 6.4); g.fillStyle = "#0d0a0c"; g.fill(); oval(g, X + sw + 1.8, y - k.h * 0.84 - h - 2.2, 1.9, 1.9); g.fillStyle = "#fff"; g.fill(); } }
  lay(g, sheet("carapace " + s.key, 190, 150, x => {
    const { w, h } = k; relief(x, [-w - 24, -h - 30, w + 24, h + 6], q => {
      if (k.arrow) through(q, [[0, -h - 26], [3, -h], [10, -h * 0.2], [15, h * 0.4], [8, h * 0.8], [-8, h * 0.8], [-15, h * 0.4], [-10, -h * 0.2], [-3, -h]]); else through(q, [[0, -h * 0.94], [w * 0.36, -h * 0.98], [w * 0.8, -h * 0.66], [w, -h * 0.12], [w * 0.8, h * 0.5], [w * 0.36, h * 0.86], [0, h * 0.92], [-w * 0.36, h * 0.86], [-w * 0.8, h * 0.5], [-w, -h * 0.12], [-w * 0.8, -h * 0.66], [-w * 0.36, -h * 0.98]]); q.fillStyle = css(c); q.fill();
      if (k.horns) for (const a of [-1, 1]) { q.beginPath(); q.moveTo(a * w * 0.9, -h * 0.4); q.lineTo(a * (w + 20), -h * 0.16); q.lineTo(a * w * 0.9, h * 0.14); q.fill(); for (let i = 0; i < 6; i++) { const u = i / 6, X = a * w * (0.42 + u * 0.5), Y = -h * (0.98 - u * u * 0.62); q.beginPath(); q.moveTo(X - 5, Y + 4); q.lineTo(X + a * 4, Y - 6); q.lineTo(X + 6, Y + 5); q.fill(); } }
      q.globalCompositeOperation = "source-atop"; const f = q.createLinearGradient(0, -h, 0, h); f.addColorStop(0, css(dark(c, 0.12), 0.6)); f.addColorStop(0.55, css(c, 0)); f.addColorStop(1, css(s.c2, 0.75)); q.fillStyle = f; q.fillRect(-w * 1.5, -h * 2, w * 3, h * 4);
      if (k.arrow) for (let i = 0; i < 7; i++) line(q, [0, -h + i * 9, -14, h * 0.2 + i * 9], 2, css(s.c2, 0.85)), line(q, [0, -h + i * 9, 14, h * 0.2 + i * 9], 2, css(s.c2, 0.85));
      if (k.dots) for (let i = 0; i < 60; i++) { oval(q, -w + (i * 0.618 % 1) * w * 2, -h + (i * 0.381 % 1 + i * 0.13 % 1) % 1 * h * 2, 2.2, 2); q.fillStyle = css(k.dots); q.fill(); } if (k.net) for (const [X, Y, r] of [[-20, -8, 11], [6, -14, 12], [24, 4, 10], [-6, 10, 11], [-30, 12, 8], [18, 20, 8]]) { oval(q, X, Y, r, r * 0.8); q.fillStyle = "#f0a850"; q.fill(); q.strokeStyle = css(k.net); q.lineWidth = 3; q.stroke(); }
      if (!k.dots && !k.net && !k.arrow) { mottle(q, s.key, [-w, -h, w, h], 40, 11, 0.2); const r = chance(s.key); for (let i = 0; i < 90; i++) { oval(q, -w + r() * w * 2, -h + r() * h * 2, 1.5, 1.4); q.fillStyle = css(i % 2 ? pale(s.c2, 0.4) : dark(c, 0.5), 0.6); q.fill(); } for (const a of [-1, 1]) line(q, [a * w * 0.16, -h * 0.3, a * w * 0.34, h * 0.06, a * w * 0.14, h * 0.4], 3, css(dark(c, 0.5), 0.45)); }
    }, { round: Math.min(26, h * 0.85), gloss: k.dots ? 1 : 0.55, bump: k.dots ? 0.6 : 2.2 });
    if (k.hair) for (let i = 0; i < 40; i++) { const u = i / 39 * 2 - 1; line(x, [u * w * 0.92, h * 0.5 * (1 - u * u) + 8, u * w * 0.98, h * 0.5 * (1 - u * u) + 17], 1.2, css(k.hair, 0.7)); }
    if (!k.arrow) { line(x, [-9, h * 0.42, 0, h * 0.5, 9, h * 0.42], 2, "rgba(30,10,8,.5)"); } else for (const a of [-1, 1]) wetEye(x, a * 9, -4, 3.6, "#c03828");
  }), 0, y);
}
// A pointed shell of five whorls, for the hermit crab and the pond snail; mouth: whether its opening shows.
export const turban = (key, c, deep, mouth) => sheet("turban " + key, 230, 220, x => relief(x, [-104, -96, 60, 76], q => {
    for (const [X, Y, a, b, r] of [[-88, -72, 9, 8, 0], [-76, -58, 17, 14, 0.4], [-58, -38, 29, 24, 0.5], [-32, -10, 46, 38, 0.5], [2, 22, 58, 48, 0.4]]) { oval(q, X, Y, a, b, r); q.fillStyle = css(c); q.fill(); q.save(); q.clip(); for (let i = 0; i < 5; i++) { q.beginPath(); q.ellipse(X - a * 0.25, Y - b * 0.35, a * (0.5 + i * 0.2), b * (0.5 + i * 0.2), r, 0.2, 2.9); q.strokeStyle = i % 2 ? css(deep, 0.5) : css(pale(c, 0.6), 0.6); q.lineWidth = 3 + a * 0.06; q.stroke(); } for (let i = 0; i < 9; i++) line(q, [X - a + i * a * 0.28, Y - b, X - a * 0.8 + i * a * 0.28, Y + b], 1.2, "rgba(110,60,30,.22)"); line(q, [X - a, Y - b * 0.1, X - a * 0.2, Y - b * 0.95, X + a * 0.8, Y - b * 0.75], 4, "rgba(70,40,24,.4)"); q.restore(); }
    if (mouth) { oval(q, 34, 34, 21, 29, 0.25); q.fillStyle = "#6a3a28"; q.fill(); q.strokeStyle = "#f4e0c8"; q.lineWidth = 5; q.stroke(); }
  }, { round: 24, gloss: 0.7, bump: 1.6, grain: "skin", rough: 0.6 }));
function hermit(g, s, p) {      // the soft body hides in a turban shell; only the front comes out
  const t = p.t || 0, c = s.c1, hide = p.state === 2 || p.state === 4 ? 1 : 0, out = 1 - hide * 0.8, up = bone("hermit up", c, 6.5, 5, { bands: "#f0c8a0" }), low = bone("hermit low", blend(c, s.c2, 0.2), 5, 1, { bands: "#f0c8a0" }), z = sin(p.ph) * 1.6 * p.go; g.save(); g.translate(-8, z);
  const leg = i => { const [d, l] = gait(p.ph + i * 2.1, p.go, 12, 12), X = 26, Y = 32, fx = 26 + (50 + i * 15) * out * (i < 1 ? 0.7 : 1) + d, fy = 64 - l - z, kx = (X + fx) / 2 + 8, ky = 12 + i * 4 - l * 0.4; put(g, up, X, Y, kx, ky); put(g, low, kx, ky, fx, fy); };
  for (const i of [2, 0]) leg(i);
  lay(g, sheet("hermit face", 80, 70, x => { relief(x, [-30, -24, 30, 24], q => { through(q, [[-26, -14], [4, -18], [24, -10], [28, 4], [12, 18], [-26, 18]]); q.fillStyle = css(c); q.fill(); q.globalCompositeOperation = "source-atop"; mottle(q, "h", [-24, -16, 26, 18], 20, 6, 0.3); }, { round: 14, gloss: 0.6 }); }), 30 + 12 * out, 24);
  if (out > 0.5) { for (const a of [0, 1]) { const X = 52 + a * 10, Y = -6 + sin(t + a) * 2; line(g, [48 + a * 7, 14, X, Y], 4.4, css(blend(c, "#f0b060", 0.5))); oval(g, X, Y - 3, 5.4, 5.8); g.fillStyle = "#0c0b10"; g.fill(); oval(g, X + 1.6, Y - 5, 1.8, 1.8); g.fillStyle = "#fff"; g.fill(); const w = sin(t * 2.2 + a * 1.7) * 9; line(g, [60, 18, 94 + w, -14 - a * 16, 134, -30 - a * 22 + w], 1.6, css(blend(c, "#f0b060", 0.4))); } for (const a of [1, 0]) { put(g, up, 44, 32, 74 + a * 8, 34 - a * 4, 1.2); g.save(); g.translate(88 + a * 10, 40 - a * 8 + sin(t + a) * 2); g.rotate(1.9); g.scale(a ? 0.5 : 0.66, -(a ? 0.5 : 0.66)); g.save(); g.translate(9, 2); g.rotate(0.25); lay(g, thumb("eremita", c, "#f8d8b0"), 0, -20); g.restore(); lay(g, claw("eremita", c, "#f8d8b0", {})); g.restore(); } }
  leg(1);
  lay(g, turban("hermit", s.c2, "#965a32", true)); g.restore();
}
