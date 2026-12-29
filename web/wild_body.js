// The person of "Sobreviver" as a body with volume. body() turns the pose of wild_person.js into round cones, eggs and
// cloth; the shader walks into them and writes, for each dot, a pure colour, a normal with fine relief, how rough and
// how metallic it is, its depth, its thickness and its creases; a second pass lights that. Nothing is painted beforehand:
// the "textures" are formulas, so they are sharp at every size. Units are cells: x forward, y down, z to the viewer.
import { rgb, mk } from "./paint.js";
import { layFlat, pullOf, SKINS, HAIRS, CLOTHES, THIGH, SHIN, ARM, FORE, TORSO, reach, footAt, holdOf, holdSide, drawTrail, tipOf, onBody, thrown } from "./wild_person.js";
import { paintHeld, glows, delit } from "./wild_items.js";

const sin = Math.sin, cos = Math.cos, PI = Math.PI, mix = (a, b, f) => a + (b - a) * f, ROWS = 192;
const M = { skin: 0, hair: 1, cloth: 2, leather: 3, metal: 4, eye: 5, lip: 6, wool: 7, sole: 8, brow: 9 };
const NOISE = `
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const VERT = `#version 300 es
uniform vec4 uRect, uView; out vec2 P;      // uRect: of the part; uView: left, top, 1/width, 1/height, in cells
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); P = mix(uRect.xy, uRect.zw, c); vec2 q = (P - uView.xy) * uView.zw; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0); }`;
const OUT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 P; layout(location = 0) out vec4 g0; layout(location = 1) out vec4 g1; layout(location = 2) out vec4 g2;
// g0: colour, roughness. g1: normal x y, kind, metal. g2: depth, thickness, crease (hair: way of the strand), own light + 1
`;
const PART = OUT + `
uniform sampler2D uForm; uniform vec4 uFrame; uniform ivec2 uSpan; uniform vec2 uZ, uStain; uniform float uPx, uPain, uDirt; uniform vec3 uSkin;
${NOISE}
vec4 row(int i, int k) { return texelFetch(uForm, ivec2(k, i), 0); }
vec3 into(vec3 p) { p.xy -= uFrame.xy; float c = cos(uFrame.z), s = sin(uFrame.z); p.xy = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); c = cos(uFrame.w); s = sin(uFrame.w); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
vec3 outOf(vec3 n) { float c = cos(uFrame.w), s = sin(uFrame.w); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z); c = cos(uFrame.z); s = sin(uFrame.z); return vec3(c * n.x - s * n.y, s * n.x + c * n.y, n.z); }
float egg(vec3 q, vec3 r) { float a = length(q / r), b = length(q / (r * r)); return a * (a - 1.0) / max(b, 1e-4); }
float one(int i, vec3 p, vec4 e) {
  vec4 a = row(i, 0), b = row(i, 1); int kind = int(e.x);
  if (kind == 0) { vec3 d = b.xyz - a.xyz, q = p - a.xyz; float t = clamp(dot(q, d) / max(dot(d, d), 1e-5), 0.0, 1.0); return length(q - d * t) - mix(a.w, b.w, t); }
  if (kind == 2) {      // cloth or a band round the body: a.xy its top, b its half widths and its foot; it swings by a.w, widens by b.w, folds by e.z
    float t = clamp((p.y - a.y) / (b.y - a.y), 0.0, 1.0), w = 1.0 + b.w * t; vec2 q = vec2(p.x - a.x - a.w * t * t, p.z - a.z) / vec2(b.x, b.z); float turn = atan(q.y, q.x), fold = e.z * t * (sin(turn * 7.0 + e.w) + 0.5 * sin(turn * 12.0 - e.w * 1.7));
    return max((length(q) - w - fold) * min(b.x, b.z) * 0.8, abs(p.y - (a.y + b.y) * 0.5 - 0.10 * e.z * 6.0 * t * sin(turn * 2.0 + e.w)) - (b.y - a.y) * 0.5) - 0.035;
  }
  float c = cos(a.w), s = sin(a.w); vec3 q = p - a.xyz, l = vec3(c * q.x + s * q.y, -s * q.x + c * q.y, q.z); float d = egg(l, b.xyz);
  return kind == 3 ? max(d, dot(l.xy, vec2(cos(e.z), sin(e.z))) - e.w) : d;      // an egg with a piece cut off
}
float map(vec3 p, out int id, out float crease) {
  float d = 9.0, first = 9.0, second = 9.0; id = uSpan.x;
  for (int i = uSpan.x; i < uSpan.y; i++) { vec4 e = row(i, 3); float q = one(i, p, e); if (q < first) { second = first; first = q; id = i; } else second = min(second, q); float h = max(e.y - abs(d - q), 0.0) / max(e.y, 1e-4); d = min(d, q) - h * h * e.y * 0.25; }
  crease = second - first; return d;
}
float shown(float per) { return smoothstep(1.6, 4.5, uPx / per); }      // relief of so many waves in a cell, when a wave is wide enough to be seen
float weave(vec2 q, float n) { vec2 w = q * n * 3.14159; return (abs(sin(w.x)) * step(0.0, sin(w.y * 0.5)) + abs(sin(w.y)) * step(sin(w.y * 0.5), 0.0)) * shown(n); }
// Along and around the thing, so that the pattern goes with it.
vec3 along(int i, vec3 p) { vec4 a = row(i, 0), b = row(i, 1); if (int(row(i, 3).x) != 0) { vec3 q = p - a.xyz; return vec3(q.y, atan(q.z, q.x), 0.5); } vec3 d = b.xyz - a.xyz, q = p - a.xyz; float l = max(length(d), 1e-3); d /= l; float t = dot(q, d); q -= d * t; vec3 u = normalize(cross(d, vec3(0.0, 0.02, 1.0))); return vec3(t, atan(q.z, dot(q, u)), t / l); }
float relief(int i, int m, vec3 p, vec3 s) {      // the fine height of each stuff, in cells
  vec3 q = vec3(s.x, s.y * 0.6, float(i & 7)); float v = 0.0;
  if (m == 0) { v = 0.0012 * noise(p * 34.0) * shown(24.0); if (uPain > 0.0 && p.y < -0.35 && p.y > -0.8 && p.x > 0.4) v += uPain * 0.014 * sin(p.y * 46.0); }
  else if (m == 1 || m == 9) { bool lock = row(i, 3).x < 0.5; float a = lock ? s.y * 1.3 + float(i) : atan(p.z, p.x + 0.2) * 3.0; v = (lock ? 0.026 : 0.05) * noise(vec3(a * 5.0, s.x * 1.2, float(i))) + (lock ? 0.010 : 0.02) * noise(vec3(a * 17.0, s.x * 2.0, 3.0)) * shown(9.0); }
  else if (m == 2) { v = 0.05 * noise(vec3(s.x * 2.2 + 0.7 * sin(s.y), s.y * 1.1, float(i))) + row(i, 3).w * step(row(i, 3).x, 0.5) * 0.05 * sin(s.x * 13.0 + sin(s.y) * 1.6) * smoothstep(0.55, 1.0, abs(s.z - 0.5) * 2.0) + 0.005 * weave(q.xy, 24.0); }
  else if (m == 3) v = 0.020 * noise(p * 7.0 + q) + 0.010 * noise(p * 19.0) * shown(13.0);
  else if (m == 4) v = 0.004 * noise(vec3(s.x * 30.0, s.y * 3.0, 1.0)) * shown(14.0) - 0.008 * smoothstep(0.62, 0.8, noise(p * 3.1 + 4.0));
  else if (m == 7) v = 0.035 * abs(sin(s.x * 12.0 + s.y * 1.5)) + 0.010 * weave(q.xy, 12.0);
  return v;
}
void main() {
  vec3 p; float z = uZ.x, c = 0.0, d = 0.0; int id = 0; bool hit = false; for (int k = 0; k < 44; k++) { p = into(vec3(P, z)); d = map(p, id, c); if (d < 0.006) { hit = true; break; } z -= max(d * 0.86, 0.006); if (z < uZ.y) break; }
  if (!hit) discard; int m = int(row(id, 2).w), o; float e = clamp(0.8 / uPx, 0.012, 0.05), w; vec2 h = vec2(1.0, -1.0); vec3 n = vec3(0.0), s = along(id, p);
  for (int k = 0; k < 4; k++) { vec3 u = k == 0 ? h.xyy : k == 1 ? h.yyx : k == 2 ? h.yxy : h.xxx, q = p + u * e; n += u * (map(q, o, w) - (m == 5 ? 0.0 : relief(id, m, q, along(id, q)))); } n = normalize(n);
  vec3 col = row(id, 2).rgb, N = outOf(n); if (N.z < 0.02) { N.z = 0.02; N = normalize(N); } float rough = 0.8, metal = 0.0, thick = 1.0, aux = smoothstep(0.0, 0.16, c), glow = 0.0, big = noise(p * 1.7 + float(id)), r0 = min(row(id, 0).w, 9.0);
  if (m == 0) {      // skin: forehead yellower, cheeks, nose and ears redder, chin cooler; oily down the middle of the face
    bool face = uFrame.w < -0.5; rough = 0.52; thick = 0.5;
    if (face) { float cheek = exp(-dot(p - vec3(0.62, 0.22, 0.42), p - vec3(0.62, 0.22, 0.42)) * 9.0) + exp(-dot(p - vec3(1.0, 0.14, 0.0), p - vec3(1.0, 0.14, 0.0)) * 26.0) + smoothstep(0.62, 0.86, abs(p.z)) * 0.9; col *= mix(vec3(1.0), vec3(1.18, 0.80, 0.74), min(1.0, cheek) * 0.62); col *= mix(vec3(1.0), vec3(1.05, 1.02, 0.86), smoothstep(-0.25, -0.7, p.y)); col *= mix(vec3(1.0), vec3(0.93, 0.97, 1.0), smoothstep(0.5, 0.8, p.y)); rough = 0.54 - 0.16 * exp(-p.z * p.z * 9.0) * step(0.3, p.x); thick = abs(p.z) > 0.72 || length(p.xy - vec2(1.02, 0.12)) < 0.2 ? 0.12 : 0.9; }
    else { thick = r0 < 0.16 ? 0.16 : 0.45; col *= r0 < 0.16 ? vec3(1.06, 0.92, 0.88) : vec3(1.0); }
    col *= 0.94 + 0.12 * big; rough += 0.08 * noise(p * 9.0);
  } else if (m == 1 || m == 9) {
    float a = noise(vec3((row(id, 3).x < 0.5 ? s.y * 1.3 + float(id) : atan(p.z, p.x + 0.2) * 3.0) * 7.0, s.x * 0.8, 2.0)); col *= 0.68 + 0.62 * a; rough = 0.40; vec3 t; if (int(row(id, 3).x) == 0) t = row(id, 1).xyz - row(id, 0).xyz; else { vec3 q = normalize(p - row(id, 0).xyz); t = cross(cross(q, vec3(0.55, -0.83, 0.0)), q); } t = outOf(normalize(t + 1e-4)); aux = atan(t.y, t.x);
  } else if (m == 2) { rough = 0.86; col *= 0.86 + 0.24 * big; col *= 1.0 - 0.10 * weave(vec2(s.x, s.y * 0.6), 24.0); if (int(row(id, 3).x) == 2) col *= 1.0 - 0.35 * smoothstep(0.90, 0.955, (p.y - row(id, 0).y) / (row(id, 1).y - row(id, 0).y)); }
  else if (m == 3) { rough = 0.50 + 0.22 * big; col *= 0.80 + 0.40 * noise(p * 5.0 + 2.0); }
  else if (m == 4) { metal = 1.0; rough = 0.24 + 0.20 * noise(p * 4.0) + 0.10 * noise(vec3(s.x * 26.0, s.y * 3.0, 1.0)); col *= 0.62 - 0.16 * smoothstep(0.5, 0.8, noise(p * 3.1 + 4.0)); }
  else if (m == 5) { vec3 q = normalize(p - row(id, 0).xyz), g = normalize(row(id, 2).rgb); float a = acos(clamp(dot(q, g), -1.0, 1.0)); col = mix(vec3(0.80, 0.76, 0.72), mix(vec3(0.13, 0.065, 0.03), vec3(0.03, 0.014, 0.008), smoothstep(0.24, 0.50, abs(a - 0.45) * 1.9)), smoothstep(0.74, 0.66, a)); col = mix(col, vec3(0.004), smoothstep(0.36, 0.30, a)); rough = 0.06; thick = 0.6; col *= 0.42 + 0.58 * smoothstep(-0.17, -0.02, p.y - row(id, 0).y); }
  else if (m == 6) { rough = 0.34; thick = 0.3; } else if (m == 7) { rough = 0.95; col *= 0.80 + 0.35 * abs(sin(s.x * 12.0 + s.y * 1.5)); } else rough = 0.9;
  if (m != 1 && m != 9 && m != 5) {      // what the day leaves on one: earth from below, blood and scuffs where it was hurt
    float low = smoothstep(-7.0, 0.3, P.y) * 0.7 + 0.3, f = noise(vec3(s.xy * vec2(2.0, 1.3), float(id))) * 0.65 + noise(vec3(s.xy * vec2(7.0, 4.0), float(id) + 5.0)) * 0.35, dirt = smoothstep(1.02 - uDirt * low * 0.85, 1.2 - uDirt * low * 0.85, f + 0.4) * 0.8 * smoothstep(0.02, 0.15, uDirt); col = mix(col, vec3(0.055, 0.034, 0.02), dirt); rough = mix(rough, 0.95, dirt); metal *= 1.0 - dirt;
    float b = noise(vec3(s.xy * vec2(2.6, 1.7) + 9.0, float(id) * 1.7)) * 0.7 + 0.3 * noise(vec3(s.xy * 8.0, float(id))), blood = smoothstep(1.0 - uStain.x * 0.42, 1.06 - uStain.x * 0.42, b + 0.18) * smoothstep(0.02, 0.15, uStain.x); col = mix(col, vec3(0.16, 0.006, 0.006), blood * 0.9); rough = mix(rough, 0.28, blood); metal *= 1.0 - blood;
  }
  g0 = vec4(col, clamp(rough, 0.05, 1.0)); g1 = vec4(N.xy, float(m), metal); g2 = vec4(z, thick, aux, 1.0 + glow); gl_FragDepth = clamp(0.5 - z / 12.0, 0.0, 1.0);
}`;
// What is held: its picture without light; the bend of its faces comes from the blurred edge of the picture.
const HELD = OUT + `
uniform sampler2D uPic; uniform vec4 uHold, uKind; uniform vec3 uHoldZ; uniform float uTime;      // uHold: place, turn, size; uKind: from where it is metal (y), family, own light, dots of a unit
vec4 pic(vec2 q, float l) { return textureLod(uPic, vec2((q.x + 0.6) / 1.2, (q.y + 1.45) / 2.15), l); }
void main() {
  vec2 q = P - uHold.xy; float c = cos(uHold.z), s = sin(uHold.z); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) / uHold.w - uHoldZ.yz; if (abs(q.x) > 0.59 || q.y < -1.44 || q.y > 0.69) discard;
  vec2 way = q; bool fire = uKind.y == 7.0; if (fire && q.y < -0.24) way.x += sin(uTime * 13.0 + q.y * 30.0) * 0.10 * (-0.24 - q.y) + sin(uTime * 7.3 + q.y * 17.0) * 0.07 * (-0.24 - q.y);
  vec4 t = texture(uPic, vec2((way.x + 0.6) / 1.2, (way.y + 1.45) / 2.15)); if (t.a < 0.5 || fire && q.y < -0.27) discard; t.rgb /= t.a; float l = log2(max(1.0, uKind.w * 0.045)), e = 0.028;
  vec2 g = vec2(pic(way + vec2(e, 0), l).a - pic(way - vec2(e, 0), l).a, pic(way + vec2(0, e), l).a - pic(way - vec2(0, e), l).a) * -0.95, f = vec2(dot(pic(way + vec2(0.012, 0), l - 2.0).rgb - pic(way - vec2(0.012, 0), l - 2.0).rgb, vec3(0.33)), dot(pic(way + vec2(0, 0.012), l - 2.0).rgb - pic(way - vec2(0, 0.012), l - 2.0).rgb, vec3(0.33))) * -0.8;
  vec2 n = g + f; float metal = step(q.y, uKind.x), rough = metal > 0.5 ? 0.24 + 0.10 * fract(sin(floor(q.y * 90.0) * 12.99) * 43758.5) : 0.66; if (uKind.y == 1.0 && q.y < -0.18) n = vec2(sign(q.x) * 0.42 + g.x * 0.5, g.y);      // the two faces of a blade
  n = clamp(n, vec2(-0.92), vec2(0.92)); if (length(n) > 0.95) n *= 0.95 / length(n); n = vec2(c * n.x - s * n.y, s * n.x + c * n.y); float hot = max(t.r, max(t.g, t.b)), vivid = hot - min(t.r, min(t.g, t.b));
  g0 = vec4(pow(t.rgb, vec3(2.2)), rough); g1 = vec4(n, 10.0, metal * (1.0 - smoothstep(0.35, 0.6, uKind.z))); float z = uHoldZ.x; g2 = vec4(z, 0.4, 1.0, 1.0 + uKind.z * smoothstep(0.45, 0.8, hot) * smoothstep(0.12, 0.4, vivid + step(0.92, hot))); gl_FragDepth = clamp(0.5 - z / 12.0, 0.0, 1.0);
}`;
const LIGHT = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 color;
uniform sampler2D uA, uB, uC; uniform vec3 uL, uR, uU, uD, uKey, uTo, uLamp, uLampAt; uniform float uPx, uWet, uSweat, uDim; uniform vec2 uTop; uniform vec4 uTurn;
${NOISE}
float D(float nh, float r) { float a = r * r, k = nh * nh * (a * a - 1.0) + 1.0; return a * a / (3.14159 * k * k); }
vec3 ggx(vec3 N, vec3 L, float r, vec3 f0) { vec3 H = normalize(L + vec3(0, 0, 1)); float nl = max(dot(N, L), 0.0), nv = max(N.z, 0.05), k = (r + 1.0) * (r + 1.0) / 8.0; vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(H.z, 0.0), 5.0); return F * D(max(dot(N, H), 0.0), r) * nl / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
vec3 around(vec3 N) { vec3 q = N * N; vec3 mid = (uL + uR + uU + uD) * 0.25; return q.x * (N.x > 0.0 ? uR : uL) + q.y * (N.y > 0.0 ? uD : uU) + q.z * mid; }      // the light of the place, from each side
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(uA, at, 0), b = texelFetch(uB, at, 0), c = texelFetch(uC, at, 0); if (c.w < 0.5) { color = vec4(0.0); return; }
  vec3 N = vec3(b.xy, sqrt(max(0.0, 1.0 - dot(b.xy, b.xy)))), col = a.rgb; float z = c.x, rough = a.a, metal = b.w, shut = 0.0, bump = 0.0; int m = int(b.z + 0.5); ivec2 lim = textureSize(uA, 0) - 1; bool hair = m == 1 || m == 9, skin = m == 0 || m == 6;
  for (int k = 0; k < 16; k++) { float t = float(k) * 2.39996 + 0.7, r = 0.10 + 0.95 * float(k + 1) / 16.0; ivec2 q = clamp(at + ivec2(vec2(cos(t), sin(t)) * r * uPx), ivec2(0), lim); vec4 o = texelFetch(uC, q, 0); if (o.w < 0.5) continue; float up = o.x - z; shut += smoothstep(0.02, 0.5, up) * (1.0 - smoothstep(1.4, 2.6, up)); bump += clamp(up * 3.0, -1.0, 1.0); }
  float ao = 1.0 - 0.80 * shut / 16.0 * 1.35, crease = hair ? 1.0 : c.z, seam = mix(0.58, 1.0, crease); ao = clamp(ao, 0.18, 1.0); float worn = clamp(-bump / 16.0, 0.0, 1.0);
  if (m == 3) { col *= 1.0 + 0.7 * worn; rough -= 0.16 * worn; } if (metal > 0.5) { rough -= 0.08 * worn; col *= 1.0 + 0.25 * worn; } if (m == 2) col *= 1.0 + 0.25 * worn;
  float drops = uWet > 0.02 ? noise(vec3(gl_FragCoord.xy / uPx * vec2(5.0, 2.2), 1.0)) : 0.0, wet = uWet * (0.7 + 0.5 * drops), soak = m == 2 || m == 7 ? 0.55 : hair || m == 3 ? 0.4 : 0.12; col *= 1.0 - soak * min(1.0, wet); rough = mix(rough, m == 2 || m == 7 ? 0.42 : 0.16, min(1.0, wet) * 0.8); if (skin) rough -= uSweat * 0.20; rough = clamp(rough, 0.06, 1.0);
  vec3 L = normalize(uTo), p = vec3(gl_FragCoord.xy, z); float lit = 1.0; vec2 go = vec2(L.x, -L.y); for (int k = 1; k <= 14; k++) { float d = 0.10 + 0.24 * float(k); ivec2 q = at + ivec2(go * d * uPx); if (q.x < 0 || q.y < 0 || q.x > lim.x || q.y > lim.y) break; vec4 o = texelFetch(uC, q, 0); if (o.w < 0.5) continue; float over = o.x - (z + L.z * d + 0.05); lit = min(lit, 1.0 - smoothstep(0.0, 0.16 + 0.07 * d, over) * (1.0 - smoothstep(1.6, 2.4, over))); }      // an arm throws its shade on the chest
  vec3 f0 = mix(vec3(m == 5 ? 0.05 : 0.035), col, metal), env = around(vec3(N.xy * 1.6, 0.3) / max(0.3, length(vec3(N.xy * 1.6, 0.3)))), fre = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - N.z, 5.0), E = around(N) * ao * seam, sum = vec3(0.0), base = col * (1.0 - metal);
  if (metal > 0.5) { float R = 2.0 * N.z * N.y; env *= mix(0.16, 1.15, smoothstep(0.45, -0.55, R + 0.25 * N.x)) + 0.45 * exp(-pow((R + 0.18) * 7.0, 2.0)); } float nl = dot(N, L); vec3 dif = vec3(max(nl, 0.0)) * lit;
  if (skin) { vec3 w = vec3(0.42, 0.18, 0.11); dif = clamp((nl + w) / (1.0 + w), 0.0, 1.0); dif *= mix(vec3(lit), vec3(1.0), vec3(0.26, 0.06, 0.03)); dif += vec3(1.0, 0.22, 0.10) * exp(-c.y * 4.5) * pow(clamp(dot(-N, L) * 0.6 + 0.4, 0.0, 1.0), 2.0) * 0.8; }
  if (hair) dif = vec3(clamp((nl + 0.35) / 1.35, 0.0, 1.0)) * mix(0.45, 1.0, lit);
  if (m == 2 || m == 7) dif = vec3(clamp((nl + 0.12) / 1.12, 0.0, 1.0)) * lit;
  sum = base * (E * 0.62 + uKey * dif * 1.02);
  if (hair) { vec3 T = normalize(vec3(cos(c.z), sin(c.z), 0.12)); vec3 H = normalize(L + vec3(0, 0, 1)); float up = N.y * 0.25; float a1 = dot(normalize(T + N * (0.10 + up)), H), a2 = dot(normalize(T - N * 0.14), H), s1 = pow(max(0.0, sqrt(1.0 - a1 * a1)), 90.0), s2 = pow(max(0.0, sqrt(1.0 - a2 * a2)), 22.0); sum += (uKey * lit * max(0.0, 0.3 + nl) + E * 0.12) * (vec3(0.07) * s1 + (col * 1.1 + 0.004) * s2 * 0.45) * (1.0 + wet); }
  else if (skin) { vec3 s = ggx(N, L, rough, vec3(0.032)) * 0.75 + ggx(N, L, max(0.16, rough * 0.52), vec3(0.032)) * (0.25 + 0.5 * uSweat); sum += uKey * lit * s + env * fre * ao * 0.7; }
  else sum += uKey * lit * min(ggx(N, L, rough, f0), vec3(6.0)) + env * fre * ao * mix(1.0, 1.25, metal);
  if (m == 2 || m == 7) { float r = m == 7 ? 0.55 : 0.4, sh = sqrt(max(0.0, 1.0 - N.z * N.z)), q = (2.0 + 1.0 / r) * pow(sh, 1.0 / r) / 6.28318; sum += (uKey * max(nl, 0.0) * lit + E) * q * (0.05 + 0.18 * col) * (1.0 - wet * 0.8); }
  if (m == 5) { vec3 H = normalize(normalize(vec3(L.x * 0.6, min(L.y, -0.35), 0.9)) + vec3(0, 0, 1)); sum += (max(uKey, vec3(0.35)) * 1.6) * smoothstep(0.955, 0.985, dot(normalize(vec3(N.xy * 0.9, 1.0)), H)); sum += env * 0.05; }
  if (uLamp.r + uLamp.g + uLamp.b > 0.0) { vec3 v = uLampAt - vec3(uTop.x + gl_FragCoord.x / uPx, uTop.y + (float(lim.y + 1) - gl_FragCoord.y) / uPx, z); float d = length(v); v /= d; float k = 1.0 / (1.0 + d * d * 0.14); sum += uLamp * k * (base * clamp((dot(N, v) + 0.2) / 1.2, 0.0, 1.0) * ao + min(ggx(N, v, max(rough, 0.2), f0), vec3(4.0)) * 0.6); }
  sum += (uU * 0.55 + (N.x * L.x > 0.0 ? uKey : uR + uL) * 0.35) * pow(1.0 - N.z, 3.5) * ao * (0.10 + 0.5 * col) * (1.0 - metal * 0.6);      // the edge that takes the light from behind
  sum = mix(sum, a.rgb * 1.5, clamp(c.w - 1.0, 0.0, 1.0)); sum *= 1.0; float top = max(sum.r, max(sum.g, sum.b)); sum *= top > 0.55 ? (0.55 + (top - 0.55) / (1.0 + (top - 0.55) * 1.15)) / top : 1.0; color = vec4(pow(max(sum, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

let gl = null, canvas = null, state = 0, prog = {}, form = null, rows = new Float32Array(ROWS * 16), pics = [], frame = null, depth = null, size = [0, 0], tex = [], any = null;
function begin() {
  state = 1; canvas = document.createElement("canvas"); gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) { state = -1; return; } canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); state = -1; }); canvas.addEventListener("webglcontextrestored", () => { pics = []; size = [0, 0]; begin(); });
  const wait = gl.getExtension("KHR_parallel_shader_compile"); any = gl.getExtension("EXT_texture_filter_anisotropic");
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p[t] = o; } gl.linkProgram(p); return { p, at: new Proxy({}, { get: (c, k) => k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k)) }) }; };
  prog = { part: make(VERT, PART), held: make(VERT, HELD), light: make(`#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`, LIGHT) };
  const look = () => { if (state !== 1) return; if (wait && !Object.values(prog).every(q => gl.getProgramParameter(q.p, wait.COMPLETION_STATUS_KHR))) { setTimeout(look, 60); return; } for (const q of Object.values(prog)) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { console.warn("body:", gl.getProgramInfoLog(q.p), gl.getShaderInfoLog(q.p[gl.FRAGMENT_SHADER])); state = -1; return; }
    form = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, form); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, ROWS); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); state = 2; };
  setTimeout(look, 30);
}
function room(w, h) {      // the buffers only grow
  if (w <= size[0] && h <= size[1]) return; size = [Math.max(size[0], Math.ceil(w / 64) * 64), Math.max(size[1], Math.ceil(h / 64) * 64)]; canvas.width = size[0]; canvas.height = size[1]; for (const t of tex) gl.deleteTexture(t); if (depth) gl.deleteRenderbuffer(depth); if (!frame) frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  tex = [0, 1, 2].map(k => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, ...size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, t, 0); return t; });
  depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ...size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.drawBuffers([0, 1, 2].map(k => gl.COLOR_ATTACHMENT0 + k));
}
const lin = c => rgb(c).map(v => (v / 255) ** 2.2);

// ---- the body ----

let n_ = 0, parts = [];
const put = (a, b, r0, r1, c, m, k = 0.1, kind = 0, e = 0, f = 0) => { if (n_ < ROWS) rows.set([a[0], a[1], a[2], r0, b[0], b[1], b[2], r1, c[0], c[1], c[2], m, kind, k, e, f], n_++ * 16); };
const cone = (a, b, r0, r1, c, m, k, fold = 0) => put(a, b, r0, r1, c, m, k, 0, 0, fold), egg = (a, r, c, m, k, turn = 0) => put(a, r, turn, 0, c, m, k, 1), cut = (a, r, c, m, k, turn, way, off) => put(a, r, turn, 0, c, m, k, 3, way, off), band = (x, y0, y1, z, rx, rz, swing, wide, c, m, fold = 0, at = 0) => put([x, y0, z], [rx, y1, rz], swing, wide, c, m, 0.02, 2, fold, at);
function part(from, frame_ = [0, 0, 0, 0]) {      // all that was put since `from`, with the box it needs
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99, z0 = 99, z1 = -99; const c = cos(frame_[2]), s = sin(frame_[2]), cw = cos(frame_[3]), sw = sin(frame_[3]);
  for (let i = from; i < n_; i++) { const q = rows.subarray(i * 16, i * 16 + 16), kind = q[12]; let list; if (kind === 0) list = [[q[0], q[1], q[2], q[3]], [q[4], q[5], q[6], q[7]]]; else if (kind === 2) { const r = Math.max(q[4], q[6]) * (1 + q[7] + 0.15); list = [[q[0], q[1], q[2], r], [q[0] + q[3], q[5], q[2], r]]; } else list = [[q[0], q[1], q[2], Math.max(q[4], q[5], q[6])]];
    for (const [x, y, z, r] of list) { const X = cw * x + sw * z, Z = -sw * x + cw * z, px = frame_[0] + c * X - s * y, py = frame_[1] + s * X + c * y, R = r + 0.08; x0 = Math.min(x0, px - R); x1 = Math.max(x1, px + R); y0 = Math.min(y0, py - R); y1 = Math.max(y1, py + R); z0 = Math.min(z0, Z - R); z1 = Math.max(z1, Z + R); } }
  parts.push({ from, to: n_, frame: frame_, box: [x0, y0, x1, y1], z: [z1, z0] });
}
const GOLD = lin([214, 164, 84]), BOOT = lin([96, 62, 40]), SOLE = lin([34, 24, 19]), LEATHER = lin([112, 72, 44]);
function hand(w, d, z, skin, shaft, open) {      // w: wrist, d: where the arm points; round a shaft, flat under something, or at ease
  const [x, y] = w, n = [-d[1], d[0]]; if (shaft != null) {
    const s = [cos(shaft), sin(shaft)], side = s[0] * -d[1] + s[1] * d[0] > 0 ? 1 : -1, px = x + d[0] * 0.30, py = y + d[1] * 0.30, q = [-s[1] * side, s[0] * side], f = q[0] * d[0] + q[1] * d[1] > 0 ? 1 : -1; cone([x, y, z + 0.06], [px, py, z + 0.14], 0.22, 0.26, skin, M.skin, 0.12);
    for (let k = 0; k < 4; k++) { const o = (k - 1.5) * 0.165, r = k === 3 || k === 0 ? 0.088 : 0.098, a = [px + s[0] * o - q[0] * f * 0.06, py + s[1] * o - q[1] * f * 0.06, z + 0.32], b = [px + s[0] * o + q[0] * f * 0.27, py + s[1] * o + q[1] * f * 0.27, z + 0.22]; cone(a, b, r, r * 0.95, skin, M.skin, 0.035); cone(b, [b[0] - q[0] * f * 0.06, b[1] - q[1] * f * 0.06, z - 0.12], r * 0.95, r * 0.8, skin, M.skin, 0.03); }
    cone([px - q[0] * f * 0.22, py - q[1] * f * 0.22, z + 0.1], [px + s[0] * 0.36 - q[0] * f * 0.04, py + s[1] * 0.36 - q[1] * f * 0.04, z + 0.26], 0.11, 0.09, skin, M.skin, 0.06); return;
  }
  const e = open ? [1, 0.06] : d, m = open ? [-e[1], e[0]] : n, L = open ? 0.62 : 0.5; cone([x, y, z], [x + e[0] * 0.3, y + e[1] * 0.3, z], 0.21, 0.24, skin, M.skin, 0.12);
  for (let k = 0; k < 4; k++) { const o = (k - 1.5) * 0.14, b = [x + e[0] * (L - Math.abs(o) * 0.3) - m[0] * (open ? 0.02 : 0.06), y + e[1] * (L - Math.abs(o) * 0.3) - m[1] * 0.06, z + o]; cone([x + e[0] * 0.3, y + e[1] * 0.3, z + o], b, 0.092, 0.085, skin, M.skin, 0.04); cone(b, [b[0] + e[0] * 0.2 - m[0] * (open ? 0.05 : 0.14), b[1] + e[1] * 0.2 - m[1] * (open ? 0.06 : 0.14), z + o * 0.9], 0.085, 0.07, skin, M.skin, 0.03); }
  cone([x + e[0] * 0.12, y + e[1] * 0.12, z + 0.16], [x + e[0] * 0.42 - m[0] * 0.2, y + e[1] * 0.42 - m[1] * 0.2, z + 0.3], 0.095, 0.075, skin, M.skin, 0.06);
}
const TUFTS = {      // locks of each cut: from, over, to, thickness; mirrored to the far side when z is not 0
  0: [[0.30, -1.05, 0.2, 0.72, -1.22, 0.26, 1.02, -0.92, 0.30, 0.19], [0.25, -0.95, 0.45, 0.66, -1.05, 0.52, 0.90, -0.72, 0.52, 0.17], [0.35, -1.10, 0, 0.80, -1.30, 0, 1.08, -1.08, 0.02, 0.17], [0.2, -0.75, 0.66, 0.42, -0.72, 0.78, 0.50, -0.42, 0.76, 0.13], [-0.7, 0.0, 0.3, -0.92, 0.2, 0.32, -0.84, 0.42, 0.30, 0.17], [0.02, -0.5, 0.76, 0.12, -0.25, 0.86, 0.14, 0.02, 0.82, 0.10]],
  1: [[0.25, -1.05, 0.1, 0.86, -1.22, 0.20, 1.08, -0.62, 0.30, 0.20], [0.20, -1.05, 0.38, 0.70, -1.02, 0.62, 0.78, -0.44, 0.74, 0.19], [0.0, -0.95, 0.55, 0.26, -0.70, 0.92, 0.22, 0.10, 0.92, 0.19], [-0.2, -0.8, 0.62, -0.16, -0.35, 1.0, -0.06, 0.46, 0.90, 0.20], [-0.5, -0.8, 0.55, -0.62, -0.2, 0.86, -0.50, 0.62, 0.78, 0.22], [-0.7, -0.6, 0.25, -1.06, -0.1, 0.46, -0.88, 0.70, 0.48, 0.23], [-0.75, -0.6, 0, -1.20, 0.0, 0.05, -1.02, 0.72, 0.05, 0.22]],
  2: [[0.25, -1.05, 0.12, 0.84, -1.15, 0.36, 0.94, -0.46, 0.62, 0.18], [0.1, -1.0, 0.45, 0.40, -0.75, 0.88, 0.30, 0.55, 0.92, 0.19], [-0.1, -0.8, 0.6, -0.04, 0.0, 0.98, -0.02, 1.05, 0.88, 0.21], [-0.45, -0.7, 0.55, -0.52, 0.1, 0.90, -0.40, 1.22, 0.80, 0.25], [-0.7, -0.6, 0.3, -1.02, 0.1, 0.52, -0.86, 1.20, 0.48, 0.28], [-0.75, -0.6, 0, -1.16, 0.1, 0, -1.02, 1.16, 0, 0.28]],
  3: [[0.45, -0.95, 0.15, 0.0, -1.42, 0.2, -0.72, -1.05, 0.22, 0.16], [0.45, -0.80, 0.45, 0.0, -1.08, 0.66, -0.75, -0.72, 0.42, 0.15], [0.2, -0.45, 0.74, -0.2, -0.58, 0.90, -0.78, -0.50, 0.45, 0.14], [0.55, -0.92, 0.35, 0.92, -0.82, 0.52, 0.88, -0.12, 0.66, 0.06]],
};
function body(p, look, gear) {
  n_ = 0; parts = []; const skin = lin(SKINS[look.skin] || look.skin), hair = lin(HAIRS[look.hair] || look.hair), [top, legs, accent] = (CLOTHES[look.clothes] || look.clothes).map(lin), [helm, plate, greaves] = (gear.wear || []).map(i => i && { c: lin(i.tint), soft: /couro/.test(i.key) }), hard = o => o.soft ? M.leather : M.metal, cut_ = look.cut;
  const F = [footAt(p, 0), footAt(p, 1)], bob = p.run * (Math.abs(cos(p.ph * 2 * PI + 0.5)) * 0.5 - 0.3), hipY = Math.max(-5.55, -5.55 + p.c + p.low + p.duck * 2.75 + p.run * 0.45 + (p.feet[0] + p.feet[1]) * 0.25) + bob * 0.8 + p.air * -0.1, hipX = -(p.lean + p.bend) * 0.6 - p.c * 0.12 + p.shift - p.duck * 0.55, lean = p.lean + p.bend + p.duck * 0.62 + p.c * 0.2 + p.hurt * -0.16, breath = sin(p.t * 1.7);
  const neckX = hipX + sin(lean) * TORSO, neckY = hipY - cos(lean) * TORSO + breath * 0.035, sx = hipX + sin(lean) * (TORSO - 0.38), sy = hipY - cos(lean) * (TORSO - 0.38), sway = p.run * sin(p.ph * 2 * PI);
  for (const n of [1, 0]) {      // legs
    const from = n_, f = F[n], z = n ? -0.50 : 0.50, x0 = hipX + (n ? -0.14 : 0.14), [kx, ky, ax, ay] = reach(x0, hipY, f[0] - sin(f[2]) * 0.2, f[1] - 0.55, THIGH, SHIN, -1), bend = 0.35 + Math.min(1, Math.abs((kx - x0) * (ay - ky) - (ky - hipY) * (ax - kx)) / 6), dx = (ax - kx) / SHIN, dy = (ay - ky) / SHIN;
    cone([x0, hipY, z * 0.9], [kx, ky, z], 0.60, 0.53, legs, M.cloth, 0.2, bend); cone([kx, ky, z], [ax, ay, z], 0.53, 0.36, legs, M.cloth, 0.22, bend); egg([kx + dx * 0.75 - 0.16, ky + dy * 0.75, z], [0.42, 0.72, 0.42], legs, M.cloth, 0.3, Math.atan2(dy, dx) - PI / 2);
    if (greaves) { const c = greaves.c, m = hard(greaves); cone([mix(x0, kx, 0.28) + 0.05, mix(hipY, ky, 0.28), z], [mix(x0, kx, 0.80) + 0.05, mix(hipY, ky, 0.80), z], 0.66, 0.59, c, m, 0.03); egg([kx + 0.16, ky, z], [0.52, 0.50, 0.55], c, m, 0.03); cone([kx + dx * 0.55 + 0.06, ky + dy * 0.55, z], [ax - dx * 0.5 + 0.06, ay - dy * 0.5, z], 0.52, 0.45, c, m, 0.03); }
    const boot = greaves && !greaves.soft ? greaves.c : BOOT, bm = greaves && !greaves.soft ? M.metal : M.leather; cone([ax - dx * 1.32, ay - dy * 1.32, z], [ax, ay, z], 0.49, 0.41, boot, bm, 0.03); cone([ax - dx * 1.42, ay - dy * 1.42, z], [ax - dx * 1.22, ay - dy * 1.22, z], 0.55, 0.54, bm === M.metal ? boot : LEATHER, bm, 0.02); cone([ax - dx * 0.35, ay - dy * 0.35, z], [ax - dx * 0.22, ay - dy * 0.22, z], 0.485, 0.475, SOLE, M.leather, 0.02);
    const c = cos(f[2]), s = sin(f[2]), P = (x, y) => [ax + c * x - s * y, ay + s * x + c * y, z]; cone(P(-0.16, 0.12), P(0.42, 0.14), 0.36, 0.31, boot, bm, 0.2); cone(P(0.42, 0.14), P(0.92, 0.24), 0.31, 0.23, boot, bm, 0.2); egg(P(0.34, 0.44), [0.84, 0.12, 0.38], SOLE, M.sole, 0.02, f[2]); egg(P(-0.30, 0.42), [0.26, 0.17, 0.36], SOLE, M.sole, 0.03, f[2]); part(from);
  }
  const item = !p.dead && !thrown(gear.item, p) && gear.item, hold = item && holdOf(item, p), points = [], arm = (hx, hy, far, shaft, open, hz) => {
    const from = n_, z = far ? -0.98 : 0.98, x0 = sx + (sway * 0.18 + p.twist * 0.42) * (far ? -1 : 1), y0 = sy + 0.16, [ex, ey, wx, wy] = reach(x0, y0, sx + hx, sy + hy, ARM, FORE, 1), ez = far ? mix(-1.16, hz, 0.25) : 1.18, Z = f => mix(ez, hz, f), L = Math.hypot(wx - ex, wy - ey) || 1, d = [(wx - ex) / L, (wy - ey) / L], bend = 0.4 + 0.8 * Math.min(1, Math.abs((ex - x0) * (wy - ey) - (ey - y0) * (wx - ex)) / 2.6), at = f => [mix(ex, wx, f), mix(ey, wy, f), Z(f)];
    egg([x0, y0 + 0.02, z * 0.95], [0.60, 0.58, 0.50], top, M.cloth, 0.2); cone([x0, y0, z], [ex, ey, ez], 0.50, 0.40, top, M.cloth, 0.2, bend); cone([ex, ey, ez], at(0.42), 0.40, 0.37, top, M.cloth, 0.14, bend); cone(at(0.36), at(0.42), 0.41, 0.41, top.map(v => v * 0.6), M.cloth, 0.02); cone(at(0.36), at(1), 0.29, 0.215, skin, M.skin, 0.04);
    if (plate && !plate.soft) cone(at(0.1), at(0.9), 0.44, 0.33, plate.c, M.metal, 0.02); else { cone(at(0.52), at(0.9), 0.325, 0.265, LEATHER, M.leather, 0.02); for (const f of [0.6, 0.8]) cone(at(f), at(f + 0.03), 0.345 - f * 0.05, 0.345 - f * 0.05, SOLE, M.leather, 0.01); }
    if (plate) { cut([x0, y0 - 0.02, z * 0.95], [0.80, 0.74, 0.62], plate.c, hard(plate), 0.02, 0, PI / 2, 0.28); if (!plate.soft) cut([x0, y0 + 0.26, z * 0.97], [0.70, 0.66, 0.54], plate.c, M.metal, 0.02, 0, PI / 2, 0.30); }
    hand([wx, wy], d, hz, skin, shaft, open); part(from); points.push([wx + d[0] * 0.3, wy + d[1] * 0.3, hz]);
  };
  const shaft = item && hold.grip ? p.tool : !item && p.use && gear.item?.kind !== "bomb" ? PI / 2 : null, two = item && hold.two && p.pair > 0.5; arm(p.off[0], p.off[1], true, two ? p.tool : p.lit && holdSide(p).grip ? p.offTool : null, hold?.both, p.pair > 0.5 || hold?.both ? mix(-0.8, 0.66, Math.min(1, p.pair)) : -0.92);
  {      // trunk
    const from = n_, h = p.hem, b = breath * 0.03; egg([0.06, -2.38, 0], [0.95 + b, 1.10, 1.12 + b], top, M.cloth, 0.3); cone([-0.02, -2.92, -0.72], [-0.02, -2.92, 0.72], 0.42, 0.42, top, M.cloth, 0.3); egg([0, -1.05, 0], [0.80, 1.1, 0.98], top, M.cloth, 0.45); egg([0.02, -0.1, 0], [0.80, 0.70, 0.98], legs, M.cloth, 0.2);
    band(0.03, -0.62, 1.42, 0, 0.94, 1.16, h * 1.3 + 0.03, 0.34 + Math.abs(h) * 0.12 + p.run * 0.12, top, M.cloth, 0.10, p.t * 0.7 + h * 3); band(0.02, -0.72, -0.24, 0, 1.0, 1.23, 0, 0.02, LEATHER, M.leather); egg([0.94, -0.48, 0.46], [0.10, 0.27, 0.27], GOLD, M.metal, 0.02, 0); egg([0.99, -0.48, 0.48], [0.09, 0.14, 0.13], SOLE, M.leather, 0.01, 0);
    egg([-0.50, 0.0, 1.10], [0.40, 0.44, 0.26], LEATHER, M.leather, 0.03); cut([-0.50, -0.06, 1.14], [0.43, 0.42, 0.27], LEATHER.map(v => v * 0.75), M.leather, 0.02, 0, PI / 2, 0.02); egg([-0.50, 0.02, 1.41], [0.06, 0.06, 0.05], GOLD, M.metal, 0.01);
    if (plate) { const c = plate.c, m = hard(plate); cut([0.05, -2.2, 0], [1.12, 1.42, 1.28], c, m, 0.02, 0, PI / 2, 0.98); band(0, -1.36, -0.72, 0, 0.98, 1.15, 0, 0.05, c, m); if (!plate.soft) { band(0, -0.30, 0.42, 0, 1.03, 1.24, h * 0.3, 0.14, c, m); cone([1.06, -2.95, 0], [1.0, -1.4, 0], 0.09, 0.07, c, m, 0.1); } }
    else { for (const [x, y] of [[0.90, -2.95], [0.98, -2.45], [0.95, -1.95], [0.88, -1.45]]) egg([x - 0.02, y, 0.30], [0.05, 0.07, 0.07], GOLD, M.metal, 0.01); }
    part(from, [hipX, hipY, lean, -0.32 + p.twist * 0.30]);
    const f2 = n_; cone([neckX - 0.02, neckY + 0.35, 0], [neckX + 0.12, neckY - 0.65, 0], 0.42, 0.36, skin, M.skin, 0.1); egg([neckX + 0.02, neckY + 0.12, 0], [0.86, 0.36, 0.82], accent, M.wool, 0.08, 0.14 + lean); egg([neckX + 0.10, neckY - 0.06, 0], [0.66, 0.26, 0.64], accent.map(v => v * 0.85), M.wool, 0.05, 0.05 + lean);
    if (p.scarf.length) { const S = [[0, 0], ...p.scarf.slice(1)]; for (const z of [0.18, -0.2]) for (let k = 1; k < S.length - (z < 0 ? 1 : 0); k++) cone([neckX - 0.5 + S[k - 1][0], neckY + 0.12 + S[k - 1][1], z], [neckX - 0.5 + S[k][0], neckY + 0.12 + S[k][1] + (z < 0 ? 0.1 : 0), z * (1 + k * 0.3)], 0.31 - k * 0.028, 0.29 - k * 0.028, accent, M.wool, 0.12); } part(f2);
  }
  {      // head, turned a little to the viewer
    const from = n_, tilt = p.look * 0.55 + lean * 0.4 + p.bend * 0.25 + p.hurt * -0.2, X = neckX + sin(lean) * 0.5 + 0.12, Y = neckY - 1.12, pain = Math.min(1, p.hurt), shut = p.t > p.blinkAt || p.dead > 0.5 ? 1 : pain * 0.6, S = M.skin, low = skin.map(v => v * 0.86);
    egg([-0.08, -0.34, 0], [0.95, 0.92, 0.80], skin, S, 0.1); egg([0.26, 0.20, 0], [0.60, 0.66, 0.58], skin, S, 0.34); egg([0.52, 0.64, 0], [0.25, 0.20, 0.26], skin, S, 0.24); cone([0.74, -0.32, -0.3], [0.74, -0.32, 0.3], 0.14, 0.14, skin, S, 0.16); cone([0.82, -0.18, 0], [1.01, 0.14, 0], 0.07, 0.115, skin, S, 0.12);
    for (const z of [0.32, -0.32]) { const s = Math.sign(z), c = [0.655, -0.08, z], g = [cos(p.look * 0.6), sin(p.look * 0.6), 0.34]; egg([0.50, 0.20, z], [0.29, 0.27, 0.26], skin, S, 0.26); egg([0.97, 0.19, s * 0.09], [0.085, 0.07, 0.07], low, S, 0.05); egg([-0.05, 0.02, s * 0.79], [0.19, 0.27, 0.085], skin, S, 0.05, 0.15); egg([-0.02, 0.02, s * 0.865], [0.09, 0.16, 0.035], skin.map(v => v * 0.55), S, 0.03, 0.15);
      put(c, [0.215, 0.205, 0.205], 0, 0, g, M.eye, 0, 1); cut(c, [0.240, 0.235, 0.24], low, S, 0.02, 0.10, PI / 2, mix(-0.128, 0.13, shut)); cut(c, [0.240, 0.23, 0.24], skin, S, 0.02, -0.1, -PI / 2, -0.135); for (const [u, v] of [[-0.13, 0], [0, 0.16]]) cone([0.875 - u * u * 1.6, -0.185 + shut * 0.21, z + s * u], [0.875 - v * v * 2, -0.185 + shut * 0.21 + v * 0.12, z + s * v], 0.014, 0.014, [0.012, 0.008, 0.007], M.brow, 0);
      const up = -0.42 + pain * 0.06, B = hair.map(v => v * 0.6); cone([0.90, up + 0.05 + pain * 0.07, z - s * 0.19], [0.885, up, z], 0.036, 0.046, B, M.brow, 0.02); cone([0.885, up, z], [0.70, up + 0.07, z + s * 0.23], 0.046, 0.022, B, M.brow, 0.02); }
    const lip = [skin[0] * 0.86, skin[1] * 0.62, skin[2] * 0.60]; cone([0.845, 0.40, -0.11], [0.845, 0.40, 0.11], 0.038, 0.038, lip, M.lip, 0.03); cone([0.825, 0.475 + pain * 0.05, -0.09], [0.825, 0.475 + pain * 0.05, 0.09], 0.046, 0.046, lip, M.lip, 0.03);
    if (!helm) {
      if (cut_ === 5) cut([-0.12, -0.38, 0], [0.965, 0.93, 0.825], hair.map((v, k) => mix(v, skin[k], 0.35)), M.brow, 0.02, 0, 0.55, 0.22);
      else { cut([-0.15, -0.42, 0], cut_ === 3 ? [1.0, 0.97, 0.87] : [1.05, 1.02, 0.92], hair, M.hair, 0.06, 0, 0.55, cut_ === 0 || cut_ === 3 ? 0.20 : 0.30);
        if (cut_ === 4) for (let k = 0; k < 26; k++) { const u = (k + 0.5) / 26, t = k * 2.4, y = 1 - 1.55 * u, r = Math.sqrt(1 - y * y), v = [cos(t) * r, -y, sin(t) * r]; if (v[0] * 0.85 + v[1] * 0.52 > 0.42) continue; const R = 0.27 + (k * 7 % 5) * 0.022; egg([-0.18 + v[0] * 1.0, -0.42 + v[1] * 1.0, v[2] * 0.86], [R, R, R], hair, M.hair, 0.07); }
        for (const [a, b, z, u, v, w, c, d, y, r] of TUFTS[cut_] || []) for (const s of w ? [1, -1] : [1]) { cone([a, b, z * s], [u, v, w * s], r, r * 0.86, hair, M.hair, 0.2); cone([u, v, w * s], [c + sin(p.t * 1.9 + a * 5) * 0.012 + p.hem * -0.12, d, y * s], r * 0.86, r * 0.16, hair, M.hair, 0.2); }
        for (let k = 0; k < 5; k++) { const a = -1.7 - k * 0.42, l = 0.20 + (k * 5 % 3) * 0.05, q = [-0.15 + cos(a) * 1.0, -0.42 + sin(a) * 0.98, 0.5 - k * 0.2]; cone(q, [q[0] + cos(a - 1.3) * l + p.hem * -0.4, q[1] + sin(a - 1.3) * l, q[2] * 1.15], 0.018, 0.008, hair, M.hair, 0.02); } }
    } else { const c = helm.c, m = hard(helm); if (cut_ !== 5) cone([-0.75, 0.25, 0.35], [-0.72, 0.62, 0.34], 0.2, 0.1, hair, M.hair, 0.05);
      cut([-0.10, -0.34, 0], [1.13, 1.14, 1.0], c, m, 0.02, 0, 0.60, helm.soft ? 0.34 : 0.22); if (helm.soft) { cut([-0.22, 0.30, 0], [0.88, 0.80, 0.98], c, m, 0.2, 0, 0.0, 0.40); cone([0.52, -1.12, -0.5], [0.52, -1.12, 0.5], 0.09, 0.09, c.map(v => v * 0.7), m, 0.1); }
      else { cone([0.66, -0.80, -0.55], [0.66, -0.80, 0.55], 0.12, 0.12, c, m, 0.06); cone([0.92, -0.72, 0], [1.10, 0.06, 0], 0.075, 0.06, c, m, 0.03); for (const s of [1, -1]) cone([-0.05, -0.25, s * 0.84], [0.22, 0.52, s * 0.62], 0.24, 0.12, c, m, 0.05); cone([0.45, -1.38, 0], [-0.95, -0.95, 0], 0.09, 0.09, GOLD, M.metal, 0.05); cone([-0.9, 0.1, 0], [-1.05, 0.55, 0], 0.4, 0.42, c, m, 0.1); } }
    part(from, [X, Y, tilt, -0.56]);
    const C = p.hair.length && !(helm && !helm.soft) && (cut_ === 2 || cut_ === 3) ? [[0, 0], ...p.hair.slice(1)] : null; if (C) { const f = n_, x = X - (cut_ === 2 ? 0.55 : 1.0), y = Y - (cut_ === 2 ? 0.1 : 0.45), wide = cut_ === 2 ? [0.55, 0.05, -0.45] : [0]; for (const z of wide) for (let k = 1; k < C.length - (cut_ === 3 ? 1 : 0); k++) cone([x + C[k - 1][0] + z * 0.12, y + C[k - 1][1], z], [x + C[k][0] + z * 0.12, y + C[k][1], z * 0.95], (cut_ === 2 ? 0.46 : 0.30) * (1 - (k - 1) * 0.17), (cut_ === 2 ? 0.46 : 0.30) * (1 - k * 0.17), hair, M.hair, 0.12); if (cut_ === 3) cone([x + 0.05, y - 0.02, 0], [x - 0.08, y + 0.05, 0], 0.30, 0.30, GOLD, M.metal, 0.02); part(f); }
  }
  arm(p.hand[0], p.hand[1], false, shaft, item && !hold.grip && !hold.hang ? true : hold?.both, 0.98); return { things: [item && { item, hold, at: points[1], pull: pullOf(item, p), z: hold.both ? 0.45 : points[1][2] + (hold.grip ? 0.02 : hold.hang ? 0.05 : 0.10) }, p.lit && { item: p.lit, hold: holdSide(p), at: points[0], pull: 0, z: points[0][2] - 0.04 }] };
}

// ---- painting ----

const METAL = item => { const f = item.key.split("_")[0], g = item.mat != null ? item.key : ""; if (/madeira|pedra|osso/.test(item.key) && !/^besta/.test(f)) return -9; return { espada: -0.10, picareta: -0.64, machado: -0.55, lanca: -0.88, balde: 9, coroa: 9, gancho: 9, besta: -9, bussola: 9 }[f] ?? (/^(Au|Ag|Cu|Fe|Ti|Al|Ni|Sn|Zn|Pb|aco|bronze|latao)$/.test(g || item.key) ? 9 : -9); };
const GLOW = item => /^(tocha|lampiao|cajado|balde_lava)|magma|^(essencia|nucleo|coracao|lanterna)/.test(item.key) ? 1 : 0, KIND = item => /^espada/.test(item.key) ? 1 : item.key === "tocha" ? 7 : 0;
function picture(o, item, S, pull) {
  const key = item.key + S + (/^(arco|besta)/.test(item.key) ? Math.round(pull * 14) : ""); if (key === o.key) return; o.key = key; const w = Math.round(S * 1.2), h = Math.round(S * 2.15); if (!o.pad) { o.pad = mk(w, h); o.t = gl.createTexture(); } const pad = o.pad; pad.width = w; pad.height = h; const q = pad.getContext("2d"); q.setTransform(S, 0, 0, S, S * 0.6, S * 1.45);
  const kept = glows.list; glows.list = []; delit.on = true; paintHeld(q, item, pull); delit.on = false; glows.list = kept; o.S = S;
  gl.bindTexture(gl.TEXTURE_2D, o.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pad); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
export const DAYLIGHT = { l: [0.86, 0.90, 0.96], r: [0.98, 0.97, 0.94], u: [1, 1.02, 1.06], d: [0.62, 0.58, 0.52], key: [1.15, 1.08, 0.96], to: [0.55, -0.72, 0.62] };
// g: a canvas whose units are cells and whose 0,0 lies between the feet. gear.light: as DAYLIGHT, in the world (facing right).
// gives false while the shaders are not ready, or where they cannot be: then figure() draws the flat person.
export function paintBody(g, p, look, gear = {}) {
  if (!state) begin(); if (state !== 2 || gl.isContextLost()) return false; g.save(); if (p.swim > 0.01) { g.translate(0, -5.5); g.rotate(p.turn * p.swim); g.translate(0, 5.5); } layFlat(g, p); if (p.dead) { const k = p.dead ** 2; g.translate(0, -0.8 * k); g.rotate(-1.52 * k); } const m = g.getTransform(), s = Math.hypot(m.a, m.b), flip = m.a * m.d - m.b * m.c < 0 ? -1 : 1, { things } = body(p, look, gear), held = things.filter(Boolean), light = gear.light || DAYLIGHT;
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99; for (const q of parts) { x0 = Math.min(x0, q.box[0]); y0 = Math.min(y0, q.box[1]); x1 = Math.max(x1, q.box[2]); y1 = Math.max(y1, q.box[3]); } 
  for (const o of held) { const { hold, at } = o, c = cos(hold.turn), n = sin(hold.turn), z = hold.size, box = o.box = [99, 99, -99, -99]; for (const u of [-0.6, 0.6]) for (const v of [-1.45, 0.70]) { const X = at[0] + (c * (u + hold.x) - n * (v + hold.y)) * z, Y = at[1] + (n * (u + hold.x) + c * (v + hold.y)) * z; box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y); } x0 = Math.min(x0, box[0]); y0 = Math.min(y0, box[1]); x1 = Math.max(x1, box[2]); y1 = Math.max(y1, box[3]); }
  x0 -= 3 / s; y0 -= 3 / s; x1 += 3 / s; y1 += 3 / s; const W = x1 - x0, H = y1 - y0, px = Math.min(s * 2, 1500 / Math.max(W, H)), w = Math.ceil(W * px), h = Math.ceil(H * px); if (w < 2 || h < 2) { g.restore(); return true; } const view = [x0, y0, px / w, px / h]; room(w, h);
  things.forEach((o, n) => { if (o) picture(pics[n] ||= {}, o.item, [64, 128, 256].find(q => q >= o.hold.size * px * 0.9) || 384, o.pull); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  let q = prog.part; gl.useProgram(q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, form); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n_, gl.RGBA, gl.FLOAT, rows.subarray(0, n_ * 16)); gl.uniform1i(q.at.uForm, 0); gl.uniform4fv(q.at.uView, view); gl.uniform1f(q.at.uPx, px); gl.uniform1f(q.at.uPain, Math.min(1, p.hurt)); gl.uniform1f(q.at.uDirt, p.dirt || 0); gl.uniform2f(q.at.uStain, p.blood || 0, 0);
  for (const o of parts) { gl.uniform4fv(q.at.uRect, o.box); gl.uniform4fv(q.at.uFrame, o.frame); gl.uniform2i(q.at.uSpan, o.from, o.to); gl.uniform2fv(q.at.uZ, o.z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  things.forEach((o, n) => { if (!o) return; const { item, hold, at, box } = o; q = prog.held; gl.useProgram(q.p); gl.bindTexture(gl.TEXTURE_2D, pics[n].t); gl.uniform1i(q.at.uPic, 0); gl.uniform4fv(q.at.uView, view); gl.uniform4fv(q.at.uRect, box); gl.uniform4f(q.at.uHold, at[0], at[1], hold.turn, hold.size); gl.uniform3f(q.at.uHoldZ, o.z, hold.x, hold.y); gl.uniform4f(q.at.uKind, METAL(item), KIND(item), GLOW(item), pics[n].S); gl.uniform1f(q.at.uTime, p.t % 60); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); q = prog.light; gl.useProgram(q.p); [["uA", 0], ["uB", 1], ["uC", 2]].forEach(([k, n]) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(q.at[k], n); });
  // The light stays where it is when the person turns round, swims or falls over: it is turned back into the frame of the body.
  const turn = Math.atan2(m.b, m.a * flip), c = cos(-turn), n = sin(-turn), into = ([x, y, z]) => { x *= flip; return [c * x - n * y, n * x + c * y, z]; }, sq = v => v.map(e => Math.max(0, e) ** 2.2), side = (x, y) => { const X = (c * x + n * y) * flip, Y = -n * x + c * y; return [0, 1, 2].map(k => X * X * (X > 0 ? light.r : light.l)[k] + Y * Y * (Y > 0 ? light.d : light.u)[k]); };
  gl.uniform3fv(q.at.uL, sq(side(-1, 0))); gl.uniform3fv(q.at.uR, sq(side(1, 0))); gl.uniform3fv(q.at.uU, sq(side(0, -1))); gl.uniform3fv(q.at.uD, sq(side(0, 1))); gl.uniform3fv(q.at.uKey, sq(light.key)); gl.uniform3fv(q.at.uTo, into(light.to)); gl.uniform1f(q.at.uPx, px); gl.uniform1f(q.at.uWet, p.wet || 0); gl.uniform1f(q.at.uSweat, p.sweat || 0); gl.uniform2f(q.at.uTop, x0, y0 + (h - size[1]) / px);
  const lit = held.find(o => GLOW(o.item)), main = things[0], own = lit ? lin(lit.item.tint).map(v => v * 1.5) : [0, 0, 0], tip = lit ? tipOf(lit.hold, lit.at) : [0, 0]; gl.uniform3fv(q.at.uLamp, own); gl.uniform3f(q.at.uLampAt, tip[0], tip[1], lit === things[1] && lit ? -1.4 : 1.9); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  if (main) drawTrail(g, p, main.item, main.hold, main.at); g.imageSmoothingEnabled = true; g.drawImage(canvas, 0, size[1] - h, w, h, x0, y0, w / px, h / px); g.restore(); p.tip = main ? onBody(p, tipOf(main.hold, main.at)) : null; p.sideTip = things[1] ? onBody(p, tipOf(things[1].hold, things[1].at)) : null; return true;
}
export const bodyReady = () => state === 2;
export const startBody = () => { if (!state) begin(); };
