// Tools for the animals of the land and the air, on top of fishkit.js. All stand with their feet at y = 64.
// The pose has, besides ph, go, t and state: fly 0..1 (wings at work), air 0..1 (nothing under the feet),
// wet (in water), rest (asleep) and fat (legs are drawn thicker when the animal is tiny on the screen).
import { TAU, sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief, rays, through, line } from "./fishkit.js";
import { bone, put, gait, sole } from "./reefshell.js";
export { bone, put, gait, sole };

export const FLOOR = 64;
// A lit body from points around its edge; dress(q) paints marks inside; o.fuzz: length of the hair at the edge.
export function solid(x, pts, c, dress, o = {}) {
  const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), f = 8 + (o.fuzz || 0) * 2;
  relief(x, [Math.min(...X) - f, Math.min(...Y) - f, Math.max(...X) + f, Math.max(...Y) + f], q => {
    through(q, pts); q.fillStyle = css(c); q.fill(); if (o.fuzz) edge(q, pts, o.fuzz, c);
    if (dress) { q.globalCompositeOperation = "source-atop"; dress(q); }
  }, { round: 22, gloss: 0.3, ...o });
}
export function edge(q, pts, len, c) {
  const n = pts.length, r = chance(n + "e"), mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n; q.strokeStyle = css(c); q.lineWidth = 1.5; q.beginPath();
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], d = pts[(i + 1) % n], e = pts[(i + 2) % n], m = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 1.8); for (let k = 0; k < m; k++) { const u = k / m, h = (p, q, r, s) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u), X = h(a[0], b[0], d[0], e[0]), Y = h(a[1], b[1], d[1], e[1]), l = len * (0.5 + r() * 0.8), w = Math.atan2(Y - my, X - mx); q.moveTo(X - cos(w) * 3, Y - sin(w) * 3); q.lineTo(X + cos(w) * l * 0.7 - l * 0.8, Y + sin(w) * l * 0.7 + l * 0.12); } } q.stroke();
}
export function zone(q, pts, c, a = 1, soft = 4) { q.save(); if (soft) q.filter = `blur(${soft * q.getTransform().a}px)`; through(q, pts); q.fillStyle = css(c, a); q.fill(); q.restore(); }
export const spot = (q, X, Y, a, b, c, o = 1, turn = 0) => { oval(q, X, Y, a, b, turn); q.fillStyle = css(c, o); q.fill(); };
// solid() with the surface of a group: const solid = made("plate", 0.6)
export const made = (grain, rough, more) => (x, pts, c, dress, o) => solid(x, pts, c, dress, { grain, rough, ...more, ...o });
// A limb with muscle, thick near the hip (left) and narrow at the knee; lay it with put().
// len: about how long it will be, so that its surface is not squeezed.
export const muscle = (key, c, w0, w1, len, dress, o = {}) => sheet("muscle " + key, len * 1.1 + w0 * 2 + 12, w0 * 2 + 20, x => solid(x, [[-0.5, -0.3], [-0.42, -0.92], [-0.2, -1], [0.08, -0.72]].map(([a, b]) => [a * len - (a < -0.3 ? w0 * 0.35 : 0), b * w0]).concat([[len * 0.34, -w1], [len * 0.5, -w1 * 0.75], [len * 0.5 + w1 * 0.7, 0], [len * 0.48, w1 * 0.8], [len * 0.3, w1], [len * 0.04, w0 * 0.72], [-len * 0.24, w0 * 0.96], [-len * 0.46 - w0 * 0.3, w0 * 0.75]]), c, dress, { round: w0 * 0.8, cast: 0.4, ...o }));
export function flex(g, m, len, x0, y0, x1, y1, w = 1) { const t = g.getTransform(), l = Math.hypot(x1 - x0, y1 - y0) / len; g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.scale(l, w); lay(g, m); g.setTransform(t); }
// Combed hair over a box: strokes of a light and a dark tone; way(X, Y) is the angle they lie at.
export function coat(q, seed, [l, t, r, b], n, len, c, a = 0.5, way = () => Math.PI - 0.25) {
  const f = chance(seed); q.lineCap = "round"; for (const [tone, o] of [[dark(c, 0.55), a], [pale(c, 0.5), a * 0.8]]) { q.beginPath(); for (let i = 0; i < n / 2; i++) { const X = l + f() * (r - l), Y = t + f() * (b - t), w = way(X, Y) + (f() - 0.5) * 0.5, m = len * (0.6 + f() * 0.7); q.moveTo(X, Y); q.quadraticCurveTo(X + cos(w) * m * 0.5, Y + sin(w) * m * 0.5 - 1, X + cos(w) * m, Y + sin(w) * m); } q.strokeStyle = css(tone, o); q.lineWidth = 1.1; q.stroke(); }
}
// Small feathers in rows, their free edge to the tail.
export function plumes(q, [l, t, r, b], s, c, a = 0.35) { for (let i = 0, X = r; X > l; X -= s * 0.95, i++) for (let Y = t + i % 2 * s * 0.6; Y < b; Y += s * 1.2) { q.beginPath(); q.arc(X, Y, s * 0.82, 1.9, 4.4); q.strokeStyle = css(dark(c, 0.6), a); q.lineWidth = 1.1; q.stroke(); q.beginPath(); q.arc(X + 1.6, Y, s * 0.8, 2.1, 4); q.strokeStyle = css(pale(c, 0.6), a * 0.6); q.stroke(); } }
// A round shining eye of a beast or bird; shut: only the lid.
export function bead(x, X, Y, r, iris, lid, shut) {
  if (shut) { x.beginPath(); x.arc(X, Y - r * 0.3, r, 0.35, 2.8); x.strokeStyle = css(dark(lid, 0.65)); x.lineWidth = Math.max(1.8, r * 0.36); x.lineCap = "round"; x.stroke(); return; }
  spot(x, X, Y, r * 1.2, r * 1.14, dark(lid, 0.6), 0.8); if (iris) { spot(x, X, Y, r, r, iris); spot(x, X + r * 0.06, Y, r * 0.6, r * 0.6, "#050608"); } else spot(x, X, Y, r, r, "#0b080a");
  spot(x, X + r * 0.22, Y - r * 0.42, r * 0.26, r * 0.18, "#e8f0f8", 0.9, 0.4); x.beginPath(); x.ellipse(X, Y - r * 0.12, r * 1.12, r * 1.08, 0, 3.5, 5.9); x.strokeStyle = css(dark(lid, 0.35)); x.lineWidth = r * 0.34; x.lineCap = "round"; x.stroke();      // the upper lid cuts the ball of the eye
}
// The eye of an insect: a dark dome of small lenses with a soft light, never a white of the eye.
export function facet(x, X, Y, a, b, c = "#1a1210", turn = 0) {
  x.save(); x.translate(X, Y); x.rotate(turn); solid(x, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cos(i * TAU / 8) * a, sin(i * TAU / 8) * b]), c, null, { round: Math.min(a, b) * 0.8, gloss: 0.9, tight: 18, grain: "plate", rough: 0.35 });
  x.globalAlpha = 0.5; oval(x, 0, 0, a, b); x.strokeStyle = css(dark(c, 0.7)); x.lineWidth = 0.9; x.stroke(); x.restore();
}
// The leg of an insect or spider: joints x, y, x, y ... with a dark edge and a lit side.
export function leg(g, d, w, c) {
  const n = d.length, path = f => { g.beginPath(); for (let k = 0; k < n - 2; k += 2) f(d[k], d[k + 1], d[k + 2], d[k + 3], k / 2); }, wide = k => w * [1.25, 0.8, 0.5, 0.42][Math.min(3, k)];
  const seg = (e, lift, f = 1) => (x0, y0, x1, y1, k) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y0 - y1) / l, ny = (x1 - x0) / l, v = (wide(k) * f + e) / 2, z = (wide(k) * 0.62 * f + e) / 2, mx = x0 + (x1 - x0) * 0.35, my = y0 + (y1 - y0) * 0.35 - lift; g.moveTo(x0 + nx * z, y0 + ny * z - lift); g.quadraticCurveTo(mx + nx * v * 1.5, my + ny * v * 1.5, x1 + nx * z * 0.85, y1 + ny * z * 0.85 - lift); g.lineTo(x1 - nx * z * 0.85, y1 - ny * z * 0.85 - lift); g.quadraticCurveTo(mx - nx * v * 1.5, my - ny * v * 1.5, x0 - nx * z, y0 - ny * z - lift); g.closePath(); g.moveTo(x1 + z, y1 - lift); g.arc(x1, y1 - lift, z, 0, TAU, true); };
  path(seg(1.7, 0)); g.fillStyle = css(dark(c, 0.55)); g.fill(); path(seg(0, 0)); g.fillStyle = css(c); g.fill(); path(seg(0, w * 0.13, 0.36)); g.fillStyle = css(pale(c, 0.4), 0.55); g.fill();
}
// Six legs in two tripods. hips: [x, y] of the front, middle and hind leg; reach: how far each foot stands
// from its hip; knee: how high. In flight (fold 1) they hang drawn in.
export function six(g, p, hips, reach, knee, w, c, far, o = {}) {
  const f = p.air || 0; for (let i = 0; i < 3; i++) { const [X, Y] = hips[i], [d, l] = gait(p.ph + (i + far) % 2 * Math.PI + i * 0.25, p.go * (1 - f), o.step || 15, 9), fx = X + reach[i] + d + far * 7, fy = FLOOR - l - far * 3 + sole(p, fx, g, f > 0.3 ? 9 : l, w * 0.9), bx = X + (reach[i] * 0.3 - 14) * (o.trail ?? 1), by = Y + 26, tx = fx + (bx - fx) * f, ty = fy + (by - fy) * f, kx = X + (tx - X) * 0.52, ky = Math.min(Y, ty) - (knee[i] ?? knee) * (1 - f * 0.9) + far * 2, e = Math.sign(reach[i]) * 9 * (1 - f); leg(g, [X, Y, kx, ky, tx - e * 0.6, ty - 3, tx + e, ty], w * p.fat, far ? dark(c, 0.35) : c); }
}
// A clear wing with veins, root at 0,0, lying along +x.
export const glassWing = (key, len, wide, c, a, veins = 9, rim) => sheet("wing " + key, len * 2 + 20, wide * 2 + 24, x => {
  const P = [[0, 0], [len * 0.3, -wide * 0.5], [len * 0.75, -wide * 0.62], [len, -wide * 0.22], [len * 0.94, wide * 0.3], [len * 0.55, wide * 0.55], [len * 0.18, wide * 0.3]]; through(x, P); const f = x.createLinearGradient(0, -wide, len, wide); f.addColorStop(0, css(c, a)); f.addColorStop(0.5, css(pale(c, 0.6), a * 0.7)); f.addColorStop(1, css(blend(c, "#9fc8e8", 0.5), a)); x.fillStyle = f; x.fill(); x.save(); x.clip(); x.strokeStyle = css(dark(c, 0.6), Math.min(0.85, a + 0.3)); x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i < veins; i++) { const v = i / (veins - 1); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, wide * (v * 1.1 - 0.62), len * (1.02 - v * 0.3), wide * (v * 1.2 - 0.6)); if (i > 1) { x.moveTo(len * (0.4 + v * 0.3), wide * (v * 1.1 - 0.7)); x.lineTo(len * (0.44 + v * 0.3), wide * (v * 1.1 - 0.5)); } } x.stroke(); x.strokeStyle = "rgba(255,255,255,.4)"; x.lineWidth = 3; x.beginPath(); x.moveTo(len * 0.2, -wide * 0.24); x.lineTo(len * 0.8, -wide * 0.32); x.stroke(); x.restore(); through(x, P); x.strokeStyle = css(rim || dark(c, 0.55), 0.8); x.lineWidth = 1.8; x.stroke();
});
// Beating wings are a blur: a few faint copies between the two ends of the stroke.
export function blurWing(g, s, x, y, from, to, ph, n = 4, a = 0.5) { const m = g.getTransform(); for (let i = 0; i < n; i++) { const u = 0.5 + 0.5 * sin(ph * 1 + i * TAU / n); g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(from + (to - from) * u); lay(g, s); g.restore(); } g.setTransform(m); }
