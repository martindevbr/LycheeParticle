// Small birds. The body is one picture: the build of its family (birdbuild.js) with the patterns of its species
// (birdbook.js). The wings are fans of feathers: they beat in flight, drawn in on the way up, and rest for a
// while (p.glide) as in life; standing they lie folded on the back. Asleep it is a ball of feathers.
import { sin, cos, css, dark, pale, blend } from "./paint.js";
import { sheet, lay, line } from "./fishkit.js";
import { solid, zone, spot, coat, plumes, bead, leg, gait, sole } from "./landkit.js";
import { BIRDS } from "./birdbook.js";
import { buildOf, fit } from "./birdbuild.js";

// One feather from root to tip.
export function feather(x, X, Y, a, l, w, c, tip) {
  x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, -w * 0.3); x.bezierCurveTo(l * 0.4, -w * 0.75, l * 0.85, -w * 0.6, l, 0); x.bezierCurveTo(l * 0.85, w * 0.7, l * 0.4, w * 0.7, 0, w * 0.3); x.closePath(); const f = x.createLinearGradient(0, -w * 0.6, 0, w * 0.6); f.addColorStop(0, css(pale(c, 0.22))); f.addColorStop(0.5, css(c)); f.addColorStop(1, css(dark(c, 0.42))); x.fillStyle = f; x.fill(); if (tip) { x.save(); x.clip(); x.fillStyle = css(tip, 0.9); x.fillRect(l * 0.82, -w, l, w * 2); x.restore(); } x.strokeStyle = css(dark(c, 0.6), 0.55); x.lineWidth = 0.8; x.stroke(); line(x, [0, 0, l * 0.92, 0], 0.9, css(pale(c, 0.4), 0.6)); x.restore();
}
// The open wing, raised; its root is at 0,0. Nine hand feathers, seven of the arm, three rows of coverts.
const spread = (key, k, b, far) => sheet(`spread ${key} ${far}`, 330, 380, x => {
  const c = far ? dark(k.w, 0.28) : k.w, tone = far ? dark(k.c, 0.3) : k.c, [hand, arm, point] = b.open;
  for (let i = 0; i < 9; i++) { const u = i / 8; feather(x, 14 - u * 12, -40 - 12 * (1 - u), -1.36 - u * (0.95 + point * 0.25), hand * (1 - u * (0.2 + point * 0.42)) * (i ? 1 : 0.94 + point * 0.06), 15 - point * 3, c, 0); }
  for (let i = 0; i < 7; i++) { const u = i / 6; feather(x, 4 - u * 22, -34 + u * 28, -2.3 - u * 0.55, arm * (1 - u * 0.13), 15, dark(c, 0.05)); }
  if (k.bars) for (let i = 0; i < 7; i++) feather(x, 14 - i * 7, -34 + i * 5, -2.05 - i * 0.1, 30, 11, c, k.bars); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) feather(x, 18 - i * 7 - r * 3, -40 + i * 7 + r * 8, -1.85 - i * 0.14, 24, 11, blend(c, tone, 0.35 + r * 0.25));
  solid(x, [[20, 6], [26, -20], [20, -50], [8, -46], [-2, -20], [-14, 8]], tone, q => plumes(q, [-20, -50, 30, 10], 6, k.c, 0.3), { round: 9, gloss: k.gloss ? 0.7 : 0.15 });
});
const folded = (key, k) => sheet("folded " + key, 200, 90, x => {      // shoulder at 40,-6, points at the tail
  for (let i = 0; i < 6; i++) feather(x, 6 - i * 3, i * 2.2, 2.98 - i * 0.055, 92 - i * 9, 13, k.w); for (let i = 0; i < 5; i++) feather(x, 22 - i * 5, -4 + i * 5, 3.02 - i * 0.09, 56, 15, blend(k.w, k.c, 0.15)); if (k.bars) for (let i = 0; i < 5; i++) feather(x, 30 - i * 4, -8 + i * 6.4, 2.9 - i * 0.05, 26, 11, k.w, k.bars);
  solid(x, [[46, -4], [34, -16], [8, -15], [-8, -4], [0, 12], [22, 19], [40, 12]], blend(k.c, k.w, 0.2), q => { plumes(q, [-14, -18, 50, 22], 7, k.c, 0.25); if (k.scallop) for (let i = 0; i < 40; i++) { q.beginPath(); q.arc(44 - i % 8 * 8, -14 + (i / 8 | 0) * 7 + i % 2 * 3.5, 4.4, 1.9, 4.4); q.strokeStyle = css(k.scallop); q.lineWidth = 2.4; q.stroke(); } }, { round: 6, depth: 0.5, gloss: k.gloss ? 0.4 : 0.08, cast: 0.12 });
});
const body = (s, k, b, z, fly) => sheet(`bird ${s.key} ${z} ${fly}`, 310, 180, x => {
  const at = fit(b), [L, W, F, tc, kind] = k.tail, n = fly && !F ? 8 : 5, [tx, ty] = b.tail, cock = fly ? 0 : z ? 0.05 : b.cock || 0.14;
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, l = kind === "long" ? L * (1 - Math.abs(u) * 0.9) : L * (1 - (1 - Math.abs(u) * 2) * F * 0.55); feather(x, tx, ty + u * 7, Math.PI - u * (F ? 0.3 + F * 0.22 : fly ? 0.8 : 0.16) - 0.02 + cock, l, F > 0.8 && Math.abs(u) > 0.4 ? W * 0.62 : W, i % 2 ? tc : dark(tc, 0.12)); }
  if (fly) for (const Y of [0, 5]) { line(x, [tx + 34, 18 + Y * 0.6, tx + 6, 9 + Y], 3, css(dark(k.leg, 0.2))); for (const a of [-2.5, 0, 2.5]) line(x, [tx + 7, 9 + Y, tx - 5, 8 + Y + a], 1.6, css(dark(k.leg, 0.3))); }      // feet drawn up under the tail
  const [hx, hy, r] = b.head; if (k.crest) for (let i = 0; i < 7; i++) feather(x, hx + 4 - i * r * 0.2, hy - r * 0.82 + i * 1.4, Math.PI + 0.62 - i * 0.05, (30 * k.crest[1] + 9) * (fly ? 0.8 : 1), 8, k.crest[0]); if (!z) bill(x, k, b);
  solid(x, z ? b.p.map(([X, Y]) => [X, Y > 0 ? Y * 1.1 : Y * 1.04]) : fly ? b.p.map(([X, Y]) => [X * 1.03, Y > 0 ? Y * 0.86 : Y * 0.96]) : b.p, k.c, q => {
    const Z = (P, c, a = 1, soft = 3) => zone(q, P.map(([X, Y]) => at(X, Y)), c, a, soft), D = (X, Y, a, d, c) => { const [u, v, f] = at(X, Y); spot(q, u, v, a * f, d * f, c); };
    Z([[88, -14], [60, -2], [20, 4], [-30, 6], [-80, 8], [-60, 60], [80, 60]], k.b, 1, 7); k.marks?.(q, Z, D); plumes(q, [-74, -60, hx - r, 46], 6.4, k.c, 0.2); plumes(q, [hx - r, hy - r, hx + r * 0.7, hy + r], 3.6, k.c, 0.12); coat(q, s.key, [-74, -62, 90, 46], 460, 6, k.c, 0.16, (X, Y) => Math.PI - 0.2 + (Y > 0 ? -0.2 : 0.25));
    if (!z) line(q, [hx + r + 2, hy + 4, hx + r * 0.72, hy + 5, hx + r * 0.5, hy + 7], 1.4, "rgba(20,14,12,.6)");      // the corner of the bill
  }, { round: 27, gloss: k.gloss ? 0.75 : 0.16, bump: 0.9, rough: 0.6, fuzz: z ? 3 : 1.3 });
  if (z) for (let i = 0; i < 5; i++) feather(x, 40 - i * 5, -26 + i * 4, 3.4 - i * 0.1, 34, 13, blend(k.w, k.c, 0.4)); const [ex, ey, er] = b.eye; if (k.ring) spot(x, ex, ey, er * 1.45, er * 1.4, k.ring); bead(x, ex, ey, er, k.eye, k.c, z);
});
export function bird(g, s, p) {
  const k = BIRDS[s.key] || { c: s.c1, b: s.c2, w: dark(s.c1, 0.2), tail: [46, 12, 0, s.c1], bill: [18, 9, "#3a3430"], leg: "#7c6858" }, b = buildOf(s.key), t = p.t, fly = p.fly > 0.5, z = p.rest ? 1 : 0, still = fly ? p.glide || 0 : 0, shut = still > 0.5 && b.glide === "bound", cling = b === buildOf("pica_pau");
  const beat = sin(p.ph) * (1 - still) + (b.glide === "soar" ? 0.3 : 0) * still, eats = p.state === 1 && !fly && !z, sips = p.state === 6 && !fly && !z, [hx, hy] = b.hip, high = 21 * b.leg, tip = (b.cock || 0.14) + Math.asin(Math.min(0.9, (high + 4 + hy - b.tail[1]) / (hx - b.tail[0] + k.tail[0]))), keep = tip - 0.06 - k.tail[2] * 0.12, up = fly ? 0.03 + 0.05 * (1 - still) : z ? 0.06 : Math.min(b.up, keep) * (sips || eats && !cling ? 0.25 : 1), peck = sips ? 0.2 + 0.16 * sin(t * 1.5) : eats ? Math.max(0, sin(t * (cling ? 9 : 5))) ** 3 * (cling ? 0.16 : 0.42) : 0, look = fly || z || eats || sips ? 0 : Math.round(sin(t * 0.7) * 1.4) * 0.03, hop = fly || z ? 0 : Math.abs(sin(p.ph)) * p.go * (b.run ? 2 : 9);
  // feet at 64; it stands no more upright than its tail allows (tip)
  const y0 = fly ? -sin(p.ph) * 5 * (1 - still) : z ? 61 - Math.max(...b.p.map(q => q[1])) * 1.1 : 61 - hy - high;
  g.save(); g.translate(0, y0 - hop);
  if (!fly) for (const far of [1, 0]) { const d = b.run ? gait(p.ph + far * Math.PI, p.go, 15, 8) : [0, 0], X = hx + far * 9, fx = X + d[0] + (cling ? 14 : 2), fy = 61 - y0 - d[1] + sole(p, fx), c = far ? dark(k.leg, 0.35) : k.leg; if (!z) leg(g, [X - 2, hy - 4, X - 8 + d[0] * 0.5, (hy + fy) / 2 + 1, fx, fy], 4.4 * p.fat, c); for (const [x2, y2] of [[-9, 2], [9, 0.6], [12, 2.4], [8, 3]]) line(g, [fx, fy - 1, fx + x2 * 0.5, fy + y2 * 0.2, fx + x2, fy + y2], 2 * p.fat, css(c)); }
  g.translate(hx, hy); g.rotate(-up + peck + look); g.translate(-hx, -hy); g.scale(1, z ? 1.03 + 0.012 * sin(t * 2) : 1);
  const rise = Math.max(0, cos(p.ph)) * (1 - still), flap = far => { if (shut) return; const h = (0.12 + 0.98 * beat) * (1 - rise * 0.22) * (b.glide === "bound" ? 1 - still * 1.6 : 1); g.save(); g.translate(18 + far * 9, -14); g.transform(1 - rise * 0.12, 0, rise * 0.5 + (b.glide === "soar" ? still * 0.75 : 0) - 0.12 + Math.min(0, cos(p.ph)) * 0.16 * (1 - still), Math.abs(h) < 0.1 ? 0.1 * Math.sign(h || 1) : h, 0, 0); lay(g, spread(s.key, k, b, far)); g.restore(); }; if (fly) flap(1);
  lay(g, body(s, k, b, z, fly ? 1 : 0)); if (fly && !shut) flap(0); else { const [wx, wy, wl, wh] = b.wing; g.translate(wx, wy - 9); g.rotate(0.12); g.scale(wl, wh); lay(g, folded(s.key, k)); } g.restore();
}
function bill(x, k, b) {
  const [L, H, c, kind] = k.bill, h = H / 2, [hx, hy, r] = b.head, X = hx + r - 3, Y = hy + 4; if (kind === "hook") { solid(x, [[X - 3, Y - 9], [X + 6, Y - 9], [X + 11, Y - 1], [X + 9, Y + 9], [X + 4, Y + 4], [X - 3, Y + 5]], c, null, { round: 5, gloss: 0.8 }); return; }
  const cross = kind === "cross"; if (k.base) solid(x, [[X - 6, Y], [X + 8, Y + 1], [X + 6, Y + h + 2], [X - 5, Y + h + 3]], k.base, null, { round: 3 }); solid(x, [[X - 6, Y + 1], [X + L * 0.6, Y + 1], [X + L * 0.95, Y + (cross ? -4 : 1.4)], [X + L * 0.5, Y + h * 0.75], [X - 4, Y + h]], k.base ? k.base : dark(c, 0.2), null, { round: 3, gloss: 0.6 }); solid(x, [[X - 6, Y - h], [X + L * 0.45, Y - h * 0.68], [X + L * 0.98, Y + (cross ? 6 : 1.4)], [X + L * 0.6, Y + 1.4], [X - 5, Y + 1.4]], c, null, { round: 3.6, gloss: 0.8 }); spot(x, X + 6, Y - h * 0.3, 1.6, 0.9, "#000000", 0.6);
}
