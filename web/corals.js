// Corals, sponges and anemones. read() finds their cells (solid, extra 3), sorts them into colonies of one
// species, and draw() shows each colony in the form of its species, fitted to the height and width of its
// cells. Hard forms are painted once per size and light and kept; soft ones move. Forms: coralforms.js.
import { places, moved, origin, seedAt } from "./slide.js";
import { plant, each } from "./species.js";
import { formOf, FORMS } from "./coralforms.js";
import { blend, css, mk, rgb } from "./paint.js";

const CORAL = 35, isCoral = p => p.shape === "coral";
export function makeCorals() {
  let list = [], behind = [], hide = [], old = new Map(), w = 0, h = 0, print = 0;

  function read(f) {
    const { pix } = f, n = f.w * f.h, cells = []; let sum = f.w;
    for (let i = 0, a = 3; i < n; i++, a += 4) if (pix[a] === CORAL) { cells.push(i); sum = (Math.imul(sum, 31) + i) | 0; }
    if (sum === print && f.w === w) return; print = sum; w = f.w; h = f.h; hide = cells;
    const kind = new Int16Array(n).fill(-2); for (const i of cells) kind[i] = each(pix, i, isCoral);
    // a cell with an odd colour belongs to its neighbours
    for (const i of cells) if (kind[i] < 0) for (const d of [-1, 1, w, -w, w + 1, w - 1, -w - 1, 1 - w]) if (kind[i + d] >= 0) { kind[i] = kind[i + d]; break; }
    const seen = new Uint8Array(n); list = []; const keep = new Map();
    for (const s of cells) {
      if (seen[s]) continue; const group = [s]; seen[s] = 1;
      for (let k = 0; k < group.length; k++) { const i = group[k]; for (const d of [-1, 1, w, -w, w + 1, w - 1, -w - 1, 1 - w]) { const j = i + d; if (j >= 0 && j < n && !seen[j] && kind[j] === kind[s] && kind[j] !== -2) { seen[j] = 1; group.push(j); } } }
      split(group.map(i => [i % w, i / w | 0, i]), plant(kind[s]));
    }
    for (const c of list) { const o = old.get(c.id); if (o && o.print === c.print) { c.kept = o.kept; c.film = o.film; c.step = o.step; } keep.set(c.id, c); } old = keep; ground(pix);

    function split(all, sp) {
      const xs = all.map(c => c[0]), a = Math.min(...xs), b = Math.max(...xs) + 1, high = sp?.size || 12, form = formOf(sp, all);
      const n = Math.max(1, Math.round((b - a) / Math.max(5, high * FORMS[form].wide))), count = new Uint16Array(b - a + 1); for (const x of xs) count[x - a]++;
      let from = a; for (let k = 1; k <= n; k++) {
        let to = b; if (k < n) { const at = a + (b - a) * k / n, r = (b - a) / n * 0.3; let low = 1e9; for (let x = Math.ceil(at - r); x <= at + r; x++) { const v = count[x - a] + Math.abs(x - at) * 0.2; if (v < low) { low = v; to = x; } } }
        const part = all.filter(c => c[0] >= from && c[0] < to); from = to; if (part.length) colony(part, sp, form);
      }
    }
    function colony(part, sp, form) {
      const xs = part.map(c => c[0]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, mid = (x0 + x1) / 2;
      let root = part[0], far = -1e9; for (const c of part) { const v = c[1] - Math.abs(c[0] + 0.5 - mid) * 0.8; if (v > far) { far = v; root = c; } }
      const x = root[0] + 0.5, y = root[1] + 1.1, tall = y - Math.min(...part.map(c => c[1])), mean = [0, 1, 2].map(k => part.reduce((s, c) => s + pix[c[2] * 4 + k], 0) / part.length);
      list.push({ id: root[2] - ((root[0] + origin.x) % 3 + 3) % 3, print: part.reduce((s, c) => (Math.imul(s, 31) + c[2]) | 0, 7), x, y, tall, form, sp, cells: part.map(c => [c[0] + 0.5 - x, c[1] + 0.5 - y]), left: x0 - x, right: x1 - x, color: sp ? blend(mean, rgb(sp.c1), 0.75) : mean, tip: sp?.c3 || mean, seed: seedAt(root[2], w), kept: null });
    }
  }

  // The ground goes on behind a colony that stands in it. In each row the way goes out to both sides: between two
  // sides of ground all is ground; on a slope the line runs from the height of one side to that of the other.
  function ground(pix) {
    behind = []; const kindAt = i => { const a = pix[i * 4 + 3]; return a === CORAL ? 0 : a >> 5 === 2 ? 2 : a >> 5 === 1 ? 1 : 3; }, done = new Set();
    const up = (x, y) => { let n = 0; while (n < 60 && y - n >= 0 && kindAt((y - n) * w + x) === 1) n++; return n; }, down = (x, y) => { let n = 0; while (n < 60 && y + n < h && kindAt((y + n) * w + x) !== 1) n++; return n; };
    for (const c of list) {
      const x0 = Math.round(c.x + c.left), x1 = Math.round(c.x + c.right) - 1, y1 = Math.min(h - 1, c.y | 0);
      for (let y = Math.max(0, Math.floor(c.y - c.tall)); y <= y1; y++) {
        const row = y * w; let l = x0 - 1, r = x1 + 1; while (l > 0 && x0 - l < 40 && kindAt(row + l) === 0) l--; while (r < w - 1 && r - x1 < 40 && kindAt(row + r) === 0) r++;
        if (l < 0 || r >= w) continue; const L = kindAt(row + l) === 1, R = kindAt(row + r) === 1; if (!L && !R) continue;
        const share = L && R ? 1 : L ? up(l, y) / (up(l, y) + down(r, y)) : up(r, y) / (up(r, y) + down(l, y)), wide = r - l;
        for (let x = l + 1; x < r; x++) {
          const i = row + x, k = kindAt(i); if (k !== 0 && k !== 2 || done.has(i)) continue; const left = L && (!R || x - l <= r - x), d = left ? x - l : r - x; if (d / wide > share) continue;
          const from = left ? l - (d - 1) % 6 : r + (d - 1) % 6; done.add(i); behind.push(i, from >= 0 && from < w && kindAt(row + from) === 1 ? row + from : row + (left ? l : r));      // with the grains from beside it
        }
      }
    }
  }

  // Water, or the ground, takes the place of the cells; draw() stands before it.
  function strip(all, raw) {
    const turn = i => { for (const d of [-w, -1, 1, w]) if (all[i + d] >>> 29 === 2) { all[i] = all[i + d]; return true; } return false; };
    for (let k = 0; k < behind.length; k += 2) { const i = behind[k], c = raw[i], g = raw[behind[k + 1]]; if ((c >>> 24 === CORAL || c >>> 29 === 2) && g >>> 29 === 1) all[i] = g; }
    let left = []; for (const i of hide) if (raw[i] >>> 24 === CORAL && all[i] === raw[i] && !turn(i)) left.push(i);
    for (let k = 0; k < 40 && left.length; k++) { const next = []; for (let q = left.length - 1; q >= 0; q--) if (!turn(left[q])) next.push(left[q]); if (next.length === left.length) break; left = next.reverse(); }
  }

  const SIZES = [4, 8, 16, 28, 44]; let turn = 0;
  function draw(g, z, ratio, box, t, light, still) {
    const px = z * ratio, size = SIZES.find(s => s >= px * 0.85) || 44, until = performance.now() + 7;
    let spent = 0, room = 0; turn++; for (const c of list) room += (c.kept ? c.kept.p.width * c.kept.p.height : 0) + (c.film ? c.film.p.width * c.film.p.height : 0);
    for (const c of list) {
      const m = 3; if (c.x + c.right + m < box.left || c.x + c.left - m > box.right || c.y - c.tall - m > box.bottom || c.y + 2 < box.top) { if (room > 14e6 && (c.kept || c.film)) { room -= c.kept ? c.kept.p.width * c.kept.p.height : 0; c.kept = c.film = null; } continue; }
      const lit = light(c.x, c.y - c.tall * 0.6, true), f = Math.min(1.05, (lit[0] + lit[1] + lit[2]) / 3), step = c.step = Math.abs(f * 10 - (c.step ?? -9)) > 0.8 ? Math.round(f * 10) : c.step;
      const day = q => css(blend([12, 32, 58], blend(q, [22, 82, 104], 0.05), Math.min(1.12, 0.58 + step * 0.066))), form = FORMS[c.form];
      if (form.live && px > 5) {      // they wave slowly: each has a picture that is painted again in turn, some for each picture of the page
        const M = 7, W = c.right - c.left + M * 2, H = c.tall + M + 2.5, o = c.film ||= { p: mk(1, 1), at: -99, px: 0 }, sharp = Math.min(px, 1400 / Math.max(W, H));
        if (o.at < 0 || (turn - o.at > 3 || o.px !== sharp) && spent < 1.2) {
          const from = performance.now(), wide = Math.ceil(W * sharp), high = Math.ceil(H * sharp), x = o.x ||= o.p.getContext("2d"); if (o.p.width !== wide || o.p.height !== high) { o.p.width = wide; o.p.height = high; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, wide, high); }
          x.setTransform(sharp, 0, 0, sharp, (M - c.left) * sharp, (c.tall + M) * sharp); x.lineCap = x.lineJoin = "round"; form.live(x, c, day, still ? c.seed * 9 : t, px); o.at = turn; o.px = sharp; o.W = wide / sharp; o.H = high / sharp; spent += performance.now() - from;
        }
        g.drawImage(o.p, c.x + c.left - M, c.y - c.tall - M, o.W, o.H); continue;
      }
      const key = size * 100 + step; let k = c.kept;
      if (!k || k.key !== key && performance.now() < until) {
        const W = c.right - c.left + m * 2, H = c.tall + m + 1.5, p = mk(Math.ceil(W * size), Math.ceil(H * size)), x = p.getContext("2d"); x.scale(size, size); x.translate(m - c.left, c.tall + m); x.lineCap = x.lineJoin = "round";
        form.paint(x, c, day, size);
        x.globalCompositeOperation = "source-atop"; const q = x.createLinearGradient(0, -c.tall * 0.55, 0, 0.5); q.addColorStop(0, "rgba(6,22,40,0)"); q.addColorStop(1, "rgba(6,22,40,.34)"); x.fillStyle = q; x.fillRect(c.left - m, -c.tall - m, W, H);
        k = c.kept = { key, p, W, H };
      }
      if (form.sway && !still) { g.save(); g.translate(c.x, c.y); g.transform(1, 0, Math.sin(t * 0.7 + c.seed * 40) * form.sway, 1, 0, 0); g.drawImage(k.p, c.left - m, -c.tall - m, k.W, k.H); g.restore(); }
      else g.drawImage(k.p, c.x + c.left - m, c.y - c.tall - m, k.W, k.H);
    }
  }
  function slide(dx, dy) {
    const pairs = []; for (let k = 0; k < behind.length; k += 2) { const a = moved(behind[k], w, h, dx, dy), b = moved(behind[k + 1], w, h, dx, dy); if (a >= 0 && b >= 0) pairs.push(a, b); }
    behind = pairs; hide = places(hide, w, h, dx, dy); print = -1; const next = new Map(); for (const c of old.values()) { c.x += dx; c.y += dy; c.id = moved(c.id, w, h, dx, dy); if (c.id >= 0) next.set(c.id, c); } old = next; list = list.filter(c => c.id >= 0);
  }
  return { slide, read, strip, draw, get size() { return list.length; }, get list() { return list; } };
}
