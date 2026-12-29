// The wood of trees on the graphics card. TUBES writes into a small picture, for each point of the window,
// where on which trunk it lies (across, along, radius, angle and place in the palette). BARK, a piece of the
// shader of shaders.js, turns that into round lit wood with the bark of the species and moss on the dark side.
export const TUBES = { vertex: `#version 300 es
in vec2 aAt; in vec4 aTube; in float aSlot;
uniform vec2 uView, uCam; uniform float uZoom;
out vec3 tube; flat out vec2 kind;
void main() { tube = aTube.xyz; kind = vec2(aTube.w, aSlot); vec2 p = (aAt - uCam) * uZoom / uView * 2.0; gl_Position = vec4(p.x, -p.y, 0.0, 1.0); }`,
fragment: `#version 300 es
precision highp float; precision highp int;
in vec3 tube; flat in vec2 kind; uniform float uZoom; out uvec4 a;
void main() { if ((abs(tube.x) - 1.0) * tube.z * uZoom > (fract(kind.y) > 0.25 ? 0.55 * uZoom : 0.5)) discard;
  a = uvec4(uint(clamp(tube.x / 6.0 + 0.5, 0.0, 1.0) * 65535.0), uint(mod(tube.y, 256.0) * 255.9), uint(min(tube.z, 60.0) * 1024.0), 32768u | uint(kind.y) | uint((kind.x / 6.28318 + 0.5) * 255.0) << 5u); }` };

export const BARK = `
// The skin of a cactus: ribs that run along it from the foot to the tip, on their crests tufts of wool with spines.
// Outside the body only the spines that stand on its outline.
vec4 cactusSkin(float u, float v, float r, vec3 own, vec2 side, vec2 sunAt, vec3 light, vec3 lamp) {
  float aa = clamp(0.8 / uZoom, 0.004, 0.4), out_ = (abs(u) - 1.0) * r;
  if (out_ > 0.0) {
    float s = v / 0.62 + (u > 0.0 ? 0.5 : 0.0), id = floor(s), h = hash(vec2(id, u > 0.0 ? 3.0 : 8.0)), at = (s - id - 0.5) * 0.62, ink = 0.0;
    for (int k = 0; k < uGo * 3; k++) { float f = float(k) - 1.0, tall = 0.34 + 0.16 * fract(h * (7.0 + f)); ink = max(ink, (1.0 - smoothstep(0.0, aa * 1.2, abs(at - f * out_ * 0.55 + (h - 0.5) * 0.1) - 0.028 * (1.0 - out_ / tall))) * step(out_, tall)); }
    return vec4(vec3(0.74, 0.67, 0.50) * (light + lamp), ink * 0.9 * smoothstep(3.0, 9.0, uZoom));
  }
  float w = clamp(u, -1.0, 1.0), up = sqrt(1.0 - w * w), turn = asin(w) / 3.14159 * 6.0, id = floor(turn), f = turn - id - 0.5, crest = 0.5 + 0.5 * cos(f * 6.28318), near_ = smoothstep(2.5, 7.0, uZoom);
  float slope = sin(f * 6.28318), lit = dot(side, sunAt) * 0.46 + up * 0.36 + 0.44 + slope * sunAt.x * 0.16 * up;
  vec3 c = own * lit * (0.86 + 0.40 * smoothstep(0.0, 0.75, crest)) * (0.94 + 0.12 * noise(vec2(turn * 1.3, v * 0.6)) + 0.08 * (noise(vec2(turn * 6.0, v * 5.0)) - 0.5) * near_);
  c = mix(c, c * vec3(0.70, 0.82, 0.86), (1.0 - crest) * 0.5); vec3 seen = c * light + own * lamp;
  seen += light * uDay * pow(max(crest, 0.0), 4.0) * pow(clamp(dot(side, sunAt) + 0.25 * up, 0.0, 1.0), 2.0) * vec3(0.10, 0.12, 0.08);      // wax that shines on the crests
  float wide = max(r * up * 0.5236, 0.05), s = v / 0.92 + mod(id, 2.0) * 0.5, row = floor(s); vec2 q = vec2(f * wide, (s - row - 0.5) * 0.92); float l = length(q), ray = hash(vec2(id, row)), ink = 0.0;
  seen *= 1.0 - 0.35 * near_ * (1.0 - smoothstep(0.05, 0.26, length(q - vec2(-sunAt.x, 0.8) * 0.06)));      // the tuft sits in a small hollow and throws a shade
  float a = atan(q.y, q.x) + ray * 2.0, step_ = 6.28318 / 7.0, b = (fract(a / step_) - 0.5) * step_, tall = 0.30 + 0.10 * ray; ink = (1.0 - smoothstep(0.0, aa, abs(sin(b)) * l - 0.020 * (1.0 - l / tall))) * step(l, tall) * smoothstep(0.15, 0.5, up);
  float wool = 1.0 - smoothstep(0.045, 0.075 + aa * 0.5, length(q * vec2(1.0, 0.8)));
  seen = mix(seen, vec3(0.80, 0.73, 0.55) * (0.55 + 0.45 * up) * (light + lamp), max(ink * 0.85, wool * 0.9) * smoothstep(3.0, 9.0, uZoom));
  return vec4(seen, 1.0);
}
// Cells of Worley: how far a point is from the border between the two nearest ones. The cracks of bark run there.
float cracks(vec2 q) { vec2 b = floor(q), f = fract(q); float a1 = 9.0, a2 = 9.0; for (int j = -1; j <= uGo; j++) for (int i = -1; i <= uGo; i++) { vec2 e = vec2(i, j), d = e + 0.12 + 0.76 * hash2(b + e) - f; float l = dot(d, d); if (l < a1) { a2 = a1; a1 = l; } else a2 = min(a2, l); } return sqrt(a2) - sqrt(a1); }
vec4 bark(vec2 p, vec2 sunAt, vec3 light, vec3 lamp) {
  uvec4 b = texelFetch(uTubes, ivec2(gl_FragCoord.xy), 0); if (b.w == 0u) return vec4(0.0);
  float u = (float(b.x) / 65535.0 - 0.5) * 6.0, v = float(b.y) / 255.9, r = float(b.z) / 1024.0, a = (float((b.w >> 5u) & 255u) / 255.0 - 0.5) * 6.28318, w = clamp(u, -1.0, 1.0), up = sqrt(1.0 - w * w), near_ = smoothstep(2.5, 7.0, uZoom);
  vec4 own = uBark[b.w & 31u]; int kind = int(own.a + 0.5); if (kind == 5) { vec4 c5 = cactusSkin(u, v, r, own.rgb, vec2(cos(a), sin(a)) * w, sunAt, light, lamp); if (c5.a >= 1.0) c5.a = clamp((1.0 - abs(u)) * r * uZoom + 0.5, 0.0, 1.0); return c5; } vec2 q = vec2(asin(w) * r + 40.0, v); vec3 c = own.rgb;
  float fine = noise(q * vec2(6.0, 1.6)) - 0.5 + (uZoom > 16.0 ? (noise(q * vec2(19.0, 7.0)) - 0.5) * 0.8 * smoothstep(16.0, 40.0, uZoom) + (noise(q * vec2(67.0, 29.0)) - 0.5) * 0.7 * smoothstep(55.0, 140.0, uZoom) : 0.0), h = 0.5, burnt = smoothstep(0.02, 0.34, textureLod(uGlow, p / uSize, 2.6).a), split = kind == 0 || kind == 3 || burnt > 0.0 ? cracks((q + vec2(noise(q * 0.7) * 0.9, 0.0)) * (kind == 3 ? vec2(0.95, 0.55) : vec2(0.85, 0.27))) : 1.0;
  if (kind == 0) { float n = noise(vec2(q.x * 1.5 + noise(q * vec2(0.6, 0.5)) * 1.5, q.y * 0.26)); h = smoothstep(0.30, 0.62, n); h = min(h, smoothstep(0.02, 0.17, split)); c *= 0.62 + 0.56 * h + fine * 0.40 * near_; }
  else if (kind == 1) { float n = noise(vec2(q.x * 0.8, q.y * 2.6 + 9.0)) * 0.7 + noise(vec2(q.x * 2.0, q.y * 6.0)) * 0.3, knot = noise(q * vec2(0.5, 0.42) + 3.0); c *= 0.98 + fine * 0.10; c = mix(c, vec3(0.13, 0.12, 0.11), smoothstep(0.66, 0.72, n) * 0.75 * near_ + smoothstep(0.74, 0.80, knot) * 0.85); }
  else if (kind == 2) { float t = fract(q.y * 0.62 + w * w * 0.22 + noise(q * 0.4) * 0.25); c *= 0.82 + 0.30 * smoothstep(0.0, 0.8, t) - 0.40 * smoothstep(0.90, 0.99, t) + fine * 0.28 * near_; }
  else if (kind == 3) { vec2 g = q * vec2(1.25, 0.62) + noise(q * 0.9) * 0.9; float k = floor(g.y), x = g.x + k * 0.5; vec2 f = vec2(fract(x), fract(g.y)); float d = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y) * 1.5); h = smoothstep(0.03, 0.17, d) * smoothstep(0.0, 0.10, split); c *= (0.55 + 0.45 * h) * (0.86 + 0.34 * hash(vec2(floor(x), k))) + fine * 0.26 * near_; c = mix(c, c * vec3(1.20, 0.92, 0.76), h * 0.6); }
  else { float n = noise(q * vec2(0.5, 1.8)); c *= 0.92 + 0.14 * n + fine * 0.12 * near_; c = mix(c, c * vec3(0.80, 0.86, 0.74), smoothstep(0.55, 0.75, noise(q * vec2(0.55, 0.35) + 7.0)) * 0.7); }
  vec2 side = vec2(cos(a), sin(a)) * w; float lit = dot(side, sunAt) * 0.42 + up * 0.44 + 0.40;
  float dark_ = smoothstep(-0.1, 0.8, -side.x * sign(sunAt.x + 0.001)) * uMoss * smoothstep(0.36, 0.66, noise(q * vec2(1.2, 0.5) + 5.0) + 0.25 * noise(q * 3.0) - v * 0.004) * smoothstep(0.7, 1.6, r);
  c = mix(c, vec3(0.30, 0.42, 0.16) * (0.75 + 0.6 * noise(q * vec2(6.0, 5.0))), dark_ * 0.75);
  c *= (1.0 - 0.26 * uWet * smoothstep(0.35, 0.65, noise(vec2(q.x * 0.9, q.y * 0.12)))) * (0.70 + 0.30 * smoothstep(0.0, r * 1.9 + 0.6, v));      // rain runs down in dark streaks; where a bough begins it lies in shade
  c = mix(c, vec3(0.052, 0.046, 0.046) * (0.7 + 0.6 * h), burnt);
  // the relief of the bark as a normal: its height changes from pixel to pixel; plates and ridges shine a little, wet ones more
  vec2 rise = vec2(dFdx(h + fine * 0.35), -dFdy(h + fine * 0.35)) * min(uZoom, 24.0) * near_; vec3 nrm = normalize(vec3(side * 0.9 - rise * 0.16, 0.35 + up)), sunL = normalize(vec3(sunAt, 0.7)); float smooth_ = kind == 4 || kind == 1 ? 0.45 : 0.72;
  lit *= clamp(1.0 + dot(-rise * 0.16, sunAt) * 1.4, 0.55, 1.5) * (0.80 + 0.20 * smoothstep(0.0, 0.5, h));
  c *= lit * (light) + lamp; c += light * uDay * (shine(nrm, sunL, smooth_ - 0.22 * uWet, 0.05) * 0.8 + pow(1.0 - up, 2.5) * max(dot(normalize(side + 0.0001), normalize(sunAt)), 0.0) * vec3(0.42, 0.36, 0.25)); c += vec3(0.05, 0.07, 0.10) * pow(1.0 - up, 3.0) * uDay;
  if (burnt > 0.0) c += vec3(1.60, 0.42, 0.06) * (1.0 - smoothstep(0.015, 0.11, split)) * burnt * (0.55 + 0.45 * noise(vec2(uTime * 1.3 + q.x * 0.2, q.y * 0.3)));      // charcoal glows in its cracks
  ivec2 at = ivec2(gl_FragCoord.xy); bool within = true; for (int k = 0; k < 4; k++) if (texelFetch(uTubes, at + ivec2(k == 0 ? 2 : k == 1 ? -2 : 0, k == 2 ? 2 : k == 3 ? -2 : 0), 0).w == 0u) within = false;      // wood over wood: no sky between them
  return vec4(c, within ? 1.0 : clamp((1.0 - abs(u)) * r * uZoom + 0.5, 0.0, 1.0));
}
`;
