// Octopuses, squids, cuttlefish, nautilus: arms with suckers that curl, fins that ripple, skin that changes.
import { TAU, sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief, rays, rope, wetEye, through, mottle, glow, line } from "./fishkit.js";

const speckle = (q, key, [l, t, r, b], n, list, a, r0, r1) => { const f = chance(key); for (let i = 0; i < n; i++) { const R = r0 + f() * (r1 - r0); oval(q, l + f() * (r - l), t + f() * (b - t), R, R * 0.85); q.fillStyle = css(list[i % list.length], a); q.fill(); } };
// An arm, root at the left: skin above, pale below with two rows of suckers.
const armSheet = (key, c, under, w, o = {}) => sheet("limb " + key, 220, w * 2 + 14, x => relief(x, [-110, -w - 3, 110, w + 3], q => {
  q.beginPath(); q.moveTo(-110, -w); q.quadraticCurveTo(0, -w * 0.66, 109, -1); q.lineTo(109, 1); q.quadraticCurveTo(0, w * 0.66, -110, w); q.closePath(); q.clip(); q.fillStyle = css(c); q.fillRect(-120, -w - 4, 240, w * 2 + 8);
  if (o.bands) for (let i = 0; i < 13; i++) { q.fillStyle = css(o.bands); q.fillRect(-104 + i * 17.4, -w - 2, 8.6 - i * 0.2, w * 2 + 4); } if (!o.bands) speckle(q, key, [-110, -w, 110, w * 0.3], 90, [dark(c, 0.4), pale(under, 0.2)], 0.4, 0.8, 2.2);
  if (o.rings) for (let i = 0; i < 9; i++) { const X = -96 + i * 22, r = w * 0.36 * (1 - i * 0.07); oval(q, X, -w * 0.12, r, r); q.strokeStyle = o.rings; q.lineWidth = 2.6; q.stroke(); }
  if (o.suckers !== 0) { q.beginPath(); q.moveTo(-110, w * 0.34); q.quadraticCurveTo(0, w * 0.2, 109, 0.4); q.lineTo(109, 2); q.quadraticCurveTo(0, w, -110, w + 3); q.fillStyle = css(pale(under, 0.3)); q.fill(); for (let i = 0; i < 24; i++) { const u = i / 24, X = -106 + u * 208, r = w * 0.27 * (1 - u * 0.86), Y = w * (0.64 - u * 0.5); oval(q, X, Y, r, r * 0.9); q.fillStyle = css(dark(under, 0.35)); q.fill(); oval(q, X, Y, r * 0.6, r * 0.5); q.fillStyle = css(pale(under, 0.7)); q.fill(); } }
}, { round: w * 0.9, gloss: 0.6, bump: 0.8 }));

export function octopus(g, s, p) {
  if (s.key === "polvo_dumbo") return dumbo(g, s, p);
  const t = p.t || 0, c = s.c1, blue = s.key === "polvo_aneis", mimic = s.key === "polvo_mimico", go = p.go, breath = 1 + 0.03 * sin(t * 1.9), arm = armSheet(s.key, c, blue ? "#e8d0a0" : s.c2, 13, { bands: mimic ? s.c2 : 0, rings: blue ? "#1c58f0" : 0 }), far = armSheet(s.key + " far", dark(c, 0.32), dark(s.c2, 0.35), 13, { bands: mimic ? dark(s.c2, 0.35) : 0 });
  // resting, the arms lie and curl on the ground; swimming, they stream behind the head
  const reach = (i, a, k) => u => { const curl = u > 0.55 ? (u - 0.55) / 0.45 : 0, wave = sin(p.ph - u * 4.2 + i * 1.6), X = a * (16 + 104 * sin(u * 1.62)) - a * curl ** 2 * 34, Y = 12 + 50 * Math.min(1, u * 2.2) ** 0.8 * (0.86 + 0.14 * k) - curl ** 1.5 * 32 * (0.6 + 0.4 * sin(t * 0.8 + i * 2)) + wave * 7 * u, x2 = -18 - 118 * u + a * 14, y2 = 14 + a * 26 * u + wave * 20 * u; return [X + (x2 - X) * go * 0.75 + wave * 5 * u, Y + (y2 - Y) * go * 0.75]; };
  const put = (tex, list) => { for (const [i, a, k, z] of list) rope(g, tex, tex === far ? 10 : 14, reach(i, a, k), z); };
  put(far, [[1, -0.72, 0, 0.8], [3, -0.2, 0, 0.8], [4, 0.36, 0, 0.8], [6, 0.86, 0, 0.8]]);
  g.save(); g.translate(0, 12); g.rotate(go * 0.75); g.scale(1 / breath, breath); g.translate(0, -12);
  lay(g, sheet("octopus head " + s.key, 220, 230, x => {
    relief(x, [-84, -112, 84, 44], q => {
      through(q, [[34, 26], [38, 4], [30, -14], [40, -40], [26, -74], [-8, -96], [-50, -92], [-72, -64], [-66, -34], [-42, -16], [-36, 6], [-36, 28], [0, 36]]); q.clip(); q.fillStyle = css(c); q.fillRect(-100, -120, 200, 170);
      const f = q.createLinearGradient(0, -90, 0, 36); f.addColorStop(0, css(dark(c, 0.3), 0.8)); f.addColorStop(0.7, css(blend(c, s.c2, 0.4), 0.7)); f.addColorStop(1, css(s.c2, 0.5)); q.fillStyle = f; q.fillRect(-100, -120, 200, 170);
      if (mimic) for (let i = 0; i < 7; i++) line(q, [-66 + i * 16, -96, -52 + i * 13, -60, -40 + i * 12, -10], 5, css(s.c2, 0.85)); else { speckle(q, s.key, [-74, -98, 42, 34], 120, [dark(c, 0.45), pale(s.c2, 0.15)], 0.45, 1.4, 5); mottle(q, s.key, [-70, -90, 40, 30], 30, 14, 0.16); }
      if (blue) for (const [X, Y, r] of [[-46, -72, 9], [-20, -80, 8], [6, -66, 8], [-52, -48, 7], [-26, -54, 9], [0, -40, 7], [-22, -26, 7], [18, -48, 6], [-4, 12, 7], [20, 16, 6], [-24, 6, 6]]) { oval(q, X, Y, r + 3, r + 2); q.fillStyle = "rgba(70,40,14,.75)"; q.fill(); oval(q, X, Y, r, r * 0.9); q.fillStyle = css(c); q.fill(); q.strokeStyle = "#1860ff"; q.lineWidth = 3.4; q.stroke(); q.strokeStyle = "#70c8ff"; q.lineWidth = 1.1; q.stroke(); }
    }, { round: 30, gloss: 0.5, bump: blue || mimic ? 1 : 3.2 });
    relief(x, [-50, 0, -16, 30], q => { q.fillStyle = css(dark(c, 0.1)); through(q, [[-28, 8], [-46, 12], [-48, 24], [-30, 24]]); q.fill(); oval(q, -46, 18, 3, 5); q.fillStyle = "rgba(30,8,8,.8)"; q.fill(); }, { round: 7, cast: 0.4 });
    for (const [X, r] of [[-10, 9], [24, 10]]) { relief(x, [X - 16, -30, X + 16, 4], q => { oval(q, X, -12, r + 4, r + 4.4); q.fillStyle = css(blend(c, s.c2, 0.3)); q.fill(); }, { round: 9, gloss: 0.5, cast: 0.35 }); wetEye(x, X + 1, -13, r, blue ? "#e8d8a0" : "#e8c878", "slit"); }
  })); g.restore();
  put(arm, [[0, -1, 1, 1], [2, -0.46, 1, 1], [5, 0.12, 1, 0.92], [7, 0.64, 1, 1]]);
}
function dumbo(g, s, p) {
  const t = p.t || 0, c = s.c1, q = 0.5 + 0.5 * sin(p.ph), arm = armSheet(s.key, blend(c, s.c2, 0.2), s.c2, 10); g.save(); g.translate(0, -6 + sin(p.ph + 0.8) * 5);
  const limb = i => { const a = (i - 3) / 3; rope(g, arm, 9, u => [a * (20 + u * (58 - q * 26)), 26 + u * 62 * (1 - 0.18 * Math.abs(a)) + sin(p.ph - u * 2 + i) * 3 * u], 1); };
  for (const i of [0.5, 1.5, 2.5, 3.5, 4.5, 5.5]) limb(i);
  g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 6 - 1; g.lineTo(a * (62 - q * 18), 58 + (i % 2 ? -8 : 7) - Math.abs(a) * 10); } g.lineTo(40, 18); g.lineTo(-40, 18); g.closePath(); g.fillStyle = css(blend(c, s.c2, 0.4), 0.72); g.fill(); for (const i of [0, 2, 4, 6]) limb(i);
  const ear = sheet("dumbo ear " + s.key, 120, 90, x => relief(x, [-54, -40, 54, 40], q => { through(q, [[-50, -10], [-20, -30], [22, -34], [48, -14], [44, 8], [14, 20], [-20, 16], [-50, 10]]); q.clip(); q.fillStyle = css(c); q.fillRect(-60, -50, 120, 100); for (let i = 0; i < 9; i++) line(q, [-48, 0, 0, -20 + i * 5, 46, -32 + i * 7], 1.2, css(dark(c, 0.3), 0.35)); }, { round: 12, gloss: 0.5 }));
  for (const a of [-1, 1]) { g.save(); g.translate(a * 44, -38); g.scale(a, 1); g.rotate(-0.25 + sin(p.ph) * 0.62); g.scale(0.82, 1); lay(g, ear, 44, 0); g.restore(); }
  lay(g, sheet("dumbo " + s.key, 170, 190, x => { relief(x, [-66, -86, 66, 44], q => { through(q, [[-44, 32], [-57, 4], [-51, -38], [-28, -72], [0, -82], [28, -72], [51, -38], [57, 4], [44, 32], [0, 40]]); q.clip(); const f = q.createLinearGradient(0, -80, 0, 40); f.addColorStop(0, css(pale(c, 0.25))); f.addColorStop(1, css(blend(c, "#e88070", 0.3))); q.fillStyle = f; q.fillRect(-80, -90, 160, 140); mottle(q, s.key, [-56, -80, 56, 36], 26, 16, 0.08); }, { round: 32, gloss: 0.7 }); for (const d of [-1, 1]) { const X = d * 39, eye = (r, h, c, a) => { x.beginPath(); x.ellipse(X, 4, r, h, d * 0.25, 0, 7); x.fillStyle = css(c, a); x.fill(); }; eye(11, 13, pale(c, 0.35), 0.5); eye(8.4, 10.4, "#3c4a68"); eye(7, 9, "#0c0a10"); x.beginPath(); x.ellipse(X - d, 0, 3.4, 5, d * 0.25, 3.6, 5.4); x.strokeStyle = "rgba(190,220,240,.6)"; x.lineWidth = 1.3; x.stroke(); } for (let i = -3; i < 4; i++) line(x, [i * 7, 14, i * 9.4, 24, i * 11.4, 37], 1.6, css(dark(c, 0.3), 0.3)); }));
  g.restore();
}

// ---- squids: they swim fin first when they flee, here arms forward at rest ----

export function squid(g, s, p) {
  if (s.key === "nautilo") return nautilus(g, s, p); if (s.key === "lula_vampira") return vampire(g, s, p); if (s.key !== "lula") return cuttle(g, s, p);
  const t = p.t || 0, c = s.c1, jet = Math.max(0, sin(p.ph)) ** 2 * p.go, arm = armSheet(s.key, blend(c, s.c2, 0.25), "#f8dcd4", 6.4);
  for (const i of [0, 2, 4, 6, 1, 3, 5, 7]) { const a = (i - 3.5) / 3.5, long = i === 3 || i === 5; rope(g, arm, 9, u => [64 + u * (long ? 92 : 58), a * 9 * (1 + u * 1.3 * (1 - p.go * 0.6)) + sin(p.ph - u * 3.6 + i) * u * 6], long ? 0.7 : 1); }
  const wave = k => rays(g, 14, u => [-44 - u * 82, k * (17 - u * 14)], u => [-36 - u * 90, k * (17 + 44 * sin(0.12 + u * 2.7) * (1 - 0.25 * jet)) + sin(p.ph * 2 - u * 6 + (k > 0 ? 0 : 0.7)) * 5], { c: blend(c, s.c2, 0.2), e: pale(c, 0.45), a: 0.78, w: 0.8 });
  wave(-1); wave(1); g.save(); g.scale(1, 1 - 0.13 * jet);
  lay(g, sheet("squid " + s.key, 270, 90, x => {
    relief(x, [-130, -34, 84, 34], q => { through(q, [[60, -26], [20, -28], [-40, -25], [-90, -14], [-126, 0], [-90, 14], [-40, 25], [20, 28], [60, 26]]); q.fillStyle = css(c); q.fill(); through(q, [[52, -20], [66, -18], [82, -11], [84, 0], [82, 11], [66, 18], [52, 20]]); q.fill(); q.globalCompositeOperation = "source-atop"; const f = q.createLinearGradient(0, -28, 0, 28); f.addColorStop(0, css(s.c2, 0.75)); f.addColorStop(0.5, css(s.c2, 0.12)); f.addColorStop(1, "rgba(255,250,246,.6)"); q.fillStyle = f; q.fillRect(-140, -40, 240, 80); speckle(q, s.key, [-122, -26, 82, 10], 210, ["#9c2c34", "#c8604c", "#7a2030"], 0.62, 0.9, 2.8); line(q, [59, -26, 63, 0, 59, 26], 2.4, "rgba(60,16,20,.45)"); }, { round: 20, gloss: 0.85 });
    wetEye(x, 71, -1, 9.6, "#c8dce0", "round", 0.6);
  })); g.restore();
}
// Cuttlefish, flamboyant cuttlefish, bobtail: a skirt that ripples and bands of colour that run over the skin.
function cuttle(g, s, p) {
  const t = p.t || 0, bob = s.key === "lulinha_havaiana", flame = s.key === "sepia_flamejante", c = s.c1, arm = armSheet(s.key, flame ? "#7a2c4c" : blend(c, s.c2, 0.2), flame ? "#f0b8c8" : s.c2, bob ? 6 : 8), len = bob ? 62 : 104; g.save(); if (bob) g.scale(1.22, 1.22);
  const skirt = (k, a) => { g.globalAlpha = a; rays(g, 24, u => [38 - u * (len + 30), k * 20 * sin(0.5 + u * 2.3)], u => [38 - u * (len + 40), k * (20 * sin(0.5 + u * 2.3) + 17) + sin(t * 5 - u * 13 + k) * 5.4], { c: flame ? "#f0d030" : blend(c, s.c2, 0.4), e: pale(s.c2, 0.45), a: 0.7, w: 0.8 }); g.globalAlpha = 1; };
  if (bob) for (const k of [-1, 1]) { g.save(); g.translate(-24, k * 14 - 6); g.scale(1, k); g.rotate(sin(p.ph * 2 + k * 0.4) * 0.6); rays(g, 12, u => [8 - u * 26, 0], u => { const b = 0.35 + u * 2.5; return [-6 + cos(b) * 27, 6 + sin(b) * 27]; }, { c: pale(c, 0.2), e: "#f4e8d4", a: 0.6 }); g.restore(); } else { skirt(-1, 0.75); }
  for (const i of [0, 2, 4, 1, 3, 5]) { const a = (i - 2.5) / 2.5, up = flame && i < 2; rope(g, arm, 11, u => [58 + u * (bob ? 40 : 64) * (up ? 0.8 : 1), 3 + a * 10 * (1 + u) + u * u * (up ? -48 : 20 + a * 9) + sin(t * 1.4 - u * 3 + i) * 5 * u], 1); }
  lay(g, sheet("cuttle " + s.key, 270, 130, x => {
    relief(x, [-104, -52, 92, 46], q => {
      through(q, bob ? [[44, -27], [10, -34], [-34, -31], [-58, -8], [-56, 14], [-30, 30], [10, 32], [44, 26]] : [[44, -25], [0, -31], [-52, -26], [-94, -4], [-86, 9], [-52, 25], [0, 29], [44, 25]]); q.fillStyle = css(c); q.fill(); through(q, [[38, -22], [54, -26], [74, -20], [86, -6], [84, 10], [70, 20], [38, 22]]); q.fill();
      if (flame) for (const [X, Y] of [[-50, -26], [-16, -32], [18, -30], [56, -25]]) { through(q, [[X - 11, Y + 8], [X - 3, Y - 18], [X + 3, Y - 18], [X + 11, Y + 8]]); q.fill(); }
      q.globalCompositeOperation = "source-atop"; const f = q.createLinearGradient(0, -30, 0, 32); f.addColorStop(0, css(dark(c, 0.25), 0.6)); f.addColorStop(0.55, css(c, 0)); f.addColorStop(1, css(pale(s.c2, 0.3), 0.85)); q.fillStyle = f; q.fillRect(-120, -60, 240, 130);
      if (flame) for (let i = 0; i < 6; i++) { line(q, [-84 + i * 25, 30, -70 + i * 25, 4, -80 + i * 27, -20], 9, i % 2 ? "#f8d028" : "#f8f0e0"); } else if (bob) { speckle(q, s.key, [-60, -34, 86, 30], 170, ["#6a2c10", "#f0c040", "#a04c20"], 0.8, 0.9, 2.6); speckle(q, "teal", [-40, 0, 60, 30], 30, [s.c2], 0.6, 1.4, 3); } else { for (let i = 0; i < 15; i++) line(q, [40 - i * 9, -34, 34 - i * 9 + sin(i) * 4, -14, 42 - i * 9 + sin(i * 2) * 6, 9], 3.4, css(pale(s.c2, 0.35), 0.62)); speckle(q, s.key, [-90, -30, 86, 24], 130, [dark(c, 0.5), pale(s.c2, 0.4)], 0.5, 0.8, 2.4); }
      line(q, [45, -28, 49, 0, 45, 28], 2.2, "rgba(40,14,10,.4)");
    }, { round: 20, gloss: 0.6, bump: 1.4 }); wetEye(x, 64, -4, bob ? 12 : 9.4, flame ? "#f0d060" : "#d8d0a8", bob ? "round" : "w");
  }));
  // the passing cloud: soft bars that travel along the back
  g.save(); g.beginPath(); g.ellipse(-18, -4, bob ? 38 : 70, bob ? 24 : 22, 0, 0, TAU); g.clip(); for (let i = 0; i < 3; i++) { const X = 70 - (t * 34 + i * 52) % 156, f = g.createLinearGradient(X - 15, 0, X + 15, 0), tone = flame ? (i % 2 ? "248,220,60" : "160,30,90") : bob ? "80,220,200" : "48,22,12"; f.addColorStop(0, `rgba(${tone},0)`); f.addColorStop(0.5, `rgba(${tone},${flame ? 0.5 : 0.34})`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.fillRect(X - 15, -40, 30, 80); } g.restore();
  if (!bob) skirt(1, 0.95); g.restore();
}
function vampire(g, s, p) {      // a cloak of skin between the arms, ears for fins, blue eyes
  const t = p.t || 0, c = s.c1, q = 0.5 + 0.5 * sin(p.ph), arm = armSheet(s.key, dark(c, 0.1), "#c07078", 8), n = 7, tip = i => { const a = i / (n - 1) * 2 - 1; return [66 + (62 - 10 * q) * (1 - 0.25 * a * a), a * (64 - 26 * q) + sin(t + i) * 3]; };
  g.beginPath(); g.moveTo(26, -34); for (let i = 0; i < n; i++) { const [X, Y] = tip(i); if (i) { const [A, B] = tip(i - 1); g.quadraticCurveTo((A + X) / 2 - 22, (B + Y) / 2, X, Y); } else g.quadraticCurveTo(56, -56, X, Y); } g.quadraticCurveTo(56, 56, 26, 34); g.closePath(); const f = g.createLinearGradient(20, 0, 128, 0); f.addColorStop(0, css(c)); f.addColorStop(0.7, css(blend(c, "#c03848", 0.4), 0.96)); f.addColorStop(1, css(blend(c, "#e05060", 0.6), 0.8)); g.fillStyle = f; g.fill();
  for (let i = 0; i < n; i++) { const [X, Y] = tip(i), a = i / (n - 1) * 2 - 1; rope(g, arm, 9, u => [30 + (X + 8 - 30) * u, a * 26 * (1 - u) + Y * u + a * 8 * sin(u * 3)], 0.8); }
  for (const a of [-1, 1]) { g.save(); g.translate(-46, a * 24); g.scale(1, a); g.rotate(0.5 + sin(p.ph + 0.5) * 0.5); rays(g, 8, u => [6 - u * 16, 0], u => [4 - u * 46, 38 - 26 * (u - 0.35) ** 2 * 2], { c, e: blend(c, "#e06070", 0.5), a: 0.92 }); g.restore(); }
  lay(g, sheet("vampire " + s.key, 170, 120, x => { relief(x, [-76, -46, 54, 46], q => { through(q, [[46, -32], [10, -42], [-36, -36], [-68, -14], [-68, 14], [-36, 36], [10, 42], [46, 32]]); q.fillStyle = css(c); q.fill(); q.globalCompositeOperation = "source-atop"; mottle(q, s.key, [-70, -40, 50, 40], 30, 14, 0.14, "220,70,80"); }, { round: 28, gloss: 0.9 }); glow(x, 22, -6, 26, s.c2, 0.4); wetEye(x, 22, -6, 14, "#48a8f0", "round", 0.42); for (const y of [-26, 26]) { glow(x, -52, y * 0.6, 11, "#a0e0ff", 0.8); } }));
  for (let i = 0; i < n; i++) { const [X, Y] = tip(i); glow(g, X + 6, Y, 9 + 3 * sin(t * 3 + i), "#70c0ff", 0.8); }
}
// The shell is a true logarithmic spiral with the brown flames of Nautilus pompilius.
function nautilus(g, s, p) {
  const t = p.t || 0, jet = sin(p.ph) * (1 + 2 * p.go); g.save(); g.rotate(sin(t * 0.8) * 0.05); g.translate(-jet, 0); const arm = armSheet(s.key, "#d89878", "#f8dcc8", 4, { suckers: 0 });
  for (let i = 0; i < 13; i++) { const a = i / 12; rope(g, arm, 7, u => [54 + u * (34 + 20 * sin(i * 2.3)) + 6 * u * sin(t + i), 16 + a * 40 + u * (a * 34 - 12) + sin(t * 1.5 - u * 3 + i) * 6 * u], 1); }
  lay(g, sheet("nautilus " + s.key, 260, 240, x => {
    relief(x, [36, -14, 84, 66], q => { q.fillStyle = "#d8a080"; through(q, [[34, 0], [62, -4], [76, 14], [76, 40], [58, 62], [30, 60]]); q.fill(); }, { round: 16, gloss: 0.4 });
    const R = a => 98 * Math.exp(-0.176 * a), at = (a, k = 1) => { const r = R(a) * k; return [cos(a - 0.12) * r - 14, -sin(a - 0.12) * r - 2]; };      // a: how far back in the spiral
    relief(x, [-118, -104, 96, 94], q => {
      const P = []; for (let a = 0; a <= TAU; a += 0.22) P.push(at(a)); q.beginPath(); P.forEach(([X, Y]) => q.lineTo(X, Y)); const [mx, my] = at(TAU); q.quadraticCurveTo(58, 8, mx, my); q.lineTo(...at(TAU)); q.quadraticCurveTo(70, 34, ...at(0)); q.closePath(); q.fill(); oval(q, -14, -2, 38, 36); q.fillStyle = css(s.c1); q.fill(); q.globalCompositeOperation = "source-atop"; const f = q.createRadialGradient(-14, -2, 8, -14, -2, 100); f.addColorStop(0, css(dark(s.c1, 0.1))); f.addColorStop(1, css(s.c1)); q.fillStyle = f; q.fillRect(-130, -120, 260, 240);
      for (let i = 0; i < 17; i++) { const a = 0.95 + i * 0.29, w = 0.1 + 0.03 * sin(i * 3); q.beginPath(); for (let k = 0; k <= 8; k++) q.lineTo(...at(a + 0.34 * (1 - k / 8) ** 1.4 - w * (1 - k / 10), 0.42 + k / 8 * 0.62)); for (let k = 8; k >= 0; k--) q.lineTo(...at(a + 0.34 * (1 - k / 8) ** 1.4 + w * (0.3 + k / 8), 0.42 + k / 8 * 0.62)); q.closePath(); q.fillStyle = css(s.c2, 0.92); q.fill(); }
      for (let a = 0.1; a < 6.2; a += 0.075) { const [X, Y] = at(a, 0.4), [A, B] = at(a - 0.2, 0.8), [C, D] = at(a - 0.06, 1); line(q, [X, Y, A, B, C, D], 0.8, "rgba(70,40,20,.16)"); }
      q.beginPath(); for (let a = TAU; a < TAU * 1.9; a += 0.12) q.lineTo(...at(a, 1.03)); q.strokeStyle = "rgba(60,30,18,.55)"; q.lineWidth = 3; q.stroke(); oval(q, -14, -2, 9, 8); q.fillStyle = "#3a2018"; q.fill();
    }, { round: 40, gloss: 0.9, tight: 44 });
    relief(x, [22, -36, 92, 14], q => { q.fillStyle = "#a85c3c"; through(q, [[30, -14], [54, -30], [82, -18], [88, 4], [62, 6], [36, 10]]); q.fill(); q.save(); q.clip(); for (let i = 0; i < 14; i++) { oval(q, 36 + i * 17 % 50, -26 + i * 11 % 32, 3, 2.4); q.fillStyle = "rgba(250,226,200,.6)"; q.fill(); } q.restore(); }, { round: 11, gloss: 0.4, cast: 0.5 });
    oval(x, 56, 22, 12, 11); x.fillStyle = "#e8c8a8"; x.fill(); x.strokeStyle = "rgba(90,40,24,.6)"; x.lineWidth = 1.6; x.stroke(); oval(x, 57, 22, 3.8, 4); x.fillStyle = "#0a0608"; x.fill(); line(x, [57, 24, 56, 32], 2, "#0a0608");
  })); g.restore();
}
