// Flowers and fruit. bloom(g, ...) paints one at 0,0 in the form of its species: sunflower, daisy, tulip,
// lily, poppy, pompom or a plain corolla, always in the colour of the cells; green ones are buds.
import { css, dark, pale, blend, chance, vivid, texture, oval, hairline, ball, TAU, sin, cos } from "./paint.js";

const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const NAMES = [[/girassol/, "sun"], [/margarida|camomila|aster|calendula|zinia|cosmos|gerbera/, "daisy"], [/tulipa|lotus|nenufar|vitoria/, "cup"], [/lirio|iris|narciso|orquidea|amarilis/, "lily"], [/papoula|hibisco|rosa mosqueta|petunia|linho/, "poppy"], [/dente-de|trevo|cebol|hortensia|mimosa|dormideira|acacia/, "pompom"], [/rosa|roseira|peonia|camelia|gardenia|azaleia/, "rose"]];
const kinds = new Map();
export function flowerKind(sp) { if (!sp) return "plain"; let k = kinds.get(sp.key); if (!k) kinds.set(sp.key, k = NAMES.find(([re]) => re.test(plain(sp.name)))?.[1] || "plain"); return k; }
// Real sizes, as the animals have them: the whole width in cells of an open flower and of a ripe fruit.
const WIDE = [[/anao/, 3.4], [/girassol/, 5], [/vitoria/, 5.5], [/lotus/, 4.5], [/nenufar/, 3.6], [/hibisco|helic|peonia|magnol/, 3.6], [/lirio|amarilis|catleia|iris/, 3.4], [/roseira|camelia|gardenia|maracuja|mandacaru|saguaro/, 3], [/papoula|tulipa|cosmos|anturio|petunia|narciso|pata-de|hortensia/, 2.6], [/margarida|zinia|calendula|dente-de|azaleia|ipe|quaresmeira|manaca|flamboyant|abobora|palma/, 2], [/camomila|centaurea|macieira|pereira|pessegueiro|cerejeira|begonia|trevo|mostarda|canola|linho/, 1.5]];
const FRUIT = [[/jaqueira/, 8], [/melancia/, 7], [/abobora/, 6.5], [/coqueiro|castanheira/, 4.4], [/cacau|mamoeiro/, 4], [/abacateiro|mangueira/, 3], [/pitaya|romazeira|abacaxi/, 2.9], [/macieira|pereira|laranjeira|pessegueiro/, 2.4], [/tomateiro|goiabeira|limoeiro|maracuja|cajueiro|figueira|ameixeira|algodoeiro|barriguda|mandacaru|palma|saguaro/, 1.9], [/araucaria|pinheiro|nespereira|pequizeiro|umbuzeiro|sequoia|jatoba|mogno/, 1.6], [/morangueiro|batata|beterraba|pimenteira|carvalho/, 1.2]];
const memo = f => { const m = new Map(); return sp => { if (!sp) return f(""); if (!m.has(sp.key)) m.set(sp.key, f(plain(sp.name))); return m.get(sp.key); }; };
export const flowerWidth = memo(n => WIDE.find(([re]) => re.test(n))?.[1] || 1.1);
export const fruitWidth = memo(n => FRUIT.find(([re]) => re.test(n))?.[1] || 0.7);
export const isGreen = c => c[1] > c[0] * 1.06 && c[1] > c[2] * 1.15;

function petal(x, l, w, c, point) { const f = x.createLinearGradient(0, 0, l, 0); f.addColorStop(0, css(dark(c, 0.38))); f.addColorStop(0.45, css(c)); f.addColorStop(1, css(pale(c, 0.32))); x.fillStyle = f; x.beginPath(); x.moveTo(3, 0); if (point) { x.quadraticCurveTo(l * 0.5, -w * 1.25, l, 0); x.quadraticCurveTo(l * 0.5, w * 1.25, 3, 0); } else { x.bezierCurveTo(l * 0.35, -w, l * 0.98, -w * 1.15, l, 0); x.bezierCurveTo(l * 0.98, w * 1.15, l * 0.35, w, 3, 0); } x.fill(); hairline(x, [5, 0, l * 0.88, 0], 0.5, "rgba(60,20,10,.22)"); for (const s of [-0.62, -0.32, 0.32, 0.62]) hairline(x, [6, s, l * 0.45, s * w * 0.95, l * (0.92 - Math.abs(s) * 0.16), s * w * (point ? 0.3 : 0.95)], 0.28, "rgba(60,20,10,.17)"); }
function ring(x, n, l, w, c, r, turn = 0, point = false) { for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU + turn + (r() - 0.5) * 0.12); petal(x, l * (0.92 + r() * 0.12), w, i % 2 ? c : dark(c, 0.07), point); x.restore(); } }
function disc(x, s, c, seeds) { ball(x, 0, 0, s, s, c, 0, 0.16); for (let i = 1; i < seeds; i++) { const a = i * 2.39996, d = Math.sqrt(i / seeds) * s * 0.94; oval(x, cos(a) * d, sin(a) * d, s * 0.055 + 0.25, s * 0.055 + 0.25); x.fillStyle = i % 3 ? "rgba(40,18,4,.55)" : "rgba(255,206,110,.5)"; x.fill(); } }
const PAINT = {
  sun(x, c, r) { ring(x, 19, 31, 5.4, dark(c, 0.18), r, 0.16, true); ring(x, 19, 29, 5.2, c, r, 0, true); disc(x, 15.5, "#5a3214", 150); x.strokeStyle = "rgba(226,160,50,.55)"; x.lineWidth = 1.6; x.setLineDash([1.2, 1.3]); x.beginPath(); x.arc(0, 0, 14.4, 0, TAU); x.stroke(); x.setLineDash([]); },
  daisy(x, c, r) { ring(x, 15, 30, 4.6, dark(c, 0.12), r, 0.2); ring(x, 15, 29, 4.4, c, r); disc(x, 8.5, "#e2a624", 46); },
  lily(x, c, r) { ring(x, 3, 31, 9.5, dark(c, 0.14), r, TAU / 6, true); ring(x, 3, 31, 10, c, r, 0, true); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; hairline(x, [0, 0, cos(a) * 13, sin(a) * 13], 0.9, css(pale(c, 0.6))); oval(x, cos(a) * 13.5, sin(a) * 13.5, 1.9, 1.2, a); x.fillStyle = "#a8541c"; x.fill(); } },
  poppy(x, c, r) { ring(x, 5, 30, 15, dark(c, 0.10), r); ring(x, 4, 23, 12, c, r, 0.5); disc(x, 5.5, blend(dark(c, 0.8), "#1c1a10", 0.4), 26); },
  pompom(x, c, r) { for (let k = 0; k < 130; k++) { const a = k * 2.39996, d = Math.sqrt(1 - k / 130) * 25; x.save(); x.translate(cos(a) * d, sin(a) * d); x.rotate(a); x.fillStyle = css(k % 3 ? blend(dark(c, 0.3), pale(c, 0.25), k / 130) : pale(c, 0.3)); oval(x, 0, 0, 4.6, 1.7); x.fill(); x.restore(); } },
  rose(x, c, r) { for (let k = 0; k < 5; k++) { const n = 6 - (k >> 1); for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.7, d = 17 - k * 4; ball(x, cos(a) * d, sin(a) * d, 13 - k * 1.7, 11 - k * 1.5, k % 2 ? c : dark(c, 0.10), a, 0.2); } } hairline(x, [-3, 1, 0, -3, 3, 1], 1, css(dark(c, 0.6))); },
  plain(x, c, r) { ring(x, 6, 29, 10, dark(c, 0.14), r, 0.5); ring(x, 6, 27, 9.5, c, r); disc(x, 6, blend(dark(c, 0.5), "#e8b838", 0.7), 24); },
};
const front = (kind, c, n) => texture(`${kind} ${c} ${n}`, 68, 68, x => PAINT[kind](x, c, chance(kind + n)));

// size: half the width of the open flower; lean: how the stem tilts it; c is already in the light of the place.
export function lotus(g, c, size, open, lean, z) {      // seen from the side, its foot at 0,0: rows of pointed petals
  const L = size * (1.02 - 0.10 * open); g.save(); g.rotate(lean);
  const leaf = (a, l, w, f) => { g.save(); g.rotate(a); const q = g.createLinearGradient(0, 0, 0, -l); q.addColorStop(0, css(blend(pale(c, 0.62), "#f4eec0", 0.3))); q.addColorStop(0.45, css(dark(pale(c, 0.30), f))); q.addColorStop(1, css(dark(c, f))); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 0.9, -l * 0.22, -w, -l * 0.68, 0, -l); g.bezierCurveTo(w, -l * 0.68, w * 0.9, -l * 0.22, 0, 0); g.fill(); g.strokeStyle = css(dark(c, 0.35), 0.35); g.lineWidth = size * 0.012; g.stroke();
    if (z > 9) { g.globalAlpha *= Math.min(1, (z - 9) / 10); g.beginPath(); for (const s of [-0.45, -0.2, 0, 0.2, 0.45]) { g.moveTo(s * w * 0.3, -l * 0.08); g.quadraticCurveTo(s * w * 1.25, -l * 0.5, s * w * 0.25, -l * 0.93); } g.stroke(); } g.restore(); };
  const row = (n, spread, l, w, f) => { for (let k = 0; k < n; k++) { const u = k / (n - 1) * 2 - 1, i = Math.abs(u); leaf(u * spread * (0.10 + 0.90 * open), l * (1 - i * i * 0.12 * open), w, f + (u > 0 ? 0.05 : 0)); } };
  row(8, 1.32, L, L * 0.21, 0.16); row(7, 0.98, L * 0.98, L * 0.21, 0.08);
  if (open > 0.4) { ball(g, 0, -L * 0.36, L * 0.17, L * 0.13, "#d8b840", 0, 0.3); g.strokeStyle = "#f0cc58"; g.lineWidth = L * 0.022; g.beginPath(); for (let k = 0; k < 15; k++) { const u = k / 7 - 1; g.moveTo(u * L * 0.12, -L * 0.28); g.lineTo(u * L * 0.32, -L * (0.52 - u * u * 0.10)); } g.stroke(); }
  row(6, 1.45, L * 0.80, L * 0.20, 0.03); if (open < 0.6) row(3, 0.5, L * 0.92, L * 0.24, 0); else row(5, 1.10, L * 0.50, L * 0.17, 0); g.restore();
}
// The skin of a leaf under a lens: cells like pieces of a puzzle, and stomata, each a mouth of two green lips.
export const leafSkin = () => texture("leaf skin", 128, 128, x => { const r = chance("skin"); x.translate(-64, -64); x.lineWidth = 0.9; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const X = (i + (j % 2) * 0.5) * 128 / 9, Y = j * 128 / 9 + 7; for (const o of [0, -128]) { x.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, d = 7.2 + 1.1 * sin(a * 6 + i + j); x.lineTo(X + o + cos(a) * d, Y + sin(a) * d); } x.strokeStyle = "rgba(226,248,190,.42)"; x.stroke(); x.fillStyle = r() < 0.5 ? "rgba(10,40,10,.10)" : "rgba(220,250,170,.07)"; x.fill(); if ((i * 7 + j * 5) % 6 === 0) { x.fillStyle = "rgba(190,226,140,.75)"; oval(x, X + o, Y, 4.2, 2.9, i); x.fill(); x.fillStyle = "rgba(10,28,8,.8)"; oval(x, X + o, Y, 2.6, 0.7, i); x.fill(); } } } }, 1);
export function bloom(g, kind, c, size, seed, lean = 0) {
  if (isGreen(c)) { const s = Math.min(1.1, size * 0.42); ball(g, 0, -s * 0.2, s * 0.62, s, c, lean, 0.2); g.strokeStyle = css(pale(c, 0.35)); g.lineWidth = s * 0.10; g.beginPath(); g.moveTo(0, s * 0.6); g.quadraticCurveTo(-s * 0.3, -s * 0.2, 0, -s * 1.1); g.stroke(); return; }
  c = c.map(v => Math.min(255, Math.round(v / 12) * 12));
  if (kind === "cup") { for (const [a, w, f] of [[-0.42, 0.62, 0.25], [0.42, 0.62, 0.25], [0, 0.7, 0]]) { g.save(); g.rotate(a + lean); const q = g.createLinearGradient(0, size * 0.5, 0, -size); q.addColorStop(0, css(dark(c, 0.35 + f))); q.addColorStop(0.5, css(dark(c, f))); q.addColorStop(1, css(pale(c, 0.25 - f))); g.fillStyle = q; g.beginPath(); g.moveTo(0, size * 0.55); g.bezierCurveTo(-size * w, size * 0.4, -size * w * 0.8, -size * 0.5, 0, -size); g.bezierCurveTo(size * w * 0.8, -size * 0.5, size * w, size * 0.4, 0, size * 0.55); g.fill(); g.restore(); } return; }
  g.save(); g.rotate(kind === "sun" ? lean : seed * 6); g.scale(1, kind === "pompom" ? 1 : 0.9); g.drawImage(front(kind, c, seed * 3 | 0), -size, -size, size * 2, size * 2); g.restore();
}
// Small flowers in a spike, or the brown ears of grasses: from the top at 0,0 down to `high`.
export function spike(g, c, high, broad, ear) {
  const n = Math.max(5, high * (ear ? 3.2 : 2.4) | 0); g.lineCap = "round";
  if (ear) { for (let k = 0; k < n; k++) { const v = k / n, s = k % 2 ? 1 : -1, y = high * v, l = broad * (0.35 + 0.5 * sin(Math.PI * Math.min(1, v * 0.9 + 0.12))); g.strokeStyle = css(k % 3 ? c : pale(c, 0.28)); g.lineWidth = 0.17; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * l * 0.4, y - 0.25, s * l * 0.75, y - 0.75); g.stroke(); } return; }
  if (vivid(c) < 60 || c[1] > c[2] * 1.1 && c[0] > c[2] * 1.1) {      // the plume of a grass: soft hairs that all point up and out
    const m = Math.min(90, high * 11 | 0), wide = Math.min(0.55, broad * 0.3); for (const [f, thin, part] of [[dark(c, 0.30), 0.075, 0], [c, 0.055, 1], [pale(c, 0.42), 0.035, 2]]) { g.strokeStyle = css(f); g.lineWidth = thin; g.beginPath(); for (let k = part; k < m; k += 3) { const v = k / m, s = k % 2 ? 1 : -1, l = wide * (0.35 + 0.8 * sin(Math.PI * Math.min(1, 0.18 + v * 0.8))) * (0.7 + 0.3 * sin(k * 7.1)), y = high * v; g.moveTo(0, y + 0.25); g.quadraticCurveTo(s * l * 0.55, y, s * l, y - 0.42 - 0.2 * (1 - v)); } g.stroke(); } return;
  }
  const m = Math.max(9, high * 5.5 | 0); for (let k = m - 1; k >= 0; k--) { const v = k / m, w = Math.min(0.36, broad * 0.2) * (0.45 + v * 0.75), a = k * 2.4, r = w * 0.52 + 0.05; ball(g, cos(a) * w * 1.15, high * v, r, r * 1.15, sin(a) > 0 ? c : dark(c, 0.28), cos(a) * 0.5, 0.3); }
}
// A ripe sunflower: one heavy brown disc that hangs its head, with a few dry petals.
export function ripeSun(g, c, size, seed) {
  g.save(); g.rotate(0.55 * (seed > 0.5 ? 1 : -1)); g.scale(1, 0.8); g.drawImage(texture("ripe sun " + (seed * 3 | 0), 68, 68, x => { const r = chance("ripe" + (seed * 3 | 0)); ring(x, 13, 27, 3.4, "#a8803a", r, 0.1, true); ring(x, 11, 25, 5, "#6d7a34", r, 0.3, true); disc(x, 19, "#4a2c16", 170); }), -size, -size, size * 2, size * 2); g.restore();
}
// The traps of plants that eat insects, at the end of their stalk at 0,0: the two toothed halves of the
// flytrap, the sticky leaf of a sundew, the jar of a pitcher plant. Green ones are shut or still growing.
export function trap(g, form, c, seed) {
  const shut = isGreen(c) || c[1] > c[0] * 0.92, side = seed > 0.5 ? 1 : -1; g.lineCap = "round";
  if (form === "sundew") {
    g.save(); g.rotate(side * 0.4); ball(g, 0, -0.5, 0.42, 0.72, blend(c, [120, 160, 70], 0.55)); g.lineWidth = 0.05;
    for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, x = cos(a) * 0.42, y = -0.5 + sin(a) * 0.72, X = cos(a) * 0.86, Y = -0.5 + sin(a) * 1.14; g.strokeStyle = css(c); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); oval(g, X, Y, 0.10, 0.10); g.fillStyle = css(pale(c, 0.35)); g.fill(); }
    g.restore(); return;
  }
  if (form === "pitcher") {
    const h = 3.4, w = 0.72, skin = blend(c, [110, 150, 70], 0.35), f = g.createLinearGradient(-w, 0, w, 0); f.addColorStop(0, css(dark(skin, 0.35))); f.addColorStop(0.4, css(pale(skin, 0.18))); f.addColorStop(1, css(dark(skin, 0.45)));
    g.save(); g.rotate(side * 0.08); g.fillStyle = f; g.beginPath(); g.moveTo(-0.16, 0); g.bezierCurveTo(-w * 1.5, -h * 0.25, -w * 0.7, -h * 0.6, -w, -h); g.lineTo(w, -h); g.bezierCurveTo(w * 0.7, -h * 0.6, w * 1.5, -h * 0.25, 0.16, 0); g.fill();
    if (!shut) { oval(g, 0, -h, w, 0.24); g.fillStyle = css(dark(c, 0.7)); g.fill(); g.strokeStyle = css(pale(c, 0.25)); g.lineWidth = 0.16; g.stroke(); }
    ball(g, side * -0.3, -h - (shut ? 0.1 : 0.62), 0.86, 0.26, skin, side * (shut ? 0 : 0.45)); g.restore(); return;
  }
  const open = shut ? 0.12 : 0.62, r = 1.05;
  for (const s of [-1, 1]) {
    g.save(); g.rotate(s * open); g.strokeStyle = css(blend(c, [150, 180, 80], 0.6)); g.lineWidth = 0.07;
    for (let k = 0; k < 8; k++) { const a = -2.3 + k * 0.21, x = cos(a) * r * 0.5, y = -r * 0.85 + sin(a) * r * 0.85; g.beginPath(); g.moveTo(x * 0.9, y); g.lineTo(x * 1.05 - s * 0.16, y - 0.42); g.stroke(); }
    ball(g, 0, -r * 0.85, r * 0.52, r * 0.85, blend([120, 158, 66], c, s < 0 ? 0.9 : 0.55), 0, 0.12); g.restore();
  }
}
// Fruit of its real width, hanging at 0,0: berries in a bunch, bananas, long ones, cotton or a round one.
export function harvest(g, sp, c, many, seed) {
  const name = sp ? plain(sp.name) : "", w = fruitWidth(sp);
  if (/bananeira/.test(name)) { g.strokeStyle = css(c); g.lineCap = "round"; for (let k = 0; k < 6; k++) { const s = (k % 2 ? 1 : -1) * (0.35 + (k >> 1) * 0.22), y = 0.3 + (k >> 1) * 0.75; g.strokeStyle = css(k % 3 ? c : dark(c, 0.14)); g.lineWidth = 0.5; g.beginPath(); g.moveTo(s * 0.4, y); g.quadraticCurveTo(s * 2.6, y + 0.2, s * 2.7, y - 1); g.stroke(); } return; }
  if (/algodoeiro|barriguda|sumauma/.test(name)) { g.drawImage(front("pompom", c.map(v => v | 0), 1), -w / 2, -w / 2, w, w); return; }
  if (w < 1) { const n = Math.min(9, 2 + many); for (let k = 0; k < n; k++) { const a = k * 2.4 + seed * 6, d = Math.sqrt(k / n) * w * 1.5; ball(g, cos(a) * d * 0.8, sin(a) * d + d * 0.5, w / 2, w / 2, k % 3 ? c : dark(c, 0.16), 0, 0.3); } return; }
  const long = /cacau|mamoeiro|abacateiro|pereira|mangueira|pimenteira|jaqueira/.test(name) ? 1.35 : 1; ball(g, 0, w * long / 2, w / 2 / Math.sqrt(long), w / 2 * long, c, 0, 0.28); g.strokeStyle = "#5a4326"; g.lineWidth = 0.13; g.beginPath(); g.moveTo(0, -0.25); g.lineTo(0, 0.2); g.stroke();
}
