// Draws the cells with WebGL2. upload(frame) takes the buffers of the engine, draw(camera, time)
// paints the window. Two small things are worked out here because a shader cannot: how deep each
// cell of liquid lies, and where the ground begins in each column (caves are below it).
import { QUAD, PREP, SCENE, PLAIN } from "./shaders.js";
import { ownerOf } from "./species.js";
import { BAKE } from "./bakes.js";
import { AIR, DOWN, UP, FINAL } from "./light.js";
import { SEED, CASCADE, GATHER, TRAIL, CASCADES, grading } from "./glow.js";
import { TUBES } from "./bark.js";
import { FLOATS } from "./trunks.js";
import { leafForms, slideLeaves } from "./crowns.js";
import { shift, origin, setOrigin } from "./slide.js";
import { land, SIDE } from "./distance.js";
import { orderLand } from "./studio.js";

export async function makeRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  // All programs are handed over first and asked for later, so that the card can compile them side by side.
  function begin(source, vertex = QUAD) {
    const p = gl.createProgram(), parts = [];
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); parts.push(s);
    }
    gl.linkProgram(p); return { p, parts };
  }
  function ready({ p, parts }) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map(s => gl.getShaderInfoLog(s)).join("") || gl.getProgramInfoLog(p));
    const at = {};
    for (let k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; k >= 0; k--) { const n = gl.getActiveUniform(p, k).name; at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  }
  function texture(mag, min) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  const deep16 = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")), SPAN = deep16 ? 1 : 2;      // without pictures of 16 bits light is kept halved
  const begun = [[PLAIN], [FINAL], [AIR], [PREP], [BAKE], [TUBES.fragment, TUBES.vertex], [DOWN], [UP], [SEED], [CASCADE], [GATHER], [TRAIL]].map(s => begin(...s)), side = gl.getExtension("KHR_parallel_shader_compile"), painted = side ? begin(SCENE) : null; if (!side) begun[0] = begin(SCENE);
  if (side) while (!begun.every(o => gl.getProgramParameter(o.p, side.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30));      // the page stays alive meanwhile
  let [scene, final, airy, prep, bake, tubes, down, up, seed, cascade, gather, trailing] = begun.map(ready), making = !!painted;
  // The full picture takes over when the card has it ready: true once, when that happens.
  const finished = () => { if (!making || !gl.getProgramParameter(painted.p, side.COMPLETION_STATUS_KHR)) return false; making = false; scene = ready(painted); return true; };
  const N = gl.NEAREST, L = gl.LINEAR, M = gl.LINEAR_MIPMAP_LINEAR;
  const tex = { uPix: texture(N, N), uLight: texture(L, L), uAux: texture(L, L), uMask: texture(L, M), uGlow: texture(L, M), uSmoke: texture(L, M), uSolid: texture(L, M), uLiquid: texture(L, L), uDepth: texture(L, L), uLines: texture(L, L), uTubes: texture(N, N), uForm: texture(N, N), uNoise: texture(L, L) };
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 65536 }, () => Math.random() * 256));
  // the tiles of bakes.js and the far land of distance.js
  const repeats = up => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); if (up) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); };
  for (const [part, name, side] of [[0, "uTile", 2048], [1, "uNet", 512]]) {
    tex[name] = texture(L, M); repeats(true); gl.texImage2D(gl.TEXTURE_2D, 0, part ? gl.RGB10_A2 : gl.RGBA8, side, side, 0, gl.RGBA, part ? gl.UNSIGNED_INT_2_10_10_10_REV : gl.UNSIGNED_BYTE, null);
    const to = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[name], 0);
    gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, side, side); gl.useProgram(bake.p); gl.bindTexture(gl.TEXTURE_2D, tex.uNoise); gl.uniform1f(bake.at.uPart, part); gl.uniform1f(bake.at.uSide, side); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, tex[name]); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(to);
  }
  tex.uLand = texture(L, M); repeats(false);
  let place = null, tint = [0.3, 0.4, 0.4], reef = 0, fading = false; const shows = new Float32Array(3);      // how far each plane of the land has come up out of the haze
  // soft: the old land sinks into the haze first (a person walks from one land into the next).
  function setLand(key, soft) {
    fading = false; if (key === place) return; if (soft && place && shows.some(v => v > 0.02)) { fading = true; return; } place = key; moved = true; const l = land(key); tint = [1, 3, 5].map(k => parseInt(l[4].slice(k, k + 2), 16) / 255); reef = l[3] === "reef" || key === "paredao" || key === "abismo" ? 1 : 0; moss = l[5] >= 0.8 ? 1 : 0.15;
    const use = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.uLand); };
    use(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIDE.w, SIDE.h * SIDE.planes, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.generateMipmap(gl.TEXTURE_2D); shows.fill(0);
    orderLand(key, SIDE.planes, (n, c) => { use(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, n * SIDE.h, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); shows[n] = 0.01; c.close?.(); });
  }
  // the strips of the trunks and the picture they are drawn into
  const wood = gl.createVertexArray(), corners = gl.createBuffer(), woodTo = gl.createFramebuffer(), blank = gl.createVertexArray(); let woodSize = "", woodSeen = -1, trunks = null, moss = 0, wetness = 0, heat = 0; const bark = new Float32Array(128);
  gl.bindVertexArray(wood); gl.bindBuffer(gl.ARRAY_BUFFER, corners); for (const [name, size, from] of [["aAt", 2, 0], ["aTube", 4, 2], ["aSlot", 1, 6]]) { const at = gl.getAttribLocation(tubes.p, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, from * 4); }
  const NOTHING = new Uint32Array(4), seenTubes = { x: 0, y: 0, zoom: 0, W: 0, H: 0, version: -2 };
  function drawTubes(cam, zoom, W, H) {      // W, H: how much of the picture is used
    const s = seenTubes, m = trunks?.mesh, version = m ? m.version : -1; if (s.x === cam.x && s.y === cam.y && s.zoom === zoom && s.W === W && s.H === H && s.version === version) return;
    s.x = cam.x; s.y = cam.y; s.zoom = zoom; s.W = W; s.H = H; s.version = version; gl.activeTexture(gl.TEXTURE0); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, woodTo);
    if (woodSize !== canvas.width + "x" + canvas.height) { woodSize = canvas.width + "x" + canvas.height; gl.bindTexture(gl.TEXTURE_2D, tex.uTubes); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, canvas.width, canvas.height, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.uTubes, 0); }
    gl.viewport(0, 0, W, H); gl.clearBufferuiv(gl.COLOR, 0, NOTHING); if (!m || !m.used) return;
    gl.bindVertexArray(wood); if (m.version !== woodSeen) { woodSeen = m.version; gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.used * FLOATS), gl.DYNAMIC_DRAW); m.palette.forEach((q, k) => bark.set([...q.color.map(v => v / 255), q.bark], k * 4)); }
    gl.useProgram(tubes.p); gl.uniform2f(tubes.at.uView, W, H); gl.uniform2f(tubes.at.uCam, cam.x, cam.y); gl.uniform1f(tubes.at.uZoom, zoom); gl.drawArrays(gl.TRIANGLES, 0, m.used); gl.bindVertexArray(blank);
  }
  const names = Object.keys(tex), fbo = [gl.createFramebuffer(), gl.createFramebuffer()], PARTS = [["uMask", "uSolid", "uLiquid"], ["uGlow", "uSmoke", null]];
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let churn, wasWet, stirred = false, wild = false, rippled = false, swings = false, forms, sizes = {}, w = 0, h = 0, depth, hollow, shade, open, stack, both, bytes, lines, line = null, settle = 3, moved = false, lastTick = 0, raw = false, fresh = false, news = true, count = 0, horizon = 100, level = 100, info = null, water = [0.2, 0.5, 0.7];

  function resize(f) {
    w = f.w; h = f.h; depth = new Uint8Array(w * h); forms = new Uint8Array(w * h * 4); hollow = new Uint8Array(w * h); shade = new Uint8Array(w * h); open = new Uint8Array(w * h); stack = new Int32Array(w * h); both = new Uint32Array(w * h); churn = new Uint8Array(w * h); wasWet = new Uint8Array(w * h); stirred = false; bytes = new Uint8Array(both.buffer); lines = new Float32Array(w * 4).fill(h); count = 0;
    PARTS.forEach((part, n) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[n]);
      part.forEach((name, k) => {
        if (!name) return;
        gl.deleteTexture(tex[name]); tex[name] = texture(L, M);
        gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, tex[name], 0);
      });
      gl.drawBuffers(part.map((name, k) => name ? gl.COLOR_ATTACHMENT0 + k : gl.NONE));
    });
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
    if (eye) eye = [eye[0] + dx, eye[1] + dy, eye[2] + dx, eye[3] + dy]; watched = [watched[0] + dx, watched[1] + dy, watched[2] + dx, watched[3] + dy]; laid = null; last.x += dx; last.y += dy; if (trailAt) { trailAt.x += dx; trailAt.y += dy; } digging = null; hasty = news = fresh = true;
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
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const c = raw[y * 2 * w + x * 2] >>> 29; if (c === 1 && y > 1) open_[x] = 0; keep[i] = c === 1 ? 0.885 : c === 2 ? 0.97 : 0.955; v[i] = open_[x]; }
    for (let turn = 0; turn < 2; turn++) {
      for (let y = 1, i = W; y < H; y++) { for (let x = 0; x < W; x++, i++) { const a = Math.max(v[i - W], x ? v[i - 1] : 0) * keep[i]; if (a > v[i]) v[i] = a; } }
      for (let y = H - 2; y >= 0; y--) for (let x = W - 1, i = y * W + x; x >= 0; x--, i--) { const a = Math.max(v[i + W], x < W - 1 ? v[i + 1] : 0) * keep[i]; if (a > v[i]) v[i] = a; }
    }
  }
  function upload(f) {
    if (f.w !== w || f.h !== h) resize(f);
    trunks = f.trunks; info = f.info; raw = f.pix[3] >> 5 === 7;
    if (!info.wild && natural) { natural = line = null; }
    if (!raw) { const cells = new Uint32Array(f.pix.buffer, f.pix.byteOffset, w * h), rest = w * h > 7e5 ? 2 : 1; let deep = false; const grown = !line || line.w !== w || line.h !== h; const step = f.info.tick - lastTick; if (step < 0 || step > (moved ? 40 : 600) || grown && !f.info.grown) { settle = 3; moved = false; } lastTick = f.info.tick;      // another world, by its clock
      const anew = grown || settle > 0; if (anew || count % (4 * rest) === 0) { findDepth(cells); deep = true; }
      const early = settle-- > 0 || grown; if (natural) { if (landed || grown) layGround(); } else if (early) keepGround(f.pix, f.info.grown); if (grown) digging = null; if ((digging || grown || hasty || count % (18 * rest) === 1) && (hasty = false, dig(cells, grown ? 1e9 : 2))) deep = true; if (leafForms(f.pix, forms, w, f.trunks?.boughs || [], count)) fresh = true; if (anew || count % (12 * rest) === 2) { findSky(cells); deep = true; }
      if (deep) for (let y = 0, i = 0; y < h; y++) { const row = Math.min((h >> 1) - 1, y >> 1) * skyW; for (let x = 0; x < w; x++, i++) both[i] = (depth[i] | hollow[i] << 8 | churn[i] << 16 | skyly[row + Math.min(skyW - 1, x >> 1)] * 255 << 24) >>> 0; }
      if (findChurn(cells, f.steps ?? 1)) deep = true; count++; if (deep) news = true; }      // one texture: a card has 16 places
    const put = (n, fmt, W, H, format, type, data) => { gl.bindTexture(gl.TEXTURE_2D, tex[n]); const size = W + "x" + H; if (sizes[n] === size) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, format, type, data); else { sizes[n] = size; gl.texImage2D(gl.TEXTURE_2D, 0, fmt, W, H, 0, format, type, data); } };
    gl.activeTexture(gl.TEXTURE0);
    wetness = f.ambient?.wet || 0; heat = f.ambient?.heat || 0;
    put("uPix", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, f.pix);
    put("uLight", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.light);
    put("uAux", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.aux);
    if (news) { news = false; put("uDepth", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes); }
    if (fresh) { fresh = false; put("uForm", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, forms); }
    const flat = f.surface?.length === w * 2; for (let x = 0; x < w; x++) { lines[x * 4] = flat ? f.surface[x * 2] : -99; lines[x * 4 + 1] = flat ? f.surface[x * 2 + 1] : 0; }
    put("uLines", gl.RGBA16F, w, 1, gl.RGBA, gl.FLOAT, lines);      // of each column: water, its slope, ground, face of the ground
    if (raw) return;
    gl.viewport(0, 0, w, h);
    gl.useProgram(prep.p);
    PARTS.forEach((part, n) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[n]);
      gl.uniform1f(prep.at.uPart, n);
      gl.bindTexture(gl.TEXTURE_2D, tex.uPix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    for (const name of PARTS.flat()) if (name) { gl.bindTexture(gl.TEXTURE_2D, tex[name]); gl.generateMipmap(gl.TEXTURE_2D); }
  }

  // The surface as it swings now, between two pictures of the engine; high: how far it swings (waves.js).
  function ripple(surface, high) {
    if (raw || surface.length !== w * 2 || !(high > 0 || rippled)) return; rippled = high > 0; swings = high > 0.12;
    for (let x = 0; x < w; x++) { lines[x * 4] = surface[x * 2]; lines[x * 4 + 1] = surface[x * 2 + 1]; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.uLines); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, 1, gl.RGBA, gl.FLOAT, lines);
  }

  // The shader of the world is dear, so it paints into a picture of its own. While the camera rests only one
  // part of the strips is painted anew each time, the others are a picture old (not where water is wild: its strips would not fit); while it moves the whole is painted
  // with fewer pixels. How far this goes is the grade, which app.js moves by the speed of the machine.
  const GRADES = [{ parts: 1, move: 1 }, { parts: 2, move: 0.8 }, { parts: 2, move: 0.65 }, { parts: 3, move: 0.5 }], ACROSS = 4;
  const sheet = { t: texture(L, L), f: gl.createFramebuffer() }, rough = { t: texture(L, L), f: gl.createFramebuffer() }, last = { x: 0, y: 0, z: 0, W: 0, H: 0, place: null, indoor: null, raw: null };
  let grade = 1, done = 0, turn = 0, size = 0;      // done: a bit for each part that shows the present view
  // The passes after it (light.js): whole holds the picture while it is put together from parts, steps the bloom, fog the air.
  const target = () => ({ t: texture(L, L), f: gl.createFramebuffer(), w: 0, h: 0 }), whole = target(), fog = target(), steps = Array.from({ length: 6 }, target);
  const field = target(), casts = [target(), target()], glowing = target(), trails = [target(), target()], grades = [0, 1].map(sea => { const { N, d } = grading(sea), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, L], [gl.TEXTURE_MAG_FILTER, L], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); return t; });
  let booms = [], trailAt = null;
  const size2 = (o, W, H) => { o.w = W; o.h = H; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); picture(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  const pass = (q, to, list) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.useProgram(q.p); feed(q, list); };
  // Radiance cascades from the farthest to the nearest, then one picture of all light that arrives.
  function shineAround(from, view) {
    pass(seed, field, [["uSheet", from.t], ["uMask", tex.uMask]]); about(seed, view, view.zoom, view.W, view.H, 0); gl.uniform2f(seed.at.uField, field.w, field.h); gl.uniform1f(seed.at.uSpan, SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (let k = CASCADES - 1; k >= 0; k--) { pass(cascade, casts[k & 1], [["uSeed", field.t], ["uNext", casts[k + 1 & 1].t]]); gl.uniform2f(cascade.at.uField, field.w, field.h); gl.uniform1f(cascade.at.uLevel, k); gl.uniform1f(cascade.at.uPer, 5 / view.zoom); gl.uniform1i(cascade.at.uGo, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    pass(gather, glowing, [["uNext", casts[0].t]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const picture = (W, H) => gl.texImage2D(gl.TEXTURE_2D, 0, deep16 ? gl.RGBA16F : gl.RGBA8, W, H, 0, gl.RGBA, deep16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  const feed = (q, list) => list.forEach(([name, t], k) => { if (!q.at[name]) return; gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(q.at[name], k); });
  function about(q, cam, zoom, W, H, time) { gl.uniform2f(q.at.uView, W, H); gl.uniform2f(q.at.uCam, cam.x, cam.y); gl.uniform2f(q.at.uSize, w, h); gl.uniform1f(q.at.uZoom, zoom); gl.uniform1f(q.at.uTime, time % 3600); gl.uniform1f(q.at.uHour, info.time); gl.uniform1f(q.at.uDay, info.day); sky(q, cam); }
  // Where the line of the sky lies and the way of the sun over it. In the endless world both go with the one who looks,
  // from absolute row 0 up, so that they do not know of the window.
  function sky(q, cam) {
    if (natural) { horizon = level = -origin.y + Math.min(0, cam.y + origin.y + 10) * 0.85; gl.uniform3f(q.at.uSky, cam.x, 190, 64); } else gl.uniform3f(q.at.uSky, w / 2, w, horizon);
    gl.uniform1f(q.at.uHorizon, horizon); gl.uniform2f(q.at.uFrom, origin.x, origin.y);
  }
  function finish(from, view, time, indoor) {
    const { W, H, zoom, dot, art } = view, cam = view;
    const fx = !raw && grade < 3, levels = grade < 2 ? steps.length : 4; gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(blank);
    if (fx) {      // mist: at dawn, a little at dusk, in rain and snow, and always a breath of it
      const hour = info.time, bell = (at, wide) => Math.exp(-(((hour - at) / wide) ** 2)), wet = info.weather > 1 ? 0.30 : 0, mist = reef ? 0.04 : 0.07 + 0.42 * bell(0.27, 0.05) + 0.16 * bell(0.75, 0.05) + wet;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fog.f); gl.viewport(0, 0, fog.w, fog.h); gl.useProgram(airy.p); feed(airy, [["uMask", tex.uMask], ["uLines", tex.uLines], ["uNoise", tex.uNoise], ["uLight", tex.uLight], ["uDepth", tex.uDepth]]); about(airy, cam, zoom * fog.w / W, fog.w, fog.h, time);
      gl.uniform1f(airy.at.uMist, mist); gl.uniform4fv(airy.at["uCloud[0]"], puffs.far); gl.uniform1i(airy.at.uClouds, indoor ? 0 : puffs.n); gl.uniform1f(airy.at.uGrey, info.weather > 3 ? 0.8 : info.weather > 1 ? 0.55 : 0); gl.uniform1f(airy.at.uIndoor, indoor ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!raw) {
      gl.useProgram(down.p); let t = from.t, tw = W, th = H; for (let k = 0; k < levels; k++) { const o = steps[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); feed(down, [["uFrom", t]]); gl.uniform2f(down.at.uStep, 1 / tw, 1 / th); gl.uniform1f(down.at.uFirst, k ? 0 : SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3); t = o.t; tw = o.w; th = o.h; }
      if (fx) {
        const o = trailAt || view; trails.reverse(); pass(trailing, trails[0], [["uFrom", steps[0].t], ["uPrev", trails[1].t]]); gl.uniform2f(trailing.at.uStep, 1 / steps[0].w, 1 / steps[0].h); gl.uniform1f(trailing.at.uKeep, o.zoom === zoom && time > (o.time ?? 0) ? Math.pow(0.02, Math.min(0.1, time - (o.time ?? time))) : 0); gl.uniform2f(trailing.at.uMove, (cam.x - o.x) * zoom / W, -(cam.y - o.y) * zoom / H); gl.drawArrays(gl.TRIANGLES, 0, 3); trailAt = { x: cam.x, y: cam.y, zoom, time };
        shineAround(from, view);
      }
      gl.useProgram(up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let k = levels - 1; k > 0; k--) { const a = steps[k], b = steps[k - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); feed(up, [["uFrom", a.t]]); gl.uniform2f(up.at.uStep, 1 / a.w, 1 / a.h); gl.uniform1f(up.at.uGain, 0.85); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, arts); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const near = zoom * 0.24 > 4; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); if (near) gl.generateMipmap(gl.TEXTURE_2D);      // softened pictures for the wide shades of near things
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(final.p); feed(final, [["uArt", arts], ["uSheet", from.t], ["uAir", fog.t], ["uBloom", steps[0].t], ["uMask", tex.uMask], ["uLines", tex.uLines], ["uNoise", tex.uNoise], ["uGlowing", glowing.t], ["uTrail", trails[0].t]]); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_3D, grades[reef]); gl.uniform1i(final.at.uGrade, 12); gl.uniform2f(final.at.uAirSize, fog.w, fog.h); booms = booms.filter(b => time - b.t < 1.6 && time >= b.t); gl.uniform4fv(final.at["uBoom[0]"], [0, 1, 2, 3].flatMap(k => { const b = booms[booms.length - 1 - k]; return b ? [b.x, b.y, time - b.t, b.power] : [0, 0, 0, 0]; })); about(final, cam, zoom, W, H, time);
    gl.uniform2f(final.at.uFull, W * dot, H * dot); gl.uniform1f(final.at.uDot, dot); gl.uniform1f(final.at.uIndoor, indoor ? 1 : 0); gl.uniform1f(final.at.uSea, reef); gl.uniform1f(final.at.uRaw, raw ? 1 : 0); gl.uniform1f(final.at.uFx, fx ? 1 : 0); gl.uniform1f(final.at.uWind, Math.max(-4, Math.min(4, info.wind || 0))); gl.uniform1f(final.at.uSpan, SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const arts = texture(gl.NEAREST, gl.NEAREST);
  function room(W, H) {
    for (const o of [sheet, rough, whole]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); picture(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
    steps.forEach((o, k) => { o.w = Math.max(1, W >> k + 1); o.h = Math.max(1, H >> k + 1); gl.bindTexture(gl.TEXTURE_2D, o.t); picture(o.w, o.h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); });
    const s = Math.max(2, W / 320), fw = Math.ceil(W / s / 16) * 16, fh = Math.ceil(H / s / 16) * 16; size2(field, fw, fh); size2(glowing, fw, fh); for (const o of casts) size2(o, fw * 2, fh * 2); for (const o of trails) size2(o, steps[0].w, steps[0].h); trailAt = null;
    fog.w = Math.min(480, Math.max(1, canvas.width >> 2)); fog.h = Math.max(1, Math.round(fog.w * H / W)); gl.bindTexture(gl.TEXTURE_2D, fog.t); picture(fog.w, fog.h); gl.bindFramebuffer(gl.FRAMEBUFFER, fog.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fog.t, 0);
  }
  let pushes = []; const pushed = new Float32Array(32);
  const one = (n, v) => gl.uniform1f(scene.at[n], v);
  function world(to, cam, zoom, W, H, time, flash, indoor, parts, part) {
    if (!raw) drawTubes(cam, zoom, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, W, H); gl.useProgram(scene.p);
    for (let k = 0; k < names.length; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[names[k]]); gl.uniform1i(scene.at[names[k]], k); }
    // Clouds glide from one picture of the engine to the next, in all that can be measured of them.
    { const list = (info.clouds || []).slice(0, 9); puffs.n = list.length; list.forEach((c, k) => { const now = [c[0], c[1], c[2], c[3], c[6] || 0, c[7] || 0, c[8] || 0, c[9] || 0]; let o = drift.get(c[4]); if (!o || Math.abs(o[0] - now[0]) > 30) drift.set(c[4], o = now); else for (let j = 0; j < 8; j++) o[j] += (now[j] - o[j]) * 0.06; puffs.far.set([o[0], o[1], o[2], Math.min(0.99, o[6]) + 2 * Math.round(o[7] * 20) + (c[5] ? 64 : 0)], k * 4)      /* three values in one: brown, how hard it reacts, whether it rains */; puffs.more.set([o[3], c[4], o[4], o[5]], k * 4); }); if (drift.size > 40) drift.clear(); gl.uniform4fv(scene.at["uCloud[0]"], puffs.far); gl.uniform4fv(scene.at["uCloud2[0]"], puffs.more); gl.uniform1i(scene.at.uClouds, puffs.n); one("uMoon", info.moon ?? 0.5); }
    one("uZoom", zoom); one("uTime", time % 3600); one("uHour", info.time); one("uDay", info.day); one("uSeason", info.season); one("uWeather", info.weather); one("uWind", Math.max(-4, Math.min(4, info.wind || 0))); sky(scene, cam); one("uLevel", level);
    {      // the weights on plants near the middle of the view, those of one thing taken together
      const Q = info.press || [], near = []; for (let k = 0; k < Q.length; k += 4) { const o = near.find(o => Math.abs(o[0] - Q[k]) < o[2] + Q[k + 2] + 2 && Math.abs(o[1] - Q[k + 1]) < 8); if (o) { const a = Math.min(o[0] - o[2], Q[k] - Q[k + 2]), b = Math.max(o[0] + o[2], Q[k] + Q[k + 2]); o[0] = (a + b) / 2; o[2] = Math.min(9, (b - a) / 2); o[3] = Math.max(o[3], Q[k + 3]); } else near.push([Q[k], Q[k + 1], Q[k + 2], Q[k + 3]]); }
      near.sort((a, b) => Math.hypot(a[0] - cam.x, a[1] - cam.y) - Math.hypot(b[0] - cam.x, b[1] - cam.y)); near.length = Math.min(8, near.length);
      const next = near.map(o => { const was = pushes.find(q => Math.abs(q[0] - o[0]) < 4 && Math.abs(q[1] - o[1]) < 6) || [o[0], o[1], 0, 0]; return was.map((v, j) => v + (o[j] - v) * 0.15); }); pushes = next; next.forEach((o, k) => pushed.set(o, k * 4)); gl.uniform4fv(scene.at["uPush[0]"], pushed); gl.uniform1i(scene.at.uPushes, next.length);
    }
    gl.uniform1i(scene.at.uGo, 1); one("uSpan", SPAN); one("uReef", reef); one("uDark", place === "abismo" ? 1 : 0); one("uMoss", moss); one("uWet", wetness); one("uHeat", heat); one("uFlash", flash); one("uRaw", raw ? 1 : 0); one("uIndoor", indoor ? 1 : 0);
    gl.uniform2f(scene.at.uView, W, H); gl.uniform2f(scene.at.uCam, cam.x, cam.y); gl.uniform2f(scene.at.uSize, w, h);
    gl.uniform3fv(scene.at.uWater, water); gl.uniform3fv(scene.at.uTint, tint); gl.uniform3fv(scene.at.uShows, shows); gl.uniform4fv(scene.at["uBark[0]"], bark);
    if (parts === 1) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
    gl.enable(gl.SCISSOR_TEST); const n = parts * ACROSS; for (let k = part; k < n; k += parts) { const a = Math.round(W * k / n); gl.scissor(a, 0, Math.round(W * (k + 1) / n) - a, H); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST);
  }
  // view: x, y the cell in the middle, zoom dots for a cell, W and H the picture in dots, dot pixels of the canvas for
  // one of them, art the canvas with animals and things in the same dots.
  function draw(view, time, flash, indoor) {
    if (!info) return; eye = [view.x - view.W / 2 / view.zoom, view.y - view.H / 2 / view.zoom, view.x + view.W / 2 / view.zoom, view.y + view.H / 2 / view.zoom]; if (finished()) { done = 0; size = 0; } for (let n = 0; n < 3; n++) if (shows[n] > 0) shows[n] = fading ? Math.max(0.001, shows[n] - 0.04) : Math.min(1, shows[n] + 0.03); const { W, H, zoom, dot } = view, { parts, move } = dot > 1 ? { parts: 1, move: 1 } : GRADES[grade], o = last, z = Math.round(zoom * 1e4);
    if (o.W !== W || o.H !== H) { room(W, H); done = 0; size = 0; } const cut = o.place !== place || o.indoor !== indoor || o.raw !== raw || o.W !== W || o.H !== H, moves = o.x !== view.x || o.y !== view.y || o.z !== z;
    o.x = view.x; o.y = view.y; o.z = z; o.W = W; o.H = H; o.place = place; o.indoor = indoor; o.raw = raw; const all = (1 << parts) - 1;
    if (moves && !cut && move < 1) { done = 0; size = move; world(rough, view, zoom * move, Math.round(W * move), Math.round(H * move), time, flash, indoor, 1, 0); }
    else if (parts === 1 || (wild || swings) && grade < 2 || cut || moves || flash > 0.02 || !size && done !== all) { world(sheet, view, zoom, W, H, time, flash, indoor, 1, 0); done = all; }
    else { turn = (turn + 1) % parts; world(sheet, view, zoom, W, H, time, flash, indoor, parts, turn); done |= 1 << turn; }
    if (done === all) { finish(sheet, view, time, indoor); return; }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, whole.f); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rough.f); gl.blitFramebuffer(0, 0, Math.round(W * size), Math.round(H * size), 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    if (done) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sheet.f); const n = parts * ACROSS; for (let k = 0; k < n; k++) if (done >> k % parts & 1) { const a = Math.round(W * k / n), b = Math.round(W * (k + 1) / n); gl.blitFramebuffer(a, 0, b, H, a, 0, b, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); } }
    finish(whole, view, time, indoor);
  }

  return { boom(x, y, power, t) { booms.push({ x, y, power, t }); if (booms.length > 8) booms.shift(); }, get booms() { return booms; }, grades: GRADES.length, get grade() { return grade; }, set grade(v) { if (v !== grade) { grade = v; done = 0; size = 0; } }, setWater(hex) { water = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255); }, get making() { return making; }, setLand, upload, ripple, draw, slide, setOrigin, setGround(land) { natural = land; landed = true; }, hollow: (x, y) => hollow && hollow[y * w + x] > 160, bedAt: x => line ? line.top[Math.max(0, Math.min(w - 1, x | 0))] : h, get raw() { return raw; }, get horizon() { return horizon; }, get peak() { return line ? line.top.reduce((a, b) => Math.min(a, b), h) : h; } };
}
