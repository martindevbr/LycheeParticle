// Leaves: small lit ones over the cells of a crown, and round clumps under them. All have one form here; the page
// has ten, which web/crowns.js finds from the species.
fn leaves(back: vec3f, p: vec2f, blow: f32, light: vec3f, sun_at: vec2f, depth: f32, mass0: f32) -> vec3f {
  let world = view.size.zw; let uv = p / world; let zoom = view.cam.z; let time = view.sky.x; let day = view.sky.z; let aa = clamp(0.8 / zoom, 0.03, 0.4); let dir = select(1.0, -1.0, view.air.y < 0.0);
  let gust = pow(max(0.0, sin(p.x * 0.045 - dir * time * 0.7)), 5.0) * (0.55 + 0.45 * sin(p.x * 0.013 + time * 0.11)) * min(2.6, 0.5 + abs(view.air.y) * 1.6);
  let wind = clamp(clamp((blow * 255.0 - 128.0) / 16.0, -3.0, 3.0) + view.air.y * 0.3 + dir * gust * 1.3, -4.0, 4.0); let off = sun_at * 3.0 / world; let inside = soft(mask, uv, 3.0).b;
  let lit = (textureSampleLevel(mask, linear, uv - off, 2.4).b - textureSampleLevel(mask, linear, uv + off, 2.4).b) * 0.75 + (textureSampleLevel(mask, linear, uv - off * 2.4, 3.6).b - textureSampleLevel(mask, linear, uv + off * 2.4, 3.6).b) * 0.6; let edge = 1.0 - smoothstep(0.45, 0.92, inside); let veins = smoothstep(7.0, 13.0, zoom);
  var best = -1.0; var cover = 0.0; var leaf = vec3f(0.0); var sum = vec3f(0.0); var n = 0.0; let first = floor(p - 0.5) - 1.0;      // 4 x 4 cells are all that can reach this point
  for (var j = 0; j < 4; j++) { for (var i = 0; i < 4; i++) {
    let k = first + vec2f(f32(i), f32(j)); let mid = p - k - 0.5; if (dot(mid, mid) > 3.6) { continue; } let t = kind_at(k); let v = i32(t.a * 255.0 + 0.5); if (v >> 5u != 5) { continue; }
    sum += t.rgb; n += 1.0; let high = f32(v & 31) / 31.0; let h = hash2(k); var at = k + 0.5 + (h - 0.5) * 1.2; at.x += (sin(time * 1.2 + k.x * 0.09 + k.y * 0.05) * 0.5 + wind * 0.2) * (0.2 + high * 1.1) * 0.6 + sin(time * 2.3 + h.x * 40.0) * 0.06; let d0 = p - at; if (dot(d0, d0) > 1.6) { continue; }
    let a = (h.x - 0.5) * 2.4 + select(2.5, 0.6, h.y > 0.5); let r = 0.86 + 0.40 * h.y; let q = mat2x2f(cos(a), sin(a), -sin(a), cos(a)) * d0 / r; if (abs(q.x) >= 1.0) { continue; }
    let y = abs(q.y); let wide = 0.50 * (1.0 - q.x * q.x) * (1.0 - 0.28 * q.x); let d = y - wide; cover = max(cover, 1.0 - smoothstep(-aa * 1.2, aa * 0.3, d));
    if (d < 0.0 && h.y > best) {
      best = h.y; let up = vec2f(-sin(a), cos(a)) * select(-1.0, 1.0, q.y > 0.0); let rib = 1.0 - smoothstep(0.0, 0.04 + aa * 0.5, y); let li = dot(d0, sun_at) * 0.34 + dot(up, sun_at) * 0.13 * smoothstep(0.0, 0.10, y);
      leaf = t.rgb * (0.70 + 0.24 * hash(k + 5.0) + 0.20 * smoothstep(0.2, 1.1, h.y) + li + (rib * 0.20 - smoothstep(-0.09, 0.0, d) * 0.10) * veins); leaf += t.rgb * vec3f(1.05, 1.0, 0.35) * edge * day * (0.10 + 0.22 * smoothstep(0.0, 0.8, dot(d0, sun_at)));      // light through the leaves of the rim
    }
  } }
  if (n < 0.5) { return back; }
  let clump = noise(p * 0.21 + 3.0) * 0.6 + noise(p * 0.45) * 0.4; var glow_ = mix(vec3f(1.0), vec3f(0.55, 0.85, 0.92), smoothstep(0.0, 30.0, depth) * 0.7) * (1.06 + lit * 0.95 - inside * 0.34 + (clump - 0.5) * 0.65) * light;
  let g = p / 8.5 + vec2f(noise(p * 0.12), noise(p * 0.12 + 7.0)) * 0.8; let b = floor(g); var to = vec2f(0.0); var near = 9.0; var next = 9.0;
  for (var j = -1; j < 2; j++) { for (var i = -1; i < 2; i++) { let k = b + vec2f(f32(i), f32(j)); let v = k + 0.25 + hash2(k) * 0.5 - g; let l = dot(v, v); if (l < near) { next = near; near = l; to = -v; } else { next = min(next, l); } } }
  let ball = normalize(vec3f(to * 1.55, sqrt(max(0.06, 1.0 - dot(to, to) * 2.0)))); glow_ *= clamp(0.46 + 0.84 * max(dot(ball, normalize(vec3f(sun_at.x, sun_at.y - 0.35, 0.75))), -0.2) - 0.40 * (1.0 - smoothstep(0.0, 0.34, sqrt(next) - sqrt(near))), 0.36, 1.36) * (1.0 + gust * 0.13);
  let full = dot(light, vec3f(0.333)); let dim = dot(glow_, vec3f(0.333)); if (dim < full * 0.72) { glow_ *= mix(full * 0.72, max(dim, full * 0.40), 0.35) / max(dim, 0.01); }
  glow_ *= mix(vec3f(1.0), mix(vec3f(0.78, 0.94, 1.24), vec3f(1.13, 1.05, 0.76), smoothstep(0.50, 1.15, dim / max(full, 0.01))), 0.35 + 0.65 * day);
  let c = mix(back, sum / n * 0.52 * glow_, smoothstep(0.40 - aa, 0.62 + aa, mass0)); return mix(c, max(leaf, sum / n * 0.50) * glow_, cover);
}
