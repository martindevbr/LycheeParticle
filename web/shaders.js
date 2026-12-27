// The GLSL of the world. PREP reads the cells once per frame of the engine and writes soft masks and
// colours; a smooth (cubic) reading of them gives round contours without cells. SCENE draws the screen
// back to front: backdrop, smoke, liquid, solids with pebbles, leaves, fire, light. The water is the
// one of the old "Laboratório de água": darker with depth, rays, caustics, a soft bright surface.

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
    b = solid ? vec4(t.rgb, c == 1 && (v & 31) == 1 ? 1.0 : 0.0) : vec4(0.0);  // colour of solids, loose grains
    d = c == 2 ? vec4(t.rgb, e) : vec4(0.0);                                   // colour of liquids, opacity
  } else {
    a = c == 4 ? vec4(t.rgb * (0.45 + 0.55 * e), 1.0) : vec4(0.0);             // what gives light
    b = c == 3 ? vec4(t.rgb * e, e) : vec4(0.0);                               // smoke
    d = vec4(0.0);
  }
}`;

export const SCENE = `#version 300 es
precision highp float;
uniform sampler2D uPix, uLight, uAux, uMask, uSolid, uLiquid, uGlow, uSmoke, uDepth, uGround, uSurface, uNoise;
uniform vec2 uView, uCam, uSize;
uniform vec3 uWater;
uniform float uZoom, uTime, uHour, uDay, uSeason, uWeather, uWind, uHorizon, uFlash, uRaw, uIndoor;
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.3)); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(uNoise, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 256.0, 0.0).r; }
float noise1(float x, float s) { float i = floor(x), f = fract(x); return mix(hash(vec2(i, s)), hash(vec2(i + 1.0, s)), f * f * (3.0 - 2.0 * f)); }
float fbm(vec2 p) { return noise(p) * 0.52 + noise(p * 2.03 + 17.1) * 0.27 + noise(p * 4.1 + 5.3) * 0.14 + noise(p * 8.3) * 0.07; }

float relief(vec2 p) { vec2 q = p + (vec2(noise(p * 0.31), noise(p * 0.31 + 17.0)) - 0.5) * 3.0; return noise(q * vec2(0.17, 0.46)) * 0.85 + noise(q * 0.95) * 0.46 + noise(p * 2.6) * 0.16; }
// Cubic B-spline in four linear reads.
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

// Light bent by waves: a net of thin bright lines that never repeats in the same way.
float caustic(vec2 p, float t) {
  vec2 q = p, i = p; float c = 1.0;
  for (int n = 1; n < 5; n++) { float s = t * (1.0 - 3.5 / float(n)); i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + s) * 200.0), q.y / (cos(i.y + s) * 200.0))); }
  return clamp(pow(abs(1.17 - pow(c / 5.0, 1.4)), 8.0), 0.0, 1.0);
}

float grey, dusk;
vec3 backdrop(vec2 p, vec2 px) {
  vec2 v = px / uView;
  if (uIndoor > 0.5) {      // a quiet room, a warm lamp at the left
    vec3 c = mix(mix(vec3(0.365, 0.416, 0.416), vec3(0.212, 0.275, 0.290), smoothstep(0.0, 0.55, v.y)), vec3(0.094, 0.141, 0.157), smoothstep(0.55, 1.0, v.y));
    vec2 q = (px - uView * vec2(0.24, 0.06)) / uView.x, r = (px - uView * vec2(0.85, 0.3)) / uView.x;
    c = mix(c, vec3(1.0, 0.925, 0.784), 0.30 * max(0.0, 1.0 - length(q) / 0.55));
    c = mix(c, vec3(0.784, 0.882, 0.941), 0.12 * max(0.0, 1.0 - length(r) / 0.45));
    return c * mix(vec3(0.34, 0.40, 0.58), vec3(1.0), uDay);
  }
  float h = clamp(p.y / uHorizon, 0.0, 1.0), sunUp = sin((uHour - 0.25) * 6.28318), day = smoothstep(-0.12, 0.35, sunUp);
  vec3 top = mix(vec3(0.030, 0.062, 0.110), vec3(0.330, 0.500, 0.560), day), low = mix(vec3(0.085, 0.150, 0.200), vec3(0.760, 0.835, 0.790), day);
  low = mix(low, vec3(0.93, 0.66, 0.50), dusk * 0.6); top = mix(top, vec3(0.30, 0.30, 0.42), dusk * 0.4);
  if (uSeason > 2.5) low = mix(low, vec3(0.84, 0.88, 0.90) * (0.2 + 0.8 * day), 0.4); else if (uSeason > 1.5) low = mix(low, vec3(0.90, 0.80, 0.66) * (0.2 + 0.8 * day), 0.4);
  vec3 dull = vec3(0.42, 0.48, 0.50) * (0.2 + 0.8 * day); top = mix(top, dull * 0.8, grey); low = mix(low, dull * 1.25, grey);
  vec3 c = mix(top, low, h * h * (3.0 - 2.0 * h));
  float a = (uHour - 0.25) * 6.28318, night = 1.0 - day;
  vec2 mid = vec2(0.5, 0.62), orbit = vec2(cos(a) * 0.34, sin(a) * 0.46), k = vec2(uView.x / uView.y, 1.0);
  float d = length((v - mid + orbit) * k), m = length((v - mid - orbit) * k);
  c += vec3(1.0, 0.90, 0.70) * (exp(-d * 5.0) * 0.26 + smoothstep(0.034, 0.026, d) * 0.55) * day * (1.0 - grey);
  if (night > 0.02) {
    vec2 g = px / 7.0, id = floor(g); float r = hash(id);
    c += step(0.991, r) * smoothstep(0.32, 0.0, length(fract(g) - 0.5)) * (0.4 + 0.3 * sin(uTime + r * 90.0)) * night * (1.0 - h) * (1.0 - grey);
    c += vec3(0.80, 0.88, 0.92) * (smoothstep(0.030, 0.025, m) * 0.75 + exp(-m * 9.0) * 0.12) * night * (1.0 - grey);
  }
  for (int n = 0; n < 2; n++) {      // two far hills, hardly there
    float f = float(n), x = (p.x - uCam.x * (0.72 - f * 0.25)) * (0.009 + f * 0.006), y = uHorizon + 6.0 - (noise1(x, 3.0 + f * 7.0) * 0.7 + noise1(x * 2.3, 8.0 + f) * 0.3) * (64.0 - f * 26.0);
    c = mix(c, mix(low, vec3(0.32, 0.46, 0.45) * (0.16 + 0.84 * day), 0.26 + f * 0.20), smoothstep(-2.2, 2.2, p.y - y) * (1.0 - 0.45 * smoothstep(y, uHorizon + 8.0, p.y)));
  }
  return c;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y), p = uCam + (px - uView * 0.5) / uZoom, uv = p / uSize;
  if (uRaw > 0.5) { color = vec4(p.x < 0.0 || p.y < 0.0 || p.x > uSize.x || p.y > uSize.y ? vec3(0.047, 0.122, 0.133) : texture(uPix, uv).rgb, 1.0); return; }
  bool above = p.y < 2.4 && uIndoor < 0.5;
  dusk = exp(-pow((sin((uHour - 0.25) * 6.28318) - 0.04) / 0.2, 2.0)); grey = uWeather > 3.5 ? 0.8 : uWeather > 1.5 ? 0.55 : 0.0;
  vec4 l = texture(uLight, uv), air = texture(uAux, uv);
  float sun = sqrt(l.r), aa = clamp(0.8 / uZoom, 0.03, 0.4);
  vec3 lamp = l.gba * 1.3 + uFlash * 0.4, sky = mix(vec3(0.27, 0.34, 0.52), mix(vec3(1.0), vec3(1.05, 0.88, 0.78), dusk * 0.6), uDay) * (1.0 - grey * 0.18);
  vec3 light = sky * (0.58 + 0.42 * sun) + lamp;

  // near a flat surface the cells are read a little higher or lower, which gives it slopes and ripples
  vec2 flat_ = texture(uSurface, vec2(uv.x, 0.5)).rg, own_ = texelFetch(uSurface, ivec2(clamp(p.x, 0.0, uSize.x - 1.0), 0), 0).rg, pw = p; bool still = own_.x > 0.0;
  if (still) { float dy = abs(flat_.x - own_.x) < 0.6 ? flat_.y : own_.y, a = uWind * 0.03 + 0.10;
    dy += sin(p.x * 0.55 - uTime * 2.1) * a * 0.7 + sin(p.x * 0.23 + uTime * 1.2) * a + sin(p.x * 1.27 - uTime * 3.3) * a * 0.3; pw.y -= dy * (1.0 - smoothstep(4.0, 16.0, abs(p.y - own_.x))); }
  vec4 what = cubic(uMask, p), liq = cubic(uLiquid, pw), hot = cubic(uGlow, p);
  if (still) what.a = cubic(uMask, pw).a;
  float solid = what.r + what.g, open = max(0.0, 1.0 - solid - what.b - what.a - hot.a);
  vec2 lines = texture(uGround, vec2(uv.x, 0.5)).rg; float ground = lines.x, under = uIndoor > 0.5 ? -9.0 : p.y - lines.y;      // under: how far below the face of the earth

  // backdrop, clouds, the walls of caves
  vec3 c = backdrop(p, px);
  if (above && p.x > 0.0 && p.x < uSize.x) { color = vec4(c, 1.0); return; }      // the sky goes on over the world
  float vapour = air.r * 255.0;
  if (vapour > 12.0) { float n = fbm((p - vec2(uTime * (0.5 + uWind * 0.8), 0.0)) * vec2(0.020, 0.042)), body = smoothstep(50.0, 210.0, vapour + (n - 0.5) * 220.0) * mix(0.15, 0.85, 1.0 - smoothstep(0.45, 0.85, p.y / uHorizon)); c = mix(c, (vec3(0.80, 0.85, 0.85) + (n - 0.5) * 0.3) * sky * (1.0 - grey * 0.4) + uFlash * 0.5, body); }
  float hidden = smoothstep(0.0, 6.0, p.y - ground) * (1.0 - smoothstep(0.45, 0.9, sun)) * smoothstep(0.10, 0.36, soft(uMask, uv, 5.0).r);
  c = mix(c, vec3(0.115, 0.130, 0.128) * (0.8 + 0.4 * noise(p * 0.2)) * (light + 0.25), hidden);
  if (under > -0.5) {      // galleries: dark earth, a soft light on the walls, small roots from the roof
    float wall = soft(uMask, uv, 2.2).r, up = textureLod(uMask, uv - vec2(0.0, 2.2) / uSize, 1.6).r, down = textureLod(uMask, uv + vec2(0.0, 2.0) / uSize, 1.6).r;
    vec3 hole = vec3(0.112, 0.078, 0.054) * (0.75 + 0.5 * noise(p * 0.7)) + vec3(0.200, 0.138, 0.090) * smoothstep(0.25, 0.85, wall) * (0.55 + 0.6 * down - 0.35 * up);
    float id = floor(p.x * 1.4), along = fract(p.x * 1.4) - 0.5, h = hash(vec2(id, 4.0));
    if (h > 0.5 && under < 34.0 && uZoom > 3.0) { float d = 9.0; for (int k = 1; k <= 5; k++) { vec4 t = texelFetch(uPix, clamp(ivec2(p) - ivec2(0, k), ivec2(0), ivec2(uSize) - 1), 0); if (int(t.a * 255.0 + 0.5) >> 5 == 1) { d = float(k) - 1.0 + fract(p.y); break; } }
      float l = 1.0 + 4.0 * hash(vec2(id, 9.0)), v = d / l; if (v < 1.0) hole = mix(hole, vec3(0.43, 0.32, 0.21), (1.0 - smoothstep(0.03, 0.13 * (1.0 - v * 0.7) + aa, abs(along - 0.22 * sin(p.y * 1.7 + h * 40.0)))) * 0.75); }
    c = mix(c, hole * (max(light, vec3(0.78)) * 0.75 + lamp * 0.6), smoothstep(-0.5, 0.6, under));
  }

  // liquid
  float depth = 0.0;
  if (what.a > 0.004) {
    vec2 w = pw + vec2(0.0, still ? 0.0 : (sin(p.x * 0.42 + uTime * 1.5) + sin(p.x * 0.19 - uTime)) * 0.10);
    float m = cubic(uMask, w).a, share = m / (m + open + 1e-4), cover = smoothstep(0.33 - aa, 0.33 + aa, share);
    depth = cubic(uDepth, p).r * 255.0;
    float dep = depth * 2.58, x = p.x * 2.58, y = p.y * 2.58, op = liq.a / what.a, clear = 1.0 - smoothstep(0.55, 0.95, op), t = uTime;
    vec3 base = liq.rgb / what.a, r = base - uWater; base = mix(base, vec3(0.285, 0.665, 0.735), exp(-dot(r, r) * 28.0));
    float shade = 1.0 - min(0.62, dep / 260.0) * (0.45 + 0.55 * clear);
    base *= vec3(shade * shade, shade, 0.35 + 0.65 * shade);
    float ray = max(0.0, sin(x * 0.05 - y * 0.022 + t * 0.35) * sin(x * 0.021 - y * 0.009 - t * 0.22 + 1.0));
    vec2 bent = p * vec2(0.085, 0.13) + noise(p * 0.03 + t * 0.03) * 2.0; float net = caustic(mod(bent, 6.28318) - 250.0, t * 0.32 + 23.0);
    base += clear * (ray * 0.18 * uDay * exp(-dep / 140.0) + net * 0.27 * exp(-dep / 120.0)) * vec3(0.7, 1.0, 0.9);
    vec3 through = mix(vec3(0.27, 0.35, 0.36), vec3(0.10, 0.15, 0.17), smoothstep(0.0, 60.0, depth)) * 1.1;
    vec3 body = mix(through, base, mix(0.97, min(0.925, 0.69 + dep * 0.00125), clear)) * (sky * (0.86 + 0.14 * sun) + lamp * 0.7);
    float up = clamp((cubic(uMask, w + vec2(0.0, 0.9)).a - cubic(uMask, w - vec2(0.0, 0.9)).a) * 1.3, 0.0, 1.0), rim = up * (1.0 - smoothstep(0.42, 0.98, share)) * smoothstep(0.02, 0.2, open);
    body += rim * vec3(0.62, 0.60, 0.56) * (0.35 + 0.65 * uDay) * (0.45 + 0.55 * clear);
    c = mix(c, body, cover);
  }

  vec2 puff = vec2(noise(p * 0.18 + vec2(0.0, uTime * 0.7)), noise(p * 0.18 + vec2(7.0, uTime * 0.6))) - 0.5;
  vec4 smoke = soft(uSmoke, uv + puff * 3.0 / uSize, 1.8) * 0.6 + soft(uSmoke, uv + puff * 5.0 / uSize, 2.8) * 0.5;
  if (smoke.a > 0.004) c = mix(c, smoke.rgb / smoke.a * light, clamp(smoke.a, 0.0, 0.9));

  // solids
  float near = soft(uMask, uv, 1.5).r + soft(uMask, uv, 1.5).g;
  if (near > 0.004) {
    vec4 own = cubic(uSolid, p), wide = soft(uSolid, uv, 2.6), round_ = soft(uMask, uv, 2.6);
    vec3 far = wide.rgb / max(0.02, round_.r + round_.g), base = solid > 0.02 ? mix(own.rgb / solid, far, 0.5) : far;
    float cover = smoothstep(0.36 - aa, 0.36 + aa, solid / (solid + open + what.a + hot.a + 1e-4)), glass = what.g / max(solid, 0.01), loose = solid > 0.02 ? own.a / solid : wide.a / max(0.02, round_.r);
    vec2 e = vec2(1.2, 0.0) / uSize, u = vec2(0.0, 1.2) / uSize;
    float lit = (textureLod(uMask, uv + u, 1.3).r - textureLod(uMask, uv - u, 1.3).r) * 0.8 + (textureLod(uMask, uv + e, 1.3).r - textureLod(uMask, uv - e, 1.3).r) * 0.35;
    float inside = soft(uMask, uv, 3.4).r, deep = smoothstep(0.0, 80.0, p.y - ground);
    vec3 tone = (sky * (0.66 + 0.34 * sun) + lamp) * mix(vec3(1.0), vec3(0.80, 0.90, 0.92), smoothstep(0.0, 40.0, cubic(uDepth, p).r * 255.0) * (0.8 - 0.55 * loose));
    vec3 body = mix(base, vec3(dot(base, vec3(0.3, 0.55, 0.15))), 0.12) * (1.0 + lit * 0.42) * (1.0 - 0.38 * deep) * (0.97 + 0.06 * noise(p * 0.9));
    // loose grains are small lit pebbles near the face of the pile
    float show = loose * smoothstep(2.6, 5.0, uZoom) * (1.0 - smoothstep(0.86, 0.995, inside));
    float brown = smoothstep(1.15, 1.45, base.r / max(base.b, 0.01)) * (1.0 - smoothstep(0.40, 0.54, dot(base, vec3(0.35, 0.5, 0.15)))), earth = brown * max(loose, step(0.0, under)) * (1.0 - smoothstep(0.36, 0.52, dot(base, vec3(0.35, 0.5, 0.15))));
    float wood = brown * (1.0 - loose) * (1.0 - step(0.0, under));
    body *= 1.0 + earth * ((noise(p * 1.7) - 0.5) * 0.34 + (noise(p * 4.3 + 9.0) - 0.5) * 0.26 + (fbm(p * 0.13) - 0.5) * 0.5) + wood * (1.0 - glass) * ((noise(vec2(p.x * 2.1 + noise(p * 0.3) * 1.6, p.y * 0.24)) - 0.5) * 0.42 + (noise(vec2(p.x * 5.0, p.y * 0.7)) - 0.5) * 0.18);
    if (earth > 0.01 && under > -1.0) {      // humus above, then veined soil with stones, clay in bands far down
      float d = under + (noise(p * vec2(0.09, 0.2)) - 0.5) * 9.0, humus = 1.0 - smoothstep(2.0, 9.0, d), clay = smoothstep(20.0, 34.0, d), near_ = smoothstep(2.0, 5.0, uZoom);
      vec3 rich = body * mix(vec3(1.22, 1.14, 1.06), vec3(1.05, 0.98, 0.92), humus); rich = mix(rich, dot(body, vec3(0.34)) * vec3(1.85, 1.08, 0.74), clay * 0.55) * (1.0 + clay * 0.16 * sin((p.y + noise(p * vec2(0.05, 0.1)) * 9.0) * 0.9));
      rich *= 1.0 + ((noise(p * 2.6 + 3.0) - 0.5) * 0.5 + (noise(p * 7.0) - 0.5) * 0.36) * near_;
      vec2 g = floor(p / 5.0); float best = 0.0; vec3 peb = vec3(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = g + vec2(i, j), h = hash2(k + 31.0); if (hash(k + 7.7) < 0.62) continue; vec2 at = (k + 0.2 + h * 0.6) * 5.0, q = p - at; float r = 0.45 + 1.15 * h.x * h.y, a = h.x * 6.28; vec2 m = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; m.y *= 1.45; float e = length(m) / r * (0.9 + 0.2 * noise(q * 1.3 + k)); float in_ = 1.0 - smoothstep(1.0 - aa / r, 1.0, e); if (in_ > best) { best = in_; peb = mix(vec3(0.40, 0.36, 0.32), vec3(0.56, 0.47, 0.37), h.y) * (0.80 - 0.42 * q.y / r - 0.18 * q.x / r) * (0.85 + 0.3 * noise(p * 5.0)); } }
      rich = mix(rich, peb, best * near_ * 0.9);
      float x = p.x + (noise(p * vec2(0.16, 0.30)) - 0.5) * 7.0 + sin(p.y * 0.8) * 0.3, id = floor(x / 3.6), h = hash(vec2(id, 21.0)), len = 4.0 + 17.0 * hash(vec2(id, 5.0)), v = under / len;
      if (h > 0.35 && v > 0.0 && v < 1.0) { float w = 0.20 * (1.0 - v) + 0.03; rich = mix(rich, vec3(0.50, 0.38, 0.25), (1.0 - smoothstep(w, w + aa + 0.06, abs(fract(x / 3.6) * 3.6 - 1.8))) * near_ * 0.55 * (1.0 - v)); }
      body = mix(body, rich, earth * smoothstep(-1.0, 1.0, under));
    }
    show *= 1.0 - earth * 0.72;
    // stone: its own colour cell by cell, small pits, crisp grain and light on the edges of its relief
    float rock = (1.0 - loose) * (1.0 - glass) * (1.0 - brown) * smoothstep(1.6, 4.0, uZoom) * smoothstep(0.42, 0.68, inside) * (1.0 - smoothstep(0.70, 0.82, dot(base, vec3(0.35, 0.5, 0.15)))); vec4 here = texelFetch(uPix, clamp(ivec2(p), ivec2(0), ivec2(uSize) - 1), 0); if ((int(here.a * 255.0 + 0.5) & 31) == 2) rock = 0.0;
    if (rock > 0.01) {
      vec2 d1 = vec2(0.22, 0.30); float r0 = relief(p), slope = r0 - relief(p - d1), pits = (1.0 - smoothstep(0.20, 0.36, noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 1.7 + 4.0) * 0.6 + noise(mat2(0.6, 0.8, -0.8, 0.6) * p * 2.9) * 0.4)) * (0.5 + 0.5 * noise(p * 0.21)), grit = noise(p * 7.0) * 0.6 + noise(p * 13.0 + 3.0) * 0.4 - 0.5;
      vec3 own_ = solid > 0.02 ? own.rgb / solid : base, crisp = mix(own_, far, 0.12) * (1.0 + lit * 0.62) * (1.0 - 0.38 * deep);
      body = mix(body, crisp * (0.90 + 0.26 * r0) * (1.0 + clamp(slope * mix(0.9, 1.9, smoothstep(2.5, 7.0, uZoom)), -0.42, 0.5)) * (1.0 - 0.42 * pits) * (1.0 + grit * 0.30 * smoothstep(3.0, 7.0, uZoom)), rock);
    }
    float best = -1.0, rim = 0.0; vec3 stone = body;
    if (show > 0.01) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 k = floor(p) + vec2(i, j); vec4 t = texelFetch(uPix, clamp(ivec2(k), ivec2(0), ivec2(uSize) - 1), 0);
      if (int(t.a * 255.0 + 0.5) != 33) continue;
      vec2 h = hash2(k), q = p - k - 0.5 - (h - 0.5) * 0.7; float r = 0.44 + 0.36 * hash(k + 3.7), a = h.x * 6.28;
      q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y *= 1.28; float d = length(q) / r; rim = max(rim, 1.0 - smoothstep(1.0 - aa * 1.6, 1.0, d));
      if (d < 1.0 && h.y > best) { best = h.y; vec2 n = (p - k - 0.5 - (h - 0.5) * 0.7) / r; float li = -n.x * 0.5 - n.y * 0.86;
        float sandy = smoothstep(1.15, 1.5, t.r / max(t.b, 0.01)) * smoothstep(0.42, 0.6, t.r); vec3 own2 = t.rgb * mix(vec3(1.0), mix(vec3(1.17, 1.08, 0.88), vec3(1.0, 0.88, 0.72), smoothstep(0.55, 0.95, hash(k + 8.1))), sandy);
        stone = own2 * (0.76 + 0.40 * h.x + 0.36 * li) + vec3(1.0, 0.9, 0.6) * sandy * step(0.93, hash(k + 1.9)) * (0.16 + 0.16 * sin(uTime * 1.3 + h.x * 40.0)) * (1.0 - 0.30 * smoothstep(0.72, 1.0, d)) + vec3(1.0, 0.97, 0.88) * pow(max(0.0, 1.0 - length(n + vec2(0.32, 0.40)) * 1.9), 2.0) * 0.38; }
    }
    float grain = rim;
    body = mix(mix(body, body * 0.72, show), stone * (1.0 - 0.3 * deep), grain * show);
    cover = max(cover * (1.0 - show * (1.0 - grain) * (1.0 - smoothstep(0.45, 0.8, solid))), grain * show);
    vec3 lit3 = body * max(tone, vec3(0.70, 0.68, 0.70) * smoothstep(-0.5, 5.0, under));      // the cut through the earth is shown by night too
    if (glass > 0.01) {
      float sheen = pow(0.5 + 0.5 * sin((p.x * 0.7 + p.y) * 0.16), 12.0) * 0.10 + clamp(lit, 0.0, 1.0) * 0.2 + 0.10;
      lit3 = mix(lit3, mix(c, vec3(0.86, 0.95, 0.95) * sky, 0.16) + sheen * sky, glass);
    }
    c = mix(c, lit3, cover);
  }

  // leaves: many small lit ones over the cells of a crown
  float leafy = soft(uMask, uv, 1.6).b;
  if (leafy > 0.003) {
    float wind = clamp((air.b * 255.0 - 128.0) / 16.0, -3.0, 3.0) + uWind * 0.3;
    float inside = soft(uMask, uv, 3.0).b, lit = textureLod(uMask, uv + vec2(1.0, 2.6) / uSize, 2.4).b - textureLod(uMask, uv - vec2(1.0, 2.6) / uSize, 2.4).b;
    float best = -1.0, cover = 0.0; vec3 leaf = vec3(0.0), sum = vec3(0.0); float n = 0.0;
    vec3 wet = mix(vec3(1.0), vec3(0.55, 0.85, 0.92), smoothstep(0.0, 30.0, cubic(uDepth, p).r * 255.0) * 0.7);
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 k = floor(p) + vec2(i, j); vec4 t = texelFetch(uPix, clamp(ivec2(k), ivec2(0), ivec2(uSize) - 1), 0);
      int v = int(t.a * 255.0 + 0.5); if (v >> 5 != 5) continue;
      sum += t.rgb; n += 1.0; float high = float(v & 31) / 31.0;
      vec2 sway = vec2((sin(uTime * 1.2 + k.x * 0.09 + k.y * 0.05) * 0.5 + wind * 0.2) * (0.2 + high * 1.1) * 0.6, 0.0);
      for (int m = 0; m < 2; m++) {
        vec2 h = hash2(k + float(m) * 31.7); vec2 at = k + 0.5 + (h - 0.5) * 1.5 + sway; at.x += sin(uTime * 2.3 + h.x * 40.0) * 0.06; if (dot(p - at, p - at) > 1.6) continue;
        float a = (h.x - 0.5) * 2.4 + (h.y > 0.5 ? 0.6 : 2.5), r = 0.86 + 0.40 * h.y; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (p - at) / r;
        float half_ = 0.50 * (1.0 - q.x * q.x) * (1.0 - 0.28 * q.x), d = abs(q.x) < 1.0 ? abs(q.y) - half_ : 1.0, order = h.y + float(m) * 0.3;
        cover = max(cover, 1.0 - smoothstep(-aa * 1.2, aa * 0.3, d));
        if (d < 0.0 && order > best) { best = order; float rib = 1.0 - smoothstep(0.0, 0.05 + aa * 0.5, abs(q.y)), li = -(p.y - at.y) * 0.5 - (p.x - at.x) * 0.25;
          leaf = t.rgb * (0.82 + 0.30 * hash(k + 5.0 + float(m)) + 0.20 * li + (q.y > 0.0 ? 0.05 : -0.05) + rib * 0.12 * smoothstep(5.0, 10.0, uZoom)); }
      }
    }
    float clump = noise(p * 0.21 + 3.0) * 0.6 + noise(p * 0.45) * 0.4, mass = smoothstep(0.40 - aa, 0.62 + aa, what.b);
    vec3 glow_ = wet * (1.02 + lit * 0.85 - inside * 0.30 + (clump - 0.5) * 0.65) * (sky * (0.62 + 0.38 * sun) + lamp);
    if (n > 0.0) c = mix(c, sum / n * 0.52 * glow_, mass);
    c = mix(c, leaf * glow_ + vec3(0.05, 0.06, 0.02) * max(lit, 0.0) * sky, cover);
  }

  // fire, lava and lamps
  if (hot.a > 0.004) c = mix(c, hot.rgb / hot.a * (1.10 + 0.10 * sin(uTime * 3.0 + p.x * 0.3 + p.y * 0.25)), smoothstep(0.30 - aa, 0.42 + aa, hot.a / (hot.a + open + solid + what.a)));
  vec3 bloom = soft(uGlow, uv, 1.5).rgb * 0.22 + soft(uGlow, uv, 3.0).rgb * 0.34 + soft(uGlow, uv, 4.4).rgb * 0.45;
  c += bloom * (1.0 - 0.35 * uDay * sun) + vec3(0.25, 0.85, 0.75) * smoothstep(0.05, 1.0, air.g) * 0.14;

  float out_ = max(max(-p.x, p.x - uSize.x), max(-p.y, p.y - uSize.y));
  c = mix(c, vec3(0.047, 0.122, 0.133), smoothstep(-0.5, 0.5, out_));
  if (uIndoor > 0.5) { float s = px.x / uView.x; c = mix(c, vec3(0.894, 0.965, 0.965) * (0.4 + 0.6 * uDay), 0.26 * smoothstep(0.012, 0.0, min(s, 1.0 - s)) + 0.05 * smoothstep(0.03, 0.0, abs(s - 0.085)) + 0.05 * smoothstep(0.03, 0.0, min(s, 1.0 - s))); }
  c = c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 1.0) * 0.55);
  color = vec4(c + (hash(px + fract(uTime)) - 0.5) / 200.0, 1.0);
}`;
