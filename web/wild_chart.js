// Paints the map of "Sobreviver": the points that wild_map.js keeps become ground with relief, water, caves and sky.
// Two passes in a WebGL2 canvas of its own: the sorts of the points as soft masks with their smaller copies (which give
// smooth outlines, and how deep in the rock a place lies), then the picture. One point is 2 x 2 cells.
import { mk } from "./paint.js";

export const SOLID = 255, SKY = 251, CAVE = 247, WATER = 243, PLANT = 239;      // what a point is: its alpha
const FULL = `#version 300 es
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(c * 4.0 - 1.0, 0.0, 1.0); }`;
const SPLIT = `#version 300 es
precision highp float; uniform sampler2D uAtlas; layout(location = 0) out vec4 m; layout(location = 1) out vec4 c;      // m: solid, water, cave, seen; c: colour times cover, cover
void main() { vec4 a = texelFetch(uAtlas, ivec2(gl_FragCoord.xy), 0); float k = a.a * 255.0; bool s = k > 253.0, w = k > 241.0 && k < 245.0, h = k > 245.0 && k < 249.0, p = k > 237.0 && k < 241.0; m = vec4(s, w, h, k > 200.0); c = s || w || p ? vec4(a.rgb, 1.0) : vec4(0.0); }`;
const PICTURE = `#version 300 es
precision highp float; uniform sampler2D uMask, uColor; uniform vec2 uSize, uFrom, uWorld; uniform float uPer, uHigh, uGrid; out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.27 + noise(p * 4.1 + 3.7) * 0.15 + noise(p * 8.3) * 0.08; }
vec4 soft(sampler2D t, vec2 p, float l) { vec4 s = vec4(0.0); for (int k = 0; k < 4; k++) s += textureLod(t, (p + (vec2(k & 1, k >> 1) - 0.5) * exp2(max(l, 0.0))) / uSize, l); return s * 0.25; }
void main() {
  vec2 at = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) * uPer, w = at + uWorld, p = at + uFrom; float l = max(log2(uPer), 0.0), near = 1.0 - smoothstep(0.4, 1.4, uPer);
  p += (vec2(noise(w * 0.9), noise(w * 0.9 + 31.0)) - 0.5) * 0.7 * near;
  vec4 m = soft(uMask, p, l), c = soft(uColor, p, l); { float all = max(m.a, 0.05); m.rgb /= all; c /= all; } vec4 d2 = soft(uMask, p, l + 2.0), d4 = soft(uMask, p, l + 3.6); float e = clamp(uPer * 0.6, 0.06, 0.5);
  float solid = smoothstep(0.5 - e, 0.5 + e, m.r), wet = smoothstep(0.5 - e, 0.5 + e, m.g + m.r * 0.5), cover = smoothstep(0.5 - e, 0.5 + e, c.a), grain = fbm(w * 0.23), fine = noise(w * 1.7);
  // the open sky: paler towards the ground, thin clouds, far hills
  float y = w.y * 2.0, t = clamp((y + 330.0) / 400.0, 0.0, 1.0); vec3 sky = mix(vec3(0.20, 0.41, 0.64), vec3(0.70, 0.83, 0.87), t * t), hill = vec3(0.50, 0.67, 0.74);
  sky = mix(sky, vec3(0.90, 0.94, 0.95), smoothstep(0.52, 0.80, fbm(vec2(w.x * 0.011, w.y * 0.034))) * 0.55 * (1.0 - t * 0.6)); float ridge = -26.0 - 74.0 * fbm(vec2(w.x * 0.0052, 3.0)); sky = mix(sky, hill * (0.94 + 0.10 * fine), smoothstep(-2.0, 2.0, y * 0.5 - ridge) * 0.72);
  // the wall at the back of a cave, darker under its roof and along its sides
  vec3 cave = mix(vec3(0.105, 0.082, 0.076), vec3(0.215, 0.168, 0.142), grain) * (0.86 + 0.28 * fine * near); float roof = textureLod(uMask, (p - vec2(0.0, 5.0)) / uSize, l + 1.6).r; cave *= (1.0 - 0.55 * smoothstep(0.1, 0.8, d2.r)) * (1.0 - 0.35 * roof);
  vec3 back = mix(sky, cave, smoothstep(0.30, 0.62, m.b / max(1.0 - m.r - m.g, 0.02) + d2.b * 0.35 * step(0.02, m.b)));
  vec3 own = c.rgb / max(c.a, 0.02), body = own;
  // rock and earth: lit from above on its edges, darker inside, with grain of its own
  float h1 = textureLod(uMask, (p + vec2(-0.9, -1.4)) / uSize, l + 1.0).r, h2 = textureLod(uMask, (p + vec2(0.9, 1.4)) / uSize, l + 1.0).r, relief = (h2 - h1) * 0.55 + (fbm((w + vec2(1.1, 1.6)) * 0.23) - grain) * 1.1;
  float deep = smoothstep(0.55, 1.0, d4.r); vec3 rock = own * (1.12 + relief - 0.40 * deep) * (0.80 + 0.40 * grain) * (1.0 - 0.10 * near * (fine - 0.5)); rock = mix(rock, rock * vec3(0.86, 0.95, 1.12), deep * 0.5); body = mix(body, rock, solid);
  // water: bright at its surface, darker below
  float over = textureLod(uMask, (p - vec2(0.0, 1.6)) / uSize, l).g + textureLod(uMask, (p - vec2(0.0, 1.6)) / uSize, l).r, under = textureLod(uMask, (p - vec2(0.0, 16.0)) / uSize, l + 3.0).g; vec3 water = mix(own * 1.06, own * vec3(0.42, 0.56, 0.72), under) * (0.94 + 0.12 * noise(vec2(w.x * 0.16, w.y * 0.7))); water = mix(water, vec3(0.86, 0.96, 0.98), (1.0 - smoothstep(0.25, 0.75, over)) * 0.55); body = mix(body, water, wet * (1.0 - solid));
  body *= 1.0 - 0.18 * (1.0 - solid) * (1.0 - wet) * smoothstep(0.6, 1.0, d2.a * c.a) * noise(w * 0.8);      // leaves
  back *= 1.0 - 0.30 * smoothstep(0.05, 0.6, textureLod(uColor, (p - vec2(1.6, 2.2)) / uSize, l + 1.2).a) * (1.0 - cover);      // the shade of what stands before
  vec3 col = mix(back, body, cover);
  // what nobody has seen: dark, with a ragged edge
  float seen = smoothstep(0.40, 0.62, textureLod(uMask, p / uSize, max(l, 2.4)).a * 1.25 + (fbm(w * 0.10) - 0.5) * 0.42 - 0.10) * step(0.02, m.a); vec3 dark = vec3(0.040, 0.046, 0.054) * (0.75 + 0.7 * fbm(w * 0.018));
  col = mix(dark, col, seen); if (uGrid > 0.0) { vec2 g = abs(fract(w / 64.0 + 0.5) - 0.5) * 64.0 / uPer; col = mix(col, vec3(1.0, 0.95, 0.85), (1.0 - smoothstep(0.5, 1.5, min(g.x, g.y))) * 0.24); } color = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

let gl = null, dead = false, split, picture, atlas, masks, colors, into, size = [0, 0]; const sheet = mk(8, 8), pen = sheet.getContext("2d", { willReadFrequently: true });
let has = null;      // the part of the world that lies in the textures
// The driver builds a program beside the page as long as nobody asks for its state: `order` starts it, `program` waits.
function order(v, f) { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); return p; }
function program(p, names) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "map shader"); p.at = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)])); return p; }
const texture = far => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, far ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MIN_FILTER, far ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
let ordered = null;
// Called some time before the map is opened, so that it opens at once.
export function readyChart() {
  if (gl || dead) return; const c = mk(8, 8); gl = c.getContext("webgl2", { alpha: false, antialias: false, depth: false }); if (!gl) { dead = true; return; } c.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; has = null; ordered = null; });
  gl.getExtension("KHR_parallel_shader_compile"); ordered = [order(FULL, SPLIT), order(FULL, PICTURE)]; gl.flush();
}
function begin() {
  readyChart(); if (dead || !gl) return;
  try { split = program(ordered[0], ["uAtlas"]); picture = program(ordered[1], ["uMask", "uColor", "uSize", "uFrom", "uWorld", "uPer", "uHigh", "uGrid"]); } catch (e) { console.error(e); dead = true; return; }
  atlas = texture(false); masks = texture(true); colors = texture(true); into = gl.createFramebuffer(); size = [0, 0]; has = null; ordered = null;
}
// Lays the sheets that the view needs beside each other, with some room for moving about.
function lay(sheets, SIDE, x0, y0, x1, y1, stamp) {
  if (has && has.stamp === stamp && x0 >= has.x && y0 >= has.y && x1 <= has.x + has.w && y1 <= has.y + has.h) return; const most = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), room = v => Math.min(most, Math.ceil(v * 1.4 / 256 + 1) * 256), w = room(x1 - x0), h = room(y1 - y0), x = Math.floor((x0 + x1 - w) / 2), y = Math.floor((y0 + y1 - h) / 2);
  if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; } else pen.clearRect(0, 0, w, h); for (const s of sheets) { const a = s.i * SIDE - x, b = s.j * SIDE - y; if (a < w && b < h && a + SIDE > 0 && b + SIDE > 0) pen.drawImage(s.c, a, b); }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.bindFramebuffer(gl.FRAMEBUFFER, into); if (size[0] !== w || size[1] !== h) { size = [w, h]; [masks, colors].forEach((t, n) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + n, gl.TEXTURE_2D, t, 0); }); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
  gl.viewport(0, 0, w, h); gl.useProgram(split); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(split.at.uAtlas, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const t of [masks, colors]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); has = { x, y, w, h, stamp };
}
// Paints W x H dots of the map into g; x, y: the point in their middle, per: points for each dot. False: it cannot.
export function chart(g, W, H, { x, y, per, grid }, sheets, SIDE, stamp) {
  if (dead) return false; if (!gl || ordered) begin(); if (dead || !gl) return false; const x0 = x - W * per / 2, y0 = y - H * per / 2, c = gl.canvas; lay(sheets, SIDE, x0, y0, x0 + W * per, y0 + H * per, stamp); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  gl.viewport(0, 0, W, H); gl.useProgram(picture); const u = picture.at; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, colors); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, masks); gl.uniform1i(u.uMask, 0); gl.uniform1i(u.uColor, 1); gl.uniform2f(u.uSize, has.w, has.h); gl.uniform2f(u.uFrom, x0 - has.x, y0 - has.y); gl.uniform2f(u.uWorld, x0, y0); gl.uniform1f(u.uPer, per); gl.uniform1f(u.uHigh, H); gl.uniform1f(u.uGrid, grid ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(c, 0, 0); return true;
}
