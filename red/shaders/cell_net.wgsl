// The net of light under waves (red), veils (green) and the heads of clouds (blue), as web/bakes.js paints them.
#include cell_view
@use var net_tile: texture_storage_2d<rgba8unorm, write>;
fn ring(p: vec2f, n: f32) -> f32 { let i = floor(p); var f = fract(p); f = f * f * (3.0 - 2.0 * f); let a = i % n + n; let b = (i + 1.0) % n + n; return mix(mix(hash(a), hash(vec2f(b.x, a.y)), f.x), mix(hash(vec2f(a.x, b.y)), hash(b), f.x), f.y); }
fn puffs(u: vec2f) -> f32 {
  var sum = 0.0; var part = 0.56; var n = 6.0;
  for (var o = 0; o < 4; o++) {
    let g = u * n; let k0 = floor(g); var near = 1.0;
    for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) { let k = k0 + vec2f(f32(i), f32(j)); let d = k + hash2((k + n) % n + 57.0 + n) - g; near = min(near, dot(d, d)); } }
    sum += part * (1.0 - near); part *= 0.5; n *= 2.0;
  }
  return sum;
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let at = (vec2f(id.xy) + 0.5) / vec2f(textureDimensions(net_tile)); let q = at * 6.28318 - 250.0; var i = q; var c = 1.0;
  for (var n = 1; n < 5; n++) { let s = 23.0 * (1.0 - 3.5 / f32(n)); i = q + vec2f(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2f(q.x / (sin(i.x + s) * 200.0), q.y / (cos(i.y + s) * 200.0))); }
  let u = at + (vec2f(ring(at * 7.0, 7.0), ring(at * 7.0 + 3.0, 7.0)) - 0.5) * 0.16 + (vec2f(ring(at * 19.0, 19.0), ring(at * 19.0 + 5.0, 19.0)) - 0.5) * 0.05 + 1.0;
  let veil = ring(u * 5.0, 5.0) * 0.50 + ring(u * 11.0, 11.0) * 0.26 + ring(u * 23.0, 23.0) * 0.13 + ring(u * 47.0, 47.0) * 0.07 + ring(u * 95.0, 95.0) * 0.04;
  textureStore(net_tile, id.xy, vec4f(clamp(pow(abs(1.17 - pow(c / 5.0, 1.4)), 8.0), 0.0, 1.0), veil, clamp(puffs(at), 0.0, 1.0), 1.0));
}
