// A picture of the page, sent as points: the far land of web/distance.js.
@use var<storage, read> points: array<u32>;
@use var far_land: texture_storage_2d<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { textureStore(far_land, id.xy, unpack4x8unorm(points[id.y * textureDimensions(far_land).x + id.x])); }
