// A stand-in for the engine, used only with ?mock, to work on the page without sim.wasm.
// It answers the messages of docs/PROTOCOL.md with a painted landscape: nothing is simulated.
// The catalog is read from ../src/data, so serve the root of the repository, not web/.
// Scenes: floresta (a bit of everything) and bichos (every shape of animal in rows).
"use strict";

const SHAPES = ("fish predfish flatfish eel ray shark whale dolphin seahorse jelly octopus squid crab lobster shrimp turtle star urchin clam slug seal " +
  "frog salamander croc lizard snake snail worm centipede ant bug ladybug spider scorpion mantis grasshopper mouse squirrel rabbit hedgehog armadillo capybara pig sheep cow horse zebra deer giraffe elephant rhino hippo tapir anteater sloth monkey ape kangaroo cat jaguar lion wolf fox bear hen ostrich penguin caterpillar tadpole " +
  "bee butterfly fly firefly dragonfly hummingbird bird parrot toucan owl hawk duck flamingo bat").split(" ");
const LIQUID = 2, GAS = 3, GLOW = 4, LEAF = 5, GLASS = 6;
let w = 640, h = 320, pix, base, ground = [], animals = [], microbes = [], tick = 0, catalog, scene = "floresta";
let env = { time: 0.42, gravity: 9.8, temp: 24, wind: 0.6, weather: 0, season: 1, clock: 1, sealed: 0, life: 1 }, view = "normal", probe = null, news = [], labels = [], bolts = [];

const noise = x => Math.sin(x) * 0.5 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 5.1 + 0.6) * 0.2;
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

function put(x, y, color, kind, extra = 0) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const o = (y * w + x) * 4, g = kind === LIQUID || kind === GAS ? 1 : 1 + (hash(x, y) - 0.5) * 0.24, [r, gg, b] = rgb(color);
  base[o] = Math.min(255, r * g); base[o + 1] = Math.min(255, gg * g); base[o + 2] = Math.min(255, b * g); base[o + 3] = kind << 5 | extra;
}
function disc(x, y, r, f) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) f((x + i) | 0, (y + j) | 0); }

function tree(x, height, spread, leaf, leaf2) {
  const y0 = ground[x | 0];
  for (let k = 0; k < height; k++) { const t = height > 40 ? 2 : 1; for (let i = -t; i <= t; i++) put(x + i + noise(k * 0.05 + x) * 3, y0 - k, "#5b4029", 1); }
  for (let k = 0; k < spread * 1.6; k++) {
    const a = hash(k, x | 0) * 6.3, d = Math.sqrt(hash(x | 0, k)) * spread, cx = x + Math.cos(a) * d, cy = y0 - height - Math.sin(a) * d * 0.6;
    disc(cx, cy, 4, (i, j) => { if (hash(i, j) > 0.18) put(i, j, hash(i, j + 7) > 0.5 ? leaf : leaf2, LEAF, Math.min(31, (y0 - j) / 3)); });
  }
}

function build(key) {
  scene = key; w = key === "bichos" ? 640 : key === "grande" ? 1280 : 640; h = key === "grande" ? 384 : 320;
  base = new Uint8Array(w * h * 4); animals = []; microbes = [];
  const flat = key === "bichos";
  for (let x = 0; x < w; x++) {
    const lake = Math.exp(-(((x - w * 0.62) / 95) ** 4));
    ground[x] = flat ? h - 12 : Math.round(h * 0.6 + noise(x / 70) * 16 + lake * 62 - Math.max(0, x - w * 0.82) * 0.35);
    for (let y = ground[x]; y < h; y++) {
      const d = y - ground[x], cave = !flat && Math.hypot((x - w * 0.2) / 46, (y - h * 0.86) / 17 + noise(x / 11) * 0.3) < 1;
      if (cave) { if (y > h * 0.9) put(x, y, "#ff5a1c", GLOW, 24); continue; }
      put(x, y, d < 2 && !lake ? "#4f7a30" : lake > 0.05 && d < 7 ? "#dcc086" : d < 16 + noise(x / 9) * 4 ? "#5e4330" : hash(x >> 2, y >> 2) > 0.94 ? "#d2773c" : d < 60 ? "#8d8583" : "#4c464a", 1);
    }
    if (!flat) for (let y = Math.round(h * 0.625); y < ground[x]; y++) if (lake > 0.05) put(x, y, "#2f8fc4", LIQUID, 14);
    if (!flat && lake < 0.03 && hash(x, 3) > 0.45) for (let k = 0; k < 3 + hash(x, 4) * 6; k++) put(x, ground[x] - 1 - k, k > 5 && hash(x, 9) > 0.8 ? "#e86aa8" : hash(x, k) > 0.5 ? "#4f9c36" : "#78b84a", LEAF, k >> 1);
    if (!flat && lake > 0.7 && x % 9 === 0) for (let k = 0; k < 12 + hash(x, 5) * 22; k++) put(x + noise(k / 4) * 1.5, ground[x] - k, "#3a8a50", LEAF, k / 3);
  }
  if (!flat) {
    for (let k = 0; k < w / 64; k++) { const x = 24 + k * 64 + hash(k, 1) * 24; if (Math.abs(x - w * 0.62) > 120) tree(x, 34 + hash(k, 2) * 46, 16 + hash(k, 3) * 12, "#3f7d30", hash(k, 5) > 0.7 ? "#a8a03a" : "#5f9a3c"); }
    const gx = (w * 0.86) | 0;
    for (let x = gx; x < gx + 44; x++) for (let y = 0; y < 30; y++) { const top = ground[gx] - 40 + y; if (x < gx + 2 || x > gx + 41 || y > 27) put(x, top, "#c8dce4", GLASS, 9); else if (y > 9) put(x, top, "#e0b03a", LIQUID, 20); }
    for (let x = gx + 60; x < gx + 74; x++) for (let y = 0; y < 10; y++) put(x, ground[x] - y, "#d8f0ff", GLASS, 18);
  }
  const list = catalog.animals, add = (a, x, y, size, state = 0, age = 0.5) => animals.push({ id: animals.length + 1, sp: list.indexOf(a), x, y, x0: x, y0: y, size, state, age, dir: 1 });
  if (flat) SHAPES.forEach((s, k) => add(list.find(a => a.shape === s), 34 + (k % 13) * 48, 34 + Math.floor(k / 13) * 40, 34, k % 11 === 10 ? 4 : 0));
  else list.forEach((a, k) => {
    if (k % Math.ceil(list.length / 45)) return;
    for (let n = 0; n < 2; n++) {
      const water = a.group === "agua", x = water ? w * 0.62 + (hash(k, n) - 0.5) * 150 : 12 + hash(k, n + 5) * (w - 30), g = ground[x | 0];
      const y = water ? h * 0.65 + hash(n, k) * Math.max(4, g - h * 0.66) : a.group === "ar" ? g - 20 - hash(k, n) * 90 : g - a.size * 0.3;
      if (water || Math.abs(x - w * 0.62) > 115) add(a, x, y, a.size * (n ? 0.6 : 1), [0, 0, 1, 2, 4, 3, 5][(k + n) % 7], n ? 0.1 : 0.6);
    }
  });
  for (let k = 0; k < 900; k++) microbes.push([k % catalog.microbes.length, k % 31 === 0 ? 1 : 0, w * 0.62 + (hash(k, 1) - 0.5) * 170, h * 0.64 + hash(k, 2) * 50]);
  news.push("A cena de demonstração está pronta.");
}

function command(line) {
  const p = line.split(" "), n = p.map(Number);
  if (p[0] === "scene") build(p[1]);
  else if (p[0] === "new") { build("bichos"); animals = []; }
  else if (p[0] === "set") env[p[1]] = n[2];
  else if (p[0] === "view") view = p[1];
  else if (p[0] === "paint") {
    const m = [...catalog.materials, ...catalog.presets].find(m => m.key === p[1]) || catalog.elements.find(e => e.sym === p[1]) || { color: "#000000", form: "" };
    const kind = p[1] === "ar" ? 0 : { L: LIQUID, G: GAS }[m.form] || 1, steps = Math.ceil(Math.hypot(n[7] - n[5], n[8] - n[6])) + 1;
    for (let k = 0; k < steps; k++) disc(n[5] + (n[7] - n[5]) * k / steps, n[6] + (n[8] - n[6]) * k / steps, Math.round(n[4]), (x, y) => put(x, y, m.color, kind, kind === LIQUID ? 18 : kind === GAS ? 10 : 0));
    if (Math.random() < 0.05) labels.push([n[7], n[8], "NaCl"]);
  }
  else if (p[0] === "animal") animals.push({ id: 1e4 + animals.length, sp: catalog.animals.findIndex(a => a.key === p[1]), x: n[3], y: n[4], x0: n[3], y0: n[4], size: 12, state: 0, age: 0.5, dir: 1 });
  else if (p[0] === "event" && p[1] === "raio") { let x = n[2]; for (let y = 0; y < ground[x | 0]; y += 12) { const x2 = x + (Math.random() - 0.5) * 14; bolts.push(x, y, x2, Math.min(y + 12, ground[x2 | 0])); x = x2; } bolts.push(-1, -1); }
  else if (p[0] === "probe") probe = { title: "Água", formula: "H2O", lines: ["21,4 °C, líquida", "pH 7,2", "Oxigênio dissolvido 8,1 mg/L"], color: "#2f8fc4" };
  else if (p[0] === "save") postMessage({ type: "save", text: "mock" });
}

function frame(steps) {
  tick += steps;
  if (env.clock) env.time = (env.time + steps / 14400) % 1;
  const day = Math.max(0, Math.min(1, Math.sin((env.time - 0.25) * 2 * Math.PI) * 2 + 0.3));
  pix = base.slice();
  const cw = w / 4, ch = h / 4, light = new Uint8Array(cw * ch * 4), aux = new Uint8Array(cw * ch * 4);
  // a bush on fire with smoke
  const fires = scene === "bichos" ? [] : [[w * 0.31 | 0, 0], [w * 0.2 | 0, 1]];
  const save = base; base = pix;
  if (fires.length) for (let k = 0; k < 420; k++) {
    const life = Math.random(), x = fires[0][0] + (Math.random() - 0.5) * 16 * (1 - life), y = ground[fires[0][0]] - life * 24;
    put(x, y, life < 0.3 ? "#fff0a8" : life < 0.6 ? "#ffb038" : "#ff6a14", GLOW, 24);
    if (k % 3 === 0) { const s = Math.random(); put(fires[0][0] + s * 26 + (Math.random() - 0.5) * 24 * s, y - 14 - s * 60, "#5a5654", GAS, 14 * (1 - s) + 2); }
  }
  base = save;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const o = (j * cw + i) * 4, depth = j * 4 - ground[i * 4], f = fires.reduce((s, [x, lava]) => s + Math.exp(-Math.hypot(i * 4 - x, j * 4 - (lava ? h * 0.92 : ground[x] - 8)) / (lava ? 30 : 18)), 0);
    light[o] = 255 * Math.max(0, Math.min(1, 1 - depth / 24));
    light[o + 1] = Math.min(255, f * 230); light[o + 2] = Math.min(255, f * 120); light[o + 3] = Math.min(255, f * 40);
    aux[o] = scene === "bichos" ? 0 : Math.min(250, 150 * Math.exp(-(((j / ch - 0.13) / 0.08) ** 2)) * Math.max(0, 0.35 + noise(i / 14 + tick / 900) * 1.4));
    aux[o + 2] = 128 + env.wind * 16; aux[o + 3] = 128;
  }
  if (view !== "normal") for (let k = 0; k < pix.length; k += 4) { const v = ((k / 4 / w | 0) / h) * 255; pix[k] = v; pix[k + 1] = 120; pix[k + 2] = 255 - v; pix[k + 3] = 7 << 5; }
  if (steps) for (const a of animals) if (scene !== "bichos" && a.state !== 4 && a.state !== 5) {
    const s = catalog.animals[a.sp], old = a.x;
    a.x = a.x0 + Math.sin(tick / 160 + a.id) * 14; a.dir = a.x < old ? -1 : 1;
    a.y = s.group === "terra" || s.group === "solo" ? (ground[a.x | 0] || a.y0) - a.size * 0.3 : a.y0 + Math.sin(tick / 60 + a.id * 2) * 4;
  }
  const micro = new Uint8Array(microbes.length * 6);
  microbes.forEach((b, k) => {
    b[2] += Math.sin(tick / 50 + k) * 0.03 * steps; b[3] += Math.cos(tick / 44 + k * 2) * 0.02 * steps;
    const x = Math.round(b[2] * 32), y = Math.round(b[3] * 64); micro.set([b[0], b[1], x & 255, x >> 8, y & 255, y >> 8], k * 6);
  });
  const count = {}, germs = {};
  animals.forEach(a => { const k = catalog.animals[a.sp].key; count[k] = (count[k] || 0) + 1; });
  microbes.forEach(b => { const k = catalog.microbes[b[0]].key; germs[k] = (germs[k] || 0) + 1 + Math.round(3 * Math.sin(tick / 300 + b[0])) / 40; });
  for (const k in germs) germs[k] = Math.round(germs[k]);
  const info = {
    tick, ...env, day, ms: 1.2, news, labels, bolts, probe,
    animals: animals.map(a => [a.id, a.sp, a.x, a.y, a.dir, a.size, a.state, a.id % 23 === 0 ? 1 : 0, a.age]),
    bodies: scene === "bichos" ? [] : [0, 1, 2, 3, 4, 5, 6].map(k => [k, w * 0.56 + k * 16, k === 5 ? h * 0.3 : h * 0.62, 4 + k * 0.4, tick / 90]),
    rays: tick % 400 < 120 && scene !== "bichos" ? Array.from({ length: 20 }, (_, k) => [k % 5, w * 0.4 + Math.cos(k) * (tick % 400), h * 0.4 + Math.sin(k) * (tick % 400), Math.cos(k) * 3, Math.sin(k) * 3]) : [],
    stats: tick % 30 < 2 ? { animals: count, microbes: germs, plants: 40 + Math.round(9 * Math.sin(tick / 500)), o2: 1, co2: 1, water: 18200, t: env.temp, fissions: 0, births: 3, deaths: 1 } : null,
  };
  postMessage({ type: "frame", w, h, cw, ch, pix, light, aux, microbes: micro, info });
  news = []; labels = []; bolts = []; probe = null;
}

// ---- the catalog, from the tables of the engine ----

async function load() {
  const rows = async (file, name) => {
    const all = await (await fetch("../src/data/" + file + ".lych")).text(), at = all.indexOf("fn " + name + "()"), a = all.indexOf('"', at) + 1;
    return all.slice(a, all.indexOf('"', a)).split("\n").map(l => l.split("|"));
  };
  const hex = c => /^[0-9a-f]{6}$/.test(c || "") ? "#" + c : "#8a8a8a";
  const materials = (await rows("materials", "data_materials")).map(r => { const c = r[8].split(","); return { key: r[0], name: r[1], formula: r[2], group: r[3], form: r[4], color: hex(c[{ L: 1, G: 2 }[r[4]] || 0]), desc: r[10] }; });
  const presets = (await rows("materials", "data_presets")).map(r => ({ key: r[0], name: r[1], group: r[4], color: (materials.find(m => m.key === r[2]) || { color: "#c8c8d0" }).color, desc: r[5] }));
  const elements = (await rows("elements", "data_elements"))[0][0].split(" ").map((e, k) => { const p = e.split(":"); return { z: k + 1, sym: p[0], name: p[1], fam: p[2], gas: p[4] === "1", desc: "", color: p[4] === "1" ? "#b8d0e0" : "#a8a8b0" }; });
  const plants = (await rows("plants", "data_plants")).map(r => ({ key: r[0], name: r[1], group: r[12], color: hex(r[8].split(",")[0]), desc: r[13] }));
  const animals = (await rows("animals", "data_animals")).map(r => { const c = r[11].split(","); return { key: r[0], name: r[1], shape: r[3], size: +r[5], c1: hex(c[0]), c2: hex(c[1]), group: r[12], birth: r[13][2], desc: r[14] }; });
  SHAPES.forEach((s, k) => { if (!animals.some(a => a.shape === s)) animals.push({ key: "x_" + s, name: s, shape: s, size: 14, c1: ["#8a6a48", "#c8843c", "#7a8088", "#5a6a4a"][k % 4], c2: "#e8d8b8", group: k < 21 ? "agua" : k > 73 ? "ar" : "terra", birth: "v", desc: "" }); });
  const germs = (await rows("microbes", "data_microbes")).map(r => ({ key: r[0], name: r[1], role: r[2], color: hex(r[3]), size: +r[4], desc: r[9] }));
  return { materials, presets, elements, plants, animals, microbes: germs, bodies: ["Cortiça", "Aço", "Borracha", "Madeira", "Pedra", "Balão", "Bola de praia"], scenes: [{ key: "floresta", name: "Floresta e lago", desc: "Mata, um lago com peixes, uma caverna com lava." }, { key: "bichos", name: "Todos os bichos", desc: "Cada forma de animal, em fileiras." }, { key: "grande", name: "Mundo grande", desc: "O maior mundo, de 1280 por 384 células." }] };
}

const ready = load().then(c => { catalog = c; postMessage({ type: "catalog", ...c }); }, e => postMessage({ type: "error", text: "O modo ?mock lê ../src/data: sirva a raiz do repositório. " + e }));
self.onmessage = ({ data }) => ready.then(() => { data.commands.split("\n").filter(Boolean).forEach(command); if (base) frame(data.steps); });
