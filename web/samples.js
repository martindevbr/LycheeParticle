// Sounds of "Sobreviver": recordings in the public domain, made soft (docs/SOUNDS.md), one file with all of them, one after the other (sounds.mp3), and the table of where
// each lies (samples_table.js). Each has several takes; none is heard twice in a row, and pitch and level vary a little.
import { TAKES, LOOPS } from "./samples_table.js";

let tape = null, asked = false; const cuts = {}, before = {};
const AS = { step: { metal: "stone", glass: "stone", ice: "snow" }, dig: { water: "earth", sand: "earth" }, break: { sand: "earth", snow: "earth", metal: "stone" }, place: { sand: "earth", snow: "earth", metal: "stone", glass: "stone" } };
const BODY = { dig: 0.55, break: 0.7, place: 0.5, fell: 0.6, crash: 0.9, land: 0.6, hit: 0.5, foe_hit: 0.5, boom: 0.5 };
// level, how much the pitch varies
const HOW = { step: [0.3, 0.07], dig: [0.82, 0.06], break: [0.88, 0.06], place: [0.74, 0.06], fell: [0.95, 0.04], crash: [0.95, 0.1], creak: [0.4, 0.1], snap: [0.8, 0.05], swing: [0.22, 0.1], hit: [0.6, 0.08], bow: [0.4, 0.05], boom: [1.2, 0.05], open: [0.55, 0.04], close: [0.55, 0.04], eat: [0.5, 0.06], drink: [0.4, 0.05], hurt: [0.45, 0.05], land: [0.45, 0.07], splash: [0.6, 0.06], pick: [0.4, 0.07], die: [0.6, 0.03], swim: [0.26, 0.08], door_open: [0.55, 0.04], door_shut: [0.6, 0.04], sneeze: [0.45, 0.06], foe_hit: [0.55, 0.08], foe: [0.42, 0.08], foe_die: [0.55, 0.06], thunder: [1.1, 0.06], craft: [0.5, 0.05] };

// An mp3 starts a little late, not the same in every browser: the start of each take is looked for near its place.
export async function load(ctx) {
  if (asked || !Object.keys(TAKES).length) return; asked = true;
  try {
    const r = await fetch("sounds.mp3"); if (!r.ok) return; const b = await ctx.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0), R = b.sampleRate;
    for (const [k, list] of Object.entries(TAKES)) cuts[k] = list.map(([at, len]) => { const from = Math.max(0, (at - 0.03) * R | 0), to = Math.min(d.length, (at + 0.11) * R | 0); let i = from; while (i < to && Math.abs(d[i]) < 0.012) i++; const start = i < to ? Math.max(from, i - R * 0.002 | 0) / R : at; return [start, len]; });
    tape = b;
  } catch { /* without the file there is silence */ }
}

// The atmospheres: loops without a seam, each a bed of its own whose loudness follows the place. Two takes of unlike
// length run together, so that no one hears where they begin again. to(gain) wires a bed up.
const beds = {};
export async function atmosphere(ctx, to) {
  if (!Object.keys(LOOPS).length) return;
  try {
    const r = await fetch("ambience.mp3"); if (!r.ok) return; const b = await ctx.decodeAudioData(await r.arrayBuffer()), R = b.sampleRate, d = b.getChannelData(0);
    for (const [k, list] of Object.entries(LOOPS)) {
      const v = ctx.createGain(); v.gain.value = 0; to(v); beds[k] = v;
      list.forEach(([at, len], n) => { const part = ctx.createBuffer(1, len * R | 0, R), s = ctx.createBufferSource(), p = ctx.createStereoPanner(); part.copyToChannel(d.subarray(at * R | 0, (at * R | 0) + part.length), 0); s.buffer = part; s.loop = true; p.pan.value = list.length > 1 ? n ? 0.45 : -0.45 : 0; s.connect(p); p.connect(v); s.start(0, Math.random() * len); });
    }
  } catch { /* the beds made in code stay */ }
}
export const bedOf = k => beds[k];

// Plays a take of key into the node that to(gain) wires up. False when there is none.
export function take(ctx, key, matter, to) {
  if (!tape || !HOW[key]) return false; const name = AS[key] ? `${key}_${AS[key][matter] || matter}` : key, list = cuts[name]; if (!list?.length) return false;
  let n = Math.random() * list.length | 0; if (list.length > 1 && n === before[name]) n = (n + 1) % list.length; before[name] = n;
  const [level, by] = HOW[key], v = ctx.createGain(), rate = 1 + (Math.random() * 2 - 1) * by, loud = level * (0.85 + Math.random() * 0.3);
  const one = (r, g, low) => { const s = ctx.createBufferSource(); s.buffer = tape; s.playbackRate.value = r; const u = ctx.createGain(); u.gain.value = g; s.connect(u); if (low) { const b = ctx.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = low; u.connect(b); b.connect(v); } else u.connect(v); s.start(ctx.currentTime, list[n][0], list[n][1]); };
  one(rate, loud, 0); if (BODY[key]) one(rate * 0.52, loud * BODY[key], 420);      // the weight of the blow, felt more than heard
  to(v); return true;
}
