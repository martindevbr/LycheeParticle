// Runs the engine (sim.js + sim.wasm, made by the Lychee compiler) away from the page.
// Turns what the engine hands over with page.send(kind, ptr, n) into the messages of docs/PROTOCOL.md
// and gives the requests of the page to self.engineRequest, which the engine defines when it is ready.
"use strict";

const text = new TextDecoder();
const KINDS = { 1: "pix", 2: "light", 3: "aux", 4: "microbes", 8: "owners" };
let memory = null;      // (ptr, n) => view of the engine's memory
let frame = {};
let pool = [];          // buffers that the page has given back
let pending = [];
let errors = "";
let over = false;

function fail(message) {
  if (over) return;
  over = true;
  postMessage({ type: "error", text: message });
}

// The engine calls this. The bytes are copied at once: its memory may move or be reused.
function send(kind, ptr, n) {
  const from = memory(Number(ptr), Number(n)), k = pool.findIndex(b => b.byteLength === from.length);
  let part; if (k < 0) part = from.slice(); else { part = new Uint8Array(pool[k]); pool.splice(k, 1); part.set(from); }
  kind = Number(kind);
  if (KINDS[kind]) { frame[KINDS[kind]] = part; return; }
  if (kind === 5) return sendFrame(JSON.parse(text.decode(part)));
  if (kind === 6) return postMessage({ ...JSON.parse(text.decode(part)), type: "catalog" });
  if (kind === 7) return postMessage({ type: "save", text: text.decode(part) });
}

function sendFrame(info) {
  const { pix, light, aux, microbes = new Uint8Array(0), owners } = frame;      // owners: only now and then
  frame = {};
  // The size of the world comes in info; a chunk is 4 x 4 cells.
  const { w, h, cw = w / 4, ch = h / 4 } = info;
  const message = { type: "frame", w, h, cw, ch, pix, light, aux, microbes, owners, info };
  postMessage(message, [pix, light, aux, microbes, owners].filter(Boolean).map(b => b.buffer));
}

function request(m) {
  if (m.buffers) pool = pool.concat(m.buffers).slice(-9);
  try { self.engineRequest(m.steps + "\n" + (m.commands || "")); }
  catch (e) { fail(errors + (e && e.stack || e)); }
}

// engineRequest appears when the engine has finished loading: until then requests wait.
let handler;
Object.defineProperty(self, "engineRequest", {
  configurable: true,
  get: () => handler,
  set(f) {
    handler = f;
    queueMicrotask(() => { const list = pending; pending = []; list.forEach(request); });
  },
});

self.onmessage = ({ data }) => {
  if (data.type !== "frame" || over) return;
  if (handler && !pending.length) request(data); else pending.push(data);
};
self.onunhandledrejection = e => fail(errors + (e.reason && e.reason.stack || e.reason));

self.LYCHEE = {
  wasm: "sim.wasm",
  wasi: ({ bytes }) => { memory = bytes; return {}; },
  imports: { page: { send } },
  write(fd, t) { if (fd === 2) errors += t; else console.log(t); },
  exit(code) { if (code) fail(errors || "O motor terminou com o código " + code + "."); },
};

try { importScripts("sim.js"); }
catch (e) { fail("Não foi possível carregar o motor (sim.js). " + (e.message || e)); }
