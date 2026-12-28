// Runs a WebAssembly build of tools/profile.lych in node: node tools/profile.js X.wasm SCENE [TICKS] [SEED] [WARM-UP]
const fs = require("fs"), path = require("path");
const file = path.resolve(process.argv[2]);
globalThis.LYCHEE = { library: true };
(0, eval)(fs.readFileSync(file.replace(/\.wasm$/, ".js"), "utf8"));
const start = process.hrtime.bigint();
LYCHEE.start({
  wasm: fs.readFileSync(file), args: process.argv.slice(3),
  write: (fd, text) => process.stdout.write(text),
  imports: { clock: { micros: () => (process.hrtime.bigint() - start) / 1000n } },
}).then(code => { process.exitCode = code; });
