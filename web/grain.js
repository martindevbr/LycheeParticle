// Fine relief of real surfaces, as tiles of heights (0..1) that repeat. relief() of fishkit.js bends the light
// with them. skin: folds and pores; bead: wet granules of a frog; pit: rows of punctures in the shell of a
// beetle; dust: the overlapping scales of a wing; plate: fine net of the shell of ants, crabs and scorpions.
import { chance } from "./paint.js";
export const N = 256; const kept = {};
const tile = f => { const t = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t[y * N + x] = f(x, y); return t; };
const lattice = (n, seed) => { const r = chance(seed), g = Float32Array.from({ length: n * n }, r), s = n / N, m = v => v * v * (3 - 2 * v); return (x, y) => { const X = x * s, Y = y * s, i = X | 0, j = Y | 0, u = m(X - i), v = m(Y - j), a = g[(j % n) * n + i % n], b = g[(j % n) * n + (i + 1) % n], c = g[(j + 1) % n * n + i % n], d = g[(j + 1) % n * n + (i + 1) % n]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }; };
// Distance to the nearest and second nearest of n * n jittered points.
const cells = (n, seed, loose = 0.8) => { const r = chance(seed), P = Array.from({ length: n * n }, () => [0.5 + (r() - 0.5) * loose, 0.5 + (r() - 0.5) * loose, r()]), s = n / N; return (x, y) => { const X = x * s, Y = y * s, i = X | 0, j = Y | 0; let a = 9, b = 9, id = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = P[(j + q + n) % n * n + (i + p + n) % n], d = Math.hypot(i + p + o[0] - X, j + q + o[1] - Y); if (d < a) { b = a; a = d; id = o[2]; } else if (d < b) b = d; } return [a, b, id]; }; };
const MAKE = {
  skin() { const a = lattice(8, "g1"), b = lattice(32, "g2"), c = lattice(96, "g3"); return tile((x, y) => a(x, y) * 0.45 + b(x, y) * 0.3 + c(x, y) * 0.25); },
  bead() { const c = cells(34, "g4"), a = lattice(10, "g5"); return tile((x, y) => { const [d, , id] = c(x, y); return Math.sqrt(Math.max(0, 1 - (d / (0.4 + id * 0.24)) ** 2)) * (0.45 + id * 0.5) * 0.8 + a(x, y) * 0.2; }); },
  pit() { const a = lattice(12, "g6"), b = lattice(64, "g7"), r = chance("g8"), J = Array.from({ length: 4096 }, r); return tile((x, y) => { const row = y / 16 | 0, u = x / 8 + J[row] * 1, i = u | 0, dx = (u - i - 0.5) * 8 + (J[(row * 41 + i) % 4096] - 0.5) * 2, dy = y % 16 - 8, d = Math.hypot(dx, dy); return 0.62 + a(x, y) * 0.2 + b(x, y) * 0.18 - Math.max(0, 1 - d / 3) * 0.75 - Math.max(0, 1 - Math.abs(dy) / 2.2) * 0.22; }); },
  dust() { const r = chance("g9"), J = Array.from({ length: 8192 }, r), a = lattice(16, "g10"); return tile((x, y) => { const c = x >> 2, o = c & 1 ? 2 : 0, v = (y + o) / 4, j = v | 0, id = J[(c * 97 + j % 64 * 131) % 8192]; return 0.35 + (1 - (v - j)) * 0.2 + id * 0.3 + a(x, y) * 0.15 - (x % 4 === 0 ? 0.12 : 0); }); },
  plate() { const c = cells(44, "g11", 0.9), a = lattice(10, "g12"), b = lattice(40, "g13"); return tile((x, y) => { const [d, e] = c(x, y); return Math.min(1, (e - d) * 2.4) * 0.35 + a(x, y) * 0.4 + b(x, y) * 0.25; }); },
};
export const grain = k => kept[k] ||= MAKE[k]();
