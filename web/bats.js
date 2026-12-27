// Bats: in flight the hand is the wing, skin between long fingers; asleep they hang by the feet, wrapped.
import { TAU, sin, cos, css, dark, pale, blend } from "./paint.js";
import { sheet, lay, line, through } from "./fishkit.js";
import { made, zone, spot, coat, bead } from "./landkit.js";

const solid = made("skin", 0.7);

const BATS = { morcego: { c: "#6a4c38", b: "#c8a888", skin: "#4a3630", ear: [18, 36], face: "#8a6654" }, morcego_fruta: { c: "#7c5c40", b: "#e0c49c", skin: "#3a2c28", ear: [11, 20], face: "#a07c58", fox: 1, leaf: 1 }, morcego_pescador: { c: "#d88038", b: "#f8d0a0", skin: "#6a4636", ear: [10, 30], face: "#c88860", feet: 1 } };
const head = (x, k, shut) => {
  for (const [X, a, f] of [[70, 0.1, 1], [54, -0.12, 0]]) { x.save(); x.translate(X, -20); x.rotate(a); const [w, h] = k.ear; solid(x, [[-w * 0.6, 4], [-w * 0.75, -h * 0.5], [0, -h], [w * 0.75, -h * 0.45], [w * 0.6, 4]], f ? dark(k.skin, 0.1) : pale(k.skin, 0.12), q => { zone(q, [[-w * 0.3, 4], [-w * 0.35, -h * 0.5], [0, -h * 0.8], [w * 0.4, -h * 0.4], [w * 0.3, 4]], f ? k.skin : "#c08878", 0.7, 2); }, { round: 6, gloss: 0.2 }); x.restore(); }
  solid(x, k.fox ? [[108, 0], [98, -10], [78, -22], [56, -24], [40, -8], [44, 14], [66, 18], [92, 12], [106, 8]] : [[96, 0], [90, -14], [74, -25], [54, -24], [40, -6], [46, 15], [68, 19], [90, 12]], k.c, q => { zone(q, [[110, -4], [82, -10], [78, 10], [110, 14]], k.face, 0.95, 3); coat(q, "bh", [40, -26, 86, 20], 420, 9, k.c, 0.36, () => 2.9); }, { round: 16, gloss: 0.15, fuzz: 4, cast: 0.3 });
  const n = k.fox ? 104 : 93; if (k.leaf) solid(x, [[n - 5, -3], [n - 1, -18], [n + 4, -3]], k.face, null, { round: 3 }); spot(x, n + 1, 1, 3.4, 3, "#2c1a18"); bead(x, 78, -8, k.fox ? 4.2 : 2.9, 0, k.c, shut); line(x, [n - 1, 7, n - 11, 10, n - 19, 11.5], 1.7, "rgba(30,14,12,.7)");
};
const wing = (s, k, far) => sheet(`bat wing ${s.key} ${far}`, 270, 230, x => {      // root at 0,0, spread upwards and back
  const c = far ? dark(k.skin, 0.25) : k.skin, F = [[30, -104], [-22, -112], [-76, -88], [-112, -34]], W = [22, -44], P = [[10, 4], [24, -22], W, [30, -104]]; x.beginPath(); x.moveTo(14, 6); x.quadraticCurveTo(34, -20, ...W); x.lineTo(30, -104); F.slice(1).forEach(([a, b], i) => { const [e, f] = F[i]; x.quadraticCurveTo((a + e) / 2 * 0.84 + 2, (b + f) / 2 * 0.84, a, b); }); x.quadraticCurveTo(-66, -14, -46, 14); x.closePath();
  const f = x.createLinearGradient(20, 0, -70, -110); f.addColorStop(0, css(pale(c, 0.1), 0.97)); f.addColorStop(1, css(blend(c, "#c07060", 0.3), 0.92)); x.fillStyle = f; x.fill(); x.save(); x.clip(); for (let i = 0; i < 26; i++) line(x, [-46 + i * 3, 10, -70 + i * 6, -40, -90 + i * 6, -100], 0.8, "rgba(255,210,190,.12)"); x.restore();
  for (const [a, b] of F) { line(x, [...W, (W[0] + a) / 2 + 7, (W[1] + b) / 2 - 4, a, b], 3, css(dark(c, 0.35))); line(x, [W[0] - 0.8, W[1] - 1, (W[0] + a) / 2 + 6, (W[1] + b) / 2 - 5, a, b], 1.2, css(pale(c, 0.35), 0.8)); } line(x, [8, 6, 32, -18, ...W], 6.5, css(blend(c, k.c, 0.4))); line(x, [W[0], W[1], W[0] + 10, W[1] - 6], 2.6, css(pale(c, 0.3)));
});
export function bat(g, s, p) {
  const k = BATS[s.key] || BATS.morcego, t = p.t;
  if (p.fly < 0.5) return roost(g, s, p, k);
  const f = sin(p.ph), up = 0.18 + 0.86 * f, y = -f * 8; g.save(); g.translate(0, y + 6); g.rotate(-0.1);
  const flap = (far, X) => { g.save(); g.translate(X, 0); g.transform(1, 0, -0.12 - 0.2 * cos(p.ph), Math.abs(up) < 0.12 ? 0.12 * Math.sign(up || 1) : up, 0, 0); lay(g, wing(s, k, far)); g.restore(); }; flap(1, 26);
  lay(g, sheet("bat body " + s.key, 240, 120, x => { for (const Y of [12, 18]) { line(x, [-48, Y, -78, Y + 4, k.feet ? -104 : -86, Y + 10], k.feet ? 5 : 3.4, css(dark(k.skin, 0.1))); for (const a of [-3, 0, 3]) line(x, [k.feet ? -104 : -86, Y + 10, k.feet ? -115 : -94, Y + 13 + a * 1.6], 1.8, "#d8c0a8"); } solid(x, [[-46, 10], [-26, 8], [-8, 18], [-54, 40], [-84, 26]], k.skin, null, { round: 5 }); solid(x, [[60, -8], [30, -20], [-10, -18], [-48, -2], [-60, 14], [-36, 24], [10, 28], [52, 18]], k.c, q => { zone(q, [[70, 8], [0, 12], [-60, 16], [-20, 50], [60, 40]], k.b, 0.95, 6); coat(q, "b", [-60, -22, 62, 30], 900, 11, k.c, 0.36); }, { round: 20, gloss: 0.12, bump: 0.8, fuzz: 4 }); head(x, k, 0); })); flap(0, 14); g.restore();
}
function roost(g, s, p, k) {      // hung: feet up at y = -64 when p.hang, else crouched on the ground
  const sw = sin(p.t * 0.9) * 0.03; g.save(); if (p.hang) { g.translate(0, -64); g.rotate(sw); } else { g.translate(-6, 64); g.scale(0.9, 0.9); g.rotate(-Math.PI / 2 - 0.0); g.translate(0, 0); g.rotate(Math.PI / 2); g.scale(1, -1); g.translate(0, 0); }
  lay(g, sheet(`roost ${s.key} ${p.rest ? 1 : 0} ${p.hang ? 1 : 0}`, 170, 400, x => { if (p.hang) { for (const X of [-8, 8]) { line(x, [X, 0, X * 1.2, 14, X * 1.4, 30], 5, css(k.skin)); for (const a of [-4, 0, 4]) line(x, [X, 3, X + a, -5], 2.2, "#d8c0a8"); } }
    const y0 = p.hang ? 0 : -14; x.save(); x.translate(0, y0); solid(x, [[-10, 22], [12, 22], [28, 44], [32, 84], [20, 112], [0, 120], [-20, 112], [-32, 84], [-26, 44]], k.c, q => { coat(q, "r", [-36, 20, 36, 122], 800, 10, k.c, 0.36, () => Math.PI / 2); zone(q, [[-10, 60], [14, 60], [16, 118], [-12, 118]], k.b, 0.8, 5); }, { round: 20, gloss: 0.12, fuzz: 3 });
    for (const a of [1, -1]) { solid(x, [[a * 6, 18], [a * 30, 34], [a * 40, 70], [a * 34, 104], [a * 22, 122], [a * 10, 100], [a * 5, 60]], a > 0 ? k.skin : dark(k.skin, 0.12), q => { for (let i = 0; i < 4; i++) line(q, [a * 28, 118, a * (34 - i * 8), 70, a * (26 - i * 6), 22], 2, css(pale(k.skin, 0.3), 0.6)); }, { round: 11, gloss: 0.3, cast: 0.4 }); }
    x.save(); x.translate(0, 126); x.scale(1, -1); x.translate(-62, 4); head(x, k, p.rest); x.restore(); x.restore(); })); g.restore();
}
