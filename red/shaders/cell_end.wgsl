// The picture of large dots on the canvas: light that spreads, few tones on what has a surface, the curve of film.
#include cell_view
@use var picture: texture_2d<f32>;
@use var bloom: texture_2d<f32>;
@use var mask: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0); }
fn film(c: vec3f) -> vec3f { let a = pow(max(c, vec3f(0.0)), vec3f(2.2)) * 0.74; let x = a * (2.51 * a + 0.03) / (a * (2.43 * a + 0.59) + 0.14) * 1.17; return pow(clamp(x, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)); }
fn join(a: vec3f, b: vec3f) -> vec3f { return pow(pow(max(a, vec3f(0.0)), vec3f(2.2)) + pow(max(b, vec3f(0.0)), vec3f(2.2)), vec3f(1.0 / 2.2)); }
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let k = vec2i(at.xy / view.cam.w); let t = textureLoad(picture, min(k, vec2i(view.size.xy) - 1), 0); var c = t.rgb;
  let top = max(c.r, max(c.g, c.b)); if (top > 1.0) { c *= (1.0 + 0.30 * (1.0 - exp(1.0 - top))) / top * mix(vec3f(1.0), vec3f(1.0, 0.90, 0.62), t.a * smoothstep(1.0, 2.5, top) * step(c.b, c.r)); }
  let p = view.cam.xy + (vec2f(k) + 0.5 - view.size.xy * 0.5) / view.cam.z; let uv = p / view.size.zw; let day = view.sky.z;
  var what = vec4f(0.0); if (all(uv > vec2f(0.0)) && all(uv < vec2f(1.0))) { what = textureSampleLevel(mask, linear, uv, 0.0); }
  let bright = tone_of(c); var few = floor(sqrt(max(bright, 0.0)) * 20.0 + 0.5 + weave(k) * 0.42) / 20.0; few *= few;
  c = mix(c, c * few / max(bright, 0.004), clamp(what.r + what.b, 0.0, 1.0) * (1.0 - t.a) * smoothstep(0.01, 0.06, bright) * 0.85);
  let halo = textureSampleLevel(bloom, linear, at.xy / (view.size.xy * view.cam.w), 0.0).rgb * 0.8; c = join(c, halo / (1.0 + 1.2 * max(halo.r, max(halo.g, halo.b))) * (1.0 - 0.75 * t.a));
  c *= mix(1.13, 0.98, day); c = mix(c, film(c), 0.86);
  let tone = tone_of(c); let night = (1.0 - day) * (1.0 - view.land.w); c = mix(c, tone * vec3f(0.78, 0.94, 1.24), 0.26 * night * (1.0 - smoothstep(0.30, 0.75, tone)) * (1.0 - t.a)); c += vec3f(0.010, 0.017, 0.036) * (1.0 - smoothstep(0.0, 0.14, tone));
  let v = at.xy / (view.size.xy * view.cam.w) - 0.5; c *= 1.0 - dot(v, v) * 0.08;
  return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)) + (fract(52.9829 * fract(dot(at.xy, vec2f(0.06711, 0.00584)))) - 0.5) / 170.0, 1.0);
}
