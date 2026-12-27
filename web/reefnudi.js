// Sea slugs with a mantle, seen from the side: a wet dome with a wavy skirt over a foot that ends in a tail,
// two clubs of thin leaves that smell the water (rhinophores) and a flower of gills. And the planarian.
import { sin, cos, css, dark, pale, blend, chance, oval } from "./paint.js";
import { sheet, lay, relief, rope, through, mottle, line } from "./fishkit.js";

const DORIDS = {      // skin, bands along the back, spots, rim, club and gill, foot
  lesma_mar: { c: "#2c48b4", low: "#18286c", bands: [["#e8c838", 1.7, 0.24], ["#e8c838", 1.4, 0.56]], spots: "#f0d040", rim: ["#f0c828", "#f8f4e0"], club: "#e86830", gill: ["#3c5cc8", "#e87840"], foot: "#5c78d0" },
  cromodoris: { c: "#5a8ce0", low: "#3860b8", bands: [["#0c1230", 6, 0.16], ["#dce8fc", 2.4, 0.33], ["#0c1230", 6.6, 0.5], ["#dce8fc", 2, 0.72]], rim: ["#f08c1c", "#fff4dc"], club: "#f08420", gill: ["#f09830", "#e06c10"], foot: "#a8c4f0" },
};
const top = u => 30 - 46 * sin(Math.PI * Math.min(1, 0.03 + u * 0.96)) ** 0.55 * (0.82 + 0.18 * sin(u * 3)), hem = u => { const y = 42 + 3.4 * sin(u * 24) + 2.2 * sin(u * 41 + 1), t = top(u); return t + 3 + (y - t - 3) * Math.sqrt(Math.min(1, u / 0.09, (1 - u) / 0.06)); };      // u 0 tail end .. 1 head
const X = u => -98 + u * 204;
export const isDorid = key => !!DORIDS[key];
export function dorid(g, s, p) {
  const k = DORIDS[s.key], t = p.t || 0, crawl = u => sin(p.ph - u * 7) * (0.8 + 2.2 * p.go), at = u => [-128 + u * 256, crawl(u) * 0.7];
  rope(g, sheet("dorid foot " + s.key, 256, 150, x => relief(x, [-126, 30, 108, 66], q => { through(q, [[-124, 62], [-98, 50], [-50, 38], [60, 36], [100, 44], [106, 56], [92, 63], [0, 64], [-80, 64]]); q.fillStyle = css(k.foot); q.fill(); q.globalCompositeOperation = "source-atop"; mottle(q, s.key, [-120, 36, 100, 64], 40, 9, 0.25); line(q, [-122, 61, -80, 62, 0, 62, 92, 61], 2.6, css(k.rim[0], 0.9)); }, { round: 13, gloss: 1, rough: 0.4 })), 16, at);
  const club = sheet("club " + s.key, 26, 60, x => relief(x, [-9, -26, 9, 26], q => { through(q, [[-3.6, 25], [-4, 8], [-7, -4], [-5, -18], [0, -25], [5, -18], [7, -4], [4, 8], [3.6, 25]]); q.fillStyle = css(k.club); q.fill(); q.globalCompositeOperation = "source-atop"; for (let i = 0; i < 8; i++) { line(q, [-8, -18 + i * 3.4, 0, -16 + i * 3.4, 8, -18 + i * 3.4], 1.2, css(dark(k.club, 0.5), 0.8)); line(q, [-8, -16.6 + i * 3.4, 0, -14.6 + i * 3.4, 8, -16.6 + i * 3.4], 0.9, css(pale(k.club, 0.5), 0.8)); } }, { round: 6, gloss: 1.1 }));
  const horn = far => { g.save(); g.translate(74 + far * 13, 2 + crawl(0.8) + far * 2); g.rotate(0.24 + far * 0.2 + sin(t * 0.9 + far * 1.4) * 0.09); g.scale(far ? 0.9 : 1, far ? 0.92 : 1); lay(g, club, 0, -21); g.restore(); };
  // a gill: an axis with two rows of leaflets
  const gill = sheet("gill plume " + s.key, 44, 26, x => { for (let i = 0; i < 13; i++) for (const d of [-1, 1]) { const u = i / 12, l = 7.4 * sin(0.7 + u * 2.2); line(x, [-19 + u * 36, 0, -16 + u * 36, d * l * 0.7, -13 + u * 36, d * l], 1.5, css(blend(pale(k.gill[0], 0.35), k.gill[1], u), 0.95)); } line(x, [-21, 0, 0, 0.6, 19, 0], 2.6, css(k.gill[1])); line(x, [-20, -0.8, 0, -0.2, 17, -0.6], 0.9, css(pale(k.gill[1], 0.6), 0.8)); });
  const plume = from => { for (let i = from; i < 9; i += 2) { const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.5 + sin(t * 1.1 + i * 0.8) * 0.07, l = 0.82 + 0.2 * cos((i / 8 - 0.5) * 2); g.save(); g.translate(-60 + cos(a) * 3, 2 + crawl(0.26)); g.rotate(a); g.scale(l, l); lay(g, gill, 20, 0); g.restore(); } };
  horn(1); plume(0);
  rope(g, sheet("dorid " + s.key, 256, 150, x => {
    const edge = (f, n = 34) => Array.from({ length: n + 1 }, (_, i) => [X(i / n), f(i / n)]);
    relief(x, [-104, -24, 112, 50], q => {
      through(q, [...edge(top), ...edge(hem).reverse()]); q.clip(); const f = q.createLinearGradient(0, -18, 0, 46); f.addColorStop(0, css(pale(k.c, 0.12))); f.addColorStop(0.55, css(k.c)); f.addColorStop(1, css(k.low)); q.fillStyle = f; q.fillRect(-130, -40, 260, 120);
      const along = v => edge(u => top(u) + (hem(u) - top(u)) * v + 1.6 * sin(u * 9 + v * 7)); for (const [c, w, v] of k.bands) { through(q, along(v), false); q.strokeStyle = css(c, 0.95); q.lineWidth = w; q.stroke(); }
      if (k.spots) { const r = chance(s.key); for (let i = 0; i < 34; i++) { const u = 0.05 + (i * 0.618 % 1) * 0.9, v = 0.1 + r() * 0.68, Y = top(u) + (hem(u) - top(u)) * v, R = 1.8 + r() * 2.6; oval(q, X(u), Y, R + 1.4, R + 1); q.fillStyle = css(dark(k.c, 0.5), 0.7); q.fill(); oval(q, X(u), Y, R, R * 0.85); q.fillStyle = css(k.spots); q.fill(); } }
      mottle(q, s.key, [-100, -20, 106, 44], 50, 9, 0.16, "190,215,255", "8,12,50"); 
    }, { round: 21, gloss: 1.15, tight: 44, grain: "skin", rough: 0.4, bump: 0.6 });
    for (const [c, w, d] of [[k.rim[1], 5.4, 2.4], [k.rim[0], 3.6, 0.6], [pale(k.rim[0], 0.7), 0.9, 1.4]]) { through(x, edge(u => hem(u) - d), false); x.lineCap = "round"; x.strokeStyle = css(c); x.lineWidth = w; x.stroke(); }      // the coloured hem
    oval(x, X(0.2), top(0.2) + 7, 12, 4.4); x.fillStyle = css(dark(k.c, 0.6), 0.7); x.fill();
  }), 20, at);
  plume(1); horn(0);
}
export function planarian(g, s, p) {      // flat as a leaf, it glides: the gut with its branches shows through the skin
  const c = "#7c6448", W = u => 15.5 * Math.min(1, (u + 0.01) * 5) ** 0.6 * (u > 0.84 ? 1 - (u - 0.84) * 1.1 : 1), pic = sheet("planarian " + s.key, 250, 74, x => {
    const L = []; for (let i = 0; i <= 17; i++) L.push([-118 + i * 12, -W(i / 20)]); const side = [...L, [88, -13], [93, -23], [101, -14], [112, -5]], P = [...side, [115, 0], ...side.map(([a, b]) => [a, -b]).reverse()];
    relief(x, [-120, -26, 118, 26], q => {
      through(q, P); q.clip(); q.fillStyle = css(c); q.fillRect(-130, -40, 260, 80); q.save(); q.filter = `blur(${2 * q.getTransform().a}px)`; through(q, P); q.strokeStyle = css("#d8c4a0", 0.75); q.lineWidth = 7; q.stroke(); q.restore();
      const r = chance(s.key), gut = "#3a2818", twig = (X, Y, a, l, w) => { const x2 = X + cos(a) * l, y2 = Y + sin(a) * l; line(q, [X, Y, (X + x2) / 2 + r() * 2, (Y + y2) / 2, x2, y2], w, css(gut, 0.62)); if (w > 1) for (const d of [-0.7, 0.6]) twig(X + cos(a) * l * 0.55, Y + sin(a) * l * 0.55, a + d, l * 0.5, w * 0.6); };
      line(q, [84, 0, 50, 0.6, 10, 0], 4, css(gut, 0.6)); for (const d of [-1, 1]) line(q, [10, 0, -10, d * 4.4, -60, d * 4.6, -106, d * 2], 3, css(gut, 0.6)); for (let i = 0; i < 9; i++) for (const d of [-1, 1]) twig(76 - i * 8, 0, d * (1.35 + r() * 0.2), 10, 1.9); for (let i = 0; i < 13; i++) for (const d of [-1, 1]) twig(4 - i * 8.4, d * 4.5, d * (1.8 + r() * 0.2), 8, 1.6);
      throat(q); mottle(q, s.key, [-116, -20, 112, 20], 60, 5, 0.3, "230,210,170", "40,26,14"); for (let i = 0; i < 420; i++) { oval(q, -116 + r() * 230, -22 + r() * 44, 0.5 + r() * 0.8, 0.5 + r() * 0.6); q.fillStyle = r() < 0.6 ? "rgba(40,26,16,.6)" : "rgba(240,222,186,.55)"; q.fill(); }
    }, { round: 11, depth: 0.7, gloss: 1.1, tight: 40, grain: "skin", rough: 0.5 });
    for (const d of [-1, 1]) { oval(x, 95, d * 5, 3.6, 3); x.fillStyle = "rgba(244,232,206,.9)"; x.fill(); x.beginPath(); x.arc(94.4, d * 4.4, 2, d > 0 ? -2.4 : -0.6, d > 0 ? 0.6 : 2.4); x.lineWidth = 1.7; x.strokeStyle = "#0c0a0c"; x.stroke(); }
  });
  g.save(); g.translate(0, 51); g.scale(1, 0.66); rope(g, pic, 22, u => [-120 + u * 240, sin(p.ph - u * 5) * 4 * (0.4 + p.go) + 5 * sin((p.t || 0) * 0.6 + u * 3) - Math.max(0, u - 0.86) * 46 * (1 + sin((p.t || 0) * 0.8))]); g.restore();
}
// the pharynx, a pale tube in the middle of the body
function throat(q) { oval(q, -16, 0, 17, 4.6); q.fillStyle = "rgba(236,214,176,.8)"; q.fill(); oval(q, -16, 0, 13, 2.2); q.fillStyle = "rgba(150,110,76,.6)"; q.fill(); }
