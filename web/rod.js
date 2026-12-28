// The fishing rod: a cane from the top of the window, a line that hangs and slants after it, a float where it
// goes into the water, and the hook with its worm. hook: [x, y, id of the fish or 0, pull] in cells.
let tip = null, sway = 0, was = 0, dip = 0;
export function drawRod(g, hook, X, Y, z, W, ratio, cell, ms, t) {
  const [hx, hy, fish, pull] = hook, x = X(hx), y = Y(hy), ease = k => 1 - Math.exp(-ms / k);
  if (!tip) { tip = x; was = x; }
  sway += (x - was) * 0.5; was = x; sway *= Math.exp(-ms / 260); tip += (x - tip) * ease(120); dip += (pull - dip) * ease(70);
  // where the line meets the water
  let top = null; if (cell(hx, hy) === 2) { let v = Math.floor(hy); while (v > 0 && cell(hx, v - 1) === 2) v--; if (cell(hx, v - 1) === 0) top = v; }
  const load = fish ? 0.45 + dip * 0.55 : dip * 0.35, high = Math.min(86, y - 36, top == null || Y(top) < 70 ? 86 : Y(top) - 58), tx = tip, ty = high + load * 34 + (fish ? Math.sin(t * 21) * dip * 4 : 0), left = tx > W * 0.55 ? -1 : 1, hxx = tx - left * Math.min(330, W * 0.4), hyy = -34;
  g.setTransform(ratio, 0, 0, ratio, 0, 0); g.lineCap = "round"; g.lineJoin = "round";
  // the cane: thick at the hand, thin at the tip, more bent the harder it is pulled
  const mx = hxx + (tx - hxx) * 0.62, my = hyy + (ty - hyy) * 0.2 - load * 26;
  for (const [c, more] of [["rgba(6,20,24,.45)", 2], ["#8a5a30", 0], ["rgba(255,226,170,.45)", -1.6]]) for (let k = 0; k < 14; k++) {
    const q = v => [(1 - v) ** 2 * hxx + 2 * v * (1 - v) * mx + v * v * tx, (1 - v) ** 2 * hyy + 2 * v * (1 - v) * my + v * v * ty], [a, b] = q(k / 14), [d, e] = q((k + 1) / 14), wide = 6.2 * (1 - k / 14) + 1.3 + more; if (wide < 0.4) continue;
    g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke();
  }
  const slack = fish ? 2 : 9, line = (a, b, c, d, bow) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 - sway * 0.6 + bow, (b + d) / 2, c, d); g.stroke(); };
  g.lineWidth = 1.1; g.strokeStyle = "rgba(240,250,250,.8)";
  if (top != null && Y(top) > ty + 6) {
    const by = Y(top) + Math.sin(t * 1.9) * 1.6 + dip * 13, r = Math.max(4, Math.min(8, z * 0.7)); line(tx, ty, x, by - r * 1.6, slack); g.strokeStyle = "rgba(230,246,250,.45)"; line(x, by + r, x, y, 0);
    g.save(); g.translate(x, by); g.rotate(Math.max(-0.6, Math.min(0.6, sway * 0.01))); g.fillStyle = "#f7f4ee"; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = "#e5452f"; g.beginPath(); g.arc(0, 0, r, Math.PI, 0); g.fill(); g.fillStyle = "#3a2a22"; g.fillRect(-0.9, -r * 1.7, 1.8, r * 0.9); g.restore();
  } else line(tx, ty, x, y, slack);
  if (fish) return;
  const s = Math.max(5, Math.min(13, z * 1.1)); g.save(); g.translate(x, y); g.strokeStyle = "#c9d4d8"; g.lineWidth = Math.max(1.2, s * 0.14);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 0.9); g.arc(-s * 0.36, s * 0.9, s * 0.36, 0, Math.PI * 0.95); g.lineTo(-s * 0.52, s * 0.72); g.stroke();
  g.strokeStyle = "#c86a62"; g.lineWidth = s * 0.3; g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(s * 0.12 + Math.sin(k * 0.9 + t * 5) * s * 0.17, s * 0.35 + k * s * 0.13); g.stroke(); g.restore();
}
export const stow = () => { tip = null; sway = dip = 0; };
