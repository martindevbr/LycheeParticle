// Paints animals away from the page, one job of portrait.js after the other, and hands back finished pictures.
import { portrait } from "./portrait.js";

const ready = c => c.transferToImageBitmap();
self.onmessage = ({ data: { id, job } }) => {
  try {
    const p = portrait(job), body = ready(p.body), dark = p.dark ? ready(p.dark) : null;
    postMessage({ id, body, dark }, dark ? [body, dark] : [body]);
  } catch (e) { postMessage({ id, error: String(e && e.stack || e) }); }
};
