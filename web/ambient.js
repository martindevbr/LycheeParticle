// The small life of the air: falling leaves, petals, winged seeds and tufts, dust, mist, steam, pollen, dew,
// shafts of light, the glow of fireflies, rain on the ground. All of it follows what the frame says (season,
// hour, weather, wind, cells); push() reads a frame, draw() paints over the plants. `gust` is the wave of wind
// that the grass here and the crowns in shaders.js share; `wet` and `heat` go to the shader too.
import { makeSpray } from "./spray.js";
import { carry } from "./slide.js";

const { sin, cos, abs, min, max, random, PI } = Math, clamp = v => max(0, min(1, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = n => abs(sin(n * 12.9898) * 43758.5453) % 1, bell = (v, mid, half) => ramp(0, 1, 1 - abs(v - mid) / half);
const LEAF = 0, PETAL = 1, WING = 2, TUFT = 3, FLAKE = 4, FRUIT = 5, MOST = 170, REST = 16;
export const gust = (x, t, wind) => { const d = wind < 0 ? -1 : 1; return d * max(0, sin(x * 0.045 - d * t * 0.7)) ** 5 * (0.55 + 0.45 * sin(x * 0.013 + t * 0.11)) * min(2.6, 0.5 + abs(wind) * 1.6); };

function sprite(w, h, paint) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); return c; }
const puff = rgb => sprite(64, 64, g => { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, a] of [[0, 1], [0.35, 0.62], [0.7, 0.18], [1, 0]]) f.addColorStop(at, `rgba(${rgb},${a})`); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });

export function makeAmbient() {
  const white = puff("236,244,244"), lamp = puff("214,255,96"), gold = puff("255,240,176");
  const beam = sprite(32, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, a = sin((x + 0.5) / w * PI) ** 2 * ramp(0, 0.12, y / h) * (1 - y / h) ** 0.8; d.data[o] = 255; d.data[o + 1] = 246; d.data[o + 2] = 206; d.data[o + 3] = a * 255; } g.putImageData(d, 0, 0); });
  const star = sprite(48, 48, g => { g.fillStyle = "#fff"; g.translate(24, 24); for (const [l, w] of [[23, 1.6], [12, 1.2]]) { for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.rotate(PI / 2); } g.rotate(PI / 4); } g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill(); });
  const spray = makeSpray();
  let f = null, pix = null, w = 0, h = 0, flying = [], puffs = [], taps = [], shafts = [], steam = [], embers = [], flies = new Map(), told = new Map(), lampOf = -1, drops = [], last = 0, owed = 0, frames = 0, rain = 0, wet = 0, view = null, api;
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 1 : pix[((y | 0) * w + (x | 0)) * 4 + 3] >> 5, cell = i => [pix[i * 4], pix[i * 4 + 1], pix[i * 4 + 2]];
  const face = (s, x) => { const k = (x | 0) * 2; return s[k] > 0 ? s[k] + s[k + 1] : null; }, floor = (x, y) => { x |= 0; for (let j = max(0, y | 0); j < h; j++) { const c = at(x, j); if (c === 1 || c === 6) return j; if (c === 2) return -1; } return -1; };
  const add = (kind, x, y, c, seed) => { if (flying.length < MOST) flying.push({ kind, x, y, c, seed, age: 0, rest: 0, on: 0, long: (kind === LEAF ? 0.95 : kind === PETAL ? 0.58 : 0.75) * (0.8 + hash(seed + 5) * 0.5) }); };

  function push(frame, out, s, drops_) { drops = drops_; spray.push(drops, frame.steps ?? 1, frame.w);
    if (frame.w !== w || frame.h !== h) { flying = []; puffs = []; taps = []; shafts = []; steam = []; embers = []; told.clear(); }
    f = frame.info; pix = out; w = frame.w; h = frame.h; frames++; if (!view) return;
    // what the engine lets fall; without that field the crowns in view are asked in draw()
    if (f.falling) { for (const [x, y, kind, c, seed] of f.falling) { const known = told.has(seed); told.set(seed, frames); if (!known && x > view.left - 30 && x < view.right + 30 && y < view.bottom + 5) add(kind, x, y, typeof c === "number" ? [c >> 16 & 255, c >> 8 & 255, c & 255] : c || [150, 120, 50], seed); } if (frames % 200 === 0) for (const [k, n] of told) if (frames - n > 300) told.delete(k); }      // each is told in several frames; far ones are never seen
    // single drops spread over the air tell that it rains, whoever ordered it
    // (a few drops, or many at one place, are steam that condenses, a brush or a spring)
    let parts = 0; for (let k = 0; k < drops.length; k += 3) parts |= 1 << (drops[k] / w * 16 | 0); let wide = 0; for (; parts; parts &= parts - 1) wide++;
    rain += ((f.weather === 3 || wide < 7 ? 0 : min(1, drops.length / w * 6)) - rain) * 0.03; const pours = f.clouds ? f.clouds.filter(c => c[5]) : []; if (pours.length) rain = max(rain, min(1, 0.45 + 0.4 * max(...pours.map(c => c[3])))); if (f.weather === 2 || f.weather === 4) rain = max(rain, f.weather === 4 ? 1 : 0.6); wet += ((rain > 0.12 ? 1 : 0) - wet) * (rain > 0.12 ? 0.02 : 0.0007);
    // steam: gas that stands just over the face of the water
    if (frames % 12 === 0) { steam = []; for (let x = max(2, view.left | 0); x < min(w - 2, view.right); x += 3) { const y = face(s, x); if (y == null) continue; let n = 0; for (let k = 1; k < 6; k++) if (at(x, y - k) === 3) n++; if (n > 1) steam.push(x); } }
    if (frames % 40 === 1) crowns();
  }

  // Where light can come through: columns with a crown above and room beneath.
  function crowns() {
    shafts = []; for (let x = max(3, Math.ceil(view.left / 6) * 6); x < min(w - 3, view.right) && shafts.length < 16; x += 6) {
      if (hash(x) < 0.4) continue; let low = -1, y = max(1, view.top - 30 | 0); for (; y < h; y++) { const c = at(x, y); if (c === 5 && (pix[(y * w + x) * 4 + 3] & 31) > 9) low = y; else if (c === 1 || c === 2) break; }
      if (low > 0 && y - low > 11 && y - low < 90) shafts.push([x, low - 3, y]);
    }
  }
  // A leaf cell of a crown in view with air beneath sets something free.
  function shed(wind, leaves) {
    for (let k = 0; k < 14; k++) {
      const x = max(1, view.left - 8) + random() * (min(w - 2, view.right + 8) - max(1, view.left - 8)) | 0, y = max(1, view.top) + random() * (min(h - 4, view.bottom) - max(1, view.top)) | 0, i = y * w + x, a = pix[i * 4 + 3]; if (a >> 5 !== 5 || at(x, y + 1) !== 0 || at(x, y + 3) !== 0) continue;
      const c = cell(i), pale = min(...c) > 185, bright = max(...c) > 165 && c[2] > 85, green = c[1] >= c[0] && c[1] > c[2] * 1.1;
      if (a === 191) { let crown = false; for (const d of [-w * 2, -3, 3]) if (pix[(i + d) * 4 + 3] >> 5 === 5 && pix[(i + d) * 4 + 3] !== 191) crown = true; if (bright && crown) return add(PETAL, x, y + 1, c, random() * 1e4); if (pale && abs(wind) > 0.15) return add(TUFT, x, y - 1, [250, 250, 244], random() * 1e4); continue; }
      if ((a & 31) < 9) continue; const kind = f.season < 2 && !green ? PETAL : f.season && random() < 0.12 ? WING : LEAF; if (kind === LEAF && !leaves) continue; return add(kind, x, y + 1, kind === WING ? [186, 150, 92] : c, random() * 1e4);
    }
  }

  function move(o, dt, t, wind, s) {
    o.age += dt;
    if (o.kind === FRUIT) {      // falls fast, bounces, and then the engine shows it as a cell
      if (o.on) { o.rest += dt * 40; return; } o.v = min(54, (o.v || 0) + 108 * dt); const Y = o.y + o.v * dt, c = at(o.x, Y + 0.4);
      if (c === 2) { o.rest = REST + 9; } else if (o.v > 0 && (c === 1 || c === 6)) { o.y = (Y + 0.4 | 0) - 0.4; if (o.v < 9) o.on = 1; else o.v *= -0.4; } else o.y = Y; return;
    } if (o.on) { o.rest += o.kind === FLAKE ? dt * 5 : dt; if (o.on === 2) { const y = face(s, o.x); if (y == null) { o.on = 0; return; } o.y = y; const x = o.x + wind * 0.35 * dt; if (face(s, x) != null) o.x = x; } else if (at(o.x, o.y + 0.5) === 0) o.on = 0; return; }
    const p = o.age * (o.kind === WING ? 9 : 2.1 + hash(o.seed) * 0.8) + o.seed, push = (wind + gust(o.x, t, wind)) * (o.kind === TUFT ? 2.6 : o.kind === FLAKE ? 1.6 : 1.9);
    const vx = push + (o.kind === LEAF ? cos(p) * 8 : o.kind === PETAL ? cos(p) * 3 : o.kind === TUFT ? cos(p * 0.4) * 0.8 : cos(p * 0.5) * 0.6), vy = o.kind === LEAF ? 21 - abs(cos(p)) * 12 : o.kind === PETAL ? 11 - abs(cos(p)) * 5.5 : o.kind === WING ? 11 : o.kind === TUFT ? 0.9 + sin(p * 0.3) * 0.8 : 6 + hash(o.seed) * 3;
    const X = o.x + vx * dt, Y = o.y + vy * dt, wall = c => c === 1 || c === 6; if (!wall(at(X, o.y))) o.x = X; if (o.x < 0.5 || o.x > w - 0.5) { o.rest = REST + 9; return; }
    const c = at(o.x, Y), y = face(s, o.x); if (y != null && Y >= y && Y < y + 3) { o.on = 2; o.y = y; } else if (wall(c)) { o.on = 1; o.y = (Y | 0) - 0.02; } else if (c === 2 || c === 4) o.rest = REST + 9; else o.y = Y;
  }
  function one(g, o, t, z, l) {
    const m = o.kind === FLAKE ? min(1, 0.8 + (l[0] + l[1] + l[2]) / 3 * 0.3) : min(1, 0.42 + (l[0] + l[1] + l[2]) / 3 * 0.62), c = o.c.map((v, k) => min(255, v * (k === 2 ? 0.35 + m * 0.65 : m) * 1.12) | 0), L = max(o.long, 2.4 / z), a = min(1, o.age * 4) * clamp((REST - o.rest) / 3), p = o.age * (2.1 + hash(o.seed) * 0.8) + o.seed; if (a <= 0) return;
    const flat = o.on ? 0.34 : 0.30 + 0.70 * abs(cos(p * 1.3 + 1)), turn = o.on ? (hash(o.seed) - 0.5) * 0.5 : sin(p) * 0.9 + (hash(o.seed) < 0.5 ? 0 : PI); g.save(); g.translate(o.x, o.y - (o.on ? L * 0.16 : 0)); g.globalAlpha = a;
    if (o.kind === FRUIT) { const r = max(0.75, 2.4 / z); g.fillStyle = `rgb(${c.map(v => v * 0.62 | 0)})`; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(-r * 0.12, -r * 0.14, r * 0.80, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(-r * 0.36, -r * 0.40, r * 0.20, 0, 7); g.fill(); g.restore(); return; }
    if (o.kind === TUFT || o.kind === FLAKE) { g.strokeStyle = g.fillStyle = `rgb(${c})`; g.lineWidth = max(0.05, 0.7 / z); if (z < 6 || o.kind === FLAKE) { g.beginPath(); g.arc(0, 0, o.kind === FLAKE ? max(1.5 / z, 0.2 + hash(o.seed) * 0.26) : L * 0.35, 0, 7); g.fill(); } else { g.rotate(sin(p * 0.5) * 0.3); g.beginPath(); g.moveTo(0, L); for (let k = -3; k <= 3; k++) { g.moveTo(0, 0); g.lineTo(sin(k * 0.4) * L * 0.9, -cos(k * 0.4) * L * 0.8); } g.moveTo(0, 0); g.lineTo(0, L * 0.9); g.stroke(); g.fillStyle = "#6a5138"; g.beginPath(); g.ellipse(0, L, 0.06, 0.16, 0, 0, 7); g.fill(); } g.restore(); return; }
    if (o.kind === WING) { const s = o.on ? 1 : cos(o.age * 14 + o.seed); g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * s, -L * 1.1, L * 1.7 * s, -L * 0.35); g.quadraticCurveTo(L * s, -L * 0.1, 0, 0); g.fill(); g.fillStyle = "#5e4024"; g.beginPath(); g.arc(0, 0, L * 0.24, 0, 7); g.fill(); g.restore(); return; }
    g.rotate(turn); g.scale(1, flat); g.fillStyle = `rgb(${c})`; g.beginPath();
    if (o.kind === PETAL) { g.moveTo(-L, 0); g.bezierCurveTo(-L * 0.3, -L, L, -L * 0.8, L * 0.8, 0); g.bezierCurveTo(L, L * 0.8, -L * 0.3, L, -L, 0); g.fill(); }
    else { g.moveTo(-L, 0); g.quadraticCurveTo(-L * 0.1, -L * 0.85, L, 0); g.quadraticCurveTo(-L * 0.1, L * 0.85, -L, 0); g.fill(); if (L * z > 5) { g.strokeStyle = `rgba(${c.map(v => v * 0.55 | 0)},.8)`; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-L * 1.35, 0); g.lineTo(L * 0.85, 0); g.stroke(); } }
    g.restore();
  }

  function draw(g, box, t, light, still, s, turf) {
    view = box; const { left, right, top, bottom, z } = box, dt = still ? 0 : max(0, min(0.06, t - last)); last = t; if (!f || !pix || !s) return;
    const hour = f.time, day = f.day, wind = clamp(abs(f.wind || 0) / 4) * 4 * Math.sign(f.wind || 0), dry = 1 - rain, sky = !api.indoor, inside = (x, y, r = 2) => x > left - r && x < right + r && y > top - r && y < bottom + r, stamp = (pic, x, y, rx, ry, a) => { if (a > 0.01) { g.globalAlpha = min(1, a); g.drawImage(pic, x - rx, y - ry, rx * 2, ry * 2); } };
    if (z < 2.2) return;
    if (sky) {
      // light through the crowns, slanted by the hour
      const high = ramp(0.55, 0.9, day) * dry; if (high > 0.05) for (const [x, a, b] of shafts) { if (!inside(x, (a + b) / 2, 50)) continue; const k = hash(x * 1.7), glow = 0.34 * high * (0.65 + 0.35 * sin(t * 0.35 + k * 40)), lean = (0.5 - hour) * 2.2; g.save(); g.transform(1, 0, lean, 1, x, a); g.globalAlpha = glow; g.drawImage(beam, -1.2 - k * 1.6, 0, 2.4 + k * 3.2, (b - a) * 1.02); g.restore(); }
      // mist lies on ponds around dawn
      const fog = max(bell(hour, 0.255, 0.085), bell(hour, 0.80, 0.05) * 0.4) * (0.6 + 0.4 * dry); if (fog > 0.03) for (let k = Math.floor(left / 8) - 2; k < right / 8 + 2; k++) { const e = hash(k), x = k * 8 + sin(t * 0.09 + e * 30) * 5 + e * 4, y = face(s, x); if (y == null || !inside(x, y, 18)) continue; const l = light(x, y - 3, false), m = clamp(0.35 + (l[0] + l[1] + l[2]) / 3); stamp(white, x, y - 1.2 - e * 2.6, 11 + e * 8, 1.8 + e * 2.4, fog * 0.55 * m * (0.75 + 0.25 * sin(t * 0.2 + e * 50))); }
      // pollen shines in the low sun
      const pollen = bell(hour, 0.345, 0.09) * dry * (f.season < 2 ? 1 : 0.35) * (still ? 0 : 1); if (pollen > 0.05) for (let k = 0; k < 42; k++) { const e = hash(k + 3), q = hash(k + 71), W = 110, H = 64, x0 = e * W + t * (0.5 + wind * 0.8) + sin(t * 0.5 + k) * 1.5, y0 = q * H + sin(t * 0.33 + k * 2) * 2.2 - t * 0.12, x = x0 + W * Math.ceil((left - x0) / W), y = y0 + H * Math.ceil((top - y0) / H); if (!inside(x, y, 0) || at(x, y) !== 0 || floor(x, y) - y > 46) continue; const a = pollen * (0.45 + 0.55 * sin(t * 1.4 + k * 9) ** 2), r = 0.16 + e * 0.13; stamp(gold, x, y, r * 3.4, r * 3.4, a * 0.5); stamp(gold, x, y, r, r, a); }
      // dew on the grass, and drops after rain
      const dew = max(bell(hour, 0.275, 0.06), wet * dry * ramp(0.4, 0.8, day) * 0.8); if (dew > 0.05 && turf.length) { let n = 0; for (let k = 0; k < turf.length && n < 34; k++) { const [x, y] = turf[k], e = hash(x * 3.7); if (e > 0.34 || !inside(x, y)) continue; n++; const b = max(0, sin(t * 1.1 + e * 200)) ** 8, r = 0.25 + b * 0.75; stamp(white, x + 0.5 + e, y - 0.4 - e * 3, 0.42, 0.42, dew * 0.75); stamp(star, x + 0.5 + e, y - 0.5 - e * 3, r * 1.7, r * 1.7, dew * (0.3 + 0.7 * b)); } }
      const wetSky = sky && f.clouds ? f.clouds.filter(c => c[5]) : null, under = (x, y) => !wetSky || wetSky.some(c => abs(x - c[0] - (y - c[1]) * wind * 0.12) < c[2] * 0.42 && y > c[1] + c[2] * 0.07);      // rain falls out of clouds only
      // Rain falls in three depths: far off a fine fast veil, near the eye few long bright streaks. All lean with the wind.
      if (rain > 0.08) { const H = bottom - top + 24, W = right - left + 40, tilt = clamp(wind * 0.16, -0.7, 0.7), size = Math.sqrt(W * H / 9000);
        for (let d = 0; d < 3; d++) {
          const many = [620, 380, 110][d] * rain * clamp(size, 0.5, 1.5), long = [2.6, 5.2, 10][d], speed = [48, 74, 112][d]; g.globalAlpha = 1; g.lineCap = "round"; g.strokeStyle = `rgba(${day > 0.4 ? "232,243,250" : "158,186,214"},${[0.34, 0.52, 0.42][d] * (0.7 + 0.5 * rain)})`; g.lineWidth = max([0.09, 0.15, 0.26][d], [0.9, 1.4, 2.2][d] / z); g.beginPath();
          for (let k = 0; k < many; k++) { const e = hash(k + 9 + d * 400), s = t * speed * (0.85 + e * 0.3) / H + e * 7, turn = Math.floor(s), y = top - 12 + (s - turn) * H, x0 = hash(k + 31 + d * 400 + turn % 97 * 13) * W + y * tilt, x = x0 + W * Math.ceil((left - 20 - x0) / W), l = long * (0.7 + e * 0.6); if (at(x, y) !== 0 || !under(x, y) || floor(x, y) - y > 260) continue; g.moveTo(x, y); g.lineTo(x - tilt * l, y - l); }
          g.stroke();
        } g.lineCap = "butt"; }
      // and bursts where it meets the ground
      if (rain > 0.08 && dt && z > 4) { owed += dt * rain * (right - left) * 2.6; for (; owed > 1; owed--) { const x = left + random() * (right - left); if (x < 1 || x > w - 1) continue; const y = floor(x, max(0, top - 5)); if (y > 0 && taps.length < 170 && under(x, y)) taps.push({ x, y, age: 0, e: random(), wet: at(x, y) === 2 || at(x, y + 1) === 2 }); } }
    }
    spray.draw(g, t, z, day, inside);
    taps = taps.filter(o => (o.age += dt) < (o.wet ? 0.9 : 0.34)); for (const o of taps) if (o.wet) { const u = o.age / 0.9, r = 0.3 + u * 2.3; g.globalAlpha = (1 - u) * (0.35 + 0.35 * day); g.strokeStyle = "rgb(226,242,248)"; g.lineWidth = max(0.08, 0.7 / z); g.beginPath(); g.ellipse(o.x, o.y + 0.1, r, r * 0.20, 0, 0, 7); g.stroke(); } if (taps.length) { g.globalAlpha = 1; g.fillStyle = g.strokeStyle = `rgba(196,218,230,${(0.16 + 0.26 * day) * ramp(4, 9, z)})`; g.lineWidth = 0.08; g.beginPath(); for (const o of taps) { if (o.age > 0.34) continue; const u = o.age / 0.34, r = 0.2 + u * 0.7; g.moveTo(o.x - r, o.y - 0.1); g.quadraticCurveTo(o.x, o.y - 0.5 * (1 - u), o.x + r, o.y - 0.1); } g.stroke(); g.beginPath(); for (const o of taps) if (o.age < 0.34) for (const d of [-1, 0.2, 1]) { const u = o.age * 5, x = o.x + d * u * (0.7 + o.e), y = o.y - (1.7 + o.e) * u * 0.7 + u * u * 0.95; if (y < o.y) { g.moveTo(x + 0.08, y); g.arc(x, y, 0.08, 0, 7); } } g.fill(); }
    // Embers leave a fire, rise on its hot air in whirls, cool from yellow to red and go out.
    if (dt && embers.length < 80) for (let k = 0; k < 26; k++) { const x = left + random() * (right - left), y = top + random() * (bottom - top); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || at(x, y) !== 4 || random() > 0.35) continue; const c = pix[((y | 0) * w + (x | 0)) * 4 + 3]; if ((c & 31) !== 24) continue; embers.push({ x, y: y - 1, seed: random() * 99, age: 0, life: 1.4 + random() * 2.4 }); if (embers.length >= 80) break; }
    embers = embers.filter(o => (o.age += dt) < o.life); for (const o of embers) { const u = o.age / o.life; o.x += (sin(o.y * 0.35 + o.seed + t * 1.6) * 5 + wind * 2.4) * dt; o.y -= (11 - 7 * u + sin(t * 2.1 + o.seed) * 2) * dt; const c = at(o.x, o.y); if (c === 1 || c === 2) o.age = o.life; if (!inside(o.x, o.y)) continue; const r = max(0.9 / z, 0.26 * (1 - u * 0.6)); g.globalAlpha = min(1, (1 - u) * 1.7) * (0.7 + 0.3 * sin(t * 13 + o.seed)); g.fillStyle = u < 0.25 ? "#ffe9a0" : u < 0.6 ? "#ff9a3c" : "#d8431c"; g.fillRect(o.x - r / 2, o.y - r / 2, r, r); }
    // steam, dust
    if (dt && puffs.length < 90) for (const x of steam) if (random() < dt * 0.55) { const y = face(s, x); if (y != null) puffs.push({ x, y: y - 0.5, vx: wind * 0.8, vy: -2.4 - random() * 1.6, r: 1.4 + random() * 1.4, age: 0, life: 2.8 + random() * 1.6, pic: white, a: 0.30 }); }
    puffs = puffs.filter(o => (o.age += dt) < o.life); for (const o of puffs) { o.x += o.vx * dt; o.y += o.vy * dt; const u = o.age / o.life, r = o.r * (0.7 + u * 1.7); if (inside(o.x, o.y, 5)) stamp(o.pic, o.x, o.y, r, r * 0.8, o.a * (1 - u) * min(1, u * 8) * (0.4 + 0.6 * max(day, 0.2))); }
    // a firefly throws its light on what is near
    if (day < 0.45 && lampOf >= 0) { const now = new Map(); for (const [id, kind, x, y, , , state] of f.animals || []) { if (kind !== lampOf || state === 5) continue; const o = flies.get(id) || { x, y }; o.x += (x - o.x) * 0.12; o.y += (y - o.y) * 0.12; now.set(id, o); if (!inside(o.x, o.y, 9)) continue; const on = still ? 0.5 : max(0, sin(t * 2.4 + id * 1.7)) ** 3 * (state === 4 ? 0.3 : 1), a = (0.45 - day) / 0.45 * on; stamp(lamp, o.x, o.y, 8, 7, a * 0.34); stamp(lamp, o.x, o.y, 2.6, 2.4, a * 0.5); } flies = now; }
    // leaves and all that sails
    if (dt) {
      const much = [0.7, 0.6, 4.5, 0.3][f.season] * (1 + abs(wind) * 0.45) * min(1.6, (right - left) / 110); if (sky && random() < (f.falling ? 1.6 : much) * dt) shed(wind, !f.falling);      // the engine lets the leaves fall, petals and seeds are added here
      if (sky && f.weather === 3 && random() < dt * 34) { const x = left + random() * (right - left), y = max(1, top - 1 + random() * (bottom - top) * 0.8); if (at(x, y) === 0 && flying.length < MOST - 30) add(FLAKE, x, y, [246, 250, 255], random() * 1e4); }
      for (const o of flying) move(o, dt, t, wind, s); flying = flying.filter(o => o.rest < REST && o.age < 90);
    }
    if (!still || flying.length) for (const o of flying) if (inside(o.x, o.y)) one(g, o, t, z, light(o.x, o.y - 1, false));
    g.globalAlpha = 1;
  }
  function slide(dx, dy) {
    for (const l of [flying, puffs, taps, embers, flies.values()]) carry(l, dx, dy); for (const o of shafts) { o[0] += dx; o[1] += dy; o[2] += dy; } steam = steam.map(x => x + dx).filter(x => x > 1 && x < w - 2); spray.slide(dx, dy); pix = null;
  }
  return api = { push, draw, slide, get landed() { return spray.landed; }, indoor: false, learn(c) { lampOf = c.animals.findIndex(a => a.shape === "firefly"); }, get wet() { return api.indoor ? 0 : wet; }, get heat() { return !f || api.indoor ? 0 : ramp(29, 38, f.temp || 0) * f.day * (1 - rain); }, get count() { return { flying: flying.length, puffs: puffs.length, taps: taps.length, shafts: shafts.length, steam: steam.length, rain, wet }; }, get flying() { return flying; }, add };
}
