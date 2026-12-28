@use var a: texture_2d<f32>;
@use var linear: sampler;
@use var a_out: texture_storage_2d<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { textureStore(a_out, id.xy, textureSampleLevel(a, linear, (vec2f(id.xy) + 0.5) / vec2f(textureDimensions(a_out)), 0.0)); }
