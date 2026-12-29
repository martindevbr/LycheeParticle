// Mushrooms, and the cactus that is a globe, painted whole in the form of their kind. read() finds
// the cells of each one by its owner; draw() fits the form to their height and width. All sizes are in cells.
import { toward } from "./grow.js";
import { blend, css, dark, litBy, pale, rgb, chance, sin, cos, TAU } from "./paint.js";
import { origin, places, seedAt } from "./slide.js";
import { ownerOf, owned, speciesOf } from "./species.js";

const FORMS = { coroa_frade: "globe", porcino: "bolete", satanas: "bolete", cantarelo: "funnel", lactario_indigo: "funnel", morel: "comb", gyromitra: "comb", trufa: "ball", puffball: "ball", orelha_pau: "shelf", reishi: "shelf", juba_leao: "beard", coprinus: "bell", veu_noiva: "veil", shimeji: "bunch", mel_armilaria: "bunch", micena: "bell", psilocybe: "bell" };
const SPOTS = { cogumelo_v: "#fff6e6", parasol: "#6e4c32" }, RING = new Set(["cogumelo_v", "cicuta_verde", "anjo_destruidor", "parasol", "cogumelo_b"]);
const comes = (z, a, b) => { const v = Math.max(0, Math.min(1, (z - a) / (b - a))); return v * v * (3 - 2 * v); };
export const isFungus = p => p?.shape === "mushroom" || p?.key === "coroa_frade";

export function makeFungi() {
  let list = [], hide = [], old = new Map(), w = 0, h = 0;
  let reads = 0;
  function read(f) {
    if (f.w !== w) reads = 0; reads++; w = f.w; h = f.h; list = []; hide = []; if (!owned()) return; const of = new Map(), { pix } = f;
    for (let i = 0, a = 3; i < w * h; i++, a += 4) if (pix[a] >> 5 === 5) { const o = ownerOf(i); if (!o) continue; let c = of.get(o); if (c === undefined) { const sp = speciesOf(i); of.set(o, c = isFungus(sp) ? { sp, cells: [], bloom: 0 } : null); } if (c) { hide.push(i); if (pix[a] === 191) c.bloom++; else c.cells.push(i); } }
    const next = new Map();
    for (const [o, c] of of) if (c?.cells.length) {
      const rows = new Map(); let top = h, low = 0; for (const i of c.cells) { const y = i / w | 0, x = i % w, r = rows.get(y); top = Math.min(top, y); low = Math.max(low, y); if (r) { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); } else rows.set(y, [x, x]); }
      let wide = [0, 0]; for (const r of rows.values()) if (r[1] - r[0] >= wide[1] - wide[0]) wide = r; const foot = rows.get(low), x = low - top < 2 ? (wide[0] + wide[1] + 1) / 2 : (foot[0] + foot[1] + 1) / 2, was = old.get(o), tall = low - top + 1.2, half = (wide[1] - wide[0] + 1) / 2;
      const m = { sp: c.sp, x, y: low + 1.15, tall, half, lean: (wide[0] + wide[1] + 1) / 2 - x, seed: was ? was.seed : seedAt(low * w + foot[0], w), now: was ? was.now : reads > 6 ? [0.15, 0.1] : [tall, half], bloom: c.bloom }; next.set(o, m); list.push(m);
    }
    old = next;
  }
  function draw(g, z, box, t, light, still) {
    for (const m of list) {
      if (m.x + m.half + 3 < box.left || m.x - m.half - 3 > box.right || m.y - m.tall - 3 > box.bottom || m.y + 2 < box.top) continue;
      if (still) m.now = [m.tall, m.half]; else { m.now[0] = toward(m.now[0], m.tall, 0.022, 0.003); m.now[1] = toward(m.now[1], m.half, 0.022, 0.002); } const l = light(m.x, m.y - m.tall * 0.6, false), f = Math.min(1.05, (l[0] + l[1] + l[2]) / 3), day = (c, a) => css(litBy(l, c, [14, 30, 52]), a);
      g.save(); g.translate(m.x, m.y); g.lineCap = g.lineJoin = "round"; paint(g, m, z, day, sin(t * 1.1 + (m.x + origin.x) * 0.2) * 0.02); g.restore();
    }
  }
  function slide(dx, dy) { for (const m of list) { m.x += dx; m.y += dy; } hide = places(hide, w, h, dx, dy); }
  return { read, draw, slide, get size() { return list.length; }, get hide() { return hide; } };
}

// Light from above on the left, dark rim on the right.
function round(g, day, c, x, y, r) { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.5, r * 0.05, x, y, r * 1.15); q.addColorStop(0, day(pale(c, 0.42))); q.addColorStop(0.35, day(pale(c, 0.08))); q.addColorStop(0.75, day(dark(c, 0.16))); q.addColorStop(1, day(dark(c, 0.5))); return q; }
function stem(g, day, c, x0, y0, x1, y1, a, b, z, bulb = 1.25) {
  const mx = x0 + (x1 - x0) * 0.25, my = (y0 + y1) / 2, q = g.createLinearGradient(x0 - a, 0, x0 + a, 0); q.addColorStop(0, day(dark(c, 0.16))); q.addColorStop(0.35, day(pale(c, 0.25))); q.addColorStop(1, day(dark(c, 0.42))); g.fillStyle = q;
  g.beginPath(); g.moveTo(x0 - a * bulb, y0); g.bezierCurveTo(x0 - a * bulb, y0 + (y1 - y0) * 0.25, mx - b, my, x1 - b, y1); g.lineTo(x1 + b, y1); g.bezierCurveTo(mx + b * 1.4, my, x0 + a * bulb, y0 + (y1 - y0) * 0.25, x0 + a * bulb, y0); g.quadraticCurveTo(x0, y0 + 0.25, x0 - a * bulb, y0); g.fill();
  const near = comes(z, 12, 34); if (near > 0) { g.strokeStyle = day(dark(c, 0.55), 0.28 * near); g.lineWidth = 0.03; g.beginPath(); for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6 * 2 - 1; g.moveTo(x0 + u * a, y0 - 0.1); g.quadraticCurveTo(mx + u * (a + b) / 2, my, x1 + u * b, y1); } g.stroke(); }
}
// A cap seen a little from below: its underside with gills or pores, then the dome over it.
function cap(g, m, z, day, c, under, R, H, pores, r) {
  const e = Math.min(R * 0.24, 0.8), near = comes(z, 8, 26);
  g.fillStyle = day(dark(under, 0.28)); g.beginPath(); g.ellipse(0, 0, R * 0.97, e, 0, 0, TAU); g.fill();
  if (near > 0) {
    if (pores) { g.fillStyle = day(dark(under, 0.62), 0.6 * near); g.beginPath(); for (let k = 0; k < 70; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 70) * 0.93, x = cos(a) * q * R, y = sin(a) * q * e; if (y < 0) continue; g.moveTo(x + 0.05, y); g.ellipse(x, y, 0.05, 0.03, 0, 0, TAU); } g.fill(); }
    else { g.strokeStyle = day(dark(under, 0.66), 0.75 * near); g.lineWidth = 0.045; g.beginPath(); const n = Math.round(14 + R * 7); for (let k = 0; k <= n; k++) { const a = k / n * Math.PI; g.moveTo(cos(a) * R * 0.16, sin(a) * e * 0.12); g.lineTo(cos(a) * R * 0.95, sin(a) * e * 0.97); } g.stroke(); }
  }
  const dome = () => { g.beginPath(); g.moveTo(-R, 0.05); g.bezierCurveTo(-R * 1.03, -H * 0.72, -R * 0.55, -H, 0, -H); g.bezierCurveTo(R * 0.55, -H, R * 1.03, -H * 0.72, R, 0.05); g.quadraticCurveTo(R * 0.55, e * 0.52, 0, e * 0.52); g.quadraticCurveTo(-R * 0.55, e * 0.52, -R, 0.05); g.closePath(); };
  dome(); g.fillStyle = round(g, day, c, 0, -H * 0.35, Math.max(R, H)); g.fill(); g.save(); dome(); g.clip();
  const spots = SPOTS[m.sp.key]; if (spots) for (let k = 0; k < 13; k++) { const u = r() * 2 - 1, v = r(), s = (0.10 + 0.13 * r()) * Math.min(1.6, R * 0.55); g.fillStyle = day(dark(spots, 0.25)); g.beginPath(); g.ellipse(u * R * 0.9 + 0.04, -H * v * 0.92 + 0.05, s, s * 0.72, u * 0.5, 0, TAU); g.fill(); g.fillStyle = day(spots); g.beginPath(); g.ellipse(u * R * 0.9, -H * v * 0.92, s, s * 0.72, u * 0.5, 0, TAU); g.fill(); }
  if (near > 0) { g.strokeStyle = day(dark(c, 0.5), 0.20 * near); g.lineWidth = 0.035; g.beginPath(); for (let k = 0; k < 22; k++) { const u = (k + 0.5) / 11 - 1; g.moveTo(u * R, e * 0.5); g.quadraticCurveTo(u * R * 0.9, -H * 0.55, u * R * 0.4, -H * (0.86 + 0.1 * r())); } g.stroke(); }
  g.fillStyle = `rgba(255,255,255,${0.22})`; g.beginPath(); g.ellipse(-R * 0.36, -H * 0.66, R * 0.24, H * 0.10, -0.42, 0, TAU); g.fill(); g.restore();
}
function paint(g, m, z, day, sway) {
  const [T, R0] = m.now, s = m.sp, c = rgb(s.c1), c2 = rgb(s.c3 || s.c1), flesh = rgb(s.stem || "#efe6d2"), form = FORMS[s.key] || "cap", r = chance(m.seed * 1e6 | 0), young = R0 < 1.6 && T > 2.2, R = young ? Math.max(R0, 0.9) : Math.max(R0, 1.0), top = [m.lean + sway * T, -T], girth = Math.min(R * 0.42, 0.24 + T * 0.035), near = comes(z, 8, 26);
  const at = (x, y, f) => { g.save(); g.translate(x, y); f(); g.restore(); };
  if (form === "globe") {      // ribs like the lines of a map, tufts of spines on them, a red woolly cap where it flowers
    const H = Math.max(1.6, Math.min(T, R * 2)), a = Math.max(1.2, R), Y = -H * 0.47, h = H * 0.53, n = 9; g.fillStyle = round(g, day, c, 0, Y, Math.max(a, h)); g.beginPath(); g.ellipse(0, Y, a, h, 0, 0, TAU); g.fill();
    const rib = (u, v) => [a * sin(u * 1.45) * cos(v), Y - h * sin(v)]; for (let k = 0; k <= n; k++) { const u = k / n * 2 - 1; g.strokeStyle = day(dark(c, 0.55), 0.75); g.lineWidth = a * 0.07; g.beginPath(); for (let q = 0; q <= 12; q++) g.lineTo(...rib(u, -1.2 + q / 12 * 2.5)); g.stroke(); if (k === n) break; const m2 = u + 1 / n; g.strokeStyle = day(pale(c, 0.30), 0.55 * (1 - 0.5 * Math.max(0, m2))); g.lineWidth = a * 0.05; g.beginPath(); for (let q = 0; q <= 12; q++) g.lineTo(...rib(m2, -1.2 + q / 12 * 2.4)); g.stroke();
      for (let q = 0; q < 5; q++) { const [x, y] = rib(m2, -0.9 + q * 0.42); g.strokeStyle = day("#e8dcc0"); g.lineWidth = 0.03; g.beginPath(); for (let e = 0; e < 7; e++) { const b = e / 7 * TAU + m.seed * 6 + q, l = 0.26 + 0.12 * r(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(b) * l * 0.6, y + sin(b) * l * 0.5, x + cos(b) * l, y + sin(b) * l + 0.05); } g.stroke(); g.fillStyle = day("#cbb893"); g.beginPath(); g.arc(x, y, 0.06, 0, TAU); g.fill(); } }
    const w = a * 0.40, y = Y - h * 0.93, up = h * 0.42; g.fillStyle = round(g, day, [176, 84, 74], 0, y - up * 0.4, w); g.beginPath(); g.moveTo(-w, y + 0.12); g.bezierCurveTo(-w, y - up * 1.1, w, y - up * 1.1, w, y + 0.12); g.quadraticCurveTo(0, y + 0.3, -w, y + 0.12); g.fill(); g.strokeStyle = day([238, 206, 190], 0.6); g.lineWidth = 0.03; g.beginPath(); for (let k = 0; k < 46; k++) { const x = (r() * 2 - 1) * w * 0.95, v = y + 0.1 - r() * up * 0.8 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); g.moveTo(x, v); g.lineTo(x * 1.12, v - 0.14); } g.stroke();
    for (let k = 0; k < Math.min(4, m.bloom); k++) { const x = (k - 1.5) * w * 0.45, v = y - up * 0.72; g.fillStyle = day(rgb(s.c2)); for (let e = 0; e < 6; e++) { const b = e / 6 * TAU; g.beginPath(); g.ellipse(x + cos(b) * 0.13, v + sin(b) * 0.10, 0.12, 0.06, b, 0, TAU); g.fill(); } g.fillStyle = day("#ffe08a"); g.beginPath(); g.arc(x, v, 0.05, 0, TAU); g.fill(); }
    return;
  }
  if (form === "ball" || form === "beard") {
    const H = Math.max(1, Math.min(T, R * 1.7)); g.fillStyle = round(g, day, c, 0, -H * 0.5, Math.max(R, H * 0.6)); g.beginPath(); g.moveTo(-R * 0.55, 0.1); g.bezierCurveTo(-R * 1.35, -H * 0.35, -R * 0.85, -H, 0, -H); g.bezierCurveTo(R * 0.85, -H, R * 1.35, -H * 0.35, R * 0.55, 0.1); g.closePath(); g.fill();
    if (form === "beard") for (let row = 0; row < 5; row++) for (let k = 0; k < 11; k++) { const u = (k + r()) / 11 * 2 - 1, y = -H * (0.86 - row * 0.17), wide = R * Math.sqrt(Math.max(0, 1 - (1 - row * 0.24) ** 2 * 0.8)), x = u * wide, l = H * (0.24 + 0.14 * r()), q = 0.10; g.fillStyle = day(dark(blend(c, c2, r()), 0.05 + 0.22 * Math.max(0, u) + 0.12 * r())); g.beginPath(); g.moveTo(x - q, y); g.quadraticCurveTo(x - q * 0.6, y + l * 0.7, x, y + l); g.quadraticCurveTo(x + q * 0.6, y + l * 0.7, x + q, y); g.fill(); }
    else if (near > 0) { g.fillStyle = day(dark(c, 0.5), 0.35 * near); g.beginPath(); for (let k = 0; k < 60; k++) { const a = k * 2.4, q = Math.sqrt(k / 60) * 0.9, x = cos(a) * q * R, y = -H * 0.5 + sin(a) * q * H * 0.46; g.moveTo(x + 0.05, y); g.arc(x, y, 0.03 + 0.03 * r(), 0, TAU); } g.fill(); }
    return;
  }
  if (form === "shelf") {      // brackets one above the other, with a band of colour for each year
    const n = Math.max(2, Math.min(5, Math.round(T / 1.1))); for (let k = 0; k < n; k++) { const x = (r() - 0.5) * R * 0.5, y = -0.15 - (k + 0.3) * T / n, a = R * (1 - k * 0.13) * (0.85 + 0.2 * r()), H = Math.min(0.62, a * 0.3); at(x, y, () => {
      g.fillStyle = day(dark(flesh, 0.35)); g.beginPath(); g.ellipse(0, 0.05, a * 0.95, H * 0.75, 0, 0, Math.PI); g.fill(); for (let q = 0; q < 5; q++) { const e = 1 - q * 0.19; g.fillStyle = day(q === 0 ? pale(c2, 0.45) : dark(blend(c2, c, q % 2 ? 0.3 : 1), q * 0.05)); g.beginPath(); g.ellipse(0, -q * H * 0.09, a * e, H * e, 0, 0, TAU); g.fill(); }
      g.fillStyle = "rgba(255,255,255,.20)"; g.beginPath(); g.ellipse(-a * 0.35, -H * 0.5, a * 0.3, H * 0.14, -0.15, 0, TAU); g.fill(); }); }
    return;
  }
  if (form === "bunch") {      // many small ones from one foot
    const n = 5; for (const k of [0, 4, 1, 3, 2]) { const u = (k - 2) / 2, H = T * (0.62 + 0.3 * r() - 0.12 * Math.abs(u)), x = top[0] + u * R * 0.85, a = Math.max(0.5, R * 0.42) * (0.85 + 0.3 * r()); stem(g, day, flesh, u * 0.45, 0, x, -H + a * 0.5, girth * 0.55, girth * 0.42, z, 1); at(x, -H + a * 0.6, () => { g.rotate(u * 0.25); cap(g, m, z, day, k % 2 ? c : blend(c, c2, 0.5), flesh, a, a * 0.75, false, r); }); } return n;
  }
  if (form === "funnel") {      // the cap runs down into the stem, with folds all the way
    const y = -T, a = R, e = Math.min(a * 0.26, 0.7); const body = () => { g.beginPath(); g.moveTo(-girth, 0.1); g.bezierCurveTo(-girth * 0.8, y * 0.45, top[0] - a * 0.5, y * 0.62, top[0] - a, y + e * 0.4); g.lineTo(top[0] + a, y + e * 0.4); g.bezierCurveTo(top[0] + a * 0.5, y * 0.62, girth * 0.8, y * 0.45, girth, 0.1); g.closePath(); };
    const q = g.createLinearGradient(-a, 0, a, 0); q.addColorStop(0, day(dark(c2, 0.15))); q.addColorStop(0.4, day(pale(c2, 0.2))); q.addColorStop(1, day(dark(c, 0.4))); body(); g.fillStyle = q; g.fill(); g.save(); body(); g.clip(); g.strokeStyle = day(dark(c, 0.55), 0.55 * comes(z, 6, 20)); g.lineWidth = 0.06; g.beginPath(); for (let k = 0; k < 15; k++) { const u = (k + 0.5) / 7.5 - 1; g.moveTo(u * girth, y * 0.25); g.bezierCurveTo(u * girth, y * 0.55, top[0] + u * a * 0.55, y * 0.68, top[0] + u * a, y + e * 0.4); } g.stroke(); g.restore();
    g.beginPath(); for (let k = 0; k <= 40; k++) { const v = k / 40 * TAU, b = 1 + 0.055 * sin(v * 5 + m.seed * 9) + 0.03 * sin(v * 9); g.lineTo(top[0] + cos(v) * a * b, y + e * 0.4 + sin(v) * e * b); } g.closePath(); g.fillStyle = round(g, day, c, top[0], y, a); g.fill(); g.fillStyle = day(dark(c, 0.42), 0.55); g.beginPath(); g.ellipse(top[0], y + e * 0.45, a * 0.5, e * 0.42, 0, 0, TAU); g.fill(); return;
  }
  const H = form === "bell" ? Math.min(T * 0.62, Math.max(R * 1.5, 1.1)) : form === "comb" ? Math.min(T * 0.72, R * 2) : form === "bolete" ? Math.min(T * 0.55, R * 0.72) : Math.min(T * 0.55, young ? R * 0.95 : R * 0.62), y = -T + H, fat = form === "bolete" ? Math.min(R * 0.5, 1.5) : girth;
  stem(g, day, flesh, 0, 0.1, top[0] * 0.92, y + 0.1, fat, fat * 0.72, z, form === "bolete" ? 1.35 : 1.3);
  if (form === "veil") {      // a skirt of lace
    const L = Math.min(T * 0.55, R * 1.7); g.strokeStyle = day(c2, 0.9); g.lineWidth = 0.09; const edge = (u, v) => [top[0] * 0.9 + u * R * (0.25 + 0.95 * v), y + L * v - (1 - u * u) * -0.25 * v]; g.beginPath(); for (let k = -5; k <= 5; k++) { g.moveTo(...edge(k / 5, 0)); g.quadraticCurveTo(...edge(k / 5 * 1.12, 0.5), ...edge(k / 5, 1)); } for (let q = 1; q < 8; q++) for (let k = -5; k < 5; k++) { g.moveTo(...edge(k / 5, (q + (k & 1) * 0.5) / 8)); g.lineTo(...edge((k + 1) / 5, (q + (k + 1 & 1) * 0.5) / 8)); } g.stroke();
  }
  if (RING.has(s.key) && !young) { const ry = y * 0.72, ro = fat * 1.9; g.fillStyle = day(dark(flesh, 0.12)); g.beginPath(); g.moveTo(top[0] * 0.7 - ro * 0.55, ry); g.quadraticCurveTo(top[0] * 0.7 - ro, ry + 0.25, top[0] * 0.7 - ro, ry + 0.42); g.quadraticCurveTo(top[0] * 0.7, ry + 0.62, top[0] * 0.7 + ro, ry + 0.42); g.quadraticCurveTo(top[0] * 0.7 + ro, ry + 0.25, top[0] * 0.7 + ro * 0.55, ry); g.fill(); }
  at(top[0], y, () => { g.rotate((m.seed - 0.5) * 0.22);
    if (form === "comb") {      // a honeycomb of pits between pale ribs
      const a = Math.max(0.8, R * 0.85), egg = () => { g.beginPath(); g.moveTo(-a * 0.6, 0.15); g.bezierCurveTo(-a * 1.3, -H * 0.35, -a * 0.55, -H, 0, -H); g.bezierCurveTo(a * 0.55, -H, a * 1.3, -H * 0.35, a * 0.6, 0.15); g.closePath(); }; egg(); g.fillStyle = round(g, day, pale(c, 0.18), 0, -H * 0.5, Math.max(a, H * 0.6)); g.fill(); g.save(); egg(); g.clip(); g.fillStyle = day(dark(c2, 0.45), 0.85 * (0.45 + 0.55 * near)); const p = 0.42; for (let j = 0; j * p < H + p; j++) for (let i = -5; i < 6; i++) { g.beginPath(); g.ellipse((i + (j & 1) * 0.5 + (r() - 0.5) * 0.3) * p, -j * p * 0.95, p * 0.36, p * 0.40, r() - 0.5, 0, TAU); g.fill(); } g.restore(); return;
    }
    if (form === "bell") {      // tall and closed, with fine grooves
      const a = Math.max(0.6, R * 0.8), b = () => { g.beginPath(); g.moveTo(-a, 0.2); g.bezierCurveTo(-a * 0.95, -H * 0.55, -a * 0.6, -H, 0, -H); g.bezierCurveTo(a * 0.6, -H, a * 0.95, -H * 0.55, a, 0.2); g.quadraticCurveTo(0, 0.45, -a, 0.2); }; b(); g.fillStyle = round(g, day, c, 0, -H * 0.45, Math.max(a, H * 0.75)); g.fill(); g.save(); b(); g.clip(); const low = g.createLinearGradient(0, -H * 0.4, 0, 0.3); low.addColorStop(0, day(c2, 0)); low.addColorStop(1, day(dark(c2, 0.2), 0.8)); g.fillStyle = low; g.fillRect(-a, -H, a * 2, H + 0.5); g.strokeStyle = day(dark(c, 0.6), 0.32 * near); g.lineWidth = 0.035; g.beginPath(); for (let k = 0; k < 13; k++) { const u = (k + 0.5) / 6.5 - 1; g.moveTo(u * a, 0.3); g.quadraticCurveTo(u * a * 0.9, -H * 0.5, u * a * 0.35, -H * 0.85); } g.stroke();
      if (s.key === "coprinus") for (let k = 0; k < 16; k++) { const x = (r() * 2 - 1) * a * 0.8, v = -H * r() * 0.85, q = 0.13 + 0.08 * r(); g.fillStyle = day(k % 2 ? "#ffffff" : "#c9b99c"); g.beginPath(); g.moveTo(x - q, v); g.quadraticCurveTo(x, v + q * 1.6, x + q, v + 0.05); g.quadraticCurveTo(x, v - q * 0.6, x - q, v); g.fill(); } g.restore(); return;
    }
    cap(g, m, z, day, c, form === "bolete" ? (s.key === "satanas" ? "#c8422c" : "#d8cc88") : s.key === "cogumelo_b" ? "#b08a7c" : flesh, R, H, form === "bolete", r);
  });
}
