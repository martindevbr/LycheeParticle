// Translates every shader of the page and says what red/wgsl.js cannot read. Without a card, so also on GitHub:
//   lychee run build.lych red ; node red/check.mjs
const { sources } = await import("../dist/stage.js"), { wgsl } = await import("../dist/wgsl.js");
let bad = 0;
for (const [name, source] of Object.entries(sources())) {
  try { const { code, bytes } = wgsl(source); console.log("ok   ", name, code.length, "letters,", bytes, "bytes of numbers"); }
  catch (e) { bad++; console.log("FAIL ", name, e.message); }
}
process.exit(bad ? 1 : 0);
