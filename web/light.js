// Light, in two halves. SURFACE is a piece of the shader of shaders.js: normals from the relief of a material, how
// rough it is, soft shadows that point away from the sun, light through leaves. The passes after it work on the
// finished picture, which holds light beyond white: AIR (fog with shafts, at a quarter of the size), DOWN and UP
// (the bloom of what shines) and FINAL (the mirror of still water, fog, bloom and the ACES curve of film).

export const SURFACE = `
// How much stands between a place and the sun: a cone that widens with the distance, so a shadow is sharp at its
// foot and soft far away. The mips of the mask are the cone.
float covers(vec2 q, float lod) { vec4 m = textureLod(uMask, q / uSize, lod); return m.r + m.b * 0.8; }
float shadow(vec2 p, vec2 to) {
  vec2 dir = normalize(to); float s = 1.0, d = 1.1;
  for (int k = 0; k < 9; k++) { vec2 q = p + dir * d; if (q.y < 0.0) break; s *= 1.0 - 0.60 * smoothstep(0.16, 0.90, covers(q, log2(1.0 + d * 0.34))); d *= 1.52; }
  return smoothstep(0.04, 0.96, s);
}
// Leaves that the light crosses on its way: how much of it is left.
float through(vec2 p, vec2 to) { vec2 dir = normalize(to); float s = 0.0; for (int k = 0; k < 4; k++) { float d = 1.0 + float(k) * 2.4; s += textureLod(uMask, (p + dir * d) / uSize, 0.8 + float(k) * 0.5).b; } return exp(-s * 0.62); }
// The shine of a surface (GGX): rough ones spread it wide and faint; at a grazing angle all of them reflect more.
float shine(vec3 n, vec3 l, float rough, float f0) {
  vec3 h = normalize(l + vec3(0.0, 0.0, 1.0)); float a = rough * rough, a2 = a * a, nh = max(dot(n, h), 0.0), k = nh * nh * (a2 - 1.0) + 1.0;
  return min(3.0, a2 / (k * k) * 0.25 * (f0 + (1.0 - f0) * pow(1.0 - max(n.z, 0.0), 5.0)) * max(dot(n, l), 0.0));
}
`;

const HEAD = `#version 300 es
precision highp float;
out vec4 color;
`, PLACE = `
uniform sampler2D uMask, uLines, uNoise;
uniform vec2 uView, uCam, uSize, uFrom; uniform vec3 uSky; uniform float uZoom, uTime, uHour, uDay, uHorizon;
#define P (p + uFrom)
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(uNoise, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 256.0, 0.0).r; }
vec2 place() { return uCam + (vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y) - uView * 0.5) / uZoom; }
`;

// Fog lies on the ground and thins with height; what stands in the way of the sun throws shafts of shade through
// it. Water is a fog too, a clear one. rgb: light it adds, alpha: how much of the picture it hides.
export const AIR = HEAD + PLACE + `
uniform sampler2D uLight, uDepth;
uniform float uMist, uGrey, uIndoor; uniform vec4 uCloud[9]; uniform int uClouds;
void main() {
  vec2 p = place(), uv = p / uSize; color = vec4(0.0); if (uIndoor > 0.5 || p.x < 0.0 || p.x > uSize.x || p.y > uSize.y) return;
  vec4 what = textureLod(uMask, uv, 1.2), row = textureLod(uLines, vec2(uv.x, 0.5), 0.0); float ang = (uHour - 0.25) * 6.28318, up = sin(ang);
  vec2 dir = normalize(vec2(-cos(ang) * 0.9, -0.85));
  float high = max(0.0, row.b - p.y), dusk = exp(-pow((up - 0.04) / 0.2, 2.0)), depth = textureLod(uDepth, uv, 0.0).r * 255.0, wet = smoothstep(0.25, 0.75, what.a);
  float seen = 1.0, d = 1.0 + 2.0 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));      // the start differs from point to point, so no bands show
  for (int k = 0; k < 14; k++) { vec2 q = p + dir * d; if (q.y < 0.0) break; vec4 m = textureLod(uMask, q / uSize, log2(1.0 + d * 0.16)); seen *= 1.0 - 0.36 * smoothstep(0.10, 0.80, m.r + m.b * 0.85); d += 2.2 + float(k) * 0.75; }
  float gap = 0.0; for (int k = 0; k < uClouds; k++) { vec4 b = uCloud[k]; float far = p.y - b.y; if (far < 0.0) continue; float x = p.x - dir.x / dir.y * far - b.x + (noise(vec2(P.x * 0.05, 3.0 + float(k))) - 0.5) * 9.0, half_ = b.z * 0.40; gap = max(gap, smoothstep(half_ + 3.0 + far * 0.10, half_ - 5.0, abs(x))); }
  float shaft = uClouds > 0 ? (1.0 - gap) * smoothstep(0.0, 1.0, float(uClouds)) : 0.0; seen *= 1.0 - 0.62 * gap;      // clouds throw their shade through the haze, and between them stand beams
  float near = length(p - vec2(uSky.x - uSky.y * cos(ang) * 0.42, uHorizon - uSky.z * (0.02 + up * 0.84))) / max(170.0, uSky.z * 1.3);      // as skyAt() of shaders.js
  float roll = noise(P * vec2(0.035, 0.09) + vec2(uTime * 0.05, 0.0)) * 0.6 + noise(P * vec2(0.09, 0.21) - vec2(uTime * 0.04, uTime * 0.02)) * 0.4;
  float dens = (uMist * exp(-high / 20.0) * (0.35 + 1.3 * roll) + (0.02 + uMist * 0.14 + 0.045 * shaft * uDay * (0.4 + 0.6 * dusk)) * exp(-high / 90.0)) * smoothstep(5.0, -1.0, p.y - row.a) * (1.0 - 0.72 * smoothstep(0.3, 0.9, what.r)) * (1.0 - 0.45 * what.b);
  vec3 sunny = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.66, 0.42), dusk) * smoothstep(-0.12, 0.35, up) * (1.0 - uGrey * 0.75), air = mix(vec3(0.07, 0.11, 0.18), mix(vec3(0.62, 0.74, 0.80), vec3(0.72, 0.60, 0.60), dusk * 0.6), uDay);
  float phase = 0.30 + 1.10 * exp(-near * 2.6);      // haze shines most around the sun
  vec3 lamp = textureLod(uLight, uv, 0.0).gba * 1.4; dens = clamp(dens, 0.0, 0.85) * (1.0 - wet);
  color = clamp(vec4((air * (0.62 + 0.30 * seen) + sunny * seen * phase * 0.62 + lamp) * dens, dens * 0.92), vec4(0.0), vec4(4.0, 4.0, 4.0, 1.0));
  if (wet > 0.01) {      // beams that the waves cut out of the light; they move with the swell and end where something shades them
    float side = P.x - P.y * dir.x / dir.y * 0.62, beam = smoothstep(0.42, 0.80, noise(vec2(side * 0.11 + uTime * 0.10, uTime * 0.13)) * 0.65 + noise(vec2(side * 0.31 - uTime * 0.14, 7.0 + uTime * 0.09)) * 0.35);
    float in_ = wet * exp(-depth / 46.0) * smoothstep(0.0, 5.0, depth) * uDay * (1.0 - uGrey * 0.7); color.rgb += vec3(0.42, 0.86, 0.80) * in_ * seen * (0.03 + 0.42 * beam) + textureLod(uLight, uv, 0.0).gba * wet * 0.10; color.a += in_ * 0.05;
  }
}`;

// Bloom: only what gives light (alpha) or is brighter than white passes; each level is half the size of the one before.
export const DOWN = HEAD + `
uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst;
vec3 take(vec2 at) { vec4 t = textureLod(uFrom, at, 0.0); if (uFirst < 0.5) return t.rgb; t.rgb *= uFirst; float top = max(t.r, max(t.g, t.b)); return min(t.rgb, vec3(6.0)) * clamp(max(t.a, smoothstep(1.02, 1.7, top)), 0.0, 1.0); }
void main() { vec2 at = gl_FragCoord.xy * 2.0 * uStep, s = uStep; color = vec4((take(at) * 4.0 + take(at + s) + take(at - s) + take(at + vec2(s.x, -s.y)) + take(at + vec2(-s.x, s.y))) / 8.0, 1.0); }`;
export const UP = HEAD + `
uniform sampler2D uFrom; uniform vec2 uStep; uniform float uGain;
void main() { vec2 at = gl_FragCoord.xy * 0.5 * uStep, s = uStep; vec3 c = textureLod(uFrom, at, 0.0).rgb * 4.0;
  for (int k = 0; k < 4; k++) { vec2 e = k == 0 ? vec2(s.x, 0.0) : k == 1 ? vec2(-s.x, 0.0) : k == 2 ? vec2(0.0, s.y) : vec2(0.0, -s.y); c += textureLod(uFrom, at + e, 0.0).rgb * 2.0; }
  c += textureLod(uFrom, at + s, 0.0).rgb + textureLod(uFrom, at - s, 0.0).rgb + textureLod(uFrom, at + vec2(s.x, -s.y), 0.0).rgb + textureLod(uFrom, at + vec2(-s.x, s.y), 0.0).rgb;
  color = vec4(clamp(c / 16.0 * uGain, vec3(0.0), vec3(60.0)), 1.0); }`;

// Puts the picture together: the world (uSheet), animals and things (uArt), air, bloom and the light around. far is the
// step in points at which it looks for shades and edges, so they keep their size on the things when the view comes near.
export const FINAL = HEAD + PLACE.replace(/vec2 place.*\n/, "") + `
uniform sampler2D uSheet, uAir, uBloom, uArt, uGlowing, uTrail; uniform mediump sampler3D uGrade; uniform vec2 uAirSize; uniform vec4 uBoom[4], uHot[4]; uniform vec2 uFull; uniform float uRaw, uFx, uWind, uSpan, uDot, uIndoor, uSea;
// The curve of film (ACES, fitted by K. Narkowicz), on real light; the exposure keeps the middle tones where they were.
vec3 film(vec3 c) { vec3 x = pow(max(c, 0.0), vec3(2.2)) * 0.74; x = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14) * 1.17; return pow(clamp(x, 0.0, 1.0), vec3(1.0 / 2.2)); }
// Lights are added as real light, not as numbers of the screen: a faint one beside a strong one hardly counts.
vec3 join(vec3 a, vec3 b) { return pow(pow(max(a, 0.0), vec3(2.2)) + pow(max(b, 0.0), vec3(2.2)), vec3(1.0 / 2.2)); }
float bayer(ivec2 p) { int x = p.x & 3, y = p.y & 3, v = x ^ y; return (float(((v & 1) << 3) | ((y & 1) << 2) | (v & 2) | ((y & 2) >> 1)) + 0.5) / 16.0 - 0.5; }
float grain(vec2 p) { uvec2 q = floatBitsToUint(p); uint n = q.x * 1597334677u ^ (q.y * 3812015801u + 2654435769u); n = (n ^ n >> 15) * 2246822519u; return float((n ^ n >> 13) >> 8) / 16777216.0; }      // whole numbers: the same on every card
vec4 art(ivec2 k) { vec4 a = texelFetch(uArt, clamp(k, ivec2(0), ivec2(uView) - 1), 0); return a; }
// The same picture softened, for shades and volumes that are many dots wide from near: soft_ is the step of nearness it is read at.
float soft_ = 0.0;
vec4 wide(ivec2 k) { return soft_ < 0.01 ? art(k) : textureLod(uArt, (vec2(clamp(k, ivec2(0), ivec2(uView) - 1)) + 0.5) / uView, soft_); }
vec3 seen(ivec2 k) { vec4 a = art(k); return min(texelFetch(uSheet, clamp(k, ivec2(0), ivec2(uView) - 1), 0).rgb * uSpan, vec3(2.5)) * (1.0 - a.a) + a.rgb; }
float wetAt(ivec2 k) { vec2 q = uCam + (vec2(float(k.x) + 0.5, uView.y - float(k.y) - 0.5) - uView * 0.5) / uZoom; return textureLod(uMask, q / uSize, 0.0).a; }
void main() {
  ivec2 k = ivec2(gl_FragCoord.xy / uDot); vec2 at = gl_FragCoord.xy / uFull; vec3 struck = vec3(0.0); float eye = 1.0; float far = clamp(uZoom * 0.24, 1.0, 62.0); soft_ = max(0.0, log2(far / 4.0));
  if (uRaw < 0.5) {
    // An explosion sends a ring through the picture that bends what is behind it, and lights its place for a moment.
    for (int j = 0; j < 4; j++) { vec4 b = uBoom[j]; if (b.w <= 0.0) continue; vec2 mid = (b.xy - uCam) * uZoom + uView * 0.5; mid.y = uView.y - mid.y; vec2 d = vec2(k) - mid; float l = length(d) + 0.01, big = sqrt(b.w), ring = (4.0 + b.z * 150.0) * uZoom, wide = (5.0 + big) * uZoom * 0.6, on = exp(-pow((l - ring) / wide, 2.0)) * exp(-b.z * 4.5);
      k -= ivec2(round(d / l * on * min(7.0, 1.5 + big * 0.7))); struck += vec3(1.0, 0.80, 0.52) * exp(-l * l / pow((8.0 + big * 5.0) * uZoom, 2.0)) * exp(-b.z * 16.0) * min(0.85, 0.20 + big * 0.08) + vec3(0.5, 0.6, 0.7) * on * 0.10;
      eye *= 1.0 - 0.26 * min(1.0, big / 6.0) * smoothstep(0.04, 0.11, b.z) * (1.0 - smoothstep(0.12, 0.42, b.z)) * (1.0 - smoothstep(0.5, 1.1, length(mid - uView * 0.5) / uView.x)); }      // the eye shuts a little after the flash and opens again
    // Over a fire the air trembles.
    for (int j = 0; j < 4; j++) { vec4 b = uHot[j]; if (b.w <= 0.0) continue; vec2 q = uCam + (vec2(float(k.x), uView.y - float(k.y)) - uView * 0.5) / uZoom - b.xy; float up = -q.y / b.w; if (up < 0.0 || up > 1.0 || abs(q.x) > b.z * 1.6) continue;
      float on = smoothstep(0.0, 0.25, up) * smoothstep(1.0, 0.45, up) * smoothstep(b.z * 1.6, b.z * 0.4, abs(q.x)); k.x += int(round(((noise(vec2(q.x * 0.7 + b.x, q.y * 0.9 + uTime * 5.0)) - 0.5) * 0.62 + (noise(vec2(q.x * 1.9, q.y * 2.3 + uTime * 8.0)) - 0.5) * 0.28) * on * uZoom)); }
    // Moving water bends the light: what is seen through it sways by a dot or two.
    if (uIndoor < 0.5 && wetAt(k) > 0.6) { vec2 w5 = uFrom + uCam + (vec2(k) - uView * 0.5) / uZoom * vec2(1.0, -1.0); float py = -w5.y, sway = sin(py * 0.75 + uTime * 1.3 + noise(vec2(w5.x * 0.12, py * 0.2)) * 5.0) * 0.9 + (noise(vec2(w5.x * 0.3, py * 0.6 - uTime * 0.7)) - 0.5) * 1.4; ivec2 o = k + ivec2(int(round(sway * min(far, 5.0 + (far - 5.0) * 0.35))), 0); if (wetAt(o) > 0.6) k = o; }
  }
  vec4 t = texelFetch(uSheet, clamp(k, ivec2(0), ivec2(uView) - 1), 0); vec3 c = t.rgb * uSpan; vec4 own = art(k); { float top = max(c.r, max(c.g, c.b)); if (top > 1.0) c *= (1.0 + 0.30 * (1.0 - exp(1.0 - top))) / top * mix(vec3(1.0), vec3(1.0, 0.90, 0.62), t.a * smoothstep(1.0, 2.5, top) * step(c.b, c.r)); }      // the hottest fire is yellow, not a white hole
  if (uRaw > 0.5) { color = vec4(c * (1.0 - own.a) + own.rgb, 1.0); return; }
  vec2 p = uCam + (vec2(float(k.x) + 0.5, uView.y - float(k.y) - 0.5) - uView * 0.5) / uZoom; bool inside = p.x > 0.0 && p.x < uSize.x && p.y > (uIndoor > 0.5 ? 0.0 : 2.4) && p.y < uSize.y; float wet = inside ? smoothstep(0.35, 0.85, textureLod(uMask, p / uSize, 0.0).a) : 0.0;
  float line = -99.0; if (inside) { vec4 l8 = texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0), l7 = textureLod(uLines, vec2(p.x / uSize.x, 0.5), 0.0); if (l8.x > 0.0) line = abs(l7.x - l8.x) < 5.0 ? l7.x + l7.y : l8.x + l8.y; }      // the line of the water between the columns
  if (inside && uIndoor < 0.5) {      // what is wet ends at the waves, not at the flat row of the cells
    vec4 l9 = texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0); if (l9.x > 0.0 && abs(p.y - l9.x) < 6.0) wet = smoothstep(-0.25, 0.25, p.y - line) * (1.0 - smoothstep(0.2, 0.7, textureLod(uMask, p / uSize, 0.0).r));
  }
  if (uFx > 0.5 && inside) {
    // Still water is a mirror, most at a flat angle (Fresnel): what stands above its line is seen below it, drawn out and shaken by the waves.
    vec4 line2 = texelFetch(uLines, ivec2(p.x, 0), 0); float d = p.y - line;
    if (line2.x > 0.0 && d > 0.0 && d < 26.0 && wet > 0.0) {
      float swing = 0.25 + 0.20 * abs(uWind), push = (noise(vec2(P.x * 0.55, P.y * 2.1 - uTime * 0.9)) - 0.5) * (0.5 + d * 0.30) * swing * 2.2 + (noise(vec2(P.x * 1.7, P.y * 4.3 + uTime * 1.3)) - 0.5) * 0.5 * swing;
      vec2 q = (vec2(p.x + push, line - 0.5 - d * 1.9) - uCam) * uZoom + uView * 0.5, s = q / uView;
      float edge = smoothstep(0.0, 0.05, s.x) * smoothstep(1.0, 0.95, s.x) * smoothstep(0.0, 0.07, s.y), fresnel = 0.03 + 0.80 * pow(1.0 - d / (d + 7.0), 2.6);
      if (edge > 0.0) c = mix(c, seen(ivec2(q.x, uView.y - q.y)) * vec3(0.84, 0.95, 0.98), fresnel * edge * wet * smoothstep(0.0, 0.6, d));
    }
  }
  float ang = (uHour - 0.25) * 6.28318; vec2 sunK = normalize(vec2(-cos(ang) * 0.9, 0.85)); vec4 here = inside ? textureLod(uMask, p / uSize, 0.0) : vec4(0.0); float firm = here.r;
  {
    // animals and things throw a soft shadow away from the sun on what lies behind them, and darken the corner where they stand
    float thrown = 0.0, close = 0.0; for (int j = 1; j < 6; j++) thrown += wide(k + ivec2(sunK * float(j) * 1.9 * far)).a * (1.15 - float(j) * 0.17); for (int j = 0; j < 4; j++) close += wide(k + ivec2(vec2(j < 2 ? 2 : -2, (j & 1) == 0 ? 2 : -2) * far)).a;
    c *= 1.0 - (firm + here.b * 0.95) * (0.40 * clamp(thrown / 3.0, 0.0, 1.0) * (0.3 + 0.7 * uDay) + 0.045 * close);
    if (own.a > 0.004) {      // volume: the edge that looks at the sun is lit, the other lies in cool shade
      vec2 g = vec2(0.0); for (int j = 1; j < 4; j++) { int e = j * 2 - 1; e = int(float(e) * far + 0.5); g += vec2(wide(k - ivec2(e, 0)).a - wide(k + ivec2(e, 0)).a, wide(k - ivec2(0, e)).a - wide(k + ivec2(0, e)).a); }
      float l = clamp(dot(g, sunK) * 0.36, -1.0, 1.0) * (0.35 + 0.65 * uDay); own.rgb *= l > 0.0 ? vec3(1.0) + vec3(0.38, 0.34, 0.24) * l : vec3(1.0) + vec3(0.34, 0.30, 0.20) * l;
      own.rgb += vec3(0.13, 0.12, 0.08) * smoothstep(0.55, 1.0, l) * uDay * own.a;
      // light that the place throws back: green among leaves, warm over sand, blue in the sea; most on the shaded side
      vec3 env = vec3(0.0); for (int j = 0; j < 6; j++) { float a6 = float(j) * 1.0472 + 0.4; ivec2 q = k + ivec2(vec2(cos(a6), sin(a6)) * (j % 2 == 0 ? 9.0 : 16.0) * far); vec4 a = wide(q); env += mix(min(texelFetch(uSheet, clamp(q, ivec2(0), ivec2(uView) - 1), 0).rgb * uSpan, vec3(1.0)), a.rgb, a.a); }
      env /= 6.0; float lum = max(dot(env, vec3(0.30, 0.55, 0.15)), 0.02); own.rgb = own.rgb * mix(vec3(1.0), clamp(env / lum, vec3(0.55), vec3(1.5)), mix(0.12, 0.24, smoothstep(0.03, -0.03, l))) + env * mix(0.03, 0.07, smoothstep(0.03, -0.03, l)) * own.a;
    }
  }
  // under water things take the colour of the water, more with the depth
  float under = 0.0; if (wet > 0.0) { vec4 l = texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0); under = max(0.0, l.x > 0.0 ? p.y - l.x - l.y : l.x > -60.0 ? p.y - l.y : min(p.y * 0.4, 6.0)); }      // without a line it is a thin run of water
  // A coral stands half before water and half before rock: one colour for the whole of it, by the water around it.
  float dip = wet; if (own.a > 0.0 && inside) dip = max(wet, smoothstep(0.04, 0.16, max(textureLod(uMask, p / uSize, 4.0).a, textureLod(uMask, (p - vec2(0.0, 12.0)) / uSize, 3.0).a)) * step(0.5, texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0).x)); if (dip > wet) { float l5 = texelFetch(uLines, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0).x; under = max(0.0, p.y - l5); if (under <= 0.0) dip = wet; }
  own.rgb = mix(own.rgb, own.rgb * vec3(0.62, 0.90, 1.06) + vec3(0.0, 0.03, 0.07) * own.a, dip * (0.35 + 0.45 * smoothstep(0.0, 90.0, under)) * (1.0 - 0.45 * uSea));
  // What drifts in clear water: specks that sink, and here and there a string of bubbles. Both have their place in the
  // world, so they stay there when the view moves or comes nearer. The shape is measured from the middle of each.
  if (uFx > 0.5 && wet > 0.5 && uIndoor < 0.5) { vec2 w6 = uCam + (vec2(floor(gl_FragCoord.x / uDot) + 0.5, uView.y - floor(gl_FragCoord.y / uDot) - 0.5) - uView * 0.5) / uZoom;
  for (int n = 0; n < 2; n++) {
    float f = float(n), cell_ = 8.0 - f * 2.5; vec2 q = w6 + vec2(sin(uTime * 0.23 + f) * 1.4, -uTime * (0.6 + f * 0.3)), id = floor(q / cell_), spot = (id + 0.1 + 0.8 * vec2(grain(id + 3.0), grain(id + 7.0))) * cell_, o = abs(q - spot) * uZoom; float r = grain(id + f * 31.0);
    if (r > 0.45 && max(o.x, o.y) < 0.5) c += vec3(0.20, 0.34, 0.34) * (0.35 + 0.65 * fract(r * 37.0)) * (0.55 + 0.45 * uDay) * smoothstep(3.0, 14.0, under) * smoothstep(0.8, 2.4, uZoom);
    float lane = floor(w6.x / 27.0 + f * 0.5); if (grain(vec2(lane, 5.0 + f)) < 0.84) continue; float rise = 5.0 + f * 1.5, row = floor((w6.y + uTime * rise) / 6.5);
    for (int j = -1; j < 2; j++) {
      float m = mod(row + float(j), 256.0), h = grain(vec2(m, lane + 11.0)), g = grain(vec2(m, lane + 47.0)); if (h < 0.3) continue;
      vec2 mid = vec2((lane - f * 0.5 + 0.2 + 0.6 * grain(vec2(lane, 2.0))) * 27.0 + sin(uTime * 1.7 + g * 40.0) * 0.8, (row + float(j) + 0.5 + 0.5 * (g - 0.5)) * 6.5 - uTime * rise), e = floor((w6 - uCam) * uZoom + 0.01) - floor((mid - uCam) * uZoom); float big = floor((0.24 + 0.40 * g) * uZoom + 0.5), l = length(e), corner = -max(1.0, floor(big * 0.5));      // the middle is a dot: every ring is even
      if (l < big + 0.35 && under > 4.0) c = mix(c, vec3(0.70, 0.94, 0.98), big < 1.5 ? (l < 0.5 ? 0.55 : 0.28) : max(abs(e.x - corner), abs(e.y - corner)) < max(0.5, big * 0.16) ? 0.85 : l > big - 0.42 - big * 0.02 ? 0.42 : 0.12);
    }
  } }
  c = c * (1.0 - own.a) + own.rgb;
  // The flash of an explosion on what looks at it: most at once, then falling off by a power. On the way to it matter, trunks
  // and animals stop the light, so all shades leap outwards from it.
  { vec4 b = uBoom[0]; float now9 = b.w > 0.0 ? exp(-b.z * 6.5) * min(2.6, 0.7 + sqrt(b.w) * 0.30) : 0.0; if (now9 > 0.02) {
    float d = length(p - b.xy), wide_ = 9.0 + sqrt(b.w) * 5.5, near9 = now9 / (1.0 + d * d / (wide_ * wide_)); if (near9 > 0.012) {
      float stop = -3.6, pace9 = max(1.0, d / 18.0); vec2 to = (b.xy - p) / max(d, 0.01), q = p + to * pace9 * (0.4 + 0.6 * grain(vec2(k)));
      for (int j = 0; j < 18; j++) { if (float(j) * pace9 > d - 2.0) break; vec4 m = textureLod(uMask, q / uSize, 1.0); vec2 s = (q - uCam) * uZoom / uView + 0.5; stop += (m.r + m.g * 0.5 + m.b * 0.45 + (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 ? textureLod(uArt, vec2(s.x, 1.0 - s.y), 2.0).a * 0.35 : 0.0)) * pace9; q += to * pace9; }
      near9 *= exp(-0.55 * max(0.0, stop)); c = join(c, (c * 5.0 + 0.10 * (firm + own.a)) * near9 * mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.86, 0.64), exp(-b.z * 8.0)) * (1.0 - t.a)); } } }
  // light that came the long way round (glow.js), on what it meets and a little in the air
  if (uFx > 0.5) { vec3 come = clamp(textureLod(uGlowing, at, 0.0).rgb, vec3(0.0), vec3(60.0)); vec3 more = (c * 6.0 + 0.10) * come / (1.0 + 0.8 * max(come.r, max(come.g, come.b))) * (1.0 - t.a) * (1.0 - 0.55 * uDay * (1.0 - uIndoor)); c = join(c, more * 1.2); }
  if (uFx > 0.5) {       // fog is worked out coarsely: of its four dots around, those count that lie on the same kind of thing as this one
      vec2 g = at * uAirSize - 0.5, f = fract(g); vec4 air = vec4(0.0); float all4 = 0.0, me = wet - firm;
      for (int j = 0; j < 4; j++) { vec2 o = vec2(j & 1, j >> 1), a4 = (floor(g) + o + 0.5) / uAirSize; vec4 m = textureLod(uMask, (uCam + (vec2(a4.x, 1.0 - a4.y) - 0.5) * uView / uZoom) / uSize, 0.0); float w = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y) * exp(-abs(smoothstep(0.35, 0.85, m.a) - m.r - me) * 5.0) + 1e-4; air += textureLod(uAir, a4, 0.0) * w; all4 += w; }
      air /= all4; c = c * (1.0 - air.a) + air.rgb; }
  vec4 trail = textureLod(uTrail, at, 0.0); vec3 halo = textureLod(uBloom, at, 0.0).rgb * 0.085; c = join(c, 1.25 * (halo / (1.0 + 1.6 * max(halo.r, max(halo.g, halo.b))) * (1.0 - 0.75 * t.a) + trail.rgb * trail.a * 0.45 + struck));
  c *= mix(1.13, 0.98, uDay) * eye;      // the eye gets used to the night. By the hour, never by what is in view: a place keeps its light when one comes nearer
  c = mix(c, film(c), 0.86);
  if (uSea < 0.5) c = mix(c, c * mix(vec3(0.90, 1.12, 1.06), vec3(0.62, 0.84, 1.12), smoothstep(4.0, 110.0, under)), wet * (1.0 - uIndoor) * 0.8);
  { float tone = dot(c, vec3(0.30, 0.55, 0.15)), night = (1.0 - uDay) * (1.0 - uIndoor);      // by the moon there is little colour, and the dark is a deep blue, never black
    c = mix(c, tone * vec3(0.78, 0.94, 1.24), 0.26 * night * (1.0 - smoothstep(0.30, 0.75, tone)) * (1.0 - t.a)); c += vec3(0.010, 0.017, 0.036) * (1.0 - smoothstep(0.0, 0.14, tone)); }
  c = textureLod(uGrade, clamp(c, 0.0, 1.0) * (23.0 / 24.0) + 0.5 / 24.0, 0.0).rgb;
  vec2 v = at - 0.5; c *= 1.0 - dot(v, v) * 0.08;
  color = vec4(clamp(c, 0.0, 1.0) + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5) / 170.0, 1.0);
}`;
