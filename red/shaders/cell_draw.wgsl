// The world, one point for each dot, from back to front: sky and far land, hollows, liquid, smoke, solids, leaves,
// fire. The rules are those of web/shaders.js; docs/REDLYCHEE.md says which of its effects are not here yet.
#include cell_view
#include cell_read
#include cell_sky
#include cell_leaf
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0); }
struct Out { @location(0) picture: vec4f, @location(1) shine: vec4f }      // alpha of picture: how much of it the place gives itself

fn leave(c: vec3f, own: f32) -> Out {
  let top = max(c.r, max(c.g, c.b)); return Out(vec4f(c, own), vec4f(min(c, vec3f(6.0)) * clamp(max(own, smoothstep(1.02, 1.7, top)), 0.0, 1.0), 1.0));
}

@fragment fn fs(@builtin(position) at: vec4f) -> Out {
  let p = view.cam.xy + (at.xy - view.size.xy * 0.5) / view.cam.z; let world = view.size.zw; let uv = p / world; let zoom = view.cam.z;
  let time = view.sky.x; let day = view.sky.z; let indoor = view.land.w; let reef = view.land.z; let wind = view.air.y;
  let sun_up = sin((view.sky.y - 0.25) * 6.28318); let dusk = exp(-pow((sun_up - 0.04) / 0.2, 2.0)); let grey = select(select(0.0, 0.55, view.air.x > 1.5), 0.8, view.air.x > 3.5);
  let l = textureSampleLevel(sun_map, linear, uv, 0.0); let air = textureSampleLevel(air_map, linear, uv, 0.0); let sun = sqrt(l.r); let aa = clamp(0.8 / zoom, 0.03, 0.4);
  let full = 0.5 - 0.5 * cos(view.air.z * 6.28318);
  let lamp = min(l.gba * 1.3 * (0.92 + 0.16 * noise(vec2f(time * 2.6, p.x * 0.021 + p.y * 0.013))), vec3f(1.6));
  let sky = mix(vec3f(0.27, 0.34, 0.52) * (0.86 + 0.22 * full), mix(vec3f(1.0), vec3f(1.08, 0.85, 0.70), dusk * 0.7), day) * (1.0 - grey * 0.18); let light = sky * (0.58 + 0.42 * sun) + lamp;
  let sun_at = vec2f(-cos((view.sky.y - 0.25) * 6.28318) * select(-0.9, 0.9, day > 0.03), -0.85); let direct = max(day, 0.24 * full * (1.0 - smoothstep(0.0, 0.03, day)) * (1.0 - indoor)) * (1.0 - grey * 0.8) * (1.0 - indoor * 0.6);
  let inside = all(uv > vec2f(0.0)) && all(uv < vec2f(1.0));

  let hot = cubic(glow, p); let shimmer = clamp(textureSampleLevel(glow, linear, uv + vec2f(0.0, 7.0) / world, 3.0).a * 2.5, 0.0, 1.0);
  var c = backdrop(p + shimmer * vec2f(sin(p.y * 1.5 + time * 5.0) + 0.6 * sin(p.y * 2.9 + time * 7.3 + p.x * 0.3), 0.5 * sin(p.x * 0.8 + p.y * 1.1 + time * 6.0)) * 0.55, at.xy, dusk, grey);
  if (p.y < 2.4 && indoor < 0.5) { return leave(c, 0.0); }

  // near its line water is read a little higher or lower: small waves
  let row = lines[u32(clamp(p.x, 0.0, world.x - 1.0))]; let still = row.x > 0.0; var pw = p;
  if (still) { let a = wind * 0.03 + 0.07; pw.y -= (sin(p.x * 0.55 - time * 1.1) * a * 0.7 + sin(p.x * 0.23 + time * 0.7) * a + sin(p.x * 1.27 - time * 1.6) * a * 0.3) * (1.0 - smoothstep(4.0, 16.0, abs(p.y - row.x))); }
  let deep = cubic(depth_map, p); var what = cubic(mask, p); if (still) { what.a = cubic(mask, pw).a; }
  let solid = what.r + what.g; let open = max(0.0, 1.0 - solid - what.b - what.a - hot.a); let ground = row.z; let under = select(p.y - row.w, -9.0, indoor > 0.5);
  if (air.r * 255.0 > 12.0) { let n = fbm((p - vec2f(time * (0.5 + wind * 0.8), 0.0)) * vec2f(0.020, 0.042)); let body = smoothstep(50.0, 210.0, air.r * 255.0 + (n - 0.5) * 220.0) * mix(0.15, 0.85, 1.0 - smoothstep(0.45, 0.85, p.y / view.land.x)) * select(1.0, 0.35, view.air.w > 0.0); c = mix(c, (vec3f(0.80, 0.85, 0.85) + (n - 0.5) * 0.3) * sky * (1.0 - grey * 0.4), body); }
  let hollow = select(deep.g, 0.0, indoor > 0.5);
  if (hollow > 0.01) {      // galleries: dark earth, a soft light on the walls
    let wall = soft(mask, uv, 2.2).r; let up = textureSampleLevel(mask, linear, uv - vec2f(0.0, 2.2) / world, 1.6).r; let down = textureSampleLevel(mask, linear, uv + vec2f(0.0, 2.0) / world, 1.6).r;
    let hole = vec3f(0.112, 0.078, 0.054) * (0.75 + 0.5 * noise(p * 0.7)) + vec3f(0.200, 0.138, 0.090) * smoothstep(0.25, 0.85, wall) * (0.55 + 0.6 * down - 0.35 * up);
    c = mix(c, hole * (max(light, vec3f(0.78)) * 0.75 + lamp * 0.6), smoothstep(0.04, 0.85, hollow));
  }

  // liquid
  if (what.a > 0.004) {
    let w = pw + vec2f(0.0, select((sin(p.x * 0.42 + time * 1.5) + sin(p.x * 0.19 - time)) * 0.10, 0.0, still)); let liq = cubic(fluid, pw);
    let m = cubic(mask, w).a; let share = m / (m + open + 1e-4); let cover = smoothstep(0.33 - aa, 0.33 + aa, share); let depth = deep.r * 255.0; let dep = depth * 2.58; let q = p * 2.58;
    var base = liq.rgb / what.a; let op = liq.a / what.a; let clear = 1.0 - smoothstep(0.55, 0.95, op); let r = base - view.water.rgb; base = mix(base, vec3f(0.285, 0.665, 0.735), exp(-dot(r, r) * 28.0));
    base *= exp(-min(dep, 420.0) * vec3f(0.0072, 0.0033, 0.0017) * (0.45 + 0.55 * clear));      // each metre takes its part, of red the most
    let level = view.land.y; let sea = clear * (1.0 - indoor) * mix(smoothstep(8.0, 40.0, depth) * 0.45, 1.0, reef); let far = select(depth, max(0.0, p.y - level), reef > 0.5); let low = select(smoothstep(0.0, 130.0, depth), smoothstep(0.0, max(110.0, (world.y - level) * 1.05), far), reef > 0.5);
    if (sea > 0.01) {      // one open blue; in it stand walls of blocks, row behind row
      var blue = mix(vec3f(0.22, 0.78, 0.98), vec3f(0.09, 0.50, 0.93), smoothstep(0.0, 0.42, low)); blue = mix(blue, vec3f(0.045, 0.235, 0.62), smoothstep(0.35, 1.0, low));
      base = mix(base, blue * mix(vec3f(0.34, 0.40, 0.52), vec3f(1.0), day), sea * mix(0.65, 0.96, reef)); blue = base;
      if (reef > 0.5) {
        for (var n = 0; n < 3; n++) {
          let f = f32(n); let slow = 0.66 - f * 0.18; let t = plane8(n, p, slow, world.y - 8.0 + (view.cam.y - world.y * 0.6) * slow * 0.5, max(1.0, (world.y - level) / 185.0)); let haze = smoothstep(world.y - 70.0, world.y, p.y) * 0.25;
          base = mix(base, mix(blue, t.rgb * mix(vec3f(0.24, 0.32, 0.48), vec3f(0.80, 1.02, 1.14), day), (0.42 + f * 0.17) * (1.0 - haze)), t.a * sea);
        }
        base += vec3f(0.05, 0.09, 0.09) * (noise(p * vec2f(0.021, 0.034) + vec2f(time * 0.03, 0.0)) * 0.6 + noise(p * vec2f(0.055, 0.075) - vec2f(time * 0.02, 0.0)) * 0.4 - 0.45) * day;
      }
    }
    let netty = mix(1.0, exp(-far / 26.0), reef); let sunlit = mix(1.0, shadow(vec2f(p.x + sun_at.x * 0.55 * depth, p.y - depth - 1.0), sun_at), direct);
    let ray = max(0.0, sin(q.x * 0.05 - q.y * 0.022 + time * 0.35) * sin(q.x * 0.021 - q.y * 0.009 - time * 0.22 + 1.0)); let where5 = p * vec2f(1.0, 1.5) + noise(p * 0.03 + time * 0.03) * 20.0;
    let nets = vec3f(caustic(where5 + vec2f(0.45, 0.25), time), caustic(where5, time), caustic(where5 - vec2f(0.45, 0.25), time));      // each colour is bent a little otherwise
    base += clear * (0.35 + 0.65 * sunlit) * (ray * 0.18 * day * exp(-dep / 140.0) + nets * 0.32 * netty * (0.25 + 0.75 * day) * exp(-dep / 120.0)) * vec3f(0.74, 1.0, 0.92);
    let through = mix(vec3f(0.27, 0.35, 0.36), vec3f(0.10, 0.15, 0.17), smoothstep(0.0, 60.0, depth)) * 1.1;
    var body = mix(through, base, mix(mix(0.97, min(0.925, 0.69 + dep * 0.00125), clear), 0.985, reef * sea));
    if (reef > 0.5) { body *= mix(vec3f(1.0), sky, 0.35) + lamp * 0.7; } else { body *= sky * (0.86 + 0.14 * sun) * mix(mix(0.10, 1.0, smoothstep(0.05, 0.60, deep.a)), 1.0, indoor) + lamp * 0.7; }
    let up = clamp((cubic(mask, w + vec2f(0.0, 0.9)).a - cubic(mask, w - vec2f(0.0, 0.9)).a) * 1.3, 0.0, 1.0); let rim = up * (1.0 - smoothstep(0.42, 0.98, share)) * smoothstep(0.02, 0.2, open);
    body = mix(body, vec3f(0.93, 0.97, 0.95) * (0.3 + 0.7 * day), smoothstep(0.03, 0.30, soft(mask, uv, 2.0).r) * rim * 0.65 * smoothstep(0.35, 0.62, noise(p * vec2f(1.3, 2.2) + vec2f(time * 0.35, 0.0))));      // foam at the edge
    body += rim * vec3f(0.62, 0.60, 0.56) * (0.35 + 0.65 * day) * (0.45 + 0.55 * clear);
    if (still) {      // the sun on the crests
      let below = max(0.0, p.y - row.x); let way = exp(-pow((p.x - sky_at(select(-1.0, 1.0, day > 0.03)).x) / (world.x * 0.075 + below * 1.5), 2.0)) * exp(-below / 9.0);
      body += way * smoothstep(0.60, 0.72, noise(vec2f(p.x * 0.55 + time * 0.35, p.y * 2.6 - time * 0.8)) * 0.6 + noise(vec2f(p.x * 1.6 - time * 0.6, p.y * 4.1)) * 0.4) * direct * mix(vec3f(0.75, 0.88, 1.1), vec3f(1.35, 1.15, 0.80), day) * 0.9;
      // and still water mirrors what stands over it: only the sky and the far land here
      let line = p.y - row.x; if (line > 0.0 && line < 26.0) { body = mix(body, backdrop(vec2f(p.x + (noise(vec2f(p.x * 0.55, p.y * 2.1 - time * 0.9)) - 0.5) * (0.5 + line * 0.3), row.x - 0.5 - line * 1.9), at.xy, dusk, grey) * vec3f(0.84, 0.95, 0.98), (0.03 + 0.80 * pow(1.0 - line / (line + 7.0), 2.6)) * smoothstep(0.0, 0.6, line)); }
    }
    c = mix(c, body, cover);
  }

  if (textureSampleLevel(smoke, linear, uv, 4.0).a + textureSampleLevel(smoke, linear, uv, 2.0).a > 0.002) {
    let s = p * 0.2 + vec2f(0.0, time * 0.6); let a = noise(s); let puff = vec2f(noise(s + vec2f(0.0, 0.2)) - a, a - noise(s + vec2f(0.2, 0.0))) * 2.5;      // smoke is carried by whirls
    let cloud = soft(smoke, uv + puff * 3.0 / world, 1.8) * 0.6 + soft(smoke, uv + puff * 5.0 / world, 2.8) * 0.5; if (cloud.a > 0.004) { c = mix(c, cloud.rgb / cloud.a * light, clamp(cloud.a, 0.0, 0.9)); }
  }

  let near = soft(mask, uv, 1.5); if (near.r + near.g > 0.004) { let s = ground_at(p, uv, what, hot.a, deep, row, light, sky, lamp, sun_at, direct, sun, c); c = mix(c, s.rgb, s.a); }
  if (soft(mask, uv, 1.6).b > 0.003) { c = leaves(c, p, air.b, sky * (0.62 + 0.38 * sun) + lamp, sun_at, deep.r * 255.0, what.b); }

  var own = 0.0;
  if (hot.a > 0.004) {      // fire: a bright heart and a soft edge that flickers
    let lick = noise(vec2f(p.x * 0.9, p.y * 0.55 + time * 3.2)) * 0.5 + noise(vec2f(p.x * 2.1, p.y * 1.3 + time * 5.1)) * 0.5; let body = smoothstep(0.10, 0.75, hot.a * (0.62 + 0.76 * lick)); let color = hot.rgb / max(hot.a, 0.01);
    c = mix(c, color * (1.05 + 1.5 * body * (0.55 + 0.45 * lick)), body); own = body;
  }
  if (!inside && p.y > 0.0) { c = mix(vec3f(0.047, 0.122, 0.133), c, 0.0); own = 0.0; }
  return leave(c, own);
}
