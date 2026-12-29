// A tree on its way down: a picture made once from its cells and turned as one piece about its foot.
import { chance, css, dark, pale, mk } from "./paint.js";
const FINE = 7, kept = new Map();      // dots of the picture to a cell

function picture(cells, sp) {
  let l = 0, r = 0, t = 0, b = 0; for (let k = 0; k < cells.length; k += 3) { l = Math.min(l, cells[k]); r = Math.max(r, cells[k]); t = Math.min(t, cells[k + 1]); b = Math.max(b, cells[k + 1]); }
  l -= 4; t -= 4; r += 5; b += 3; const w = r - l, h = b - t, q = Math.min(FINE, 1400 / Math.max(w, h)), c = mk(Math.ceil(w * q), Math.ceil(h * q)), g = c.getContext("2d"), rnd = chance("timber" + sp?.key), cactus = sp?.shape === "cactus";
  const leaf = tint(sp?.c1, [74, 122, 50]), leaf2 = tint(sp?.c3, [104, 150, 62]), bark = tint(sp?.stem, [104, 74, 48]), solid = (test, color) => {
    // The rough shape of the cells, made round: blurred and cut at the half.
    const rough = mk(w, h), a = rough.getContext("2d"); a.fillStyle = "#fff"; let n = 0; for (let k = 0; k < cells.length; k += 3) if (test(cells[k + 2])) { a.fillRect(cells[k] - l, cells[k + 1] - t, 1, 1); n++; } if (!n) return null;
    const big = mk(c.width, c.height), d = big.getContext("2d", { willReadFrequently: true }); d.imageSmoothingEnabled = true; d.filter = `blur(${(q * 0.55).toFixed(1)}px)`; d.drawImage(rough, 0, 0, c.width, c.height); d.filter = "none"; const im = d.getImageData(0, 0, big.width, big.height), p = im.data, W = big.width, soft = new Uint8Array(W * big.height); for (let i = 0; i < soft.length; i++) soft[i] = p[i * 4 + 3];
    const reach = Math.max(1, Math.round(q * 1.1)); for (let y = 0, i = 0; y < big.height; y++) for (let x = 0; x < W; x++, i++) { const v = soft[i], o = i * 4; if (v < 70) { p[o + 3] = 0; continue; } const left = x > reach ? soft[i - reach] : 0, right = x < W - reach ? soft[i + reach] : 0, up = y > reach ? soft[i - reach * W] : 0, lit = 0.92 + (right - left) / 255 * 0.42 + (v - up) / 255 * 0.12, rib = cactus ? 0.88 + 0.2 * Math.sin(x / q * 4.2) : 0.86 + 0.16 * Math.sin(x / q * 5.1 + Math.sin(y / q * 0.7) * 1.4) + 0.08 * Math.sin(y / q * 1.9 + x / q); const s = lit * rib; p[o] = color[0] * s; p[o + 1] = color[1] * s; p[o + 2] = color[2] * s; p[o + 3] = Math.min(255, (v - 70) * 4); }
    d.putImageData(im, 0, 0); return big; };
  const wood = solid(k => cactus ? k < 2 : k === 0, cactus ? leaf : bark);
  const tufts = (part, shade) => { for (let k = 0; k < cells.length; k += 3) { if (cells[k + 2] !== 1 || rnd() > part) continue; const x = (cells[k] - l + 0.5 + (rnd() - 0.5) * 1.6) * q, y = (cells[k + 1] - t + 0.5 + (rnd() - 0.5) * 1.6) * q, m = rnd(), own = leaf.map((v, n) => v + (leaf2[n] - v) * m), s = q * (0.55 + rnd() * 0.5), high = 1 - (cells[k + 1] - t) / h; g.fillStyle = css(shade < 0 ? dark(own, -shade) : pale(own, shade * high)); g.beginPath(); g.ellipse(x, y, s * 1.25, s * 0.55, rnd() * 3.1, 0, 7); g.fill(); } };
  if (cactus) g.drawImage(wood, 0, 0); else { tufts(1, -0.5); if (wood) g.drawImage(wood, 0, 0); tufts(0.9, -0.2); tufts(0.55, 0.26); }
  const bloom = tint(null, [214, 80, 70]); for (let k = 0; k < cells.length; k += 3) if (cells[k + 2] === 2) { g.fillStyle = css(bloom); g.beginPath(); g.arc((cells[k] - l + 0.5) * q, (cells[k + 1] - t + 0.5) * q, q * 0.6, 0, 7); g.fill(); }
  return { c, l, t, w, h };
}
const tint = (v, or) => Array.isArray(v) ? v : typeof v === "string" && v[0] === "#" ? [1, 3, 5].map(k => parseInt(v.slice(k, k + 2), 16)) : typeof v === "number" && v >= 0 ? [v >> 16 & 255, v >> 8 & 255, v & 255] : or;

// place(x, y, turn) sets cells about the foot; light(x, y) three parts of light.
export function drawTimber(g, falls, plants, ms, light, place) {
  for (const f of kept.values()) f.seen = false;
  for (const [key, x, y, a, sp, cells] of falls) {
    let f = kept.get(key); if (!f) { if (!cells?.length) continue; kept.set(key, f = { pic: picture(cells, plants?.[sp]), x, y, a }); } f.seen = true;
    const k = 1 - Math.exp(-ms / 28); if (Math.hypot(x - f.x, y - f.y) > 30) { f.x = x; f.y = y; } f.x += (x - f.x) * k; f.y += (y - f.y) * k; f.a += (a - f.a) * k;
    const p = f.pic, mid = p.t * 0.5, lit = light(f.x - Math.sin(f.a) * mid, f.y + Math.cos(f.a) * mid, false), dim = Math.max(0, Math.min(0.72, 1 - (lit[0] + lit[1] + lit[2]) / 3)); place(f.x + 0.5, f.y + 0.5, f.a);
    if (dim > 0.04 && f.dim !== (dim * 12 | 0)) { f.dim = dim * 12 | 0; const n = f.dark ||= mk(p.c.width, p.c.height), q = n.getContext("2d"); q.globalCompositeOperation = "copy"; q.drawImage(p.c, 0, 0); q.globalCompositeOperation = "source-atop"; q.fillStyle = `rgba(9,20,38,${dim})`; q.fillRect(0, 0, n.width, n.height); }
    g.drawImage(dim > 0.04 && f.dark || p.c, p.l - 0.5, p.t - 0.5, p.w, p.h);
  }
  for (const [key, f] of kept) if (!f.seen) kept.delete(key);
}
