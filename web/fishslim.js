// The candiru: a slim catfish as clear as glass. Muscles in chevrons, the spine, the red gills and the belly
// full of blood show through the skin; spines on the gill cover hold it in place.
import { sin, cos, css, chance, oval } from "./paint.js";
import { sheet, relief, rays, swim, wetEye, through, line } from "./fishkit.js";

const half = X => X > 70 ? 13.5 * Math.sqrt(Math.max(0, 1 - ((X - 70) / 58) ** 2.4)) : 13.5 - Math.max(0, 40 - X) * 0.045;
export function candiru(g, s, p) {
  const t = p.t || 0, amp = 9 + 18 * p.go;
  const pic = sheet("candiru", 300, 100, x => {
    const fin = { c: "#d8c8bc", e: "#fff8f0", a: 0.6, w: 0.8 }; rays(x, 11, v => [-52 - v * 24, -8.6], v => [-62 - v * 28, -24 + v * 9], fin); rays(x, 11, v => [-46 - v * 26, 8.6], v => [-58 - v * 28, 23 - v * 8], fin); rays(x, 14, v => [-110, -7 + v * 14], v => { const a = (v - 0.5) * 0.9; return [-114 - cos(a) * 25, sin(a) * 27]; }, fin); rays(x, 6, v => [-20 - v * 6, 9], v => [-32 - v * 7, 20 - v * 4], fin);
    relief(x, [-114, -18, 130, 18], q => {
      const P = []; for (let X = -112; X <= 126; X += 14) P.push([X, -half(X)]); P.push([128, 1]); for (let X = 126; X >= -112; X -= 14) P.push([X, half(X) * (X > 100 ? 0.8 : 1)]); through(q, P); q.clip();
      const f = q.createLinearGradient(0, -14, 0, 14); f.addColorStop(0, "#a89484"); f.addColorStop(0.35, "#d8c4b4"); f.addColorStop(0.7, "#f0e0d6"); f.addColorStop(1, "#fcf4ee"); q.fillStyle = f; q.fillRect(-130, -30, 270, 60);
      q.save(); q.filter = `blur(${2.4 * q.getTransform().a}px)`; through(q, [[74, 3], [40, 1], [4, 3], [-24, 6], [4, 12], [44, 13], [70, 11]]); q.fillStyle = "rgba(176,28,30,.82)"; q.fill(); oval(q, 80, 2, 8, 7); q.fillStyle = "rgba(206,44,52,.75)"; q.fill(); q.restore();
      for (let i = 0; i < 44; i++) { const X = 70 - i * 4.1; line(q, [X, -13, X - 4, -5, X, 0, X - 4, 5, X, 13], 0.9, "rgba(130,84,74,.34)"); } line(q, [84, -2, 0, -1.4, -112, 0], 2, "rgba(120,66,60,.5)"); line(q, [84, -3.4, 0, -2.8, -112, -1.2], 0.9, "rgba(255,250,244,.7)"); line(q, [78, 6, 40, 5, -10, 7], 1.2, "rgba(110,10,16,.6)");
      const r = chance("candiru"); for (let i = 0; i < 260; i++) { oval(q, -108 + r() * 232, -13 + r() * r() * 18, 0.5 + r() * 0.7, 0.5 + r() * 0.5); q.fillStyle = "rgba(60,42,36,.5)"; q.fill(); } oval(q, 114, -7, 1.7, 1.2); q.fillStyle = "rgba(60,30,30,.8)"; q.fill();
      q.beginPath(); q.ellipse(84, 2, 9, 10.5, 0, 1.8, 4.5); q.strokeStyle = "rgba(90,40,36,.6)"; q.lineWidth = 1.5; q.stroke();
    }, { round: 12, gloss: 1.2, tight: 40, grain: "skin", rough: 0.3 });
    for (let i = 0; i < 6; i++) line(x, [80 - i * 0.8, 8 + i * 0.6, 74 - i * 1.6, 11 + i * 0.8], 1.2, "#8c5c48"); rays(x, 7, v => [72 - v * 5, 8], v => [56 - v * 8, 20 - v * 6], fin);
    wetEye(x, 104, -7.4, 2.9, "#c8b890"); line(x, [127, 4, 121, 7, 114, 8], 1.3, "rgba(80,30,28,.7)");
  });
  swim(g, pic, u => sin(p.ph - (1 - u) * 5.4) * amp * (0.12 + (1 - u) ** 1.2) + sin(t * 0.8) * 2, 34);
  const n = sin(p.ph) * amp * 0.036; for (const [a, l] of [[-7, 24], [4, 19], [11, 13]]) line(g, [122, 4 + n, 130, 5 + a * 0.4 + n, 122 + l, 6 + a * 1.2 + sin(t * 1.6 + a) * 2 + n], 1.3, "rgba(236,214,200,.95)");
}
