// Draws the cells with WebGL2. upload(frame) takes the buffers of the engine, draw(camera, time)
// paints the window. Two small things are worked out here because a shader cannot: how deep each
// cell of liquid lies, and where the ground begins in each column (caves are below it).
import { QUAD, PREP, SCENE } from "./shaders.js";

export function makeRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  function program(source) {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, source]]) {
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

  const prep = program(PREP), scene = program(SCENE);
  const N = gl.NEAREST, L = gl.LINEAR, M = gl.LINEAR_MIPMAP_LINEAR;
  const tex = { uPix: texture(N, N), uLight: texture(L, L), uAux: texture(L, L), uMask: texture(L, M), uGlow: texture(L, M), uSmoke: texture(L, M), uSolid: texture(L, M), uLiquid: texture(L, L), uDepth: texture(L, L), uGround: texture(L, L), uSurface: texture(L, L), uNoise: texture(L, L) };
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 65536 }, () => Math.random() * 256));
  const names = Object.keys(tex), fbo = [gl.createFramebuffer(), gl.createFramebuffer()], PARTS = [["uMask", "uSolid", "uLiquid"], ["uGlow", "uSmoke", null]];
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let none = new Float32Array(0), sizes = {}, w = 0, h = 0, depth, ground, earth, raw = false, count = 0, horizon = 100, info = null, water = [0.2, 0.5, 0.7];

  function resize(f) {
    w = f.w; h = f.h; depth = new Uint8Array(w * h); ground = new Float32Array(w).fill(h); earth = new Float32Array(w * 2).fill(h); count = 0;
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
    const at = i => pix[i * 4 + 3], broad = (x, y) => { let n = 0; for (let k = Math.max(0, x - 10); k <= Math.min(w - 1, x + 10); k++) { const c = at(y * w + k) >> 5; if (c === 1 || c === 2) n++; } return n > 14; };
    for (let x = 0; x < w; x++) {      // two loose grains or water, or a solid that is broad there: trees are neither
      let soft = 0, y = 0; for (; y < h; y++) { const v = at(y * w + x), c = v >> 5; soft = v === 33 || c === 2 ? soft + 1 : 0; if (soft === 2) { y--; break; } if (c === 1 && broad(x, y)) break; }
      face[x] = y;
    }
    const row = []; for (let x = 0; x < w; x++) { row.length = 0; for (let k = Math.max(0, x - 10); k <= Math.min(w - 1, x + 10); k++) row.push(face[k]); row.sort((p, q) => p - q); const m = row[row.length >> 1]; a[x] = Math.abs(face[x] - m) > 3 ? m : face[x]; }
    face.set(a); const full = new Float32Array(w);
    for (const r of [6, 13, 26]) {
      slide(face, a, r, Math.min); slide(a, full, r, Math.max);
      for (let x = 0; x < w; x++) { if (face[x] - full[x] < 2) continue; let b = x, deep = 0; while (b < w && face[b] - full[b] >= 2) deep = Math.max(deep, face[b] - full[b++]); if (deep >= (r > 20 ? 4 : 2) && deep > (b - x) * 0.35) for (let k = x; k < b; k++) face[k] = full[k]; x = b; }
    }
    const over = (from, to, pick) => { for (let x = 0; x < w; x++) { let v = from[x]; for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) v = pick(v, from[k]); to[x] = v; } };
    over(top, wide, Math.max); over(wide, ground, Math.min);
    for (let x = 0; x < w; x++) { earth[x * 2] = ground[x]; earth[x * 2 + 1] = face[x]; }
    const mean = Math.max(h * 0.25, ground.reduce((a, b) => a + b, 0) / w);
    horizon = count > 1 ? horizon + (mean - horizon) * 0.2 : mean;
  }

  function upload(f) {
    if (f.w !== w || f.h !== h) resize(f);
    info = f.info; raw = f.pix[3] >> 5 === 7;
    if (!raw) { if (count % (w * h > 7e5 ? 4 : 1) === 0) findDepth(f.pix); if (count % 12 === 0) findGround(f.pix); count++; }
    const put = (n, fmt, W, H, format, type, data) => { gl.bindTexture(gl.TEXTURE_2D, tex[n]); const size = W + "x" + H; if (sizes[n] === size) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, format, type, data); else { sizes[n] = size; gl.texImage2D(gl.TEXTURE_2D, 0, fmt, W, H, 0, format, type, data); } };
    gl.activeTexture(gl.TEXTURE0);
    put("uPix", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, f.pix);
    put("uLight", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.light);
    put("uAux", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.aux);
    put("uDepth", gl.R8, w, h, gl.RED, gl.UNSIGNED_BYTE, depth);
    const flat = f.surface?.length === w * 2; put("uSurface", gl.RG16F, w, 1, gl.RG, gl.FLOAT, flat ? f.surface : (none.length === w * 2 ? none : none = new Float32Array(w * 2).fill(-99)));
    put("uGround", gl.RG16F, w, 1, gl.RG, gl.FLOAT, earth);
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(scene.p);
    names.forEach((n, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(scene.at[n], k); });
    const set = { uZoom: cam.z * ratio, uTime: time % 3600, uHour: info.time, uDay: info.day, uSeason: info.season, uWeather: info.weather, uWind: Math.max(-4, Math.min(4, info.wind || 0)), uHorizon: horizon, uFlash: flash, uRaw: raw ? 1 : 0, uIndoor: indoor ? 1 : 0 };
    for (const n in set) gl.uniform1f(scene.at[n], set[n]);
    gl.uniform2f(scene.at.uView, canvas.width, canvas.height);
    gl.uniform2f(scene.at.uCam, cam.x, cam.y);
    gl.uniform2f(scene.at.uSize, w, h);
    gl.uniform3fv(scene.at.uWater, water);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { setWater(hex) { water = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255); }, upload, draw, get raw() { return raw; }, get horizon() { return horizon; }, get peak() { return ground.reduce((a, b) => Math.min(a, b), h); } };
}
