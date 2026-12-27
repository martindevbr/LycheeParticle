// Draws the cells with WebGL2. upload(frame) takes the buffers of the engine, draw(camera, time)
// paints the window. Two small things are worked out here because a shader cannot: how deep each
// cell of liquid lies, and where the ground begins in each column (caves are below it).
import { QUAD, PREP, SCENE } from "./shaders.js";
import { BAKE } from "./bakes.js";
import { TUBES } from "./bark.js";
import { FLOATS } from "./trunks.js";
import { leafForms } from "./crowns.js";
import { land, paintLand } from "./distance.js";

export function makeRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  function program(source, vertex = QUAD) {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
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

  const prep = program(PREP), scene = program(SCENE), bake = program(BAKE), tubes = program(TUBES.fragment, TUBES.vertex);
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
  let place = null, tint = [0.3, 0.4, 0.4], reef = 0;
  function setLand(key) {
    if (key === place) return; place = key; moved = true; const l = land(key); tint = [1, 3, 5].map(k => parseInt(l[4].slice(k, k + 2), 16) / 255); reef = l[3] === "reef" || key === "abismo" ? 1 : 0; moss = l[5] >= 0.8 ? 1 : 0.15;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.uLand); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paintLand(key)); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // the strips of the trunks and the picture they are drawn into
  const wood = gl.createVertexArray(), corners = gl.createBuffer(), woodTo = gl.createFramebuffer(), blank = gl.createVertexArray(); let woodSize = "", woodSeen = -1, trunks = null, moss = 0; const bark = new Float32Array(128);
  gl.bindVertexArray(wood); gl.bindBuffer(gl.ARRAY_BUFFER, corners); for (const [name, size, from] of [["aAt", 2, 0], ["aTube", 4, 2], ["aSlot", 1, 6]]) { const at = gl.getAttribLocation(tubes.p, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, from * 4); }
  function drawTubes(cam, zoom) {
    const W = canvas.width, H = canvas.height; gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, woodTo);
    if (woodSize !== W + "x" + H) { woodSize = W + "x" + H; gl.bindTexture(gl.TEXTURE_2D, tex.uTubes); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, W, H, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.uTubes, 0); }
    gl.viewport(0, 0, W, H); gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]); const m = trunks?.mesh; if (!m || !m.used) return;
    gl.bindVertexArray(wood); if (m.version !== woodSeen) { woodSeen = m.version; gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.used * FLOATS), gl.DYNAMIC_DRAW); m.palette.forEach((q, k) => bark.set([...q.color.map(v => v / 255), q.bark], k * 4)); }
    gl.useProgram(tubes.p); gl.uniform2f(tubes.at.uView, W, H); gl.uniform2f(tubes.at.uCam, cam.x, cam.y); gl.uniform1f(tubes.at.uZoom, zoom); gl.drawArrays(gl.TRIANGLES, 0, m.used); gl.bindVertexArray(blank);
  }
  const names = Object.keys(tex), fbo = [gl.createFramebuffer(), gl.createFramebuffer()], PARTS = [["uMask", "uSolid", "uLiquid"], ["uGlow", "uSmoke", null]];
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let forms, sizes = {}, w = 0, h = 0, depth, hollow, both, bytes, lines, line = null, settle = 3, moved = false, lastTick = 0, raw = false, fresh = false, count = 0, horizon = 100, level = 100, info = null, water = [0.2, 0.5, 0.7];

  function resize(f) {
    w = f.w; h = f.h; depth = new Uint8Array(w * h); forms = new Uint8Array(w * h * 4); hollow = new Uint8Array(w * h); both = new Uint16Array(w * h); bytes = new Uint8Array(both.buffer); lines = new Float32Array(w * 4).fill(h); count = 0;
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
  function findDepth(pix) {
    for (let y = 0, i = 0; y < h; y++) {
      const row = i;
      for (let x = 0; x < w; x++, i++) {
        const c = pix[i * 4 + 3] >> 5, up = y ? depth[i - w] : 0;
        depth[i] = c === 2 ? Math.min(250, up + 1) : c === 0 || c === 4 ? 0 : up;
        if (x && c === 2 && depth[i - 1] > depth[i] + 2) depth[i] = depth[i - 1] - 2;
      }
      for (let x = w - 2, k = row + x; x >= 0; x--, k--) if (depth[k] && depth[k + 1] > depth[k] + 2) depth[k] = depth[k + 1] - 2;
    }
  }

  // The first cell of thick ground from above, without what is narrow (trunks, posts).
  function findGround(pix) {
    const top = new Float32Array(w), wide = new Float32Array(w), R = 16;
    for (let x = 0; x < w; x++) {
      let run = 0, y = 0;
      for (; y < h && run < 10; y++) run = pix[(y * w + x) * 4 + 3] >> 5 === 1 ? run + 1 : 0;
      top[x] = run >= 10 ? y - 10 : h;
    }
    // The face of the earth and of ponds as if no gallery opened in it: trunks are left out, shafts and steep
    // pits closed, gentle valleys kept. Air below this line is a hollow, never the sky.
    const face = new Float32Array(w), a = new Float32Array(w), slide = (from, to, r, pick) => { for (let x = 0; x < w; x++) { let v = from[x]; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = pick(v, from[k]); to[x] = v; } };
    const at = i => pix[i * 4 + 3], broad = (x, y) => { let n = 0; for (let k = Math.max(0, x - 10); k <= Math.min(w - 1, x + 10); k++) { const c = at(y * w + k) >> 5; if (c === 1 || c === 2) n++; } return n > 14; }, leafy = (x, y) => { for (let k = 1; k < 26 && y + k < h; k++) if (at((y + k) * w + x) >> 5 === 5) return true; return false; };
    for (let x = 0; x < w; x++) {      // two loose grains or water, or a solid that is broad there: trees have leaves below
      let soft = 0, y = 2; for (; y < h; y++) { const v = at(y * w + x), c = v >> 5; soft = v === 33 || c === 2 ? soft + 1 : 0; if (soft === 2 && (c === 2 || !leafy(x, y))) { y--; break; } if (c === 1 && broad(x, y) && !leafy(x, y)) break; }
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
    const mean = a => a.reduce((p, q) => p + q, 0) / w; horizon = Math.max(h * 0.25, mean(line.top)); level = Math.max(h * 0.2, line.face.slice().sort()[w * 0.7 | 0]);      // the far land stands on the low parts, not on a mountain
  }

  // Hollows: open cells two or more below the natural line with walls near on both sides and a roof over most of the way, or a
  // narrow shaft. An open pit, a roof on pillars or a stone in the air are none.
  function findHollows(pix) {
    const NEAR = 30, wall = i => { const c = pix[i * 4 + 3] >> 5; return c === 1 || c === 6; }, face = line.face, roof = new Uint8Array(w).fill(255); hollow.fill(0);
    let y0 = h; for (let x = 0; x < w; x++) y0 = Math.min(y0, face[x] | 0); y0 = Math.max(0, y0 - NEAR);
    for (let y = y0; y < h; y++) for (let x = 0; x < w;) {      // one stretch of open cells between two walls at a time
      const i = y * w + x; if (wall(i)) { roof[x++] = 0; continue; }
      let b = x; while (b < w && !wall(y * w + b)) b++;
      const wide = b - x, shut = x > 0 && b < w; let covered = 0; for (let k = x; k < b; k++) { roof[k] = Math.min(255, roof[k] + 1); if (roof[k] <= NEAR) covered++; }
      for (let k = x; k < b; k++) { const under = y - face[k]; if (shut && wide <= NEAR * 2 && under >= 2 && Math.min(k - x, b - 1 - k) < NEAR && (covered * 2 > wide || wide <= 14 && under > 3) && pix[(y * w + k) * 4 + 3] >> 5 !== 2) hollow[y * w + k] = 255; } x = b;
    }
    for (let y = y0; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!hollow[i] && wall(i) && (hollow[i - 1] === 255 || hollow[i + 1] === 255 || hollow[i - w] === 255 || hollow[i + w] === 255)) hollow[i] = 254; }      // up to under the edge of the walls
  }

  function upload(f) {
    if (f.w !== w || f.h !== h) resize(f);
    trunks = f.trunks; info = f.info; raw = f.pix[3] >> 5 === 7;
    if (!raw) { if (count % (w * h > 7e5 ? 4 : 1) === 0) findDepth(f.pix); const grown = !line || line.w !== w || line.h !== h; const step = f.info.tick - lastTick; if (step < 0 || step > (moved ? 40 : 600) || grown && !f.info.grown) { settle = 3; moved = false; } lastTick = f.info.tick;      // another world, by its clock
      if (settle-- > 0 || grown) keepGround(f.pix, f.info.grown); if (grown || count % (w * h > 7e5 ? 30 : 12) === 0) { findHollows(f.pix); } if (count % 30 === 0) { leafForms(f.pix, forms, w, f.trunks?.boughs || []); fresh = true; } count++; }
    const put = (n, fmt, W, H, format, type, data) => { gl.bindTexture(gl.TEXTURE_2D, tex[n]); const size = W + "x" + H; if (sizes[n] === size) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, format, type, data); else { sizes[n] = size; gl.texImage2D(gl.TEXTURE_2D, 0, fmt, W, H, 0, format, type, data); } };
    gl.activeTexture(gl.TEXTURE0);
    put("uPix", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, f.pix);
    put("uLight", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.light);
    put("uAux", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.aux);
    for (let i = 0, n = w * h; i < n; i++) both[i] = depth[i] | hollow[i] << 8;      // one texture: a card has 16 places
    put("uDepth", gl.RG8, w, h, gl.RG, gl.UNSIGNED_BYTE, bytes);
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

  // cam: x, y the cell in the middle, z pixels of the page for a cell; ratio: pixels of the canvas for one of the page.
  function draw(cam, ratio, time, flash, indoor) {
    if (!info) return;
    if (!raw) drawTubes(cam, cam.z * ratio);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(scene.p);
    names.forEach((n, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(scene.at[n], k); });
    const set = { uZoom: cam.z * ratio, uTime: time % 3600, uHour: info.time, uDay: info.day, uSeason: info.season, uWeather: info.weather, uWind: Math.max(-4, Math.min(4, info.wind || 0)), uHorizon: horizon, uLevel: level, uReef: reef, uMoss: moss, uFlash: flash, uRaw: raw ? 1 : 0, uIndoor: indoor ? 1 : 0 };
    for (const n in set) gl.uniform1f(scene.at[n], set[n]);
    gl.uniform2f(scene.at.uView, canvas.width, canvas.height);
    gl.uniform2f(scene.at.uCam, cam.x, cam.y);
    gl.uniform2f(scene.at.uSize, w, h);
    gl.uniform3fv(scene.at.uWater, water); gl.uniform3fv(scene.at.uTint, tint); gl.uniform4fv(scene.at["uBark[0]"], bark);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { setWater(hex) { water = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255); }, setLand, upload, draw, hollow: (x, y) => hollow && hollow[y * w + x] === 255, bedAt: x => line ? line.top[Math.max(0, Math.min(w - 1, x | 0))] : h, get raw() { return raw; }, get horizon() { return horizon; }, get peak() { return line ? line.top.reduce((a, b) => Math.min(a, b), h) : h; } };
}
