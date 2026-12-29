// How plants come up, for all that paints them. The engine sets one whole cell after another and is read now and then;
// what is shown goes from the old form to the new one without a step. Times are in milliseconds, by the clock on the
// wall: a plant that nobody looks at goes on.
const now = () => performance.now();

// 0 at the birth, 1 when it is full grown: slow at first and at the end.
export const risen = (born, long) => { if (!born) return 1; const v = (now() - born) / long; return v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); };
export const toward = (v, to, k, least) => { const d = to - v, s = d * k; return Math.abs(d) <= least ? to : v + (Math.abs(s) < least ? Math.sign(d) * least : s); };

// The time that the shaders are given, so that a leaf can carry the moment of its birth (see openLeaves in crowns.js).
export const clock = { time: 0 };

// Painted crowns (firs, palms, willows) are painted anew now and then when the tree has changed. In between the picture
// is drawn at the size that the tree has now, and an older picture fades into the new one.
const TURN = 1800;
export function repainted(o, size, grew) {      // called after each painting
  const was = o.shown; o.shown = { pic: o.pic, dark: null, box: o.box, size }; if (!was) o.live = null; else if (grew) { o.last = was; o.turned = now(); }
}
// Is it time to paint it again? When it has outgrown its picture, at the end of a change.
export const outgrown = (o, size) => { const s = o.shown?.size; return !!s && !o.last && (Math.abs(size.tall / s.tall - 1) > 0.22 || Math.abs(size.wide / s.wide - 1) > 0.22); };
// The pictures to draw now: [what, box, strength]. `want` is the size of the tree as the engine has it.
export function phases(o, want) {
  const s = o.shown; if (!s) return []; const t = now(), k = 1 - Math.exp(-Math.min(200, t - (o.seenAt || t)) / 700); o.seenAt = t;
  if (!o.live) { const young = o.born && t - o.born < 4000, k = want.tall < 16 ? 0.1 : 0.3; o.live = young ? { ...want, tall: want.tall * k, wide: want.wide * k * 0.6 } : { ...want }; }
  const l = o.live; for (const c of ["x", "foot", "tall", "wide"]) l[c] += (want[c] - l[c]) * k;
  const fit = p => { const a = l.wide / p.size.wide, b = l.tall / p.size.tall, [x, y, W, H] = p.box; return [l.x + (x - p.size.x) * a, l.foot + (y - p.size.foot) * b, W * a, H * b]; };
  if (!o.last) return [[s, fit(s), 1]]; const u = Math.min(1, (t - o.turned) / TURN), old = o.last; if (u >= 1) o.last = null; return [[old, fit(old), Math.min(1, 2 - 2 * u)], [s, fit(s), Math.min(1, 2 * u)]];
}
// Leaves that have come since the last reading, round a crown that is painted: they wait for the next picture. A leaf that
// belongs to another plant stays.
export function hideNew(trees, all, raw, w, ownerOf) {
  for (const [id, o] of trees) {
    const s = o.shown && o.want && o.live; if (!s) continue; const top = Math.max(0, s.foot - s.tall * 1.15 - 12 | 0), low = Math.min(raw.length / w - 1, s.foot) | 0, l = Math.max(0, s.x - s.wide * 0.7 - 6 | 0), r = Math.min(w - 1, s.x + s.wide * 0.7 + 6 | 0);
    for (let y = top; y <= low; y++) for (let i = y * w + l, end = y * w + r; i <= end; i++) if (raw[i] >>> 29 === 5) { const who = ownerOf(i); if (who === id || !who) all[i] = 0; }
  }
}
export function slidePictures(o, dx, dy) { for (const p of [o.shown, o.last]) if (p) { p.box = [p.box[0] + dx, p.box[1] + dy, p.box[2], p.box[3]]; p.size = { ...p.size, x: p.size.x + dx, foot: p.size.foot + dy }; } if (o.live) { o.live.x += dx; o.live.foot += dy; } }
