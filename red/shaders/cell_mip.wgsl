// Three textures half as large, or one of them alone.
@use var a: texture_2d<f32>;
@use var b: texture_2d<f32>;
@use var c: texture_2d<f32>;
@use var linear: sampler;
@use var a_out: texture_storage_2d<rgba8unorm, write>;
@use var b_out: texture_storage_2d<rgba8unorm, write>;
@use var c_out: texture_storage_2d<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let uv = (vec2f(id.xy) + 0.5) / vec2f(textureDimensions(a_out));
  textureStore(a_out, id.xy, textureSampleLevel(a, linear, uv, 0.0)); textureStore(b_out, id.xy, textureSampleLevel(b, linear, uv, 0.0)); textureStore(c_out, id.xy, textureSampleLevel(c, linear, uv, 0.0));
}
