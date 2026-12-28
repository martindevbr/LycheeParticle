// One picture of an animal on a square canvas of its own, 1.5 times its length: washed with a light colour, so
// that no two of a shoal look the same, and darkened by the shade. Runs in the page or in painter.js.
import { drawAnimal } from "./sprites.js";
import { mk } from "./paint.js";

export const NIGHT = "22,32,42";
// job: { s: species, pose, e: side in pixels, wash: colour or null, shade: 0..1, apart: the shade as a picture of its own }
export function portrait({ s, pose, e, wash, shade = 0, apart }) {
  const c = mk(e, e), g = c.getContext("2d"), k = e / 1.5; g.setTransform(k, 0, 0, k, e / 2, e / 2); drawAnimal(g, s, pose);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (s.shape === "fish" || s.shape === "predfish") {      // clear colours against the blue, and fins that do not let it through
    const o = mk(e, e), q = o.getContext("2d"); q.filter = "saturate(1.35) contrast(1.14)"; q.drawImage(c, 0, 0); q.filter = "none"; g.clearRect(0, 0, e, e); g.drawImage(o, 0, 0); g.drawImage(o, 0, 0);
  }
  g.globalCompositeOperation = "source-atop";
  if (pose.old) {      // the colours of an old one fade, and it goes grey
    const o = mk(e, e); o.getContext("2d").drawImage(c, 0, 0); g.globalCompositeOperation = "saturation"; g.fillStyle = "rgba(128,128,128,.3)"; g.fillRect(0, 0, e, e);
    g.globalCompositeOperation = "destination-in"; g.drawImage(o, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(208,211,214,.11)"; g.fillRect(0, 0, e, e);
  } else if (pose.young) { g.fillStyle = "rgba(255,238,206,.14)"; g.fillRect(0, 0, e, e); }      // soft and pale
  if (wash) { g.fillStyle = wash; g.fillRect(0, 0, e, e); }
  if (shade > 0.03) { g.fillStyle = `rgba(${NIGHT},${shade})`; g.fillRect(0, 0, e, e); }
  if (!apart) return { body: c };
  const d = mk(e >> 1, e >> 1), q = d.getContext("2d"); q.drawImage(c, 0, 0, d.width, d.height); q.globalCompositeOperation = "source-in"; q.fillStyle = `rgb(${NIGHT})`; q.fillRect(0, 0, d.width, d.height);
  return { body: c, dark: d };
}
