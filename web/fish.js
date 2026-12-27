// Draws a fish from its page in fishbook.js: a lit body with scales, fins of rays, eye, gill and mouth on
// one picture that swims, and pectoral fins that row. fish() is the painter of the shapes fish, predfish.
import { sin, cos, css, dark, pale, blend, bright, vivid, chance, oval } from "./paint.js";
import { sheet, lay, relief, rays, swim, wetEye, through, mottle, line } from "./fishkit.js";
import { FORMS, BOOK } from "./fishbook.js";
import { puffer } from "./fishodd.js";
import { angler, frogfish } from "./fishdeep.js";

const mix = (a, b, f) => a + (b - a) * f, limit = (v, a, b) => Math.max(a, Math.min(b, v));
const along = (list, t) => { const p = limit(t, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, p | 0), f = p - i, e = f * f * (3 - 2 * f); return mix(list[i], list[i + 1], (e + f) / 2); };

// The contour of a body: top(x) and low(x) are its edges, at(x, v) a place on its side, v -1 back .. 1 belly.
export function contour(form, h) {
  const p = FORMS[form].map(([x, a, b], i) => i ? [x, a * h, b * h] : [x, (a - 3) * h, (b + 2) * h]), nose = p[0][0], end = p.at(-1)[0];
  const edge = k => x => { x = limit(x, end, nose); let i = 0; while (i < p.length - 2 && p[i + 1][0] > x) i++; const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = (x - b[0]) / (c[0] - b[0]); return b[k] + (c[k] - b[k]) * t + t * (1 - t) * ((1 - t) * ((c[k] - a[k]) / 2 - c[k] + b[k]) - t * ((d[k] - b[k]) / 2 - c[k] + b[k])); };
  const top = edge(1), low = edge(2);
  return { nose, end, top, low, at: (x, v) => [x, mix(top(x), low(x), (v + 1) / 2)], path: x => through(x, [...p.map(q => [q[0], q[1]]), ...[...p].reverse().map(q => [q[0], q[2]])]), high: Math.min(...p.map(q => q[1])), deep: Math.max(...p.map(q => q[2])) };
}
// What the patterns of the book paint with.
function brushes(x, o, key) {
  const edge = (x0, x1, v) => { const p = []; for (let i = 0; i <= 14; i++) p.push(o.at(mix(x0, x1, i / 14), typeof v === "function" ? v(i / 14) : v)); return p; };
  return {
    x, o, r: chance(key),
    all(c, a = 1) { x.fillStyle = css(c, a); x.fillRect(-200, -200, 400, 400); },
    stripe(v0, v1, x0, x1, c, a = 1, soft = 0) { x.save(); if (soft) x.filter = `blur(${soft * x.getTransform().a}px)`; through(x, [...edge(x0, x1, v0), ...edge(x0, x1, v1).reverse()], false); x.fillStyle = css(c, a); x.fill(); x.restore(); },
    bar(c, X, w, { a = 1, soft = 0, lean = 0, bow = 0, v0 = -1.2, v1 = 1.2, rim } = {}) {
      const side = s => [-1, -0.5, 0, 0.5, 1].map(q => { const v = mix(v0, v1, (q + 1) / 2), y = mix(o.top(X), o.low(X), (v + 1) / 2); return [X + lean * q + bow * (1 - q * q) + s * w / 2 * (0.86 + 0.14 * q * q), y]; });
      x.save(); if (soft) x.filter = `blur(${soft * x.getTransform().a}px)`; through(x, [...side(-1), ...side(1).reverse()], false); x.closePath(); if (rim) { x.strokeStyle = css(rim[0]); x.lineWidth = rim[1] * 2; x.stroke(); } x.fillStyle = css(c, a); x.fill(); x.restore();
    },
    zone(x0, x1, c, a = 1) { const f = x.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, css(c, 0)); f.addColorStop(1, css(c, a)); x.fillStyle = f; x.fillRect(-200, -200, 400, 400); },
    dots(n, r0, r1, c, a = 1, [x0, x1, v0, v1] = [-76, 100, -0.95, 0.9]) { const f = chance(key + n + r1), done = []; x.fillStyle = css(c, a); for (let k = 0, t = 0; k < n && t < n * 9; t++) { const p = o.at(mix(x0, x1, f()), mix(v0, v1, f())), r = mix(r0, r1, f()); if (done.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + r + r0 * 0.6)) continue; done.push([...p, r]); oval(x, p[0], p[1], r, r * 0.9); x.fill(); k++; } },
    spot(X, v, rx, ry, c, a = 1, soft = 0) { const [px, py] = o.at(X, v); x.save(); if (soft) x.filter = `blur(${soft * x.getTransform().a}px)`; oval(x, px, py, rx, ry); x.fillStyle = css(c, a); x.fill(); x.restore(); },
    // wandering lines, as on mandarins, discus and mackerels
    maze(c, w, rows, a = 1, [x0, x1, v0, v1] = [-80, 104, -0.95, 0.95], wild = 0.09) { const f = chance(key + "m"); for (let k = 0; k < rows; k++) { const v = mix(v0, v1, (k + 0.5) / rows), q = f() * 6, p = []; for (let i = 0; i <= 26; i++) { const u = i / 26; p.push(o.at(mix(x0, x1, u), v + (sin(u * 17 + q) + sin(u * 31 + q * 3) * 0.7) * wild)); } through(x, p, false); x.strokeStyle = css(c, a); x.lineWidth = w * (0.7 + f() * 0.6); x.stroke(); } },
    ellipse: (X, Y, a, b, c, al = 1, t = 0) => { oval(x, X, Y, a, b, t); x.fillStyle = css(c, al); x.fill(); },
    line: (p, w, c, a = 1) => line(x, p, w, css(c, a)),
  };
}

const fin = (x, o, d, low, base, k) => {       // d: [front, back, heights, sweep, spiny part, options]
  const [x0, x1, heights, sweep = 0.5, spiny = 0, q = {}] = d, sign = low ? 1 : -1, edge = low ? o.low : o.top, n = q.n || Math.round(limit(Math.abs(x1 - x0) / 5, 7, 24));
  rays(x, n, t => { const X = mix(x0, x1, t); return [X, edge(X) - sign * 4]; }, t => { const X = mix(x0, x1, t), y = along(heights, t); return [X - y * sweep * (0.6 + t * 0.7), edge(X) + sign * y * (1 - 0.1 * t)]; }, { c: base, e: k.fe, spiny, bend: (low ? -0.08 : 0.08), a: k.fa, ...q });
};
export function tailTip(o, [len, open, notch = 0, lyre = 0]) { return t => { const s = t * 2 - 1, q = Math.abs(s), a = s * open, l = len * (notch >= 0 ? 1 - notch * (1 - q ** 1.4) : 1 + notch * q ** 2) + lyre * Math.max(0, q - 0.72) * 3.6; return [o.end - cos(a) * l, (o.top(o.end) + o.low(o.end)) / 2 + sin(a) * l]; }; }
// The edge of a veil is never even.
export const frill = (tip, by, waves) => t => { const [x, y] = tip(t), k = 1 + by * (sin(t * waves) + 0.5 * sin(t * waves * 2.7 + 1)); return [x * k, y * k]; };

function guess(s) { const r = chance(s.key), warm = vivid(s.c2) > 50; return { f: ["tetra", "carp", "herring", "wrasse"][r() * 4 | 0], c: [dark(s.c1, 0.4), s.c1, bright(s.c2) > bright(s.c1) ? s.c2 : pale(s.c1, 0.5)], fc: warm ? s.c2 : pale(s.c1, 0.2) }; }
const pages = new Map();
export function pageOf(s) {
  let k = pages.get(s.key);
  if (!k) { k = { h: 1, sc: 4.2, d: [[40, -30, [26, 30, 16], 0.5]], a: [[-14, -50, [22, 12], 0.5]], t: [46, 0.62, 0.45], v: [22, 22], p: [50, 0.35, 34], eye: [86, -0.25, 7], fa: 0.72, gill: 62, swim: "body", ...(BOOK[s.key] || guess(s)) }; k.fc ||= blend(k.c[1], k.c[0], 0.2); k.fe ||= pale(k.fc, 0.35); k.o = contour(k.f, k.h); pages.set(s.key, k); }
  return k;
}
function picture(s, k) {
  const o = k.o;
  return sheet("fish " + s.key, 330, k.tall || 220, x => {
    const b = brushes(x, o, s.key); k.under?.(b);
    if (k.t) rays(x, k.tn || 16, t => [o.end + 7, mix(o.top(o.end), o.low(o.end), 0.12 + t * 0.76)], k.frill ? frill(tailTip(o, k.t), k.frill, 19) : tailTip(o, k.t), { c: k.tc || k.fc, e: k.te || k.fe, a: k.fa, w: 1, bend: 0.02, ...k.to });
    for (const d of k.d) fin(x, o, d, false, k.fc, k); for (const d of k.a) fin(x, o, d, true, k.fc, k);
    if (k.v) pelvic(x, k, true);
    relief(x, [o.end - 4, o.high - 6, o.nose + 6, o.deep + 6], q => {
      const paint = brushes(q, o, s.key); o.path(q); q.clip();
      const f = q.createLinearGradient(0, o.high, 0, o.deep), [c0, c1, c2] = k.c; f.addColorStop(0, css(c0)); f.addColorStop(0.2, css(blend(c0, c1, 0.35))); f.addColorStop(0.45, css(c1)); f.addColorStop(0.72, css(blend(c1, c2, 0.8))); f.addColorStop(1, css(c2)); q.fillStyle = f; q.fillRect(-200, -200, 400, 400);
      k.marks?.(paint); mottle(q, s.key, [o.end, o.high, o.nose, o.deep], 30, 14, k.sc ? 0.09 : 0.06);
      if (k.gill) { const y0 = o.top(k.gill), y1 = o.low(k.gill), m = (y0 + y1) / 2, r = (y1 - y0) * 0.34; for (const [dx, w, c] of [[-1.5, 5, "rgba(12,8,14,.16)"], [0, 1.6, "rgba(20,10,12,.55)"], [2.4, 1.4, "rgba(255,255,255,.22)"]]) { q.beginPath(); q.ellipse(k.gill + dx + r * 0.55, m + 2, r, r * 1.12, 0, Math.PI * 0.62, Math.PI * 1.36); q.strokeStyle = c; q.lineWidth = w; q.stroke(); } }
      if (k.side !== 0) { const p = []; for (let i = 0; i < 9; i++) p.push(o.at(mix(k.gill || 50, o.end + 6, i / 8), -0.22 + 0.2 * i / 8 - (k.arch || 0) * sin(i / 8 * 2.6))); through(q, p, false); q.setLineDash([2.2, 1.8]); q.strokeStyle = "rgba(20,14,18,.26)"; q.lineWidth = 1; q.stroke(); q.setLineDash([]); }
    }, { round: k.round || Math.min(26, (o.deep - o.high) * 0.36), gloss: k.gloss ?? 0.5, bump: k.bump || 0, depth: k.depth, scales: k.sc && { r: k.sc, a: k.sa ?? 0.16, x0: o.end - 8, x1: k.gill || 60, sheen: k.sheen || [150, 170, 180], glow: k.glow ?? 0.35 } });
    if (k.eye) { const [ex, ev, er, iris, pupil] = k.eye, [px, py] = o.at(ex, ev); wetEye(x, px, py, er, iris || "#d8b45a", pupil, 0.6); }
    if (k.mouth !== 0) { const n = o.nose + 1, y = (o.top(o.nose) + o.low(o.nose)) / 2, m = k.mouth || [9, 4]; line(x, [n - 0.5, y + 1, n - m[0] * 0.5, y + 1 + m[1] * 0.4, n - m[0], y + 1 + m[1]], 1.7, "rgba(24,10,10,.72)"); line(x, [n - 1, y + 3, n - m[0] * 0.5, y + 3 + m[1] * 0.4, n - m[0], y + 2.6 + m[1]], 1, "rgba(255,240,230,.3)"); }
    if (k.v) pelvic(x, k, false); k.over?.(b);
  });
}
function pelvic(x, k, far) { const [X, len, sweep = 0.8, w = 9, q = {}] = k.v, y = k.o.low(X) - 5; rays(x, 6, t => [X - t * w + (far ? 5 : 0), y], t => [X - t * w - len * sweep * (0.6 + t * 0.6) + (far ? 7 : 0), y + len * (1 - t * 0.45)], { c: far ? dark(k.fc, 0.25) : k.fc, e: k.fe, a: far ? 0.5 : k.fa, ...q }); }
function pectoral(s, k) { const [, , len, open = 0.5, turn = 0.25] = k.p; return sheet("arm " + s.key, len * 2.3, len * 2.3, x => rays(x, 9, t => [2, -4 + t * 8], t => { const a = Math.PI - turn + open * (0.5 - t) * -2, l = len * (1 - 0.32 * (t - 0.35) ** 2 * 4 * 0.5); return [cos(a) * l, sin(a) * l]; }, { c: k.pc || k.fc, e: k.pe || k.fe, a: k.pa || 0.66, w: 0.9, ...k.po })); }

const STYLE = { body: [8, 34, 1.7, 2.9], calm: [5, 15, 2.2, 2.4], rigid: [5, 12, 5, 1.6], long: [9, 22, 1.05, 5.2] };   // sway at rest, in motion, stiffness, waves
const OWN = { baiacu: puffer, baiacu_espinho: puffer, diabo_negro: angler, peixe_sapo: frogfish };
export function fish(g, s, p) {
  if (OWN[s.key]) return OWN[s.key](g, s, p);
  const k = pageOf(s), [rest, fast, stiff, waves] = STYLE[k.swim], amp = mix(rest, fast, p.go), t = p.t || 0, soft = k.flow || 0;
  const z = u => sin(p.ph - (1 - u) * waves) * amp * (1 - u) ** stiff + sin(p.ph + 0.6) * amp * 0.07 * u + (u < 0.45 && soft ? sin(t * 1.5 - (1 - u) * 9) * (0.45 - u) * soft : 0) + (p.bend ? p.bend * ((u - 0.62) ** 2 * 340 - 27) : 0);
  k.behind?.(g, p, z, k);
  if (k.p) row(g, s, k, p, z, true); swim(g, picture(s, k), z, 32); if (k.p) row(g, s, k, p, z, false);
  k.front?.(g, p, z, k);
}
function row(g, s, k, p, z, far) {      // hovering they scull; swimming fast with the tail they fold back
  const t = p.t || 0, [px, pv] = k.p, [x, y] = k.o.at(px, pv), wide = k.swim !== "body", beat = wide ? p.ph + (far ? 0.5 : 0) : t * 2.4 + (far ? 1.6 : 0), a = sin(beat) * (wide ? 0.34 + 0.3 * p.go : 0.32 * (1 - p.go * 0.6)) + (wide ? 0 : p.go * 0.3);
  g.save(); g.translate(x + (far ? 7 : 0), y + z(0.7) * 0.24 + (far ? 4 : 0)); g.rotate(a - 0.1); g.scale(1, (wide ? 0.62 : 0.8) + 0.3 * cos(beat)); if (far) g.globalAlpha = 0.45; lay(g, pectoral(s, k)); g.restore();
}
