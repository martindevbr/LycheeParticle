// The sounds of "Sobreviver": recorded takes (samples.js), or short voices made in code where there is none, an atmosphere that follows the place,
// and a slow music that is never twice the same. One limiter at the end keeps it from ever being loud.
import { store, clamp } from "./state.js";
import { load, take, atmosphere, bedOf } from "./samples.js";

let ctx = null, out = null, effects = null, air = null, music = null, hall = null, noise = null, beds = {}, next = 0, chord = 0, quietUntil = 0;
export const volume = Object.assign({ effects: 0.7, music: 0.5 }, store.get("volume", {}));
export function setVolume(k, v) { volume[k] = v; store.set("volume", volume); if (ctx) { effects.gain.setTargetAtTime(v0("effects"), ctx.currentTime, 0.05); air.gain.setTargetAtTime(v0("effects") * 0.8, ctx.currentTime, 0.05); music.gain.setTargetAtTime(v0("music"), ctx.currentTime, 0.05); } }
const v0 = k => volume[k] ** 1.6 * (k === "music" ? 0.5 : 0.85);

// A browser gives sound only after a touch or a key.
export function wake() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; } const A = window.AudioContext; if (!A) return; ctx = new A({ latencyHint: "interactive" }); const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  out = ctx.createDynamicsCompressor(); out.threshold.value = -20; out.ratio.value = 9; out.attack.value = 0.003; out.release.value = 0.2; const end = g(0.75); out.connect(end); end.connect(ctx.destination); effects = g(v0("effects")); air = g(v0("effects") * 0.8); music = g(v0("music")); for (const n of [effects, air, music]) n.connect(out);
  const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
  const r = ctx.sampleRate * 2.6 | 0, tail = ctx.createBuffer(2, r, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = tail.getChannelData(c); let low = 0; for (let k = 0; k < r; k++) { low += (Math.random() * 2 - 1 - low) * 0.35; q[k] = low * (1 - k / r) ** 2.8; } } hall = ctx.createConvolver(); hall.buffer = tail; const back = g(0.6); hall.connect(back); back.connect(out);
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

// What a thing is made of: how it sounds under feet and tools.
export function voiceOf(key = "", group = "") { return /neve|gelo/.test(key) ? "snow" : /areia|cascalho|cinza|sal/.test(key) ? "sand" : /madeira|tronco|carvao|bancada|porta|bau|cama|placa/.test(key) ? "wood" : /terra|lama|argila|turfa|humus|solo|grama|folha/.test(key) ? "earth" : /vidro|cristal|diamante|quartzo/.test(key) ? "glass" : /metais/.test(group) || /ferro|aco|bronze/.test(key) ? "metal" : "stone"; }
const MATTER = {
  water: (t, a, p, f) => hiss(t, 0.16, 1300, 500, 0.3 * a, { q: 0.6, pan: p, far: f, soft: 0.02 }),
  earth: (t, a, p, f) => { hiss(t, 0.09, 420, 160, 0.5 * a, { type: "lowpass", pan: p, far: f }); tone(t, 0.07, vary(95), 55, 0.35 * a, { pan: p }); }, sand: (t, a, p, f) => hiss(t, 0.13, 2600, 1100, 0.26 * a, { q: 0.6, pan: p, far: f, soft: 0.02 }), snow: (t, a, p, f) => { hiss(t, 0.14, 1500, 700, 0.3 * a, { q: 1.4, pan: p, far: f, soft: 0.03 }); hiss(t + 0.05, 0.05, 3400, 2500, 0.12 * a, { pan: p }); },
  wood: (t, a, p, f) => { tone(t, 0.09, vary(210), 130, 0.45 * a, { type: "triangle", pan: p, far: f }); hiss(t, 0.04, 1300, 600, 0.3 * a, { pan: p }); }, stone: (t, a, p, f) => { hiss(t, 0.05, 2300, 1200, 0.42 * a, { q: 1.6, pan: p, far: f }); tone(t, 0.05, vary(330), 190, 0.22 * a, { type: "triangle", pan: p, far: f }); },
  metal: (t, a, p, f) => { for (const [k, l] of [[1, 0.2], [2.76, 0.12], [5.4, 0.06]]) tone(t, 0.32 / k + 0.06, vary(620, 0.03) * k, 610 * k, l * a, { pan: p, far: f }); hiss(t, 0.02, 4200, 3000, 0.25 * a, { pan: p }); }, glass: (t, a, p, f) => { for (const k of [1, 1.5, 2.67]) tone(t, 0.22, vary(1500, 0.05) * k, 1490 * k, 0.09 * a, { pan: p, far: f }); hiss(t, 0.03, 5200, 4200, 0.18 * a, { pan: p }); },
};
const recent = {};
// key of info.wild.sounds; where: { pan, far 0..1 echo, matter } of the place
export function play(key, { pan = 0, far = 0, matter = "stone" } = {}) {
  if (!ctx || ctx.state !== "running" || volume.effects <= 0) return; const t = ctx.currentTime + 0.005, m = MATTER[matter] || MATTER.stone; if (t - (recent[key] || 0) < (key === "step" ? 0.13 : key === "foe" ? 0.6 : key === "splash" ? 0.35 : 0.045)) return; recent[key] = t; const o = { pan, far }; if (take(ctx, key, matter, v => route(v, pan, far))) return;
  switch (key) {
    case "step": m(t, vary(0.24, 0.3), pan, far); break;
    case "dig": m(t, vary(0.75, 0.2), pan, far); break;
    case "break": m(t, 1, pan, far); m(t + 0.05, 0.6, pan, far); hiss(t, 0.2, 900, 260, 0.35, { ...o, type: "lowpass" }); break;
    case "fell": hiss(t, 0.5, 260, 60, 0.9, { ...o, type: "lowpass" }); for (let k = 0; k < 5; k++) MATTER.wood(t + k * 0.06, 1 - k * 0.15, pan, far); hiss(t + 0.05, 0.9, 3200, 1400, 0.22, { ...o, soft: 0.1 }); break;
    case "creak": for (let k = 0, d = 0; k < 5; k++) { d += 0.05 + Math.random() * 0.07; tone(t + d, 0.09, vary(190, 0.25), 120 + Math.random() * 60, 0.13, { ...o, type: "sawtooth", soft: 0.02 }); } hiss(t, 0.35, 700, 480, 0.1, { ...o, q: 6, soft: 0.08 }); break;
    case "snap": hiss(t, 0.07, 3000, 900, 0.8, o); for (let k = 0; k < 4; k++) MATTER.wood(t + k * 0.045, 1 - k * 0.18, pan, far); hiss(t + 0.05, 0.5, 1800, 500, 0.24, { ...o, soft: 0.04 }); break;
    case "place": m(t, 0.8, pan, far); tone(t, 0.07, 150, 90, 0.35, o); break;
    case "hit": hiss(t, 0.09, 900, 220, 0.6, { ...o, type: "lowpass" }); tone(t, 0.1, vary(150), 60, 0.5, o); break;
    case "swing": hiss(t, 0.17, 700, 2200, 0.16, { ...o, q: 1.1, soft: 0.06 }); break;
    case "bow": tone(t, 0.16, 330, 120, 0.3, { ...o, type: "triangle" }); hiss(t + 0.02, 0.2, 2600, 900, 0.16, o); break;
    case "boom": hiss(t, 1.1, 900, 50, 0.95, { ...o, type: "lowpass", far: 0.6 }); tone(t, 0.7, 95, 26, 0.95, o); break;
    case "open": tone(t, 0.2, 140, 230, 0.2, { ...o, type: "sawtooth", soft: 0.05 }); MATTER.wood(t + 0.17, 0.7, pan, far); [784, 1047, 1319].forEach((f, k) => tone(t + 0.16 + k * 0.07, 0.5, f, f, 0.06, { ...o, far: 0.5 })); break;
    case "close": MATTER.wood(t, 0.9, pan, far); tone(t, 0.1, 110, 65, 0.4, o); break;
    case "door": MATTER.wood(t, 0.7, pan, far); break;
    case "foe_hit": hiss(t, 0.08, 800, 200, 0.5, { ...o, type: "lowpass" }); break;
    case "swim": hiss(t, 0.35, 900, 400, 0.12, { ...o, q: 0.6, soft: 0.1 }); break;
    case "pick": tone(t, 0.09, vary(720, 0.06), 1180, 0.13, o); break;
    case "eat": for (let k = 0; k < 3; k++) hiss(t + k * 0.11, 0.06, 1500, 600, 0.34, o); break;
    case "drink": for (let k = 0; k < 3; k++) tone(t + k * 0.12, 0.09, 260 + k * 40, 430 + k * 60, 0.22, o); break;
    case "hurt": tone(t, 0.2, vary(230), 120, 0.34, { ...o, type: "triangle" }); hiss(t, 0.1, 700, 250, 0.42, { ...o, type: "lowpass" }); break;
    case "die": [330, 262, 220, 165].forEach((f, k) => tone(t + k * 0.24, 0.9, f, f * 0.98, 0.17, { type: "triangle", far: 0.7 })); break;
    case "jump": hiss(t, 0.1, 500, 1100, 0.11, { ...o, soft: 0.03 }); break;
    case "land": m(t, 0.65, pan, far); tone(t, 0.09, 110, 50, 0.4, o); break;
    case "splash": hiss(t, 0.5, 1700, 500, 0.36, { ...o, q: 0.5, soft: 0.02 }); for (let k = 0; k < 4; k++) tone(t + 0.1 + Math.random() * 0.3, 0.07, 500 + Math.random() * 500, 900 + Math.random() * 500, 0.06, o); break;
    case "foe": tone(t, 0.34, vary(140, 0.2), 78, 0.24, { ...o, type: "sawtooth", soft: 0.05 }); hiss(t, 0.3, 500, 300, 0.14, { ...o, soft: 0.06 }); break;
    case "foe_die": tone(t, 0.36, 240, 50, 0.3, { ...o, type: "triangle" }); hiss(t, 0.3, 1100, 200, 0.4, { ...o, type: "lowpass" }); break;
    case "craft": MATTER.wood(t, 0.8, 0, far); MATTER.metal(t + 0.11, 0.55, 0, far); MATTER.wood(t + 0.24, 0.7, 0, far); break;
    case "level": [523, 659, 784, 1047].forEach((f, k) => tone(t + k * 0.09, 0.7, f, f, 0.11, { type: "triangle", far: 0.6 })); break;
    case "thunder": hiss(t, 0.12, 5200, 900, 0.7, { far: 0.8 }); hiss(t + 0.06, 2.2, 420, 45, 0.85, { type: "lowpass", far: 0.8 }); break;
    case "click": tone(t, 0.035, 880, 700, 0.07); break;
  }
}

// Every picture or so: how much of each bed the place has. layer 0 sky .. 5 fire.
const CHORDS = { day: [[0, 7, 14, 16], [-3, 4, 12, 19], [5, 12, 16, 21], [-5, 2, 11, 19]], night: [[-3, 4, 7, 12], [-7, 0, 9, 16], [-10, -3, 5, 12], [-8, -1, 4, 11]], cave: [[-3, 2, 9, 14], [-5, 0, 7, 10], [-8, 1, 6, 11], [-3, 4, 6, 13]] };
export function place({ layer = 1, day = 1, wet = false, water = 0, rain = 0, wind: blows = 0, fire = 0, danger = false, still = false }) {
  if (!ctx || ctx.state !== "running") return; const t = ctx.currentTime, set = (k, v) => beds[k].gain.setTargetAtTime(still ? 0 : v, t, 0.9), under = layer > 1, real = !!bedOf("wind"); if (real) {
    const open = under || wet ? 0 : 1, dry = 1 - rain * 0.8, level = { wind: open * (0.25 + 0.5 * blows + (layer === 0 ? 0.35 : 0)), birds: open * dry * clamp((day - 0.3) * 2, 0, 1) * 0.5, night: open * dry * clamp((0.4 - day) * 3, 0, 1) * 0.5, cave: under && layer < 4 && !wet ? 0.8 : 0, rain: rain * (wet ? 0.15 : under ? 0.06 : 0.85), water: wet ? 0 : water * 0.6, lava: layer > 3 ? 0.8 : 0, under: wet ? 0.8 : 0, fire: wet ? 0 : fire * 0.7 };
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
