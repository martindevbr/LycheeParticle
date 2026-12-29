// node tools/realm_time.js X.wasm [RUNS]: see tools/realm_time.lych.
const { execFileSync } = require("child_process");
const [file, runs] = [process.argv[2], +(process.argv[3] || 3)];
let best = null;
for (let k = 0; k < runs; k++) {
  const rows = execFileSync("node", [__dirname + "/profile.js", file], { maxBuffer: 1 << 28 }).toString().split("\n").map(r => r.split(" ")).filter(r => r.length === 4);
  if (!best) best = rows; else rows.forEach((r, i) => { if (+r[3] < +best[i][3]) best[i] = r; });
}
const ways = {};
for (const r of best) (ways[r[0]] = ways[r[0]] || []).push(r);
for (const [name, rows] of Object.entries(ways)) {
  const quiet = rows.filter(r => r[2] === "0" && +r[1] > 1), slide = rows.filter(r => r[2] !== "0");
  const ms = v => (v / 1000).toFixed(1);
  const show = list => { const v = list.map(r => +r[3]).sort((a, b) => a - b); return v.length ? `mean ${ms(v.reduce((a, b) => a + b) / v.length)}, 99 of 100 under ${ms(v[Math.floor(v.length * 0.99)])}, worst ${ms(v[v.length - 1])}` : "none"; };
  if (name === "new") { console.log("new world", ms(rows[0][3]), "ms"); continue; }
  console.log(`${name}: ticks ${show(quiet)} ms; ${slide.length} slides ${show(slide)} ms`);
  console.log("   slowest: " + rows.filter(r => +r[1] > 1).sort((a, b) => b[3] - a[3]).slice(0, 6).map(r => `${r[1]}${r[2] !== "0" ? "s" : ""}:${ms(r[3])}`).join(" "));
}
