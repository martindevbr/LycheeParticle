// The worlds of "Sobreviver" in this browser: IndexedDB, for a world can be some MB. Three shelves: worlds
// (name, day, picture, look), texts (what the engine saves) and maps (pictures of what was explored).
let base = null;
const open = () => base ||= new Promise((ok, no) => { const r = indexedDB.open("lychee-worlds", 1); r.onupgradeneeded = () => { for (const s of ["worlds", "texts", "maps"]) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; no(r.error); }; });
async function job(shelves, mode, f) { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(shelves, mode), out = f(...shelves.map(s => t.objectStore(s))); t.oncomplete = () => ok(out?.result); t.onerror = t.onabort = () => no(t.error); }); }

export const worlds = async () => (await job(["worlds"], "readonly", w => w.getAll())).sort((a, b) => b.when - a.when);
export const keep = (world, text, map) => job(["worlds", "texts", "maps"], "readwrite", (w, t, m) => { w.put(world, world.id); if (text) t.put(text, world.id); if (map) m.put(map, world.id); });
export const textOf = id => job(["texts"], "readonly", t => t.get(id));
export const mapOf = id => job(["maps"], "readonly", m => m.get(id));
export const forget = id => job(["worlds", "texts", "maps"], "readwrite", (...all) => { all.forEach(s => s.delete(id)); });

// A world as one file: a line of JSON about it, then the text of the engine, packed.
export async function pack(world) {
  const text = await textOf(world.id), body = "lychee-mundo 1\n" + JSON.stringify({ ...world, id: undefined }) + "\n" + text; if (!window.CompressionStream) return new Blob([body]);
  return new Response(new Blob([body]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
}
export async function unpack(file) {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer()), packed = head[0] === 31 && head[1] === 139, body = await new Response(packed ? file.stream().pipeThrough(new DecompressionStream("gzip")) : file.stream()).text(), [mark, about, ...rest] = body.split("\n");
  if (mark !== "lychee-mundo 1" || !rest.length) return null; const w = JSON.parse(about), n = v => Number.isFinite(+v) ? +v : 0, L = w.look || {};
  // a file comes from anywhere: only what a world has, in the form it must have
  const world = { id: newId(), name: String(w.name || "Mundo").slice(0, 40), seed: n(w.seed), day: n(w.day), when: Date.now(), pic: /^data:image\/jpeg;base64,[\w+/=]+$/.test(w.pic) ? w.pic : "", look: { skin: n(L.skin) % 6 | 0, hair: n(L.hair) % 8 | 0, cut: n(L.cut) % 6 | 0, clothes: n(L.clothes) % 6 | 0 }, marks: Array.isArray(w.marks) ? w.marks.filter(m => Array.isArray(m) && ["death", "chest"].includes(m[0])).map(m => [m[0], n(m[1]), n(m[2])]).slice(0, 400) : [] };
  await keep(world, rest.join("\n").trim()); return world;
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
