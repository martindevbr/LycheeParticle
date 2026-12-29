// Paints animals and far land away from the page, one job after the other, and hands back finished pictures.
import { portrait } from "./portrait.js";
import { paintLand } from "./distance.js";

const ready = c => c.transferToImageBitmap();
self.onmessage = ({ data: { id, job, land } }) => {
  try {
    if (land) { const body = ready(paintLand(land, id)); return postMessage({ id, body }, [body]); }
    const p = portrait(job), body = ready(p.body), dark = p.dark ? ready(p.dark) : null;
    postMessage({ id, body, dark }, dark ? [body, dark] : [body]);
  } catch (e) { postMessage({ id, error: String(e && e.stack || e) }); }
};
