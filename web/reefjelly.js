// Jellies: moon, compass, box, fried egg, the immortal one, and the comb jelly with its rows of rainbow.
// The bell closes fast and opens slowly; arms and threads trail behind the beat. All of it is glass,
// so everything is drawn live with few strokes.
import { TAU, sin, cos, css, dark, pale, blend, oval } from "./paint.js";
import { glow, through, line, flow } from "./fishkit.js";

const beat = ph => { const u = (ph / TAU % 1 + 1) % 1; return u < 0.32 ? sin(u / 0.32 * Math.PI / 2) : 0.5 + 0.5 * cos((u - 0.32) / 0.68 * Math.PI); };      // 0 open .. 1 shut
// key: size of the bell [half width, height], its kind of rim, arms [number, length, width], threads [number, length]
const KINDS = {
  medusa: { w: 88, h: 66, y: -46, arms: [4, 88, 8], hair: [34, 44], lobes: 16, a: 0.4, rings: 1 },
  medusa_bussola: { w: 74, h: 70, y: -66, arms: [4, 170, 13], hair: [12, 210], lobes: 16, a: 0.62, rays: 1 },
  cubomedusa: { w: 46, h: 84, y: -72, arms: [0], hair: [4, 215], a: 0.3, box: 1 },
  medusa_ovo: { w: 104, h: 40, y: -34, arms: [16, 52, 11], hair: [0], lobes: 22, a: 0.72, egg: 1 },
  medusa_imortal: { w: 60, h: 92, y: -40, arms: [0], hair: [30, 96], a: 0.28, red: 1 },
};
export function jelly(g, s, p) {
  if (s.key === "ctenoforo") return comb(g, s, p);
  const k = KINDS[s.key] || KINDS.medusa, q = beat(p.ph), late = d => beat(p.ph - d), t = p.t || 0, c = s.c1, e = s.c2, lift = (1 - q) * 5 - 2; g.save(); g.translate(0, k.y + lift); g.lineCap = g.lineJoin = "round";
  const w = k.w * (1.06 - 0.24 * q), h = k.h * (0.92 + 0.18 * q), rim = h * 0.1 + q * 8, x = i => sin(i) * w, [hairs, long] = k.hair;
  const drift = (u, i) => sin(p.ph - u * 3.4 + i * 1.7) * (4 + 15 * u) * u + sin(t * 0.5 + i) * 12 * u;
  // threads, from the far rim to the near one
  for (let set = 0; set < 3 && hairs; set++) { g.beginPath(); for (let i = set; i < hairs; i += 3) { const a = hairs === 4 ? (i - 1.5) / 1.5 : cos((i + 0.5) / hairs * Math.PI), X = a * w * (k.box ? 0.92 : 0.98), L = long * (0.72 + 0.28 * sin(i * 2.4)) * (1.1 - 0.2 * late(0.9)); const P = [[X, rim]]; for (let n = 1; n <= 6; n++) { const u = n / 6; P.push([X * (1 - 0.25 * u) + drift(u, i), rim + L * u]); } flow(g, P); } g.strokeStyle = css(k.red ? pale(e, 0.45) : k.rays ? blend(e, "#f0d0a0", 0.5) : pale(e, 0.5), 0.34 + set * 0.14); g.lineWidth = k.box ? 3 : k.rays ? 1.7 : 1.3; g.stroke(); }
  if (k.box) for (const a of [-1, 1]) { g.beginPath(); g.moveTo(a * w * 0.86, rim - 6); g.lineTo(a * w * 0.98, rim + 12); g.strokeStyle = css(pale(c, 0.5), 0.8); g.lineWidth = 8; g.stroke(); }
  const [arms, reach, wide] = k.arms;
  for (let i = 0; i < arms; i++) {      // frilled ribbons: a clear band with a waved seam
    const a = arms > 1 ? i / (arms - 1) * 2 - 1 : 0, X = a * w * (k.egg ? 0.62 : 0.24), L = reach * (1 - 0.15 * late(0.6)) * (k.egg ? 0.8 + 0.3 * sin(i * 2) : 1 - 0.14 * Math.abs(a)), A = [], B = [], S = [], n = k.egg ? 6 : 13, at = u => [X * (1 + u * 0.4) + drift(u, i + 0.5) * (k.egg ? 0.35 : 0.8), h * 0.05 + L * u];
    for (let j = 0; j <= n; j++) { const u = j / n, [X, Y] = at(u), r = wide * (1 - u * 0.72); A.push([X + r * (1 + 0.55 * sin(j * 2.1 + i + p.ph)), Y]); B.push([X - r * (1 + 0.55 * sin(j * 2.6 + i * 2 - p.ph)), Y]); S.push([X + r * 0.7 * sin(j * 2.9 + i), Y]); } g.beginPath(); flow(g, A); flow(g, B.reverse(), false); g.closePath(); g.fillStyle = css(k.egg ? "#f0ecd8" : pale(k.rays ? "#f4dcc0" : c, 0.55), k.egg ? 0.7 : 0.36); g.fill();
    g.beginPath(); flow(g, S); g.strokeStyle = css(pale(c, 0.75), 0.5); g.lineWidth = 1.5; g.stroke();
    if (k.egg) { const [A, B] = at(1); oval(g, A, B, 6, 7); g.fillStyle = "rgba(122,70,190,.95)"; g.fill(); oval(g, A - 2, B - 2.4, 2, 2); g.fillStyle = "rgba(255,255,255,.6)"; g.fill(); }
  }
  // the bell: far rim, inside, then the dome
  oval(g, 0, rim, w * 0.97, h * 0.15 + 2); g.fillStyle = css(dark(c, 0.15), k.a * 0.55); g.fill();
  if (k.red) { glow(g, 0, -h * 0.3, 30, e, 0.35); through(g, [[-15, -h * 0.62], [0, -h * 0.7], [15, -h * 0.62], [18, -h * 0.34], [7, -h * 0.12], [0, 0], [-7, -h * 0.12], [-18, -h * 0.34]]); g.fillStyle = css(e, 0.86); g.fill(); for (const a of [-7, 0, 7]) line(g, [a, -h * 0.6, a * 1.5, -h * 0.36, a * 0.4, -h * 0.1], 2.4, css(pale(e, 0.5), 0.6)); }
  if (k.box) { line(g, [0, -h * 0.66, 0, -h * 0.1], 13, css(pale(c, 0.6), 0.4)); for (const a of [-0.55, 0.55]) { oval(g, a * w, -h * 0.02, 4.2, 5.4); g.fillStyle = "#2a1c1c"; g.fill(); oval(g, a * w + 1, -h * 0.02 - 1.6, 1.4, 1.4); g.fillStyle = "#fff"; g.fill(); } }
  const dome = () => { g.beginPath(); g.moveTo(-w, rim); if (k.box) { g.bezierCurveTo(-w * 1.04, -h * 0.75, -w * 0.8, -h, -w * 0.4, -h); g.quadraticCurveTo(0, -h * 1.05, w * 0.4, -h); g.bezierCurveTo(w * 0.8, -h, w * 1.04, -h * 0.75, w, rim); g.quadraticCurveTo(0, rim + 9, -w, rim); } else { g.bezierCurveTo(-w * 1.06, -h * 0.7, -w * 0.62, -h, 0, -h); g.bezierCurveTo(w * 0.62, -h, w * 1.06, -h * 0.7, w, rim); const n = (k.lobes || 12) / 2; for (let i = 0; i < n; i++) { const a = x(Math.PI / 2 - (i + 0.5) / n * Math.PI), b = x(Math.PI / 2 - (i + 1) / n * Math.PI), sag = 1 - (b / w) ** 2; g.quadraticCurveTo(a, rim + h * 0.13 * Math.sqrt(1 - (a / w) ** 2) + 9, b, rim + h * 0.13 * Math.sqrt(Math.max(0, sag))); } } g.closePath(); };
  dome(); const f = g.createRadialGradient(-w * 0.2, -h * 0.55, w * 0.1, 0, -h * 0.25, w * 1.08); f.addColorStop(0, css(pale(c, 0.55), k.a * 0.62)); f.addColorStop(0.6, css(k.egg ? pale(c, 0.2) : pale(c, 0.25), k.a * 0.8)); f.addColorStop(0.9, css(pale(c, 0.5), Math.min(1, k.a * 1.5))); f.addColorStop(1, css(pale(c, 0.8), Math.min(1, k.a * 1.8))); g.fillStyle = f; g.fill();
  g.save(); g.clip();
  if (k.rings) for (const [a, y, z] of [[-0.34, -0.5, 1], [0.34, -0.5, 1], [-0.13, -0.38, 0.86], [0.15, -0.64, 0.8]]) { g.beginPath(); g.ellipse(a * w, y * h, w * 0.17 * z, h * 0.12 * z, a * 0.4, 0.5, 5.8); g.strokeStyle = css(blend(c, "#e070c0", 0.45), 0.72); g.lineWidth = 6; g.stroke(); g.strokeStyle = css(pale(blend(c, "#f0a0dc", 0.5), 0.5), 0.55); g.lineWidth = 2; g.stroke(); }
  const veins = k.rays ? 15 : k.box ? 5 : 21; g.beginPath(); for (let i = 1; i < veins; i++) { const a = i / veins * 2 - 1, X = sin(a * Math.PI / 2) * w; g.moveTo(X * 0.16, -h * 0.97); g.quadraticCurveTo(X * 0.92, -h * 0.8, X, rim + 6); } g.strokeStyle = css(pale(c, 0.8), 0.2); g.lineWidth = 1.2; g.stroke();
  if (k.rays) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 - 1, X = v => sin((a + v) * Math.PI / 2) * w; g.beginPath(); g.moveTo(X(0) * 0.3, -h * 0.84); g.quadraticCurveTo(X(-0.02) * 0.9, -h * 0.7, X(-0.075), rim + 4); g.lineTo(X(0), rim - h * 0.22); g.lineTo(X(0.075), rim + 4); g.quadraticCurveTo(X(0.02) * 0.9, -h * 0.7, X(0) * 0.3, -h * 0.84); g.fillStyle = css(e, 0.62); g.fill(); }
  if (k.rays) { oval(g, 0, -h * 0.93, w * 0.17, h * 0.07); g.fillStyle = css(e, 0.6); g.fill(); }
  g.restore();
  if (k.egg) { const r = g.createRadialGradient(-w * 0.14, -h * 1.12, 2, 0, -h * 0.72, w * 0.46); r.addColorStop(0, css(pale(c, 0.6))); r.addColorStop(0.45, css(c, 0.98)); r.addColorStop(1, css(dark(c, 0.28), 0.9)); g.beginPath(); g.moveTo(-w * 0.44, -h * 0.74); g.bezierCurveTo(-w * 0.4, -h * 1.5, w * 0.4, -h * 1.5, w * 0.44, -h * 0.74); g.quadraticCurveTo(0, -h * 0.42, -w * 0.44, -h * 0.74); g.fillStyle = r; g.fill(); }
  dome(); g.strokeStyle = css(pale(c, 0.85), 0.42); g.lineWidth = 1.5; g.stroke();
  oval(g, -w * 0.42, -h * (k.box ? 0.7 : 0.6), w * (k.box ? 0.09 : 0.22), h * (k.box ? 0.2 : 0.085), k.box ? 0.1 : -0.62); g.fillStyle = "rgba(255,255,255,.5)"; g.fill(); oval(g, w * 0.5, -h * 0.36, w * 0.05, h * 0.13, -0.5); g.fillStyle = "rgba(255,255,255,.22)"; g.fill();
  g.restore();
}
// Light runs down eight rows of beating combs.
function comb(g, s, p) {
  const t = p.t || 0, w = 56, h = 84; g.save(); g.rotate(sin(t * 0.4) * 0.12);
  for (const a of [-1, 1]) { const at = u => [a * (18 + 34 * sin(u * 2.2)) + sin(t * 0.9 - u * 5 + a) * 13 * u, 46 + u * 128 * (0.8 + 0.2 * sin(t * 0.5 + a))]; g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(...at(i / 14)); g.strokeStyle = css(pale(s.c2, 0.6), 0.75); g.lineWidth = 1.8; g.stroke(); g.beginPath(); for (let i = 2; i <= 14; i++) { const [X, Y] = at(i / 14); g.moveTo(X, Y); g.quadraticCurveTo(X + a * 8, Y + 6, X + a * (13 + 4 * sin(t + i)), Y + 17); } g.strokeStyle = css(pale(s.c2, 0.5), 0.4); g.lineWidth = 0.9; g.stroke(); }
  const body = () => { g.beginPath(); g.moveTo(0, -h); g.bezierCurveTo(w * 0.95, -h, w * 1.3, h * 0.3, w * 0.5, h * 0.86); g.quadraticCurveTo(0, h * 0.7, -w * 0.5, h * 0.86); g.bezierCurveTo(-w * 1.3, h * 0.3, -w * 0.95, -h, 0, -h); };
  body(); const f = g.createRadialGradient(-12, -20, 6, 0, 0, 86); f.addColorStop(0, css(s.c1, 0.1)); f.addColorStop(0.66, css(s.c1, 0.24)); f.addColorStop(1, css(pale(s.c1, 0.5), 0.62)); g.fillStyle = f; g.fill(); g.strokeStyle = "rgba(240,255,255,.5)"; g.lineWidth = 1.4; g.stroke();
  line(g, [0, -h * 0.7, 0, h * 0.4], 11, "rgba(240,250,255,.26)"); for (const a of [-1, 1]) line(g, [a * 3, -h * 0.3, a * 22, 0, a * 18, 40], 5, css(s.c2, 0.4));
  g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
  for (const a of [-0.92, -0.55, -0.18, 0.18, 0.55, 0.92]) for (let i = 0; i < 17; i++) { const v = i / 16, y = -h * 0.84 + v * h * 1.52, X = a * w * 1.04 * sin(0.42 + v * 2.25) ** 0.8, k = 0.5 + 0.5 * sin(t * 4 - i * 0.7 + a * 3), wide = 7.5 * Math.sqrt(1 - a * a * 0.8); g.fillStyle = `hsla(${(i * 22 + a * 60 - t * 90) % 360},95%,${50 + 18 * k}%,${0.24 + 0.62 * k})`; g.fillRect(X - wide / 2, y, wide, 3.8); }
  g.restore(); oval(g, -w * 0.4, -h * 0.5, 7, 19, 0.5); g.fillStyle = "rgba(255,255,255,.42)"; g.fill(); g.restore();
}
