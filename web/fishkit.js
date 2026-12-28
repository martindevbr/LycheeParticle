// Tools for the animals of the water, on top of paint.js: relief() lights a flat picture as a round,
// wet body, rays() makes fins of real rays, swim() turns the tail to and fro in depth, rope() lays a
// picture along a curve (arms, tentacles). Pictures are painted once, large, with two smaller copies.
import { TAU, sin, cos, css, rgb, blend, dark, pale, chance, mk, oval } from "./paint.js";
import { grain, N } from "./grain.js";

// All pictures together get ROOM bytes; those not used for the longest time go first.
const kept = new Map(), ROOM = 72e6; let bytes = 0, uses = 0;
export function sheet(key, w, h, f, scale = 2) {
  let s = kept.get(key);
  if (s) { s.used = ++uses; return s; }
  if (bytes > ROOM) for (const [k, o] of [...kept].sort((a, b) => a[1].used - b[1].used)) { kept.delete(k); bytes -= o.bytes; if (bytes < ROOM * 0.75) break; }
  const c = mk(w * scale, h * scale), x = c.getContext("2d"); x.scale(scale, scale); x.translate(w / 2, h / 2); f(x);
  const half = c => { const d = mk(c.width >> 1, c.height >> 1), q = d.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, d.width, d.height); return d; }, a = half(c), b = half(a);
  kept.set(key, s = { w, h, mips: [c, a, b], scale, used: ++uses, bytes: c.width * c.height * 5.3 }); bytes += s.bytes; return s;
}
const level = (s, m) => { const k = Math.hypot(m.a, m.b) / s.scale; return s.mips[k > 0.55 ? 0 : k > 0.26 ? 1 : 2]; };
export function lay(g, s, x = 0, y = 0) { g.drawImage(level(s, g.getTransform()), x - s.w / 2, y - s.h / 2, s.w, s.h); }

function blur(a, W, H, r) {      // two boxes in each direction
  r = Math.max(1, r | 0); let from = a, to = new Float32Array(a.length), spare = new Float32Array(a.length); const n = 2 * r + 1;
  const run = (o, step, len) => { let sum = 0; for (let i = 0; i < r && i < len; i++) sum += from[o + i * step]; for (let i = 0; i < len; i++) { if (i + r < len) sum += from[o + (i + r) * step]; if (i - r - 1 >= 0) sum -= from[o + (i - r - 1) * step]; to[o + i * step] = sum / n; } };
  for (let k = 0; k < 4; k++) { if (k & 1) for (let x = 0; x < W; x++) run(x, W, H); else for (let y = 0; y < H; y++) run(y * W, 1, W); if (k === 0) { from = to; to = spare; } else [from, to] = [to, from]; }
  return from;
}
// Lights what paint(x) draws inside the box as if it were inflated. o: round (how far the edge curves in),
// depth, gloss, tight (how small the highlight is), cast (a shadow on what is below), and
// scales { r, a, x0, x1, sheen, glow }: rows of scales between x0 and x1, some of which catch the light;
// grain: fine surface of grain.js, rough: how deep it is, irid: a second colour that shows where the body curves.
export function relief(x, [l, t, r, b], paint, o = {}) {
  const pad = Math.min(26, (o.round || 22) * 0.8); l -= pad; t -= pad; r += pad; b += pad;      // room for the light to fade
  const k = Math.abs(x.getTransform().a), fw = Math.ceil((r - l) * k), fh = Math.ceil((b - t) * k), c = mk(fw, fh), q = c.getContext("2d", { willReadFrequently: true });
  q.setTransform(k, 0, 0, k, -l * k, -t * k); q.lineCap = q.lineJoin = "round"; paint(q); q.setTransform(1, 0, 0, 1, 0, 0);
  const R = (o.round || 22) * k, [cx, cy, W, H] = painted(q.getImageData(0, 0, fw, fh).data, fw, fh, Math.ceil(R)); if (!W) return;      // only the painted part is worked on
  const im = q.getImageData(cx, cy, W, H), d = im.data, a = new Float32Array(W * H), depth = (o.depth ?? 1) * 2 * R;
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
  const wide = blur(a, W, H, R / 2), near = blur(a, W, H, R / 6), s = o.scales, gloss = o.gloss ?? 0.5, tight = o.tight || 34, bump = o.bump || 0, G = grain(o.grain || "skin"), rough = o.rough ?? 0.5, deep = rough * 1.5, film = o.irid && rgb(o.irid), gl = Math.round(l * k) + cx & N - 1, gt = Math.round(t * k) + cy & N - 1, lum = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1, old = bump ? Float32Array.from(a, (v, i) => lum(i) / 255) : null;
  for (let y = 1; y < H - 1; y++) for (let X = 1, i = y * W + 1; X < W - 1; X++, i++) {
    if (!a[i]) continue;
    let gx = (wide[i + 1] - wide[i - 1]) * depth * 0.5 + (near[i + 1] - near[i - 1]) * depth * 0.1, gy = (wide[i + W] - wide[i - W]) * depth * 0.5 + (near[i + W] - near[i - W]) * depth * 0.1;
    if (bump) { gx += (old[i + 1] - old[i - 1]) * bump; gy += (old[i + W] - old[i - W]) * bump; }
    const gu = X + gl & N - 1, gv = (y + gt & N - 1) * N, h = G[gv + gu]; gx += (G[gv + (gu + 1 & N - 1)] - G[gv + (gu - 1 & N - 1)]) * deep; gy += (G[(gv + N) % (N * N) + gu] - G[(gv + N * N - N) % (N * N) + gu]) * deep;
    const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy), nx = -gx * nz, ny = -gy * nz;
    let shade = 0.42 + 0.79 * (nx * 0.18 - ny * 0.66 + nz * 0.73), shine = Math.max(0, nx * 0.1 - ny * 0.36 + nz * 0.93), spec = shine ** tight * gloss * (1 - rough * 0.75 + h * rough * 1.1), extra = 0; shade *= 1 + (h - 0.5) * rough * 0.5;
    if (s) {
      const ux = (X + cx) / k + l, uy = (y + cy) / k + t, f = Math.min(1, Math.max(0, (ux - s.x0) / 16), Math.max(0, (s.x1 - ux) / 12));
      if (f > 0) { const v = scaleAt(ux, uy, s.r), e = f * nz; shade *= 1 + v[0] * s.a * e; if (s.sheen) extra = Math.max(0, shine - 0.8) * 5 * (s.glow ?? 0.5) * e * (0.2 + v[1] * v[1] * 0.75); spec *= 0.75 + v[1] * 0.7 * e; }
    }
    shade = Math.max(0.16, shade); if (film) { const u = Math.max(0, 1 - Math.abs(nz - 0.78) * 4.5) * (ny < 0.2 ? 0.55 : 0.25), j = i * 4, v = 0.4 + h * 0.9; for (let q = 0; q < 3; q++) d[j + q] += (film[q] - d[j + q]) * Math.min(1, u * v); }
    const rim = (1 - nz) ** 2 * (ny < 0 ? 0.2 : 0.07), lost = Math.max(0, 1 - shade), j = i * 4, w = spec * 235;
    d[j] = d[j] * shade + lost * 8 + w + rim * 130 + extra * (s?.sheen?.[0] || 0); d[j + 1] = d[j + 1] * shade + lost * 20 + w + rim * 200 + extra * (s?.sheen?.[1] || 0); d[j + 2] = d[j + 2] * shade + lost * 34 + w + rim * 215 + extra * (s?.sheen?.[2] || 0);
  }
  q.putImageData(im, cx, cy);
  if (o.cast) { x.save(); x.globalCompositeOperation = "source-atop"; x.shadowColor = `rgba(4,8,18,${o.cast})`; x.shadowBlur = 7 * k; x.shadowOffsetY = 3 * k; x.drawImage(c, l, t, fw / k, fh / k); x.restore(); }
  x.drawImage(c, l, t, fw / k, fh / k);
}
// The box with paint in it, with room around: [left, top, width, height].
function painted(d, w, h, room) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  x0 = Math.max(0, x0 - room); y0 = Math.max(0, y0 - room); return x1 < 0 ? [0, 0, 0, 0] : [x0, y0, Math.min(w, x1 + room) - x0, Math.min(h, y1 + room) - y0];
}
// Which scale covers a point: [relief -1..1, how much this scale glitters 0..1]. The free edge is at the tail.
function scaleAt(x, y, r) {
  const dx = r * 0.86, dy = r * 1.5; let c = Math.floor((x + r) / dx);
  for (let k = 0; k < 4; k++, c--) { const cx = c * dx, off = c & 1 ? dy / 2 : 0, row = Math.round((y - off) / dy), ex = x - cx, ey = y - row * dy - off, d = Math.sqrt(ex * ex + ey * ey) / r; if (d < 1) { const n = Math.imul(c * 7919 ^ row * 104729, 2654435761) >>> 0; return [d > 0.84 ? -1.1 : -ex / r * 0.55, (n >>> 8 & 255) / 255]; } }
  return [0, 0];
}

// A fin: n rays from base(t) to tip(t), t 0..1, with skin between them. o: c colour at the root, e at the
// edge, a opacity, spiny (the part 0..1 that has hard spines and a notched edge), bend, rim [colour, width], marks(x).
export function rays(x, n, base, tip, o) {
  const B = [], T = [], M = [], bend = o.bend || 0, spiny = o.spiny || 0, dip = o.dip ?? 0.2;
  for (let i = 0; i <= n; i++) { const b = base(i / n), t = tip(i / n), dx = t[0] - b[0], dy = t[1] - b[1]; B.push(b); T.push(t); M.push([b[0] + dx * 0.5 - dy * bend, b[1] + dy * 0.5 + dx * bend]); }
  const edge = () => { for (let i = 0; i < n; i++) { const p = T[i], q = T[i + 1], s = i / n < spiny ? dip : 0.03, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, bx = (B[i][0] + B[i + 1][0]) / 2, by = (B[i][1] + B[i + 1][1]) / 2; x.quadraticCurveTo(mx + (bx - mx) * s, my + (by - my) * s, q[0], q[1]); } };
  x.beginPath(); x.moveTo(B[0][0], B[0][1]); x.quadraticCurveTo(M[0][0], M[0][1], T[0][0], T[0][1]); edge(); x.quadraticCurveTo(M[n][0], M[n][1], B[n][0], B[n][1]); for (let i = n - 1; i > 0; i--) x.lineTo(B[i][0], B[i][1]); x.closePath();
  const h = n >> 1, e = o.e || o.c, a = o.a ?? 0.8, f = x.createLinearGradient(B[h][0], B[h][1], T[h][0], T[h][1]); f.addColorStop(0, css(o.c, Math.min(1, a * 1.12))); f.addColorStop(0.55, css(blend(o.c, e, 0.4), a)); f.addColorStop(1, css(e, a * 0.72)); x.fillStyle = f; x.fill();
  if (o.marks) { x.save(); x.clip(); o.marks(x); x.restore(); }
  const w = o.w || 1.1; x.lineCap = "round";
  for (const [col, width, off] of [[css(dark(o.c, 0.45), 0.42), w, 0], [css(pale(e, 0.45), 0.34), w * 0.7, w * 0.8]]) {
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const [bx, by] = B[i], [mx, my] = M[i], [tx, ty] = T[i]; x.moveTo(bx + off, by); x.quadraticCurveTo(mx + off, my, tx + off * 0.5, ty);
      if (i < n && i / n >= spiny) { const q = T[i + 1]; x.moveTo(mx + off, my); x.lineTo(tx * 0.62 + q[0] * 0.38, ty * 0.62 + q[1] * 0.38); }
    }
    x.strokeStyle = col; x.lineWidth = width; x.stroke();
  }
  if (spiny) { x.beginPath(); for (let i = 0; i / n < spiny; i++) { const [bx, by] = B[i], [tx, ty] = T[i]; x.moveTo(bx, by); x.quadraticCurveTo(M[i][0], M[i][1], tx + (tx - bx) * 0.05, ty + (ty - by) * 0.05); } x.strokeStyle = css(o.spine || pale(o.c, 0.35), 0.8); x.lineWidth = w * 1.3; x.stroke(); }
  if (o.rim) { x.beginPath(); x.moveTo(T[0][0], T[0][1]); edge(); x.strokeStyle = css(o.rim[0], o.rim[2] ?? 0.9); x.lineWidth = o.rim[1]; x.stroke(); }
}

// Draws a sheet in upright slices whose depth is z(u), u 0 at the tail and 1 at the nose: the parts that
// swing away look shorter. Edges fall on whole pixels, so that clear fins show no seams.
const fewer = (m, n) => Math.hypot(m.a, m.b) > 1.6 ? n : Math.ceil(n * 0.68);      // small on the screen, fewer pieces
export function swim(g, s, z, n = 30, lift = 0.3) {
  const m = g.getTransform(); n = fewer(m, n); const c = level(s, m), snap = !m.b && !m.c, L = s.w / n, cw = c.width / n; let x1 = s.w / 2, z1 = z(1);
  for (let i = n - 1; i >= 0; i--) {
    const z0 = z(i / n), slope = Math.min(0.9, Math.abs(z1 - z0) / L); let x0 = x1 - L * Math.sqrt(1 - slope * slope * 0.8), a = x0, b = x1;
    if (snap) { a = (Math.round(m.a * x0 + m.e) - m.e) / m.a; b = (Math.round(m.a * x1 + m.e) - m.e) / m.a; } else b += 0.5;
    if (Math.abs(b - a) > 1e-4) { const y0 = z0 * lift, sh = (z1 - z0) * lift / (x1 - x0), sy = 1 + (z0 + z1) * 0.0011, dy = y0 - sh * x0; g.setTransform(m.a + m.c * sh, m.b + m.d * sh, m.c * sy, m.d * sy, m.e + m.c * dy, m.f + m.d * dy); g.drawImage(c, i * cw, 0, cw, c.height, a, -s.h / 2, b - a, s.h); }
    x1 = x0; z1 = z0;
  }
  g.setTransform(m);
}
// Lays a sheet (root at its left end) along at(u) = [x, y]; size(u) scales its width.
export function rope(g, s, n, at, size = 1) {
  const m = g.getTransform(); n = fewer(m, n); const c = level(s, m), cw = c.width / n; let p = at(0);
  for (let i = 0; i < n; i++) {
    const q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 0.01, cs = dx / len, sn = dy / len, k = size, a = m.a * cs + m.c * sn, b = m.b * cs + m.d * sn, e = (m.c * cs - m.a * sn) * k, f = (m.d * cs - m.b * sn) * k;
    g.setTransform(a, b, e, f, m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f); g.drawImage(c, i * cw, 0, cw, c.height, -0.3, -s.h / 2, len + 1.1, s.h); p = q;
  }
  g.setTransform(m);
}

// A wet eye: socket, iris with rays, pupil ("round", "slit" lying, "w" of the cuttlefish), the window's reflection.
export function wetEye(x, cx, cy, r, iris = "#d8b45a", pupil = "round", size = 0.56) {
  oval(x, cx, cy, r * 1.16, r * 1.16); x.fillStyle = "rgba(8,8,14,.5)"; x.fill();
  const f = x.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); f.addColorStop(0, css(dark(iris, 0.35))); f.addColorStop(0.62, css(iris)); f.addColorStop(0.86, css(pale(iris, 0.35))); f.addColorStop(1, css(dark(iris, 0.6))); oval(x, cx, cy, r, r); x.fillStyle = f; x.fill();
  x.fillStyle = "#04060a"; if (pupil === "slit") { x.beginPath(); x.ellipse(cx, cy, r * 0.72, r * 0.24, 0, 0, TAU); x.fill(); } else if (pupil === "w") { x.beginPath(); x.moveTo(cx - r * 0.75, cy - r * 0.3); x.quadraticCurveTo(cx - r * 0.4, cy + r * 0.75, cx, cy - r * 0.02); x.quadraticCurveTo(cx + r * 0.4, cy + r * 0.75, cx + r * 0.75, cy - r * 0.3); x.quadraticCurveTo(cx + r * 0.3, cy + r * 0.2, cx, cy - r * 0.3); x.quadraticCurveTo(cx - r * 0.3, cy + r * 0.2, cx - r * 0.75, cy - r * 0.3); x.fill(); } else { oval(x, cx, cy, r * size, r * size); x.fill(); }
  oval(x, cx + r * 0.3, cy - r * 0.36, r * 0.24, r * 0.19, -0.5); x.fillStyle = "rgba(255,255,255,.95)"; x.fill(); x.beginPath(); x.arc(cx, cy, r * 0.74, 0.5, 2.3); x.strokeStyle = "rgba(190,225,240,.42)"; x.lineWidth = r * 0.16; x.stroke();
}
// A smooth closed or open line through points [[x, y], ...]
export function through(x, p, closed = true, start = true) {
  const n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; if (start) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); }
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } if (closed) x.closePath();
}
// A soft open line for the current path: curves through the middles of the points.
export function flow(g, p, start = true) { if (start) g.moveTo(p[0][0], p[0][1]); else g.lineTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(p.at(-1)[0], p.at(-1)[1]); }
// Natural unevenness: large soft patches lighter and darker than the colour below.
export function mottle(x, seed, [l, t, r, b], n = 40, size = 16, a = 0.1, light = "255,245,220", deep = "20,14,16") { const f = chance(seed), m = x.getTransform(), c = mk(x.canvas.width, x.canvas.height), out = x; x = c.getContext("2d", { willReadFrequently: true }); x.setTransform(m); for (let k = 0; k < n; k++) { oval(x, l + f() * (r - l), t + f() * (b - t), size * (0.3 + f()), size * (0.2 + f() * 0.6), f() * 3); x.fillStyle = `rgba(${f() < 0.5 ? light : deep},${a * f() * 1.5})`; x.fill(); } out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.filter = `blur(${size * 0.28 * m.a}px)`; out.drawImage(c, 0, 0); out.restore(); }      // all blots blurred in one go
// The outline of a tube along at(u) with half width wide(u).
export function tubePath(x, at, wide, n = 40) {
  const L = [], R = []; for (let i = 0; i <= n; i++) { const u = i / n, [a, b] = at(u), [c, d] = at(Math.min(1, u + 0.004)), [e, f] = at(Math.max(0, u - 0.004)), q = Math.hypot(c - e, d - f) || 1, w = wide(u); L.push([a - (d - f) / q * w, b + (c - e) / q * w]); R.push([a + (d - f) / q * w, b - (c - e) / q * w]); }
  through(x, [...L, ...R.reverse()]);
}
export const glow = (x, cx, cy, r, c, a = 0.8) => { const f = x.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, css(pale(c, 0.6), a)); f.addColorStop(0.25, css(c, a * 0.55)); f.addColorStop(1, css(c, 0)); x.save(); x.globalCompositeOperation = "lighter"; x.fillStyle = f; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); };
export const line = (g, p, w, c) => { g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(); };
