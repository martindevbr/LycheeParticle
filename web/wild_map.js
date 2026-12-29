// The map of what was explored: one point for 4 x 4 cells of the endless world, in sheets of 256 x 256 points.
// Seen places are painted from the pictures of the engine, so it needs nothing else from it.
import { S, $, clamp } from "./state.js";
import { mk } from "./paint.js";

const SIDE = 256, CELL = 4, SPAN = SIDE * CELL; let sheets = new Map(), touched = false, view = { x: 0, y: 0, z: 5 }, row = 0;
const sheet = (i, j, make) => { const k = i + "," + j; let s = sheets.get(k); if (!s && make) { const c = mk(SIDE, SIDE), g = c.getContext("2d", { willReadFrequently: true }); s = { i, j, c, g }; sheets.set(k, s); } return s; };
export const clearMap = () => { sheets = new Map(); touched = false; };
export async function mapBlob() { if (!touched) return null; touched = false; const out = []; for (const s of sheets.values()) out.push({ i: s.i, j: s.j, png: await new Promise(ok => s.c.toBlob(ok, "image/png")) }); return out; }
export async function readMap(list) { clearMap(); for (const { i, j, png } of list || []) { try { sheet(i, j, true).g.drawImage(await createImageBitmap(png), 0, 0); } catch { /* a broken sheet is explored again */ } } }

// A band of the view at each call, so that no picture of the page pays for all.
export function explore(f, wild, hollow) {
  const { cam, box } = S, w0 = box.w / cam.z / 2 + 6, h0 = box.h / cam.z / 2 + 6, { ox, oy } = wild, x0 = Math.max(4, cam.x - w0) >> 2, x1 = Math.min(f.w - 4, cam.x + w0) >> 2, y0 = Math.max(4, cam.y - h0) >> 2, y1 = Math.min(f.h - 4, cam.y + h0) >> 2, many = 8; if (x1 <= x0) return;
  if (row < y0 || row >= y1) row = y0; const ax = (ox >> 2), ay = (oy >> 2);
  for (let q = 0; q < many && row < y1; q++, row++) {
    const Y = row + ay, j = Math.floor(Y / SIDE), v = Y - j * SIDE; let from = x0; while (from < x1) {
      const X = from + ax, i = Math.floor(X / SIDE), u = X - i * SIDE, n = Math.min(x1 - from, SIDE - u), s = sheet(i, j, true), im = s.g.getImageData(u, v, n, 1), d = im.data;
      for (let k = 0; k < n; k++) {
        const cx = from + k, l = (row * f.cw + cx) * 4, up = Math.max(0, l - f.cw * 24), side = Math.max(0, l - f.cw * 12 + (cx & 1 ? 12 : -12)), at = o => Math.max(f.light[o], f.light[o + 1], f.light[o + 2], f.light[o + 3]), bright = Math.max(at(l), at(up), at(side)), near = Math.hypot(cx * 4 - wild.me.x, row * 4 - wild.me.y + 6) < 22; if (bright < 14 && !near) continue; let r = 0, g = 0, b = 0, solid = 0;
        for (const [a, e] of [[1, 1], [3, 1], [1, 3], [3, 3]]) { const o = ((row * 4 + e) * f.w + cx * 4 + a) * 4, c = f.pix[o + 3] >> 5; if (c && c !== 3) { r += f.pix[o]; g += f.pix[o + 1]; b += f.pix[o + 2]; solid++; } }
        const o = k * 4; if (solid > 1) { d[o] = r / solid * 1.05; d[o + 1] = g / solid * 1.05; d[o + 2] = b / solid * 1.05; } else if (hollow(cx * 4 + 1, row * 4 + 1) || wild.layer > 2) { d[o] = 40; d[o + 1] = 33; d[o + 2] = 34; } else { const t = clamp((Y + 60) / 80, 0, 1); d[o] = (88 + 60 * t) * 1; d[o + 1] = 150 + 30 * t; d[o + 2] = 190 + 10 * t; } d[o + 3] = 255;
      }
      s.g.putImageData(im, u, v); from += n;
    }
  }
  touched = true;
}

// ---- the open map ----

let box = null, canvas = null, marks = () => [], drag = null;
export function buildMap(root, theMarks) {
  marks = theMarks; box = $(".atlas", root); canvas = $("canvas", box); const fingers = new Map(); let pinch = 0;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; pinch = 0; };
  canvas.onpointermove = e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomMap(d / pinch); pinch = d; return; } view.x -= (e.clientX - drag[0]) / view.z; view.y -= (e.clientY - drag[1]) / view.z; drag = [e.clientX, e.clientY]; drawMap(); };
  canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); const left = [...fingers.values()][0]; if (left) drag = left; pinch = 0; };
  canvas.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); zoomMap(Math.exp(-clamp(e.deltaY, -200, 200) * 0.0022), e.clientX, e.clientY); }, { passive: false });
}
export function zoomMap(f, x = innerWidth / 2, y = innerHeight / 2) { const r = canvas.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, z = clamp(view.z * f, 0.35, 8); view.x += dx / view.z - dx / z; view.y += dy / view.z - dy / z; view.z = z; drawMap(); }
export const panMap = (dx, dy) => { view.x += dx / view.z; view.y += dy / view.z; drawMap(); };
export function openMap(x, y) { view.x = x / CELL; view.y = y / CELL; drawMap(); }
export function drawMap() {
  const r = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight, g = canvas.getContext("2d"), { x, y, z } = view; if (canvas.width !== W * r | 0 || canvas.height !== H * r | 0) { canvas.width = W * r; canvas.height = H * r; } g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = "#0a1a1e"; g.fillRect(0, 0, W, H); const X = v => (v / CELL - x) * z + W / 2, Y = v => (v / CELL - y) * z + H / 2; g.imageSmoothingEnabled = z < 2;
  for (const s of sheets.values()) { const a = X(s.i * SPAN), b = Y(s.j * SPAN), d = SIDE * z; if (a > W || b > H || a + d < 0 || b + d < 0) continue; g.drawImage(s.c, a, b, d, d); }
  g.lineJoin = "round"; for (const m of marks()) { const a = X(m.x), b = Y(m.y); if (a < -20 || b < -20 || a > W + 20 || b > H + 20) continue; mark(g, m.kind, a, b); }
}
const COLOR = { me: "#ff7a59", bed: "#8fd3ff", chest: "#ffd166", death: "#e8eef0", boss: "#ff5a5a", start: "#86cf7c" };
export function mark(g, kind, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); if (kind === "me") { g.fillStyle = "rgba(255,122,89,.3)"; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = COLOR.me; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.stroke(); g.restore(); return; }
  g.fillStyle = "rgba(6,22,26,.88)"; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = COLOR[kind] || "#fff"; g.lineWidth = 1.7; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); g.beginPath();
  if (kind === "bed") { g.moveTo(-5, -3); g.lineTo(-5, 4); g.moveTo(-5, 1.5); g.lineTo(5, 1.5); g.lineTo(5, 4); g.moveTo(-2, -0.5); g.lineTo(4, -0.5); } else if (kind === "chest") { g.rect(-5, -3.5, 10, 7.5); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -1); g.lineTo(0, 1.5); } else if (kind === "start") { g.moveTo(-5, 0); g.lineTo(0, -5); g.lineTo(5, 0); g.moveTo(-3.5, -1); g.lineTo(-3.5, 4); g.lineTo(3.5, 4); g.lineTo(3.5, -1); } else { g.moveTo(-3.5, -3.5); g.lineTo(3.5, 3.5); g.moveTo(3.5, -3.5); g.lineTo(-3.5, 3.5); } g.stroke(); g.restore();
}
export const markColor = kind => COLOR[kind];
