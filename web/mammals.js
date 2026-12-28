// Small mammals with fur: mice, guinea pig, lemming, squirrels, hedgehog; those that dig are in the same table.
// Each has its own outline; asleep they are a curled ball.
import { TAU, sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief, rope, through, mottle, line } from "./fishkit.js";
import { made, muscle, flex, zone, spot, coat, bead, bone, put, gait, sole } from "./landkit.js";

const solid = made("skin", 0.4);

const PINK = "#e8a8a0", MOUSE = [[114, 18], [104, 5], [86, -11], [66, -19], [44, -18], [12, -32], [-28, -34], [-58, -14], [-68, 16], [-56, 40], [-18, 50], [28, 48], [58, 42], [84, 35], [105, 28]];
const BEASTS = {      // p outline, c back, b belly, ear [x, y, a, b, turn, colour], eye [x, y, r], legs: hips of fore and hind leg, tail
  rato: { p: MOUSE, c: "#8c7664", b: "#e8dccc", ear: [53, -22, 14.5, 16, -0.2, PINK], eye: [87, 4.5, 4.5], legs: [44, -34], tail: [-62, 20, 1] },
  lemingue: { p: [[108, 18], [98, -2], [76, -20], [40, -34], [-20, -42], [-72, -30], [-98, 4], [-90, 38], [-44, 50], [20, 50], [70, 44], [98, 32]], c: "#b08040", b: "#f0dcb0", ear: [56, -18, 8, 8, 0, "#8c6438"], eye: [84, 0.5, 3.9], legs: [48, -48], tail: [-94, 26, 0.22], marks: q => { zone(q, [[104, 6], [60, -30], [-90, -44], [-100, -20], [40, -16]], "#1c1410", 1, 4); }, len: 13, back: "#4a3524" },
  porco_india: { p: [[114, 12], [108, -8], [90, -28], [62, -38], [20, -46], [-40, -50], [-90, -36], [-113, -2], [-106, 34], [-66, 49], [0, 52], [60, 48], [96, 36], [112, 24]], c: "#c87838", b: "#fcf4e8", ear: [58, -22, 15, 10, 0.7, "#6a4a3c"], eye: [88, -5.5, 4.9], legs: [56, -60], len: 17, marks: q => { zone(q, [[50, -60], [6, -60], [0, 0], [10, 60], [46, 60], [56, 10]], "#fffaf0", 1, 2.5); zone(q, [[-54, -60], [-130, -60], [-130, 60], [-60, 60], [-46, 0]], "#2a201c", 1, 3); zone(q, [[120, -10], [96, -32], [88, -12], [100, 8], [104, 40], [130, 40]], "#fffaf0", 1, 2); } },
  esquilo: { p: [[112, 6], [102, -10], [84, -24], [64, -25], [44, -12], [6, -20], [-34, -14], [-58, 12], [-54, 38], [-16, 45], [28, 42], [56, 32], [82, 26], [104, 18]], c: "#b85c28", b: "#fcf0e0", ear: [62, -31, 8.5, 14, 0.12, "#a04c20"], tuft: 1, eye: [86, -5.5, 4.9], legs: [44, -34], plume: "#a84e20" },
  caxinguele: { p: [[112, 8], [101, -7], [83, -19], [64, -20], [44, -8], [6, -15], [-34, -10], [-56, 14], [-52, 37], [-16, 43], [28, 40], [56, 31], [82, 26], [104, 19]], c: "#7c5a30", b: "#e8a050", ear: [62, -24, 9, 11, 0, "#8a6030"], eye: [86, -2.5, 4.6], legs: [44, -34], plume: "#7a5228", thin: 0.72 },
  ourico_terra: { p: [[116, 26], [100, 10], [80, -4], [58, -14], [40, 30], [44, 50], [80, 46], [104, 36]], c: "#c8a888", b: "#efe0cc", ear: [52, -2, 11, 12, 0, "#7a5c4c"], eye: [84, 8.5, 3.8], legs: [42, -48], spines: 1 },
  toupeira: { p: [[118, 24], [100, 14], [78, 0], [44, -14], [0, -22], [-50, -20], [-88, 0], [-98, 24], [-82, 46], [-30, 54], [30, 54], [76, 44], [102, 34]], c: "#38343a", b: "#5a545c", legs: [52, -58], tail: [-94, 24, 0.24], snout: 1, hands: 1, velvet: 1, len: 7 },
  tuco_tuco: { p: [[106, 18], [102, -6], [84, -26], [54, -32], [10, -36], [-40, -36], [-80, -18], [-92, 14], [-76, 42], [-24, 52], [30, 52], [72, 46], [98, 36]], c: "#94704a", b: "#dcc094", ear: [52, -20, 7, 7, 0, "#6c5038"], eye: [82, -7.5, 2.6], legs: [54, -50], tail: [-86, 22, 0.42], teeth: "#e88020", claws: 1, len: 13 },
  rato_toupeira: { p: [[106, 16], [100, -2], [82, -14], [56, -18], [20, -20], [-30, -24], [-70, -12], [-88, 14], [-76, 40], [-30, 50], [30, 48], [70, 40], [98, 32]], c: "#e4aea0", b: "#f8d8cc", eye: [80, -1.5, 2.6], legs: [48, -48], tail: [-84, 18, 0.45], teeth: "#fff8e0", naked: 1 },
};
// How far the tail hangs behind the body: four points of a chain that follow one another (overlay.js).
const lag = (p, u) => { const q = p.tail; if (!q) return 0; const v = Math.min(3.999, u * 4), k = v | 0, a = k ? q[k - 1] : 0; return a + (q[Math.min(3, k)] - a) * (v - k); };
export function beast(g, s, p) {
  const k = BEASTS[s.key] || { ...BEASTS.rato, c: s.c1, b: s.c2 }, t = p.t; if (p.rest || k.spines && p.state === 2) return curled(g, s, p, k);
  const run = p.go, skin = k.naked ? k.c : PINK, lc = blend(k.c, k.b, k.plume ? 0.05 : 0.25), fur = q => k.naked ? 0 : coat(q, "lf" + s.key, [-30, -16, 30, 16], 170, k.velvet ? 4 : 7, lc, 0.4, () => 0.5), up = muscle("bu " + s.key, lc, 12, 7, 24, fur, { gloss: 0.08, fuzz: k.naked ? 0 : 2 }), low = muscle("bl " + s.key, k.velvet ? "#d89890" : blend(lc, skin, 0.45), 6.5, 4.4, 20, null, { gloss: 0.1 }), sits = k.plume && p.state === 1 && run < 0.25;
  const limb = (X, hind, far, i) => { const [d, l] = gait(p.ph + i, run * (1 - p.air), 20, 13), f = far * 9, a = p.air * (hind ? -26 : 24), fx = X + f + d + a + (hind ? 2 : 4), fy = 61 - l - p.air * 8 + sole(p, fx, g, l, 10), hy = 34, kx = X + f + (hind ? 14 : -8) + d * 0.4 + a * 0.4, ky = 45 - l * 0.4; flex(g, up, 24, X + f, hy - 2, kx, ky, hind ? 1.4 : 1.05); flex(g, low, 20, kx, ky, fx - (hind ? 8 : 0), fy - 2, p.fat); const c = far ? dark(skin, 0.3) : skin, L = hind ? 19 : 11; line(g, [fx - (hind ? 9 : 1), fy, fx + L * 0.5, fy + 1], 5.4 * p.fat, css(c)); for (const q of [-1, 0, 1]) line(g, [fx + L * 0.4, fy, fx + L, fy + q * 2.2 + 0.6], (k.claws ? 2.6 : 2) * p.fat, css(k.claws ? "#f0e4cc" : c)); };
  const hop = p.air ? 0 : Math.abs(sin(p.ph)) * 5 * run; g.save(); g.translate(0, -hop); if (!sits) g.rotate(sin(p.ph) * 0.05 * run);
  if (k.tail) { const [X, Y, L] = k.tail, n = 118 * L; rope(g, sheet("tail " + s.key, 130, 22, x => solid(x, [[-62, -5.4 * (L < 0.6 ? 1.4 : 1)], [0, -3.4], [60, -1], [62, 0], [60, 1], [0, 3.4], [-62, 5.4 * (L < 0.6 ? 1.4 : 1)]], k.naked || L === 1 ? blend(PINK, k.c, 0.35) : k.c, L === 1 ? q => { for (let i = 0; i < 40; i++) line(q, [-60 + i * 3, -8, -60 + i * 3, 8], 0.7, "rgba(80,40,34,.35)"); } : null, { round: 4 })), 16, u => [X - n * u * (L === 1 ? 0.6 : 0.9), Y + (L === 1 ? 34 * sin(u * 2.4) : 10 * u) + sin(t * 1.1 - u * 3 + p.ph) * 6 * u * (0.6 + run) + lag(p, u)], p.fat > 1.2 ? 1.5 : 1); }
  if (k.plume) plume(g, s, p, k, run);
  if (!sits) { limb(k.legs[0], 0, 1, Math.PI * 0.9); limb(k.legs[1], 1, 1, 0.4 + (run > 0.7 ? 0 : Math.PI)); }
  if (sits) { limb(-22, 1, 1, 0); g.translate(-34, 34); g.rotate(-0.85); g.translate(34, -34); }
  const breath = 1 + 0.012 * sin(t * 4); g.save(); g.scale(1, breath); if (k.hands) for (const a of [1]) hand(g, p, a);
  lay(g, coatOf(s, k), 0, 0); g.restore();
  for (let i = 0; i < 3; i++) if (k.eye) { const X = k.p[0][0] - 8, Y = k.p[0][1] + 2; line(g, [X, Y, X - 6 + i * 5, Y - 14 + i * 12 + sin(t * 9 + i) * 1.2, X - 20 + i * 14, Y - 21 + i * 20], 0.9, "rgba(250,246,236,.65)"); }
  if (sits) { flex(g, up, 24, 48, 26, 74, 36, 0.8); spot(g, 88, 34, 8, 9, "#8a5428"); spot(g, 88, 27, 8.6, 4.6, "#5c3818"); line(g, [74, 36, 84, 34], 5, css(skin)); g.translate(-34, 34); g.rotate(0.85); g.translate(34, -34); limb(-30, 1, 0, 0); }
  else { limb(k.legs[0], 0, 0, 0); limb(k.legs[1], 1, 0, Math.PI + 0.4); } if (k.hands) hand(g, p, 0); g.restore();
}
const coatOf = (s, k) => sheet("coat " + s.key, 270, 190, x => {
  if (k.ear && !k.tuft) ear(x, k, 9, true); if (k.spines) quills(x, 1);
  if (k.snout) { solid(x, [[122, 26], [116, 19], [100, 14], [96, 32], [114, 33]], PINK, null, { round: 7, gloss: 0.7 }); spot(x, 121, 25, 2, 2, "#5a2c2c"); } if (k.teeth) for (const Y of [24, 36]) solid(x, [[98, Y - 5], [113, Y - 3], [116, Y + (Y < 30 ? 9 : -6)], [111, Y + (Y < 30 ? 9 : -6)], [98, Y + 3]], k.teeth, null, { round: 3, gloss: 0.8 });
  solid(x, k.p, k.c, q => {
    zone(q, [[112, 22], [80, 26], [30, 30], [-50, 30], [-100, 40], [-60, 80], [80, 80]], k.b, 1, 9); k.marks?.(q);
    if (k.naked) { for (let i = 0; i < 34; i++) { const X = 92 - i * 5.4; line(q, [X, -26, X - 5 + sin(i * 2) * 4, 10, X + 2, 50], 1.5, `rgba(150,70,62,${0.16 + i % 3 * 0.08})`); line(q, [X + 2, -26, X - 3 + sin(i * 2) * 4, 10, X + 4, 50], 1.2, "rgba(255,240,232,.3)"); } mottle(q, s.key, [-90, -20, 100, 50], 20, 12, 0.12, "255,220,210", "180,80,80"); }
    else coat(q, s.key, [-112, -50, 104, 54], k.velvet ? 1500 : 1900, k.len || 10, k.velvet ? "#8a8490" : k.c, k.velvet ? 0.22 : 0.34, (X, Y) => Math.PI - 0.1 - (Y - 10) * 0.006 + (X > 70 ? -0.4 : 0));
    if (k.eye) { spot(q, k.eye[0], k.eye[1], k.eye[2] * 2.1, k.eye[2] * 1.8, pale(k.c, 0.4), k.naked ? 0 : 0.4); line(q, [k.p[0][0] - 2, k.p[0][1] + 8, k.p[0][0] - 9, k.p[0][1] + 11.5, k.p[0][0] - 17, k.p[0][1] + 14], 1.3, "rgba(50,24,20,.5)"); }
  }, { round: 24, gloss: k.velvet ? 0.5 : 0.14, bump: k.naked ? 0.8 : 0.9, fuzz: k.naked ? 0 : k.velvet ? 2 : 4 });
  if (!k.snout) spot(x, k.p[0][0] - 1, k.p[0][1] - 1, 3.8, 3.2, k.spines ? "#1c1412" : "#c87878"); if (k.eye) bead(x, ...k.eye, 0, k.c); if (k.ear) ear(x, k, 0);
  if (k.spines) quills(x, 0);
}, 2);
function ear(x, k, dx, far) {
  const [X, Y, a, b, r, c] = k.ear; x.save(); x.translate(X + dx, Y); x.rotate(r); solid(x, [[0, -b], [a * 0.8, -b * 0.55], [a, b * 0.15], [a * 0.5, b * 0.8], [-a * 0.5, b * 0.8], [-a, b * 0.1], [-a * 0.8, -b * 0.6]], far ? dark(k.c, 0.25) : k.c, q => { if (!far) zone(q, [[0, -b * 0.75], [a * 0.62, -b * 0.3], [a * 0.5, b * 0.5], [-a * 0.3, b * 0.6], [-a * 0.65, 0]], c, 0.9, 2); }, { round: Math.min(a, b) * 0.6, gloss: 0.2, fuzz: 1.5 });
  if (k.tuft) { x.beginPath(); x.moveTo(-a * 0.55, -b * 0.62); x.quadraticCurveTo(-2, -b * 1.1, -3, -b - 15); x.quadraticCurveTo(3, -b * 1.05, a * 0.6, -b * 0.6); x.fillStyle = css(dark(c, 0.25)); x.fill(); } x.restore();
}
function quills(x, back) {
  const r = chance("quill" + back), n = back ? 200 : 560, L = []; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 1.12 - 0.12, d = back ? 0.93 : Math.sqrt(r()) * 0.94; L.push([-26 - cos(a) * d * 82 + 6, 42 - sin(a) * d * 80, a, d]); } if (!back) { solid(x, [[52, -16], [30, -36], [-20, -42], [-76, -24], [-106, 14], [-104, 44], [-60, 52], [20, 50], [46, 30]], "#5c4838", null, { round: 30 }); for (let i = 0; i < 130; i++) { const u = r(), v = r(); L.push([46 - u * 60, -14 - u * 22 + v * 34, 1.9 - u * 0.4, 0.8]); } } L.sort((a, b) => a[0] - b[0]);
  for (const [X, Y, a, d] of L) { const w = Math.PI - 0.55 + (Math.PI / 2 - a) * -0.7 * d - 0.2, l = 17 + r() * 8, q = w + (r() - 0.5) * 0.5, x2 = X + cos(q) * l, y2 = Y - Math.abs(sin(q)) * l * (a < 0.1 ? -0.2 : 1); line(x, [X, Y, x2, y2], 2.8, "#33261e"); line(x, [X, Y, X + (x2 - X) * 0.7, Y + (y2 - Y) * 0.7], 1.7, "#f0e0c4"); line(x, [X + (x2 - X) * 0.35, Y + (y2 - Y) * 0.35, X + (x2 - X) * 0.6, Y + (y2 - Y) * 0.6], 1.8, "#6a4c38"); }
}
function plume(g, s, p, k, run) {      // the tail of a squirrel: an S over the back at rest, straight behind in a leap
  const w = k.thin || 1, e = Math.max(run * 0.75, p.air); rope(g, sheet("plume " + s.key, 210, 110, x => { const r = chance(s.key); for (let i = 0; i < 1500; i++) { const u = r(), a = -96 + u * 180, h = 36 * w * sin(0.35 + u * 2.6) ** 0.7, v = (r() - 0.5) * 2, c = Math.abs(v) > 0.72 ? blend(k.plume, "#fff0d8", 0.35) : r() < 0.5 ? dark(k.plume, 0.3) : pale(k.plume, 0.12); line(x, [a, v * h * 0.25, a + 9, v * h * 0.7, a + 21, v * h], 1.7, css(c, 0.9)); } }), 18, u => { const sw = sin(p.t * 1.2 - u * 2 + p.ph) * 5 * u, X = -44 - 62 * sin(u * 2.1) + (u > 0.66 ? (u - 0.66) * 60 : 0) * -0.6, Y = 24 - 104 * u ** 1.15; return [X + (-44 - 128 * u - X) * e + sw * 0.5, Y + (16 - 26 * sin(u * 2.8) - Y) * e + sw]; }, 1);
}
function hand(g, p, far) {      // the shovel of the mole, turned outwards
  const a = sin(p.ph + far * Math.PI) * (0.25 + 0.5 * p.go), c = far ? "#a86c68" : "#eab0a6"; g.save(); g.translate(56 + far * 12, 36); g.rotate(0.35 + a); lay(g, sheet("mole hand" + far, 80, 70, x => { solid(x, [[-10, -12], [8, -15], [22, -8], [25, 6], [14, 17], [-4, 16], [-12, 4]], c, null, { round: 10, gloss: 0.5 }); for (let i = 0; i < 5; i++) { const b = -0.75 + i * 0.4; line(x, [12 + cos(b) * 9, sin(b) * 14, 20 + cos(b) * 20, sin(b) * 25], 5, css(pale(c, 0.55))); line(x, [14 + cos(b) * 12, sin(b) * 16, 20 + cos(b) * 20, sin(b) * 25], 1.6, "rgba(255,255,255,.7)"); } })); g.restore();
}
function curled(g, s, p, k) {
  const b = 1 + 0.02 * sin(p.t * 1.5); g.save(); g.translate(0, 64); g.scale(1 / b, b); g.translate(0, -64); if (k.plume) { g.save(); g.translate(20, 40); g.scale(1, 0.8); plume(g, { key: s.key }, { t: 0, ph: 0, air: 0 }, k, 0.2); g.restore(); }
  lay(g, sheet("curled " + s.key, 210, 170, x => { const B = [[78, 34], [66, 0], [34, -24], [-8, -32], [-50, -20], [-76, 10], [-78, 40], [-54, 60], [0, 64], [56, 62]], c = k.spines ? "#5c4838" : k.c; if (k.spines) { const r = chance("ball"); solid(x, B, c, null, { round: 30 }); for (let i = 0; i < 700; i++) { const a = r() * TAU, d = Math.sqrt(r()), X = cos(a) * d * 74, Y = 17 + sin(a) * d * 44, l = 18, w = a + (r() - 0.5) * 0.9, x2 = X + cos(w) * l, y2 = Math.min(63, Y + sin(w) * l); line(x, [X, Y, x2, y2], 2.6, "#33261e"); line(x, [X, Y, (X + x2 * 2) / 3, (Y + y2 * 2) / 3], 1.6, i % 3 ? "#f0e0c4" : "#8a6c50"); } spot(x, 62, 48, 5, 4, "#1c1412"); return; }
    solid(x, B, c, q => { k.marks?.(q); if (k.naked) for (let i = 0; i < 22; i++) line(q, [70 - i * 7, -34, 60 - i * 7, 20, 70 - i * 7, 64], 1.6, "rgba(150,70,62,.24)"); else coat(q, s.key, [-80, -34, 78, 64], 1500, k.len || 10, c, 0.34, (X, Y) => Math.atan2(Y - 30, X) + 1.9); }, { round: 30, gloss: 0.15, bump: 0.9, fuzz: k.naked ? 0 : 4 });
    solid(x, [[88, 58], [74, 38], [46, 28], [20, 36], [14, 56], [40, 64], [76, 64]], pale(c, 0.05), q => { zone(q, [[90, 56], [50, 56], [20, 66], [90, 70]], k.b, 0.9, 4); if (!k.naked) coat(q, "h" + s.key, [14, 28, 84, 64], 260, 7, c, 0.3); }, { round: 15, gloss: 0.15, cast: 0.5, fuzz: k.naked ? 0 : 2 }); if (k.eye) bead(x, 60, 47, Math.max(3.4, k.eye[2]), 0, c, 1); spot(x, 86, 57, 4, 3.4, "#c87878"); if (k.ear) { x.save(); x.translate(30 - k.ear[0], 36 - k.ear[1]); ear(x, k, 0); x.restore(); }
    if (k.tail) { x.beginPath(); x.moveTo(-70, 48); x.quadraticCurveTo(-20, 72, 20 + 50 * k.tail[2], 60); x.strokeStyle = css(k.naked || k.tail[2] === 1 ? blend(PINK, k.c, 0.35) : dark(k.c, 0.1)); x.lineWidth = 7; x.lineCap = "round"; x.stroke(); } if (k.hands) { spot(x, 66, 60, 12, 6, "#eab0a6"); }
  })); g.restore();
}
