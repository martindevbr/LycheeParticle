// Fire for all that burns in "Sobreviver". It is worked out once, dot by dot, as a film that runs in a ring: heat that
// rises through turbulent air, coloured by how hot it is. Who paints only sets the film where the fire stands.
import { mk, css, dark, pale, blend } from "./paint.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2, chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const gale = { v: 0 };      // how hard air drives it to a side, set by who paints
// Slow and uneven, never more than a tenth: how bright the light of a fire is now.
export const flicker = t => 1 + 0.045 * Math.sin(t * 5.1) + 0.03 * Math.sin(t * 11.7 + 1.3) + 0.02 * Math.sin(t * 23.1 + 4);

// Noise on a grid that closes upwards, so that a film whose air has risen by whole rounds ends as it began.
const R = 64, dice = new Float32Array(R * R); { let q = 7; for (let k = 0; k < dice.length; k++) { q = (q * 16807) % 2147483647; dice[k] = q / 2147483647; } }
function air(x, y, round) { const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); const a = i & 63, b = (i + 1) & 63, c = (((j % round) + round) % round) * R, d = ((((j + 1) % round) + round) % round) * R; return (dice[c + a] * (1 - x) + dice[c + b] * x) * (1 - y) + (dice[d + a] * (1 - x) + dice[d + b] * x) * y; }

// The colour of heat: dark red, orange, yellow, nearly white; straight colour and how much it covers.
const RAMP = [[0, 96, 14, 4], [0.16, 176, 34, 6], [0.34, 236, 82, 12], [0.55, 255, 146, 28], [0.76, 255, 208, 88], [1, 255, 246, 206]];
function heatOf(v, out, k) { let n = 0; while (n < RAMP.length - 2 && v > RAMP[n + 1][0]) n++; const a = RAMP[n], b = RAMP[n + 1], f = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); for (let c = 0; c < 3; c++) out[k + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f; }

const FRAMES = 40, PACE = 22, COLS = 8;
// tongue: one flame, as of a torch. bed: the fire over logs, some tongues that come, join and tear off.
const FILMS = { tongue: { w: 72, h: 108, wide: 1.5, high: 1.12, done: 0 }, bed: { w: 144, h: 112, wide: 1.5, high: 1.12, done: 0 } };
function expose(name) {
  const f = FILMS[name], { w, h } = f; f.c ||= mk(w * COLS, h * Math.ceil(FRAMES / COLS)); const g = f.c.getContext("2d"), pic = g.createImageData(w, h), d = pic.data, n = f.done, p = n / FRAMES, bed = name === "bed";
  for (let py = 0; py < h; py++) {
    const v = (1 - (py + 0.5) / h) * f.high;      // 0 at the foot, 1 at the tip
    for (let px = 0; px < w; px++) {
      const u = ((px + 0.5) / w * 2 - 1) * f.wide, k = (py * w + px) * 4;
      const drift = (air(u * 1.1 + 9, v * 1.6 - p * 4 + 40, 4) - 0.5) * (0.15 + v * (bed ? 0.6 : 0.95)), x = u + drift;
      const big = air(x * 1.9 + 3, v * 2.1 - p * 6 + 60, 6), mid = air(x * 4.1 + 17, v * 4.2 - p * 14 + 60, 14), fine = air(x * 8.6 + 31, v * 8 - p * 30 + 60, 30), rough = big * 0.5 + mid * 0.32 + fine * 0.18 - 0.5;
      let heat;
      if (bed) {
        const lift = 0.34 + 0.72 * soft(0.25, 0.8, air(u * 2.1 + 5, -p * 3 + 30, 3)) * (1 - 0.45 * u * u), y = v / lift, side = 1 - Math.abs(x) / (1.02 - 0.42 * Math.min(1, v));
        heat = Math.min(side * 2.2, 1) * Math.max(0.05, 1.12 - y * 0.92) - Math.max(0, y - 1.15) * 1.6 + rough * (0.55 + 1.5 * Math.min(1, y));
      } else { const wide = 0.62 * Math.sqrt(clamp(v / 0.16 + 0.18, 0, 1)) * Math.pow(clamp(1 - v, 0, 1), 0.62) + 0.02; heat = (1 - Math.abs(x) / wide) * 0.95 + 0.16 - v * 0.42 + rough * (0.35 + 1.5 * v); }
      heat -= soft(0.52, 0.96, Math.abs(u) / f.wide) * 1.5; heat *= 1 - soft(0.86, 1.08, v); const a = soft(0.05, 0.34, heat); if (a <= 0) continue;
      heatOf(clamp(heat * 1.12 - v * 0.16, 0, 1), d, k); d[k + 3] = 255 * a * (0.72 + 0.28 * soft(0.2, 0.7, heat)) * soft(-0.01, 0.07, v);
    }
  }
  g.putImageData(pic, n % COLS * w, Math.floor(n / COLS) * h); f.done++;
}
// Some frames a call while it is new, so that nothing stops for it.
function film(name) { const f = FILMS[name]; for (let k = 0; k < 3 && f.done < FRAMES; k++) expose(name); return f; }
function show(g, name, x, y, w, h, t) {
  const f = film(name), at = ((t * PACE) % f.done + f.done) % f.done, n = Math.floor(at), W = w * 1.5, a = g.globalAlpha, bend = clamp(gale.v, -1.6, 1.6);
  g.save(); g.translate(x, y); g.transform(1, 0, -bend * 0.8, 1 - 0.45 * Math.min(1, Math.abs(bend)), 0, 0); g.imageSmoothingEnabled = true;
  for (const [k, part] of [[n, 1], [(n + 1) % f.done, at - n]]) { g.globalAlpha = a * part; g.drawImage(f.c, k % COLS * f.w + 0.5, Math.floor(k / COLS) * f.h + 0.5, f.w - 1, f.h - 1, -W / 2, -h, W, h); }
  g.restore();
}
// One flame that stands on x, y.
export const flame = (g, x, y, w, h, t) => show(g, "tongue", x, y + h * 0.06, w * 1.5, h * 1.32, t);
// The fire over a bed of wood or coal, w wide at its foot.
export const blaze = (g, x, y, w, h, t) => show(g, "bed", x, y, w * 1.2, h, t * 0.92);

// Sparks: each has its own way, they cool from yellow to dark red and go out.
export function sparks(g, x, y, wide, high, n, t) {
  for (let k = 0; k < n; k++) { const own = k * 0.618 + Math.floor(t * 0.55 + k * 0.37), q = (t * 0.55 + k * 0.37) % 1, r = s => chance(own * 7.3 + k, s); if (r(1) < 0.25) continue; const X = x + (r(2) - 0.5) * wide + Math.sin(q * 7 + r(3) * 6) * 0.5 * q * wide * 0.35 + clamp(gale.v, -1.6, 1.6) * q * high * 0.7, Y = y - high * (0.12 + q * (0.5 + 0.6 * r(4))), s = 0.13 * (1 - q * 0.6), c = q < 0.4 ? blend([255, 226, 130], [255, 140, 40], q / 0.4) : blend([255, 140, 40], [120, 24, 8], (q - 0.4) / 0.6); g.fillStyle = css(c, Math.min(1, (1 - q) * 1.8)); g.beginPath(); g.ellipse(X, Y, s * 0.8, s * 1.5, 0, 0, TAU); g.fill(); }
}
// Thin smoke that leaves the tips, spreads and is gone.
export function smoke(g, x, y, wide, high, t, a = 0.16) {
  for (let k = 0; k < 6; k++) { const q = (t * 0.16 + k / 6) % 1, X = x + Math.sin(t * 0.7 + k * 2.1 + q * 4) * wide * 0.25 * q + clamp(gale.v, -1.6, 1.6) * q * high * 0.6, Y = y - q * high, r = wide * (0.22 + q * 0.55), f = g.createRadialGradient(X, Y, 0, X, Y, r), v = a * Math.sin(Math.min(1, q * 1.4) * Math.PI) ; if (v <= 0) continue; f.addColorStop(0, `rgba(86,82,80,${v})`); f.addColorStop(1, "rgba(86,82,80,0)"); g.fillStyle = f; g.fillRect(X - r, Y - r, r * 2, r * 2); }
}
// Lumps of coal on the ground from x over w: dark crust, the glow lives in the cracks between them and wanders.
export function coals(g, x, y, w, size, t, seed = 1) {
  const n = Math.max(3, Math.round(w / size / 0.62)); for (let row = 0; row < 2; row++) for (let k = 0; k < n; k++) {
    const r = s => chance(seed * 31 + row * 57 + k, s), X = x + (k + 0.5 + (r(1) - 0.5) * 0.5 + row * 0.3) / n * w * (1 - row * 0.12), Y = y - size * (0.36 + (1 - row) * 0.42 * r(5)), s = size * (0.42 + 0.3 * r(2)), hot = clamp(0.62 + 0.38 * Math.sin(t * (0.9 + r(3)) + r(4) * 6), 0, 1);
    g.beginPath(); for (let q = 0; q < 7; q++) { const a = q / 7 * TAU, l = s * (0.8 + 0.4 * r(8 + q)); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l * 0.74); } g.closePath();
    const f = g.createRadialGradient(X, Y - s * 0.3, s * 0.1, X, Y, s * 1.05); f.addColorStop(0, css(blend([44, 26, 22], [150, 44, 14], hot * 0.6))); f.addColorStop(0.62, css(blend([96, 22, 8], [236, 84, 16], hot))); f.addColorStop(1, css(blend([190, 56, 10], [255, 190, 84], hot))); g.fillStyle = f; g.fill();
  }
}
// A log that burns: bark burnt black, embers along its lower side and at the cut end.
export function log(g, x0, y0, x1, y1, thick, t, seed = 1) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), glow = 0.6 + 0.3 * Math.sin(t * 1.7 + seed * 2); g.save(); g.translate(x0, y0); g.rotate(a); const f = g.createLinearGradient(0, -thick / 2, 0, thick / 2); f.addColorStop(0, "#3a2a22"); f.addColorStop(0.4, "#1c1412"); f.addColorStop(0.78, css(blend([60, 18, 8], [170, 50, 12], glow))); f.addColorStop(1, css(blend([150, 40, 8], [255, 142, 44], glow))); g.fillStyle = f; g.beginPath(); g.roundRect(0, -thick / 2, L, thick, thick * 0.4); g.fill();
  g.strokeStyle = css([255, 122, 34], 0.55 * glow); g.lineWidth = thick * 0.07; for (let k = 1; k < L / thick * 1.4; k++) { const X = k * thick * 0.7 + (chance(seed, k) - 0.5) * thick * 0.4; if (X > L - thick * 0.4) break; g.beginPath(); g.moveTo(X, -thick * 0.3); g.lineTo(X + thick * 0.12, 0); g.lineTo(X - thick * 0.08, thick * 0.35); g.stroke(); }
  g.fillStyle = css(pale(blend([120, 40, 14], [240, 120, 40], glow), 0.1)); g.beginPath(); g.ellipse(L - thick * 0.12, 0, thick * 0.2, thick * 0.42, 0, 0, TAU); g.fill(); g.strokeStyle = css(dark([90, 40, 20], 0.4)); g.stroke(); g.restore();
}
