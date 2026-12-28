// Behind the world: a room, or the sky with sun, moon, stars, the clouds of the engine and three planes of far land.
@use var far_land: texture_2d<f32>;
fn sky_at(side: f32) -> vec2f { let a = (view.sky.y - 0.25) * 6.28318; return vec2f(view.size.z * (0.5 - side * cos(a) * 0.42), view.land.x * (0.98 - side * sin(a) * 0.84)); }
fn plane8(n: i32, p: vec2f, slow: f32, foot: f32, wide: f32) -> vec4f {
  var d = vec2f((p.x - view.cam.x * slow) / wide * 2.0 + f32(n) * 276.0, 350.0 - (foot - p.y) / wide * 2.0); if (d.y < 0.5) { return vec4f(0.0); } d.y = min(d.y, 382.5);
  let lod = max(0.0, log2(2.2 / view.cam.z / wide)); if (lod < 0.01) { d = floor(d) + 0.5; } let e = exp2(ceil(lod)); d.y = clamp(d.y, e, 384.0 - e);
  let t = textureSampleLevel(far_land, tiled, vec2f(d.x / 1024.0, (d.y + f32(n) * 384.0) / 1152.0), lod); return vec4f(t.rgb, smoothstep(0.3, 0.7, t.a));
}
// Clouds: a flat base, towers over it, puffs that eat into the outline; some steps towards the sun add up what lies
// between. x cover, y height over the base, z light that arrives, w relief of the puffs.
fn heaps(p: vec2f, to: vec2f) -> vec4f {
  let time = view.sky.x; var cover = 0.0; var rise = 0.0; var way = 0.0; var first = 0.0; var relief = 0.0; let roll = vec2f(time * 0.0016, time * 0.0005);
  for (var j = 0; j < 6; j++) {
    let far = f32(j * j) * 0.62 + select(0.0, 0.9, j > 0); let q = p + to * far; var all6 = 0.0; var up = 0.0; let wisp = textureSampleLevel(net_tile, tiled, q * vec2f(0.0062, 0.0085) + roll, 0.0).g - 0.5;
    for (var k = 0; k < i32(view.air.w); k++) {
      let b = view.cloud[k]; var d = (q - b.xy) / b.z; d.x += wisp * 0.16 - clamp(view.air.y, -3.0, 3.0) * 0.09 * clamp(-d.y, 0.0, 0.5); let u = d.x / 0.56; let bell = 1.0 - u * u; if (bell <= 0.0 || abs(d.y) > 0.7) { continue; }
      let s = view.cloud_more[k].y * 0.137; let tower = 0.5 + 0.28 * sin(u * 5.3 + s * 40.0 + time * 0.021) + 0.22 * sin(u * 9.1 + s * 71.0 - time * 0.034); let high = 0.10 - 0.10 * u * u * u * u - d.y; let top = sqrt(bell) * (0.13 + 0.25 * tower * (0.4 + 0.6 * bell));
      let w = exp(min(min(high * 11.0 + 0.2, (top - high) * 9.0), bell * 5.5 - 2.0) * 3.0); all6 += w; up += w * clamp(high / 0.36, 0.0, 1.0);
    }
    if (all6 <= 0.0) { if (j == 0) { return vec4f(0.0); } continue; }
    let full = log(all6) / 3.0; up /= all6; if (full < -2.5) { if (j == 0) { return vec4f(0.0); } continue; }
    let q6 = q + vec2f(wisp, textureSampleLevel(net_tile, tiled, q.yx * 0.009, 1.0).g - 0.5) * 14.0; let lod = f32(j) * 0.4;
    let puff = textureSampleLevel(net_tile, tiled, mat2x2f(0.80, 0.60, -0.60, 0.80) * q6 * 0.0062 - roll, lod).b * 0.62 + textureSampleLevel(net_tile, tiled, q6 * 0.0150 + 0.3, lod).b * 0.38;
    var body = full + (puff - 0.66) * mix(1.8, 5.0, smoothstep(0.0, 0.3, up)) + wisp * 0.9; if (j == 0) { body += 0.12 - (1.0 - smoothstep(0.0, 1.25, body)) * textureSampleLevel(net_tile, tiled, q6 * 0.043 - roll * 4.0, 0.0).b; }
    let m = smoothstep(-0.10, 1.15, body); if (j == 0) { if (m < 0.004) { return vec4f(0.0); } cover = m; rise = up; first = puff; } else { if (j == 1) { relief = first - puff; } way += m * (0.5 + 0.42 * f32(j)); }
  }
  return vec4f(cover, rise, exp(-way * 0.135), relief);
}
fn backdrop(p: vec2f, at: vec2f, dusk: f32, grey: f32) -> vec3f {
  let light = view.sky.z; let v = at / view.size.xy;
  if (view.land.w > 0.5) {      // a quiet room, a warm lamp at the left
    var c = mix(mix(vec3f(0.365, 0.416, 0.416), vec3f(0.212, 0.275, 0.290), smoothstep(0.0, 0.55, v.y)), vec3f(0.094, 0.141, 0.157), smoothstep(0.55, 1.0, v.y));
    c = mix(c, vec3f(1.0, 0.925, 0.784), 0.30 * max(0.0, 1.0 - length((at - view.size.xy * vec2f(0.24, 0.06)) / view.size.x) / 0.55)); return c * mix(vec3f(0.34, 0.40, 0.58), vec3f(1.0), light);
  }
  let horizon = view.land.x; let h = clamp(p.y / horizon, 0.0, 1.0); let up = sin((view.sky.y - 0.25) * 6.28318); let day = smoothstep(-0.12, 0.35, up); let season = view.sky.w; let night = 1.0 - day;
  var top = mix(vec3f(0.030, 0.062, 0.110), vec3f(0.150, 0.450, 0.760), day); var low = mix(vec3f(0.085, 0.150, 0.200), vec3f(0.600, 0.830, 0.900), day);
  low = mix(low, mix(vec3f(0.62, 0.34, 0.36), vec3f(0.95, 0.68, 0.50), smoothstep(0.0, 0.35, day)), dusk * 0.72); top = mix(top, vec3f(0.24, 0.26, 0.44), dusk * 0.5);
  if (season > 2.5) { low = mix(low, vec3f(0.84, 0.88, 0.90) * (0.2 + 0.8 * day), 0.4); } else if (season > 1.5) { low = mix(low, vec3f(0.90, 0.80, 0.66) * (0.2 + 0.8 * day), 0.4); }
  let dull = vec3f(0.42, 0.48, 0.50) * (0.2 + 0.8 * day); top = mix(top, dull * 0.8, grey); low = mix(low, dull * 1.25, grey); var c = mix(top, low, h * h * (3.0 - 2.0 * h));
  let reach = max(170.0, horizon * 1.3); let sun_at = sky_at(1.0); let moon_at = sky_at(-1.0); let d = length(p - sun_at) / reach; let m = length(p - moon_at) / reach; let dots = weave(vec2i(floor(p * view.cam.z + 0.01))); let full = 0.5 - 0.5 * cos(view.air.z * 6.28318);
  let flat6 = pow(1.0 - clamp(up / 0.55, 0.0, 1.0), 2.0); let sunny = mix(vec3f(1.0, 0.97, 0.88), vec3f(1.0, 0.50, 0.18), flat6); c += sunny * (exp(-d * 13.0) * 0.30 + exp(-d * 4.2) * 0.17) * day * (1.0 - grey);
  if (night > 0.02) { let g = p * 0.8; let r = hash(floor(g)); c += step(0.984, r) * smoothstep(0.10 + 0.25 * fract(r * 977.0), 0.0, length(fract(g) - 0.5)) * (0.8 + 0.3 * sin(view.sky.x + r * 90.0)) * night * (1.0 - h * h) * (1.0 - grey); }
  let cu = vec2f((p.x - view.cam.x * 0.25) * 0.0019 + p.y * 0.0021 + view.sky.x * (0.0003 + 0.0004 * view.air.y), p.y * 0.0105 - p.x * 0.0008); let thread = textureSampleLevel(net_tile, tiled, cu + (textureSampleLevel(net_tile, tiled, cu * 0.6, 2.0).g - 0.5) * 0.12, 0.0).g;
  let veil = smoothstep(0.46, 0.80, thread) * smoothstep(0.42, 0.66, textureSampleLevel(net_tile, tiled, cu * vec2f(0.55, 0.22) + 0.4, 2.0).g) * (0.62 - 0.4 * h) * (1.0 - 0.55 * night);
  let lit = mix(mix(vec3f(0.17, 0.22, 0.30), vec3f(0.98, 0.99, 1.0), day), mix(vec3f(0.66, 0.36, 0.42), vec3f(1.0, 0.74, 0.58), smoothstep(0.0, 0.35, day)), dusk * 0.75); c = mix(c, lit, veil * (1.0 - grey)); c = mix(c, lit * (0.50 + 0.22 * thread), grey * clamp(0.62 - 0.35 * h, 0.0, 1.0));
  var heap = vec4f(0.0);
  if (view.air.w > 0.0) {
    let to = normalize(normalize(select(moon_at, sun_at, day > 0.35) - p + 0.001) + vec2f(0.0, -0.55)); heap = heaps(p, to);
    if (heap.x > 0.004) {
      let bright = mix(vec3f(0.25, 0.31, 0.45), mix(vec3f(1.30, 1.27, 1.20), vec3f(1.42, 0.86, 0.56), dusk * 0.85), day); let shade = mix(mix(vec3f(0.045, 0.065, 0.120), mix(vec3f(0.46, 0.55, 0.68), vec3f(0.42, 0.32, 0.46), dusk * 0.85), day), top * 1.05, 0.30);
      let within = clamp(heap.z * 0.80 * mix(0.62, 1.0, smoothstep(0.0, 0.35, heap.y)) + 0.30 * heap.y + heap.w * 1.15, 0.0, 1.0) * (1.0 - 0.45 * grey); var own = mix(shade * (0.80 + 0.42 * heap.y) * (1.0 + heap.w * 0.5) * (1.0 - 0.42 * grey), bright, within);
      let t = max(tone_of(own), 0.002); let few = floor(sqrt(t) * 22.0 + 0.5 + dots * 0.7) / 22.0; own *= few * few / t; c = mix(c, own, clamp(floor(heap.x * 9.0 + 0.5 + dots * 0.7) / 9.0, 0.0, 1.0) * 0.985);
    }
  }
  let clear = exp(-heap.x * heap.x * 6.5) * (1.0 - 0.55 * veil) * (1.0 - grey); let s = (p - sun_at) / reach; let r = dot(s, s) / 0.00090;
  if (day > 0.01 && r < 1.0) { c = mix(c, sunny * pow(vec3f(1.0 - 0.60 * (1.0 - sqrt(1.0 - r))), vec3f(0.5, 1.0, 1.7)) * mix(2.5, 1.45, flat6), clear * smoothstep(-0.10, 0.02, up)); }
  if (night > 0.02) { let g = (p - moon_at) / reach / 0.031; if (dot(g, g) < 1.0) { c = mix(c, vec3f(0.80, 0.82, 0.79) * (0.25 + 0.75 * full) * (1.0 - 0.36 * smoothstep(0.50, 0.56, noise(g * 1.9 + 41.0) * 0.7 + noise(g * 4.3 + 12.0) * 0.3)), clear * smoothstep(0.02, 0.30, night)); } c += vec3f(0.42, 0.55, 0.72) * (exp(-m * 11.0) * 0.26 + exp(-m * 2.4) * 0.11) * (0.15 + 0.85 * full) * night * (1.0 - grey); }
  c += dots * 0.011 * (0.35 + 0.65 * day); c += vec3f(1.0, 0.55, 0.25) * dusk * exp(-d * 2.6) * 0.30 * (1.0 - grey);
  if (view.land.z < 0.5) { for (var n = 0; n < 3; n++) {      // each plane deeper in colour and quicker to pass
    let f = f32(n); let level = view.land.y; let t = plane8(n, p, 0.80 - f * 0.20, level + 9.0 + (view.cam.y - level) * (0.10 - f * 0.04), 1.0); if (t.a < 0.01) { continue; }
    var own = mix(t.rgb, view.tint.rgb * dot(t.rgb, vec3f(0.95)), 0.52 - f * 0.15) * (0.10 + 0.86 * day) * mix(vec3f(1.0), vec3f(1.16, 0.82, 0.66), dusk * 0.7); if (season > 2.5) { own = mix(own, vec3f(0.70, 0.76, 0.80) * (0.15 + 0.85 * day), 0.40); }
    own += sunny * exp(-d * 3.0) * 0.16 * day * (1.0 - grey); c = mix(c, mix(low, own, (0.36 + f * 0.20) * (1.0 - 0.34 * smoothstep(62.0, -4.0, level + 9.0 - p.y)) * (1.0 - grey * 0.35)), t.a);
  } }
  return c;
}
