// The GLSL of the world. PREP reads the cells once per frame of the engine and writes soft masks and
// colours; a smooth (cubic) reading of them gives round contours without cells. SCENE draws the screen
// back to front: backdrop, smoke, liquid, solids with pebbles, leaves, fire, light. The water is the
// one of the old "Laboratório de água": darker with depth, rays, caustics, a soft bright surface.

import { BARK } from "./bark.js";
import { SURFACE } from "./light.js";

export const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

export const PREP = `#version 300 es
precision highp float;
uniform sampler2D uPix;
uniform float uPart;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
layout(location = 2) out vec4 d;
void main() {
  vec4 t = texelFetch(uPix, ivec2(gl_FragCoord.xy), 0);
  int v = int(t.a * 255.0 + 0.5), c = v >> 5; float e = float(v & 31) / 31.0;
  bool solid = c == 1 || c == 6;
  if (uPart < 0.5) {
    a = vec4(c == 1, c == 6, c == 5, c == 2);                                  // what: solid, glass, leaf, liquid
    b = solid ? vec4(t.rgb, c != 1 || (v & 31) == 2 ? 0.0 : (v & 31) == 1 || (v & 31) == 5 ? 1.0 : (v & 31) == 4 || (v & 31) > 7 ? 0.051 : 0.25) : vec4(0.0);  // colour of solids; loose grains 1, stone 1/4, made by hand 1/20, metal 0
    d = c == 2 ? vec4(t.rgb, e) : vec4(0.0);                                   // colour of liquids, opacity
  } else {
    a = c == 4 ? vec4(t.rgb * (0.45 + 0.55 * e), 1.0) : vec4(0.0);             // what gives light
    b = c == 3 ? vec4(t.rgb * e, e) : vec4(0.0);                               // smoke
    d = vec4(0.0);
  }
}`;

export const SCENE = `#version 300 es
precision highp float;
uniform sampler2D uPix, uLight, uAux, uMask, uSolid, uLiquid, uGlow, uSmoke, uDepth, uLines, uNoise, uTile, uNet, uLand, uForm;
uniform highp usampler2D uTubes;
uniform vec4 uBark[32];
uniform vec2 uView, uCam, uSize, uFrom;      // uFrom: the absolute cell of the window's first one. All patterns are made from absolute cells
#define P (p + uFrom)
uniform vec3 uSky;      // the sky over uHorizon: its middle, how wide the way of the sun is, how high
uniform vec3 uWater, uTint, uShows;
uniform vec4 uBoom[4];
uniform float uZoom, uTime, uHour, uDay, uSeason, uWeather, uWind, uHorizon, uFlash, uRaw, uIndoor, uLevel, uReef, uMoss, uWet, uHeat, uSpan, uDark, uMoon, uTorch;
uniform int uGo;      // always 1: a loop whose end the compiler does not know stays a loop, and compiles many times faster than when it is written out
out vec4 color;      // light, which may be brighter than white; alpha: how much of it the place gives itself

// By the bits of the number: it stays without a pattern however far from the start the cell lies.
uint bits(vec2 p) { uvec2 q = floatBitsToUint(p); uint n = q.x * 1597334677u ^ (q.y * 3812015801u + 2654435769u); n = (n ^ n >> 15) * 2246822519u; return n ^ n >> 13; }
float hash(vec2 p) { return float(bits(p) >> 8) / 16777216.0; }
vec2 hash2(vec2 p) { uint n = bits(p); return vec2(n & 65535u, n >> 16) / 65536.0; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(uNoise, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 256.0, 0.0).r; }
float noise1(float x, float s) { float i = floor(x), f = fract(x); return mix(hash(vec2(i, s)), hash(vec2(i + 1.0, s)), f * f * (3.0 - 2.0 * f)); }
float fbm(vec2 p) { return noise(p) * 0.52 + noise(p * 2.03 + 17.1) * 0.27 + noise(p * 4.1 + 5.3) * 0.14 + noise(p * 8.3) * 0.07; }

// Cubic B-spline in four linear reads.
// The grain of a place: matter is made of crumbs of uneven form (cells of Worley). x: how far it is to the next
// crumb, yz: the way from the middle of its own, w: the number of the crumb, 0..1. All sizes are in cells of the world.
vec4 crumb(vec2 q) {
  vec2 b = floor(q), f = q - b, to = vec2(0.0); float a1 = 9.0, a2 = 9.0, own = 0.0;
  for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) { vec2 e = vec2(i, j), h = hash2(b + e), d = f - e - 0.1 - 0.8 * h; float l = dot(d, d); if (l < a1) { a2 = a1; a1 = l; to = d; own = fract(h.x * 17.31 + h.y * 7.77); } else a2 = min(a2, l); }
  return vec4(sqrt(a2) - sqrt(a1), to, own);
}
// One size of crumbs as a factor around 1: each has a shade of its own, a lit side and a dark seam. It comes up softly
// when a crumb is some points wide, and does not change how bright the place is as a whole.
float crumbs(vec4 g, vec2 sunAt, float seam) { return (g.w - 0.5) * 0.55 + dot(g.yz, sunAt) * 0.62 - (1.0 - smoothstep(0.02, 0.24, g.x)) * seam + 0.42 * seam; }
// The stones of the tile of bakes.js, worked out here for the near view: the same places and forms, with sharp edges.
vec2 stones(vec2 p) {
  float size = 5.12, best = 0.0, tone = 0.5; vec2 at = mod(p, 128.0);
  for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) {
    vec2 k = floor(at / size) + vec2(i, j), id = mod(k, 25.0), h = hash2(id + 31.0); if (hash(id + 7.7) < 0.60) continue;
    vec2 q = at - (k + 0.2 + h * 0.6) * size; float r = 0.40 + 1.25 * h.x * h.y, t = h.x * 6.28; vec2 m = mat2(cos(t), -sin(t), sin(t), cos(t)) * q; m.y *= 1.45;
    float e = length(m) / r * (0.88 + 0.24 * noise(q * 1.3 + id)), in_ = 1.0 - smoothstep(1.0 - 1.4 / (r * uZoom), 1.0, e);
    if (in_ > best) { best = in_; tone = (0.55 + 0.25 * h.y) * (0.82 - 0.44 * q.y / r - 0.18 * q.x / r) * (0.84 + 0.32 * noise(p * 5.0)) * (1.0 - 0.35 * smoothstep(0.75, 1.0, e)) * (0.90 + 0.20 * noise(p * 19.0)); }
  }
  return vec2(best, tone);
}
// The whirls around the hills of a noise: a flow that never piles up, which is how smoke is carried.
vec2 curl(vec2 p) { float a = noise(p); return vec2(noise(p + vec2(0.0, 0.2)) - a, a - noise(p + vec2(0.2, 0.0))) * 5.0; }
vec4 cubic(sampler2D t, vec2 p) {
  p -= 0.5; vec2 i = floor(p), f = p - i, g = 1.0 - f;
  vec2 w0 = g * g * g / 6.0, w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), w2 = 2.0 / 3.0 - 0.5 * g * g * (2.0 - g), w3 = f * f * f / 6.0;
  vec2 s0 = w0 + w1, s1 = w2 + w3, a = (i - 0.5 + w1 / s0) / uSize, b = (i + 1.5 + w3 / s1) / uSize;
  return (textureLod(t, vec2(a.x, a.y), 0.0) * s0.x + textureLod(t, vec2(b.x, a.y), 0.0) * s1.x) * s0.y + (textureLod(t, vec2(a.x, b.y), 0.0) * s0.x + textureLod(t, vec2(b.x, b.y), 0.0) * s1.x) * s1.y;
}
vec4 soft(sampler2D t, vec2 uv, float lod) {
  vec2 r = exp2(lod) * 0.5 / uSize;
  return 0.25 * (textureLod(t, uv + r, lod) + textureLod(t, uv - r, lod) + textureLod(t, uv + vec2(r.x, -r.y), lod) + textureLod(t, uv + vec2(-r.x, r.y), lod));
}

// Light bent by waves: two copies of the baked net slide over each other, only where both shine it is bright.
float caustic(vec2 p, float t) { return 2.2 * min(textureLod(uNet, p * 0.0137 + vec2(t * 0.021, t * 0.013), max(0.0, log2(7.0 / uZoom))).r, textureLod(uNet, p * 0.0121 - vec2(t * 0.017, -t * 0.015) + 0.37, max(0.0, log2(7.0 / uZoom))).r); }

${SURFACE}
${BARK}
float grey, dusk;
uniform vec4 uPush[8]; uniform int uPushes; uniform vec4 uCloud[9]; uniform vec4 uCloud2[9]; uniform int uClouds;
// Clouds of the engine: a flat base, towers over it, and puffs that eat into the outline. It is a cloud of drops, so
// light gets lost on its way in: the shader goes some steps towards the sun and adds up what lies between. Comes
// back: cover, height over the base, how much light arrives, relief of the puffs. kind6: grey, soot, sour, brown.
vec4 kind6; float stir6 = 0.0;
// Few tones, mixed by a pattern of dots that belongs to the world: it does not crawl when the view moves.
float weave4(vec2 p) { ivec2 d = ivec2(floor(p * uZoom + 0.01)) & 3; int v = d.x ^ d.y; return (float(((v & 1) << 3) | ((d.y & 1) << 2) | (v & 2) | ((d.y & 2) >> 1)) + 0.5) / 16.0 - 0.5; }
vec2 snap(vec2 a) { return uCam + (floor((a - uCam) * uZoom + uView * 0.5) - uView * 0.5) / uZoom; }      // a place on the grid of dots
// How the built cell at a place is laid (extra 8 to 15), 0 for none; beside its edge the nearest one counts.
int laid7(vec2 p) {
  for (int k = 0; k < uGo * 5; k++) { vec2 o = k == 0 ? vec2(0.0) : k == 1 ? vec2(0.0, 0.8) : k == 2 ? vec2(0.8, 0.0) : k == 3 ? vec2(-0.8, 0.0) : vec2(0.0, -0.8); int v = int(texelFetch(uPix, clamp(ivec2(floor(p + o)), ivec2(0), ivec2(uSize) - 1), 0).a * 255.0 + 0.5); if (v >> 5 == 1) return (v & 31) > 7 ? (v & 31) - 7 : 0; }
  return 0;
}
// Work of hands: boards, dressed stones, bricks, concrete, shingles, an upright beam, plaster, thatch. own: the colour of the place.
vec3 wrought(int k, vec2 p, vec3 own, float aa) {
  float near = smoothstep(1.6, 4.5, uZoom), fine = fbm(P * 1.3) - 0.5; vec2 size = k == 1 ? vec2(17.0, 2.0) : k == 2 ? vec2(4.0, 2.0) : k == 3 ? vec2(2.0, 1.0) : k == 4 ? vec2(8.0, 4.0) : vec2(1.6, 1.0);
  if (k == 6) return own * (1.0 + near * ((noise(vec2(P.x * 4.0, P.y * 0.35)) - 0.5) * 0.45 + fine * 0.2));
  if (k == 7) { float crack = 1.0 - smoothstep(0.0, 0.03 + aa * 0.05, abs(fbm(P * 0.33 + 5.0) - 0.5)); return own * (1.0 + near * (fine * 0.22 + (noise(P * 0.22) - 0.5) * 0.16)) * (1.0 - 0.22 * crack * near); }
  if (k == 8) { float s = noise(vec2(P.x * 3.2 + P.y * 1.4, P.y * 0.30)) - 0.5, t = noise(vec2(P.x * 8.0 + P.y * 3.0, P.y * 0.7)) - 0.5, l = fract((P.y + noise(P * 0.5) * 0.8) / 3.0); return own * (1.0 + near * (s * 0.7 + t * 0.45 - 0.28 * smoothstep(0.72, 1.0, l))); }
  vec2 b = P / size; float row = floor(b.y); b.x += k == 4 ? 0.0 : k == 1 ? hash(vec2(row, 7.0)) : 0.5 * mod(row, 2.0); vec2 id = floor(b), f = fract(b) * size; float self = hash(id + 31.0);
  if (k == 2) f += (vec2(noise(P * 0.9), noise(P * 0.9 + 40.0)) - 0.5) * 0.24;
  if (k == 5) { float lip = f.y + 0.20 * cos((f.x / size.x - 0.5) * 6.28318), edge = min(f.x, size.x - f.x); return own * (0.80 + (self - 0.5) * 0.44 + near * (0.34 * smoothstep(0.0, 1.0, lip) + (noise(vec2(P.x * 6.0, P.y * 0.6)) - 0.5) * 0.24)) * (1.0 - near * 0.55 * max(smoothstep(0.24, 0.0, lip), 1.0 - smoothstep(0.03, 0.10 + aa, edge))); }
  float joint = k == 1 ? 0.10 : k == 4 ? 0.07 : 0.15, side = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y)), body = smoothstep(joint * 0.5, joint * 0.5 + 0.10 + aa, side), rise = smoothstep(0.40, 0.0, f.y - joint) - smoothstep(0.45, 0.0, size.y - f.y - joint);
  float cut = k == 1 ? (noise(vec2(P.x * 0.35, P.y * 4.0 + self * 9.0)) - 0.5) * 1.1 + (noise(vec2(P.x * 1.1, P.y * 9.0)) - 0.5) * 0.4 : fine;
  vec3 c = own * (1.0 + (self - 0.5) * (k == 4 ? 0.10 : 0.34) + near * (cut * (k == 4 ? 0.26 : 0.44) + rise * 0.24));
  if (k == 1) c *= 1.0 - 0.6 * near * (1.0 - smoothstep(0.11, 0.13 + aa, length(vec2(min(f.x, size.x - f.x) - 0.45, f.y - 1.0))));      // a nail at each end
  return mix(c, own * (k == 3 ? vec3(0.72, 0.84, 0.86) : k == 2 ? vec3(0.50) : vec3(0.36)), (1.0 - body) * mix(0.35, 1.0, near));
}
vec4 heaps(vec2 p, vec2 to) {
  float cover = 0.0, rise = 0.0, way = 0.0, first = 0.0, relief = 0.0; kind6 = vec4(0.0); vec2 roll = vec2(uTime * 0.0016, uTime * 0.0005), whirl = curl(P * 0.045 + vec2(uTime * 0.012, 3.0)) * 5.0;      // a flow without sources curls the heaps
  for (int j = 0; j < uGo * 7; j++) {
    float far = float(j * j) * 0.62 + (j > 0 ? 0.9 : 0.0); vec2 q = p + to * far; float all6 = 0.0, up = 0.0, boil = 0.0; vec4 kinds = vec4(0.0); float wisp = textureLod(uNet, (q + uFrom) * vec2(0.0062, 0.0085) + roll, 0.0).g - 0.5;
    for (int k = 0; k < uClouds * uGo; k++) {
      vec4 b = uCloud[k]; b.w = mod(b.w, 64.0); vec2 d = (q - b.xy) / b.z; d.x += wisp * 0.16 - clamp(uWind, -3.0, 3.0) * 0.09 * clamp(-d.y, 0.0, 0.5);      /* the wind is stronger above: the towers lean */ float u = d.x / 0.56, bell = 1.0 - u * u; if (bell <= 0.0 || abs(d.y) > 0.7) continue;
      float s = uCloud2[k].y * 0.137, tower = 0.5 + 0.28 * sin(u * 5.3 + s * 40.0 + uTime * 0.021) + 0.22 * sin(u * 9.1 + s * 71.0 - uTime * 0.034), high = 0.10 - 0.10 * u * u * u * u - d.y, top = sqrt(bell) * (0.13 + 0.25 * tower * (0.4 + 0.6 * bell)) * (1.0 + 0.45 * floor(b.w * 0.5) / 20.0), e = min(min(high * 11.0 + 0.2, (top - high) * 9.0), bell * 5.5 - 2.0), w6 = exp(e * 3.0);      // clouds that touch melt into each other: all count, the nearest most
      all6 += w6; up += w6 * clamp(high / 0.36, 0.0, 1.0); kinds += w6 * vec4(uCloud2[k].xzw, mod(b.w, 2.0)); boil += w6 * floor(b.w * 0.5) / 20.0;
    }
    float full = all6 > 0.0 ? log(all6) / 3.0 : -9.0; up /= max(all6, 1e-6); boil /= max(all6, 1e-6); if (j == 0) { kind6 = kinds / max(all6, 1e-6); stir6 = boil; }
    if (full < -2.5) { if (j == 0) return vec4(0.0); continue; }
    vec2 q6 = q + uFrom + vec2(wisp, textureLod(uNet, (q + uFrom).yx * 0.009, 1.0).g - 0.5) * 14.0 + boil * vec2(sin(uTime * 0.9 + (q.y + uFrom.y) * 0.19), cos(uTime * 1.1 + (q.x + uFrom.x) * 0.17)) * 3.0 + whirl; float lod = float(j) * 0.4, puff = textureLod(uNet, mat2(0.80, 0.60, -0.60, 0.80) * q6 * 0.0062 - roll, lod).b * 0.62 + textureLod(uNet, q6 * 0.0150 + 0.3, lod).b * 0.38, body = full + (puff - 0.66) * mix(1.8, 5.0, smoothstep(0.0, 0.3, up)) + wisp * 0.9; if (j == 0) body += 0.12 - (1.0 - smoothstep(0.0, 1.25, body)) * textureLod(uNet, q6 * 0.043 - roll * 4.0, 0.0).b * 1.0;      /* the rim frays into threads, the heart stays full */
    float m = smoothstep(-0.10, 1.15, body);
    if (j == 0) { if (m < 0.004) return vec4(0.0); cover = m; rise = up; first = puff; } else { if (j == 1) relief = first - puff; way += m * (0.5 + 0.42 * float(j)); }
  }
  return vec4(cover, rise, exp(-way * 0.135), relief);
}
// Sun and moon hang at a place of the world: they stay there when the view moves, and cross the sky from one end
// of the world to the other. side: 1 the sun, -1 the moon.
vec2 skyAt(float side) { float a = (uHour - 0.25) * 6.28318; return vec2(uSky.x - uSky.y * side * cos(a) * 0.42, uHorizon - uSky.z * (0.02 + side * sin(a) * 0.84)); }
// A plane of the far land (distance.js): foot is the line on which it stands, wide the cells of two of its dots.
vec4 plane8(int n, vec2 p, float slow, float foot, float wide) {
  vec2 d = vec2((P.x - (uCam.x + uFrom.x) * slow) / wide * 2.0 + float(n) * 276.0, 350.0 - (foot - p.y) / wide * 2.0); if (d.y < 0.5) return vec4(0.0); d.y = min(d.y, 382.5);
  float lod = max(0.0, log2(3.4 / uZoom / wide)), edge = 0.5 * exp2(ceil(lod)); d.y = clamp(d.y, edge, 384.0 - edge); vec4 t = textureLod(uLand, vec2(d.x / 1024.0, (d.y + float(n) * 384.0) / 1152.0), lod); return vec4(t.rgb / max(t.a, 0.004), t.a * uShows[n]);
}
vec3 backdrop(vec2 p, vec2 px) {
  vec2 v = px / uView;
  if (uIndoor > 0.5) {      // a quiet room, a warm lamp at the left
    vec3 c = mix(mix(vec3(0.365, 0.416, 0.416), vec3(0.212, 0.275, 0.290), smoothstep(0.0, 0.55, v.y)), vec3(0.094, 0.141, 0.157), smoothstep(0.55, 1.0, v.y));
    vec2 q = (px - uView * vec2(0.24, 0.06)) / uView.x, r = (px - uView * vec2(0.85, 0.3)) / uView.x;
    c = mix(c, vec3(1.0, 0.925, 0.784), 0.30 * max(0.0, 1.0 - length(q) / 0.55));
    c = mix(c, vec3(0.784, 0.882, 0.941), 0.12 * max(0.0, 1.0 - length(r) / 0.45));
    return c * mix(vec3(0.34, 0.40, 0.58), vec3(1.0), uDay);
  }
  float h = clamp((p.y - uHorizon) / uSky.z + 1.0, 0.0, 1.0), sunUp = sin((uHour - 0.25) * 6.28318), day = smoothstep(-0.12, 0.35, sunUp);
  vec3 top = mix(vec3(0.030, 0.062, 0.110), vec3(0.150, 0.450, 0.760), day), low = mix(vec3(0.085, 0.150, 0.200), vec3(0.600, 0.830, 0.900), day);
  vec3 warm = mix(vec3(0.62, 0.34, 0.36), vec3(0.95, 0.68, 0.50), smoothstep(0.0, 0.35, day)); low = mix(low, warm, dusk * 0.72); top = mix(top, vec3(0.24, 0.26, 0.44), dusk * 0.5);
  if (uSeason > 2.5) low = mix(low, vec3(0.84, 0.88, 0.90) * (0.2 + 0.8 * day), 0.4); else if (uSeason > 1.5) low = mix(low, vec3(0.90, 0.80, 0.66) * (0.2 + 0.8 * day), 0.4);
  vec3 dull = vec3(0.42, 0.48, 0.50) * (0.2 + 0.8 * day); top = mix(top, dull * 0.8, grey); low = mix(low, dull * 1.25, grey);
  vec3 c = mix(top, low, h * h * (3.0 - 2.0 * h));
  float night = 1.0 - day, reach = max(170.0, uSky.z * 1.3); bool far7 = uTorch > 0.5;      // the endless world: what is infinitely far stands still however one walks
  vec2 sunAt = skyAt(1.0), moonAt = skyAt(-1.0), face = (p - moonAt) / reach;
  float d = length(p - sunAt) / reach, m = length(face), dots = weave4(P), full6 = 0.5 - 0.5 * cos(uMoon * 6.28318);
  // through more air the light loses its blue first: high up the sun is white, low it is weaker and orange
  float low6 = pow(1.0 - clamp(sunUp / 0.55, 0.0, 1.0), 2.0); vec3 sunny6 = mix(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.50, 0.18), low6);
  c += sunny6 * (exp(-d * 13.0) * 0.30 + exp(-d * 4.2) * 0.17) * day * (1.0 - grey); vec3 clear6 = c;      // haze throws light on around the sun
  if (night > 0.02) {
    vec2 g = (far7 ? p - uCam : P) * 0.8, id = floor(g); float r = hash(id);
    c += step(0.984, r) * smoothstep(0.10 + 0.25 * fract(r * 977.0), 0.0, length(fract(g) - 0.5)) * (0.8 + 0.3 * sin(uTime + r * 90.0)) * night * (1.0 - h * h) * (1.0 - grey);
  }
  // high up ice drifts in long thin threads; before rain a grey sheet closes the sky
  vec2 cu = vec2((P.x - (uCam.x + uFrom.x) * 0.25) * 0.0019 + P.y * 0.0021 + uTime * (0.0003 + 0.0004 * uWind), P.y * 0.0105 - P.x * 0.0008); float thread = textureLod(uNet, cu + (textureLod(uNet, cu * 0.6, 2.0).g - 0.5) * 0.12, 0.0).g, patch6 = textureLod(uNet, cu * vec2(0.55, 0.22) + 0.4, 2.0).g;
  float veil = smoothstep(0.46, 0.80, thread) * smoothstep(0.42, 0.66, patch6) * (0.62 - 0.4 * h) * (1.0 - 0.55 * night), sheet = grey * clamp(0.62 + 1.5 * (textureLod(uNet, cu * vec2(0.7, 0.5) + 0.7, 1.5).g - 0.5) - 0.35 * h, 0.0, 1.0);
  vec3 lit = mix(mix(vec3(0.17, 0.22, 0.30), vec3(0.98, 0.99, 1.0), day), mix(vec3(0.66, 0.36, 0.42), vec3(1.0, 0.74, 0.58), smoothstep(0.0, 0.35, day)), dusk * 0.75);
  c = mix(c, lit, veil * (1.0 - grey)); c = mix(c, lit * (0.50 + 0.22 * thread), sheet);
  if (uClouds > 0) for (int k = 0; k < uClouds * uGo; k++) {      // curtains of rain hang under the clouds that let it go, and thin out on the way down
    vec4 b = uCloud[k]; if (b.w < 64.0) continue; float below = p.y - b.y - b.z * 0.08; if (below < 0.0) continue;
    float x6 = p.x - uWind * 0.12 * below, u = (x6 - b.x) / (b.z * 0.42); if (abs(u) >= 1.0) continue;
    float fall = noise(vec2((x6 + uFrom.x) * 0.42, P.y * 0.030 - uTime * 1.5)) * 0.6 + noise(vec2((x6 + uFrom.x) * 1.3, P.y * 0.07 - uTime * 3.1)) * 0.4;
    c = mix(c, mix(vec3(0.085, 0.115, 0.175), vec3(0.50, 0.58, 0.66), day) * mix(vec3(1.0), sunny6, dusk * 0.4), (1.0 - u * u) * smoothstep(0.0, 6.0, below) * exp(-below / (uSky.z * 0.55)) * smoothstep(0.18, 0.70, fall) * 0.74);
  }
  vec4 heap = vec4(0.0); if (uClouds > 0) {
    vec2 to6 = normalize((day > 0.35 ? sunAt : moonAt) - p + 0.001); heap = heaps(p, normalize(to6 + vec2(0.0, -0.55))); if (heap.x > 0.004) {
      float mu6 = 1.0 / sqrt(1.0 + pow((day > 0.35 ? d : m) * 1.7, 2.0)), near6 = 0.022 / pow(1.5184 - 1.44 * mu6, 1.5) * mix(0.25 + 0.75 * full6, 1.0, day), storm = clamp(max(kind6.x, grey), 0.0, 1.4), thin6 = 1.0 - smoothstep(0.15, 0.95, heap.x);
      vec3 bright = mix(vec3(0.25, 0.31, 0.45), mix(vec3(1.30, 1.27, 1.20), vec3(1.42, 0.86, 0.56), dusk * 0.85), day), shade6 = mix(vec3(0.045, 0.065, 0.120), mix(vec3(0.46, 0.55, 0.68), vec3(0.42, 0.32, 0.46), dusk * 0.85), day);
      // what the sun reaches, softened by light that wanders inside; the sky lights the top, the ground hardly the base
      float in6 = clamp(heap.z * 0.80 * mix(0.62, 1.0, smoothstep(0.0, 0.35, heap.y)) + 0.30 * heap.y + heap.w * 1.15, 0.0, 1.0); in6 *= (0.72 + 0.28 * (1.0 - exp(-heap.x * heap.x * 3.0))) * (1.0 - 0.45 * storm) * mix(0.45 + 0.55 * full6, 1.0, day); shade6 = mix(shade6, top * 1.05, 0.30) * mix(vec3(1.0), vec3(0.80, 0.88, 1.0), storm); if (uWeather > 3.5) { in6 *= 0.55; shade6 *= 0.62; }      /* shade gets its light from the sky, so it is blue */ vec3 own6 = mix(shade6 * (0.80 + 0.42 * heap.y) * (1.0 + heap.w * 0.5) * (1.0 - 0.42 * storm), bright, in6);
      own6 *= mix(vec3(1.0), vec3(0.30, 0.28, 0.27), clamp(kind6.y, 0.0, 1.0) * 0.85) * mix(vec3(1.0), vec3(0.98, 0.86, 0.52), clamp(kind6.z, 0.0, 1.0) * 0.8) * mix(vec3(1.0), vec3(0.86, 0.58, 0.36), clamp(kind6.w * 1.4, 0.0, 1.0) * 0.8);
      if (stir6 > 0.02) {      // where gases meet, veins of vapour light up and wander through the heap
        float vein = textureLod(uNet, P * 0.011 + vec2(uTime * 0.012, -uTime * 0.018), 0.0).g; vein = pow(max(0.0, 1.0 - abs(vein - 0.5) * 4.0), 2.0) * smoothstep(0.30, 0.75, textureLod(uNet, P * 0.006 - uTime * 0.006, 1.0).g) * (0.55 + clamp(heap.w * 3.0, -0.4, 0.6));
        own6 += mix(vec3(0.42, 0.52, 0.60), vec3(0.72, 0.60, 0.22), clamp(kind6.z + kind6.w, 0.0, 1.0)) * vein * stir6 * (0.25 + 0.75 * day) * heap.x * 0.75; }
      own6 += bright * near6 * thin6;      // drops throw most light straight on (Henyey and Greenstein): the rim before the sun shines
      if (uWeather > 3.5 || storm > 0.9) for (int k = 0; k < uClouds * uGo; k++) {      // now and then a flash runs inside a thunder cloud and does not come out
        vec4 b = uCloud[k]; float s = uCloud2[k].y * 0.37, t = uTime * 0.55 + s, id = floor(t), h = hash(vec2(id, floor(s * 91.0))); if (h < 0.62) continue; t = fract(t) * 1.8;
        vec2 e = (p - b.xy - vec2((hash(vec2(id, 5.0)) - 0.5) * 0.7, -0.10) * b.z) / (b.z * 0.20); own6 += vec3(0.62, 0.74, 1.15) * exp(-dot(e, e)) * (exp(-t * 14.0) + 0.7 * exp(-pow((t - 0.22) * 16.0, 2.0))) * 1.5; }
      float tone6 = max(dot(own6, vec3(0.30, 0.55, 0.15)), 0.002), few6 = floor(sqrt(tone6) * 22.0 + 0.5 + dots * 0.7) / 22.0; own6 *= few6 * few6 / tone6; heap.x = clamp(floor(heap.x * 9.0 + 0.5 + dots * 0.7) / 9.0, 0.0, 1.0);
      c = mix(c, own6 + uFlash * 0.5 * storm, heap.x * 0.985); }
    veil = max(veil, heap.x);
  } veil = max(veil, sheet);
  float open6 = exp(-heap.x * heap.x * 6.5) * (1.0 - 0.55 * clamp(veil - heap.x, 0.0, 1.0)) * max(0.0, 1.0 - grey * 1.24);      // what a cloud lets through of the disc behind it
  if (day > 0.01) {      // the sun: brighter than white, a little darker and redder at its rim; low down the air flattens it and makes it waver
    vec2 f6 = (p - (far7 ? sunAt : snap(sunAt))) / reach; f6.x += sin(P.y * 1.3 + uTime * 2.2) * 0.0016 * low6; f6.y *= 1.0 + 0.30 * low6; float r6 = dot(f6, f6) / 0.00090;
    if (r6 < 1.0) { float limb = 1.0 - 0.60 * (1.0 - sqrt(1.0 - r6)); c = mix(c, sunny6 * pow(vec3(limb), vec3(0.5, 1.0, 1.7)) * mix(2.5, 1.45, low6), open6 * smoothstep(-0.10, 0.02, sunUp)); }
  }
  if (night > 0.02) {      // the moon: grey plains, craters whose walls show at the border of light and shade, and its phase
    vec2 f6 = (p - (far7 ? moonAt : snap(moonAt))) / reach / 0.031; float r6 = dot(f6, f6), up6 = smoothstep(-0.10, 0.02, -sunUp);
    if (r6 < 1.0) {
      vec3 n6 = vec3(f6, sqrt(1.0 - r6)), sun6 = normalize(vec3(sin(uMoon * 6.28318), -0.18 * sin(uMoon * 6.28318), -cos(uMoon * 6.28318))); float plain6 = smoothstep(0.50, 0.56, noise(f6 * 1.9 + 41.0) * 0.7 + noise(f6 * 4.3 + 12.0) * 0.3), tone6 = 1.0 - 0.36 * plain6; vec2 g6 = f6 * 2.6 + 20.0, b6 = floor(g6);
      for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) { vec2 o6 = b6 + vec2(i, j), e6 = g6 - o6 - 0.2 - 0.6 * hash2(o6); float w6 = 0.14 + 0.30 * hash(o6 + 3.1), l6 = length(e6) / w6; if (l6 < 1.25) { n6.xy += e6 / w6 * (l6 < 0.85 ? -0.55 * l6 : 0.75) * smoothstep(1.25, 1.0, l6); tone6 *= l6 < 0.80 ? 0.90 : 1.10; } }
      n6 = normalize(n6); float in6 = max(dot(n6, sun6), 0.0), lit6 = in6 / (in6 + max(n6.z, 0.05)) * 1.9; lit6 = floor(lit6 * tone6 * 7.0 + 0.5 + dots * 0.7) / 7.0;      // dust throws light back evenly: no shine in the middle
      c = mix(c, clear6 + vec3(0.030, 0.050, 0.090) * (1.0 - full6) * tone6 + vec3(0.80, 0.82, 0.79) * lit6, open6 * up6 * smoothstep(0.02, 0.30, night)); }
    float thin7 = clamp(veil * (1.0 - veil) * 4.0 + 0.6 * smoothstep(90.0, 200.0, textureLod(uAux, clamp(p / uSize, 0.0, 1.0), 3.0).r * 255.0), 0.0, 1.0);
    c += vec3(0.42, 0.55, 0.72) * (exp(-m * 11.0) * 0.26 + exp(-m * 2.4) * 0.11) * (0.15 + 0.85 * full6) * up6 * night * (1.0 - grey);
    c += mix(vec3(0.60, 0.72, 0.95), vec3(0.95, 0.72, 0.52), smoothstep(0.100, 0.122, m)) * exp(-pow((m - 0.108) / 0.013, 2.0)) * thin7 * 0.15 * full6 * night * (1.0 - grey);      // ice in thin cloud draws a ring
  }
  c += dots * 0.011 * (0.35 + 0.65 * day);      // no bands in the sky and in the glow
  c += vec3(1.0, 0.55, 0.25) * dusk * exp(-d * 2.6) * 0.30 * (1.0 - grey);
  // the far land: hills, a middle distance and a near line, each deeper in colour and quicker to pass
  if (uReef < 0.5) for (int n = 0; n < uGo * 3; n++) {
    float f = float(n), up8 = uLevel + 9.0 - p.y; vec4 t = plane8(n, p, 0.80 - f * 0.20, uLevel + 9.0 + (uCam.y - uLevel) * (0.10 - f * 0.04), 1.0); if (t.a < 0.01) continue;
    float mist = smoothstep(62.0, -4.0, up8), deep = 0.36 + f * 0.20;
    vec3 own = mix(t.rgb, uTint * dot(t.rgb, vec3(0.95)), 0.52 - f * 0.15) * (0.10 + 0.86 * day) * mix(vec3(1.0), vec3(1.16, 0.82, 0.66), dusk * 0.7); if (uSeason > 2.5) own = mix(own, vec3(0.70, 0.76, 0.80) * (0.15 + 0.85 * day), 0.40);
    own += sunny6 * exp(-d * 3.0) * 0.16 * day * (1.0 - grey);      // against the sun the air between shines
    c = mix(c, mix(low, own, deep * (1.0 - 0.34 * mist) * (1.0 - grey * 0.35)), t.a);
  }
  return c;
}

// Moss and lichen are crusts on what they hold to: moss a cushion of tiny pointed leaves, lichen plates with a
// pale curled rim and small cups. The outline is the soft field of their cells, broken by single leaves.
vec4 crust_(vec2 p, int kind, vec2 sunAt, vec3 light, float aa) {
  ivec2 last = ivec2(uSize) - 1; vec2 k0 = floor(p), slope6 = vec2(0.0), pull6 = vec2(0.0); float mine = 0.0, sum = 0.0, all = 0.0; vec3 own6 = vec3(0.0);
  for (int j = -2; j < uGo * 3; j++) for (int i = -2; i < uGo * 3; i++) {
    vec2 k = k0 + vec2(i, j), d = p - k - 0.5; ivec2 at = clamp(ivec2(k), ivec2(0), last); float w = exp(-dot(d, d) * 0.8); vec4 t = texelFetch(uPix, at, 0); int c = int(t.a * 255.0 + 0.5) >> 5; bool is = c == 5 && int(texelFetch(uForm, at, 0).r * 255.0 + 0.5) == kind;
    all += w; pull6 -= 1.6 * d * w; if (is) { mine += w; own6 += t.rgb * w; } if (is || c == 1) { sum += w; slope6 -= 1.6 * d * w; }
  }
  if (mine < 0.05) return vec4(0.0); own6 /= mine; float f = sum / all; vec2 grad = (slope6 - f * pull6) / all;
  float size = kind == 10 ? 3.7 : 1.15, near = smoothstep(4.0, 15.0, uZoom), best = -9.0, a = 0.0; vec3 seen = own6; vec2 q0 = P * size, b0 = floor(q0);
  for (int j = -1; j < uGo * 2; j++) for (int i = -1; i < uGo * 2; i++) {
    vec2 k = b0 + vec2(i, j), h = hash2(k + 11.0), seat = k + 0.2 + 0.6 * h; float order = hash(k + 4.0); vec2 v = q0 - seat, out6 = seat / size - P;
    float there = f + dot(grad, clamp(out6, -0.6, 0.6)); if (there < (kind == 10 ? 0.40 + 0.16 * h.x : 0.34 + 0.12 * h.x) || mine / max(sum, 0.01) < 0.10 + 0.25 * h.y) continue;
    float d, tone; if (kind == 10) { float turn = (h.x - 0.5) * 3.6 + (noise(P * 0.9) - 0.5) * 2.4; v = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * v * (0.80 + 0.55 * order); v.y += 0.15; float u = clamp((0.75 - v.y) / 1.7, 0.0, 1.0); d = abs(v.x) - 0.30 * (1.0 - u) * sqrt(max(u, 0.0)) * 1.9 * (1.0 - smoothstep(0.95, 1.0, u)); d = max(d, abs(v.y + 0.1) - 0.85); tone = 0.62 + 0.62 * u + (v.x < 0.0 ? 0.10 : -0.08) - 0.22 * (1.0 - smoothstep(0.0, 0.07, abs(v.x))) * near + 0.40 * (h.y - 0.5) + 0.34 * (order - 0.6) + (noise(P * 0.8 + 3.0) - 0.5) * 0.4; }
    else { float turn = atan(v.y, v.x), edge = 0.74 + 0.10 * sin(turn * 3.0 + h.x * 6.0) + 0.07 * sin(turn * 7.0 + h.y * 6.0), l = length(v); d = l - edge; float cup = length(v - (h - 0.5) * 0.35) - 0.13 - 0.05 * h.y; tone = 0.72 + 0.34 * smoothstep(-0.34, -0.03, d) + 0.30 * dot(v, sunAt) + 0.16 * (h.y - 0.5); if (h.x > 0.45) tone += (0.22 * (1.0 - smoothstep(0.0, 0.05, abs(cup))) - 0.30 * smoothstep(0.02, -0.05, cup)) * near; tone += (noise(P * 9.0) - 0.5) * 0.20 * near; }
    float on = 1.0 - smoothstep(-aa * size * 0.8, aa * size * 0.4, d); if (on > 0.0 && order > best) { seen = mix(seen, own6 * tone, on); best = on > 0.5 ? order : best; a = max(a, on); } else if (d < 0.16 && best < order) seen *= 0.86;
  }
  float body = smoothstep(0.46 - aa * 0.4, 0.52 + aa * 0.4, f) * smoothstep(0.10, 0.30, mine / max(sum, 0.01)); a = max(a, body); if (a < 0.01) return vec4(0.0); vec3 mean6 = own6 * 0.84; seen = mix(mean6, best > -8.0 ? seen : own6 * 0.56, near);
  return vec4(seen * light * (0.86 + 0.34 * clamp(-dot(normalize(grad + 1e-4), sunAt) * min(1.0, length(grad) * 3.0), -0.6, 1.0)), a);
}
// The body of a cactus from the distance to its edge: round at tips and elbows, ribs that run along it and
// close at the top, tufts of spines on their crests, and spines that stand out from its outline.
vec4 cactus_(vec2 p, vec3 own, vec2 sunAt, vec3 light, float aa) {
  // The cells are only the measure: the outline is a smooth line through a soft field of them, so no step of a cell is seen at any nearness.
  ivec2 last = ivec2(uSize) - 1; vec2 k0 = floor(p), slope2 = vec2(0.0); float sum = 0.0, all = 0.0, pads = 0.0, mine_ = 0.0, soil = 0.0; vec2 pull = vec2(0.0);
  for (int j = -3; j < uGo * 4; j++) for (int i = -3; i < uGo * 4; i++) {
    vec2 k = k0 + vec2(i, j), d = p - k - 0.5; float w = exp(-dot(d, d) * 0.42); int sort = int(texelFetch(uForm, clamp(ivec2(k), ivec2(0), last), 0).r * 255.0 + 0.5); bool mine = sort == 7 || sort == 9, hard = !mine && int(texelFetch(uPix, clamp(ivec2(k), ivec2(0), last), 0).a * 255.0 + 0.5) >> 5 == 1;
    all += w; pull -= 0.84 * d * w; if (sort == 9) pads += 1.0; if (mine) mine_ += w; if (hard) soil += w;
    if (mine || hard) { sum += w; slope2 -= 0.84 * d * w; }
  }
  if (soil > mine_ * (1.0 + 0.5 * noise(P * vec2(2.6, 0.7)))) return vec4(0.0);      // it goes a little way into the ground, which stays ground
  float f = sum / all; vec2 in2 = (slope2 - f * pull) / all; float steep = max(length(in2), 0.12); vec2 to = -in2 / steep; float e = (f - 0.47) / max(steep, 0.24), slope = exp(-max(e, 0.0) * 0.95);
  if (e < -0.6) return vec4(0.0);
  float body = smoothstep(-aa * 0.7, aa * 0.7, e), li = dot(to, sunAt) * slope;
  if (pads > 0.5) {      // flat joints: smooth skin with a pale rim, tufts of spines in slanting rows; those at the rim stand out against the light
    vec3 s = own * (0.98 + 0.50 * li - 0.20 * slope) * (0.92 + 0.16 * noise(P * 1.3)) * (1.0 + (noise(P * 9.0) - 0.5) * 0.10 * smoothstep(14.0, 40.0, uZoom)); s += own * vec3(0.8, 1.0, 0.6) * (0.12 * smoothstep(0.34, 0.05, e) + 0.35 * pow(clamp(li, 0.0, 1.0), 2.0));
    vec2 g = vec2(p.x + p.y, p.x - p.y) * 0.42, u = fract(g) - 0.5, c2 = -vec2(u.x + u.y, u.x - u.y) / 0.84; float r = length(u), rooted = smoothstep(0.02, 0.12, e - dot(to, c2)), rays = pow(abs(cos(atan(u.y, u.x) * 2.5 + hash(floor(g)) * 6.0)), 22.0 + uZoom * 0.5) * (1.0 - smoothstep(0.14, 0.30, r)), seen = smoothstep(4.0, 8.0, uZoom) * rooted;
    float wool = (1.0 - smoothstep(0.03, 0.08 + aa * 0.3, r)) * 0.85, tuft = max(rays * 0.8, wool) * seen;
    s *= 1.0 - 0.22 * (1.0 - smoothstep(0.05, 0.17, r)) * seen; s = mix(s, vec3(0.90, 0.85, 0.68), tuft); return vec4(s * light, max(body, tuft));
  }
  float ph = pow(max(e, 0.0), 0.78) * 1.30, crest = 0.5 + 0.5 * cos((ph - 0.42) * 6.28318), id = floor(ph + 0.08), along = abs(to.x) > abs(to.y) ? p.y : p.x;
  vec3 c = own * (0.94 + 0.66 * li + 0.30 * crest - 0.22 * slope) * (0.94 + 0.12 * noise(P * vec2(1.7, 0.6)) + 0.06 * noise(P * 6.0));
  c = mix(c, c * vec3(0.62, 0.74, 0.72), (1.0 - crest) * 0.55);                 // the folds lie in shade
  c += own * vec3(0.9, 1.0, 0.7) * pow(clamp(li, 0.0, 1.0), 2.0) * 0.45;       // wax that shines
  float a = (fract(ph + 0.08) - 0.5) / 1.05, step_ = along * 0.95 + id * 0.5, b = (fract(step_) - 0.5) / 0.95, r = length(vec2(a, b)), turn = atan(b, a), show = smoothstep(4.0, 8.0, uZoom) * step(0.16, e);
  float ray = pow(abs(cos(turn * 3.5 + hash(vec2(id, floor(step_))) * 3.0)), 26.0) * (1.0 - smoothstep(0.26, 0.44, r)), wool = 1.0 - smoothstep(0.06, 0.06 + 0.07 + aa * 0.6, r);
  c = mix(c, vec3(0.88, 0.82, 0.64), max(ray * 0.75, wool * 0.8) * show);
  return vec4(c * light, body);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y), p = uCam + (px - uView * 0.5) / uZoom, uv = p / uSize;
  if (uRaw > 0.5) { color = vec4((p.x < 0.0 || p.y < 0.0 || p.x > uSize.x || p.y > uSize.y ? vec3(0.047, 0.122, 0.133) : textureLod(uPix, uv, 0.0).rgb) / uSpan, 0.0); return; }
  bool above = p.y < 2.4 && uIndoor < 0.5;
  dusk = exp(-pow((sin((uHour - 0.25) * 6.28318) - 0.04) / 0.2, 2.0)); grey = uWeather > 3.5 ? 0.8 : uWeather > 1.5 ? 0.55 : 0.0;
  vec4 l = textureLod(uLight, uv, 0.0), air = textureLod(uAux, uv, 0.0);
  float sun = sqrt(l.r), aa = clamp(0.8 / uZoom, 0.03, 0.4);
  float full7 = 0.5 - 0.5 * cos(uMoon * 6.28318); vec3 lamp = min(l.gba * 1.3 * (0.92 + 0.16 * noise(vec2(uTime * 2.6, P.x * 0.021 + P.y * 0.013))), vec3(1.6)) + uFlash * 0.4, sky = mix(vec3(0.36, 0.47, 0.70) * (0.86 + 0.22 * full7) + vec3(0.16, 0.06, 0.07) * dusk, mix(vec3(1.0), vec3(1.08, 0.85, 0.70), dusk * 0.7), uDay) * (1.0 - grey * 0.18);
  vec3 light = sky * (0.58 + 0.42 * sun) + lamp;

  // near a flat surface the cells are read a little higher or lower, which gives it slopes and ripples
  vec4 rows = textureLod(uLines, vec2(uv.x, 0.5), 0.0); vec2 flat_ = rows.rg, own_ = texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0).rg, pw = p; bool still = own_.x > 0.0; float edge9 = -99.0;
  vec4 deep_ = cubic(uDepth, p); float stir = smoothstep(0.10, 0.60, deep_.b);      // stirred water: gl.js, findChurn
  if (still) { float dy = abs(flat_.x - own_.x) < 5.0 ? flat_.x + flat_.y - own_.x : own_.y, a = uWind * 0.03 + 0.07;
    dy += sin(P.x * 0.55 - uTime * 1.1) * a * 0.7 + sin(P.x * 0.23 + uTime * 0.7) * a + sin(P.x * 1.27 - uTime * 1.6) * a * 0.3; edge9 = own_.x + dy; pw.y -= dy * (1.0 - stir) * (1.0 - smoothstep(4.0, 16.0, abs(p.y - own_.x))); }
  vec4 what = cubic(uMask, p), liq = cubic(uLiquid, pw), hot = cubic(uGlow, p); float lid = uIndoor > 0.5 ? 1.0 : smoothstep(0.0, 1.0, (p.y - 1.0 + (noise(P * 0.22 + vec2(0.0, uTime * 0.8)) - 0.5) * 12.0) / 15.0); hot *= lid;      // flames fade out at the top of the world, they are not cut
  if (still) what.a = cubic(uMask, pw).a;
  float solid = what.r + what.g, open = max(0.0, 1.0 - solid - what.b - what.a - hot.a);
  vec2 lines = rows.ba; float ground = lines.x, under = uIndoor > 0.5 ? -9.0 : p.y - lines.y;      // under: how far below the face of the earth

  vec2 sunAt = vec2(-cos((uHour - 0.25) * 6.28318) * (uDay > 0.03 ? 0.9 : -0.9), -0.85); float direct = max(uDay, 0.24 * full7 * (1.0 - smoothstep(0.0, 0.03, uDay)) * (1.0 - uIndoor)) * (1.0 - grey * 0.8) * (1.0 - uIndoor * 0.6), shines = 0.0;      // towards the sun; how strong it is
  // backdrop, clouds, the walls of caves
  // hot air over dry ground and over lava bends what is seen through it
  float shimmer = uHeat * smoothstep(46.0, 4.0, ground - p.y) * step(p.y, ground) + clamp(textureLod(uGlow, uv + vec2(0.0, 7.0) / uSize, 3.0).a * 2.5, 0.0, 1.0);
  vec3 c = backdrop(p + shimmer * vec2(sin(P.y * 1.5 + uTime * 5.0) + 0.6 * sin(P.y * 2.9 + uTime * 7.3 + P.x * 0.3), 0.5 * sin(P.x * 0.8 + P.y * 1.1 + uTime * 6.0)) * 0.55, px);
  if (above && p.x > 0.0 && p.x < uSize.x) { color = vec4(c / uSpan, 0.0); return; }      // the sky goes on over the world
  float vapour = air.r * 255.0;
  if (vapour > 12.0) { float n = fbm((P - vec2(uTime * (0.5 + uWind * 0.8), 0.0)) * vec2(0.020, 0.042)), body = smoothstep(50.0, 210.0, vapour + (n - 0.5) * 220.0) * mix(0.15, 0.85, 1.0 - smoothstep(0.45, 0.85, (p.y - uHorizon) / uSky.z + 1.0)) * lid * (uClouds > 0 ? 0.35 : 1.0); c = mix(c, (vec3(0.80, 0.85, 0.85) + (n - 0.5) * 0.3) * sky * (1.0 - grey * 0.4) + uFlash * 0.5, body); }
  float hollow = uIndoor > 0.5 ? 0.0 : max(deep_.g, uTorch * smoothstep(3.0, 14.0, under) * smoothstep(0.02, 0.2, what.a) * (1.0 - smoothstep(0.1, 0.5, deep_.a)));
  // What is dug or blown out of the land has earth behind it, never the far country: lit as far as the day falls in.
  if (uTorch > 0.5) hollow = max(hollow, smoothstep(0.0, 1.2, under - 1.0 + (noise(P * 0.8) - 0.5) * 2.2));
  if (hollow > 0.01) {      // galleries: dark earth, a soft light on the walls, small roots from the roof
    float wall = soft(uMask, uv, 2.2).r, up = textureLod(uMask, uv - vec2(0.0, 2.2) / uSize, 1.6).r, down = textureLod(uMask, uv + vec2(0.0, 2.0) / uSize, 1.6).r;
    vec3 hole = vec3(0.112, 0.078, 0.054) * (0.75 + 0.5 * noise(P * 0.7)) + vec3(0.200, 0.138, 0.090) * smoothstep(0.25, 0.85, wall) * (0.55 + 0.6 * down - 0.35 * up);
    if (uTorch > 0.5) { float a = fbm(P * 0.13), b = fbm(P * 0.13 + vec2(0.07, 0.11)), clod = fbm(P * 0.6); hole *= (0.72 + (a - b) * 2.4 + clod * 0.55) * (0.85 + 0.75 * smoothstep(0.1, 0.9, deep_.a)); hole = mix(hole, hole * vec3(0.80, 0.86, 0.95), smoothstep(14.0, 70.0, under + (a - 0.5) * 40.0)); }
    float id = floor(P.x * 1.4), along = fract(P.x * 1.4) - 0.5, h = hash(vec2(id, 4.0));
    if (h > 0.5 && under < 34.0 && uZoom > 3.0) { float d = 9.0; for (int k = 1; k <= 5; k++) { vec4 t = texelFetch(uPix, clamp(ivec2(p) - ivec2(0, k), ivec2(0), ivec2(uSize) - 1), 0); if (int(t.a * 255.0 + 0.5) >> 5 == 1) { d = float(k) - 1.0 + fract(p.y); break; } }
      float l = 1.0 + 4.0 * hash(vec2(id, 9.0)), v = d / l; if (v < 1.0) hole = mix(hole, vec3(0.43, 0.32, 0.21), (1.0 - smoothstep(0.03, 0.13 * (1.0 - v * 0.7) + aa, abs(along - 0.22 * sin(P.y * 1.7 + h * 40.0)))) * 0.75); }
    c = mix(c, hole * (max(light, vec3(0.78)) * 0.75 + lamp * 0.6), smoothstep(0.04, 0.85, hollow));
  }

  // The walls that hands put up behind a place (aux A in the endless world): masonry of its sort, torn edges, moss, pipes, ochre.
  float wall9 = 0.0; int tile9 = uTorch > 0.5 ? int(texelFetch(uAux, clamp(ivec2(p) / 4, ivec2(0), ivec2(uSize) / 4 - 1), 0).a * 255.0 + 0.5) : 0; bool tucked = false;
  // It goes on a little way behind the matter at its edge: no gap of sky between a wall and the floor or the post it meets.
  if (uTorch > 0.5 && tile9 == 0 && texelFetch(uMask, clamp(ivec2(floor(p)), ivec2(0), ivec2(uSize) - 1), 0).r > 0.5) { for (int k = 0; k < uGo * 4; k++) { vec2 o = k == 0 ? vec2(0.0, -1.8) : k == 1 ? vec2(-1.8, 0.0) : k == 2 ? vec2(1.8, 0.0) : vec2(0.0, 1.8); int v = int(texelFetch(uAux, clamp(ivec2(floor(p + o)) / 4, ivec2(0), ivec2(uSize) / 4 - 1), 0).a * 255.0 + 0.5); if (v > 0) { tile9 = v; tucked = true; break; } } }
  if (tile9 > 0) {
    int sort = tile9 % 16; float marks = float(tile9 / 16), torn = mod(floor(marks / 2.0), 2.0), extra = floor(marks / 4.0); vec2 in9 = mod(p, 4.0), P4 = P / 4.0;
    float e = 9.0; ivec2 at9 = ivec2(p) / 4, last9 = ivec2(uSize) / 4 - 1;
    if (texelFetch(uAux, clamp(at9 + ivec2(-1, 0), ivec2(0), last9), 0).a < 0.002 && texelFetch(uMask, clamp(ivec2(floor(p + vec2(-1.3, 0.0))), ivec2(0), ivec2(uSize) - 1), 0).r < 0.5) e = min(e, in9.x); if (texelFetch(uAux, clamp(at9 + ivec2(1, 0), ivec2(0), last9), 0).a < 0.002 && texelFetch(uMask, clamp(ivec2(floor(p + vec2(1.3, 0.0))), ivec2(0), ivec2(uSize) - 1), 0).r < 0.5) e = min(e, 4.0 - in9.x);
    if (texelFetch(uAux, clamp(at9 + ivec2(0, -1), ivec2(0), last9), 0).a < 0.002 && texelFetch(uMask, clamp(ivec2(floor(p + vec2(0.0, -1.3))), ivec2(0), ivec2(uSize) - 1), 0).r < 0.5) e = min(e, in9.y); if (texelFetch(uAux, clamp(at9 + ivec2(0, 1), ivec2(0), last9), 0).a < 0.002 && texelFetch(uMask, clamp(ivec2(floor(p + vec2(0.0, 1.3))), ivec2(0), ivec2(uSize) - 1), 0).r < 0.5) e = min(e, 4.0 - in9.y);
    if (tucked || texelFetch(uMask, clamp(ivec2(floor(p)), ivec2(0), ivec2(uSize) - 1), 0).r > 0.5) e = 9.0;
    wall9 = smoothstep(-aa * 0.5, aa * 0.5 + 0.05, e - (0.10 + (0.25 + 1.9 * torn) * noise(P * 0.9 + 3.0)));
    float damp = 0.0, ochre = 0.0; vec2 g9 = p / 4.0 - 0.5, f9 = smoothstep(0.0, 1.0, fract(g9)); ivec2 i9 = ivec2(floor(g9));
    for (int k = 0; k < 4; k++) { ivec2 o9 = ivec2(k % 2, k / 2); float v = floor(texelFetch(uAux, clamp(i9 + o9, ivec2(0), last9), 0).a * 255.0 + 0.5), w = (k % 2 == 0 ? 1.0 - f9.x : f9.x) * (k / 2 == 0 ? 1.0 - f9.y : f9.y), n = floor(v / 16.0); damp += w * mod(n, 2.0); ochre += w * (n > 11.5 ? 1.0 : 0.0); }
    vec3 tone9 = vec3(0.42, 0.42, 0.39); vec2 size9 = vec2(4.6, 2.7); float joint = 0.16, rough = 0.30, vary = 0.22;
    if (sort == 1) { tone9 = vec3(0.44, 0.29, 0.17); size9 = vec2(17.0, 2.0); joint = 0.10; vary = 0.26; }
    else if (sort == 3) { tone9 = vec3(0.52, 0.25, 0.18); size9 = vec2(2.6, 1.16); joint = 0.13; }
    else if (sort == 4) { tone9 = vec3(0.44, 0.45, 0.43); size9 = vec2(8.0, 8.0); joint = 0.08; vary = 0.08; }
    else if (sort == 5) { tone9 = vec3(0.33, 0.38, 0.41); size9 = vec2(8.0, 4.0); joint = 0.09; vary = 0.10; rough = 0.16; }
    else if (sort == 6) { tone9 = vec3(0.62, 0.61, 0.57); size9 = vec2(6.0, 4.0); joint = 0.08; vary = 0.08; }
    else if (sort == 7) { tone9 = vec3(0.60, 0.48, 0.31); size9 = vec2(5.4, 2.7); }
    else if (sort == 11) { tone9 = vec3(0.36, 0.38, 0.38); size9 = vec2(5.2, 3.2); }
    else if (sort == 12) { tone9 = vec3(0.17, 0.17, 0.20); }
    float seam9 = 0.0, pane9 = 0.0; if (sort == 14 && tucked) sort = 13;
    vec3 face9; float grain9 = fbm(P * 1.3) - 0.5;
    if (sort == 8) { float a = fbm(P * 0.16), b = fbm(P * 0.16 + vec2(0.10, 0.14)), chip = fbm(P * 0.55 + a * 3.0); face9 = vec3(0.42, 0.33, 0.24) * (0.80 + (a - b) * 3.2 + (chip - 0.5) * 0.7 + grain9 * 0.3); face9 *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.05, abs(fbm(P * 0.11 + 9.0) - 0.5))); }
    else if (sort == 9) { float r = noise(vec2(P.x * 1.6 + fbm(P * 0.2) * 3.0, P.y * 0.16)); face9 = vec3(0.34, 0.24, 0.16) * (0.65 + 0.7 * r + grain9 * 0.3); }
    else if (sort == 10) { face9 = vec3(0.50, 0.40, 0.27) * (0.80 + 0.20 * sin(P.x * 1.1 + fbm(P * 0.15) * 5.0) + grain9 * 0.2); }
    else if (sort == 13) {      // plaster between posts and rails, with a brace from post to post
      vec2 q = vec2(mod(P.x, 16.0), mod(P.y, 16.0)); float d = min(abs(q.x - 8.0) - 0.75, abs(q.y - 14.0) - 0.7); d = min(d, max(abs(q.x - 8.0 - (q.y - 14.0) * 0.55) * 0.876 - 0.55, -q.y)); face9 = vec3(0.80, 0.74, 0.61) * (0.96 + grain9 * 0.26 + (noise(P * 0.2) - 0.5) * 0.18);
      vec3 post9 = vec3(0.33, 0.22, 0.14) * (0.9 + 0.5 * (noise(P * vec2(2.4, 1.1)) - 0.5) + grain9 * 0.3); face9 = mix(face9 * (1.0 - 0.35 * smoothstep(0.7, 0.0, d)), post9, 1.0 - smoothstep(0.0, aa + 0.05, d));
    }
    else if (sort == 14) {      // a window: one pane to a tile, bars between them, light on the glass
      vec2 q = min(in9, 4.0 - in9); float d = min(q.x, q.y); pane9 = smoothstep(0.42, 0.42 + aa + 0.04, d); face9 = vec3(0.40, 0.27, 0.17) * (0.95 + grain9 * 0.5 + 0.35 * smoothstep(0.25, 0.42, d));
      face9 = mix(face9, vec3(0.75, 0.88, 0.94), pane9); face9 += pane9 * 0.5 * smoothstep(0.10, 0.0, abs(fract((P.x + P.y) / 9.0) - 0.4) - 0.05);
    }
    else {
      vec2 b9 = P / size9; float row9 = floor(b9.y); b9.x += (sort == 4 || sort == 5) ? 0.0 : (sort == 1 ? hash(vec2(row9, 7.0)) : 0.5 * mod(row9, 2.0)); vec2 id9 = floor(b9), f = fract(b9) * size9; float own = hash(id9 + 31.0);
      if (sort == 2 || sort == 11 || sort == 12) f += (vec2(noise(P * 0.9), noise(P * 0.9 + 40.0)) - 0.5) * 0.5;
      float in8 = min(min(f.x, size9.x - f.x), min(f.y, size9.y - f.y)), body9 = smoothstep(joint * 0.5, joint * 0.5 + 0.12 + aa, in8), up9 = smoothstep(0.45, 0.0, f.y - joint) - smoothstep(0.55, 0.0, size9.y - f.y - joint);
      float cut9 = sort == 1 ? noise(vec2(P.x * 0.35, P.y * 4.0 + own * 9.0)) - 0.5 : grain9;
      face9 = tone9 * (1.0 + (own - 0.5) * vary * 2.0 + cut9 * rough * 2.0 + up9 * 0.22); face9 = mix(tone9 * 0.34, face9, body9); seam9 = (1.0 - body9) * 0.16 + up9 * 0.05;
      if (sort == 4) { face9 = mix(face9, vec3(0.36, 0.25, 0.17), 0.42 * smoothstep(0.62, 0.80, noise(vec2(P.x * 0.55, P.y * 0.05))) * smoothstep(0.2, 0.7, fract(P.y / 16.0))); face9 *= 1.0 - 0.5 * (1.0 - smoothstep(0.10, 0.10 + aa, abs(length(mod(P, 8.0) - 4.0) - 0.35))) * step(length(mod(P, 8.0) - 4.0), 0.6); }
      if (sort == 5) { vec2 r = abs(f - size9 * 0.5) - size9 * 0.5 + 0.6; float d = length(r); face9 = mix(face9, tone9 * (1.5 - d * 1.6), 1.0 - smoothstep(0.22, 0.22 + aa, d)); face9 = mix(face9, vec3(0.40, 0.23, 0.13), 0.6 * smoothstep(0.56, 0.74, fbm(P * 0.35 + 70.0))); }
      if (sort == 6) face9 *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.035, abs(fbm(P * 0.22 + own * 20.0) - 0.5)));
    }
    if (extra > 2.5 || ochre > 0.01) {      // hands, beasts and hunters, one to a field of the wall
      vec2 q = P / vec2(11.0, 8.0), id = floor(q); float pick = hash(id + 3.0); q = (fract(q) - 0.5) * vec2(11.0, 8.0) + (hash2(id) - 0.5) * vec2(2.0, 1.4); float d = 9.0;
      if (pick < 0.30) { d = length(q - vec2(0.0, 0.7)) - 0.85; for (int k = 0; k < 5; k++) { float a = -2.75 + float(k) * 0.56; vec2 to = vec2(cos(a), sin(a)); float l = clamp(dot(q - vec2(0.0, 0.7), to), 0.0, k == 0 || k == 4 ? 1.7 : 2.2); d = min(d, length(q - vec2(0.0, 0.7) - to * l) - 0.24); } }
      else if (pick < 0.72) { float s = hash(id + 8.0) < 0.5 ? -1.0 : 1.0; q.x *= s; d = length((q - vec2(0.0, -0.1)) / vec2(2.3, 1.0)) - 1.0; d = min(d, length((q - vec2(-1.7, -0.6)) / vec2(1.0, 0.9)) - 1.0); d = min(d, length((q - vec2(-2.9, -0.5)) / vec2(0.8, 0.5)) - 1.0); for (int k = 0; k < 4; k++) { float x = -1.6 + float(k) * 1.05; d = min(d, max(abs(q.x - x - (q.y - 0.5) * 0.16 * (k % 2 == 0 ? 1.0 : -1.0)) - 0.17, abs(q.y - 1.5) - 1.0)); } d = min(d, max(abs(length(q - vec2(-3.5, -1.9)) - 1.1) - 0.13, -(q.x + 3.4))); }
      else if (pick < 0.90) { d = length(q - vec2(0.0, -2.0)) - 0.5; d = min(d, max(abs(q.x) - 0.17, abs(q.y + 0.4) - 1.2)); d = min(d, max(abs(abs(q.x) - (q.y - 0.7) * 0.6) - 0.16, abs(q.y - 1.7) - 1.0)); d = min(d, max(abs(q.y + 1.0 + q.x * 0.3) - 0.14, abs(q.x) - 1.5)); d = min(d, max(abs(q.x - 1.6) - 0.10, abs(q.y + 0.6) - 2.2)); }
      else { float a = atan(q.y, q.x), r = length(q); d = max(abs(fract(r * 0.8 - a / 6.28318) - 0.5) * 1.25 - 0.17, r - 2.6); }
      vec3 paint9 = hash(id + 5.0) < 0.68 ? vec3(0.46, 0.15, 0.07) : vec3(0.10, 0.07, 0.06); face9 = mix(face9, paint9, (1.0 - smoothstep(-0.05, 0.12 + aa, d)) * smoothstep(0.35, 0.65, ochre) * smoothstep(0.26, 0.50, fbm(P * 1.1 + 13.0)) * 0.88);
    }
    if (extra > 0.5 && extra < 1.5) { float v = abs(in9.y - 1.1) - 0.55, v2 = abs(in9.y - 2.7) - 0.32; vec3 pipe = vec3(0.42, 0.44, 0.42); float s = max(1.0 - smoothstep(0.0, aa + 0.03, v), 0.0); face9 = mix(face9 * (1.0 - 0.4 * smoothstep(0.5, 0.0, v)), pipe * (1.25 - 1.5 * abs((in9.y - 0.95) / 0.75)), s); face9 = mix(face9, vec3(0.45, 0.20, 0.12) * (1.25 - 2.0 * abs((in9.y - 2.6) / 0.5)), 1.0 - smoothstep(0.0, aa + 0.03, v2)); face9 = mix(face9, pipe * 0.62, (1.0 - smoothstep(0.3, 0.3 + aa, abs(mod(P.x, 16.0) - 8.0))) * step(in9.y, 3.2)); }
    if (extra > 1.5 && extra < 2.5) { float s = smoothstep(0.0, 0.12, abs(fract((P.x + P.y) / 5.0) - 0.5) - 0.25); face9 = mix(face9, mix(vec3(0.10, 0.10, 0.10), vec3(0.72, 0.55, 0.10), s) * (0.9 + grain9 * 0.5), 0.80 * smoothstep(0.30, 0.46, fbm(P * 0.6 + 4.0))); }
    float moss9 = clamp(damp * 1.1, 0.0, 1.0), clump9 = fbm(P * 0.21 + 20.0) * 0.74 + noise(P * 1.3 + 4.0) * 0.15 + noise(P * 4.7) * 0.11 + seam9 - mix(1.05, 0.58, moss9), patch9 = smoothstep(0.0, 0.035 + aa * 0.1, clump9), film9 = smoothstep(-0.09, 0.03, clump9);      // it starts in the joints, grows in clumps and ends in single tufts
    face9 = mix(face9, face9 * vec3(0.74, 0.86, 0.56), film9 * 0.8); face9 *= 1.0 - 0.34 * smoothstep(-0.05, 0.0, clump9) * (1.0 - patch9);
    face9 = mix(face9, mix(vec3(0.13, 0.22, 0.08), vec3(0.30, 0.42, 0.14), noise(P * 2.3)) * (0.62 + 0.5 * noise(P * 5.0) + 0.45 * smoothstep(0.0, 0.16, clump9) + 0.25 * (noise(P * 13.0) - 0.5)), patch9 * 0.92);
    float near9 = soft(uMask, uv, 2.6).r, over9 = textureLod(uMask, uv - vec2(1.0, 3.0) / uSize, 2.0).r;
    face9 *= 0.66 * (1.0 - 0.42 * smoothstep(0.10, 0.75, near9)) * (1.0 - 0.30 * smoothstep(0.2, 0.9, over9));
    c = mix(c, face9 * (max(light, sky * 0.7) * 0.9 + lamp * 0.9), wall9 * (1.0 - 0.74 * pane9)); wall9 *= 1.0 - pane9;
  }

  // liquid
  float depth = 0.0, lies9 = 0.0;      // lies9: where water is seen, not where its cells are
  if (!still && what.a < 0.02 && solid < 0.5) {      // a short break in falling water, with water above and below: it takes the colour of both
    vec4 up8 = vec4(0.0), low8 = vec4(0.0); float a8 = 0.0, b8 = 0.0;
    for (int k = 1; k <= uGo * 3; k++) { vec2 e = vec2(0.0, float(k) * 2.6) / uSize; up8 += textureLod(uLiquid, uv - e, 0.0); a8 += textureLod(uMask, uv - e, 0.0).a; low8 += textureLod(uLiquid, uv + e, 0.0); b8 += textureLod(uMask, uv + e, 0.0).a; }
    if (min(a8, b8) > 0.2) { liq = (up8 + low8) / (a8 + b8) * 0.02; what.a = 0.02; }
  }
  if (what.a > 0.004) {
    vec2 w = pw + vec2(0.0, still ? 0.0 : (sin(P.x * 0.42 + uTime * 1.5) + sin(P.x * 0.19 - uTime)) * 0.10);
    // stirred water (gl.js, findChurn) is torn at its edge, full of air and white
    vec2 run = P * vec2(1.0, 0.8) - vec2(0.0, uTime * 1.6); float torn = stir > 0.01 ? noise(run * 0.35) * 0.65 + noise(run * 0.95 + 5.0) * 0.35 : 0.5;
    float m = cubic(uMask, w).a, gap = open; if (stir > 0.01) { vec4 wide_ = soft(uMask, w / uSize, 1.25); m = mix(m, wide_.a, stir * 0.7); gap = mix(open, max(0.0, 1.0 - wide_.a - wide_.r - wide_.g - wide_.b), stir * 0.7); }      // its cells run together into sheets
    // Water that runs down a wall or over an edge is taller than it is wide: along its way the cells run together into
    // one smooth sheet, with bright threads that slide down in it.
    float run7 = 0.0; if (!still) {
      float tall = 0.0, wide7 = 0.0, air7 = 0.0, all7 = 0.0; for (int k = -5; k <= uGo * 5; k++) {
        float e = float(k), g7 = exp(-e * e * 0.055); vec4 q7 = textureLod(uMask, (w + vec2(0.0, e * 2.3)) / uSize, 0.0);
        tall += q7.a * g7; air7 += max(0.0, 1.0 - q7.r - q7.g - q7.b - q7.a) * g7; wide7 += textureLod(uMask, (w + vec2(e * 2.3, 0.0)) / uSize, 0.0).a * g7; all7 += g7; }
      tall /= all7; wide7 /= all7; air7 /= all7; run7 = smoothstep(0.05, 0.22, tall - wide7) * smoothstep(0.55, 0.15, what.r + what.g);
      float full7 = smoothstep(0.10, 0.52, tall); m = mix(m, full7, run7); gap = mix(gap, 1.0 - full7, run7); }
    if (still) {      // the edge is the line itself, not the cells: its slope has no steps
      float far9 = p.y - edge9 + (torn - 0.5) * 2.6 * stir, near9 = (far9 < 0.0 ? 1.0 - smoothstep(9.0, 14.0, -far9) : 1.0 - smoothstep(2.5, 5.0, far9)), all9 = m + gap, m9 = all9 * clamp(0.33 + far9 * 0.5, 0.0, 1.0); m = mix(m, m9, near9); gap = mix(gap, all9 - m9, near9); }
    float share = m / (m + gap + 1e-4), at_ = 0.33 + (still ? 0.0 : (0.5 - torn) * 0.36 * stir * step(0.02, open)), cover = smoothstep(at_ - aa, at_ + aa, share); lies9 = cover;
    depth = deep_.r * 255.0;
    float dep = depth * 2.58, x = P.x * 2.58, y = P.y * 2.58, op = liq.a / what.a, t = uTime;
    vec3 base = liq.rgb / what.a; { vec2 at2 = pw / uSize; vec4 melt_ = soft(uLiquid, at2, 2.4) / max(0.02, soft(uMask, at2, 2.4).a); vec3 to = 1.0 - uWater, off = melt_.rgb - uWater, off2 = base - uWater; float k = max(1.0 - smoothstep(0.35, 0.55, max(length(off - to * dot(off, to) / dot(to, to)), length(off2 - to * dot(off2, to) / dot(to, to)))), min(1.0, stir * 3.0)); base = mix(base, melt_.rgb, k); op = mix(op, melt_.a, k); }      // foam of the engine is whole cells: here it melts together
    float clear = 1.0 - smoothstep(0.55, 0.95, op); vec3 r = base - uWater; float pure = exp(-dot(r, r) * 60.0); base = mix(base, vec3(0.285, 0.665, 0.735), pure); clear *= 0.35 + 0.65 * pure;      // what is dissolved in it keeps its colour and takes the light
    base *= exp(-min(dep, 420.0) * vec3(0.0072, 0.0033, 0.0017) * (0.45 + 0.55 * clear));      // Beer and Lambert: each metre takes its part, of red the most
    float ray = max(0.0, sin(x * 0.05 - y * 0.022 + t * 0.35) * sin(x * 0.021 - y * 0.009 - t * 0.22 + 1.0));
    float net = caustic(P * vec2(1.0, 1.5) + noise(P * 0.03 + t * 0.03) * 20.0, t);
    float sea = pure * clear * (1.0 - uIndoor) * mix(smoothstep(8.0, 40.0, depth) * 0.45, 1.0, uReef), far5 = uReef > 0.5 ? max(0.0, p.y - uLevel) : depth, low5 = uReef > 0.5 ? smoothstep(0.0, max(110.0, (uSize.y - uLevel) * 1.05), far5) : smoothstep(0.0, 130.0, depth);
    if (sea > 0.01) {      // one open blue; in it stand walls of blocks, row behind row, the far ones almost lost
      vec3 blue = mix(vec3(0.22, 0.78, 0.98), vec3(0.09, 0.50, 0.93), smoothstep(0.0, 0.42, low5)); blue = mix(blue, vec3(0.045, 0.235, 0.62), smoothstep(0.35, 1.0, low5));
      blue *= mix(vec3(1.0), vec3(0.26, 0.34, 0.50), uDark * (0.35 + 0.65 * low5)); base = mix(base, blue * mix(vec3(0.34, 0.40, 0.52), vec3(1.0), uDay), sea * mix(0.65, 0.96, uReef)); blue = base;
      if (uReef > 0.5) for (int n = 0; n < uGo * 3; n++) {
        float f = float(n), slow = 0.66 - f * 0.18, wide = max(1.0, (uSize.y - uLevel) / 185.0), foot = uSize.y - 8.0 + (uCam.y - uSize.y * 0.6) * slow * 0.5; vec4 r8 = plane8(n, p, slow, foot, wide);
        float haze = smoothstep(uSize.y - 70.0, uSize.y, p.y) * 0.25; base = mix(base, mix(blue, r8.rgb * mix(vec3(0.24, 0.32, 0.48), vec3(0.80, 1.02, 1.14), uDay) * (1.0 - 0.62 * uDark), (0.42 + f * 0.17) * (1.0 - haze)), r8.a * sea);
      }
      if (uReef > 0.5) { float drift5 = noise(P * vec2(0.021, 0.034) + vec2(uTime * 0.03, 0.0)) * 0.6 + noise(P * vec2(0.055, 0.075) - vec2(uTime * 0.02, 0.0)) * 0.4; base += vec3(0.05, 0.09, 0.09) * (drift5 - 0.45) * uDay; }
    }
    float netty = mix(1.0, exp(-far5 / 26.0), uReef);
    vec2 enters = vec2(p.x + sunAt.x * 0.55 * depth, p.y - depth - 1.0); float sunlit = mix(1.0, shadow(enters, sunAt), direct); vec2 at5 = P * vec2(1.0, 1.5) + noise(P * 0.03 + t * 0.03) * 20.0;
    vec3 nets = vec3(caustic(at5 + vec2(0.45, 0.25), t), net, caustic(at5 - vec2(0.45, 0.25), t));      // each colour is bent a little otherwise
    base += clear * (0.35 + 0.65 * sunlit) * (ray * 0.18 * uDay * exp(-dep / 140.0) + nets * 0.32 * netty * (0.25 + 0.75 * uDay) * exp(-dep / 120.0)) * vec3(0.74, 1.0, 0.92);
    vec3 through = mix(vec3(0.27, 0.35, 0.36), vec3(0.10, 0.15, 0.17), smoothstep(0.0, 60.0, depth)) * 1.1;
    vec3 body = mix(through, base, mix(mix(0.97, min(0.925, 0.69 + dep * 0.00125), clear), 0.985, uReef * sea)) * (uReef > 0.5 ? mix(vec3(1.0), sky, 0.35) + lamp * 0.7 : sky * (0.86 + 0.14 * sun) * mix(mix(0.10, 1.0, smoothstep(0.05, 0.60, deep_.a)), 1.0, uIndoor) + lamp * 0.7);
    float up = clamp((cubic(uMask, w + vec2(0.0, 0.9)).a - cubic(uMask, w - vec2(0.0, 0.9)).a) * 1.3, 0.0, 1.0), rim = up * (1.0 - smoothstep(0.42, 0.98, share)) * smoothstep(0.02, 0.2, open);
    float shore = smoothstep(0.03, 0.30, soft(uMask, uv, 2.0).r) * rim; body = mix(body, vec3(0.93, 0.97, 0.95) * (0.3 + 0.7 * uDay), shore * 0.65 * smoothstep(0.35, 0.62, noise(P * vec2(1.3, 2.2) + vec2(uTime * 0.35, 0.0))));      // foam at the edge
    body += rim * vec3(0.62, 0.60, 0.56) * (0.35 + 0.65 * uDay) * (0.45 + 0.55 * clear) * mix(0.12, 1.0, smoothstep(0.05, 0.60, deep_.a));
    if (rim > 0.01) { float glint = smoothstep(0.80, 0.95, noise(vec2(P.x * 1.9 - t * 0.9, t * 0.7)) * 0.55 + noise(vec2(P.x * 3.7 + t * 1.3, 3.0 + t * 0.4)) * 0.45 + 0.12 * sunlit); body += rim * glint * sunlit * direct * vec3(1.9, 1.75, 1.4) + rim * lamp * 0.22;
      float sunX = skyAt(uDay > 0.03 ? 1.0 : -1.0).x, deep7 = max(0.0, p.y - own_.x - own_.y), path7 = exp(-pow((p.x - sunX) / (uSize.x * 0.075 + deep7 * 1.5), 2.0)) * exp(-deep7 / 9.0) * step(0.5, own_.x); body += path7 * smoothstep(0.60, 0.72, noise(vec2(P.x * 0.55 + uTime * 0.35, P.y * 2.6 - uTime * 0.8)) * 0.6 + noise(vec2(P.x * 1.6 - uTime * 0.6, P.y * 4.1)) * 0.4) * direct * mix(vec3(0.75, 0.88, 1.1), vec3(1.35, 1.15, 0.80), uDay) * 0.9; }      // the sun on the crests
    if (run7 > 0.01) { float thread = smoothstep(0.50, 0.80, noise(vec2(P.x * 2.3, P.y * 0.16 - uTime * 2.6)) * 0.62 + noise(vec2(P.x * 5.1, P.y * 0.30 - uTime * 4.1)) * 0.38); body = mix(body, mix(base, vec3(0.80, 0.93, 0.97), 0.40 + 0.35 * thread) * (sky * 0.9 + lamp * 0.6) * mix(0.25, 1.0, sun), run7 * (0.35 + 0.45 * thread)); cover *= 1.0 - run7 * 0.22 * (1.0 - thread); }
    if (stir > 0.01) {      // bubbles beaten into it: milky all through, with bright lace on top
      float lace = smoothstep(0.42, 0.72, noise(run * 0.55 + 11.0) * 0.55 + noise(run * 1.5) * 0.45), thin = 1.0 - smoothstep(0.45, 0.95, share); vec3 white_ = vec3(0.88, 0.95, 0.97) * (sky * 0.92 + lamp * 0.6) * (0.45 + 0.55 * uDay);
      body = mix(body, white_, stir * clear * clamp(0.05 + lace * 0.34 + thin * 0.34, 0.0, 0.75)); cover *= 1.0 - 0.30 * stir * thin;
      c = mix(c, white_, (1.0 - cover) * stir * share * 0.35);      // fine spray around it
    }
    c = mix(c, body, cover);
  }

  if (textureLod(uSmoke, uv, 4.0).a + textureLod(uSmoke, uv, 2.0).a > 0.002) {
  vec2 puff = curl(P * 0.2 + vec2(0.0, uTime * 0.6)) * 0.5;      // smoke is carried by whirls
  vec4 smoke = soft(uSmoke, uv + puff * 3.0 / uSize, 1.8) * 0.6 + soft(uSmoke, uv + puff * 5.0 / uSize, 2.8) * 0.5;
  smoke *= lid; if (smoke.a > 0.004) c = mix(c, smoke.rgb / smoke.a * light, clamp(smoke.a, 0.0, 0.9));
  }

  // solids
  vec4 close = soft(uMask, uv, 1.5); float near = close.r + close.g;
  if (near > 0.004) {
    vec4 own = cubic(uSolid, p), wide = soft(uSolid, uv, 2.6), round_ = soft(uMask, uv, 2.6); float body_ = solid, gap = open; int made7 = uZoom > 1.2 ? laid7(p) : 0;
    // stone and earth are read a little beside the place, by a rough field: edges are chipped, and where two
    // materials meet they bite into each other in place of running together
    float raw_ = solid > 0.02 ? own.a / solid : wide.a / max(0.02, round_.r), rough = smoothstep(0.05, 0.22, raw_) * smoothstep(1.6, 4.0, uZoom);
    vec4 grain = vec4(0.5, 0.0, 0.0, 0.5); float grainy = smoothstep(0.35, 0.70, raw_) * smoothstep(5.0, 12.0, uZoom); vec2 bent = p + (vec2(noise(P * 1.9), noise(P * 1.9 + 9.0)) - 0.5) * 0.5; if (uZoom > 5.0 && raw_ > 0.2) grain = crumb((bent + uFrom) * 3.1);
    if (rough > 0.01) { vec2 q = p - grain.yz / 3.1 * grainy * 0.85 + rough * ((vec2(noise(P * 0.85), noise(P * 0.85 + 9.0)) - 0.5) * 1.5 + (vec2(noise(P * 2.7 + 3.0), noise(P * 2.7 + 13.0)) - 0.5) * 0.45);      /* a loose crumb is whole: all of it has the matter of its middle */ vec4 m = cubic(uMask, q); own = cubic(uSolid, q); body_ = m.r + m.g; gap = max(0.0, 1.0 - body_ - m.b - m.a - hot.a) + max(0.0, m.a - what.a); }
    if (made7 > 0) { vec2 q = p + (made7 == 1 ? vec2((noise(vec2(P.x * 0.2, P.y * 5.0)) - 0.5) * 0.75, 0.0) : vec2(noise(P * 1.6) - 0.5, noise(P * 1.6 + 9.0) - 0.5) * 0.34); vec4 m = textureLod(uMask, q / uSize, 0.0); body_ = mix(body_, smoothstep(0.30, 0.62, m.r + m.g), 0.8); gap = max(0.0, 1.0 - body_ - m.b - m.a - hot.a) + max(0.0, m.a - what.a); }      // corners stay corners, a sawn end is splintered
    vec3 far = wide.rgb / max(0.02, round_.r + round_.g), near2 = body_ > 0.02 ? own.rgb / body_ : far, base = mix(near2, far, 0.5 * (1.0 - smoothstep(0.05, 0.22, length(near2 - far)) * 0.85));
    float cover = smoothstep(0.36 - aa, 0.36 + aa, body_ / (body_ + gap + what.a + hot.a + 1e-4) + rough * (1.0 - smoothstep(0.3, 0.9, raw_)) * ((noise(P * 4.3) - 0.5) * 0.11 + (noise(P * 15.0) - 0.5) * 0.05 * smoothstep(12.0, 30.0, uZoom))), glass = what.g / max(solid, 0.01), loose = clamp((raw_ - 0.3) / 0.7, 0.0, 1.0);
    vec2 e = vec2(1.2, 0.0) / uSize, u = vec2(0.0, 1.2) / uSize;
    float lit = (textureLod(uMask, uv + u, 1.3).r - textureLod(uMask, uv - u, 1.3).r) * 0.8 + (textureLod(uMask, uv + e, 1.3).r - textureLod(uMask, uv - e, 1.3).r) * 0.35;
    float inside = soft(uMask, uv, 3.4).r, over_ = deep_.r * 255.0, deep = smoothstep(0.0, 80.0, p.y - ground), seen5 = mix(mix(smoothstep(0.0, 0.95, deep_.a), 1.0, 0.22 + 0.20 * uDay), 1.0, uIndoor);      // sky light that gets so far into the earth
    // How far up is the open air? Near it the ground takes the shadows of what stands over it, and corners lie in shade.
    vec2 face_ = p; float up_ = 0.0; for (int k = 0; k < 6; k++) { if (textureLod(uMask, face_ / uSize, 0.0).r < 0.5) break; face_.y -= 1.4; up_ += 1.4; }
    float bare = (1.0 - smoothstep(3.0, 8.0, up_)) * (1.0 - glass) * (made7 > 0 ? 0.0 : 1.0), cast_ = bare > 0.01 && direct > 0.01 ? mix(1.0, shadow(face_ - vec2(0.0, 0.5), sunAt), bare * direct) : 1.0;
    float corner = max(smoothstep(0.58, 0.92, textureLod(uMask, (face_ - vec2(0.0, 1.5)) / uSize, 2.6).r), smoothstep(0.55, 0.90, textureLod(uMask, (face_ - vec2(0.0, 3.0)) / uSize, 3.8).r)), shut = 1.0 - 0.42 * corner * bare;
    vec3 tone = (sky * (0.66 + 0.34 * sun) * mix(vec3(0.54, 0.60, 0.72), vec3(1.05, 1.03, 0.99), cast_) * seen5 + (vec3(0.085, 0.11, 0.19) * seen5 + (vec3(0.33, 0.42, 0.62) + vec3(0.28, 0.10, 0.07) * dusk) * exp(-up_ * 0.10 - max(0.0, p.y - ground) * 0.030) * sun * mix(0.6, 1.0, cast_)) * (1.0 - uDay) + lamp) * shut * mix(vec3(1.0), vec3(0.80, 0.90, 0.92), smoothstep(0.0, 40.0, over_) * (0.8 - 0.55 * loose));
    vec3 body = mix(base, vec3(dot(base, vec3(0.3, 0.55, 0.15))), 0.06) * 1.20 * (1.0 + lit * 0.42) * (1.0 - 0.38 * deep) * (0.97 + 0.06 * noise(P * 0.9));
    float dune = smoothstep(1.2, 1.4, base.r / max(base.b, 0.01)) * smoothstep(0.76, 0.80, base.g / max(base.r, 0.01)) * smoothstep(0.34, 0.40, dot(base, vec3(0.35, 0.5, 0.15))) * step(0.0, under) * (1.0 - glass); loose = max(loose, dune);      // sand that rests, as round a gallery, has grains too
    // loose grains are small lit pebbles near the face of the pile
    float show = loose * smoothstep(2.6, 5.0, uZoom) * (1.0 - smoothstep(0.86, 0.995, inside) * (1.0 - dune * 0.85));
    float brown = smoothstep(1.15, 1.45, base.r / max(base.b, 0.01)) * (1.0 - smoothstep(0.40, 0.54, dot(base, vec3(0.35, 0.5, 0.15)))), earth = brown * max(loose, step(0.0, under)) * (1.0 - smoothstep(0.36, 0.52, dot(base, vec3(0.35, 0.5, 0.15))));
    float wood = brown * (1.0 - loose) * (1.0 - step(0.0, under));
    vec4 tile = textureLod(uTile, P / 128.0, max(0.0, log2(16.0 / uZoom))); float near_ = smoothstep(2.0, 5.0, uZoom); if (uZoom > 13.0 && earth > 0.01 && textureLod(uTile, P / 128.0, 5.0).g > 0.004) tile.gb = stones(P);
    // finer relief of the same rock, and finer fibres of the same wood, come up when one is near
    float fine1 = smoothstep(12.0, 30.0, uZoom), fine2 = smoothstep(50.0, 120.0, uZoom), chips = 0.0; vec2 chipped = vec2(0.0);
    if (fine1 > 0.0) { float lod1 = max(0.0, log2(85.0 / uZoom)), lod2 = max(0.0, log2(430.0 / uZoom)); vec2 p1 = P * 5.3 + vec2(11.3, 7.1), p2 = mat2(0.8, 0.6, -0.6, 0.8) * P * 27.0; float a1 = textureLod(uTile, p1 / 128.0, lod1).a; chips = (a1 - 0.49) * 0.8 * fine1; chipped = (vec2(textureLod(uTile, (p1 + vec2(0.3, 0.0)) / 128.0, lod1).a, textureLod(uTile, (p1 + vec2(0.0, 0.3)) / 128.0, lod1).a) - a1) * fine1; if (fine2 > 0.0) chips += (textureLod(uTile, p2 / 128.0, lod2).a - 0.49) * 0.7 * fine2; }
    body *= 1.0 + earth * ((tile.r - 0.5) * 1.5 * mix(0.6, 1.0, near_) + (fbm(P * 0.13) - 0.5) * 0.4) + wood * (1.0 - glass) * ((noise(vec2(P.x * 2.1 + noise(P * 0.3) * 1.6, P.y * 0.24)) - 0.5) * 0.42 + (noise(vec2(P.x * 5.0, P.y * 0.7)) - 0.5) * 0.18 + (noise(vec2(P.x * 19.0, P.y * 1.7)) - 0.5) * 0.22 * fine1 + (noise(vec2(P.x * 61.0, P.y * 5.0)) - 0.5) * 0.20 * fine2);
    if (earth > 0.01 && under > -1.0) {      // humus above, then veined soil with stones, clay in bands far down
      float d = under + (noise(P * vec2(0.09, 0.2)) - 0.5) * 9.0, humus = 1.0 - smoothstep(2.0, 9.0, d), clay = smoothstep(20.0, 34.0, d);
      vec3 rich = body * mix(vec3(1.22, 1.14, 1.06), vec3(1.05, 0.98, 0.92), humus); rich = mix(rich, dot(body, vec3(0.34)) * vec3(1.85, 1.08, 0.74), clay * 0.55) * (1.0 + clay * 0.16 * sin((P.y + noise(P * vec2(0.05, 0.1)) * 9.0) * 0.9));
      rich = mix(rich, mix(vec3(0.42, 0.37, 0.32), vec3(0.58, 0.49, 0.39), noise(P * 0.2)) * tile.b * 1.6, tile.g * near_ * 0.9);
      float x = P.x + (noise(P * vec2(0.16, 0.30)) - 0.5) * 7.0 + sin(P.y * 0.8) * 0.3, id = floor(x / 3.6), h = hash(vec2(id, 21.0)), len = 4.0 + 17.0 * hash(vec2(id, 5.0)), v = under / len;
      if (h > 0.35 && v > 0.0 && v < 1.0) { float w = 0.20 * (1.0 - v) + 0.03; rich = mix(rich, vec3(0.50, 0.38, 0.25), (1.0 - smoothstep(w, w + aa + 0.06, abs(fract(x / 3.6) * 3.6 - 1.8))) * near_ * 0.55 * (1.0 - v)); }
      body = mix(body, rich, earth * smoothstep(-1.0, 1.0, under));
    }
    show *= 1.0 - earth * 0.72;
    // stone: its own colour cell by cell, small pits, crisp grain and light on the edges of its relief
    float rock = (1.0 - loose) * (1.0 - glass) * (1.0 - brown) * smoothstep(1.6, 4.0, uZoom) * mix(smoothstep(0.42, 0.68, inside), 0.35 + 0.65 * smoothstep(0.08, 0.35, inside), rough) * (1.0 - smoothstep(0.70, 0.82, dot(base, vec3(0.35, 0.5, 0.15)))); if (made7 > 0) rock = 0.0; vec4 here = texelFetch(uPix, clamp(ivec2(p), ivec2(0), ivec2(uSize) - 1), 0); if ((int(here.a * 255.0 + 0.5) & 31) == 2) rock = 0.0;
    if (rock > 0.01) {
      vec3 own_ = near2, crisp = mix(own_, far, 0.12) * (1.0 + lit * 0.62) * (1.0 - 0.38 * deep); crisp += vec3(0.085, 0.075, 0.072) * (1.0 - smoothstep(0.16, 0.42, dot(crisp, vec3(0.35, 0.5, 0.15))));
      body = mix(body, crisp * (1.0 + (tile.a - 0.5) * 1.0 + chips * 0.8 + (fbm(P * 0.085) - 0.5) * 1.1), rock);
    }
    if (made7 > 0) {      // what hands have laid: its joints, and moss where its colour has gone green
      float moss7 = smoothstep(0.015, 0.09, near2.g - near2.r), grown = moss7 * smoothstep(0.30, 0.62, 0.30 * moss7 + noise(P * 0.9) * 0.42 + noise(P * 2.9) * 0.24 + noise(P * 8.0) * 0.14); grown = smoothstep(0.35, 0.65, grown); vec3 face7 = wrought(made7, p, mix(near2, vec3(dot(near2, vec3(0.34))), moss7 * 0.7), aa);
      body = mix(face7, mix(vec3(0.13, 0.20, 0.07), vec3(0.32, 0.43, 0.15), noise(P * 2.3)) * (0.7 + 0.6 * noise(P * 6.0)), grown);
      if (made7 == 1 && uZoom > 3.0) {      // the end of a board: pale fresh wood with its rings, dark cracks that run in
        float l = textureLod(uMask, (p - vec2(1.0, 0.0)) / uSize, 0.0).r, r = textureLod(uMask, (p + vec2(1.0, 0.0)) / uSize, 0.0).r, end = 1.0 - smoothstep(0.25, 0.9, min(l, r)), teeth = noise(vec2(P.x * 0.8, P.y * 6.5 + 3.0));
        body = mix(body, mix(near2 * 1.55, near2 * 0.45, smoothstep(0.55, 0.66, teeth)), end * 0.85 * (1.0 - grown));
      }
      body *= (1.0 + lit * 0.5) * (1.0 - 0.38 * deep); earth = 0.0;
    }
    // Normal and roughness of the place: the relief of its material on the slope of its edge.
    vec2 slope_ = vec2(textureLod(uMask, uv + e, 1.3).r - textureLod(uMask, uv - e, 1.3).r, textureLod(uMask, uv + u, 1.3).r - textureLod(uMask, uv - u, 1.3).r), bump = vec2(0.0); float metal = (1.0 - smoothstep(0.02, 0.06, raw_)) * (1.0 - glass) * (1.0 - brown), pit = 0.0;
    if (near_ > 0.01 && (rock > 0.01 || earth > 0.01)) { float lod_ = max(0.0, log2(16.0 / uZoom)); vec2 a4 = textureLod(uTile, (P + vec2(0.30, 0.0)) / 128.0, lod_).ra, b4 = textureLod(uTile, (P + vec2(0.0, 0.30)) / 128.0, lod_).ra, low4 = textureLod(uTile, P / 128.0, lod_ + 3.6).ra, w4 = vec2(earth * 1.5, rock * 2.4);
      bump = vec2(dot(a4 - tile.ra, w4), dot(b4 - tile.ra, w4)) * near_ + chipped * rock * 1.1; pit = clamp(dot(low4 - tile.ra, w4), 0.0, 1.0); }
    vec2 mound = rock > 0.01 ? (vec2(noise(P * 0.13 + vec2(0.09, 0.0)), noise(P * 0.13 + vec2(0.0, 0.09))) - noise(P * 0.13)) * 7.0 * rock : vec2(0.0); bump = bump * mix(1.9, 1.15, rock) + mound; vec3 nrm = normalize(vec3(slope_ * -0.9 - bump, 1.0)), flatN = normalize(vec3(-bump, 1.0)), sunL = normalize(vec3(sunAt, 0.80));
    float raspy = clamp(mix(mix(0.62, 0.92, max(earth, loose)), 0.30, metal) + (noise(P * 2.3) - 0.5) * 0.24 + (0.5 - tile.a) * 0.30 * rock, 0.16, 1.0); raspy = mix(raspy, raspy * 0.42, uWet * (1.0 - smoothstep(0.5, 4.0, under)) * step(uIndoor, 0.5));
    body *= mix(1.0, clamp(dot(flatN, sunL) / sunL.z, 0.35, 1.75), 0.75 * (0.35 + 0.65 * uDay)) * (1.0 - 0.55 * pit);
    // crumbs of soil and grains of sand, in four sizes: each comes up when it is some points wide, over the larger ones
    float mealy = max(earth, loose * (1.0 - glass)), snowy = smoothstep(0.62, 0.80, dot(base, vec3(0.35, 0.5, 0.15))) * loose;
    if (mealy > 0.01 && uZoom > 2.2) {
      float pale5 = 1.0 - 0.78 * snowy, sandy = loose * (1.0 - earth) * (1.0 - snowy), sum5 = 0.0; sum5 += crumbs(crumb((bent + uFrom + (noise(P * 4.1) - 0.5) * 0.25) * 1.05 + 5.0), sunAt, 0.12) * smoothstep(2.2, 6.0, uZoom) * 0.42 * (1.0 - sandy);
      if (uZoom > 5.0) sum5 += crumbs(grain, sunAt, 0.24 + 0.26 * sandy) * smoothstep(5.0, 14.0, uZoom) * (0.62 + 0.25 * sandy);
      if (uZoom > 19.0) sum5 += crumbs(crumb((P + (noise(P * 9.0) - 0.5) * 0.05) * 10.7 + 3.0), sunAt, 0.42) * smoothstep(19.0, 48.0, uZoom) * (0.62 - 0.30 * sandy);
      if (uZoom > 64.0) sum5 += crumbs(crumb(P * 37.0), sunAt, 0.42) * smoothstep(64.0, 170.0, uZoom) * (0.50 - 0.28 * sandy);
      body *= clamp(1.0 + sum5 * pale5 * mealy, 0.30, 1.9);
      // sand is quartz, some feldspar and a little mica; snow and salt glitter
      float of5 = fract(grain.w * 57.0), seen5_ = smoothstep(5.0, 14.0, uZoom); body *= mix(vec3(1.0), mix(vec3(1.07, 0.99, 0.90), vec3(0.95, 1.01, 1.09), of5) * (of5 > 0.955 ? 0.55 : 1.02), sandy * seen5_);
      body += step(0.955, fract(grain.w * 31.0)) * (0.10 * sandy + 0.13 * snowy) * seen5_;
      if (earth > 0.01 && uZoom > 26.0) {      // threads of fungus go from crumb to crumb
        float th = noise(P * 0.83 + 40.0) * 0.8 + noise(P * 3.1) * 0.2, line5 = 1.0 - smoothstep(0.004, 0.006 + 0.35 * aa * 0.2, abs(th - 0.5)); body = mix(body, vec3(0.60, 0.54, 0.45) * (0.5 + body), line5 * smoothstep(26.0, 60.0, uZoom) * earth * smoothstep(0.42, 0.62, noise(P * 0.31 + 9.0)) * 0.55);
      }
    }
    // gravel is pebbles that overlap
    float best = -1.0, rim = 0.0, pebbly = 0.0; vec3 stone = body;
    if (show > 0.01) for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) {
      vec2 k = floor(p) + vec2(i, j); vec4 t = texelFetch(uPix, clamp(ivec2(k), ivec2(0), ivec2(uSize) - 1), 0);
      if (int(t.a * 255.0 + 0.5) != 37) continue; pebbly += 0.2;
      vec2 K = k + uFrom, h = hash2(K), q = p - k - 0.5 - (h - 0.5) * 0.7; float r = 0.30 + 0.26 * hash(K + 6.1) + 0.42 * smoothstep(0.80, 1.0, hash(K + 3.7)), a = h.x * 6.28; vec2 n = q / r;
      q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y *= 1.05 + 0.6 * h.y; float d = length(q) / r * (0.90 + 0.20 * noise(P * 2.7 + h.x * 9.0)); rim = max(rim, 1.0 - smoothstep(1.0 - aa * 1.6, 1.0, d));
      if (d < 1.0 && h.y > best) { best = h.y; stone = t.rgb * (0.76 + 0.40 * h.x - 0.18 * n.x - 0.31 * n.y) * (1.0 + chips * 0.8) + vec3(1.0, 0.97, 0.88) * pow(max(0.0, 1.0 - length(n + vec2(0.32, 0.40)) * 1.9), 2.0) * 0.30; }
    }
    pebbly = min(1.0, pebbly) * show; body = mix(mix(body, body * 0.55, pebbly), stone * (1.0 - 0.3 * deep), rim * show);
    cover = max(cover * (1.0 - pebbly * (1.0 - rim) * (1.0 - smoothstep(0.45, 0.8, solid))), rim * show);
    // where land and water, crowns and ground meet: a wet dark rim, light nets on a shallow bed, soft shade
    if (uIndoor < 0.5 && under < 9.0) {
      float damp = textureLod(uMask, uv - vec2(0.0, 1.0) / uSize, 2.4).a * (1.0 - smoothstep(0.0, 1.5, over_)), top_ = 1.0 - smoothstep(0.0, 5.0, under);
      body *= 1.0 - 0.42 * smoothstep(0.02, 0.35, damp);
      if (over_ > 0.5) body += body * vec3(0.8, 1.0, 0.85) * caustic(P * 1.3 + noise(P * 0.05) * 9.0, uTime) * 1.3 * top_ * uDay * smoothstep(0.5, 3.0, over_) * (1.0 - smoothstep(8.0, 60.0, over_));
      body *= 1.0 - 0.34 * clamp(textureLod(uMask, uv - vec2(0.0, 7.0) / uSize, 3.0).b * 1.3 + textureLod(uMask, uv - vec2(0.0, 20.0) / uSize, 4.2).b * 0.8, 0.0, 1.0) * top_ * uDay;
    }
    if (uReef > 0.5) tone = mix(tone, mix(0.42, 1.0, uDay) * mix(vec3(0.70, 0.84, 0.98), vec3(1.04), cast_) * mix(1.0, seen5, 0.55) * 1.12 * mix(vec3(1.0), vec3(0.40, 0.46, 0.58), uDark * smoothstep(0.2, 0.9, p.y / uSize.y)) + lamp, 0.8);      // light comes from all the water around
    vec3 lit3 = body * max(tone, vec3(0.355, 0.355, 0.375) * (0.62 + 0.38 * uDay));
    lit3 = mix(lit3, lit3 * 0.80 + sky * (0.55 * clamp(lit, 0.0, 1.0) + 0.10 * tile.g) * (0.35 + 0.65 * uDay), uWet * (1.0 - glass) * (1.0 - smoothstep(0.5, 4.0, under)));      // rain leaves a dark shine
    if (glass > 0.01) {
      float sheen = pow(0.5 + 0.5 * sin((P.x * 0.7 + P.y) * 0.16), 12.0) * 0.10 + clamp(lit, 0.0, 1.0) * 0.2 + 0.10;
      lit3 = mix(lit3, mix(c, vec3(0.86, 0.95, 0.95) * sky, 0.16) + sheen * sky, glass * (1.0 - smoothstep(0.35, 0.70, textureLod(uMask, uv, 4.0).r)));      // a crystal deep in the rock has no sky behind it
    }
    if (glass < 0.99) {
      float sunny = direct * cast_ * (0.35 + 0.65 * sun) * bare, edge_ = 1.0 - nrm.z; vec2 out3 = -slope_ / max(length(slope_), 0.001);
      vec3 gleam = mix(vec3(1.0, 0.96, 0.86), base * 1.6, metal * 0.7) * shine(nrm, sunL, raspy, mix(0.045, 0.62, metal)) * sunny * (1.0 - 0.7 * show);
      gleam += mix(sky * vec3(0.55, 0.68, 0.85), vec3(1.0, 0.90, 0.70), max(dot(out3, normalize(sunAt)), 0.0) * direct) * pow(edge_, 2.0) * smoothstep(-0.35, 0.8, dot(out3, normalize(sunAt))) * mix(0.45, 1.0, cast_) * 1.5 * bare * (0.30 + 0.70 * uDay);      // Fresnel: the rim catches the light
      if (lamp.r + lamp.g + lamp.b > 0.03) {      // a fire lights the side of the relief that looks at it
        vec2 k = vec2(5.0, 0.0); const vec3 one3 = vec3(1.0); vec2 g3 = vec2(dot(textureLod(uLight, (p + k.xy) / uSize, 0.0).gba - textureLod(uLight, (p - k.xy) / uSize, 0.0).gba, one3), dot(textureLod(uLight, (p + k.yx) / uSize, 0.0).gba - textureLod(uLight, (p - k.yx) / uSize, 0.0).gba, one3));
        vec3 fireL = normalize(vec3(g3 * 3.5, 0.55)); lit3 += body * lamp * (clamp(dot(nrm, fireL) / fireL.z, 0.2, 2.2) - 1.0) * 0.55; gleam += lamp * shine(nrm, fireL, raspy, mix(0.05, 0.62, metal)) * 0.8;
      }
      float pale = smoothstep(0.62, 0.80, dot(base, vec3(0.35, 0.5, 0.15))) * (1.0 - loose * 0.5) * bare; lit3 += pale * vec3(0.10, 0.17, 0.26) * exp(-up_ * 0.45) * (0.35 + 0.65 * cast_) * uDay * (1.0 - metal);      // snow, salt and marble: light goes in and comes out blue
      lit3 += gleam;
    } else lit3 += pow(1.0 - nrm.z, 2.0) * sky * 0.9;
    if (uReef > 0.5 && p.y > uLevel) { float gone = smoothstep(0.0, max(120.0, uSize.y - uLevel), p.y - uLevel); lit3 = mix(lit3, vec3(0.10, 0.36, 0.62) * mix(0.4, 1.0, uDay), 0.05 + 0.20 * gone); }
    c = mix(c, lit3, cover);
  }

  // Spots of sun on the ground: what the gaps of a crown let through, wandering a little with its leaves.
  if (solid > 0.35 && under < 7.0 && under > -2.0 && direct > 0.05) {
    float roof8 = 0.0; vec2 to8 = sunAt / -sunAt.y; for (int k = 1; k <= uGo * 7; k++) { vec2 q = p + to8 * float(k * k) * 1.35; if (q.y < 0.0) break; roof8 = max(roof8, smoothstep(0.15, 0.60, textureLod(uMask, q / uSize, 2.5).b)); }
    if (roof8 > 0.01) { vec2 g8 = vec2(P.x * 0.42 + sin(uTime * 0.8 + P.x * 0.08) * (0.10 + 0.05 * abs(uWind)), P.y * 0.75); float spot8 = smoothstep(0.54, 0.66, noise(g8) * 0.68 + noise(g8 * 2.3 + 9.0) * 0.32); c *= mix(vec3(1.0), mix(vec3(0.70, 0.75, 0.86), vec3(1.42, 1.32, 1.08), spot8), roof8 * direct * smoothstep(7.0, 1.5, under)); }
  }
  // trunks and branches
  float woodShade = texelFetch(uTubes, ivec2(gl_FragCoord.xy), 0).w == 0u ? 1.0 : mix(1.0, 0.50 + 0.55 * through(p, sunAt), direct); vec4 wood_ = bark(p, sunAt, (sky + vec3(0.30, 0.33, 0.40) * (1.0 - uDay)) * (0.62 + 0.38 * sun) * mix(vec3(0.86, 0.94, 1.08), vec3(1.0), clamp(woodShade, 0.0, 1.0)) * woodShade, lamp); if (wood_.a > 0.0) wood_.a *= (1.0 - smoothstep(0.62, 1.0, soft(uMask, uv, 1.3).r + (noise(P * 1.7) - 0.5) * 0.35)) * (1.0 - smoothstep(1.2, 2.8, under + (noise(P * 1.1) - 0.5) * 1.2) * smoothstep(0.40, 0.62, soft(uMask, uv, 2.6).r));      // the foot goes into the soil without an edge, and stays out of the galleries under it
  if (wood_.a > 0.0) c = mix(c, wood_.rgb * mix(vec3(1.0), vec3(0.45, 0.75, 0.85), smoothstep(0.0, 24.0, cubic(uDepth, p).r * 255.0)), wood_.a);

  // leaves: many small lit ones over the cells of a crown
  vec2 free = p; for (int k = 0; k < uPushes * uGo; k++) {      // things in a crown push its leaves apart, and their weight pulls the bough down
    vec4 b = uPush[k]; vec2 d = p - b.xy; float R = b.z * 2.0 + 3.0, L = length(d); p.y -= b.w * 1.4 * exp(-d.x * d.x / (R * R)); if (L < R && L > 0.01) p = b.xy + d / L * max(L * 0.35, L - b.z * (0.35 + 0.5 * b.w) * (1.0 - L / R));
  }
  uv = p / uSize;
  float leafy = soft(uMask, uv, 1.6).b, flood8 = leafy > 0.003 ? smoothstep(0.05, 0.24, soft(uMask, uv, 5.0).a) : 0.0;      // a crown under water
  if (flood8 > 0.0) { float give8 = flood8 * smoothstep(0.0, 0.5, leafy); p += vec2(sin(uTime * 0.75 + P.y * 0.11 + P.x * 0.035) * 1.25, sin(uTime * 0.55 + P.x * 0.13) * 0.45) * give8; uv = p / uSize; }      // it follows the slow swell
  if (leafy > 0.003) { p.x -= (1.0 - flood8) * (sin(uTime * 1.2 + P.x * 0.09 + P.y * 0.05) * 0.5 + clamp((air.b * 255.0 - 128.0) / 16.0 + uWind * 0.5, -3.0, 3.0) * 0.2) * 0.45; uv = p / uSize; }
  if (leafy > 0.003) {
    float wind = clamp((air.b * 255.0 - 128.0) / 16.0, -3.0, 3.0) + uWind * 0.3, dir = uWind < 0.0 ? -1.0 : 1.0, gust = pow(max(0.0, sin(P.x * 0.045 - dir * uTime * 0.7)), 5.0) * (0.55 + 0.45 * sin(P.x * 0.013 + uTime * 0.11)) * min(2.6, 0.5 + abs(uWind) * 1.6); wind = clamp(wind + dir * gust * 1.3 + (noise(vec2(P.x * 0.055 - dir * uTime * 0.9, P.y * 0.045 + uTime * 0.12)) - 0.5) * min(2.4, 0.7 + abs(uWind) * 1.2), -4.0, 4.0);      // the same wave as in ambient.js
    vec2 off = sunAt * 3.0 / uSize;
    float inside = soft(uMask, uv, 3.0).b, lit = textureLod(uMask, uv - off, 2.4).b - textureLod(uMask, uv + off, 2.4).b, bulk = textureLod(uMask, uv - off * 2.4, 3.6).b - textureLod(uMask, uv + off * 2.4, 3.6).b;
    lit = lit * 0.75 + bulk * 0.6; float edge = 1.0 - smoothstep(0.45, 0.92, inside), veins = smoothstep(7.0, 18.0, uZoom);
vec2 at4 = p - 0.5, fr = fract(at4); vec3 hang = vec3(0.0); for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec3 v = texelFetch(uForm, clamp(ivec2(floor(at4)) + o, ivec2(0), ivec2(uSize) - 1), 0).gba; if (v.y > 0.0) hang += vec3(v.xy, 1.0) * (o.x == 1 ? fr.x : 1.0 - fr.x) * (o.y == 1 ? fr.y : 1.0 - fr.y); } bool fir = hang.z > 0.01; if (fir) hang /= hang.z; float layer = 1.0, cut = 0.0, way = (hang.x * 255.0 - 128.0) / 80.0;      // boughs of a conifer: they hang outwards in layers
    if (fir) { float dx = way * hang.y * 255.0, row = (P.y - abs(dx) * 0.52 + dx * dx * 0.006) / 4.8 + (dx > 0.0 ? 0.45 : 0.0) + (noise(P * vec2(0.25, 0.12)) - 0.5) * 0.9, f = fract(row); layer = mix(1.45, 0.42, smoothstep(0.0, 1.0, f)) * (0.86 + 0.28 * hash(vec2(floor(row), sign(dx)))); cut = smoothstep(0.0, 0.10, abs(way) - (1.02 - 0.34 * f)); }
    float best = -9.0, cover = 0.0, bells = 0.0, fans = 0.0, stout = 0.0, crusts = 0.0, crust10 = 0.0, n = 0.0, over5 = -9.0, dim5 = 0.0, second = -9.0, whole5 = 1.0; vec2 seat5 = P; vec3 under5 = vec3(0.0), leaf = vec3(0.0), sum = vec3(0.0); vec4 top5 = vec4(0.0); vec3 own5_ = vec3(0.0);      // top5: place on the leaf that is seen, half its width there, its form
    vec3 wet = mix(vec3(1.0), vec3(0.55, 0.85, 0.92), smoothstep(0.0, 30.0, cubic(uDepth, p).r * 255.0) * 0.7);
    ivec2 last = ivec2(uSize) - 1; vec2 first = floor(p - 0.5) - 1.0;      // 4 x 4 cells are all that can reach this point
    for (int j = 0; j < uGo * 4; j++) for (int i = 0; i < uGo * 4; i++) {
      vec2 k = first + vec2(i, j), mid = p - k - 0.5; if (dot(mid, mid) > 4.4) continue; ivec2 at6 = clamp(ivec2(k), ivec2(0), last); vec4 t = texelFetch(uPix, at6, 0);
      int v = int(t.a * 255.0 + 0.5); if (v >> 5 != 5) continue;
      sum += t.rgb; n += 1.0; vec4 kin = texelFetch(uForm, at6, 0); int form = int(kin.r * 255.0 + 0.5); float unfold = 1.0; if (kin.a > 0.982 && kin.a < 0.988) continue; if (kin.a < 0.998 && kin.a > 0.002) { float age = mod(uTime * 8.0 - kin.a * 255.0 + 1.0, 250.0); unfold = age > 200.0 ? 0.0 : clamp(age / 20.8, 0.0, 1.0); unfold = unfold * unfold * (3.0 - 2.0 * unfold); if (unfold < 0.03) continue; }      /* the moment of its birth: it opens from nothing */
      if (form == 7 || form == 9) { stout += 1.0; continue; }
      if (form > 9) { crusts += 1.0; if (form == 10) crust10 += 1.0; continue; }
      // Two leaves for each cell at every nearness: one before, one behind it in the shade of the others.
      for (int m = 0; m < uGo * 2; m++) {
        vec2 K = k + uFrom, h = hash2(K + float(m) * 31.7); vec2 at = k + 0.5 + (h - 0.5) * 1.15; at.x += sin(uTime * 2.3 + h.x * 40.0) * 0.06; vec2 off5 = p - at; float back = float(m); if (dot(off5, off5) > 2.1 || cover > 0.999 && h.y - back * 0.8 <= second) continue;      /* two whole leaves before it: it is not seen */
        float a = fir ? (way > 0.0 ? 0.55 : 2.6) + (h.x - 0.5) * 0.9 : (h.x - 0.5) * 2.4 + (h.y > 0.5 ? 0.6 : 2.5), r = (0.86 + 0.40 * h.y) * unfold; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * off5 / r;
        if (form == 4) { fans += 0.5;      // feathers in fans: those of a block of cells spread from one twig, and droop
          vec2 g3 = floor(K / 3.0), root = (g3 + 0.5) * 3.0 + (hash2(g3 + 7.0) - 0.5) * 1.6 + vec2(0.0, -0.8), d3 = K + 0.5 - root; a = atan(d3.y + 0.35, d3.x + 0.001) + (h.x - 0.5) * 0.7; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * off5 / (r * 1.12);
        }
        if (form == 8) { bells += 0.5; r = 0.40 + 0.16 * h.y; q = (off5 - (hash2(floor(K / 2.5)) - 0.5) * 0.5) / r; q.y -= 0.1; a = 0.0; if (dot(q, q) > 1.7) continue; }
        if (q.x >= 1.0 || q.x <= -1.35) continue; float x2 = max(0.0, 1.0 - q.x * q.x), y = abs(q.y), tilt = 1.0 - 0.28 * q.x;
        if (form == 8) { x2 = 1.0; y = length(q * vec2(1.0 + 0.35 * max(0.0, -q.y), 0.86)); }
        float half_ = form == 8 ? 0.80 + 0.13 * cos(atan(q.y, q.x) * 5.0 + h.x * 6.0) : form == 4 ? 0.34 * sqrt(x2) * (1.0 - 0.35 * q.x) : form == 0 ? 0.50 * x2 * tilt : form == 2 ? 0.21 * x2 * tilt : form == 3 ? 0.60 * x2 * (0.70 + 0.36 * cos(q.x * 10.5)) : form == 5 ? 0.66 * sqrt(x2) * tilt : form == 6 ? 0.15 * sqrt(x2) : 0.46 * sqrt(x2) * tilt, d = y - half_, order = h.y - back * 0.8;
        if (form == 1) d = max(d, (abs(fract(q.x * 3.5 - y * 2.6) - 0.5) - 0.17) * 0.30); if (form == 4) d = max(d, (abs(fract(q.x * 5.0 - y * 3.4) - 0.5) - mix(0.44, 0.27, smoothstep(4.0, 22.0, uZoom)) * (1.0 - y / max(half_, 0.01) * 0.45)) * 0.18); if (form == 1 || form == 4) d = min(d, y - 0.035);
        if (form != 8 && q.x < -0.8) d = min(d, y - 0.035);      // the stalk of the leaf
        cover = max(cover, 1.0 - smoothstep(-aa * 0.8, aa * 0.5, d));
        if (d >= 0.0) { if (d < 0.24 && order > over5) { over5 = order; dim5 = 1.0 - d / 0.24; } }      // the leaf above throws a soft shade beside it
        else if (order > second) {
          vec2 up = vec2(-sin(a), cos(a)) * (q.y > 0.0 ? 1.0 : -1.0); float rib = 1.0 - smoothstep(0.0, 0.035 + aa * 0.5, y), li = dot(off5, sunAt) * 0.30 + dot(up, sunAt) * 0.15 * smoothstep(0.0, 0.10, y);
          float brim = smoothstep(-0.09, 0.0, d); vec3 blade;
          blade = t.rgb * ((0.74 + 0.24 * hash(K + 5.0 + back) + 0.12 * smoothstep(0.2, 1.1, order) + li) * (1.0 - 0.34 * back) + (rib * 0.17 - brim * 0.08) * veins);
          if (form == 8) blade = t.rgb * (0.84 + 0.42 * hash(K + 5.0 + back) + li * 0.8 - 0.42 * smoothstep(0.42, 0.10, length(q - vec2(0.05, 0.16))) + 0.16 * smoothstep(0.45, 0.8, y));      // a bell with a dark throat and a pale rim
          if (form == 1) blade *= 1.45;
          blade += t.rgb * vec3(1.0, 1.0, 0.42) * edge * uDay * (1.0 - 0.6 * back) * (0.05 + 0.15 * smoothstep(0.0, 0.8, dot(off5, sunAt)) - rib * 0.12 * veins);      // light through the leaves of the rim
          if (order > best) { second = best; under5 = leaf; best = order; leaf = blade; whole5 = clamp(-d * r * uZoom + 0.3, 0.0, 1.0); seat5 = at + uFrom; top5 = vec4(q, max(half_, 0.02), float(form)); own5_ = t.rgb; } else { second = order; under5 = blade; }
        }
      }
    }
    if (over5 > best) leaf *= 1.0 - 0.42 * dim5 * dim5;
    int form5 = int(top5.w + 0.5); if (best > -8.0 && (form5 == 0 || form5 == 2 || form5 == 3 || form5 == 5) && uZoom > 7.0) {
      // The blade from near: side veins that run forward to the rim, the skin swells between them, and a fine net joins them.
      float y5 = abs(top5.y), s5 = (top5.x - y5 * 0.85 - y5 * y5 * 0.5) * 5.0, w5 = fract(s5) - 0.5, v5 = (1.0 - smoothstep(0.015, 0.05 + aa * 1.2, abs(w5))) * (1.0 - smoothstep(top5.z * 0.65, top5.z, y5));
      leaf += own5_ * (v5 * 0.11 - w5 * 0.16 * smoothstep(0.05, 0.2, abs(w5)) * smoothstep(0.0, 0.12, y5)) * veins;
      if (uZoom > 24.0) { float net5 = cracks(top5.xy * vec2(17.0, 19.0) + best * 40.0); leaf += own5_ * ((1.0 - smoothstep(0.02, 0.16, net5)) * 0.10 - 0.03) * smoothstep(26.0, 80.0, uZoom); if (uZoom > 80.0) leaf += own5_ * ((1.0 - smoothstep(0.02, 0.22, cracks(top5.xy * 83.0))) * 0.10 - 0.03) * smoothstep(80.0, 180.0, uZoom); }
    }
    if (second > -8.0) leaf = mix(under5, leaf, whole5);      // no steps where one leaf ends upon another
    float clump = noise(P * 0.21 + 3.0) * 0.6 + noise(P * 0.45) * 0.4, mass = smoothstep(0.62, 0.95, cubic(uMask, p).b + (noise(P * 1.9 + 8.0) - 0.5) * 0.30);      // only well inside, where no sky shows between the leaves
    vec3 glow_ = wet * (1.06 + lit * 0.95 - inside * 0.34 + (clump - 0.5) * 0.65) * (sky * (0.62 + 0.38 * sun) + lamp);
    if (stout < 0.5) {      // a crown is made of round clumps: each is lit on the side of the sun and dark where it meets the next. A leaf belongs whole to one of them
      vec2 g5 = seat5 / 8.5 + vec2(noise(seat5 * 0.12), noise(seat5 * 0.12 + 7.0)) * 0.8, b5 = floor(g5), to5 = vec2(0.0); float d5 = 9.0, e5 = 9.0;
      for (int j = -1; j < uGo * 2; j++) for (int i = -1; i < uGo * 2; i++) { vec2 k5 = b5 + vec2(i, j), v5 = k5 + 0.25 + hash2(k5) * 0.5 - g5; float l5 = dot(v5, v5); if (l5 < d5) { e5 = d5; d5 = l5; to5 = -v5; } else e5 = min(e5, l5); }
      float round5 = sqrt(e5) - sqrt(d5); vec3 ball5 = normalize(vec3(to5 * 1.55, sqrt(max(0.06, 1.0 - dot(to5, to5) * 2.0)))), sun5 = normalize(vec3(sunAt.x, sunAt.y - 0.35, 0.75)); glow_ *= clamp(0.46 + 0.84 * max(dot(ball5, sun5), -0.2) - 0.40 * (1.0 - smoothstep(0.0, 0.34, round5)), 0.36, 1.36);
    }
    glow_ *= 1.0 + gust * 0.13 * (1.0 - flood8); glow_ *= layer;
    if (flood8 > 0.0) { float net8 = pow(1.0 - abs(sin(P.x * 0.23 + sin(P.y * 0.17 + uTime * 0.8) * 1.6 + uTime * 0.35) * sin(P.y * 0.19 - P.x * 0.07 + uTime * 0.5)), 5.0); glow_ *= mix(vec3(1.0), vec3(0.58, 0.88, 1.02) * (0.86 + 0.75 * net8 * (0.25 + 0.75 * uDay)), flood8); }
    else if (uWet > 0.02 && uIndoor < 0.5 && best > -8.0) {      // rain on the blades: a shine along the rib, and beads that gather and run to the tip
      float bead8 = fract(uTime * 0.16 + hash(floor(seat5) + 3.0)), on8 = step(0.45, hash(floor(seat5) + 9.0)), far8 = length((top5.xy - vec2(mix(-0.5, 0.85, bead8 * bead8), 0.0)) * vec2(1.0, 1.25)), size8 = 0.10 + 0.07 * bead8;
      leaf *= 1.0 - 0.16 * uWet; leaf += own5_ * uWet * (0.55 * smoothstep(0.30, 0.0, abs(top5.y - 0.12)) * smoothstep(-0.6, 0.4, top5.x)) + vec3(0.62, 0.74, 0.80) * uWet * on8 * smoothstep(5.0, 11.0, uZoom) * (1.0 - smoothstep(size8 * 0.6, size8 + aa * 0.4, far8)) * 0.75;
    } cover *= 1.0 - cut; mass *= 1.0 - cut;
    float full3 = dot(sky * (0.62 + 0.38 * sun) + lamp, vec3(0.333)), dim3 = dot(glow_, vec3(0.333)); if (dim3 < full3 * 0.72) glow_ *= mix(full3 * 0.72, max(dim3, full3 * 0.40), 0.35) / max(dim3, 0.01);      // the darkest leaf still has its colour
    glow_ *= mix(vec3(1.0), mix(vec3(0.78, 0.94, 1.24), vec3(1.13, 1.05, 0.76), smoothstep(0.50, 1.15, dim3 / max(full3, 0.01))), 0.35 + 0.65 * uDay);      // light leans to yellow, shade to blue
    // near a fire leaves dry, turn dark and go from holes that grow, with a glowing seam around them
    float hot7 = smoothstep(0.015, 0.30, textureLod(uGlow, uv, 2.8).a), hole7 = noise(P * 1.35 + 5.0) * 0.68 + noise(P * 3.3) * 0.32, eaten7 = hot7 * 1.02 - 0.12, gone7 = smoothstep(hole7 - 0.04, hole7 + 0.02, eaten7), seam7 = hot7 * (1.0 - smoothstep(0.0, 0.075, abs(hole7 - eaten7 - 0.045)));
    cover *= 1.0 - gone7; mass *= 1.0 - gone7; if (hot7 > 0.0) { leaf = mix(leaf, dot(leaf, vec3(0.34)) * mix(vec3(1.45, 1.0, 0.50), vec3(0.32, 0.26, 0.24), smoothstep(0.30, 0.85, hot7)), hot7); sum = mix(sum, dot(sum, vec3(0.34)) * mix(vec3(1.35, 0.95, 0.50), vec3(0.28, 0.24, 0.22), smoothstep(0.30, 0.85, hot7)), hot7); }
    if (n > 0.0) leaf = max(leaf, sum / n * 0.50);
    if (bells > n * 0.5 && n > 0.0) {      // blossom lets the light through: its shade is a deeper tone of its own colour
      vec3 own3 = sum / n; float top3 = max(own3.r, max(own3.g, own3.b)); vec3 deep3 = own3 * mix(vec3(1.0), own3 / max(top3, 0.01), 0.7); float dim = dot(glow_, vec3(0.333)), least = 0.62 * dot(sky * (0.62 + 0.38 * sun) + lamp, vec3(0.333)); if (dim < least) glow_ *= least / max(dim, 0.01); float in9 = cubic(uMask, p).b + (noise(P * 2.3 + 8.0) - 0.5) * 0.46 + (noise(P * 5.1) - 0.5) * 0.16, crisp9 = smoothstep(4.0, 14.0, uZoom), heap9 = mix(mass, smoothstep(0.80 - 0.05 * aa, 0.80 + 0.05 + 0.10 * aa, in9), crisp9), fold9 = smoothstep(0.02, 0.34, cracks(P * 1.7)); c = mix(c, deep3 * mix(0.80, 0.50 + 0.38 * fold9, crisp9) * glow_, heap9); mass = 0.0;      // more blossom behind, with an edge of petals, never a blurred cloud
    }
    if (crusts > 0.0) { mass *= 1.0 - crusts / n; vec4 crust6 = crust_(p, crust10 * 2.0 >= crusts ? 10 : 11, sunAt, sky * (0.62 + 0.38 * sun) + lamp, aa); c = mix(c, crust6.rgb * wet, crust6.a); }
    // Small feathered leaves are loose: between them one sees more leaves, paler, and the sky; never a dark cloud.
    if (fans > n * 0.4 && n > 0.0) { float tuft = noise(P * 2.1 + 4.0) * 0.55 + noise(P * 4.7) * 0.45; mass *= smoothstep(0.20, 0.44, tuft + inside * 0.30 - 0.04); c = mix(c, sum / n * (0.62 + 0.34 * tuft) * glow_, mass * 0.92); }
    else if (n > 0.0) c = mix(c, sum / n * (fir ? 0.75 : 0.46) * glow_, mass);
    if (stout > 0.0) { vec4 body4 = cactus_(p, sum / max(n, 1.0), sunAt, sky * (0.62 + 0.38 * sun) + lamp, aa); c = mix(c, body4.rgb * wet, body4.a); cover = 0.0; }
    // Light goes through a leaf and leaves it yellow green: strongest where few others stand towards the sun.
    float thin = mix(1.0, through(p, sunAt), direct); vec3 own5 = n > 0.0 ? sum / n : vec3(0.0); c *= mix(1.0, 0.86 + 0.20 * thin, mass * step(stout, 0.5));
    vec3 leaf5 = leaf * glow_ * mix(vec3(0.72, 0.80, 0.90), vec3(1.10, 1.08, 1.0), thin) + vec3(0.05, 0.06, 0.02) * max(lit, 0.0) * sky;
    leaf5 += (bells > 0.5 ? own5 * 0.45 : vec3(own5.r * 1.0 + own5.g * 0.16, own5.g * 1.0, own5.b * 0.45)) * thin * direct * (0.06 + 0.16 * (1.0 - smoothstep(0.35, 0.95, inside))) * wet + sky * pow(max(lit, 0.0), 2.0) * 0.10 * thin * direct;
    leaf5 += sky * vec3(1.0, 0.94, 0.66) * edge * smoothstep(0.04, 0.40, lit) * direct * 0.20 * wet;      // the rim of the crown before the light
    float reach5 = clamp(max(sun * 3.0, max(lamp.r, max(lamp.g, lamp.b)) * 4.0), 0.08, 1.0); c = mix(c, c * reach5, mass * (1.0 - cover)); leaf5 *= reach5;      // where no light comes a crown is dark, as the grass
    c = mix(c, leaf5, cover); seam7 *= max(cover, mass); c += vec3(1.55, 0.50, 0.09) * seam7 * (0.75 + 0.35 * noise(vec2(uTime * 3.0, P.x * 0.4))); shines = max(shines, seam7 * 0.8);
  }
  p = free; uv = p / uSize;

  // fire, lava and lamps
  vec4 near4 = textureLod(uGlow, uv + vec2(0.0, 1.6) / uSize, 1.6); float flame = 0.0;
  if (near4.a > 0.01) { float all4 = 0.0; for (int j = -1; j < uGo * 5; j++) for (int i = -1; i <= uGo; i++) { vec4 o = texelFetch(uPix, clamp(ivec2(p) + ivec2(i, j), ivec2(0), ivec2(uSize) - 1), 0); int v = int(o.a * 255.0 + 0.5); if (v >> 5 == 4) { all4 += 1.0; if ((v & 31) == 24) flame += 1.0; } } flame = all4 > 0.0 ? step(0.5, flame / all4) : 0.0; }
  if (flame > 0.5) {      // fire: tongues that lick upwards from the cells, with a bright core
    vec2 q = p + vec2((noise(vec2(P.x * 0.45, P.y * 0.35 + uTime * 4.0)) - 0.5) * 2.0, 0.3); vec4 a = cubic(uGlow, q), b = cubic(uGlow, q + vec2(0.0, 1.5)), d = cubic(uGlow, q + vec2(0.0, 3.2)), s = a + b * 0.75 + d * 0.5;
    float lick = noise(vec2(P.x * 1.15, P.y * 0.5 + uTime * 6.0)) * 0.65 + noise(vec2(P.x * 2.6, P.y * 1.1 + uTime * 9.0)) * 0.35, heat = s.a * (0.35 + 1.2 * lick), body = smoothstep(0.20, 0.20 + 0.16 + aa, heat), core = smoothstep(0.45, 1.15, heat);
    vec3 tone = s.rgb / max(s.a, 0.01) * vec3(1.15, 0.80, 0.70); float alive = smoothstep(0.20, 0.62, tone.r); body *= alive; core *= smoothstep(0.55, 0.95, tone.r); tone = mix(vec3(0.95, 0.24, 0.05), tone, alive);      /* a flame that goes out thins away in red */ tone = mix(tone, vec3(1.10, 0.78, 0.26), core); tone = mix(tone, vec3(1.15, 1.08, 0.84), smoothstep(0.55, 1.0, core)); c = mix(c, tone * (1.10 + 0.50 * core), body * (0.55 + 0.45 * core)); shines = body;
  }
  else if (hot.a > 0.004) { vec3 melt = hot.rgb / hot.a; float red = smoothstep(1.5, 2.2, melt.r / max(melt.g, 0.01)) * smoothstep(0.45, 0.6, melt.r);
    if (red > 0.01) {      // lava: heat rolls slowly from red to yellow, plates of dark crust drift on it, with bright seams between them
      vec2 q = P + vec2(noise(P * 0.13 + uTime * 0.05), noise(P * 0.13 + 7.0 - uTime * 0.04)) * 5.0 + vec2(0.0, uTime * 0.25); float heat = fbm(q * 0.11) * 0.7 + noise(q * 0.33) * 0.3, rim = 1.0 - smoothstep(0.55, 0.98, hot.a / (hot.a + open + solid + what.a));
      vec2 k = floor(q * 0.24), u = fract(q * 0.24); float a = 9.0, b = 9.0; for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) { vec2 e = vec2(i, j), d = e + 0.15 + 0.7 * hash2(k + e) - u; float l = dot(d, d); if (l < a) { b = a; a = l; } else b = min(b, l); }
      float plate = smoothstep(0.05, 0.28, sqrt(b) - sqrt(a) + (noise(q * 1.3) - 0.5) * 0.12) * smoothstep(0.62, 0.42, heat);
      vec3 flow = mix(vec3(0.86, 0.20, 0.04), vec3(1.0, 0.46, 0.08), smoothstep(0.25, 0.52, heat)); flow = mix(flow, vec3(1.0, 0.78, 0.30), smoothstep(0.52, 0.74, heat)); flow *= mix(0.72, 1.12, smoothstep(0.45, 0.95, melt.r));
      flow = mix(flow, vec3(0.20, 0.07, 0.05) * (0.7 + 0.6 * noise(q * 2.1)) + vec3(0.30, 0.05, 0.0) * (1.0 - plate), plate * 0.82); melt = mix(melt, mix(flow, vec3(0.62, 0.13, 0.04), rim * 0.55), red); }
    float melts = smoothstep(0.30 - aa, 0.42 + aa, hot.a / (hot.a + open + solid + what.a)); shines = melts * smoothstep(0.25, 0.60, max(melt.r, max(melt.g, melt.b)));
    c = mix(c, melt * mix(vec3(1.0), vec3(1.12, 0.92, 0.80), shines) * (1.10 + 0.10 * (1.0 - red) * sin(uTime * 3.0 + P.x * 0.3 + P.y * 0.25)), melts); }
  // With a person in it (uTorch) the inside of the earth is black where neither the sky nor a flame reaches.
  // The far land behind a house is out in the light: only matter, and the back wall of a cave, are dark.
  float seen9 = clamp(max(smoothstep(0.04, 0.62, deep_.a), max(hot.a * 3.0, max(lamp.r, max(lamp.g, lamp.b)) * 3.2)), 0.045, 1.0);
  if (uTorch > 0.5) c *= mix(1.0, seen9, clamp(max(max(solid + hot.a + lies9, wall9), max(smoothstep(0.1, 0.6, hollow), smoothstep(3.0, 14.0, under))), 0.0, 1.0));
  // An explosion: fire that cools from white over yellow and red (a black body), torn by noise, then smoke that its own
  // fire lights from within. What shines here is light for the whole picture (glow.js): walls and trees throw shades away from it.
  // Of several only the one that lies nearest is worked out: the noise is the dear part, also for the card to make ready.
  vec4 b9 = vec4(0.0); float l9 = 1.75;
  for (int j = 0; j < 4; j++) { vec4 b = uBoom[j]; if (b.w <= 0.0) continue; float far7 = length(p - b.xy) / (min(3.0 + 3.1 * sqrt(b.w), 50.0) * (0.45 + 0.55 * (1.0 - exp(-b.z * 15.0))) * (1.0 + 0.22 * b.z)); if (far7 < l9 + 0.5 && far7 < 2.6) { l9 = min(far7, 1.75); b9 = b; } }
  if (b9.w > 0.0) {
    float t9 = b9.z, big9 = min(3.0 + 3.1 * sqrt(b9.w), 50.0), wide9 = big9 * (0.45 + 0.55 * (1.0 - exp(-t9 * 15.0))) * (1.0 + 0.22 * t9);
    vec2 d9 = p - b9.xy + vec2(-uWind * t9 * 2.5, t9 * t9 * 2.2 + t9 * 2.0); l9 = length(d9) / wide9;
    vec2 q9 = d9 / wide9 * (1.6 + 0.045 * big9) + b9.xy * 0.13; float n9 = fbm(q9 * 1.5 + 1.3 * fbm(q9 * 1.1 + vec2(0.0, t9 * 0.7)) + 7.0), torn9 = (n9 - 0.5) * 1.9;
    float old9 = smoothstep(0.45, 2.3, t9), body9 = smoothstep(0.0, 0.30, 1.0 - l9 + torn9 * 0.55 - old9 * 1.15) * (1.0 - 0.88 * smoothstep(0.3, 0.8, solid));
    float heat9 = exp(-t9 * 4.6) * clamp(1.35 - l9 * 0.85 + torn9 * 0.75, 0.0, 1.5), fire9 = smoothstep(0.10, 0.30, heat9);
    vec3 ramp9 = mix(vec3(0.55, 0.07, 0.02), vec3(1.0, 0.36, 0.06), smoothstep(0.14, 0.40, heat9)); ramp9 = mix(ramp9, vec3(1.0, 0.76, 0.30), smoothstep(0.38, 0.70, heat9)); ramp9 = mix(ramp9, vec3(1.0, 0.97, 0.88), smoothstep(0.72, 1.05, heat9));
    vec3 dark9 = vec3(0.17, 0.155, 0.15) * (0.55 + 1.1 * n9) * (max(light, vec3(0.10)) * (1.15 - 0.45 * clamp(d9.y / wide9 + 0.3, 0.0, 1.0)) + lamp * 0.8) + vec3(1.0, 0.34, 0.08) * exp(-t9 * 2.6) * (1.0 - smoothstep(0.1, 1.1, l9)) * (0.35 + n9) * 0.55;
    c = mix(c, mix(dark9, ramp9 * (0.75 + 2.4 * heat9 * heat9), fire9), body9 * mix(0.86 * (1.0 - smoothstep(1.2, 2.5, t9)), 1.0, fire9)); shines = max(shines, body9 * fire9 * smoothstep(0.12, 0.6, heat9));
  }
  vec4 far_ = textureLod(uGlow, uv, 5.6); vec3 bloom = far_.r + far_.g + far_.b < 0.002 ? vec3(0.0) : soft(uGlow, uv, 1.5).rgb * 0.22 + soft(uGlow, uv, 3.0).rgb * 0.34 + soft(uGlow, uv, 4.4).rgb * 0.45;
  c += bloom * 0.45 * (1.0 - 0.35 * uDay * sun) + vec3(0.25, 0.85, 0.75) * smoothstep(0.05, 1.0, air.g) * 0.14;

  float out_ = max(max(-p.x, p.x - uSize.x), max(-p.y, p.y - uSize.y));
  c = mix(c, vec3(0.047, 0.122, 0.133), smoothstep(-0.5, 0.5, out_));
  if (uIndoor > 0.5) { float s = px.x / uView.x; c = mix(c, vec3(0.894, 0.965, 0.965) * (0.4 + 0.6 * uDay), 0.26 * smoothstep(0.012, 0.0, min(s, 1.0 - s)) + 0.05 * smoothstep(0.03, 0.0, abs(s - 0.085)) + 0.05 * smoothstep(0.03, 0.0, min(s, 1.0 - s))); }
  // A colour below nothing, or no number at all, would spread as a black block through every pass of light after this.
  color = vec4(clamp(c / uSpan, vec3(0.0), vec3(60.0)), shines * smoothstep(0.5, -0.5, out_));      // the film curve comes at the end: light.js, FINAL
}`;


// The first visit: a card needs up to twenty seconds to make SCENE ready, once for each version. Until then the
// plain cells are shown, in the light of the place.
export const PLAIN = SCENE.slice(0, SCENE.indexOf("float hash(vec2 p)")) + `void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y), p = uCam + (px - uView * 0.5) / uZoom, uv = p / uSize;
  if (p.x < 0.0 || p.y < 0.0 || p.x > uSize.x || p.y > uSize.y) { color = vec4(vec3(0.047, 0.122, 0.133) / uSpan, 0.0); return; }
  vec4 l = textureLod(uLight, uv, 0.0), o = textureLod(uPix, uv, 0.0);
  vec3 lit = mix(vec3(0.31, 0.40, 0.60), vec3(1.0), uDay) * (0.45 + 0.55 * sqrt(l.r)) + min(l.gba, vec3(1.2));
  if (uTorch > 0.5) lit *= clamp(max(smoothstep(0.04, 0.62, textureLod(uDepth, uv, 0.0).a), max(l.g, max(l.b, l.a)) * 3.2), 0.045, 1.0);
  vec3 far = mix(vec3(0.16, 0.36, 0.62), vec3(0.56, 0.72, 0.80), clamp(p.y / max(uHorizon, 1.0), 0.0, 1.0)) * mix(0.12, 1.0, uDay);
  if (uRaw < 0.5 && texelFetch(uTubes, ivec2(gl_FragCoord.xy), 0).w != 0u) { color = vec4(vec3(0.36, 0.26, 0.18) * lit / uSpan, 0.0); return; }      // trunks
  if (int(o.a * 255.0 + 0.5) >> 5 == 0 && uRaw < 0.5) { color = vec4(mix(vec3(0.02, 0.022, 0.03) + min(l.gba, vec3(1.0)) * 0.12, far, smoothstep(0.7, 0.3, max(textureLod(uDepth, uv, 0.0).g, uTorch * smoothstep(0.0, 2.0, p.y - textureLod(uLines, vec2(uv.x, 0.5), 0.0).a)))) / uSpan, 0.0); return; }      // no sky in caves; the shade of a cloud is none
  color = vec4(o.rgb * (uRaw > 0.5 ? vec3(1.0) : lit) / uSpan, 0.0);
}`;
