// Fishes whose bodies are not those of a fish: puffers that swell, sea horses, pipefish, leafy dragon, eels,
// garden eels, flatfish on the sand, the black sea devil, the frogfish.
import { TAU, sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief as light, rays, swim, rope, wetEye, through, tubePath, mottle, glow, line } from "./fishkit.js";
const relief = (x, box, f, o) => light(x, box, f, { grain: "skin", rough: 0.5, ...o });

const mix = (a, b, f) => a + (b - a) * f;
const spine = p => u => { const n = p.length - 1, i = Math.min(n - 1, u * n | 0), t = u * n - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };

// ---- puffers: calm they are long, afraid they are a ball; eight pictures in between ----

const CALM = [[112, -4, 10], [100, -20, 20], [78, -34, 34], [40, -40, 43], [-4, -34, 38], [-40, -19, 21], [-62, -11, 11], [-78, -9, 9]], FULL = [[106, -8, 10], [98, -34, 34], [76, -68, 76], [30, -90, 102], [-20, -84, 96], [-56, -44, 54], [-74, -13, 14], [-84, -9, 9]];
export function puffer(g, s, p) {
  const f = p.fear ?? (p.state === 2 ? Math.min(1, 0.35 + p.go) : 0), step = Math.round(f * 7), spiny = s.key === "baiacu_espinho", v = step / 7, t = p.t || 0;
  const body = CALM.map((c, i) => c.map((n, k) => mix(n, FULL[i][k], v)));
  const pic = sheet(`puffer ${s.key} ${step}`, 300, 260, x => {
    const o = { c: s.c1, e: pale(s.c1, 0.4), a: 0.66 }, top = body[5][1], low = body[5][2];
    rays(x, 12, t => [-76, -7 + t * 14], t => { const a = (t - 0.5) * 0.86; return [-80 - cos(a) * 44, sin(a) * 44]; }, o); rays(x, 8, t => [-34 - t * 16, top + 3 + t * 5], t => [-54 - t * 26, top - 26 + t * 14], o); rays(x, 8, t => [-36 - t * 16, low - 3 - t * 5], t => [-56 - t * 26, low + 24 - t * 14], o);
    const path = x => through(x, [...body.map(b => [b[0], b[1]]), ...[...body].reverse().map(b => [b[0], b[2]])]), r = chance(s.key), thorns = (n, inside) => { for (let i = 0; i < n; i++) { const a = r() * TAU, q = inside ? Math.sqrt(r()) * 0.86 : 1.0, l = (spiny ? 9 + 17 * v : 2 + 9 * v) * (0.8 + r() * 0.4), k = 1 + 2.5 * v, cx = 14, H = mix(37, 91, v), W = mix(84, 88, v), X = cx + cos(a) * W * q, Y = mix(1, 6, v) + sin(a) * H * q, back = (1 - v) * 1.1, dx = cos(a) * (0.35 + 0.65 * v) - back, dy = sin(a) * (0.25 + 0.75 * v), m = Math.hypot(dx, dy) || 1; const wd = spiny ? 2.6 : 1.5, ux = dx / m, uy = dy / m; x.beginPath(); x.moveTo(X - uy * wd, Y + ux * wd); x.lineTo(X + ux * l, Y + uy * l); x.lineTo(X + uy * wd, Y - ux * wd); x.closePath(); x.fillStyle = inside ? css(pale(s.c2, 0.4), 0.95) : css(dark(s.c2, 0.15)); x.fill(); if (inside && spiny) line(x, [X, Y + 1, X + dx / m * l * 0.7, Y + 1.4 + dy / m * l * 0.7], 1, "rgba(60,40,20,.5)"); } };
    if (v > 0.2 || spiny) thorns(70, false);
    relief(x, [-92, -96, 116, 108], q => {
      path(q); q.clip(); const g = q.createLinearGradient(0, body[3][1], 0, body[3][2]); g.addColorStop(0, css(dark(s.c1, 0.35))); g.addColorStop(0.42, css(s.c1)); g.addColorStop(0.6, css(s.c2)); g.addColorStop(1, css(pale(s.c2, 0.5))); q.fillStyle = g; q.fillRect(-120, -120, 260, 240);
      const f = chance(s.key + 2); for (let i = 0; i < (spiny ? 46 : 60); i++) { const X = -76 + f() * 176, Y = mix(body[3][1], 6, f()), a = spiny ? 1.8 + f() * 2 : 3 + f() * 6; oval(q, X, Y, a * (1 + v * 0.4), a * 0.9 * (1 + v * 0.4)); q.fillStyle = css(dark(blend(s.c1, "#5a3a1c", 0.5), spiny ? 0.6 : 0.3), spiny ? 0.85 : 0.6); q.fill(); }
      if (spiny) for (const [X, Y, a, b] of [[88, -16, 9, 26], [44, -34, 20, 13], [-10, -30, 17, 10]]) { oval(q, X, Y * (1 + v), a, b); q.fillStyle = css(dark(s.c1, 0.6), 0.55); q.fill(); }
      mottle(q, s.key, [-80, -90, 110, 90], 20, 16, 0.06);
    }, { round: mix(24, 46, v), gloss: 0.6 });
    thorns(spiny ? 60 : 40 * v, true);
    wetEye(x, 80, mix(-15, -26, v), 11, spiny ? "#c8b070" : "#58b0a0", "round", 0.62);
    oval(x, mix(112, 107, v), 3, 6, 7.5); x.fillStyle = css(pale(blend(s.c2, "#d89a80", 0.5), 0.1)); x.fill(); x.fillStyle = "#fffdf2"; x.fillRect(mix(112, 107, v) + 1, 0.4, 5, 2.4); x.fillRect(mix(112, 107, v) + 1, 3.6, 5, 2.2); line(x, [mix(112, 107, v) + 6, 3.2, mix(112, 107, v), 3.4], 1, "rgba(50,20,12,.8)");
  });
  const fin = sheet("puffer arm " + s.key, 100, 100, x => rays(x, 9, t => [2, -8 + t * 16], t => { const a = Math.PI + (t - 0.5) * 1.9; return [cos(a) * 36, sin(a) * 36]; }, { c: s.c1, e: pale(s.c2, 0.3), a: 0.62 })), row = far => { g.save(); g.translate(34 + (far ? 12 : 0), 6 + far * -6); if (far) g.globalAlpha *= 0.4; g.rotate(sin(t * 6 + far) * 0.3); g.scale(0.72 + 0.28 * cos(t * 6 + far), 1); lay(g, fin); g.restore(); };
  row(1); swim(g, pic, u => sin(p.ph) * (5 + 10 * p.go) * (1 - u) ** 4, 20); row(0);
}

// ---- sea horses and their relatives ----

export function seahorse(g, s, p) {
  if (s.key === "peixe_cachimbo") return pipefish(g, s, p); if (s.key === "dragao_folhado") return leafy(g, s, p);
  const t = p.t || 0; g.save(); g.rotate(sin(p.ph) * 0.045 + p.go * 0.12); g.translate(0, sin(t * 1.3) * 2.5);
  const flap = i => sin(t * 11 - i * 0.7) * 5;      // the fin of the back is the motor: small quick waves
  rays(g, 10, t => [-27 - 5 * sin(t * 3), -12 + t * 40], t => [-58 - 6 * sin(t * 3) + flap(t * 10) * 0.4, -22 + t * 52 + flap(t * 10)], { c: pale(s.c1, 0.2), e: pale(s.c2, 0.4), a: 0.6, w: 0.9 });
  lay(g, sheet("seahorse " + s.key, 220, 300, x => {
    const at = spine([[2, -88, 13], [-12, -66, 14], [-14, -42, 18], [-4, -14, 28], [0, 12, 27], [-10, 38, 19], [-20, 60, 13], [-22, 82, 10], [-10, 104, 8], [12, 108, 7], [22, 94, 5.6], [14, 80, 4.6], [2, 84, 3.4], [4, 92, 2.4]]), c = s.c1;
    relief(x, [-60, -130, 60, 130], q => {
      tubePath(q, u => at(u), u => at(u)[2], 90); q.save(); q.clip(); q.fillStyle = css(c); q.fillRect(-100, -140, 200, 290);
      const f = q.createLinearGradient(-26, 0, 32, 0); f.addColorStop(0, css(dark(c, 0.3), 0.7)); f.addColorStop(0.6, css(c, 0)); f.addColorStop(1, css(pale(s.c2, 0.45), 0.9)); q.fillStyle = f; q.fillRect(-60, -64, 120, 130);
      for (let i = 0; i < 34; i++) { const u = 0.1 + i * 0.0265, [X, Y, w] = at(u), [A, B] = at(u + 0.006), m = Math.hypot(A - X, B - Y), nx = -(B - Y) / m, ny = (A - X) / m; line(q, [X - nx * w, Y - ny * w, X + (A - X) / m * w * 0.3, Y + (B - Y) / m * w * 0.3, X + nx * w, Y + ny * w], 2.6, css(dark(c, 0.55), 0.62)); line(q, [X - nx * w + 1, Y - ny * w + 2.6, X + (A - X) / m * w * 0.3, Y + 2.6 + (B - Y) / m * w * 0.3, X + nx * w, Y + ny * w + 2.6], 1.4, css(pale(s.c2, 0.4), 0.7)); }
      const r = chance(s.key); for (let i = 0; i < 70; i++) { const [X, Y, w] = at(r() * 0.8); oval(q, X + (r() - 0.5) * w * 1.7, Y, 1.2, 1.2); q.fillStyle = css(pale(s.c2, 0.7), 0.6); q.fill(); } q.restore();
      for (let i = 0; i < 24; i++) { const [X, Y, w] = at(0.1 + i * 0.032), [A, B] = at(0.11 + i * 0.032), m = Math.hypot(A - X, B - Y); for (const k of [-1, 1]) { oval(q, X - (B - Y) / m * w * k, Y + (A - X) / m * w * k, 2.7, 2.7); q.fillStyle = css(k < 0 ? pale(c, 0.2) : dark(c, 0.15)); q.fill(); } }
    }, { round: 15, gloss: 0.45, bump: 2.4 });
    relief(x, [-40, -140, 96, -40], q => {
      q.fillStyle = css(c); through(q, [[-14, -78], [-12, -100], [4, -112], [26, -108], [38, -96], [60, -88], [80, -84], [88, -86], [89, -72], [80, -73], [58, -72], [36, -70], [18, -60], [0, -62]]); q.fill();
      for (const [a, b, d] of [[-8, -122, 5], [2, -132, 6], [12, -127, 5], [-14, -108, 4]]) { through(q, [[a - d, -100], [a - d * 0.5, b], [a + 1, b - 3], [a + d * 0.6, b + 1], [a + d, -100]]); q.fill(); }
      q.save(); q.globalCompositeOperation = "source-atop"; for (let i = 0; i < 6; i++) line(q, [40 + i * 8, -96, 41 + i * 8, -68], 2.4, css(dark(c, 0.4), 0.35)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(q, [17 + cos(a) * 12, -88 + sin(a) * 12, 17 + cos(a) * 20, -88 + sin(a) * 20], 1.8, css(pale(s.c2, 0.6), 0.7)); } q.restore();
    }, { round: 12, gloss: 0.5, bump: 1.6, cast: 0.5 });
    line(x, [87, -79, 82, -78], 1.6, "rgba(40,20,8,.7)"); wetEye(x, 17, -88, 8.4, "#e8c050"); rays(x, 6, t => [-6 + t * 3, -76 + t * 10], t => [-24 + t * 2, -84 + t * 22], { c: pale(c, 0.2), e: pale(s.c2, 0.5), a: 0.75 });
  })); g.restore();
}
function pipefish(g, s, p) {
  const pic = sheet("pipefish " + s.key, 270, 60, x => {
    rays(x, 14, t => [18 - t * 36, -7], t => [12 - t * 42, -19 + 2 * sin(t * 3)], { c: pale(s.c1, 0.2), e: pale(s.c2, 0.4), a: 0.6 }); rays(x, 8, t => [-120, -2 + t * 4], t => [-133 + 4 * Math.abs(t - 0.5), -10 + t * 20], { c: "#d83c28", e: "#fff0e0", a: 0.95 });
    relief(x, [-126, -20, 134, 20], q => { q.beginPath(); through(q, [[132, -1], [104, -3], [92, -9], [78, -10], [40, -9], [-20, -7], [-122, -2], [-122, 2], [-20, 7], [40, 10], [78, 9], [92, 6], [104, 2], [132, 3]]); q.clip(); q.fillStyle = css(s.c1); q.fillRect(-140, -30, 280, 60); for (let i = 0; i < 24; i++) { q.fillStyle = i % 2 ? css(s.c2) : css(dark(s.c1, 0.3)); q.fillRect(70 - i * 8.2, -20, 4.6, 40); } line(q, [130, 1, 70, 1], 2.4, css(dark(s.c1, 0.55), 0.8)); }, { round: 8, gloss: 0.7 }); wetEye(x, 88, -3, 4.4, "#e8c050");
  }); const y = u => sin(p.ph - (1 - u) * 4.4) * (2.5 + 7 * p.go) * (1 - u * 0.7); rope(g, pic, 24, u => [-134 + u * 268, y(u)]);
}
// Leaves of skin on every joint; only the two small clear fins move the animal.
function leafy(g, s, p) {
  const t = p.t || 0, c = s.c1, frond = i => sheet("frond " + s.key + i, 90, 60, x => { const leaf = (q, X, Y, a, l, w) => { q.save(); q.translate(X, Y); q.rotate(a); q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(l * 0.3, -w, l * 0.8, -w * 0.9, l, 0); q.bezierCurveTo(l * 0.7, w * 0.6, l * 0.3, w * 0.7, 0, 0); q.fill(); q.restore(); }; relief(x, [-44, -30, 44, 30], q => { q.fillStyle = css(blend(c, "#7a9a3c", 0.45)); line(q, [-42, 0, -14, -3, 6, 0], 3.4, css(dark(c, 0.25))); leaf(q, -10, -2, -0.75, 26, 6); leaf(q, 0, 0, 0.1 + i * 0.1, 40, 8); leaf(q, -8, 0, 0.8, 28, 6); leaf(q, 10, 0, -0.5, 26, 5); }, { round: 6, gloss: 0.3 }); line(x, [-6, 0, 34, 0], 0.8, "rgba(70,50,10,.5)"); });
  g.save(); g.rotate(sin(p.ph) * 0.04 - 0.1); const put = (list, k) => list.forEach(([x, y, a, l], i) => { g.save(); g.translate(x, y); g.rotate(a + sin(t * 1.1 + i * 1.7 + k) * 0.1); g.scale(l, l); lay(g, frond(i % 3), 42, 0); g.restore(); });
  put([[46, -48, -1.7, 0.7], [14, -26, -2.0, 1.05], [-26, -8, -2.05, 1.1], [-70, 10, -2.2, 0.95], [-104, 40, 3.0, 0.8]], 0);
  rays(g, 9, u => [-46 - u * 20, 0 + u * 8], u => [-54 - u * 26, -16 + u * 10 + sin(t * 12 - u * 7) * 3], { c: pale(c, 0.6), e: "#ffffff", a: 0.4 });
  lay(g, sheet("leafy " + s.key, 290, 200, x => { const at = spine([[62, -52, 12], [44, -34, 10], [30, -14, 14], [6, 6, 22], [-24, 14, 18], [-54, 10, 11], [-84, 22, 8], [-106, 44, 6], [-110, 66, 4], [-98, 78, 2.4]]); relief(x, [-130, -90, 140, 96], q => {
    tubePath(q, at, u => at(u)[2], 70); q.save(); q.clip(); q.fillStyle = css(c); q.fillRect(-150, -100, 300, 200); for (let i = 0; i < 24; i++) { const u = 0.08 + i * 0.039, [X, Y, w] = at(u), [A, B] = at(u + 0.005), m = Math.hypot(A - X, B - Y), nx = -(B - Y) / m * w, ny = (A - X) / m * w; line(q, [X - nx, Y - ny, X + nx, Y + ny], 2.2, css(dark(c, 0.5), 0.5)); if (i > 3 && i < 12) line(q, [X - nx, Y - ny, X, Y], 2.6, "rgba(170,190,230,.75)"); } q.restore();
    q.fillStyle = css(c); through(q, [[50, -44], [52, -64], [66, -70], [80, -62], [104, -52], [130, -46], [132, -38], [104, -42], [80, -44], [64, -38]]); q.fill(); }, { round: 11, gloss: 0.5, bump: 1.4 }); wetEye(x, 70, -58, 5.6, "#f0d070"); }));
  put([[60, -64, -1.2, 0.5], [96, -46, 1.7, 0.42], [30, 8, 1.35, 1.0], [-6, 26, 1.7, 1.15], [-50, 18, 1.75, 1.05], [-92, 30, 2.1, 0.7]], 3); g.restore();
}

// ---- eels ----

const EELS = {      // [half width of the body, waves, swing], colours of the ribbon, and the head
  moreia_fita: { w: 8.5, fin: "#f8d820", side: "#1c50e0", k: 7.4, amp: 15 }, candiru: { w: 8, k: 5, amp: 10 }, peixe_bruxa: { w: 11, k: 5.6, amp: 13 },
};
export function eel(g, s, p) {
  const e = EELS[s.key] || { w: 11, k: 6, amp: 13 }, ribbon = s.key === "moreia_fita", hag = s.key === "peixe_bruxa";
  const pic = sheet("eel " + s.key, 300, 90, x => {
    const w = X => e.w * Math.min(1, (X + 142) / 46 * 0.75 + 0.25) * (X > 96 && !ribbon ? 1 - (X - 96) / 52 : 1), top = X => -w(X), c = s.c1;
    if (ribbon) { rays(x, 60, t => [106 - t * 246, top(106 - t * 246) + 2], t => [102 - t * 250, top(106 - t * 246) - 9 - 3 * sin(t * 30) * 0.3], { c: e.fin, e: pale(e.fin, 0.4), a: 0.96, w: 0.7 }); } else rays(x, 26, t => [-60 - t * 80, -5 + t * 5], t => [-66 - t * 82, -14 + t * 14], { c: pale(c, 0.1), e: pale(c, 0.5), a: 0.6 }), rays(x, 26, t => [-60 - t * 80, 5 - t * 5], t => [-66 - t * 82, 14 - t * 14], { c: pale(c, 0.1), e: pale(c, 0.5), a: 0.6 });
    relief(x, [-146, -26, 146, 26], q => { const P = []; for (let X = -142; X <= 124; X += 14) P.push([X, -w(X)]); for (let X = 124; X >= -142; X -= 14) P.push([X, w(X)]); if (!ribbon) P.splice(20, 0, [140, -3], [142, 3]); through(q, P); q.clip(); const f = q.createLinearGradient(0, -e.w, 0, e.w); f.addColorStop(0, css(ribbon ? "#1238b0" : dark(c, 0.3))); f.addColorStop(0.5, css(ribbon ? e.side : c)); f.addColorStop(1, css(ribbon ? "#10309c" : s.c2)); q.fillStyle = f; q.fillRect(-150, -30, 300, 60); if (hag) for (let i = 0; i < 30; i++) { oval(q, 96 - i * 7.6, 6, 1.3, 1.6); q.fillStyle = "rgba(90,40,50,.6)"; q.fill(); } if (s.key === "candiru") { line(q, [104, -1, -130, 0], 3, "rgba(200,90,90,.35)"); for (let i = 0; i < 40; i++) line(q, [96 - i * 5.6, -5, 93 - i * 5.6, 5], 0.8, "rgba(120,70,70,.35)"); } mottle(q, s.key, [-140, -12, 140, 12], 30, 9, 0.08); }, { round: e.w * 0.9, gloss: hag ? 1.1 : 0.7 });
    if (ribbon) { relief(x, [100, -22, 150, 22], q => { q.fillStyle = "#f4d020"; through(q, [[108, -8], [124, -10], [146, -6], [146, -2], [126, 1], [112, 0]]); q.fill(); through(q, [[108, 0], [124, 4], [141, 7], [140, 11], [122, 11], [108, 8]]); q.fill(); }, { round: 7, gloss: 0.6 }); line(x, [118, 2, 128, 3, 141, 5], 2.4, "rgba(70,14,20,.85)"); for (const k of [-6, -9]) rays(x, 5, t => [144, k + 2], t => [150 - Math.abs(t - 0.5) * 3, k - 9 + t * 10], { c: "#f8dc30", e: "#fff080", a: 0.95 }); for (const a of [0, 4, 8]) line(x, [139 - a, 11, 141 - a, 17], 1.4, "#f4d020"); wetEye(x, 124, -5, 4, "#f0e8d0"); }
    else if (hag) { for (const [a, b] of [[12, -9], [13, -2], [11, 6], [6, 10]]) line(x, [138, 0, 143, b * 0.5, 137 + a, b], 2, css(pale(c, 0.3))); oval(x, 138, 3, 3.4, 4); x.fillStyle = "#6a2c38"; x.fill(); oval(x, 112, -4, 3.4, 2.2); x.fillStyle = "rgba(255,240,240,.4)"; x.fill(); }
    else { wetEye(x, 122, -3, 3.4, "#d8c890"); for (const a of [-1, 1]) line(x, [134, 1, 142, 2 + a * 4, 146, 2 + a * 9], 1.3, css(pale(c, 0.4))); }
  }), amp = e.amp * (0.45 + 0.75 * p.go);
  rope(g, pic, 34, u => [-124 + u * 248, sin(p.ph - (1 - u) * e.k) * amp * (1 - u * 0.72)]);
}
export function gardeneel(g, s, p) {      // stands in its burrow, sways in the current, bows its head for food
  const t = p.t || 0, pic = sheet("garden eel " + s.key, 220, 44, x => {
    relief(x, [-108, -18, 108, 18], q => { through(q, [[-108, -8], [-40, -8.5], [40, -9], [84, -10], [102, -7], [107, 0], [102, 6], [84, 9], [40, 9], [-40, 8.5], [-108, 8]]); q.clip(); q.fillStyle = css(s.c2); q.fillRect(-110, -20, 220, 40); const r = chance(s.key); if (s.key === "enguia_jardim") { for (let i = 0; i < 130; i++) { oval(q, -106 + r() * 206, -9 + r() * 18, 1.3 + r(), 1.2 + r()); q.fillStyle = css(s.c1); q.fill(); } for (const [X, R] of [[70, 7], [18, 6]]) { oval(q, X, 0, R, R); q.fillStyle = css(dark(s.c1, 0.4)); q.fill(); } } else for (let i = 0; i < 17; i++) { q.fillStyle = css(s.c1); q.fillRect(86 - i * 12, -20, 6, 40); } }, { round: 8, gloss: 0.6 });
    wetEye(x, 95, -2, 5, "#e8e4d0", "round", 0.62); line(x, [107, 3, 102, 4, 98, 7], 1.2, "rgba(40,20,20,.7)");
  });
  for (const [X, h, k, a] of [[-52, 0.72, 2, 0.8], [46, 0.84, 4, 0.9], [-4, 1, 0, 1]]) { const sway = sin(t * 0.9 + k) * 9, dip = 6 * sin(t * 1.7 + k * 2), H = 158 * h * (1 - p.go * 0.35); g.globalAlpha = a < 0.85 ? 0.82 : 1; rope(g, pic, 22, u => [X * 1.2 + sway * u * u + 7 * sin(u * 3.4 + t * 0.7 + k) * u + (u > 0.72 ? (u - 0.72) ** 1.35 * 170 * h : 0), 66 - H * (u < 0.8 ? u : 0.8 + sin((u - 0.8) * 7) * 0.06) + (u > 0.86 ? (u - 0.86) * (70 + dip * 5) : 0)], 0.62); g.globalAlpha = 1;
    lay(g, sheet("burrow", 60, 24, x => { oval(x, 0, 4, 24, 6); x.fillStyle = "#c8b48c"; x.fill(); oval(x, 0, 2.6, 13, 3.4); x.fillStyle = "rgba(60,44,28,.55)"; x.fill(); for (let i = 0; i < 40; i++) { oval(x, cos(i * 2.4) * (12 + i % 12), 4 + sin(i * 2.4) * (3 + i % 3), 1.4, 1); x.fillStyle = i % 2 ? "#e8d8b4" : "#a08c68"; x.fill(); } }), X * 1.2, 64); }
}

// ---- on the bottom ----

export function flatfish(g, s, p) {
  const pic = sheet("flatfish " + s.key, 270, 170, x => {
    const top = X => { const u = (X + 84) / 204; return 50 * sin(Math.PI * Math.min(1, Math.max(0, u)) ** 0.82) ** 0.75; }, c = s.c1, o = { c: blend(c, s.c2, 0.25), e: pale(c, 0.45), a: 0.85, w: 0.9 };
    for (const k of [-1, 1]) rays(x, 46, t => [78 - t * 156, k * (top(78 - t * 156) - 2)], t => [72 - t * 158, k * (top(78 - t * 156) + 11 * sin(t * 3.1) + 1)], o); rays(x, 14, t => [-82, -8 + t * 16], t => { const a = (t - 0.5) * 0.9; return [-86 - cos(a) * 40, sin(a) * 40]; }, o);
    relief(x, [-92, -56, 116, 56], q => { const P = []; for (let X = -84; X <= 88; X += 12) P.push([X, -Math.max(7, top(X))]); P.push([102, -17], [111, -4], [109, 8], [101, 17]); for (let X = 84; X >= -84; X -= 12) P.push([X, Math.max(7, top(X))]); through(q, P); q.clip(); q.fillStyle = css(c); q.fillRect(-120, -60, 240, 120); const r = chance(s.key); for (let i = 0; i < 260; i++) { oval(q, -84 + r() * 190, -52 + r() * 104, 1 + r() * 3.4, 0.8 + r() * 2.4); q.fillStyle = css(r() < 0.5 ? dark(c, 0.45) : pale(s.c2, 0.1), 0.5); q.fill(); } for (const [X, Y, R] of [[36, -14, 8], [6, 14, 9], [-26, -12, 7], [-50, 8, 6], [44, 18, 6]]) { oval(q, X, Y, R + 3, R + 1); q.fillStyle = css(pale(s.c2, 0.3), 0.55); q.fill(); oval(q, X, Y, R, R * 0.8); q.fillStyle = css(blend(dark(c, 0.4), "#c86028", 0.3), 0.8); q.fill(); } line(q, [66, 0, 40, -12, 20, 0], 1.4, "rgba(40,26,14,.4)"); line(q, [20, 0, -84, 0], 1.4, "rgba(40,26,14,.4)"); q.beginPath(); q.arc(84, 0, 28, 2.2, 4.1); q.strokeStyle = "rgba(40,24,12,.5)"; q.lineWidth = 2; q.stroke(); }, { round: 16, depth: 0.8, gloss: 0.3, bump: 1.6 });
    line(x, [108, 4, 98, 9, 94, 16], 1.8, "rgba(40,20,12,.75)"); for (const [X, Y] of [[88, -13], [95, 3]]) { relief(x, [X - 12, Y - 12, X + 12, Y + 12], q => { oval(q, X, Y, 8.4, 8.4); q.fillStyle = css(pale(c, 0.1)); q.fill(); }, { round: 6, cast: 0.4 }); wetEye(x, X + 0.6, Y - 1.4, 5.6, "#d8b050", "slit"); }
  }), up = p.go; g.save(); g.translate(0, 46 - up * 14); g.scale(1, 0.46 + up * 0.12);
  swim(g, pic, u => sin(p.ph - (1 - u) * 5) * (1.5 + 13 * up) * (1.15 - u) + sin((p.t || 0) * 1.6 - u * 7), 34, 0.8); g.restore();
}
