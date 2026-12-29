// Drops in the air. The engine only tells in which cells they are: here each one is followed from picture to
// picture, which gives it a speed. It glides between the cells and is drawn as what it is at that speed: a
// round bead at the top of its arc, a stretched drop on its way, a streak when it falls fast. Liquids that fall
// together mix: neighbours take on each other's colour, and a thread joins those that are near and equally fast,
// as in a jet that is just breaking up (Plateau and Rayleigh).
const NEAR = 5, FIELD = 8;      // how far from the expected place a drop is looked for; cells of a field of the index

const colorOf = v => [v & 255, v >> 8 & 255, v >> 16 & 255], liquid = o => o.color >>> 29 === 2;

export function makeSpray() {
  let list = [], landed = [], w = 0, seeds = 0, last = 0;

  // found: x, y, colour of each drop, one after the other; steps: ticks since the last picture
  function push(found, steps, wide) {
    if (wide !== w) { list = []; w = wide; } landed = []; if (!steps) return;
    const fields = new Map(), key = (x, y) => (y / FIELD | 0) * 4096 + (x / FIELD | 0), now = [];
    for (const o of list) { o.taken = false; o.px = o.x + o.vx * steps; o.py = o.y + o.vy * steps; const k = key(o.px, o.py), f = fields.get(k); if (f) f.push(o); else fields.set(k, [o]); }
    for (let k = 0; k < found.length; k += 3) {
      const x = found[k], y = found[k + 1]; let best = null, far = NEAR * NEAR;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of fields.get(key(x + a * FIELD, y + b * FIELD)) || []) { const d = (o.px - x) ** 2 * 4 + (o.py - y) ** 2; if (!o.taken && d < far) { far = d; best = o; } }
      if (!best) { now.push({ x, y, sx: x, sy: y, vx: 0, vy: 0.8, color: found[k + 2], tone: colorOf(found[k + 2]), next: null, seed: seeds = (seeds + 0.618) % 1, new: true }); continue; }
      const o = best, blend = o.new ? 0.7 : 0.45; o.taken = true; o.new = false;
      o.vx += ((x - o.x) / steps - o.vx) * blend; o.vy += ((y - o.y) / steps - o.vy) * blend; o.x = x; o.y = y; o.color = found[k + 2]; now.push(o);
    }
    for (const o of list) if (!o.taken && !o.new && o.vy > 0.2) landed.push(o);      // it met something
    const cells = new Map(); for (const o of now) { o.next = null; const k = key(o.x, o.y), f = cells.get(k); if (f) f.push(o); else cells.set(k, [o]); }
    for (const o of now) {
      if (!liquid(o)) continue; const sum = [0, 0, 0]; let n = 0, best = 16;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cells.get(key(o.x + a * FIELD, o.y + b * FIELD)) || []) { if (q === o || !liquid(q)) continue; const d = (q.x - o.x) ** 2 * 3 + (q.y - o.y) ** 2; if (d > 36) continue; n++; for (let c = 0; c < 3; c++) sum[c] += q.tone[c]; if (d < best && q.y > o.y && (q.vx - o.vx) ** 2 + (q.vy - o.vy) ** 2 < 0.5) { best = d; o.next = q; } }
      const own = colorOf(o.color); for (let c = 0; c < 3; c++) o.tone[c] += (own[c] - o.tone[c]) * 0.08 + (n ? (sum[c] / n - o.tone[c]) * 0.35 : 0);
    }
    list = now;
  }

  function draw(g, t, z, day, inside) {
    const dt = Math.max(0, Math.min(0.06, t - last)), pull = 1 - Math.exp(-dt * 22); last = t; if (!list.length) return;
    const dark = 0.55 + 0.45 * day, plain = z < 5; g.globalAlpha = 1; g.lineCap = "round";
    for (const o of list) {
      o.sx += (o.x - o.sx) * pull; o.sy += (o.y - o.sy) * pull; if (!inside(o.sx, o.sy)) continue;
      const R = o.color & 255, G = o.color >> 8 & 255, B = o.color >> 16 & 255, water = liquid(o);
      if (!water && Math.min(R, B) > 165) { g.fillStyle = "rgba(246,250,255,.95)"; g.beginPath(); g.arc(o.sx, o.sy, Math.max(1.5 / z, 0.34), 0, 7); g.fill(); continue; }      // snow
      if (!water && !plain) {      // a cell of sand or earth: a pinch of small grains that drift apart a little
        for (let k = 0; k < 5; k++) { const e = (o.seed * 7.3 + k * 0.618) % 1, turn = k * 2.4 + o.seed * 6, r = 0.18 + 0.34 * e, m = (0.72 + 0.4 * e) * dark, s = Math.max(1.2 / z, 0.13 + 0.07 * e); g.fillStyle = `rgb(${R * m | 0},${G * m | 0},${B * m | 0})`; g.fillRect(o.sx + Math.cos(turn) * r - o.vx * e * 0.6 - s / 2, o.sy + Math.sin(turn) * r - o.vy * e * 0.6 - s / 2, s, s); }
        continue;
      }
      const speed = Math.hypot(o.vx, o.vy), size = Math.max(0.9 / z, 0.20 + o.seed * o.seed * 0.34), long = 1 + Math.min(4.5, speed * 1.5), thin = size / Math.sqrt(1 + speed * 0.6), turn = speed > 0.05 ? Math.atan2(o.vy, o.vx) : Math.PI / 2;
      const tone = water ? o.tone.map((v, k) => v * 0.55 + [178, 212, 230][k] * 0.45) : [R, G, B], body = tone.map(v => v * dark | 0);
      if (o.next && !plain) { const q = o.next, far = Math.hypot(q.sx - o.sx, q.sy - o.sy), a = 1 - far / 5; if (a > 0) { g.strokeStyle = `rgba(${body},${0.55 * a})`; g.lineWidth = Math.max(0.12, thin * 1.5 * a); g.beginPath(); g.moveTo(o.sx, o.sy); g.quadraticCurveTo(o.sx, (o.sy + q.sy) / 2, q.sx, q.sy); g.stroke(); } }
      g.save(); g.translate(o.sx, o.sy); g.rotate(turn);
      g.fillStyle = `rgba(${body},${water ? 0.72 : 0.95})`; g.beginPath();
      g.arc(0, 0, thin, -1.571, 1.571); g.quadraticCurveTo(-size * long * 0.5, thin * 0.75, -size * long, 0); g.quadraticCurveTo(-size * long * 0.5, -thin * 0.75, 0, -thin); g.fill();      // round in front, a tail behind
      if (!plain) { g.fillStyle = `rgba(255,255,255,${0.85 * dark})`; g.rotate(-turn); g.beginPath(); g.arc(-thin * 0.32, -thin * 0.38, thin * 0.30, 0, 7); g.fill(); }
      g.restore();
    }
  }
  function slide(dx, dy) { for (const l of [list, landed]) for (const o of l) { o.x += dx; o.sx += dx; o.y += dy; o.sy += dy; } }
  return { push, draw, slide, get landed() { return landed; } };
}
