// What all passes of the world know: the camera, the hour and the weather, and the small helpers they share.
// Colours here are numbers of the screen, as in docs/PROTOCOL.md; cell_end.wgsl turns them into film.
struct View {
  cam: vec4f,                  // x, y in cells, dots for a cell, pixels for a dot
  size: vec4f,                 // the picture in dots, the world in cells
  sky: vec4f,                  // seconds, hour 0..1, daylight 0..1, season 0..3
  air: vec4f,                  // weather, wind, moon, number of clouds
  land: vec4f,                 // horizon, level of the far land, 1 in the sea, 1 under a roof
  water: vec4f,                // colour of clean water
  tint: vec4f,                 // colour of the far land
  cloud: array<vec4f, 9>,      // x, y, how wide, stir * 20 * 2 (+ 64 when it rains)
  cloud_more: array<vec4f, 9>, // grey, seed, soot, sour
}
@use var<uniform> view: View;
@use var tiled: sampler;
@use var linear: sampler;
@use var noise_tile: texture_2d<f32>;

fn hash(q: vec2f) -> f32 { var p = fract(q * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn hash2(p: vec2f) -> vec2f { return vec2f(hash(p), hash(p + 17.3)); }
fn noise(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); return textureSampleLevel(noise_tile, tiled, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 256.0, 0.0).r; }
fn fbm(p: vec2f) -> f32 { return noise(p) * 0.52 + noise(p * 2.03 + 17.1) * 0.27 + noise(p * 4.1 + 5.3) * 0.14 + noise(p * 8.3) * 0.07; }
fn tone_of(c: vec3f) -> f32 { return dot(c, vec3f(0.30, 0.55, 0.15)); }
// 16 steps in a square of 4 x 4 dots.
fn weave(d: vec2i) -> f32 { let x = d.x & 3; let y = d.y & 3; let v = x ^ y; return (f32(((v & 1) << 3u) | ((y & 1) << 2u) | (v & 2) | ((y & 2) >> 1u)) + 0.5) / 16.0 - 0.5; }
