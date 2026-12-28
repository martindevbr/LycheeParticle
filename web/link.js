// The line to the engine: starts the worker, sends one request at a time and paces the time.
// Commands wait in a list until the next request. The number of steps follows the clock and the
// chosen speed; when the engine cannot keep up it does fewer, so that the page stays quick.

export const link = {
  speed: 0.25, paused: false, ready: false, stepMs: 0, fps: 0, real: 0,
  onframe: null, oncatalog: null, onsave: null, onerror: null,
  back: f => { for (const b of [f.pix, f.light, f.aux]) if (b.byteLength && spare.length < 9) spare.push(b.buffer); },      // buffers of a frame that is no longer used
  collect: () => [],       // the lines of what is held down now, from input.js
};
// A request costs `base` ms (making and moving the picture) and link.stepMs for each step: both are
// learned from pairs of (steps, time) with a memory that fades.
let base = 9, mean = { n: 1, t: 14, nn: 1, nt: 14 };
function learn(n, t) {
  if (t > 400) return;
  const f = 0.06, m = mean; m.n += (n - m.n) * f; m.t += (t - m.t) * f; m.nn += (n * n - m.nn) * f; m.nt += (n * t - m.nt) * f;
  const spread = m.nn - m.n * m.n;
  if (spread > 0.15) base += (Math.max(2, Math.min(m.t, m.t - (m.nt - m.n * m.t) / spread * m.n)) - base) * f;
  if (m.n > 0.2) link.stepMs = Math.max(0.05, (m.t - base) / m.n);
}
let spare = [];
let worker, open = false, waiting = false, list = [], owed = 0, last = 0, single = 0, asked = 0, sent = 0, done = 0, since = 0;

export function start(file) {
  worker = new Worker(file);
  worker.onmessage = ({ data }) => {
    if (data.type === "frame") {
      waiting = false;
      const now = performance.now(), took = now - asked;
      learn(sent, took);
      done += sent; data.steps = sent;
      link.ready = true;
      link.onframe(data, now);
    } else if (data.type === "catalog") { link.oncatalog(data); open = true; }
    else if (data.type === "save") link.onsave(data.text);
    else if (data.type === "error") link.onerror(data.text);
  };
  worker.onerror = e => link.onerror(e.message || "O motor não abriu.");
}

export function send(...lines) { list.push(...lines); }
export function stepOnce() { single++; }

// Called for every picture of the page.
export function tick(now) {
  const passed = Math.min(100, now - last); last = now;
  if (now - since > 500) { const real = done / (now - since) * 1000 / 60; link.real += (real - link.real) * (Math.abs(real - link.real) > link.real ? 1 : 0.35); done = 0; since = now; }
  if (!link.paused) owed = Math.min(owed + passed * 0.06 * link.speed, 40 * link.speed);
  if (waiting || !open) return;
  // making the picture of a very large world is slow: fewer pictures there, with more steps in each
  const room = Math.max(link.speed > 4 ? 85 : link.speed > 1 ? 55 : 40, base * 2.6), most = Math.max(1, Math.min(40, Math.floor((room - base) / Math.max(0.05, link.stepMs))));
  let steps = link.paused ? 0 : Math.min(most, Math.floor(owed));
  if (!link.paused && owed > most * 2) owed = steps;      // too slow: forget the rest
  owed -= steps;
  if (link.paused) { owed = 0; if (single) { steps = 1; single--; } }
  const lines = list.concat(link.collect());
  if (!steps && !lines.length && link.ready) return;
  list = []; waiting = true; asked = now; sent = steps;
  const buffers = spare; spare = [];
  worker.postMessage({ type: "frame", steps, commands: lines.join("\n"), buffers }, buffers);
}
