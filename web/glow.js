// Light that travels through the picture: radiance cascades (after A. Sannikov). Every probe asks in some directions
// what light comes from there; near probes stand close together and ask few directions over a short way, far ones stand
// apart and ask many. Each cascade is merged into the one before it, so that shadows are sharp near their edge and
// soft far away, and light takes the colour of the glass, water or leaves it crosses.
const HEAD = `#version 300 es
precision highp float;
out vec4 color;
`;
export const CASCADES = 5;
// What each dot of the field is, by alpha: 0 air, 0.25 lets coloured light through (rgb: which), 0.5 shines (rgb), 1 stops it.
export const SEED = HEAD + `
uniform sampler2D uSheet, uMask; uniform vec2 uView, uCam, uSize, uField; uniform float uZoom, uSpan;
void main() {
  vec2 at = gl_FragCoord.xy / uField; vec4 best = vec4(0.0);
  for (int j = 0; j < 4; j++) { vec4 t = textureLod(uSheet, at + (vec2(j & 1, j >> 1) - 0.5) * 0.5 / uField, 0.0); if (t.a > best.a) best = t; }
  if (best.a > 0.2) { color = vec4(min(best.rgb * uSpan, vec3(4.0)) * best.a, 0.5); return; }
  vec2 p = uCam + (vec2(at.x, 1.0 - at.y) - 0.5) * uView / uZoom; if (p.x < 0.0 || p.y < 0.0 || p.x > uSize.x || p.y > uSize.y) { color = vec4(0.0); return; }
  vec4 m = textureLod(uMask, p / uSize, 0.0); vec3 own = max(textureLod(uSheet, at, 0.0).rgb * uSpan, vec3(0.0)); own /= max(0.02, max(own.r, max(own.g, own.b)));
  if (m.r > 0.5) color = vec4(0.0, 0.0, 0.0, 1.0);
  else if (m.g > 0.4) color = vec4(mix(vec3(1.0), own * own, 0.55), 0.25);
  else if (m.a > 0.4) color = vec4(0.952, 0.985, 0.994, 0.25);
  else if (m.b > 0.4) color = vec4(own * 0.86, 0.25);
  else color = vec4(0.0);
}`;
export const CASCADE = HEAD + `
uniform sampler2D uSeed, uNext; uniform vec2 uField; uniform float uLevel; uniform int uGo;
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); int q = 2 << int(uLevel), side = 1 << int(uLevel); ivec2 probe = px / q, bin = px % q; int dir = bin.x + bin.y * q, many = q * q;
  float turn = (float(dir) + 0.5) / float(many) * 6.283185, near = (pow(4.0, uLevel) - 1.0) / 3.0, far = near + pow(4.0, uLevel); vec2 way = vec2(cos(turn), sin(turn)), from = (vec2(probe) + 0.5) * float(side);
  vec3 light = vec3(0.0), left = vec3(1.0); float pace = max(1.0, float(side) * 0.5);
  for (float d = near; d < far * float(uGo); d += pace) {
    vec2 at = from + way * (d + 0.5); if (at.x < 0.0 || at.y < 0.0 || at.x >= uField.x || at.y >= uField.y) { left = vec3(0.0); break; }
    vec4 s = texelFetch(uSeed, ivec2(at), 0); if (s.a > 0.9) left *= pow(0.80, pace); else if (s.a > 0.4) { light += left * s.rgb; left = vec3(0.0); break; } else if (s.a > 0.1) left *= pow(clamp(s.rgb, vec3(0.001), vec3(1.0)), vec3(pace));
    if (left.r + left.g + left.b < 0.02) break;
  }
  if (int(uLevel) < ${CASCADES - 1} && left.r + left.g + left.b > 0.02) {
    int q2 = q * 2; vec2 at = from / float(side * 2) - 0.5; ivec2 base = ivec2(floor(at)), most = ivec2(uField) / (side * 2) - 1; vec2 f = fract(at); vec3 sum = vec3(0.0);
    for (int j = 0; j < 4; j++) { ivec2 o = ivec2(j & 1, j >> 1), k = clamp(base + o, ivec2(0), most) * q2; float w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y); for (int n = 0; n < 4; n++) { int e = dir * 4 + n; sum += texelFetch(uNext, k + ivec2(e % q2, e / q2), 0).rgb * w * 0.25; } }
    light += left * sum;
  }
  color = vec4(clamp(light, vec3(0.0), vec3(60.0)), 1.0);
}`;
export const GATHER = HEAD + `
uniform sampler2D uNext;
void main() { ivec2 k = ivec2(gl_FragCoord.xy) * 2; color = vec4((texelFetch(uNext, k, 0).rgb + texelFetch(uNext, k + ivec2(1, 0), 0).rgb + texelFetch(uNext, k + ivec2(0, 1), 0).rgb + texelFetch(uNext, k + ivec2(1, 1), 0).rgb) * 0.25, 1.0); }`;

// What shone a moment ago and has moved on leaves a trail: rgb the light that is kept, alpha how much of it is old.
export const TRAIL = HEAD + `
uniform sampler2D uFrom, uPrev; uniform vec2 uStep, uMove; uniform float uKeep;
void main() { vec2 at = gl_FragCoord.xy * uStep; vec3 now = clamp(textureLod(uFrom, at, 0.0).rgb, vec3(0.0), vec3(60.0)), old = max(textureLod(uPrev, at + uMove, 0.0).rgb * uKeep - 0.004, 0.0), c = clamp(max(now, old), vec3(0.0), vec3(60.0)); float a = max(c.r, max(c.g, c.b)), b = max(now.r, max(now.g, now.b)); color = vec4(c, a > 0.01 ? clamp((a - b) / a, 0.0, 1.0) : 0.0); }`;
// The eye: how bright the picture is, on one dot that follows slowly (it is blended over what it was).
export const METER = HEAD + `
uniform sampler2D uSheet; uniform float uSpan;
void main() { float sum = 0.0; for (int j = 0; j < 8; j++) for (int i = 0; i < 12; i++) { vec3 c = textureLod(uSheet, (vec2(i, j) + 0.5) / vec2(12.0, 8.0), 0.0).rgb * uSpan; sum += log(0.02 + min(1.5, dot(c, vec3(0.30, 0.55, 0.15)))); } color = vec4(clamp(exp(sum / 96.0), 0.0, 4.0)); }`;

// Colour grading as a table (LUT) of 24 x 24 x 24 colours: more life, blue shades and warm lights; under water clearer cyans.
export function grading(sea) {
  const N = 24, d = new Uint8Array(N * N * N * 4), mix = (a, b, t) => a + (b - a) * t, s = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; let o = 0;
  const shade = sea ? [0.94, 1.0, 1.08] : [0.90, 0.95, 1.10], shine = sea ? [1.03, 1.02, 0.99] : [1.03, 1.01, 0.97], life = sea ? 1.12 : 1.16;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const c = [r / (N - 1), g / (N - 1), b / (N - 1)], grey = c[0] * 0.30 + c[1] * 0.55 + c[2] * 0.15, t = s(0.12, 0.62, grey);
    for (let k = 0; k < 3; k++) d[o++] = Math.round(255 * Math.min(1, Math.max(0, mix(grey, c[k], life) * mix(shade[k], shine[k], t)))); d[o++] = 255;
  }
  return { N, d };
}
