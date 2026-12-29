// The painter's kit: colours, shaded bodies, scales, fur, fins, glassy eyes, limbs and tubes, all in a
// space where an animal is 256 long, centred at 0,0 and faces right. texture() paints a thing once,
// large; wave() draws it in slices that bend, as a fish swims.

export const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
export const mk = (w, h) => { if (typeof document === "undefined") return new OffscreenCanvas(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const rgb = c => typeof c === "string" ? [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)) : c;
export const blend = (a, b, f) => { a = rgb(a); b = rgb(b); return a.map((v, k) => v + (b[k] - v) * f); };
export const css = (c, a = 1) => { c = rgb(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; };
export const dark = (c, f) => blend(c, [14, 16, 26], f), pale = (c, f) => blend(c, [255, 250, 238], f);
export const bright = c => { c = rgb(c); return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; };
export const vivid = c => { c = rgb(c); return Math.max(...c) - Math.min(...c); };
export function chance(seed) { let s = 0; for (const k of String(seed)) s = s * 31 + k.charCodeAt(0) >>> 0; return () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 >>> 0) / 4294967296; }

const kept = new Map();
export function texture(key, w, h, f, scale = 2) {      // drawn with stamp(): its middle is 0,0
  let c = kept.get(key);
  if (!c) { if (kept.size > 400) kept.clear(); c = mk(w * scale, h * scale); const x = c.getContext("2d"); x.scale(scale, scale); x.translate(w / 2, h / 2); f(x); c.size = [w, h]; kept.set(key, c); }
  return c;
}
export const stamp = (g, c, x = 0, y = 0) => g.drawImage(c, x - c.size[0] / 2, y - c.size[1] / 2, c.size[0], c.size[1]);
// Bends a picture along its length: bend(u) is the shift down at u, 0 at the tail and 1 at the nose.
export function wave(g, c, bend, n = 32) {
  const [w, h] = c.size, s = c.width / w;
  for (let i = 0; i < n; i++) { const u = i / n, a = bend(u), b = bend((i + 1) / n), x = -w / 2 + u * w; g.save(); g.transform(1, (b - a) / (w / n), 0, 1, x, a); g.drawImage(c, u * w * s, 0, w / n * s, h * s, 0, -h / 2, w / n + 0.8, h); g.restore(); }
}

export const shape = (x, d) => { x.beginPath(); for (let i = 0; i < d.length;) { if (i === 0) { x.moveTo(d[0], d[1]); i = 2; } else { x.bezierCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); i += 6; } } x.closePath(); };
export const oval = (x, cx, cy, a, b, turn = 0) => { x.beginPath(); x.ellipse(cx, cy, Math.abs(a), Math.abs(b), turn, 0, TAU); };
export function ramp(x, y0, y1, stops) { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }

// A body: `path` draws the contour; from the back to the belly; inside(x) adds marks; then light and shade.
export function skin(x, path, y0, y1, top, mid, low, inside) {
  x.save(); path(x); x.clip();
  x.fillStyle = ramp(x, y0, y1, [[0, css(top)], [0.38, css(mid)], [0.74, css(low)], [1, css(low)]]); x.fillRect(-200, -200, 400, 400);
  inside?.(x);
  const h = y1 - y0; x.fillStyle = ramp(x, y0 + h * 0.08, y0 + h * 0.52, [[0, "rgba(255,255,255,0)"], [0.45, "rgba(255,255,255,.24)"], [1, "rgba(255,255,255,0)"]]); x.fillRect(-200, -200, 400, 400);
  x.fillStyle = ramp(x, y0 + h * 0.62, y1, [[0, "rgba(10,18,30,0)"], [1, "rgba(10,18,30,.36)"]]); x.fillRect(-200, -200, 400, 400);
  path(x); x.strokeStyle = "rgba(12,14,22,.20)"; x.lineWidth = 5; x.stroke(); x.restore();
}
export function scales(x, x0, x1, y0, y1, r = 4.2, a = 0.2) {
  x.lineWidth = 0.9;
  for (let i = 0, px = x0; px < x1; px += r * 1.67, i++) for (let y = y0 + i % 2 * r * 0.76; y < y1; y += r * 1.52) { x.strokeStyle = `rgba(20,14,8,${a})`; x.beginPath(); x.arc(px, y, r, -1.2, 1.2); x.stroke(); x.strokeStyle = `rgba(255,255,255,${a * 0.8})`; x.beginPath(); x.arc(px - 1, y - 0.6, r * 0.95, -1.1, 0.4); x.stroke(); }
}
// Short hairs or the edges of feathers, combed to the tail; call it inside a clip.
export function fur(x, seed, x0, x1, y0, y1, n = 900, len = 11, fall = 0.35, a = 0.2) {
  const r = chance(seed); x.lineCap = "round";
  for (let k = 0; k < n; k++) { const px = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), t = Math.PI - fall + (r() - 0.5) * 0.6, l = len * (0.6 + r() * 0.7); x.strokeStyle = r() < 0.5 ? `rgba(20,12,8,${a})` : `rgba(255,248,232,${a})`; x.lineWidth = 0.8 + r() * 0.9; x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px + cos(t) * l * 0.5, y + sin(t) * l * 0.3, px + cos(t) * l, y + sin(t) * l); x.stroke(); }
}
export function spots(x, seed, n, box, r0, r1, color) { const r = chance(seed); x.fillStyle = color; for (let k = 0; k < n; k++) { oval(x, box[0] + r() * box[2], box[1] + r() * box[3], r0 + r() * (r1 - r0), (r0 + r() * (r1 - r0)) * 0.8, r() * 3); x.fill(); } }
export function ball(x, cx, cy, a, b, c, turn = 0, gloss = 0.35) {
  x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(a, b);
  const k = cos(turn), s = sin(turn), hx = -0.35 * k - 0.5 * s, hy = 0.35 * s - 0.5 * k, g = x.createRadialGradient(hx, hy, 0.05, 0, 0, 1.03);
  g.addColorStop(0, css(pale(c, gloss + 0.12))); g.addColorStop(0.42, css(c)); g.addColorStop(1, css(dark(c, 0.58)));
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
}
export function eye(x, cx, cy, r, iris = "#d9b65a") {
  oval(x, cx, cy, r, r); x.fillStyle = css(iris); x.fill(); x.lineWidth = r * 0.18; x.strokeStyle = "rgba(16,8,5,.75)"; x.stroke();
  oval(x, cx + r * 0.08, cy, r * 0.66, r * 0.66); x.fillStyle = "#07090a"; x.fill(); oval(x, cx + r * 0.28, cy - r * 0.3, r * 0.21, r * 0.21); x.fillStyle = "#fff"; x.fill(); oval(x, cx - r * 0.2, cy + r * 0.3, r * 0.12, r * 0.1); x.fillStyle = "rgba(255,255,255,.45)"; x.fill();
}
// A fin or wing of skin: a contour from its root, translucent, with rays out of the root.
export function fin(x, d, color, a = 0.62, rays = 26) {
  x.save(); x.beginPath(); x.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 4) x.quadraticCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3]); x.closePath();
  x.fillStyle = css(color, a); x.fill(); x.clip(); x.lineWidth = 1;
  for (let k = 0; k < rays * 2; k++) { const t = k / rays / 2 * TAU; x.strokeStyle = k % 2 ? "rgba(255,255,255,.16)" : "rgba(40,25,10,.24)"; x.beginPath(); x.moveTo(d[0], d[1]); x.lineTo(d[0] + cos(t) * 160, d[1] + sin(t) * 160); x.stroke(); }
  x.restore();
}
export function limb(g, d, w, c, end = 0.55) {      // joints x,y,x,y..., thinner at each one, lit from above
  g.lineCap = g.lineJoin = "round"; const n = d.length / 2 - 1;
  for (const [f, s, o] of [[0.5, 1, 0], [0.12, 0.62, -0.14], [-0.28, 0.24, -0.24]]) for (let k = 0; k < n; k++) { const v = w * (1 - (1 - end) * k / Math.max(1, n - 1 || 1)); g.strokeStyle = css(f >= 0 ? dark(c, f) : pale(c, -f)); g.lineWidth = v * s; g.beginPath(); g.moveTo(d[k * 2] + v * o * 0.6, d[k * 2 + 1] + v * o); g.lineTo(d[k * 2 + 2] + v * o * 0.6, d[k * 2 + 3] + v * o); g.stroke(); }
}
export function hairline(g, d, w, color) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(d[0], d[1]); if (d.length === 4) g.lineTo(d[2], d[3]); else g.quadraticCurveTo(d[2], d[3], d[4], d[5]); g.stroke(); }
// A soft tube of n rings along at(u) = [x, y]; wide(u) its half width, paint(u) its colour.
export function tube(g, n, at, wide, paint, rings = 0.12) { for (let k = 0; k <= n; k++) { const u = k / n, [x, y] = at(u), r = wide(u); ball(g, x, y, r, r, k % 2 && rings ? dark(paint(u), rings) : paint(u), 0, 0.2); } }
// A colour under a light of overlay.js, as the ground and the trees have it in the shader: every channel takes its own
// part, so the moon turns it blue and a torch warm. In the shade it goes to blue under the sky, to black in a cave.
const part = v => v >= 1 ? 1 : v <= 0 ? 0 : v + 0.9 * v * v * (1 - v);
export const litBy = (l, c, deep = [14, 34, 58]) => { const all = part((l[0] + l[1] + l[2]) / 3), far = l[3] ?? 1; return rgb(c).map((v, k) => { const w = (all * 0.35 + part(l[k]) * 0.65) * far; return v * w + deep[k] * far * (1 - w) * 0.8; }); };
