// The sun of the morning takes the foes of "Sobreviver": they smoke, sag, run down and leave a pool that dries.
import { css, dark, pale, blend, rgb, oval, chance, mk } from "./paint.js";
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), part = (m, a, b) => { const u = clamp((m - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
let a = null, b = null;
export const MELTS = 4.2;      // seconds, as MELT in foes.lych

// paint draws the foe as it stands, feet at 0,0; m goes from 0 to 1.
export function melt(g, kind, q, m, paint) {
  const w = kind.w, h = kind.h, W = w * 2.6 + 8, H = h * 1.35 + 4, T = g.getTransform(), S = clamp(Math.hypot(T.a, T.b), 4, 18), X = Math.ceil(W * S), Y = Math.ceil(H * S), foot = (H - 2) * S, c = rgb(kind.tint), goo = blend(c, [74, 48, 34], 0.42);
  a ||= mk(8, 8); b ||= mk(8, 8); for (const k of [a, b]) if (k.width < X || k.height < Y) { k.width = Math.max(k.width, X); k.height = Math.max(k.height, Y); }
  const A = a.getContext("2d"), B = b.getContext("2d"), clean = q_ => { q_.setTransform(1, 0, 0, 1, 0, 0); q_.globalCompositeOperation = "source-over"; q_.globalAlpha = 1; q_.clearRect(0, 0, X, Y); };
  const sag = part(m, 0.16, 0.82), run = part(m, 0.10, 0.7), pool = part(m, 0.22, 0.75), dry = part(m, 0.84, 1), shake = Math.sin(q.t * 31) * 0.12 * (1 - sag) * part(m, 0, 0.1), r = chance(q.seed + 3);
  // the pool under it
  if (pool > 0.02 && dry < 1) {
    const R = w * (0.3 + 0.42 * pool); g.save(); g.globalAlpha *= 1 - dry; g.fillStyle = css(dark(goo, 0.45)); g.beginPath(); for (let k = 0; k <= 22; k++) { const u = k / 22 * TAU, f = R * (1 + 0.10 * Math.sin(u * 3 + q.seed) + 0.06 * Math.sin(u * 5 + q.t * 0.8)); g.lineTo(Math.cos(u) * f, 0.15 + Math.sin(u) * (0.42 + pool * 0.35)); } g.fill();
    g.fillStyle = css(goo); oval(g, 0, 0.02, R * 0.86, 0.34 + pool * 0.22); g.fill(); g.fillStyle = css(pale(goo, 0.45), 0.65); oval(g, R * 0.28, -0.12, R * 0.34, 0.10); g.fill();
    for (let k = 0; k < 5; k++) { const u = (q.t * (0.7 + r() * 0.5) + r()) % 1, s = 0.16 + r() * 0.24; g.strokeStyle = css(pale(goo, 0.5), 0.8 * (1 - u)); g.lineWidth = 0.09; oval(g, (r() - 0.5) * R * 1.4, -0.05, s * (0.4 + u), s * (0.4 + u) * 0.7); g.stroke(); } g.restore();
  }
  const body = 1 - part(m, 0.74, 0.9);
  if (body > 0) {
    clean(A); A.setTransform(S, 0, 0, S, X / 2, foot); A.save(); paint(A); A.restore();
    // It sinks into itself, narrow above, wide below.
    clean(B); const row = Math.max(1, Math.round(S / 5)), tall = 1 - 0.86 * sag;
    for (let y = 0; y < foot; y += row) { const u = (foot - y) / S / h, up = u * (tall + 0.10 * sag * Math.min(1, u)), wide = 1 + sag * (0.95 * (1 - Math.min(1, u)) ** 2 - 0.10), sway = (Math.sin(u * 7 + q.t * 2.6 + q.seed) * 0.32 * run + shake) * S * Math.min(1, u * 2), high = Math.max(1, row * tall + 1); B.drawImage(a, 0, y, X, row, X / 2 - X / 2 * wide + sway, foot - up * h * S, X * wide, high); }
    // It runs down in strands.
    clean(A); const col = Math.max(1, Math.round(S / 4)); for (let x = 0; x < X; x += col) { const v = x / S, d = (0.5 + 0.5 * Math.sin(v * 2.9 + q.seed)) * (0.5 + 0.5 * Math.sin(v * 1.3 + q.seed * 2)), down = d * run * h * 0.20 * (1 - sag * 0.6) * S; A.drawImage(b, x, 0, col, foot, x, down * 0.35, col, foot + down * 0.65); }
    A.clearRect(0, foot + 0.35 * S, X, Y); A.globalCompositeOperation = "source-atop";
    const l = A.createLinearGradient(0, foot - h * S * tall, 0, foot); l.addColorStop(0, css(pale(goo, 0.12), 0.35 * run + 0.35 * sag)); l.addColorStop(1, css(goo, 0.55 * run + 0.4 * sag)); A.fillStyle = l; A.fillRect(0, 0, X, Y);
    const hot = Math.sin(Math.min(1, m / 0.6) * Math.PI) * 0.42; if (hot > 0) { const s = A.createLinearGradient(0, foot - h * S * tall * 1.05, 0, foot - h * S * tall * 0.35); s.addColorStop(0, `rgba(255,176,84,${hot})`); s.addColorStop(1, "rgba(255,120,40,0)"); A.fillStyle = s; A.fillRect(0, 0, X, Y); }
    A.globalCompositeOperation = "source-over"; g.save(); g.globalAlpha *= body; g.drawImage(a, 0, 0, X, Y, -W / 2, -(H - 2), X / S, Y / S); g.restore();
    for (let k = 0; k < 7; k++) { const x = (r() - 0.5) * w * 0.95, from = h * (0.25 + r() * 0.5) * tall, u = (q.t * (0.8 + r() * 0.6) + r()) % 1, s = 0.16 + r() * 0.14; if (run < 0.15) continue; g.fillStyle = css(pale(goo, 0.15), run * body); oval(g, x, -from * (1 - u * u), s, s * (1.3 + u)); g.fill(); }
  }
  // thin smoke, most while the sun first finds it
  const smoke = part(m, 0, 0.12) * (1 - part(m, 0.6, 0.98)); for (let k = 0; k < 9 && smoke > 0; k++) { const u = (q.t * (0.32 + r() * 0.2) + r()) % 1, x = (r() - 0.5) * w * 0.9 + Math.sin(q.t * 1.3 + k * 2) * u * 1.1, y = -h * (1 - 0.8 * sag) * (0.35 + r() * 0.6) - u * h * 0.62, s = 0.6 + u * 1.9; g.globalAlpha = 1; const f = g.createRadialGradient(x, y, 0, x, y, s), t = smoke * 0.34 * Math.sin(u * Math.PI); f.addColorStop(0, `rgba(226,220,206,${t})`); f.addColorStop(1, "rgba(226,220,206,0)"); g.fillStyle = f; g.fillRect(x - s, y - s, s * 2, s * 2); }
}
