// The open surface of water as a line that swings: one height for each column over the level that plants.js found.
//   h'' = c² h_xx + a h_xxxx - damping,   c² = g · depth (up to a limit)
// The second term makes short waves run slower than long ones, so one knock becomes a train of rings that
// opens out, as in deep water. Waves run through each other and come back from walls. Nothing here changes the
// engine: shader and drops only read `shown`.
import { shift } from "./slide.js";
const STEP = 1 / 120, SPEED2 = 620, SPREAD = 0.11, MOST = 4.6;

export function makeWaves() {
  let w = 0, h = new Float32Array(0), v = h, shown = h, curve = h, owed = 0, last = 0, alive = false, far = 0;      // far: how much the window has slid, so that the swell keeps its place

  // The surface of plants.js: [row laid flat or -99, difference to the line] of each column. deep(x, row) tells how much
  // water stands there: a thin sheet on the land has no tall wave, and where the water ends or steps down none either.
  let least = new Float32Array(0), rest = least;
  function bed(s, deep) {
    if (least.length !== w) { least = new Float32Array(w); rest = new Float32Array(w); }
    for (let x = 0; x < w; x++) least[x] = s[x * 2] > 0 ? deep(x, s[x * 2] + s[x * 2 + 1]) : 0;
    const end = (a, b) => s[b * 2] > 0 ? !open(s, a, b) : s[b * 2] === -50;
    let k = 9; for (let x = 0; x < w; x++) { k = s[x * 2] <= 0 ? 9 : x && end(x, x - 1) ? 0 : k + 1; rest[x] = k; }
    k = 9; for (let x = w - 1; x >= 0; x--) { k = s[x * 2] <= 0 ? 9 : x < w - 1 && end(x, x + 1) ? 0 : k + 1; rest[x] = Math.min(rest[x], k); }
  }
  const most = x => Math.min(MOST, 0.12 + 0.50 * least[x]) * Math.min(1, rest[x] / 7);
  function push(surface, deep) { if (surface.length !== w * 2) { w = surface.length / 2; h = new Float32Array(w); v = new Float32Array(w); curve = new Float32Array(w); shown = new Float32Array(w * 2); alive = false; } if (deep) bed(surface, deep); }
  const open = (s, a, b) => s[b * 2] > 0 && Math.abs(s[a * 2] + s[a * 2 + 1] - s[b * 2] - s[b * 2 + 1]) < 4;

  // A knock from above: pushed down over `wide` cells and up beside it, so that no water is made or lost.
  function knock(x, wide, speed) {
    const R = Math.max(1.2, wide), a = Math.max(0, Math.floor(x - R * 4)), b = Math.min(w - 1, Math.ceil(x + R * 4)); let sum = 0; if (b < a) return;
    for (let k = a; k <= b; k++) { const u = (k + 0.5 - x) / R; sum += (1 - u * u) * Math.exp(-u * u / 2); }
    for (let k = a; k <= b; k++) { const u = (k + 0.5 - x) / R; v[k] += speed * ((1 - u * u) * Math.exp(-u * u / 2) - sum / (b - a + 1)); } alive = true;
  }

  // Beside water that is shown as it is (-50) the line does not swing, or it would come loose from it.
  // Wind waves: three trains of Gerstner's waves, with sharp crests and wide hollows. They need room to grow, so a
  // pool has ripples and a sea has swell. Drawn only: the engine keeps its level.
  const TRAINS = [[0.085, 0.50, 0], [0.151, 0.31, 1.7], [0.29, 0.19, 4.1]]; let room = new Float32Array(0), wind = 0;
  function reach(s) { if (room.length !== w) room = new Float32Array(w); for (let a = 0; a < w; a++) { if (s[a * 2] <= 0) { room[a] = 0; continue; } let b = a; while (b < w && s[b * 2] > 0) b++; for (let k = a; k < b; k++) room[k] = Math.min(1, (b - a) / 260) * Math.min(1, (k - a) / 14, (b - 1 - k) / 14); a = b; } }
  const swell = (x, t) => { let y = 0; for (const [k, a, p] of TRAINS) { const th = k * x - Math.sqrt(320 * k) * 0.55 * t * (wind < 0 ? -1 : 1) + p, c = Math.cos(th); y -= a * (c + 0.32 * (2 * c * c - 1)); } return y; };
  // Water clings to what it touches and stands a little higher there.
  const cling = (s, x) => { for (let k = 1; k < 4; k++) if (x >= k && s[(x - k) * 2] === -99 || x + k < w && s[(x + k) * 2] === -99) return [0.42, 0.18, 0.07][k - 1]; return 0; };
  const calm = (s, x) => { for (let k = 1; k < 9; k++) if (s[(x - k) * 2] === -50 || s[(x + k) * 2] === -50) return (k - 1) / 8; return 1; };

  function step(t, s) {
    owed = Math.min(0.08, owed + Math.max(0, t - last)); last = t; if (!w || s.length !== w * 2) return 0; let top = 0;
    if (alive) for (; owed >= STEP; owed -= STEP) {
      for (let x = 0; x < w; x++) { if (s[x * 2] <= 0) { curve[x] = h[x] = v[x] = 0; continue; } const l = x && open(s, x, x - 1) ? h[x - 1] : h[x], r = x < w - 1 && open(s, x, x + 1) ? h[x + 1] : h[x]; curve[x] = l + r - 2 * h[x]; }
      for (let x = 0; x < w; x++) { if (s[x * 2] <= 0) continue; const l = x && s[x * 2 - 2] > 0 ? curve[x - 1] : curve[x], r = x < w - 1 && s[x * 2 + 2] > 0 ? curve[x + 1] : curve[x], fourth = l + r - 2 * curve[x]; v[x] = (v[x] + SPEED2 * Math.min(1, (least[x] + 0.6) / 8) * STEP * (curve[x] + SPREAD * fourth)) * (0.9935 + 0.0033 * Math.min(1, least[x] / 8)) + curve[x] * 0.06; }
      for (let x = 0; x < w; x++) { const m = most(x), y = h[x] + v[x] * STEP; h[x] = Math.max(-m, Math.min(m, y)); if (h[x] !== y) v[x] *= 0.5; }
    } else owed = 0;
    // no wall of water: from column to column the line rises by a little at most
    if (alive) { const lean = x => 0.85 + 2.1 * Math.max(0, Math.min(1, (least[x] - 2) / 6)); for (let x = 1; x < w; x++) if (s[x * 2] > 0 && s[x * 2 - 2] > 0) h[x] = Math.max(h[x - 1] - lean(x), Math.min(h[x - 1] + lean(x), h[x])); for (let x = w - 2; x >= 0; x--) if (s[x * 2] > 0 && s[x * 2 + 2] > 0) h[x] = Math.max(h[x + 1] - lean(x), Math.min(h[x + 1] + lean(x), h[x])); }
    reach(s); const blow = Math.min(1, Math.abs(wind) * 1.4 + 0.30);
    for (let x = 0; x < w; x++) { const still = s[x * 2] > 0 ? calm(s, x) : 0; shown[x * 2] = s[x * 2]; shown[x * 2 + 1] = s[x * 2 + 1] + (still ? (h[x] + swell(x - far, t) * room[x] * Math.min(1, least[x] / 5) * blow * 1.15 - cling(s, x)) * still : 0); top = Math.max(top, Math.abs(h[x]), Math.abs(v[x]) * 0.02); }
    if (top < 0.004) { h.fill(0); v.fill(0); alive = false; } return top;
  }
  function slide(dx) { for (const a of [h, v, room]) if (a.length === w) shift(a, w, 1, dx, 0); if (shown.length === w * 2) shift(shown, w, 1, dx, 0, 0, 2); far += dx; }
  return { push, knock, step, slide, set wind(v) { wind += ((v || 0) - wind) * 0.05; }, get shown() { return shown; }, get alive() { return alive; } };
}
