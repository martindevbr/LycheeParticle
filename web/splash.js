// Where something touches the water: rings that run away over the surface, and small drops thrown up when an
// animal, a ball or rain goes through it. push(frame, surface) looks for such places, draw() paints them.
export function makeSplashes() {
  let rings = [], drops = [], before = new Map(), last = 0, w = 0;
  const face = (s, x) => { const k = (x | 0) * 2; return s[k] > 0 ? s[k] + s[k + 1] : null; };

  function push(f, s) {
    if (f.w !== w) { rings = []; drops = []; before.clear(); w = f.w; } if (!f.steps && f.steps !== undefined) return;
    const now = new Map(), touch = (id, x, y, r, soft) => {
      const top = face(s, x), old = before.get(id), o = { x, y, side: 0, wait: Math.max(0, (old?.wait || 0) - 1) }; now.set(id, o); if (top == null) return;
      const d = (y - top) / Math.max(0.5, r); o.side = d > 0 ? 1 : -1; const vx = old ? x - old.x : 0, vy = old ? y - old.y : 0; if (!old || Math.abs(vx) + Math.abs(vy) > 14) return;
      if (old.side && old.side !== o.side && Math.abs(vy) > 0.06) { rings.push({ x, r: r * 0.5, big: Math.min(1.6, 0.35 + r * 0.16), age: 0 }); throwUp(x, r, Math.min(1, Math.abs(vy) * 1.2) * (soft ? 0.6 : 1)); o.wait = 8; }
      else if (Math.abs(d) < 0.9 && Math.abs(vx) + Math.abs(vy) > 0.03 && !o.wait) { rings.push({ x, r: r * 0.7, big: Math.min(0.9, 0.16 + r * 0.06), age: 0 }); o.wait = 22; }
    };
    for (const [id, , x, y, , size, state] of f.info.animals || []) if (state !== 5) touch(id, x, y, size * 0.32, true);
    for (const b of f.info.bodies || []) touch("b" + b[7], b[1], b[2], b[3], false);
    // rain: a cell of water alone in the air just over the surface
    for (let x = f.info.tick % 3; x < f.w; x += 3) { const top = s[x * 2]; if (top < 3 || rings.length > 90) continue; const at = i => f.pix[i * 4 + 3] >> 5, i = (top - 2) * f.w + x; if (at(i) === 2 && at(i - f.w) !== 2 && at(i - 1) !== 2 && at(i + 1) !== 2) { rings.push({ x: x + 0.5, r: 0.2, big: 0.22, age: 0 }); throwUp(x + 0.5, 0.5, 0.3); } }
    before = now;
  }
  function throwUp(x, r, force) { const n = Math.min(14, 3 + r * 2.5 | 0); if (drops.length > 160) return; for (let k = 0; k < n; k++) { const a = (k + Math.random()) / n * 2 - 1; drops.push({ x: x + a * r * 0.6, y: 0, vx: a * (2.5 + r) * force, vy: -(5 + Math.random() * 9) * force * (1.15 - Math.abs(a) * 0.6), size: 0.10 + Math.random() * 0.15 + r * 0.012 }); } }

  function draw(g, s, t, z, light) {
    const dt = Math.max(0, Math.min(0.06, t - last)); last = t; if (z < 3) return; g.lineCap = "round";
    rings = rings.filter(o => (o.age += dt) < 1.5);
    for (const o of rings) { const y0 = face(s, o.x); if (y0 == null) continue; const l = light(o.x, y0, false), k = Math.min(1, 0.35 + (l[0] + l[1] + l[2]) / 3 * 0.65), fade = (1 - o.age / 1.5) ** 1.5; for (const side of [-1, 1]) for (const lag of [0, 0.22]) { const age = o.age - lag; if (age <= 0) continue; const x = o.x + side * (o.r + age * (3.2 + o.big * 2)), y = face(s, x); if (y == null) continue; const wide = 0.5 + o.big * 0.9, up = o.big * 0.55 * fade; g.strokeStyle = `rgba(232,250,250,${0.75 * fade * k})`; g.lineWidth = 0.10 + o.big * 0.08; g.beginPath(); g.moveTo(x - wide, y + 0.05); g.quadraticCurveTo(x, y - up * 2, x + wide, y + 0.05); g.stroke(); } }
    drops = drops.filter(o => { o.vy += 26 * dt; o.x += o.vx * dt; o.y += o.vy * dt; return o.y < 0.1 || o.vy < 0; });
    for (const o of drops) { const y = face(s, o.x); if (y == null) continue; const l = light(o.x, y, false), k = Math.min(1, 0.35 + (l[0] + l[1] + l[2]) / 3 * 0.65); g.fillStyle = `rgba(206,238,242,${0.85 * k})`; g.beginPath(); g.ellipse(o.x, y + o.y, o.size, o.size * 1.3, 0, 0, 6.283); g.fill(); g.fillStyle = `rgba(255,255,255,${0.9 * k})`; g.beginPath(); g.arc(o.x - o.size * 0.3, y + o.y - o.size * 0.4, o.size * 0.3, 0, 6.283); g.fill(); }
  }
  return { push, draw };
}
