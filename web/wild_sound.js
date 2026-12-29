// The sounds of "Sobreviver": recorded takes (samples.js), or short voices made in code where there is none, an atmosphere that follows the place,
// and a slow music that is never twice the same. One limiter at the end keeps it from ever being loud.
import { store, clamp } from "./state.js";
import { load, take, atmosphere, bedOf } from "./samples.js";

let ctx = null, ears = null, cave = null, out = null, effects = null, air = null, music = null, hall = null, noise = null, beds = {}, next = 0, chord = 0, quietUntil = 0;
export const volume = Object.assign({ all: 1, effects: 0.7, air: 0.7, music: 0.5 }, store.get("volume", {}));
export function setVolume(k, v) { volume[k] = v; store.set("volume", volume); if (ctx) { effects.gain.setTargetAtTime(v0("effects"), ctx.currentTime, 0.05); air.gain.setTargetAtTime(v0("air") * 0.8, ctx.currentTime, 0.05); music.gain.setTargetAtTime(v0("music"), ctx.currentTime, 0.05); } }
const v0 = k => (volume.all * volume[k]) ** 1.6 * (k === "music" ? 0.5 : 0.85);

// A browser gives sound only after a touch or a key.
export function wake() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; } const A = window.AudioContext; if (!A) return; ctx = new A({ latencyHint: "interactive" }); const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  out = ctx.createDynamicsCompressor(); out.threshold.value = -20; out.ratio.value = 9; out.attack.value = 0.003; out.release.value = 0.2; const end = g(0.75); out.connect(end); end.connect(ctx.destination); ears = ctx.createBiquadFilter(); ears.type = "lowpass"; ears.frequency.value = 20000; ears.Q.value = 0.4; ears.connect(out); effects = g(v0("effects")); air = g(v0("air") * 0.8); music = g(v0("music")); effects.connect(ears); air.connect(ears); music.connect(out);
  const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
  const r = ctx.sampleRate * 2.6 | 0, tail = ctx.createBuffer(2, r, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = tail.getChannelData(c); let low = 0; for (let k = 0; k < r; k++) { low += (Math.random() * 2 - 1 - low) * 0.35; q[k] = low * (1 - k / r) ** 2.8; } } hall = ctx.createConvolver(); hall.buffer = tail; const back = g(0.6); hall.connect(back); back.connect(out);
  // The rock round about: a few near walls that answer at once, then a short dark tail. It belongs to the effects, not to the music.
  const e = ctx.sampleRate * 1.1 | 0, rock = ctx.createBuffer(2, e, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = rock.getChannelData(c); let low = 0; for (let k = 0; k < e; k++) { low += (Math.random() * 2 - 1 - low) * 0.22; q[k] = low * (1 - k / e) ** 4 * 0.5; } for (let k = 0; k < 7; k++) q[(0.011 + k * 0.013 + Math.random() * 0.009) * ctx.sampleRate | 0] += (k % 2 ? -1 : 1) * 0.8 ** k; } cave = ctx.createConvolver(); cave.buffer = rock; const answer = g(0.5); cave.connect(answer); answer.connect(effects);
  // the beds: wind, cave, water, crickets, fire of the deep
  const bed = (type, f, q, wave, deep) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = g(0); const l = ctx.createOscillator(), lg = g(deep); l.frequency.value = wave; l.connect(lg); lg.connect(b.frequency); l.start(); s.connect(b); b.connect(v); v.connect(air); s.start(0, Math.random()); return v; };
  load(ctx); atmosphere(ctx, v => v.connect(air)); beds = { wind: bed("bandpass", 420, 0.7, 0.07, 180), cave: bed("lowpass", 150, 0.8, 0.05, 50), water: bed("bandpass", 760, 0.6, 0.31, 240), deep: bed("lowpass", 85, 2, 0.11, 25) };
}
const vary = (v, by = 0.1) => v * (1 + (Math.random() * 2 - 1) * by);
// noise through a filter that glides from f0 to f1
function hiss(at, len, f0, f1, level, { type = "bandpass", q = 1, pan = 0, far = 0, soft = 0.004 } = {}) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(vary(f0), at); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(level, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b); b.connect(v); route(v, pan, far); s.start(at, Math.random() * 1.5, len + 0.05);
}
function tone(at, len, f0, f1, level, { type = "sine", pan = 0, far = 0, to = null, soft = 0.004 } = {}) {
  const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(level, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v); route(v, pan, far, to); o.start(at); o.stop(at + len + 0.05);
}
function route(v, pan, far, to) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); v.connect(p); p.connect(to || effects); if (far) { const s = ctx.createGain(); s.gain.value = far; p.connect(s); s.connect(hall); } }

// Where a sound comes from, as one hears it who stands there: near it is full and straight at the ear, far off it is lower, duller, and more
// of it comes back from the walls. off: cells away; walls: 0 open land, 1 rock all around.
function from(v, pan, off, walls) {
  const d = Math.max(0, off - 10) / 60, near = 1 / (1 + d * d * 1.6), b = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); b.type = "lowpass"; b.frequency.value = Math.max(700, 19000 / (1 + d * d * 3)); p.pan.value = clamp(pan, -0.85, 0.85); const u = ctx.createGain(); u.gain.value = near; v.connect(b); b.connect(u); u.connect(p); p.connect(effects);
  if (walls > 0) { const s = ctx.createGain(); s.gain.value = walls * Math.min(0.5, 0.12 + d * 0.3) / (0.4 + near * 0.6); p.connect(s); s.connect(cave); }
}

// What a thing is made of: how it sounds under feet and tools.
export function voiceOf(key = "", group = "") { return /neve|gelo/.test(key) ? "snow" : /areia|cascalho|cinza|sal/.test(key) ? "sand" : /madeira|tronco|carvao|bancada|porta|bau|cama|placa/.test(key) ? "wood" : /terra|lama|argila|turfa|humus|solo|grama|folha/.test(key) ? "earth" : /vidro|cristal|diamante|quartzo/.test(key) ? "glass" : /metais/.test(group) || /ferro|aco|bronze/.test(key) ? "metal" : "stone"; }
const recent = {}; let foot = 1;
// key of info.wild.sounds; where: { pan, off (cells from the ear), walls 0..1, matter } of the place. Only recorded takes: what has none is silent.
export function play(key, { pan = 0, off = 0, walls = 0, matter = "stone" } = {}) {
  if (!ctx || ctx.state !== "running" || volume.effects <= 0) return; if (key === "step") { foot = -foot; pan += foot * 0.09; } const t = ctx.currentTime; if (t - (recent[key] || 0) < (key === "step" ? 0.13 : key === "foe" ? 0.6 : key === "splash" ? 0.35 : 0.045)) return; recent[key] = t;
  if (key === "level") [523, 659, 784].forEach((f, k) => bell(t + k * 0.11, f, 0.05)); else take(ctx, key, matter, v => from(v, pan, off, walls));
}

// Every picture or so: how much of each bed the place has. layer 0 sky .. 5 fire.
const CHORDS = { day: [[0, 7, 14, 16], [-3, 4, 12, 19], [5, 12, 16, 21], [-5, 2, 11, 19]], night: [[-3, 4, 7, 12], [-7, 0, 9, 16], [-10, -3, 5, 12], [-8, -1, 4, 11]], cave: [[-3, 2, 9, 14], [-5, 0, 7, 10], [-8, 1, 6, 11], [-3, 4, 6, 13]] };
export function place({ layer = 1, day = 1, wet = false, water = 0, rain = 0, wind: blows = 0, fire = 0, danger = false, still = false }) {
  if (!ctx || ctx.state !== "running") return; const t = ctx.currentTime, set = (k, v) => beds[k].gain.setTargetAtTime(still ? 0 : v, t, 0.9), under = layer > 1, real = !!bedOf("wind"); ears.frequency.setTargetAtTime(wet ? 620 : 20000, t, wet ? 0.03 : 0.08); if (real) {      // with the head under water the world is dull
    const open = under || wet ? 0 : 1, dry = 1 - rain * 0.8, level = { wind: open * (0.25 + 0.5 * blows + (layer === 0 ? 0.35 : 0)), birds: open * dry * clamp((day - 0.3) * 2, 0, 1) * 0.5, night: open * dry * clamp((0.4 - day) * 3, 0, 1) * 0.5, cave: under && layer < 4 && !wet ? 0.5 : 0, rain: rain * (wet ? 0.08 : under ? 0.05 : 0.42), water: wet ? 0 : water * 0.4, lava: layer > 3 ? 0.8 : 0, under: wet ? 0.3 : 0, fire: wet ? 0 : fire * 0.7 };
    for (const [k, v] of Object.entries(level)) bedOf(k)?.gain.setTargetAtTime(still ? 0 : v, t, k === "under" ? 0.15 : 1.1);
  }
  set("wind", real ? 0 : under ? 0.012 : 0.055 + (layer === 0 ? 0.08 : 0)); set("cave", real ? 0 : under ? 0.34 : 0.03); set("water", real ? 0 : wet ? 0.24 : water * 0.09 + rain * 0.12); set("deep", real ? 0 : layer > 3 ? 0.5 : 0);
  if (still) return; if (!real) { const crickets = !under && day < 0.35; if (crickets && Math.random() < 0.02) { const f = 3900 + Math.random() * 700, p = Math.random() * 1.6 - 0.8; for (let k = 0; k < 4; k++) tone(t + k * 0.055, 0.04, f, f, 0.012, { pan: p, to: air }); } if (!under && day > 0.5 && Math.random() < 0.004) { let f = 2300 + Math.random() * 1200; const p = Math.random() * 1.6 - 0.8; for (let k = 0; k < 3 + Math.random() * 3; k++) { tone(t + k * 0.12, 0.09, f, f * (0.8 + Math.random() * 0.5), 0.014, { pan: p, far: 0.5, to: air }); f *= 0.92 + Math.random() * 0.2; } } if (under && Math.random() < 0.005) tone(t, 0.12, 1100 + Math.random() * 500, 1700, 0.03, { pan: Math.random() - 0.5, far: 1, to: air }); }
  // The music: a few soft notes of a chord, then long rests.
  if (volume.music > 0 && t > next && t > quietUntil) {
    const kind = under ? "cave" : day < 0.35 ? "night" : "day", notes = CHORDS[kind][chord++ % 4], root = danger ? 130.8 : 146.8, slow = under ? 9 : 7; next = t + slow; notes.forEach((n, k) => { const f = root * 2 ** (n / 12); pad(t + k * 0.12, slow * 1.25, f, 0.05 / (1 + k * 0.4)); });
    const many = 2 + Math.random() * 4 | 0; for (let k = 0; k < many; k++) { const n = notes[Math.random() * 4 | 0] + 24, at = t + 0.8 + Math.random() * (slow - 1.5); bell(at, root * 2 ** (n / 12), 0.045); } if (chord % 8 === 0) quietUntil = t + 25 + Math.random() * 40;
  }
}
function pad(at, len, f, level) { for (const d of [-3, 3]) { const o = ctx.createOscillator(), v = ctx.createGain(), b = ctx.createBiquadFilter(); o.type = "triangle"; o.frequency.value = f; o.detune.value = d; b.type = "lowpass"; b.frequency.value = 900; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(level, at + len * 0.35); v.gain.linearRampToValueAtTime(0, at + len); o.connect(b); b.connect(v); v.connect(music); const s = ctx.createGain(); s.gain.value = 0.3 * volume.music; v.connect(s); s.connect(hall); o.start(at); o.stop(at + len + 0.1); } }
function bell(at, f, level) { for (const [k, l] of [[1, 1], [2, 0.35], [3.01, 0.12]]) tone(at, 2.2 / k, f * k, f * k, level * l, { pan: Math.random() - 0.5, far: 0.5 * volume.music, to: music, soft: 0.012 }); }
export const hush = () => { if (ctx) place({ still: true }); };
