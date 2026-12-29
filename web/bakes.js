// Patterns that never change, painted once by the graphics card into tiles that repeat, so that shaders.js reads
// them instead of working them out for each pixel. Part 0, a square of 128 cells: grain of earth (red), stones
// in it (green: where, blue: how bright) and the relief of rock (alpha). Part 1: the net of light under waves (red) and clouds (green).
export const TILE = 128;
export const BAKE = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform float uPart, uSide;
out vec4 color;
uint bits(vec2 p) { uvec2 q = floatBitsToUint(p); uint n = q.x * 1597334677u ^ (q.y * 3812015801u + 2654435769u); n = (n ^ n >> 15) * 2246822519u; return n ^ n >> 13; }
float hash(vec2 p) { return float(bits(p) >> 8) / 16777216.0; }
vec2 hash2(vec2 p) { uint n = bits(p); return vec2(n & 65535u, n >> 16) / 65536.0; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(uNoise, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 256.0, 0.0).r; }
float relief(vec2 p) { vec2 q = p + (vec2(noise(p * 0.31), noise(p * 0.31 + 17.0)) - 0.5) * 3.0; return noise(q * vec2(0.17, 0.46)) * 0.85 + noise(q * 0.95) * 0.46 + noise(p * 2.6) * 0.16; }
float ring(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, n) + n, b = mod(i + 1.0, n) + n; return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y); }
vec2 plain(vec2 p) {      // earth, rock: each a factor around one half
  float earth = (noise(p * 1.7) - 0.5) * 0.30 + (noise(p * 4.3 + 9.0) - 0.5) * 0.26 + (noise(p * 2.6 + 3.0) - 0.5) * 0.46 + (noise(p * 7.0) - 0.5) * 0.36 + (noise(p * 0.21) - 0.5) * 0.34;
  float r0 = relief(p), slope = r0 - relief(p - vec2(0.22, 0.30)), grit = noise(p * 7.0) * 0.6 + noise(p * 13.0 + 3.0) * 0.4 - 0.5;
  float pits = (1.0 - smoothstep(0.20, 0.36, noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 1.7 + 4.0) * 0.6 + noise(mat2(0.6, 0.8, -0.8, 0.6) * p * 2.9) * 0.4)) * (0.5 + 0.5 * noise(p * 0.21));
  float seam = 1.0 - smoothstep(0.012, 0.05, abs(noise(p * vec2(0.055, 0.10) + noise(p * 0.3) * 0.5) - 0.5));      // thin cracks
  return vec2(0.5 + earth * 0.5, 0.5 * (0.90 + 0.26 * r0) * (1.0 + clamp(slope * 1.6, -0.42, 0.5)) * (1.0 - 0.40 * pits) * (1.0 + grit * 0.28) * (1.0 - 0.30 * seam));
}
// Round puffs side by side, small ones on the large ones, as on the head of a cloud.
float puffs(vec2 u) {
  float sum = 0.0, part = 0.56, n = 6.0;
  for (int o = 0; o < 4; o++) { vec2 g = u * n, k0 = floor(g); float near = 1.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = k0 + vec2(i, j), d = k + hash2(mod(k, n) + 57.0 + n) - g; near = min(near, dot(d, d)); } sum += part * (1.0 - near); part *= 0.5; n *= 2.0; }
  return sum;
}
void main() {
  if (uPart > 0.5) {
    vec2 q = gl_FragCoord.xy / uSide * 6.28318 - 250.0, i = q; float c = 1.0;
    for (int n = 1; n < 5; n++) { float s = 23.0 * (1.0 - 3.5 / float(n)); i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + s) * 200.0), q.y / (cos(i.y + s) * 200.0))); }
    vec2 u = gl_FragCoord.xy / uSide; u += (vec2(ring(u * 7.0, 7.0), ring(u * 7.0 + 3.0, 7.0)) - 0.5) * 0.16 + (vec2(ring(u * 19.0, 19.0), ring(u * 19.0 + 5.0, 19.0)) - 0.5) * 0.05; float cloud = ring(u * 5.0, 5.0) * 0.50 + ring(u * 11.0, 11.0) * 0.26 + ring(u * 23.0, 23.0) * 0.13 + ring(u * 47.0, 47.0) * 0.07 + ring(u * 95.0, 95.0) * 0.04;
    color = vec4(clamp(pow(abs(1.17 - pow(c / 5.0, 1.4)), 8.0), 0.0, 1.0), cloud, clamp(puffs(gl_FragCoord.xy / uSide), 0.0, 1.0), 1.0); return;
  }
  vec2 p = gl_FragCoord.xy / uSide * 128.0, s = smoothstep(114.0, 128.0, p);      // the edges fade into the next tile
  vec2 a = plain(p); if (s.x > 0.0) a = mix(a, plain(p - vec2(128.0, 0.0)), s.x);
  if (s.y > 0.0) { vec2 b = plain(p - vec2(0.0, 128.0)); if (s.x > 0.0) b = mix(b, plain(p - 128.0), s.x); a = mix(a, b, s.y); }
  const float N = 25.0; float size = 128.0 / N, best = 0.0, shine = 0.5;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 k = floor(p / size) + vec2(i, j), id = mod(k, N), h = hash2(id + 31.0); if (hash(id + 7.7) < 0.60) continue;
    vec2 q = p - (k + 0.2 + h * 0.6) * size; float r = 0.40 + 1.25 * h.x * h.y, t = h.x * 6.28; vec2 m = mat2(cos(t), -sin(t), sin(t), cos(t)) * q; m.y *= 1.45;
    float e = length(m) / r * (0.88 + 0.24 * noise(q * 1.3 + id)), in_ = 1.0 - smoothstep(0.92, 1.0, e);
    if (in_ > best) { best = in_; shine = (0.55 + 0.25 * h.y) * (0.82 - 0.44 * q.y / r - 0.18 * q.x / r) * (0.84 + 0.32 * noise(p * 5.0)) * (1.0 - 0.35 * smoothstep(0.75, 1.0, e)); }
  }
  color = vec4(a.x, best, clamp(shine, 0.0, 1.0), a.y);
}`;
