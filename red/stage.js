// The renderer of gl.js on the engine RedLychee: the same calls, the same shaders (translated by wgsl.js), the same
// order of passes. It decides what is painted in each picture and fills in the numbers; red.lych holds the textures and
// passes. Returns null where the browser has no WebGPU, and app.js takes gl.js; so it does when WebGPU stops later: `broken` is
// called once, and the calls here do nothing any more.
import { PREP, SCENE, PLAIN } from "./shaders.js";
import { makeLay } from "./lay.js";
import { BAKE } from "./bakes.js";
import { AIR, DOWN, UP, FINAL } from "./light.js";
import { SEED, CASCADE, GATHER, TRAIL, CASCADES, grading } from "./glow.js";
import { TUBES } from "./bark.js";
import { SIDE } from "./distance.js";
import { orderLand } from "./studio.js";
import { setOrigin } from "./slide.js";
import { clock } from "./grow.js";
import { wgsl } from "./wgsl.js";

const ACROSS = 4, GRADES = [{ parts: 1, move: 1 }, { parts: 2, move: 0.8 }, { parts: 2, move: 0.65 }, { parts: 3, move: 0.5 }];      // as in gl.js
const swap = (text, from, to) => { if (!text.includes(from)) throw Error("stage.js: a shader has changed: " + from); return text.replace(from, to); };
const STRIP = "uniform int uParts, uTurn; uniform vec2 uFull;\n", strips = part => `if (U.uParts > 1 && ((i32(pos.x * f32(U.uParts * ${ACROSS}) / U.uFull.x) % U.uParts) != U.uTurn)) { discard; }` + part;
// The coarse picture of a moving view, stretched over the whole.
const GROW = `#version 300 es
uniform sampler2D uFrom; uniform vec2 uFull, uPart; out vec4 color;
void main() { color = textureLod(uFrom, min(gl_FragCoord.xy / uFull * uPart, uPart - 0.5) / uFull, 0.0); }`;
// The canvas of animals and plants once more, for its smaller levels: only near things need them.
const SOFTEN = `#version 300 es
uniform sampler2D uArt; out vec4 color;
void main() { color = texelFetch(uArt, ivec2(gl_FragCoord.xy), 0); }`;
export const sources = () => ({
  bake: { fragment: BAKE }, prep: { fragment: PREP }, plain: { fragment: PLAIN }, grow: { fragment: GROW }, air: { fragment: AIR }, down: { fragment: DOWN }, up: { fragment: UP }, trail: { fragment: TRAIL }, seed: { fragment: SEED }, cascade: { fragment: CASCADE }, gather: { fragment: GATHER },
  tubes: { fragment: TUBES.fragment, vertex: swap(TUBES.vertex, "uniform vec2 uView", "uniform vec2 uFit, uView") },
  scene: { fragment: swap(SCENE, "uniform int uGo;", STRIP + "uniform int uGo;"), first: strips(" if (pos.x > U.uView.x || pos.y > U.uView.y) { discard; }") },
  // the screen begins at the top here, and so does the canvas of animals and plants
  soften: { fragment: SOFTEN },
  final: { fragment: swap(swap(FINAL, "vec4 art(ivec2 k) {", "uniform sampler2D uSoft;\nvec4 art(ivec2 k) { k.y = int(uView.y) - 1 - k.y;"), "textureLod(uArt, (vec2(clamp(k, ivec2(0), ivec2(uView) - 1)) + 0.5) / uView, soft_)", "textureLod(uSoft, (vec2(clamp(k, ivec2(0), ivec2(uView) - 1)) + 0.5) / uView * vec2(1.0, -1.0) + vec2(0.0, 1.0), soft_)"), frame: "vec4f(pos.x, U.uFull.y - pos.y, 0.0, 1.0)" },
});
// Numbers of 16 bits, for a texture that can be read smoothly.
const wide = new Float32Array(1), bits = new Uint32Array(wide.buffer);
const half = v => { wide[0] = v; const b = bits[0], e = (b >> 23 & 255) - 112, s = b >> 16 & 0x8000; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | e << 10 | b >> 13 & 1023; };

// A card that WebGPU can use: one of silicon, and it answers soon. Painted by the processor WebGL2 is the better one.
async function anyCard() {
  const a = await Promise.race([navigator.gpu?.requestAdapter(), new Promise(q => setTimeout(q, 5000))]);
  return !!a && !(a.info?.isFallbackAdapter ?? a.isFallbackAdapter);
}
// True when a canvas shows one colour only: some drivers give such a picture and no error.
let look = null;
function empty(canvas) {
  if (!look) { const tiny = document.createElement("canvas"); tiny.width = tiny.height = 24; look = tiny.getContext("2d", { willReadFrequently: true }); }
  look.drawImage(canvas, 0, 0, 24, 24); const d = look.getImageData(0, 0, 24, 24).data, low = [255, 255, 255], high = [0, 0, 0];
  for (let k = 0; k < d.length; k++) if (k % 4 < 3) { low[k % 4] = Math.min(low[k % 4], d[k]); high[k % 4] = Math.max(high[k % 4], d[k]); }
  return high.every((v, k) => v - low[k] < 3);
}

export async function makeStage(canvas, broken = () => { }) {
  if (!await anyCard()) return null;
  const code = {}, blocks = new Map(); let total = 0;
  for (const [n, s] of Object.entries(sources())) code[n] = wgsl(s);
  const utf8 = new TextEncoder(), read8 = new TextDecoder(), lay = makeLay(), pictures = {}, closing = [];
  let making = true, simple = false, dead = false, begun = false, engine = null, numbers = null, mesh = null;
  const block = (name, shader = name) => { const { at, bytes } = code[shader]; blocks.set(name, { at, from: total, bytes }); total += Math.ceil(bytes / 256) * 256; };
  for (const n of ["tubes", "plain", "scene", "grow", "trail", "seed", "gather", "soften"]) block(n); block("rough", "scene"); block("fog", "air");
  for (const k of [0, 1]) { block("bake" + k, "bake"); block("prep" + k, "prep"); block("final" + k, "final"); }
  for (let k = 0; k < 6; k++) { block("down" + k, "down"); if (k) block("up" + k, "up"); } for (let k = 0; k < CASCADES; k++) block("cascade" + k, "cascade");
  numbers = new ArrayBuffer(total); const F = new Float32Array(numbers), I = new Int32Array(numbers);
  function fill(name, values) {
    const b = blocks.get(name);
    for (const n in b.at) { const u = b.at[n], v = values[n], at = (b.from + u.at) >> 2, to = u.type === "int" ? I : F; if (v === undefined) throw Error(`stage.js: ${name} needs ${n}`); if (typeof v === "number") to[at] = v; else to.set(v, at); }
  }

  const stop = text => { if (dead) return; dead = true; making = false; engine?.stop(); if (begun) broken(text); };
  const began = await new Promise(done => {
    setTimeout(() => done(false), 10000); addEventListener("unhandledrejection", e => { if (!begun && String(e.reason?.stack).includes("/red/")) done(false); });      // its files did not come whole
    self.redlychee = {
      canvas, folder: "red/", input: false, loop: false, strict: true, pictures, started: () => done(true), missing: () => done(false), failed: text => { if (!begun) console.warn("WebGPU: " + text); stop(text); done(false); },
      imports: { stage: {
        shader(n, len, to) { const t = utf8.encode(code[read8.decode(self.redlychee.bytes(n, len).slice())].code); self.redlychee.bytes(to, t.length).set(t); return BigInt(t.length); },
        numbers(to, n) { self.redlychee.bytes(to, n).set(new Uint8Array(numbers, 0, Number(n))); },
        corners(to, n) { if (n) self.redlychee.bytes(to, n).set(new Uint8Array(mesh.data.buffer, mesh.data.byteOffset, Number(n))); },
        simple() { simple = true; },
        full() { making = false; done_ = 0; size = 0; },
      } },
    };
    document.body.append(Object.assign(document.createElement("script"), { src: "red/redlychee.js", onerror: () => done(false) }));
  });
  if (!began || dead) { dead = true; return null; }
  engine = self.redlychee; const ask = (...lists) => lists.forEach(l => engine.send("ask " + l)), pic = (texture, data, width, height, y = 0, name = texture) => { pictures[name] = data.getContext || width === undefined ? data : { data, width, height }; engine.send(`pic ${texture} ${name} 0 ${y}`); };
  engine.send(`land ${SIDE.w} ${SIDE.h * SIDE.planes}`); for (const [n, b] of blocks) engine.send(`block ${n} ${b.from} ${b.bytes}`);
  let w = 0, h = 0, cw = 0, ch = 0, water = [0.2, 0.5, 0.7], trunks = null, woodSeen = -1, grade = 1, done_ = 0, turn = 0, size = 0, trailAt = null; const shows = lay.shows, bark = new Float32Array(128), last = {}, wood = {}, o = {}, halves = { a: null };
  const steady = () => {      // what a new plan of textures has to be told again
    pic("uNoise", grain, 256, 256); for (const k of [0, 1]) { const { N, d } = grading(k); pictures["uGrade" + k] = { data: d, width: N, height: N, depth: N }; engine.send(`pic uGrade${k} uGrade${k} 0 0`); }
  }, grain = Uint8Array.from({ length: 65536 }, () => Math.random() * 256);
  for (const k of [0, 1]) { fill("bake" + k, { uPart: k, uSide: k ? 512 : 2048 }); fill("prep" + k, { uPart: k }); } fill("gather", {}); fill("soften", {}); steady();

  function setLand(key, soft) {
    if (!lay.setLand(key, soft)) return; pic("uLand", new Uint8Array(SIDE.w * SIDE.h * SIDE.planes * 4), SIDE.w, SIDE.h * SIDE.planes, 0, "bare");
    orderLand(key, SIDE.planes, (n, c) => { if (lay.place !== key) return c.close?.(); pic("uLand", c, undefined, undefined, n * SIDE.h, "land" + n); shows[n] = 0.01; closing.push(c); });
  }
  const sendLines = () => { const l = lay.lines; if (halves.a?.length !== l.length) halves.a = new Uint16Array(l.length); for (let k = 0; k < l.length; k++) halves.a[k] = half(l[k]); pic("uLines", halves.a, w, 1); };
  function upload(f) {
    lay.read(f); trunks = lay.trunks;
    if (f.w !== w || f.h !== h || f.cw !== cw || f.ch !== ch) { ({ w, h, cw, ch } = f); engine.send(`cells ${w} ${h} ${cw} ${ch}`); done_ = 0; size = 0; }
    pic("uPix", f.pix, w, h); pic("uLight", f.light, cw, ch); pic("uAux", f.aux, cw, ch); if (lay.news) pic("uDepth", lay.bytes, w, h); if (lay.fresh) pic("uForm", lay.forms, w, h); sendLines();
    if (!lay.raw) ask("cells");
  }
  function ripple(surface, high) { if (lay.ripple(surface, high)) sendLines(); }

  // The sizes of the passes, as in gl.js.
  function room(W, H) {
    const s = Math.max(2, W / 320); o.fw = Math.ceil(W / s / 16) * 16; o.fh = Math.ceil(H / s / 16) * 16; o.aw = Math.min(480, Math.max(1, canvas.width >> 2)); o.ah = Math.max(1, Math.round(o.aw * H / W)); o.steps = Array.from({ length: 6 }, (_, k) => [Math.max(1, W >> k + 1), Math.max(1, H >> k + 1)]);
    engine.send(`room ${W} ${H} ${o.fw} ${o.fh} ${o.aw} ${o.ah}`); trailAt = null; wood.W = 0;
  }
  const about = (view, zoom, W, H, time) => (clock.time = time % 3600, { uView: [W, H], uCam: [view.x, view.y], uSize: [w, h], uZoom: zoom, uTime: time % 3600, uHour: lay.info.time, uDay: lay.info.day, ...lay.sky(view), uSpan: 1, uGo: 1, uFull: [view.W, view.H] });
  function drawTubes(view, zoom, W, H) {
    trunks?.stretch?.(); const m = trunks?.mesh, version = m ? m.version : -1; if (wood.x === view.x && wood.y === view.y && wood.zoom === zoom && wood.W === W && wood.H === H && wood.version === version) return;
    Object.assign(wood, { x: view.x, y: view.y, zoom, W, H, version });
    if (version !== woodSeen) { woodSeen = version; mesh = m; engine.send("corners " + (m ? m.used : 0)); m?.palette.forEach((q, k) => bark.set([...q.color.map(v => v / 255), q.bark], k * 4)); }
    fill("tubes", { ...about(view, zoom, W, H, 0), uFit: [W / view.W, H / view.H] }); ask("tubes");
  }
  function world(list, view, zoom, W, H, time, flash, indoor, parts, part) {
    if (!lay.raw) drawTubes(view, zoom, W, H); const i = lay.info, puffs = lay.glide(), weights = lay.press(view);
    fill(list, { ...about(view, zoom, W, H, time), uParts: parts, uTurn: part, uBoom: lay.rings(time), uCloud: puffs.far, uCloud2: puffs.more, uClouds: puffs.n, uMoon: i.moon ?? 0.5, uSeason: i.season, uWeather: i.weather, uWind: lay.wind, uLevel: lay.level, uPush: weights.list, uPushes: weights.n, uReef: lay.reef, uDark: lay.place === "abismo" ? 1 : 0, uTorch: lay.torch ? 1 : 0, uMoss: lay.moss, uWet: lay.wetness, uHeat: lay.heat, uFlash: flash, uRaw: lay.raw ? 1 : 0, uIndoor: indoor ? 1 : 0, uWater: water, uTint: lay.tint, uShows: shows, uBark: bark }); ask(list);
  }
  function finish(view, time, indoor) {
    const { W, H, zoom } = view, raw = lay.raw, fx = !raw && grade < 3, deep = grade < 2, i = lay.info, all = about(view, zoom, W, H, time), up = [], sea = lay.reef;
    if (fx) { const puffs = lay.puffs; fill("fog", { ...about(view, zoom * o.aw / W, o.aw, o.ah, time), uMist: lay.mist(), uCloud: puffs.far, uClouds: indoor ? 0 : puffs.n, uGrey: i.weather > 3 ? 0.8 : i.weather > 1 ? 0.55 : 0, uIndoor: indoor ? 1 : 0 }); ask("fog"); }
    if (!raw) {
      for (let k = 0; k < 6; k++) { const [a, b] = k ? o.steps[k - 1] : [W, H]; fill("down" + k, { uStep: [1 / a, 1 / b], uFirst: k ? 0 : 1 }); if (k) fill("up" + k, { uStep: [1 / o.steps[k][0], 1 / o.steps[k][1]], uGain: 0.85 }); }
      ask("down", "up"); if (deep) ask("deeper", "higher");
      if (fx) {
        const was = trailAt || view; fill("trail", { uStep: [1 / o.steps[0][0], 1 / o.steps[0][1]], uKeep: was.zoom === zoom && time > (was.time ?? 0) ? Math.pow(0.02, Math.min(0.1, time - (was.time ?? time))) : 0, uMove: [(view.x - was.x) * zoom / W, -(view.y - was.y) * zoom / H] }); trailAt = { x: view.x, y: view.y, zoom, time };
        fill("seed", { ...all, uField: [o.fw, o.fh] }); for (let k = 0; k < CASCADES; k++) fill("cascade" + k, { uField: [o.fw, o.fh], uLevel: k, uPer: 5 / zoom, uGo: 1 }); ask("fx");
      }
    }
    pic("uArt", view.art); if (zoom * 0.24 > 4) ask("near");
    fill("final" + sea, { ...all, uFull: [W * view.dot, H * view.dot], uAirSize: [o.aw, o.ah], uBoom: lay.rings(time), uHot: lay.hot(), uDot: view.dot, uIndoor: indoor ? 1 : 0, uSea: sea, uRaw: raw ? 1 : 0, uFx: fx ? 1 : 0, uWind: lay.wind }); ask("final" + sea);
    engine.frame(performance.now()); for (const c of closing.splice(0)) c.close?.(); if (!raw) check();
  }

  // The first pictures are looked at, and so are the first full ones: when five in a row are empty WebGL2 draws.
  // Before the simple picture has its shaders nothing can be seen; for eight seconds in view that is allowed.
  let watch = 0, blank = 0, wasMaking = true, dark = 0, before = 0;
  function check() {
    if (!simple) { const now = performance.now(); dark += Math.min(100, now - before); before = now; if (dark > 8000) throw Error("no picture after eight seconds"); return; }
    if (wasMaking !== making) { wasMaking = making; watch = blank = 0; }
    if (watch > 40 || ++watch % 8) return; if (!empty(canvas)) { blank = 0; return; }
    watch = Math.min(watch, 32); if (++blank === 5) throw Error("the picture stays empty");
  }

  // As in gl.js: while the view rests strips of it are painted in turn, while it moves the whole with fewer points.
  function draw(view, time, flash, indoor) {
    if (!lay.info) return; lay.look(view);
    const { W, H, zoom } = view, { parts, move } = GRADES[grade], z = Math.round(zoom * 1e4), l = last, raw = lay.raw, place = lay.place;
    if (l.W !== W || l.H !== H) { room(W, H); done_ = 0; size = 0; } const cut = l.place !== place || l.indoor !== indoor || l.raw !== raw || l.W !== W || l.H !== H, moves = l.x !== view.x || l.y !== view.y || l.z !== z, all = (1 << parts) - 1;
    Object.assign(l, { x: view.x, y: view.y, z, W, H, place, indoor, raw });
    if (making) world("plain", view, zoom, W, H, time, flash, indoor, 1, 0);
    else if (moves && !cut && move < 1) { done_ = 0; size = move; const a = Math.round(W * move), b = Math.round(H * move); world("rough", view, zoom * move, a, b, time, flash, indoor, 1, 0); fill("grow", { uFull: [W, H], uPart: [a, b] }); }
    else if (parts === 1 || (lay.wild || lay.swings) && grade < 2 || cut || moves || flash > 0.02 || lay.rings(time)[3] > 0 || !size && done_ !== all) { world("scene", view, zoom, W, H, time, flash, indoor, 1, 0); done_ = all; }
    else { turn = (turn + 1) % parts; world("scene", view, zoom, W, H, time, flash, indoor, parts, turn); done_ |= 1 << turn; }
    finish(view, time, indoor);
  }

  // The window of the endless world has slid: what is kept in its cells moves along.
  function slide(dx, dy) { lay.slide(dx, dy); last.x += dx; last.y += dy; if (trailAt) { trailAt.x += dx; trailAt.y += dy; } }

  // A first plan with any size: the card begins with the shaders now, and not when the world is there.
  engine.send("cells 8 8 4 4"); room(Math.max(64, canvas.width), Math.max(64, canvas.height)); engine.frame(performance.now());

  // What goes wrong here (a uniform of a new shader that is not filled in above) also ends in WebGL2.
  const safe = f => (...a) => { if (!dead) try { f(...a); } catch (e) { stop(String(e.message || e)); } };
  if (dead) return null; begun = true;
  return { boom: lay.boom, get booms() { return lay.booms; }, grades: GRADES.length, get grade() { return grade; }, set grade(v) { if (v !== grade) { grade = v; done_ = 0; size = 0; } }, setWater(hex) { water = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255); }, get making() { return making; }, setLand: safe(setLand), upload: safe(upload), ripple: safe(ripple), draw: safe(draw), slide: safe(slide), setOrigin, setGround: lay.setGround, hollow: lay.hollow, bedAt: lay.bedAt, get raw() { return lay.raw; }, get horizon() { return lay.horizon; }, get peak() { return lay.peak; } };
}
