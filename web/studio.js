// Orders pictures of animals. The first picture of a species takes up to 100 ms, so painters work in workers
// and the page goes on; the result comes to `done` some pictures later. Where workers of modules or canvases
// without a page do not exist, the page paints by itself, as it did before.
import { portrait } from "./portrait.js";
import { paintLand } from "./distance.js";

const HANDS = Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 4) - 3)), MOST = 10;      // jobs under way
const wait = new Map(), hands = []; let next = 1, broken = typeof OffscreenCanvas === "undefined";

function lost() { broken = true; for (const h of hands) h.terminate(); hands.length = 0; for (const { job, done } of wait.values()) done(portrait(job)); wait.clear(); }
if (!broken) try {
  for (let k = 0; k < HANDS; k++) {
    const h = new Worker(new URL("painter.js", import.meta.url), { type: "module" }); hands.push(h);
    h.onmessage = ({ data }) => { const o = wait.get(data.id); wait.delete(data.id); if (!o) return; if (data.error) { console.error(data.error); o.done(null); } else o.done(data); };
    h.onerror = e => { console.error(e.message || "painter.js did not open"); if (!broken) lost(); };
  }
} catch { broken = true; }

// Who asks again for every picture of the page is told when there is no room; who asks once waits in line.
export const free = () => broken || wait.size < MOST;
export function order(job, done) {
  if (broken) return done(portrait(job));
  const id = next++; wait.set(id, { job, done });
  // a species stays with one painter, which has its skin already
  let n = 0; for (const c of job.s.key) n = n * 31 + c.charCodeAt(0) >>> 0; const h = hands[n % hands.length];
  h.postMessage({ id, job });
}
export const alone = () => broken;

// The three planes of the far land take a second or more each: three workers paint them at the same time and leave.
// The last land that was asked for counts. done(n, picture).
let landers = [];
export function orderLand(key, planes, done) {
  for (const h of landers) h.terminate(); landers = [];
  if (broken) { for (let n = 0; n < planes; n++) done(n, paintLand(key, n)); return; }
  for (let n = 0; n < planes; n++) {
    const h = new Worker(new URL("painter.js", import.meta.url), { type: "module" }), end = () => { h.terminate(); landers = landers.filter(o => o !== h); }; landers.push(h);
    h.onmessage = ({ data }) => { end(); if (data.error) console.error(data.error); else done(n, data.body); }; h.onerror = end; h.postMessage({ id: n, land: key });
  }
}
