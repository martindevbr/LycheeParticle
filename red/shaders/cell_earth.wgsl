// A square of 128 cells: grain of earth (red), stones in it (green: where, blue: how bright), relief of rock (alpha).
#include cell_view
@use var earth_tile: texture_storage_2d<rgba8unorm, write>;
fn relief(p: vec2f) -> f32 { let q = p + (vec2f(noise(p * 0.31), noise(p * 0.31 + 17.0)) - 0.5) * 3.0; return noise(q * vec2f(0.17, 0.46)) * 0.85 + noise(q * 0.95) * 0.46 + noise(p * 2.6) * 0.16; }
fn plain(p: vec2f) -> vec2f {
  let earth = (noise(p * 1.7) - 0.5) * 0.30 + (noise(p * 4.3 + 9.0) - 0.5) * 0.26 + (noise(p * 2.6 + 3.0) - 0.5) * 0.46 + (noise(p * 7.0) - 0.5) * 0.36 + (noise(p * 0.21) - 0.5) * 0.34;
  let r0 = relief(p); let slope = r0 - relief(p - vec2f(0.22, 0.30)); let grit = noise(p * 7.0) * 0.6 + noise(p * 13.0 + 3.0) * 0.4 - 0.5;
  let pits = (1.0 - smoothstep(0.20, 0.36, noise(mat2x2f(0.8, -0.6, 0.6, 0.8) * p * 1.7 + 4.0) * 0.6 + noise(mat2x2f(0.6, 0.8, -0.8, 0.6) * p * 2.9) * 0.4)) * (0.5 + 0.5 * noise(p * 0.21));
  let seam = 1.0 - smoothstep(0.012, 0.05, abs(noise(p * vec2f(0.055, 0.10) + noise(p * 0.3) * 0.5) - 0.5));
  return vec2f(0.5 + earth * 0.5, 0.5 * (0.90 + 0.26 * r0) * (1.0 + clamp(slope * 1.6, -0.42, 0.5)) * (1.0 - 0.40 * pits) * (1.0 + grit * 0.28) * (1.0 - 0.30 * seam));
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec2f(id.xy) + 0.5) / vec2f(textureDimensions(earth_tile)) * 128.0; let s = smoothstep(vec2f(114.0), vec2f(128.0), p);   // the edges fade into the next tile
  let a = mix(mix(plain(p), plain(p - vec2f(128.0, 0.0)), s.x), mix(plain(p - vec2f(0.0, 128.0)), plain(p - 128.0), s.x), s.y);
  let n = 25.0; let size = 128.0 / n; var best = 0.0; var shine = 0.5;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let k = floor(p / size) + vec2f(f32(i), f32(j)); let me = (k + n) % n; let h = hash2(me + 31.0); if (hash(me + 7.7) < 0.60) { continue; }
    let q = p - (k + 0.2 + h * 0.6) * size; let r = 0.40 + 1.25 * h.x * h.y; let t = h.x * 6.28; var m = mat2x2f(cos(t), -sin(t), sin(t), cos(t)) * q; m.y *= 1.45;
    let e = length(m) / r * (0.88 + 0.24 * noise(q * 1.3 + me)); let within = 1.0 - smoothstep(0.92, 1.0, e);
    if (within > best) { best = within; shine = (0.55 + 0.25 * h.y) * (0.82 - 0.44 * q.y / r - 0.18 * q.x / r) * (0.84 + 0.32 * noise(p * 5.0)) * (1.0 - 0.35 * smoothstep(0.75, 1.0, e)); }
  } }
  textureStore(earth_tile, id.xy, vec4f(a.x, best, clamp(shine, 0.0, 1.0), a.y));
}
