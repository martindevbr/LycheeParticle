// What is worked out from the cells before a card draws them, for both renderers (gl.js and ../red/stage.js): how deep
// each cell of liquid lies, how stirred it is, where the ground begins in each column (caves are below it), how much
// of the sky gets into the earth. Also what glides from picture to picture: clouds, weights on plants, explosions.
import { ownerOf } from "./species.js";
import { leafForms, slideLeaves, openLeaves } from "./crowns.js";
import { shift, origin } from "./slide.js";
import { land } from "./distance.js";
import { S } from "./state.js";

export function makeLay() {
  let w = 0, h = 0, info = null, trunks = null, raw = false, news = true, fresh = false, wetness = 0, heat = 0, swings = false, rippled = false, horizon = 100, level = 100, place = null, tint = [0.3, 0.4, 0.4], reef = 0, moss = 0;
  let churn, wasWet, stirred = false, wild = false, forms, depth, hollow, shade, open, stack, both, bytes, lines, line = null, settle = 3, moved = false, lastTick = 0, count = 0;

  function resize(f) {
    w = f.w; h = f.h; depth = new Uint8Array(w * h); forms = new Uint8Array(w * h * 4); hollow = new Uint8Array(w * h); shade = new Uint8Array(w * h); open = new Uint8Array(w * h); stack = new Int32Array(w * h); both = new Uint32Array(w * h); churn = new Uint8Array(w * h); wasWet = new Uint8Array(w * h); stirred = false; bytes = new Uint8Array(both.buffer); lines = new Float32Array(w * 4).fill(h); count = 0;
  }

  // Cells of liquid above each one; leaves and bubbles do not end it. Sideways it changes gently.
  function findDepth(raw) {
    for (let y = 0, i = 0; y < h; y++) {
      const row = i;
      for (let x = 0; x < w; x++, i++) {
        const c = raw[i] >>> 29, up = y ? depth[i - w] : 0;
        depth[i] = c === 2 ? Math.min(250, up + 1) : c === 0 || c === 4 ? 0 : up;
        if (x && c === 2 && depth[i - 1] > depth[i] + 2) depth[i] = depth[i - 1] - 2;
      }
      for (let x = w - 2, k = row + x; x >= 0; x--, k--) if (depth[k] && depth[k + 1] > depth[k] + 2) depth[k] = depth[k + 1] - 2;
    }
  }

  // How much water comes and goes in each cell: a calm surface has none, a splash or a fall is full of it. The
  // shader makes foam, spray and a torn edge of it. Only the cells in view are watched; those that come into view are
  // looked at once before they count. True while anything is stirred.
  let eye = null, watched = [0, 0, 0, 0];      // left, top, right, bottom
  function findChurn(raw, steps) {
    if (!steps) return false; const keep = 0.90 ** Math.min(steps, 8) * 256 | 0, [a0, b0, a1, b1] = watched, whole = [0, 0, w, h], now = eye ? eye.map((v, k) => k < 2 ? Math.max(0, Math.floor(v) - 20) : Math.min(whole[k], Math.ceil(v) + 20)) : whole; watched = now;
    const [x0, y0, x1, y1] = now; let from = -1, to = 0, much = 0;
    for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x; x < x1; x++, i++) {
      const c = raw[i] >>> 29, is = c === 2 ? 1 : c === 0 || c === 3 ? 0 : 2; let v = churn[i];      // water, air, or a grain: only air beaten into water foams
      if (is === wasWet[i] && !v) continue; if (x < a0 || x >= a1 || y < b0 || y >= b1) { churn[i] = 0; wasWet[i] = is; continue; }
      if (is !== wasWet[i]) { if (count && is + wasWet[i] === 1) v = Math.min(255, v + 170); wasWet[i] = is; }
      if (v) { churn[i] = v * keep >> 8; if (from < 0) from = y; to = y; if (v > 90) much++; }
    }
    // it spreads softly, forth and back over the rows that have some
    if (from >= 0) {
      const a = Math.max(1, from - 3), b = Math.min(h - 2, to + 3), l = Math.max(1, x0), r = Math.min(w - 2, x1 - 1);
      for (let y = a; y <= b; y++) for (let i = y * w + l, e = y * w + r; i <= e; i++) churn[i] = churn[i] * 2 + churn[i - 1] + churn[i - w] >> 2;
      for (let y = b; y >= a; y--) for (let i = y * w + r, e = y * w + l; i >= e; i--) churn[i] = churn[i] * 2 + churn[i + 1] + churn[i + w] >> 2;
    }
    const was = stirred; stirred = from >= 0; wild = much > 60; if (!stirred && !was) return false;
    for (let y = y0; y < y1; y++) for (let i = y * w + x0, e = y * w + x1; i < e; i++) both[i] = (both[i] & 0xff00ffff | churn[i] << 16) >>> 0; return true;
  }

  // The first cell of thick ground from above, without what is narrow (trunks, posts).
  function findGround(pix) {
    const at = i => ownerOf(i) ? 0 : pix[i * 4 + 3], thick = (x, y) => { let n = 0; for (let k = 0; k < 14 && y + k < h; k++) { const c = at((y + k) * w + x) >> 5; if (c === 1 || c === 2) n++; } return n > 5 || y + 14 > h; }, broad = (x, y) => { let n = 0; for (let k = Math.max(0, x - 10); k <= Math.min(w - 1, x + 10); k++) { const c = at(y * w + k) >> 5; if (c === 1 || c === 2) n++; } return n > 14; }, leafy = (x, y) => { for (let k = 1; k < 26 && y + k < h; k++) if (at((y + k) * w + x) >> 5 === 5) return true; return false; };
    const top = new Float32Array(w), wide = new Float32Array(w), R = 16;
    for (let x = 0; x < w; x++) {
      let run = 0, y = 0;
      for (; y < h && run < 10; y++) run = at(y * w + x) >> 5 === 1 ? run + 1 : 0;
      top[x] = run >= 10 ? y - 10 : h;
    }
    // The face of the earth and of ponds as if no gallery opened in it: trunks are left out, shafts and steep
    // pits closed, gentle valleys kept. Air below this line is a hollow, never the sky.
    const face = new Float32Array(w), a = new Float32Array(w), slide = (from, to, r, pick) => { for (let x = 0; x < w; x++) { let v = from[x]; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = pick(v, from[k]); to[x] = v; } };
    for (let x = 0; x < w; x++) {      // two loose grains or water, or a solid that is broad there: trees have leaves below
      let soft = 0, y = 2; for (; y < h; y++) { const v = at(y * w + x), c = v >> 5; soft = v === 33 || v === 37 || c === 2 ? soft + 1 : 0; if (soft === 2 && thick(x, y - 1) && (c === 2 || !leafy(x, y))) { y--; break; } if (c === 1 && broad(x, y) && thick(x, y) && !leafy(x, y)) break; }
      face[x] = y;
    }
    const row = []; for (let x = 0; x < w; x++) { row.length = 0; for (let k = Math.max(0, x - 10); k <= Math.min(w - 1, x + 10); k++) row.push(face[k]); row.sort((p, q) => p - q); const m = row[row.length >> 1]; a[x] = Math.abs(face[x] - m) > 3 ? m : face[x]; }
    face.set(a); const full = new Float32Array(w);
    for (const r of [6, 13, 26]) {
      slide(face, a, r, Math.min); slide(a, full, r, Math.max);
      for (let x = 0; x < w; x++) { if (face[x] - full[x] < 2) continue; let b = x, deep = 0; while (b < w && face[b] - full[b] >= 2) deep = Math.max(deep, face[b] - full[b++]); if (deep >= (r > 20 ? 4 : 3) && deep > (b - x) * 0.35) for (let k = x; k < b; k++) face[k] = full[k]; x = b; }
    }
    const over = (from, to, pick) => { for (let x = 0; x < w; x++) { let v = from[x]; for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) v = pick(v, from[k]); to[x] = v; } };
    const ground = new Float32Array(w); over(top, wide, Math.max); over(wide, ground, Math.min);
    return { top: ground, face };
  }

  // The natural line of the ground belongs to the scene: it is taken from its first pictures and then kept, so
  // that nothing built, thrown or painted later counts as ground. When the world grows, the known part of the
  // line moves with it and only the new land is read.
  function keepGround(pix, grew) {
    const now = findGround(pix), old = line; line = { w, h, top: now.top.slice(), face: now.face.slice() };
    if (old && settle < 0) {
      const [sx, sy] = grew || [0, 0];
      for (let x = 0; x < old.w; x++) if (x + sx >= 0 && x + sx < w) { line.top[x + sx] = old.top[x] + sy; line.face[x + sx] = old.face[x] + sy; }
    }
    for (let x = 0; x < w; x++) { lines[x * 4 + 2] = line.top[x]; lines[x * 4 + 3] = line.face[x]; }
    const mean = a => a.reduce((p, q) => p + q, 0) / w; horizon = Math.max(h * 0.1, mean(line.top)); level = Math.max(h * 0.1, line.face.slice().sort()[w * 0.7 | 0]);      // the far land stands on the low parts, not on a mountain
  }

  // In the endless world the engine knows the natural line itself: land has its row at every 8th column, and it may lie
  // above or below the window.
  function layGround() {
    const row = Float32Array.from({ length: w }, (_, x) => { const k = Math.min(natural.length - 2, x >> 3), u = x / 8 - k; return natural[k] + (natural[k + 1] - natural[k]) * u; });
    line = { w, h, top: row, face: row.slice() }; for (let x = 0; x < w; x++) lines[x * 4 + 2] = lines[x * 4 + 3] = row[x];
    landed = false; hasty = true; digging = null;
  }
  // The window has slid by (dx, dy): all that is kept in its cells moves along. The new land at the border is read soon.
  function slide(dx, dy) {
    if (!w) return; for (const a of [depth, hollow, churn, both]) shift(a, w, h, dx, dy); shift(wasWet, w, h, dx, dy, 3); shift(forms, w, h, dx, dy, 0, 4); slideLeaves(w, h, dx, dy);
    if (line && line.w === w) for (const a of [line.top, line.face]) { shift(a, w, 1, dx, 0, h); for (let x = 0; x < w; x++) a[x] += dy; }
    if (skyly) shift(skyly, skyW, skyly.length / skyW, dx >> 1, dy >> 1, 1); for (const o of drift.values()) { o[0] += dx; o[1] += dy; } for (const o of pushes) { o[0] += dx; o[1] += dy; }
    if (eye) eye = [eye[0] + dx, eye[1] + dy, eye[2] + dx, eye[3] + dy]; watched = [watched[0] + dx, watched[1] + dy, watched[2] + dx, watched[3] + dy]; laid = null; digging = null; hasty = news = fresh = true;
  }

  // How dark the open cells below the natural line are. The light of the sky falls from row to row and spreads a
  // little to the sides, as walls let it: a wide pit stays bright, a shaft or the place under a roof fades softly.
  // It is long work for a large world, so it runs in slices of 2 ms (`digging`), and what is shown stays the last result.
  let digging = null, hasty = false, natural = null, landed = false, classes = new Uint8Array(0);
  function dig(raw, ms) { digging ||= findHollows(raw); const end = performance.now() + ms; while (performance.now() < end) if (digging.next().done) { digging = null; return true; } return false; }
  let laid = null;
  function* findHollows(raw) {      // from a copy: between two slices the picture goes back to the engine
    if (classes.length !== w * h) classes = new Uint8Array(w * h); let same = laid === line; for (let i = 0; i < classes.length; i++) { const v = raw[i] >>> 24; if (v !== classes[i]) { const a = v >> 5, b = classes[i] >> 5; if (a !== b && (a === 1 || b === 1 || a === 6 || b === 6 || a === 2 || b === 2)) same = false; classes[i] = v; } }
    if (same) return; laid = null;      // no wall and no water has moved
    const wall = i => { const c = classes[i] >> 5; return c === 1 || c === 6; }, face = line.face, REACH = 2; shade.fill(0);
    let y0 = h; for (let x = 0; x < w; x++) y0 = Math.min(y0, face[x] | 0); y0 = Math.max(1, y0 - 2);
    let above = new Float32Array(w + 4).fill(1); for (let x = 0; x < w; x++) above[x + REACH] = Math.max(0, Math.min(1, 1 + face[x] / 12)); let here = new Float32Array(w + 4).fill(1), soft = new Float32Array(w + 4);
    for (let y = y0; y < h; y++) {
      if (y % 8 === 0) yield;
      for (let x = 0; x < w; x++) here[x + REACH] = wall(y * w + x) ? 0 : y < face[x] + 1 ? 1 : (above[x] + above[x + 1] + above[x + 2] + above[x + 3] + above[x + 4]) / 5;
      here[0] = here[1] = here[2]; here[w + 2] = here[w + 3] = here[w + 1];
      for (let t = 0; t < 2; t++) { soft.set(here); for (let x = 0; x < w; x++) if (!wall(y * w + x)) { const a = soft[x + 1], b = soft[x + 2], c = soft[x + 3]; here[x + 2] = ((x && !wall(y * w + x - 1) ? a : b) + 2 * b + (x < w - 1 && !wall(y * w + x + 1) ? c : b)) / 4; } }      // and sideways, between the walls
      for (let x = 0; x < w; x++) { const i = y * w + x; if (y > face[x] && !wall(i) && classes[i] >> 5 !== 2) shade[i] = Math.min(1, (1 - here[x + 2]) * 1.25) * 255; }
      [above, here] = [here, above];
    }
    // a pocket of any size that no open way joins to the sky is a hollow too, when earth closes it in
    open.fill(0); let n = 0, turns = 0; const go = i => { if (!open[i] && !wall(i)) { open[i] = 1; stack[n++] = i; } }; for (let x = 0; x < w; x++) { if (x % 64 === 0) yield; if (face[x] > -8) for (let y = Math.max(1, Math.min(h, face[x] - 12)) | 0; y >= 0; y--) go(y * w + x); }      // what lies well above the natural line is sky, and the open top of the world always
    const spread = function* () { while (n) { if (++turns % 4096 === 0) yield; const i = stack[--n], x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i + w < w * h) go(i + w); } }; yield* spread();
    for (let s = Math.max(0, y0 - 10) * w; s < w * h; s++) {
      if (s % 8192 === 0) yield;
      if (open[s] || wall(s)) continue; const from = []; let earth = 0, edge = 0; go(s); while (n) { const i = stack[--n], x = i % w; from.push(i); for (const j of [x ? i - 1 : i, x < w - 1 ? i + 1 : i, i - w, i + w]) { if (j < 0 || j >= w * h) continue; if (wall(j)) { edge++; if (classes[j] === 33 || j / w > face[j % w] - 1) earth++; } else go(j); } }
      if (earth * 2 >= edge) for (const i of from) if (classes[i] >> 5 !== 2) shade[i] = 255;
    }
    yield; hollow.fill(0);
    for (let y = Math.max(1, y0 - 10); y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; hollow[i] = wall(i) ? Math.max(shade[i - 1], shade[i + 1], shade[i - w], shade[i + w]) : shade[i]; }      // up to under the edge of the walls
    laid = line;
  }

  // How much of the sky reaches each place, as in games of blocks: all of it in the open, less with every cell
  // of earth, so that the ground is dark a little under its skin. Worked out on every second cell, by four sweeps.
  let skyly = null, skyW = 0; const drift = new Map(), puffs = { n: 0, far: new Float32Array(36), more: new Float32Array(36) };
  function findSky(raw) {
    const W = w >> 1, H = h >> 1; if (!skyly || skyly.length !== W * H || skyW !== W) { skyly = new Float32Array(W * H); skyW = W; } const v = skyly, open_ = Float32Array.from({ length: W }, (_, x) => line && line.w === w && line.face[x * 2] < 0 ? 0.94 ** -line.face[x * 2] : 1), keep = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const c = raw[y * 2 * w + x * 2] >>> 29; if (c === 1 && y > 1) open_[x] = 0; else if (line && line.w === w && y * 2 < line.face[x * 2] - 96) open_[x] = 1;      /* under an island in the sky it is day too */ keep[i] = c === 1 ? 0.885 : c === 2 ? 0.97 : 0.955; v[i] = open_[x]; }
    for (let turn = 0; turn < 2; turn++) {
      for (let y = 1, i = W; y < H; y++) { for (let x = 0; x < W; x++, i++) { const a = Math.max(v[i - W], x ? v[i - 1] : 0) * keep[i]; if (a > v[i]) v[i] = a; } }
      for (let y = H - 2; y >= 0; y--) for (let x = W - 1, i = y * W + x; x >= 0; x--, i--) { const a = Math.max(v[i + W], x < W - 1 ? v[i + 1] : 0) * keep[i]; if (a > v[i]) v[i] = a; }
    }
  }
  // Takes a picture of the engine. True when the world has another size.
  function read(f) {
    const other = f.w !== w || f.h !== h; if (other) resize(f);
    trunks = f.trunks; info = f.info; raw = f.pix[3] >> 5 === 7; wetness = f.ambient?.wet || 0; heat = f.ambient?.heat || 0;
    if (!info.wild && natural) { natural = line = null; }
    if (!raw) { const cells = new Uint32Array(f.pix.buffer, f.pix.byteOffset, w * h), rest = w * h > 7e5 ? 2 : 1; let deep = false; const grown = !line || line.w !== w || line.h !== h; const step = f.info.tick - lastTick; if (step < 0 || step > (moved ? 40 : 600) || grown && !f.info.grown) { settle = 3; moved = false; } lastTick = f.info.tick;      // another world, by its clock
      const anew = grown || settle > 0; if (anew || count % (4 * rest) === 0) { findDepth(cells); deep = true; }
      const early = settle-- > 0 || grown; if (natural) { if (landed || grown) layGround(); } else if (early) keepGround(f.pix, f.info.grown); if (grown) digging = null; if ((digging || grown || hasty || count % (18 * rest) === 1) && (hasty = false, dig(cells, grown ? 1e9 : 2))) deep = true; if ((anew || count % 2) && openLeaves(f.pix, forms, w, h, anew)) fresh = true; if (leafForms(f.pix, forms, w, f.trunks?.boughs || [], count)) fresh = true; if (anew || count % (12 * rest) === 2) { findSky(cells); deep = true; }
      if (deep) for (let y = 0, i = 0; y < h; y++) { const row = Math.min((h >> 1) - 1, y >> 1) * skyW; for (let x = 0; x < w; x++, i++) both[i] = (depth[i] | hollow[i] << 8 | churn[i] << 16 | skyly[row + Math.min(skyW - 1, x >> 1)] * 255 << 24) >>> 0; }
      if (findChurn(cells, f.steps ?? 1)) deep = true; count++; if (deep) news = true; }      // one texture: a card has 16 places
    const flat = f.surface?.length === w * 2; for (let x = 0; x < w; x++) { lines[x * 4] = flat ? f.surface[x * 2] : -99; lines[x * 4 + 1] = flat ? f.surface[x * 2 + 1] : 0; }
    return other;
  }

  // The surface as it swings now, between two pictures of the engine; high: how far it swings (waves.js). True when it moved.
  function ripple(surface, high) {
    if (raw || surface.length !== w * 2 || !(high > 0 || rippled)) return false; rippled = high > 0; swings = high > 0.12;
    for (let x = 0; x < w; x++) { lines[x * 4] = surface[x * 2]; lines[x * 4 + 1] = surface[x * 2 + 1]; }
    return true;
  }

  // How far each plane of the far land has come up out of the haze; the renderer sets 0.01 when it has the picture of one.
  let fading = false; const shows = new Float32Array(3);
  // The colours that belong to a scene. True when it is another one and its far land may be painted.
  // soft: the old land sinks into the haze first (a person walks from one land into the next).
  let torch = false;      // a person walks here: caves are black without a light
  function setLand(key, soft) {
    torch = !!soft;
    fading = false; if (key === place) return false; if (soft && place && shows.some(v => v > 0.02)) { fading = true; return false; } shows.fill(0); place = key; moved = true; const l = land(key); tint = [1, 3, 5].map(k => parseInt(l[4].slice(k, k + 2), 16) / 255); reef = l[3] === "reef" || key === "paredao" || key === "abismo" ? 1 : 0; moss = l[5] >= 0.8 ? 1 : 0.15; return true;
  }

  // Before each picture: where one looks, and the far land comes or goes a little.
  function look(view) {
    eye = [view.x - view.W / 2 / view.zoom, view.y - view.H / 2 / view.zoom, view.x + view.W / 2 / view.zoom, view.y + view.H / 2 / view.zoom];
    for (let n = 0; n < 3; n++) if (shows[n] > 0) shows[n] = fading ? Math.max(0.001, shows[n] - 0.04) : Math.min(1, shows[n] + 0.03);
  }

  // Where the line of the sky lies and the way of the sun over it. In the endless world both go with the one who looks,
  // from absolute row 0 up, so that they do not know of the window.
  function sky(cam) {
    if (natural) { level = -origin.y + Math.min(0, cam.y + origin.y + 10) * 0.85; horizon = cam.y + 10; }
    // The way of the sun spans what one sees, as something infinitely far does: it rises at one side and sets at the other.
    return { uSky: natural ? [cam.x, eye ? eye[2] - eye[0] : 190, Math.min(64, eye ? ((eye[3] - eye[1]) * 0.42 + 10) / 0.86 : 64)] : [w / 2, w, horizon], uHorizon: horizon, uFrom: [origin.x, origin.y] };
  }

  // Clouds glide from one picture of the engine to the next, in all that can be measured of them.
  function glide() { const list = (info.clouds || []).slice(0, 9); puffs.n = list.length; list.forEach((c, k) => { const now = [c[0], c[1], c[2], c[3], c[6] || 0, c[7] || 0, c[8] || 0, c[9] || 0]; let o = drift.get(c[4]); if (!o || Math.abs(o[0] - now[0]) > 30) drift.set(c[4], o = now); else for (let j = 0; j < 8; j++) o[j] += (now[j] - o[j]) * 0.06; puffs.far.set([o[0], o[1], o[2], Math.min(0.99, o[6]) + 2 * Math.round(o[7] * 20) + (c[5] ? 64 : 0)], k * 4)      /* three values in one: brown, how hard it reacts, whether it rains */; puffs.more.set([o[3], c[4], o[4], o[5]], k * 4); }); if (drift.size > 40) drift.clear(); return puffs; }

  // The weights on plants near the middle of the view, those of one thing taken together.
  let pushes = []; const pushed = new Float32Array(32);
  function press(cam) {
    const Q = info.press || [], near = []; for (let k = 0; k < Q.length; k += 4) { const o = near.find(o => Math.abs(o[0] - Q[k]) < o[2] + Q[k + 2] + 2 && Math.abs(o[1] - Q[k + 1]) < 8); if (o) { const a = Math.min(o[0] - o[2], Q[k] - Q[k + 2]), b = Math.max(o[0] + o[2], Q[k] + Q[k + 2]); o[0] = (a + b) / 2; o[2] = Math.min(9, (b - a) / 2); o[3] = Math.max(o[3], Q[k + 3]); } else near.push([Q[k], Q[k + 1], Q[k + 2], Q[k + 3]]); }
    // Each eases in, follows what it stands for and eases out: one that came and went at once would make the crown tremble.
    const next = []; for (const was of pushes) { const k = near.findIndex(o => Math.abs(was[0] - o[0]) < 5 && Math.abs(was[1] - o[1]) < 7), o = k < 0 ? [was[0], was[1], was[2], 0] : near.splice(k, 1)[0], q = was.map((v, j) => v + (o[j] - v) * (k < 0 ? 0.06 : 0.12)); if (k >= 0 || q[3] > 0.01) next.push(q); else continue; if (k < 0) q[2] *= 0.95; }
    near.sort((a, b) => Math.hypot(a[0] - cam.x, a[1] - cam.y) - Math.hypot(b[0] - cam.x, b[1] - cam.y)); for (const o of near) if (next.length < 8) next.push([o[0], o[1], 0, 0]); pushes = next; next.forEach((o, k) => pushed.set(o, k * 4)); return { n: next.length, list: pushed };
  }

  // Mist at dawn, a little at dusk, in rain and snow, and always a breath of it.
  function mist() { const hour = info.time, bell = (at, wide) => Math.exp(-(((hour - at) / wide) ** 2)); return reef ? 0.04 : 0.07 + 0.42 * bell(0.27, 0.05) + 0.16 * bell(0.75, 0.05) + (info.weather > 1 ? 0.30 : 0); }

  let booms = [];
  function boom(x, y, power, t) { booms.push({ x, y, power, t }); if (booms.length > 8) booms.shift(); }
  // The last four explosions, as the shader wants them: place, age, power.
  // The four fires nearest to the middle of the view: x, y of the flame, half its width, how high the air trembles over it.
  const FIRES = { fogueira: [5, 3, 17], fornalha: [3.4, 11, 9], tocha: [1.2, 5, 8], caldeirao: [3, 8, 9] };
  function hot() {
    const w = S.frame?.info?.wild, all = []; for (const o of w?.fixtures || []) { const f = FIRES[S.catalog?.wild?.items[o[1]]?.key]; if (f) all.push([o[2] + o[4] / 2, o[3] - f[1], f[0], f[2], Math.hypot(o[2] - S.cam.x, o[3] - S.cam.y)]); }
    all.sort((a, b) => a[4] - b[4]); return [0, 1, 2, 3].flatMap(k => all[k]?.slice(0, 4) || [0, 0, 0, 0]);
  }
  function rings(time) { booms = booms.filter(b => time - b.t < 2.6 && time >= b.t); return [0, 1, 2, 3].flatMap(k => { const b = booms[booms.length - 1 - k]; return b ? [b.x, b.y, time - b.t, b.power] : [0, 0, 0, 0]; }); }

  return {
    get torch() { return torch; }, puffs, shows, read, ripple, setLand, setGround(land) { natural = land; landed = true; }, slide, look, sky, glide, press, mist, boom, rings, hot,
    // true once for each change: the picture of depths, the picture of leaf forms
    get news() { const v = news; news = false; return v; }, get fresh() { const v = fresh; fresh = false; return v; },
    get w() { return w; }, get h() { return h; }, get info() { return info; }, get trunks() { return trunks; }, get raw() { return raw; }, get bytes() { return bytes; }, get forms() { return forms; }, get lines() { return lines; }, get booms() { return booms; },
    get wetness() { return wetness; }, get heat() { return heat; }, get wild() { return wild; }, get swings() { return swings; }, get horizon() { return horizon; }, get level() { return level; }, get place() { return place; }, get tint() { return tint; }, get reef() { return reef; }, get moss() { return moss; },
    get wind() { return Math.max(-4, Math.min(4, info.wind || 0)); },
    hollow: (x, y) => hollow && hollow[y * w + x] > 160, bedAt: x => line ? line.top[Math.max(0, Math.min(w - 1, x | 0))] : h, get peak() { return line ? line.top.reduce((a, b) => Math.min(a, b), h) : h; },
  };
}
