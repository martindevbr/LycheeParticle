// Crates, planks, ropes and chains, drawn in cells: the overlay has already moved and turned the canvas.
const TAU = Math.PI * 2, kept = new Map();

// Wood of a crate or plank, painted once: boards, grain, nails, light from above.
function board(kind, hx, hy) {
  const key = kind + ":" + hx + ":" + hy; if (kept.has(key)) return kept.get(key);
  const k = 16, W = Math.round(hx * 2 * k), H = Math.round(hy * 2 * k), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), crate = kind === 7, rows = crate ? 4 : 1, each = H / rows;
  let n = 7 + kind; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < rows; r++) {
    const y = r * each, warm = 150 + rnd() * 24; g.fillStyle = `rgb(${warm},${warm * 0.72},${warm * 0.45})`; g.fillRect(0, y, W, each);
    for (let i = 0; i < 26; i++) { const at = y + rnd() * each, bend = (rnd() - 0.5) * 7; g.strokeStyle = `rgba(70,38,14,${0.08 + rnd() * 0.2})`; g.lineWidth = 0.6 + rnd() * 1.3; g.beginPath(); g.moveTo(0, at); g.bezierCurveTo(W * 0.3, at + bend, W * 0.6, at - bend, W, at + bend * 0.4); g.stroke(); }
    if (rnd() > 0.3) { const x = W * (0.2 + rnd() * 0.6), m = y + each * 0.5; for (let q = 4; q > 0; q--) { g.strokeStyle = `rgba(58,30,12,${0.5 - q * 0.08})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, m, q * 2.6, q * 1.5, 0, 0, TAU); g.stroke(); } }
    g.fillStyle = "rgba(255,236,200,.22)"; g.fillRect(0, y, W, 1.6); g.fillStyle = "rgba(30,14,4,.5)"; g.fillRect(0, y + each - 1.6, W, 1.6);
  }
  const nail = (x, y) => { g.fillStyle = "#3a3634"; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x - 1, y - 1.4, 1.1, 1.1); };
  if (crate) {
    const e = W * 0.13;
    for (const x of [0, W - e]) { g.fillStyle = "#9c7446"; g.fillRect(x, 0, e, H); g.strokeStyle = "rgba(36,18,6,.55)"; g.lineWidth = 1.5; g.strokeRect(x + 0.7, 0.7, e - 1.4, H - 1.4); for (let r = 0; r < rows; r++) nail(x + e / 2, (r + 0.5) * each); }
  } else for (const x of [W * 0.05, W * 0.95]) nail(x, H / 2);
  g.strokeStyle = "rgba(30,14,4,.6)"; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2);
  kept.set(key, c); return c;
}

export function drawBox(g, kind, hx, hy, angle) {
  g.drawImage(board(kind, hx, hy), -hx, -hy, hx * 2, hy * 2);
  // The side that looks up is lit, wherever the thing has turned to.
  const x = -Math.sin(angle), y = -Math.cos(angle), far = hx * Math.abs(x) + hy * Math.abs(y), l = g.createLinearGradient(x * far, y * far, -x * far, -y * far);
  l.addColorStop(0, "rgba(255,244,214,.26)"); l.addColorStop(0.5, "rgba(255,244,214,0)"); l.addColorStop(1, "rgba(10,8,16,.42)"); g.fillStyle = l; g.fillRect(-hx, -hy, hx * 2, hy * 2);
}

// Everything that hangs together, from tied pairs [x0, y0, x1, y1, kind].
export function drawTies(g, ties) {
  g.lineCap = "round";
  for (const [wide, color] of [[2.1, "#4a3018"], [1.6, "#a87c46"]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); for (const [a, b, c, d, kind] of ties) if (kind !== 10) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }
  g.strokeStyle = "rgba(60,36,14,.7)"; g.lineWidth = 0.28; g.beginPath();
  for (const [a, b, c, d, kind] of ties) {
    const l = Math.hypot(c - a, d - b) || 1, ux = (c - a) / l, uy = (d - b) / l; if (kind === 10) continue;
    for (let s = 0.3; s < l; s += 0.75) { const x = a + ux * s, y = b + uy * s; g.moveTo(x - uy * 0.7 - ux * 0.3, y + ux * 0.7 - uy * 0.3); g.lineTo(x + uy * 0.7 + ux * 0.3, y - ux * 0.7 + uy * 0.3); }
  }
  g.stroke();
  for (const [a, b, c, d, kind] of ties) {
    if (kind !== 10) continue;
    const l = Math.hypot(c - a, d - b) || 1, n = Math.max(1, Math.round(l / 1.7)), turn = Math.atan2(d - b, c - a);
    for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; for (const [w, color] of [[0.62, "#2c3036"], [0.34, "#aab2ba"]]) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.ellipse(a + (c - a) * f, b + (d - b) * f, l / n * 0.66, i & 1 ? 0.22 : 0.72, turn, 0, TAU); g.stroke(); } }
  }
}
