// Draws the cells with WebGL2. upload(frame) takes the buffers of the engine, draw(camera, time)
// paints the window. What a shader cannot work out, such as how deep each cell of liquid lies, comes from lay.js.
import { QUAD, PREP, SCENE, PLAIN } from "./shaders.js";
import { makeLay } from "./lay.js";
import { BAKE } from "./bakes.js";
import { AIR, DOWN, UP, FINAL } from "./light.js";
import { SEED, CASCADE, GATHER, TRAIL, CASCADES, grading } from "./glow.js";
import { TUBES } from "./bark.js";
import { FLOATS } from "./trunks.js";
import { clock } from "./grow.js";
import { SIDE } from "./distance.js";
import { setOrigin } from "./slide.js";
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
  const lay = makeLay(), shows = lay.shows;
  function setLand(key, soft) {
    if (!lay.setLand(key, soft)) return;
    const use = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.uLand); };
    use(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIDE.w, SIDE.h * SIDE.planes, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.generateMipmap(gl.TEXTURE_2D);
    orderLand(key, SIDE.planes, (n, c) => { use(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, n * SIDE.h, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); shows[n] = 0.01; c.close?.(); });
  }
  // the strips of the trunks and the picture they are drawn into
  const wood = gl.createVertexArray(), corners = gl.createBuffer(), woodTo = gl.createFramebuffer(), blank = gl.createVertexArray(); let woodSize = "", woodSeen = -1, trunks = null; const bark = new Float32Array(128);
  gl.bindVertexArray(wood); gl.bindBuffer(gl.ARRAY_BUFFER, corners); for (const [name, size, from] of [["aAt", 2, 0], ["aTube", 4, 2], ["aSlot", 1, 6]]) { const at = gl.getAttribLocation(tubes.p, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, from * 4); }
  const NOTHING = new Uint32Array(4), seenTubes = { x: 0, y: 0, zoom: 0, W: 0, H: 0, version: -2 };
  function drawTubes(cam, zoom, W, H) {      // W, H: how much of the picture is used
    trunks?.stretch?.(); const s = seenTubes, m = trunks?.mesh, version = m ? m.version : -1; if (s.x === cam.x && s.y === cam.y && s.zoom === zoom && s.W === W && s.H === H && s.version === version) return;
    s.x = cam.x; s.y = cam.y; s.zoom = zoom; s.W = W; s.H = H; s.version = version; gl.activeTexture(gl.TEXTURE0); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, woodTo);
    if (woodSize !== canvas.width + "x" + canvas.height) { woodSize = canvas.width + "x" + canvas.height; gl.bindTexture(gl.TEXTURE_2D, tex.uTubes); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, canvas.width, canvas.height, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.uTubes, 0); }
    gl.viewport(0, 0, W, H); gl.clearBufferuiv(gl.COLOR, 0, NOTHING); if (!m || !m.used) return;
    gl.bindVertexArray(wood); if (m.version !== woodSeen) { woodSeen = m.version; gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.used * FLOATS), gl.DYNAMIC_DRAW); m.palette.forEach((q, k) => bark.set([...q.color.map(v => v / 255), q.bark], k * 4)); }
    gl.useProgram(tubes.p); gl.uniform2f(tubes.at.uView, W, H); gl.uniform2f(tubes.at.uCam, cam.x, cam.y); gl.uniform1f(tubes.at.uZoom, zoom); gl.drawArrays(gl.TRIANGLES, 0, m.used); gl.bindVertexArray(blank);
  }
  const names = Object.keys(tex), fbo = [gl.createFramebuffer(), gl.createFramebuffer()], PARTS = [["uMask", "uSolid", "uLiquid"], ["uGlow", "uSmoke", null]];
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let sizes = {}, w = 0, h = 0, raw = false, info = null, water = [0.2, 0.5, 0.7];

  function resize() {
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

  function upload(f) {
    const other = lay.read(f); ({ w, h, raw, info, trunks } = lay); if (other) resize();
    const put = (n, fmt, W, H, format, type, data) => { gl.bindTexture(gl.TEXTURE_2D, tex[n]); const size = W + "x" + H; if (sizes[n] === size) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, format, type, data); else { sizes[n] = size; gl.texImage2D(gl.TEXTURE_2D, 0, fmt, W, H, 0, format, type, data); } };
    gl.activeTexture(gl.TEXTURE0);
    put("uPix", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, f.pix);
    put("uLight", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.light);
    put("uAux", gl.RGBA8, f.cw, f.ch, gl.RGBA, gl.UNSIGNED_BYTE, f.aux);
    if (lay.news) put("uDepth", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, lay.bytes);
    if (lay.fresh) put("uForm", gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, lay.forms);
    put("uLines", gl.RGBA16F, w, 1, gl.RGBA, gl.FLOAT, lay.lines);      // of each column: water, its slope, ground, face of the ground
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

  function ripple(surface, high) {
    if (lay.ripple(surface, high)) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.uLines); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, 1, gl.RGBA, gl.FLOAT, lay.lines); }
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
  let trailAt = null;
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
  function sky(q, cam) { const s = lay.sky(cam); gl.uniform3fv(q.at.uSky, s.uSky); gl.uniform1f(q.at.uHorizon, s.uHorizon); gl.uniform2fv(q.at.uFrom, s.uFrom); }
  function finish(from, view, time, indoor) {
    const { W, H, zoom, dot, art } = view, cam = view;
    const fx = !raw && grade < 3, levels = grade < 2 ? steps.length : 4; gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(blank);
    if (fx) {      // mist: at dawn, a little at dusk, in rain and snow, and always a breath of it
      gl.bindFramebuffer(gl.FRAMEBUFFER, fog.f); gl.viewport(0, 0, fog.w, fog.h); gl.useProgram(airy.p); feed(airy, [["uMask", tex.uMask], ["uLines", tex.uLines], ["uNoise", tex.uNoise], ["uLight", tex.uLight], ["uDepth", tex.uDepth]]); about(airy, cam, zoom * fog.w / W, fog.w, fog.h, time);
      gl.uniform1f(airy.at.uMist, lay.mist()); const puffs = lay.puffs; gl.uniform4fv(airy.at["uCloud[0]"], puffs.far); gl.uniform1i(airy.at.uClouds, indoor ? 0 : puffs.n); gl.uniform1f(airy.at.uGrey, info.weather > 3 ? 0.8 : info.weather > 1 ? 0.55 : 0); gl.uniform1f(airy.at.uIndoor, indoor ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!raw) {
      gl.useProgram(down.p); let t = from.t, tw = W, th = H; for (let k = 0; k < levels; k++) { const o = steps[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); feed(down, [["uFrom", t]]); gl.uniform2f(down.at.uStep, 1 / tw, 1 / th); gl.uniform1f(down.at.uFirst, k ? 0 : SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3); t = o.t; tw = o.w; th = o.h; }
      if (fx) {
        const o = trailAt || view; trails.reverse(); pass(trailing, trails[0], [["uFrom", steps[0].t], ["uPrev", trails[1].t], ["uSheet", from.t]]); gl.uniform2f(trailing.at.uStep, 1 / steps[0].w, 1 / steps[0].h); gl.uniform1f(trailing.at.uKeep, o.zoom === zoom && time > (o.time ?? 0) ? Math.pow(0.02, Math.min(0.1, time - (o.time ?? time))) : 0); gl.uniform2f(trailing.at.uMove, (cam.x - o.x) * zoom / W, -(cam.y - o.y) * zoom / H); gl.drawArrays(gl.TRIANGLES, 0, 3); trailAt = { x: cam.x, y: cam.y, zoom, time };
        shineAround(from, view);
      }
      gl.useProgram(up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let k = levels - 1; k > 0; k--) { const a = steps[k], b = steps[k - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); feed(up, [["uFrom", a.t]]); gl.uniform2f(up.at.uStep, 1 / a.w, 1 / a.h); gl.uniform1f(up.at.uGain, 0.85); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, arts); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const near = zoom * 0.24 > 4; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); if (near) gl.generateMipmap(gl.TEXTURE_2D);      // softened pictures for the wide shades of near things
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(final.p); feed(final, [["uArt", arts], ["uSheet", from.t], ["uAir", fog.t], ["uBloom", steps[0].t], ["uMask", tex.uMask], ["uLines", tex.uLines], ["uNoise", tex.uNoise], ["uGlowing", glowing.t], ["uTrail", trails[0].t]]); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_3D, grades[lay.reef]); gl.uniform1i(final.at.uGrade, 12); gl.uniform2f(final.at.uAirSize, fog.w, fog.h); gl.uniform4fv(final.at["uBoom[0]"], lay.rings(time)); gl.uniform4fv(final.at["uHot[0]"], lay.hot()); about(final, cam, zoom, W, H, time);
    gl.uniform2f(final.at.uFull, W * dot, H * dot); gl.uniform1f(final.at.uDot, dot); gl.uniform1f(final.at.uIndoor, indoor ? 1 : 0); gl.uniform1f(final.at.uSea, lay.reef); gl.uniform1f(final.at.uRaw, raw ? 1 : 0); gl.uniform1f(final.at.uFx, fx ? 1 : 0); gl.uniform1f(final.at.uWind, lay.wind); gl.uniform1f(final.at.uSpan, SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const arts = texture(gl.NEAREST, gl.NEAREST);
  function room(W, H) {
    for (const o of [sheet, rough, whole]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); picture(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
    steps.forEach((o, k) => { o.w = Math.max(1, W >> k + 1); o.h = Math.max(1, H >> k + 1); gl.bindTexture(gl.TEXTURE_2D, o.t); picture(o.w, o.h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); });
    const s = Math.max(2, W / 320), fw = Math.ceil(W / s / 16) * 16, fh = Math.ceil(H / s / 16) * 16; size2(field, fw, fh); size2(glowing, fw, fh); for (const o of casts) size2(o, fw * 2, fh * 2); for (const o of trails) size2(o, steps[0].w, steps[0].h); trailAt = null;
    fog.w = Math.min(480, Math.max(1, canvas.width >> 2)); fog.h = Math.max(1, Math.round(fog.w * H / W)); gl.bindTexture(gl.TEXTURE_2D, fog.t); picture(fog.w, fog.h); gl.bindFramebuffer(gl.FRAMEBUFFER, fog.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fog.t, 0);
  }
  const one = (n, v) => gl.uniform1f(scene.at[n], v);
  function world(to, cam, zoom, W, H, time, flash, indoor, parts, part) {
    if (!raw) drawTubes(cam, zoom, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, W, H); gl.useProgram(scene.p);
    for (let k = 0; k < names.length; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[names[k]]); gl.uniform1i(scene.at[names[k]], k); }
    const puffs = lay.glide(); gl.uniform4fv(scene.at["uCloud[0]"], puffs.far); gl.uniform4fv(scene.at["uCloud2[0]"], puffs.more); gl.uniform1i(scene.at.uClouds, puffs.n); one("uMoon", info.moon ?? 0.5);
    one("uZoom", zoom); one("uTime", clock.time = time % 3600); one("uHour", info.time); one("uDay", info.day); one("uSeason", info.season); one("uWeather", info.weather); one("uWind", lay.wind); sky(scene, cam); one("uLevel", lay.level);
    const weights = lay.press(cam); gl.uniform4fv(scene.at["uPush[0]"], weights.list); gl.uniform1i(scene.at.uPushes, weights.n);
    gl.uniform1i(scene.at.uGo, 1); one("uSpan", SPAN); one("uReef", lay.reef); one("uDark", lay.place === "abismo" ? 1 : 0); one("uTorch", lay.torch ? 1 : 0); one("uMoss", lay.moss); one("uWet", lay.wetness); one("uHeat", lay.heat); one("uFlash", flash); gl.uniform4fv(scene.at["uBoom[0]"], lay.rings(time)); one("uRaw", raw ? 1 : 0); one("uIndoor", indoor ? 1 : 0);
    gl.uniform2f(scene.at.uView, W, H); gl.uniform2f(scene.at.uCam, cam.x, cam.y); gl.uniform2f(scene.at.uSize, w, h);
    gl.uniform3fv(scene.at.uWater, water); gl.uniform3fv(scene.at.uTint, lay.tint); gl.uniform3fv(scene.at.uShows, shows); gl.uniform4fv(scene.at["uBark[0]"], bark);
    if (parts === 1) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
    gl.enable(gl.SCISSOR_TEST); const n = parts * ACROSS; for (let k = part; k < n; k += parts) { const a = Math.round(W * k / n); gl.scissor(a, 0, Math.round(W * (k + 1) / n) - a, H); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST);
  }
  // view: x, y the cell in the middle, zoom dots for a cell, W and H the picture in dots, dot pixels of the canvas for
  // one of them, art the canvas with animals and things in the same dots.
  function draw(view, time, flash, indoor) {
    if (!info) return; lay.look(view); if (finished()) { done = 0; size = 0; } const { W, H, zoom, dot } = view, { parts, move } = dot > 1 ? { parts: 1, move: 1 } : GRADES[grade], o = last, z = Math.round(zoom * 1e4);
    if (o.W !== W || o.H !== H) { room(W, H); done = 0; size = 0; } const cut = o.place !== lay.place || o.indoor !== indoor || o.raw !== raw || o.W !== W || o.H !== H, moves = o.x !== view.x || o.y !== view.y || o.z !== z;
    o.x = view.x; o.y = view.y; o.z = z; o.W = W; o.H = H; o.place = lay.place; o.indoor = indoor; o.raw = raw; const all = (1 << parts) - 1;
    if (moves && !cut && move < 1) { done = 0; size = move; world(rough, view, zoom * move, Math.round(W * move), Math.round(H * move), time, flash, indoor, 1, 0); }
    else if (parts === 1 || (lay.wild || lay.swings) && grade < 2 || cut || moves || flash > 0.02 || lay.rings(time)[3] > 0 || !size && done !== all) { world(sheet, view, zoom, W, H, time, flash, indoor, 1, 0); done = all; }
    else { turn = (turn + 1) % parts; world(sheet, view, zoom, W, H, time, flash, indoor, parts, turn); done |= 1 << turn; }
    if (done === all) { finish(sheet, view, time, indoor); return; }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, whole.f); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rough.f); gl.blitFramebuffer(0, 0, Math.round(W * size), Math.round(H * size), 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    if (done) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sheet.f); const n = parts * ACROSS; for (let k = 0; k < n; k++) if (done >> k % parts & 1) { const a = Math.round(W * k / n), b = Math.round(W * (k + 1) / n); gl.blitFramebuffer(a, 0, b, H, a, 0, b, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); } }
    finish(whole, view, time, indoor);
  }

  // The window of the endless world has slid: what is kept in its cells moves along.
  function slide(dx, dy) { lay.slide(dx, dy); last.x += dx; last.y += dy; if (trailAt) { trailAt.x += dx; trailAt.y += dy; } }

  return { boom: lay.boom, get booms() { return lay.booms; }, grades: GRADES.length, get grade() { return grade; }, set grade(v) { if (v !== grade) { grade = v; done = 0; size = 0; } }, setWater(hex) { water = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255); }, get making() { return making; }, setLand, upload, ripple, draw, slide, setOrigin, setGround: lay.setGround, hollow: lay.hollow, bedAt: lay.bedAt, get raw() { return raw; }, get horizon() { return lay.horizon; }, get peak() { return lay.peak; } };
}
