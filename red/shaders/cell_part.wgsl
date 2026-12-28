// The cells of the engine (docs/PROTOCOL.md) as soft masks and colours: read through a smooth filter they give
// round outlines without corners. Two entries, because a pass may write only four textures.
@use var<storage, read> pix: array<u32>;
@use var<storage, read> depths: array<u32>;
@use var one: texture_storage_2d<rgba8unorm, write>;
@use var two: texture_storage_2d<rgba8unorm, write>;
@use var three: texture_storage_2d<rgba8unorm, write>;
@use var four: texture_storage_2d<rgba8unorm, write>;
struct Cell { rgb: vec3f, kind: u32, extra: u32, at: u32 }
fn cell(id: vec2u) -> Cell { let i = id.y * textureDimensions(one).x + id.x; let v = unpack4x8unorm(pix[i]); let a = pix[i] >> 24u; return Cell(v.rgb, a >> 5u, a & 31u, i); }
@compute @workgroup_size(8, 8) fn things(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(one))) { return; }
  let c = cell(id.xy); let e = f32(c.extra) / 31.0; let solid = c.kind == 1u || c.kind == 6u;
  textureStore(one, id.xy, vec4f(f32(c.kind == 1u), f32(c.kind == 6u), f32(c.kind == 5u), f32(c.kind == 2u)));
  var loose = 0.25; if (c.kind != 1u || c.extra == 2u) { loose = 0.0; } else if (c.extra == 1u || c.extra == 5u) { loose = 1.0; }
  textureStore(two, id.xy, select(vec4f(0.0), vec4f(c.rgb, loose), solid));                 // loose grains 1, stone 1/4, metal 0
  textureStore(three, id.xy, select(vec4f(0.0), vec4f(c.rgb, e), c.kind == 2u));
  textureStore(four, id.xy, vec4f(c.rgb, (f32(c.kind) * 32.0 + f32(c.extra)) / 255.0));     // as it came
}
@compute @workgroup_size(8, 8) fn lights(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(one))) { return; }
  let c = cell(id.xy); let e = f32(c.extra) / 31.0;
  textureStore(one, id.xy, select(vec4f(0.0), vec4f(c.rgb * (0.45 + 0.55 * e), 1.0), c.kind == 4u));
  textureStore(two, id.xy, select(vec4f(0.0), vec4f(c.rgb * e, e), c.kind == 3u));
  textureStore(three, id.xy, unpack4x8unorm(depths[c.at]));
  textureStore(four, id.xy, vec4f(0.0));
}
