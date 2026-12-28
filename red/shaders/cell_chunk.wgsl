// Light and air of the chunks, one point for 4 x 4 cells.
@use var<storage, read> light: array<u32>;
@use var<storage, read> aux: array<u32>;
@use var sun_map: texture_storage_2d<rgba8unorm, write>;
@use var air_map: texture_storage_2d<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(sun_map); if (any(id.xy >= size)) { return; } let i = id.y * size.x + id.x;
  textureStore(sun_map, id.xy, unpack4x8unorm(light[i])); textureStore(air_map, id.xy, unpack4x8unorm(aux[i]));
}
