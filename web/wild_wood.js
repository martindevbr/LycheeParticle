// The boards of "Sobreviver": wood and iron painted once, small and hard edged as the world is, and given to
// wild.css as pictures: --board (the back of the bag), --sign (a hanging plank) and --iron (a corner).
import { mk, chance } from "./paint.js";

const DOT = 2;      // one painted dot is two of the page
const smooth = t => t * t * (3 - 2 * t);
// Noise drawn out along the plank, which is what makes it grain.
function grain(rnd, w, h, long, wide) {
  const W = Math.ceil(w / long), H = Math.ceil(h / wide), v = Array.from({ length: W * (H + 1) }, rnd);
  return (x, y) => { const a = x / long, b = y / wide, i = Math.floor(a), j = Math.floor(b), s = smooth(a - i), t = smooth(b - j), at = (p, q) => v[(p % W) + q * W]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; };
}
function wood(w, h, seed, [r, g, b], tall, power) {
  const c = mk(w, h), x = c.getContext("2d"), im = x.createImageData(w, h), d = im.data, rnd = chance(seed), wide = grain(rnd, w, h, 32, 3), fine = grain(rnd, w, h, 16, 1), slow = grain(rnd, w, h, 64, 9);
  const tone = Array.from({ length: Math.ceil(h / tall) }, () => rnd() * 0.16 - 0.08), ends = tone.map(() => rnd() * w | 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = j / tall | 0, k = j % tall; let f = 1 + tone[n] + (wide(i, j) - 0.5) * 0.34 * power + (fine(i, j) - 0.5) * 0.2 * power + (slow(i, j) - 0.5) * 0.2;
    if (h > tall) { if (k === 0) f *= 1.16; if (k === tall - 1) f *= 0.46; if (i === ends[n] && k < tall - 1) f *= 0.5; const nail = Math.abs(i - ends[n]); if (nail === 3 && (k === 3 || k === tall - 5)) f *= 0.42; }
    f = Math.round(f * 14) / 14; const o = (j * w + i) * 4; d[o] = r * f; d[o + 1] = g * f; d[o + 2] = b * f; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return big(c);
}
function big(c) { const o = mk(c.width * DOT, c.height * DOT), g = o.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return `url(${o.toDataURL()})`; }
// A corner of beaten iron with one rivet, turned for each side.
function iron(turn) {
  const n = 11, c = mk(n, n), g = c.getContext("2d"), dot = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }; g.translate(n / 2, n / 2); g.rotate(turn * Math.PI / 2); g.translate(-n / 2, -n / 2);
  dot(0, 0, 11, 4, "#4b4f52"); dot(0, 0, 4, 11, "#4b4f52"); dot(0, 0, 11, 1, "#7f868a"); dot(0, 0, 1, 11, "#7f868a"); dot(4, 3, 7, 1, "#26292b"); dot(3, 4, 1, 7, "#26292b"); dot(10, 0, 1, 4, "#26292b"); dot(0, 10, 4, 1, "#26292b"); dot(1, 1, 2, 2, "#a9b0b3"); dot(2, 2, 1, 1, "#33383a"); return big(c);
}
export function carve(root) {
  const set = (k, v) => root.style.setProperty(k, v);
  set("--board", wood(192, 144, "board", [66, 47, 34], 24, 0.7)); set("--sign", wood(192, 32, "sign", [112, 78, 50], 32, 1.2)); set("--signlit", wood(192, 32, "sign", [148, 104, 66], 32, 1.2));
  for (let k = 0; k < 4; k++) set(`--iron${k}`, iron(k));
}
