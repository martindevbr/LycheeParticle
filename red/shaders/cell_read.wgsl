// Reading the masks: smooth, soft, and towards the sun; and the ground made of them.
@use var<storage, read> lines: array<vec4f>;      // for each column: line of the water, 0, top of the ground, face of the earth
@use var mask: texture_2d<f32>;
@use var stuff: texture_2d<f32>;
@use var fluid: texture_2d<f32>;
@use var cells: texture_2d<f32>;
@use var glow: texture_2d<f32>;
@use var smoke: texture_2d<f32>;
@use var depth_map: texture_2d<f32>;
@use var sun_map: texture_2d<f32>;
@use var air_map: texture_2d<f32>;
@use var net_tile: texture_2d<f32>;
@use var earth_tile: texture_2d<f32>;

// Cubic B-spline in four linear reads.
fn cubic(t: texture_2d<f32>, q: vec2f) -> vec4f {
  let size = view.size.zw; let p = q - 0.5; let i = floor(p); let f = p - i; let g = 1.0 - f;
  let w0 = g * g * g / 6.0; let w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f); let w2 = 2.0 / 3.0 - 0.5 * g * g * (2.0 - g); let w3 = f * f * f / 6.0;
  let s0 = w0 + w1; let s1 = w2 + w3; let a = (i - 0.5 + w1 / s0) / size; let b = (i + 1.5 + w3 / s1) / size;
  return (textureSampleLevel(t, linear, a, 0.0) * s0.x + textureSampleLevel(t, linear, vec2f(b.x, a.y), 0.0) * s1.x) * s0.y + (textureSampleLevel(t, linear, vec2f(a.x, b.y), 0.0) * s0.x + textureSampleLevel(t, linear, b, 0.0) * s1.x) * s1.y;
}
fn soft(t: texture_2d<f32>, uv: vec2f, lod: f32) -> vec4f {
  let r = exp2(lod) * 0.5 / view.size.zw;
  return 0.25 * (textureSampleLevel(t, linear, uv + r, lod) + textureSampleLevel(t, linear, uv - r, lod) + textureSampleLevel(t, linear, uv + vec2f(r.x, -r.y), lod) + textureSampleLevel(t, linear, uv + vec2f(-r.x, r.y), lod));
}
fn kind_at(k: vec2f) -> vec4f { return textureLoad(cells, clamp(vec2i(k), vec2i(0), vec2i(view.size.zw) - 1), 0); }
fn caustic(p: vec2f, t: f32) -> f32 { let lod = max(0.0, log2(7.0 / view.cam.z)); return 2.2 * min(textureSampleLevel(net_tile, tiled, p * 0.0137 + vec2f(t * 0.021, t * 0.013), lod).r, textureSampleLevel(net_tile, tiled, p * 0.0121 - vec2f(t * 0.017, -t * 0.015) + 0.37, lod).r); }
// What stands between a place and the sun: a cone that widens, so a shadow is sharp at its foot and soft far away.
fn shadow(p: vec2f, to: vec2f) -> f32 {
  let dir = normalize(to); var s = 1.0; var d = 1.1;
  for (var k = 0; k < 9; k++) { let q = p + dir * d; if (q.y < 0.0) { break; } let m = textureSampleLevel(mask, linear, q / view.size.zw, log2(1.0 + d * 0.34)); s *= 1.0 - 0.60 * smoothstep(0.16, 0.90, m.r + m.b * 0.8); d *= 1.52; }
  return smoothstep(0.04, 0.96, s);
}
// GGX: rough surfaces spread the shine wide and faint.
fn gloss(n: vec3f, l: vec3f, rough: f32, f0: f32) -> f32 { let h = normalize(l + vec3f(0.0, 0.0, 1.0)); let a = rough * rough; let nh = max(dot(n, h), 0.0); let k = nh * nh * (a * a - 1.0) + 1.0; return min(3.0, a * a / (k * k) * 0.25 * (f0 + (1.0 - f0) * pow(1.0 - max(n.z, 0.0), 5.0)) * max(dot(n, l), 0.0)); }

// Solids: colour, and how much they cover. Earth in layers, grains, stone with its relief, metal, glass.
fn ground_at(p: vec2f, uv: vec2f, what: vec4f, hot: f32, deep: vec4f, row: vec4f, light: vec3f, sky: vec3f, lamp: vec3f, sun_at: vec2f, direct: f32, sun: f32, back: vec3f) -> vec4f {
  let world = view.size.zw; let zoom = view.cam.z; let day = view.sky.z; let indoor = view.land.w; let reef = view.land.z; let aa = clamp(0.8 / zoom, 0.03, 0.4); let under = select(p.y - row.w, -9.0, indoor > 0.5); let solid = what.r + what.g;
  var own = cubic(stuff, p); let wide = soft(stuff, uv, 2.6); let wide_mask = soft(mask, uv, 2.6); var full = solid; var gap = max(0.0, 1.0 - solid - what.b - what.a - hot);
  let raw = select(wide.a / max(0.02, wide_mask.r), own.a / max(solid, 0.001), solid > 0.02); let rough = smoothstep(0.05, 0.22, raw) * smoothstep(1.6, 4.0, zoom) * (1.0 - 0.85 * reef);
  if (rough > 0.01) {      // edges are chipped, and where two materials meet they bite into each other
    let q = p + rough * ((vec2f(noise(p * 0.85), noise(p * 0.85 + 9.0)) - 0.5) * 1.5 + (vec2f(noise(p * 2.7 + 3.0), noise(p * 2.7 + 13.0)) - 0.5) * 0.45); let m = cubic(mask, q); own = cubic(stuff, q); full = m.r + m.g; gap = max(0.0, 1.0 - full - m.b - m.a - hot) + max(0.0, m.a - what.a);
  }
  let far = wide.rgb / max(0.02, wide_mask.r + wide_mask.g); let close = select(far, own.rgb / max(full, 0.001), full > 0.02); let base = mix(close, far, 0.5 * (1.0 - smoothstep(0.05, 0.22, length(close - far)) * 0.85));
  var cover = smoothstep(0.36 - aa, 0.36 + aa, full / (full + gap + what.a + hot + 1e-4)); let glass = what.g / max(solid, 0.01); var loose = clamp((raw - 0.3) / 0.7, 0.0, 1.0);
  let e = vec2f(1.2, 0.0) / world; let u = vec2f(0.0, 1.2) / world; let slope = vec2f(textureSampleLevel(mask, linear, uv + e, 1.3).r - textureSampleLevel(mask, linear, uv - e, 1.3).r, textureSampleLevel(mask, linear, uv + u, 1.3).r - textureSampleLevel(mask, linear, uv - u, 1.3).r); let lit = slope.y * 0.8 + slope.x * 0.35;
  let inside = soft(mask, uv, 3.4).r; let over = deep.r * 255.0; let low = smoothstep(0.0, 80.0, p.y - row.z); let seen = mix(mix(smoothstep(0.0, 0.95, deep.a), 1.0, 0.16 + 0.14 * day), 1.0, indoor);
  // How far up is the open air? Near it the ground takes the shadows of what stands over it.
  var face = p; var up = 0.0; for (var k = 0; k < 6; k++) { if (textureSampleLevel(mask, linear, face / world, 0.0).r < 0.5) { break; } face.y -= 1.4; up += 1.4; }
  let bare = (1.0 - smoothstep(3.0, 8.0, up)) * (1.0 - glass); var thrown = 1.0; if (bare > 0.01 && direct > 0.01) { thrown = mix(1.0, shadow(face - vec2f(0.0, 0.5), sun_at), bare * direct); }
  let corner = max(smoothstep(0.58, 0.92, textureSampleLevel(mask, linear, (face - vec2f(0.0, 1.5)) / world, 2.6).r), smoothstep(0.55, 0.90, textureSampleLevel(mask, linear, (face - vec2f(0.0, 3.0)) / world, 3.8).r));
  var tone = (sky * (0.66 + 0.34 * sun) * mix(vec3f(0.54, 0.60, 0.72), vec3f(1.05, 1.03, 0.99), thrown) * seen + vec3f(0.085, 0.11, 0.19) * seen * (1.0 - day) + lamp) * (1.0 - 0.42 * corner * bare) * mix(vec3f(1.0), vec3f(0.80, 0.90, 0.92), smoothstep(0.0, 40.0, over) * (0.8 - 0.55 * loose));
  let dark = dot(base, vec3f(0.35, 0.5, 0.15)); let warm = base.r / max(base.b, 0.01);
  var body = mix(base, vec3f(tone_of(base)), 0.06) * 1.20 * (1.0 + lit * 0.42) * (1.0 - 0.38 * low) * (0.97 + 0.06 * noise(p * 0.9));
  let dune = smoothstep(1.2, 1.4, warm) * smoothstep(0.76, 0.80, base.g / max(base.r, 0.01)) * smoothstep(0.34, 0.40, dark) * step(0.0, under) * (1.0 - glass); loose = max(loose, dune);
  let brown = smoothstep(1.15, 1.45, warm) * (1.0 - smoothstep(0.40, 0.54, dark)); let earth = brown * max(loose, step(0.0, under)) * (1.0 - smoothstep(0.36, 0.52, dark)); let wood = brown * (1.0 - loose) * (1.0 - step(0.0, under));
  let lod = max(0.0, log2(16.0 / zoom)); let tile = textureSampleLevel(earth_tile, tiled, p / 128.0, lod); let fine_view = smoothstep(2.0, 5.0, zoom);
  body *= 1.0 + earth * ((tile.r - 0.5) * 1.5 * mix(0.6, 1.0, fine_view) + (fbm(p * 0.13) - 0.5) * 0.4) + wood * (1.0 - glass) * ((noise(vec2f(p.x * 2.1 + noise(p * 0.3) * 1.6, p.y * 0.24)) - 0.5) * 0.42 + (noise(vec2f(p.x * 5.0, p.y * 0.7)) - 0.5) * 0.18);
  if (earth > 0.01 && under > -1.0) {      // humus above, then veined soil with stones, clay in bands far down, roots
    let d = under + (noise(p * vec2f(0.09, 0.2)) - 0.5) * 9.0; let humus = 1.0 - smoothstep(2.0, 9.0, d); let clay = smoothstep(20.0, 34.0, d);
    var rich = body * mix(vec3f(1.22, 1.14, 1.06), vec3f(1.05, 0.98, 0.92), humus); rich = mix(rich, dot(body, vec3f(0.34)) * vec3f(1.85, 1.08, 0.74), clay * 0.55) * (1.0 + clay * 0.16 * sin((p.y + noise(p * vec2f(0.05, 0.1)) * 9.0) * 0.9));
    rich = mix(rich, mix(vec3f(0.42, 0.37, 0.32), vec3f(0.58, 0.49, 0.39), noise(p * 0.2)) * tile.b * 1.6, tile.g * fine_view * 0.9);
    let x = p.x + (noise(p * vec2f(0.16, 0.30)) - 0.5) * 7.0 + sin(p.y * 0.8) * 0.3; let id = floor(x / 3.6); let v = under / (4.0 + 17.0 * hash(vec2f(id, 5.0)));
    if (hash(vec2f(id, 21.0)) > 0.35 && v > 0.0 && v < 1.0) { let w = 0.20 * (1.0 - v) + 0.03; rich = mix(rich, vec3f(0.50, 0.38, 0.25), (1.0 - smoothstep(w, w + aa + 0.06, abs(fract(x / 3.6) * 3.6 - 1.8))) * fine_view * 0.55 * (1.0 - v)); }
    body = mix(body, rich, earth * smoothstep(-1.0, 1.0, under));
  }
  let here = kind_at(p); let kind = i32(here.a * 255.0 + 0.5);
  var rock = (1.0 - loose) * (1.0 - glass) * (1.0 - brown) * smoothstep(1.6, 4.0, zoom) * mix(smoothstep(0.42, 0.68, inside), 0.35 + 0.65 * smoothstep(0.08, 0.35, inside), rough) * (1.0 - smoothstep(0.70, 0.82, dark)); if ((kind & 31) == 2) { rock = 0.0; }
  body = mix(body, mix(close, far, 0.12) * (1.0 + lit * 0.62) * (1.0 - 0.38 * low) * (1.0 + (tile.a - 0.5) * 1.5), rock);
  if (reef > 0.5) {      // blocks of the sea: flat faces, straight borders
    if (kind == 32 && dune < 0.3 && loose < 0.5) { cover = 1.0; body = here.rgb * 1.10 * (1.0 + 0.30 * lit); rock = 0.0; tone = mix(tone, vec3f(mix(0.42, 1.0, day)) * mix(vec3f(0.74, 0.82, 0.94), vec3f(1.04), thrown) * mix(1.0, seen, 0.55) + lamp, 0.8); }
    else if (kind >> 5u == 2 && loose < 0.5) { cover = 0.0; }
  }
  let metal = (1.0 - smoothstep(0.02, 0.06, raw)) * (1.0 - glass) * (1.0 - brown); var bump = vec2f(0.0);
  if (fine_view > 0.01 && (rock > 0.01 || earth > 0.01)) { let w = vec2f(earth * 1.5, rock * 2.4); bump = vec2f(dot(textureSampleLevel(earth_tile, tiled, (p + vec2f(0.30, 0.0)) / 128.0, lod).ra - tile.ra, w), dot(textureSampleLevel(earth_tile, tiled, (p + vec2f(0.0, 0.30)) / 128.0, lod).ra - tile.ra, w)) * fine_view; }
  let n = normalize(vec3f(slope * -0.9 - bump * 1.9, 1.0)); let to = normalize(vec3f(sun_at, 0.80)); body *= mix(1.0, clamp(dot(normalize(vec3f(-bump * 1.9, 1.0)), to) / to.z, 0.35, 1.75), 0.75 * (0.35 + 0.65 * day));
  // loose grains: pebbles of gravel, nine specks to a cell of any other powder
  var show = loose * smoothstep(1.5, 3.0, zoom) * (1.0 - earth * 0.6); let rest = 1.0 - smoothstep(0.86, 0.995, inside) * (1.0 - dune * 0.85);
  if (show > 0.01) {
    var rim = 0.0; var best = -1.0; var stone = body; let blur = clamp(aa * 1.5, 0.12, 0.9); let f3 = p * 3.0;
    for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
      let k = floor(p) + vec2f(f32(i), f32(j)); let t = kind_at(k); if (i32(t.a * 255.0 + 0.5) != 37) { continue; }
      let h = hash2(k); let q = p - k - 0.5 - (h - 0.5) * 0.7; let r = 0.30 + 0.26 * hash(k + 6.1) + 0.42 * smoothstep(0.80, 1.0, hash(k + 3.7)); let d = length(q) / r; rim = max(rim, 1.0 - smoothstep(1.0 - aa * 1.6, 1.0, d));
      if (d < 1.0 && h.y > best) { best = h.y; stone = t.rgb * (0.76 + 0.40 * h.x - 0.18 * q.x / r - 0.31 * q.y / r) + pow(max(0.0, 1.0 - length(q / r + vec2f(0.32, 0.40)) * 1.9), 2.0) * 0.38; }
    } }
    for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
      let k = floor(f3) + vec2f(f32(i), f32(j)); let of_ = floor((k + 0.5) / 3.0 + (hash2(k + 31.7) - 0.5) * 0.8); let t = kind_at(of_); let sort = i32(t.a * 255.0 + 0.5); if (sort != 33 && !(sort == 32 && dune > 0.3)) { continue; }
      let h = hash2(k + 0.5); let d = length(f3 - k - 0.5 - (h - 0.5) * 0.8) / (0.42 + 0.26 * h.y); let in3 = 1.0 - smoothstep(1.0 - blur, 1.0 + blur * 0.4, d); if (in3 <= rim) { continue; }
      rim = in3; stone = t.rgb * (0.74 + 0.34 * h.x + 0.16 * hash(of_ + 2.7)) + step(0.965, hash(k + 1.9)) * 0.16;
    } }
    show *= max(rest, 0.35); body = mix(mix(body, body * (0.62 + 0.55 * noise(p * 5.0) + 0.20 * noise(p * 11.0)), show), stone * (1.0 - 0.3 * low), rim * show);
    cover = max(cover * (1.0 - show * (1.0 - rim) * (1.0 - smoothstep(0.45, 0.8, solid))), rim * show);
  }
  if (indoor < 0.5 && under < 9.0) {      // a wet dark rim, light nets on a shallow bed, the shade of crowns
    let top = 1.0 - smoothstep(0.0, 5.0, under); body *= 1.0 - 0.42 * smoothstep(0.02, 0.35, textureSampleLevel(mask, linear, uv - vec2f(0.0, 1.0) / world, 2.4).a * (1.0 - smoothstep(0.0, 1.5, over)));
    if (over > 0.5) { body += body * vec3f(0.8, 1.0, 0.85) * caustic(p * 1.3 + noise(p * 0.05) * 9.0, view.sky.x) * 1.3 * top * day * smoothstep(0.5, 3.0, over) * (1.0 - smoothstep(8.0, 60.0, over)); }
    body *= 1.0 - 0.34 * clamp(textureSampleLevel(mask, linear, uv - vec2f(0.0, 7.0) / world, 3.0).b * 1.3 + textureSampleLevel(mask, linear, uv - vec2f(0.0, 20.0) / world, 4.2).b * 0.8, 0.0, 1.0) * top * day;
  }
  var out = body * max(tone, vec3f(0.185, 0.190, 0.235));
  if (glass > 0.01) { let sheen = pow(0.5 + 0.5 * sin((p.x * 0.7 + p.y) * 0.16), 12.0) * 0.10 + clamp(lit, 0.0, 1.0) * 0.2 + 0.10; out = mix(out, mix(back, vec3f(0.86, 0.95, 0.95) * sky, 0.16) + sheen * sky, glass * (1.0 - smoothstep(0.35, 0.70, textureSampleLevel(mask, linear, uv, 4.0).r))); }
  let raspy = clamp(mix(mix(0.62, 0.92, max(earth, loose)), 0.30, metal) + (noise(p * 2.3) - 0.5) * 0.24 + (0.5 - tile.a) * 0.30 * rock, 0.16, 1.0); let side = -slope / max(length(slope), 0.001); let toward = dot(side, normalize(sun_at));
  out += (1.0 - glass) * (mix(vec3f(1.0, 0.96, 0.86), base * 1.6, metal * 0.7) * gloss(n, to, raspy, mix(0.045, 0.62, metal)) * direct * thrown * (0.35 + 0.65 * sun) * bare * (1.0 - 0.7 * show) + mix(sky * vec3f(0.55, 0.68, 0.85), vec3f(1.0, 0.90, 0.70), max(toward, 0.0) * direct) * pow(1.0 - n.z, 2.0) * smoothstep(-0.35, 0.8, toward) * mix(0.45, 1.0, thrown) * 1.5 * bare * (0.30 + 0.70 * day));
  if (reef > 0.5 && p.y > view.land.y) { out = mix(out, vec3f(0.10, 0.36, 0.62) * mix(0.4, 1.0, day), 0.05 + 0.20 * smoothstep(0.0, max(120.0, world.y - view.land.y), p.y - view.land.y)); }
  return vec4f(out, cover);
}
