// Chance for noise(): 256 x 256 random numbers that repeat.
@use var noise_tile: texture_storage_2d<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  var h = id.x * 374761393u + id.y * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u; h ^= h >> 16u;
  textureStore(noise_tile, id.xy, vec4f(f32(h & 255u), f32((h >> 8u) & 255u), f32((h >> 16u) & 255u), 255.0) / 255.0);
}
