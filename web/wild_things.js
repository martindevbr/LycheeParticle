// What stands and flies in the world of "Sobreviver": furniture, drops, shots, the marks of mining and building.
// Sizes are cells; 0,0 is the lower left corner and up is negative.
import { css, dark, pale, blend, chance, ball, oval, mk } from "./paint.js";
import { S } from "./state.js";
import { iconOf, itemOf, flame, halo } from "./wild_items.js";

export const SIZES = { tocha: [2, 7], lampiao: [4, 7], bancada: [12, 7], fornalha: [11, 11], bigorna: [9, 6], caldeirao: [9, 8], bau: [9, 7], bau_ouro: [9, 7], porta: [4, 13], cama: [17, 7], placa: [8, 8], altar: [16, 9], corda: [2, 8] };
const OAK = [148, 104, 64], IRON = [96, 102, 112], TAU = Math.PI * 2;
const fall = (g, x, y0, y1, c, a = 0.25, b = 0.4) => { const l = g.createLinearGradient(x, y0, x, y1); l.addColorStop(0, css(pale(c, a))); l.addColorStop(0.35, css(c)); l.addColorStop(1, css(dark(c, b))); return l; };
const box = (g, x, y, w, h, r, c, a, b) => { g.fillStyle = fall(g, x, y, y + h, c, a, b); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, d, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); for (let k = 0; k < d.length; k += 2) g.lineTo(d[k], d[k + 1]); g.stroke(); };
function plank(g, x, y, w, h, c, seed, along = true) {
  box(g, x, y, w, h, 0.18, c); const r = chance(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let k = 0; k < 5; k++) { g.strokeStyle = css(dark(c, 0.5), 0.22 + r() * 0.2); g.lineWidth = 0.07; g.beginPath(); if (along) { const v = y + r() * h; g.moveTo(x, v); g.bezierCurveTo(x + w * 0.3, v + r() * 0.4 - 0.2, x + w * 0.7, v - r() * 0.4 + 0.2, x + w, v); } else { const v = x + r() * w; g.moveTo(v, y); g.bezierCurveTo(v + r() * 0.4 - 0.2, y + h * 0.3, v - r() * 0.4 + 0.2, y + h * 0.7, v, y + h); } g.stroke(); }
  g.restore(); g.fillStyle = "rgba(255,240,210,.22)"; g.fillRect(x + 0.1, y + 0.05, w - 0.2, 0.13); g.fillStyle = "rgba(20,10,4,.3)"; g.fillRect(x + 0.1, y + h - 0.16, w - 0.2, 0.16);
}
const nail = (g, x, y, r = 0.17, c = [170, 176, 184]) => ball(g, x, y, r, r, c, 0, 0.5);
const stones = (g, x, y, w, h, c, seed, rows) => { const r = chance(seed), H = h / rows; g.fillStyle = css(dark(c, 0.55)); g.fillRect(x, y, w, h); for (let j = 0; j < rows; j++) for (let u = j % 2 ? -0.9 : 0; u < w;) { const W = 1.7 + r() * 1.3, a = Math.max(0, u), b = Math.min(w, u + W); if (b - a > 0.4) box(g, x + a + 0.07, y + j * H + 0.07, b - a - 0.14, H - 0.14, 0.28, blend(c, r() < 0.5 ? [150, 140, 120] : [70, 76, 90], r() * 0.35), 0.28, 0.32); u += W; } };

const BODY = {
  tocha(g, w) { const x = w / 2; g.save(); g.translate(x, 0); box(g, -0.42, -4.9, 0.84, 4.9, 0.3, OAK, 0.2, 0.5); g.fillStyle = "rgba(20,10,4,.3)"; g.fillRect(0.1, -4.8, 0.32, 4.7); box(g, -0.68, -5.3, 1.36, 1.25, 0.35, [70, 52, 40]); line(g, [-0.62, -4.3, 0.62, -4.55], 0.16, "#b8a07a"); line(g, [-0.62, -4.75, 0.62, -5], 0.16, "#b8a07a"); g.restore(); },
  lampiao(g, w) { const x = w / 2, c = [176, 140, 72]; g.strokeStyle = css(dark(c, 0.3)); g.lineWidth = 0.26; g.beginPath(); g.arc(x, -6, 1.05, Math.PI, TAU); g.stroke(); box(g, x - 1.35, -5.95, 2.7, 0.8, 0.35, c); g.fillStyle = "rgba(255,226,150,.28)"; g.beginPath(); g.roundRect(x - 1.25, -5.2, 2.5, 3.9, 0.7); g.fill(); g.strokeStyle = "rgba(255,248,226,.6)"; g.lineWidth = 0.12; g.stroke(); line(g, [x - 1.25, -5.1, x - 1.25, -1.3], 0.24, css(dark(c, 0.25))); line(g, [x + 1.25, -5.1, x + 1.25, -1.3], 0.24, css(dark(c, 0.4))); box(g, x - 1.65, -1.4, 3.3, 1.4, 0.4, c); },
  bancada(g, w) {
    for (const x of [1, w - 2.3]) plank(g, x, -5.2, 1.3, 5.2, dark(OAK, 0.18), x, false); line(g, [2.2, -0.9, w - 2.2, -4.6], 0.5, css(dark(OAK, 0.42))); line(g, [2.2, -4.6, w - 2.2, -0.9], 0.5, css(dark(OAK, 0.32))); plank(g, 1.6, -2.1, w - 3.2, 0.7, dark(OAK, 0.2), 4); plank(g, 0, -6.1, w, 1.3, pale(OAK, 0.08), 2);
    g.fillStyle = "rgba(10,8,6,.3)"; g.fillRect(1, -4.82, w - 2, 0.4); box(g, 1.3, -6.75, 2.2, 0.7, 0.12, IRON, 0.5); line(g, [2.4, -6.7, 2.4, -7.2], 0.3, css(IRON)); line(g, [1.5, -7.1, 3.3, -7.1], 0.22, css(pale(IRON, 0.4)));      // a vice, a saw, a hammer and shavings
    g.fillStyle = css([198, 206, 214]); g.beginPath(); g.moveTo(5, -6.15); g.lineTo(9, -6.6); g.lineTo(9.1, -7); g.lineTo(5.1, -6.35); g.fill(); box(g, 8.9, -7.3, 1.5, 1, 0.35, [122, 66, 40]); line(g, [10.7, -6.3, 11.6, -6.3], 0.3, css(pale(OAK, 0.4)));
  },
  fornalha(g, w, h) {
    stones(g, 0.4, -h + 2.4, w - 0.8, h - 2.4, [126, 122, 118], 11, 6); g.fillStyle = css(dark([126, 122, 118], 0.3)); stones(g, 3, -h, w - 6, 2.5, [104, 100, 98], 5, 2); box(g, 0, -h + 2, w, 0.95, 0.3, [142, 138, 134]);
    g.fillStyle = "#120b09"; g.beginPath(); g.moveTo(2.4, -0.7); g.lineTo(2.4, -3.9); g.bezierCurveTo(2.4, -7.2, w - 2.4, -7.2, w - 2.4, -3.9); g.lineTo(w - 2.4, -0.7); g.fill(); g.strokeStyle = css([92, 88, 86]); g.lineWidth = 0.7; g.beginPath(); g.moveTo(2.2, -0.9); g.lineTo(2.2, -3.9); g.bezierCurveTo(2.2, -7.5, w - 2.2, -7.5, w - 2.2, -3.9); g.lineTo(w - 2.2, -0.9); g.stroke(); box(g, 0, -0.9, w, 0.9, 0.2, [112, 108, 106]);
  },
  bigorna(g) { const c = IRON; box(g, 1.6, -2.2, 6, 2.2, 0.3, [112, 78, 50]); line(g, [2, -1.7, 7.2, -1.7], 0.22, css(IRON)); g.fillStyle = fall(g, 0, -6, -2, c, 0.55, 0.45); g.beginPath(); g.moveTo(0, -5.6); g.quadraticCurveTo(1.7, -4.4, 3, -4.3); g.quadraticCurveTo(3.6, -3.3, 2.5, -2.2); g.lineTo(7, -2.2); g.quadraticCurveTo(5.8, -3.3, 6.4, -4.2); g.lineTo(8.8, -4.4); g.lineTo(8.8, -6); g.lineTo(2.2, -6); g.quadraticCurveTo(1.2, -5.8, 0, -5.6); g.fill(); line(g, [2.3, -5.9, 8.7, -5.9], 0.18, css(pale(c, 0.8))); },
  caldeirao(g, w) { const c = [66, 70, 80], x = w / 2; for (const s of [-1, 1]) line(g, [x + s * 2.6, -1.6, x + s * 3.2, -0.1], 0.6, css(dark(c, 0.3))); line(g, [x - 2, -0.35, x + 2.2, -0.5], 0.7, "#5b3b24"); line(g, [x - 2.2, -0.6, x + 1.8, -0.3], 0.6, "#70492c"); g.fillStyle = fall(g, 0, -6.6, -1, c, 0.25, 0.6); g.beginPath(); g.moveTo(x - 3.9, -6.5); g.bezierCurveTo(x - 5.2, -2.6, x - 3, -1, x, -1); g.bezierCurveTo(x + 3, -1, x + 5.2, -2.6, x + 3.9, -6.5); g.fill(); g.fillStyle = "rgba(255,255,255,.14)"; oval(g, x - 2.4, -4, 0.6, 1.5, 0.3); g.fill(); g.fillStyle = css(dark(c, 0.6)); oval(g, x, -6.5, 4.1, 0.95); g.fill(); g.strokeStyle = css(pale(c, 0.35)); g.lineWidth = 0.35; g.stroke(); g.fillStyle = "#6f9a4c"; oval(g, x, -6.4, 3.4, 0.6); g.fill(); g.fillStyle = "rgba(230,255,190,.5)"; oval(g, x - 1, -6.5, 0.5, 0.2); g.fill(); },
  bau(g, w, h, o) { chest(g, w, h, OAK, IRON, o); }, bau_ouro(g, w, h, o) { chest(g, w, h, [96, 48, 44], [226, 178, 72], o); },
  porta(g, w, h, o) {      // from the side: shut, one sees its edge between the posts; open, it has swung round and shows its face
    const c = [122, 78, 48];
    if (o.open) {
      for (let k = 0; k < 3; k++) plank(g, k * w / 3, -h, w / 3, h, blend(c, [60, 36, 20], k * 0.12), 20 + k, false); for (const y of [-h + 1.5, -2.4]) { box(g, 0, y, w, 0.8, 0.15, IRON, 0.35); nail(g, 0.7, y + 0.4); nail(g, w - 0.7, y + 0.4); } g.strokeStyle = css(dark(c, 0.6), 0.8); g.lineWidth = 0.18; g.strokeRect(0.09, -h + 0.09, w - 0.18, h - 0.18); g.strokeStyle = "#d8ac50"; g.lineWidth = 0.28; g.beginPath(); g.arc(w - 0.95, -h * 0.47, 0.45, 0, TAU); g.stroke(); return;
    }
    const x = w / 2 - 0.8; box(g, x - 0.5, -h, 2.6, 0.7, 0.12, dark(c, 0.3)); plank(g, x, -h + 0.5, 1.6, h - 0.5, c, 21, false); for (const y of [-h + 1.7, -2.6]) { box(g, x - 0.18, y, 1.96, 0.85, 0.15, IRON, 0.35); nail(g, x + 0.8, y + 0.42); }
    for (const s of [-1, 1]) { line(g, [w / 2 + s * 0.8, -h * 0.47, w / 2 + s * 1.35, -h * 0.47], 0.24, "#a8823a"); nail(g, w / 2 + s * 1.45, -h * 0.47, 0.3, [226, 178, 72]); } g.strokeStyle = css(dark(c, 0.6), 0.8); g.lineWidth = 0.16; g.strokeRect(x + 0.08, -h + 0.58, 1.44, h - 0.66);
  },
  cama(g, w) {
    const c = [120, 80, 52]; plank(g, 0, -7, 1.2, 7, c, 3, false); plank(g, w - 1.1, -4.6, 1.1, 4.6, c, 5, false); plank(g, 0.8, -2.3, w - 1.6, 1.2, c, 6); box(g, 1.1, -3.9, w - 2.2, 1.8, 0.5, [232, 226, 214], 0.3, 0.2);
    g.fillStyle = fall(g, 0, -5, -1.4, [196, 72, 86], 0.25, 0.4); g.beginPath(); g.moveTo(5.8, -4.3); g.bezierCurveTo(8, -5.1, 13, -4.8, w - 1.1, -4.1); g.lineTo(w - 1.1, -1.9); g.quadraticCurveTo(11, -1.3, 5.9, -1.9); g.fill(); g.fillStyle = "#f3e2dc"; g.beginPath(); g.moveTo(5.7, -4.35); g.lineTo(7, -4.65); g.lineTo(7, -1.72); g.lineTo(5.8, -1.85); g.fill(); g.strokeStyle = "rgba(90,16,30,.35)"; g.lineWidth = 0.16; for (const x of [9, 11.5, 14]) { g.beginPath(); g.moveTo(x, -4.6); g.quadraticCurveTo(x + 0.7, -3, x + 0.1, -1.8); g.stroke(); }
    g.fillStyle = fall(g, 0, -5.4, -3.6, [246, 242, 234], 0.3, 0.2); g.beginPath(); g.moveTo(1.4, -3.8); g.bezierCurveTo(1.1, -5.6, 2, -5.4, 3.4, -5.35); g.bezierCurveTo(5.3, -5.4, 5.6, -5, 5.3, -3.9); g.fill();
  },
  placa(g, w, h) { box(g, w / 2 - 0.5, -4, 1, 4, 0.1, dark(OAK, 0.2)); plank(g, 0, -h, w, 2.4, OAK, 6); plank(g, 0.15, -h + 2.4, w - 0.4, 2.3, dark(OAK, 0.08), 9); for (const [x, y] of [[0.6, -h + 0.7], [w - 0.6, -h + 0.7], [0.7, -h + 4], [w - 0.8, -h + 4]]) nail(g, x, y, 0.15); for (const [y, a, b] of [[-h + 1.3, 1.4, 6.6], [-h + 2.9, 1.4, 5.8], [-h + 3.8, 1.4, 4.4]]) line(g, [a, y, b, y], 0.24, "rgba(44,24,12,.6)"); },
  altar(g, w, h) { const c = [100, 92, 124]; stones(g, 2, -h + 2.2, w - 4, h - 3.4, c, 7, 3); box(g, 0.8, -1.4, w - 1.6, 1.4, 0.25, c, 0.3, 0.45); box(g, 0, -h, w, 2.3, 0.35, pale(c, 0.12), 0.4, 0.4); g.fillStyle = css(dark(c, 0.62)); oval(g, w / 2, -h + 0.45, 3.3, 0.45); g.fill(); line(g, [2, -h + 1.5, 4, -h + 1.5, 4.6, -h + 1.1], 0.14, "rgba(20,14,34,.5)"); },
  corda(g, w, h) { const c = [198, 166, 116]; g.save(); g.translate(w / 2, 0); const l = g.createLinearGradient(-0.5, 0, 0.5, 0); l.addColorStop(0, css(pale(c, 0.3))); l.addColorStop(1, css(dark(c, 0.5))); g.fillStyle = l; g.fillRect(-0.46, -h, 0.92, h); for (let y = 0; y < h; y += 0.8) line(g, [-0.46, -y, 0.46, -y - 0.65], 0.14, css(dark(c, 0.55), 0.75)); g.restore(); },
};
function chest(g, w, h, c, m, o) {
  const y = -h + 2.9, lift = o.open || 0; plank(g, 0.3, y, w - 0.6, 2.05, dark(c, 0.05), 12); plank(g, 0.3, y + 2.05, w - 0.6, -y - 2.05, dark(c, 0.14), 13);
  if (lift > 0) { const up = 1.1 + lift * 1.7; g.fillStyle = fall(g, 0, y - up, y, dark(c, 0.45), 0.1, 0.55); g.beginPath(); g.roundRect(0.35, y - up, w - 0.7, up + 0.2, [0.9, 0.9, 0, 0]); g.fill(); g.strokeStyle = css(m); g.lineWidth = 0.42; g.beginPath(); g.roundRect(0.35, y - up, w - 0.7, up + 0.6, [0.9, 0.9, 0, 0]); g.stroke(); g.fillStyle = "#120b0a"; g.fillRect(0.6, y - 0.62 * lift, w - 1.2, 0.8); } else { g.save(); g.translate(0, y); lid(); g.restore(); }
  for (const x of [0.2, w - 1.15]) box(g, x, y - 0.05, 0.95, -y + 0.05, 0.12, m, 0.45); box(g, 0.1, -0.7, w - 0.2, 0.7, 0.15, m, 0.4); for (const x of [0.67, w - 0.67]) { nail(g, x, y + 0.6, 0.15, m); nail(g, x, -1.3, 0.15, m); }
  if (!lift) { box(g, w / 2 - 0.85, y - 0.6, 1.7, 1.9, 0.3, m, 0.6); g.fillStyle = "#1c1210"; oval(g, w / 2, y + 0.2, 0.26, 0.3); g.fill(); g.fillRect(w / 2 - 0.12, y + 0.3, 0.24, 0.6); }
  function lid() { g.fillStyle = fall(g, 0, -2.9, 0, c, 0.35, 0.3); g.beginPath(); g.moveTo(0.1, 0); g.bezierCurveTo(0.1, -3.8, w - 0.1, -3.8, w - 0.1, 0); g.fill(); g.strokeStyle = css(dark(c, 0.55), 0.6); g.lineWidth = 0.12; for (const k of [0.33, 0.66]) { g.beginPath(); g.moveTo(0.4, -2.9 * k * 0.8); g.quadraticCurveTo(w / 2, -3.6 * k, w - 0.4, -2.9 * k * 0.8); g.stroke(); } for (const x of [0.2, w - 1.15]) { g.fillStyle = css(m); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -1.5); g.quadraticCurveTo(x + 0.5, -2.2, x + 0.95, -2.1); g.lineTo(x + 0.95, 0); g.fill(); } line(g, [0.2, -0.12, w - 0.2, -0.12], 0.3, css(dark(m, 0.15))); }
}
// The parts that shine by themselves and move: they are not darkened by the night.
const LIVE = {
  tocha(g, w, h, t, z) { if (z > 1.5) halo(g, w / 2, -5.2, 15 + Math.sin(t * 9) * 0.3, [255, 140, 56], 0.17); halo(g, w / 2, -5.6, 3.4, [255, 150, 50], 0.5); flame(g, w / 2, -5, 1.7, 2.9, t); if (z > 3) for (let k = 0; k < 3; k++) { const q = (t * 0.7 + k / 3) % 1; g.fillStyle = `rgba(255,190,90,${1 - q})`; oval(g, w / 2 + Math.sin(t * 3 + k * 2) * 0.7 * q, -6 - q * 5, 0.13, 0.13); g.fill(); } },
  lampiao(g, w, h, t, z) { if (z > 1.5) halo(g, w / 2, -3.2, 17, [255, 186, 96], 0.17); halo(g, w / 2, -3, 3.6, [255, 206, 120], 0.55); flame(g, w / 2, -2, 0.95, 1.9, t * 0.6, [255, 170, 70]); },
  fornalha(g, w, h, t) { g.save(); g.beginPath(); g.moveTo(2.5, -0.8); g.lineTo(2.5, -3.9); g.bezierCurveTo(2.5, -7.1, w - 2.5, -7.1, w - 2.5, -3.9); g.lineTo(w - 2.5, -0.8); g.clip(); halo(g, w / 2, -1.4, 5.4, [255, 110, 30], 0.95 + 0.05 * Math.sin(t * 9)); for (const [x, s, p] of [[3.8, 0.75, 1], [w - 3.8, 0.8, 3], [w / 2, 1.1, 0]]) flame(g, x, -1.3, 2.1 * s, 3.6 * s, t + p); for (let k = 0; k < 8; k++) ball(g, 3 + k * 0.72, -1.05 + (k % 2) * 0.2, 0.52, 0.42, [255, 120 + 60 * Math.sin(t * 2 + k), 40], 0, 0.3); g.restore(); },
  caldeirao(g, w, h, t) { halo(g, w / 2, -0.7, 3, [255, 130, 40], 0.5); for (const x of [-1.6, 0, 1.5]) flame(g, w / 2 + x, -0.5, 1, 1.4, t + x); for (let k = 0; k < 3; k++) { const q = (t * 0.6 + k / 3) % 1; g.fillStyle = `rgba(190,226,130,${0.8 - q * 0.8})`; oval(g, w / 2 - 1.8 + k * 1.7, -6.5 - q * 0.8, 0.28 + q * 0.2, 0.28 + q * 0.2); g.fill(); g.fillStyle = `rgba(226,240,220,${0.16 * Math.sin(q * 3.14)})`; oval(g, w / 2 + Math.sin(t + k) * 1.2, -7.5 - q * 5, 1.4 + q, 1.1 + q); g.fill(); } },
  altar(g, w, h, t) { const c = [170, 120, 255], a = 0.55 + 0.25 * Math.sin(t * 1.7); halo(g, w / 2, -h - 1, 6, c, a * 0.5); for (const [x, y, k] of [[4.4, -4.6, 0], [8, -4.4, 1], [11.6, -4.6, 2]]) { g.strokeStyle = `rgba(200,164,255,${a})`; g.lineWidth = 0.24; g.beginPath(); if (k === 1) { oval(g, x, y, 0.9, 0.9); g.moveTo(x, y - 1.4); g.lineTo(x, y + 1.4); } else { g.moveTo(x - 0.7, y + 1); g.lineTo(x, y - 1.1); g.lineTo(x + 0.7, y + 1); g.moveTo(x - 0.5, y + 0.2); g.lineTo(x + 0.5, y + 0.2); } g.stroke(); } for (let k = 0; k < 5; k++) { const q = (t * 0.25 + k / 5) % 1; g.fillStyle = `rgba(214,184,255,${Math.sin(q * 3.14) * 0.9})`; oval(g, w / 2 + Math.sin(k * 2.4 + t) * 3, -h - q * 6, 0.18, 0.18); g.fill(); } },
  bau_ouro(g, w, h, t) { const q = t * 0.35 % 1, a = Math.max(0, Math.sin(q * 9.4)) * (q < 0.33 ? 1 : 0); if (a > 0) { g.fillStyle = `rgba(255,246,200,${a})`; const x = 1 + q * 20, y = -h + 1.6; g.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 0.18 : 0.95 * a, u = k * 0.785; g.lineTo(x + Math.cos(u) * r, y + Math.sin(u) * r); } g.fill(); } },
};
export function paintFixture(g, key, w, h, { open = 0, t = 0, icon = false } = {}) { (BODY[key] || BODY.bancada)(g, w, h, { open: icon && key === "porta" ? 1 : open }); if (icon && key !== "bau_ouro") LIVE[key]?.(g, w, h, t, 1); }
const generic = (g, w, h, c) => { box(g, 0, -h, w, h, 0.6, c); };

// Bodies are painted once for each size and kept, with a dark copy for the shade.
const kept = new Map();
function body(key, w, h, open, s) {
  const id = `${key} ${open} ${s}`; let p = kept.get(id); if (p) return p; if (kept.size > 90) kept.clear(); const m = 2, c = mk(Math.ceil((w + m * 2) * s), Math.ceil((h + m * 2 + 1) * s)), g = c.getContext("2d"); g.setTransform(s, 0, 0, s, m * s, (h + m + 1) * s);
  if (BODY[key]) paintFixture(g, key, w, h, { open }); else generic(g, w, h, OAK); const d = mk(c.width, c.height), k = d.getContext("2d"); k.drawImage(c, 0, 0); k.globalCompositeOperation = "source-in"; k.fillStyle = "rgb(10,22,40)"; k.fillRect(0, 0, d.width, d.height); p = { c, d, s, m, h }; kept.set(id, p); return p;
}
const lids = new Map();      // chests and doors move a little before they stand open
// `at(x, y)` sets the canvas in cells there; light(x, y) is that of the place.
export function drawFixtures(g, list, { at, light, z, ratio, t, ms, seen, sky = 0.1 }) {
  const S = [4, 8, 12, 18, 26, 40].find(s => s >= z * ratio * 0.9) || 40;
  for (const [id, kind, x, y, w, h, open] of list) {
    if (!seen(x + w / 2, y - h / 2, Math.max(w, h))) continue; const key = itemOf(kind)?.key || ""; let lid = lids.get(id) ?? (open ? 1 : 0); lid += Math.sign((open ? 1 : 0) - lid) * Math.min(Math.abs((open ? 1 : 0) - lid), ms / 220); lids.set(id, lid);
    const p = body(key, w, h, key === "porta" ? +(lid > 0.5) : /^bau/.test(key) ? Math.round(lid * 6) / 6 : 0, S), lit = Math.max(...[[w / 2, h / 2], [w / 2, h + 2], [-2, h / 2], [w + 2, h / 2]].map(([a, b]) => light(x + a, y - b)).map(l => (l[0] + l[1] + l[2]) / 3)); at(x, y); g.drawImage(p.c, -p.m, -p.h - p.m - 1, p.c.width / S, p.c.height / S); const shade = Math.max(0, Math.min(0.96 - sky * 1.15, 1 - lit * 1.12)); if (shade > 0.03) { g.globalAlpha = shade; g.drawImage(p.d, -p.m, -p.h - p.m - 1, p.c.width / S, p.c.height / S); g.globalAlpha = 1; }
    LIVE[key]?.(g, w, h, t + id * 1.7, z);
  }
  if (lids.size > 400) lids.clear();
}

// ---- drops ----

export function drawDrop(g, n, x, y, count, t, id, { at, light, z }) {
  const c = iconOf(n, 96); if (!c) return; const s = itemOf(n).kind === "fixture" ? 4.6 : 3.9, bob = Math.sin(t * 2.4 + id) * 0.35 - 0.7; at(x, y + bob - s * 0.3);
  if (count > 1 && z > 3) g.drawImage(c, -s / 2 + 0.55, -s / 2 - 0.35, s, s); g.drawImage(c, -s / 2, -s / 2, s, s); const l = light(x, y - 2), shade = Math.max(0, Math.min(0.72, 0.9 - (l[0] + l[1] + l[2]) / 3)); if (shade > 0.05) { const d = darkIcon(n, c); g.globalAlpha = shade; g.drawImage(d, -s / 2, -s / 2, s, s); g.globalAlpha = 1; }
}
const nights = new Map(); function darkIcon(n, c) { let d = nights.get(n); if (!d) { d = mk(c.width, c.height); const g = d.getContext("2d"); g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(10,22,40)"; g.fillRect(0, 0, d.width, d.height); nights.set(n, d); } return d; }

// ---- what flies: 0 arrow, 1 fire arrow, 2 bomb arrow, 3 bomb, 4 dynamite, 5 fire, 6 ice, 7 chaos, 8 hook, 9 web, 10 bone, 11 magma ----

export function drawShot(g, kind, x, y, angle, t, at) {
  at(x, y); g.rotate(angle);
  if (kind < 3) { line(g, [-4.6, 0, 0, 0], 0.32, "#c09a66"); g.fillStyle = kind === 1 ? "#ffb04a" : "#eae6da"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-3.4, 0); g.lineTo(-4.3, s * 0.75); g.lineTo(-5.4, s * 0.75); g.lineTo(-4.7, 0); g.fill(); } if (kind === 2) ball(g, 0.2, 0, 0.95, 0.8, [200, 66, 54]); else { g.fillStyle = "#aab2ba"; g.beginPath(); g.moveTo(1.1, 0); g.lineTo(-0.5, -0.65); g.lineTo(-0.2, 0); g.lineTo(-0.5, 0.65); g.fill(); } if (kind === 1) { g.rotate(-Math.PI / 2); halo(g, 0, 0, 3.4, [255, 130, 40], 0.8); flame(g, 0, 0, 1.5, 3.4, t); } }
  else if (kind === 3 || kind === 4) { if (kind === 3) ball(g, 0, 0, 1.6, 1.6, [66, 70, 80]); else for (const s of [-0.75, 0.75, 0]) { box(g, -1.7, s - 0.5, 3.4, 1, 0.2, [200, 68, 58]); } g.rotate(-angle); halo(g, 0.6, -2.1, 1.5 + 0.5 * Math.sin(t * 40), [255, 200, 90], 1); }
  else if (kind === 8) { line(g, [-1.6, 0, 0.6, 0], 0.5, "#aeb6c0"); for (const s of [-1, 1]) { g.strokeStyle = "#cdd4dc"; g.lineWidth = 0.4; g.beginPath(); g.moveTo(0.7, 0); g.quadraticCurveTo(0.9, s * 1.5, -0.7, s * 1.4); g.stroke(); } }
  else if (kind === 9) { g.strokeStyle = "rgba(240,244,246,.9)"; g.lineWidth = 0.16; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(0, 0, 1.5, 0.4 + k * 0.25, k * 0.7 + t * 5, 0, TAU); g.stroke(); } }
  else if (kind === 10) { g.rotate(t * 14); line(g, [-1.3, 0, 1.3, 0], 0.55, "#e4dcc6"); for (const s of [-1, 1]) for (const v of [-0.35, 0.35]) ball(g, s * 1.45, v, 0.42, 0.42, [228, 220, 198]); }
  else { const c = { 5: [255, 130, 40], 6: [150, 214, 250], 7: [232, 106, 216], 11: [255, 96, 26] }[kind] || [220, 220, 255], r = kind === 11 ? 1.9 : 1.2; for (let k = 5; k > 0; k--) halo(g, -k * 0.95 + Math.sin(t * 20 + k) * 0.15, Math.sin(t * 17 + k * 2) * 0.28, 2.4 * r * (1 - k * 0.12), c, 0.5 - k * 0.07); halo(g, 0, 0, 3.6 * r, c, 0.8); ball(g, 0, 0, r, r, pale(c, 0.35), 0, 0.8); if (kind === 6) { g.fillStyle = "#f2fbff"; for (let k = 0; k < 4; k++) { g.rotate(1.57); g.beginPath(); g.moveTo(0, -0.4); g.lineTo(1.9, 0); g.lineTo(0, 0.4); g.fill(); } } }
}

// ---- marks of mining and building, on the sharp canvas; at() is in cells ----

const splits = [0, 1, 2, 3].map(n => { const r = chance("crack" + n), out = []; for (let k = 0; k < 6; k++) { let a = k / 6 * TAU + r() * 0.8, x = 2 + r() * 0.4 - 0.2, y = 2 + r() * 0.4 - 0.2; const d = [x, y]; for (let q = 0; q < 4; q++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 0.62; y += Math.sin(a) * 0.62; d.push(x, y); } out.push(d); } return out; });
// show: Ctrl is held, then what would be put is seen in its place; side: the light in the other hand
export function drawAim(g, aim, item, t, z, { at, touch, show, side }) {
  if (!aim || aim.does === "build" && !show) return; if (show && side && aim.side) { drawAim(g, { x: aim.x, y: aim.y, ok: true, does: "build", at: aim.side }, side, t, z, { at, touch, show }); } if (aim.does === "take") { at(aim.x, aim.y); g.strokeStyle = "rgba(255,176,140,.95)"; g.lineWidth = 1.6 / z; g.beginPath(); g.roundRect(0, 0, aim.w, aim.h, 0.6); g.stroke(); return; } const build = aim.does === "build", w = build && item?.opt?.w || SIZES[item?.key]?.[0] || 4, h = build && (item?.opt?.h || SIZES[item?.key]?.[1]) || 4;
  const set = build && aim.at; if (set) at(aim.at[0], aim.at[1] + 1); else at(aim.x, aim.y);
  if (build && item) {
    const y = SIZES[item.key] && !set ? 4 : 0; g.globalAlpha = aim.ok ? 0.62 + 0.12 * Math.sin(t * 5) : 0.3; if (item.kind === "fixture") { g.save(); g.translate(0, y); paintFixture(g, item.key, w, h, { icon: true, t }); g.restore(); } else g.drawImage(tileOf(item), 0, 0, 4, 4); g.globalAlpha = 1;
    g.strokeStyle = aim.ok ? "rgba(234,246,244,.75)" : "rgba(255,110,84,.9)"; g.lineWidth = 1.4 / z; g.beginPath(); g.roundRect(0, y - (SIZES[item.key] ? h : 0), SIZES[item.key] ? w : 4, SIZES[item.key] ? h : 4, 0.5); g.stroke(); if (aim.kg) weigh(g, aim, z); return;
  }
  if (aim.does !== "mine" && aim.does !== "hit" || !aim.ok && !touch && aim.need == null) return;
  g.strokeStyle = aim.ok ? "rgba(234,246,244,.55)" : "rgba(255,110,84,.7)"; g.lineWidth = 1.4 / z; g.beginPath(); g.roundRect(0, 0, 4, 4, 0.5); g.stroke();
  if (aim.need != null) { const g2 = pickFor(aim.need); if (g2) { g.save(); g.translate(2, -1.6); g.scale(1 / z, 1 / z); g.font = "600 12px system-ui, sans-serif"; g.textAlign = "center"; g.lineWidth = 3.5; g.lineJoin = "round"; g.strokeStyle = "rgba(10,14,16,.8)"; g.strokeText(g2, 0, 0); g.fillStyle = "#ffb09a"; g.fillText(g2, 0, 0); g.restore(); } }
  if (aim.part > 0.01) { const all = splits[Math.abs((aim.x >> 2) * 3 + (aim.y >> 2)) % 4]; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.beginPath(); g.rect(0, 0, 4, 4); g.clip(); for (const [w, c, o] of [[0.34, "rgba(8,6,6,.75)", 0], [0.1, "rgba(255,250,236,.4)", 0.13]]) { g.strokeStyle = c; g.lineWidth = w; for (const d of all) { const n = Math.max(2, Math.ceil(d.length / 2 * Math.min(1, aim.part * 1.15))); g.beginPath(); for (let k = 0; k < n && k * 2 < d.length; k++) g.lineTo(d[k * 2] + o, d[k * 2 + 1] + o); g.stroke(); } } g.restore(); }
}
// What the block in the hand weighs, and whether the joints would bear it there.
function weigh(g, aim, z) {
  const text = aim.kg >= 1000 ? `${(aim.kg / 1000).toFixed(1).replace(".", ",")} t` : `${aim.kg} kg`, over = aim.ok && aim.strain >= 1, near = aim.ok && aim.strain > 0.72, note = over ? "vai ceder" : near ? "no limite" : "", c = over ? "#ff8a70" : near ? "#ffd27a" : "#f2f6f4";
  g.save(); g.translate(2, -1.4); g.scale(1 / z, 1 / z); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 3.5; g.strokeStyle = "rgba(10,14,16,.8)"; g.fillStyle = c; g.font = "600 13px system-ui, sans-serif"; g.strokeText(text, 0, note ? -15 : 0); g.fillText(text, 0, note ? -15 : 0); if (note) { g.font = "600 12px system-ui, sans-serif"; g.strokeText(note, 0, 0); g.fillText(note, 0, 0); } g.restore();
}
// Joints that suffer: the wood splits along its fibre there, more and more.
export function drawStrains(g, list, z, at) {
  for (const [x, y, side, , d] of list || []) {
    const r = chance(`${x >> 2}`), n = 2 + Math.round(d * 7); at(x, y); g.lineCap = "round";
    for (let k = 0; k < n; k++) { const sx = side ? (r() - 0.5) * 1.6 - side * 0.3 : r() * 4, sy = side ? r() * 4 * (0.25 + 0.75 * d) : (r() - 0.5) * 1.4, long = (0.8 + r() * 2.6) * (0.35 + d), a = side ? (r() - 0.5) * 0.5 : Math.PI / 2 + (r() - 0.5) * 0.5; for (const [w, c, o] of [[0.12 + d * 0.3, "rgba(14,8,4,.8)", 0], [0.07, "rgba(240,205,150,.55)", 0.14]]) { g.strokeStyle = c; g.lineWidth = Math.max(w, 0.8 / z); g.beginPath(); g.moveTo(sx - Math.cos(a) * long / 2, sy + o - Math.sin(a) * long / 2); g.lineTo(sx + (r() - 0.5) * 0.2, sy + o + (r() - 0.5) * 0.3); g.lineTo(sx + Math.cos(a) * long / 2, sy + o + Math.sin(a) * long / 2); g.stroke(); } }
    if (d > 0.35) for (let k = 0; k < 5 * d; k++) { const sx = side ? (r() - 0.5) * 1.4 : r() * 4, up = r() < 0.5 ? 0 : 4; g.strokeStyle = "#c99a62"; g.lineWidth = 0.22; g.beginPath(); g.moveTo(sx, up); g.lineTo(sx + (r() - 0.5) * 1.6, up + (up ? 1 : -1) * (0.5 + r() * 1.1 * d)); g.stroke(); }
  }
}
// The first pick that breaks this rock.
const pickFor = need => S.catalog?.wild?.items.filter(i => i.kind === "tool" && (i.word || []).includes("pick") && i.opt?.pow >= need).sort((a, b) => a.opt.pow - b.opt.pow)[0]?.name;
const tiles = new Map(); function tileOf(item) { let c = tiles.get(item.key); if (!c) { c = mk(32, 32); const g = c.getContext("2d"), r = chance(item.key); g.fillStyle = item.tint; g.fillRect(0, 0, 32, 32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.16})` : `rgba(0,0,0,${r() * 0.18})`; g.fillRect(x * 4, y * 4, 4, 4); } g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, 0, 32, 3); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 29, 32, 3); tiles.set(item.key, c); } return c; }
