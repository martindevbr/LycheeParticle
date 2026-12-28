// Beside the engine RedLychee: runs the simulation in the worker of the present page and hands its buffers to the
// program (red.lych). A program of the engine can get lines of text from a page but no bytes, so this file adds a
// function of its own, `cells.take`, to what the program may call.
"use strict";
(() => {
  const query = new URLSearchParams(location.search), instead = () => location.replace("../" + location.search);
  if (!navigator.gpu) return instead();
  navigator.gpu.requestAdapter().then(a => { if (!a) instead(); }, instead);      // no card: the page with WebGL2

  let bytes, frame = null, land = null, link, send, scene = query.get("scene") || "floresta", count = 0;
  const lists = { 1: () => frame.pix, 2: () => frame.light, 3: () => frame.aux, 4: () => land };
  // Four bytes become one number of a list of ints, which has 64 bits.
  function take(kind, to, n) {
    const b = lists[Number(kind)](), from = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4), view = bytes(Number(to), Number(n) * 8), out = new Uint32Array(view.buffer, view.byteOffset, Number(n) * 2);
    for (let i = 0, k = 0; i < from.length && k < out.length; i++, k += 2) { out[k] = from[i]; out[k + 1] = 0; }
  }
  let given;
  Object.defineProperty(self, "LYCHEE", { configurable: true, get: () => given, set(o) { const first = o.wasi; o.imports.cells = { take }; o.wasi = x => { bytes = x.bytes; return first(x); }; given = o; } });

  const early = [], hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255).join(" ");
  function say(line) { if (!self.redlychee) return early.push(line); early.splice(0).forEach(l => self.redlychee.send(l)); self.redlychee.send(line); }      // the engine opens while the world is made
  async function begin() {
    const [l, far] = await Promise.all([import("../link.js"), import("../distance.js")]); link = l.link; send = l.send;
    link.speed = Number(query.get("speed") || 0.25); link.collect = () => [];
    link.oncatalog = c => { say("water " + hex(c.materials.find(m => m.key === "agua").color)); send(`scene ${scene} ${query.get("seed") || 1}`); };
    link.onframe = f => {
      if (frame) link.back(frame); frame = f; const i = f.info; count++;
      if (count === 1 || i.tick < 2) paint(far);
      say(["cells", f.w, f.h, f.cw, f.ch, i.tick, i.time, i.day, i.season, i.moon ?? 0.5, i.weather, i.wind || 0, ...(i.clouds || []).slice(0, 9).flatMap(c => [c[0], c[1], c[2], c[5] ? 64 : 0, c[3], c[4], c[7] || 0, c[8] || 0])].join(" "));
    };
    link.onerror = t => { document.getElementById("say").textContent = t; console.error(t); };
    l.start("../worker.js"); const go = now => { l.tick(now); requestAnimationFrame(go); }; requestAnimationFrame(go);
  }
  function paint(far) {
    const c = far.paintLand(scene), l = far.land(scene), key = scene; land = new Uint8Array(c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer);
    say(`land ${c.width} ${c.height} ${l[3] === "reef" || key === "paredao" || key === "abismo" ? 1 : 0} ${hex(l[4])}`);
  }
  begin();
  self.red = { scene(key) { scene = key; count = 0; send(`scene ${key} 1`); }, get link() { return link; }, command: line => send(line), look: (x, y, z) => say(`look ${x} ${y} ${z}`) };
})();
