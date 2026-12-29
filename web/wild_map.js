// The map of what was explored: one point for 2 x 2 cells of the endless world, in sheets of 512 x 512 points.
// Seen places are taken from the pictures of the engine, so it needs nothing else from it; wild_chart.js paints them.
// Places are world.marks: [kind, x, y, name, guide]; those of a person's own have one of the kinds in OWN.
import { S, $, clamp } from "./state.js";
import { mk } from "./paint.js";
import { chart, SOLID, SKY, CAVE, WATER, PLANT } from "./wild_chart.js";

const SIDE = 512, CELL = 2, SPAN = SIDE * CELL; let sheets = new Map(), touched = false, stamp = 0, view = { x: 0, y: 0, z: 5 }, row = 0;
// A sheet with nobody near is only its small picture `png`; it is laid out again when a person or the open map comes to
// it. So the memory, and the work of a save, do not grow with the world: only what has changed is packed again.
const REST = 20000, blank = s => { s.c = mk(SIDE, SIDE); s.g = s.c.getContext("2d", { willReadFrequently: true }); s.g.imageSmoothingEnabled = false; };
const sheet = (i, j) => { const k = i + "," + j; let s = sheets.get(k); if (!s) { s = { i, j, png: null, dirty: false }; blank(s); sheets.set(k, s); } s.used = performance.now(); if (!s.c) wake(s); return s; };
function wake(s) {
  if (s.waking) return; s.waking = true;
  createImageBitmap(s.png).then(p => { blank(s); s.g.drawImage(p, 0, 0, SIDE, SIDE); if (p.width < SIDE) sorted(s.g); p.close(); }).catch(() => blank(s))      // a broken sheet is explored again
    .then(() => { s.waking = false; stamp++; if (canvas?.clientWidth) drawMap(); });
}
export const clearMap = () => { sheets = new Map(); touched = false; stamp++; };
export async function mapBlob() {
  if (!touched) return null; touched = false; const all = [...sheets.values()];
  for (const s of all) if (s.dirty && s.c) { s.dirty = false; s.png = await new Promise(ok => s.c.toBlob(ok, "image/png")) || s.png; }
  const now = performance.now(); for (const s of all) if (s.c && s.png && !s.dirty && now - s.used > REST) { s.c.width = 0; s.c = s.g = null; }
  return all.filter(s => s.png).map(({ i, j, png }) => ({ i, j, png }));
}
export async function readMap(list) { clearMap(); for (const { i, j, png } of list || []) if (png) sheets.set(i + "," + j, { i, j, png, c: null, dirty: false, used: 0 }); }
// Sheets of older worlds had no sorts: the sky and the caves are known by their colours.
function sorted(g) { const im = g.getImageData(0, 0, SIDE, SIDE), d = im.data; for (let o = 0; o < d.length; o += 4) { if (d[o + 3] < 9) continue; const r = d[o], v = d[o + 1], b = d[o + 2]; if (r === 40 && v === 33 && b === 34) d[o + 3] = CAVE; else if (r >= 87 && r <= 149 && Math.abs(v - 150 - (r - 88) / 2) < 2 && Math.abs(b - 190 - (r - 88) / 6) < 2) d[o + 3] = SKY; } g.putImageData(im, 0, 0); }

// A band of the view at each call, so that no picture of the page pays for all.
export function explore(f, wild, hollow) {
  const { cam, box } = S, w0 = box.w / cam.z / 2 + 6, h0 = box.h / cam.z / 2 + 6, { ox, oy } = wild, x0 = Math.max(4, cam.x - w0) >> 1, x1 = Math.min(f.w - 4, cam.x + w0) >> 1, y0 = Math.max(4, cam.y - h0) >> 1, y1 = Math.min(f.h - 4, cam.y + h0) >> 1; if (x1 <= x0) return;
  if (row < y0 || row >= y1) row = y0; const ax = ox >> 1, ay = oy >> 1, most = o => Math.max(f.light[o], f.light[o + 1], f.light[o + 2], f.light[o + 3]);
  for (let q = 0; q < 14 && row < y1; q++, row++) {
    const Y = row + ay, j = Math.floor(Y / SIDE), v = Y - j * SIDE; let from = x0; while (from < x1) {
      const X = from + ax, i = Math.floor(X / SIDE), u = X - i * SIDE, n = Math.min(x1 - from, SIDE - u), s = sheet(i, j); if (!s.c) { from += n; continue; } s.dirty = true; const im = s.g.getImageData(u, v, n, 1), d = im.data;
      for (let k = 0; k < n; k++) {
        const cx = from + k, l = ((row >> 1) * f.cw + (cx >> 1)) * 4, up = Math.max(0, l - f.cw * 24), side = Math.max(0, l - f.cw * 12 + (cx & 2 ? 12 : -12)); if (Math.max(most(l), most(up), most(side)) < 14 && Math.hypot(cx * 2 - wild.me.x, row * 2 - wild.me.y + 6) >= 22) continue;
        let r = 0, g = 0, b = 0, firm = 0, wet = 0, leaf = 0; for (let e = 0; e < 4; e++) { const o = ((row * 2 + (e >> 1)) * f.w + cx * 2 + (e & 1)) * 4, c = f.pix[o + 3] >> 5; if (!c || c === 3) continue; r += f.pix[o]; g += f.pix[o + 1]; b += f.pix[o + 2]; if (c === 2) wet++; else if (c === 5) leaf++; else firm++; }
        const o = k * 4, all = firm + wet + leaf; if (all > 1) { d[o] = r / all; d[o + 1] = g / all; d[o + 2] = b / all; d[o + 3] = firm >= wet && firm >= leaf ? SOLID : wet >= leaf ? WATER : PLANT; } else { d[o] = d[o + 1] = d[o + 2] = 90; d[o + 3] = hollow(cx * 2 + 1, row * 2 + 1) || wild.layer > 2 ? CAVE : SKY; }
      }
      s.g.putImageData(im, u, v); from += n;
    }
  }
  touched = true; fresh = true;
}

// ---- places ----

export const OWN = { flag: ["Bandeira", "#ff9d5c"], mine: ["Mina", "#d5dde2"], tree: ["Mata", "#8fd07a"], drop: ["Água", "#74c8f5"], danger: ["Perigo", "#ff6b5e"], star: ["Especial", "#ffd866"] };
const NAMES = { bed: "Cama", start: "Início", chest: "Baú", death: "Onde você morreu", boss: "Chefe", me: "Você" };
const COLOR = { me: "#ff7a59", bed: "#8fd3ff", chest: "#ffd166", death: "#e8eef0", boss: "#ff5a5a", start: "#86cf7c", ...Object.fromEntries(Object.entries(OWN).map(([k, v]) => [k, v[1]])) };
const SIGN = {
  bed: "M-5-3V4M-5 1.5H5V4M-2-.5H4", chest: "M-5-3.5H5V4H-5ZM-5 0H5M0-1V1.5", start: "M-5 0 0-5 5 0M-3.500-1V4H3.500V-1", flag: "M-3 5V-5L4-2.500-3 0", mine: "M-4.500 4.500 2.500-2.500M-2.500-4.500Q3-4 4.500 2.500", tree: "M0 5V2M-4 2 0-5 4 2Z", drop: "M0-5C2-2 3.500 0 3.500 1.500A3.500 3.500 0 0 1-3.500 1.500C-3.500 0-2-2 0-5Z", danger: "M0-5 5 4H-5ZM0-1.500V1M0 2.500V2.600", star: "M0-5 1.500-1.500 5-1.200 2.300 1.100 3.100 4.700 0 2.800-3.100 4.700-2.300 1.100-5-1.200-1.500-1.500Z",
};
export const markColor = kind => COLOR[kind];
export const signOf = kind => `<svg class="sg" viewBox="-7 -7 14 14" style="--c:${COLOR[kind] || "#fff"}" aria-hidden="true"><path d="${SIGN[kind] || "M-3.500-3.500 3.500 3.500M3.500-3.500-3.500 3.500"}"/></svg>`;
const paths = new Map(), pathOf = k => { let p = paths.get(k); if (!p) paths.set(k, p = new Path2D(SIGN[k] || "M-3.500-3.500 3.500 3.500M3.500-3.500-3.500 3.500")); return p; };
export function mark(g, kind, x, y, s = 1, lit = false) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = "round";
  if (kind === "me") { g.fillStyle = "rgba(255,122,89,.3)"; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = COLOR.me; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.stroke(); g.restore(); return; }
  g.fillStyle = "rgba(20,14,9,.92)"; g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 5; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = lit ? "#fff" : COLOR[kind] || "#fff"; g.lineWidth = lit ? 2.4 : 1.7; g.stroke(); g.strokeStyle = COLOR[kind] || "#fff"; g.lineWidth = 1.6; g.stroke(pathOf(kind)); g.restore();
}

// ---- the open map ----

const shown = { chest: true, own: true, grid: false, ...JSON.parse(localStorage.getItem("lychee-map") || "{}") };
let box = null, canvas = null, act = null, drag = null, fresh = false, drawnAt = 0, chosen = null, placing = false, over = null;
const nameOf = m => m.name || OWN[m.kind]?.[0] || NAMES[m.kind] || "", visible = m => m.kind === "chest" ? shown.chest : OWN[m.kind] ? shown.own : true;
const toView = m => { const W = canvas.clientWidth, H = canvas.clientHeight; return [(m.x / 4 - view.x) * view.z + W / 2, (m.y / 4 - view.y) * view.z + H / 2]; }, toWorld = (px, py) => { const r = canvas.getBoundingClientRect(); return [Math.round(((px - r.left - r.width / 2) / view.z + view.x) * 4), Math.round(((py - r.top - r.height / 2) / view.z + view.y) * 4)]; };
const hitAt = (px, py) => { const r = canvas.getBoundingClientRect(); let best = null, near = 20; for (const m of act.marks()) { if (m.kind === "me" || !visible(m)) continue; const [a, b] = toView(m), d = Math.hypot(a - px + r.left, b - py + r.top); if (d < near) { near = d; best = m; } } return best; };
// x and y in blocks from where the world began, as one says them.
const placeOf = (x, y) => { const a = Math.round(x / 4), b = Math.round(y / 4); return `${a === 0 ? "Início" : Math.abs(a) + (a > 0 ? " a leste" : " a oeste")}, ${b > 0 ? b + " abaixo" : -b + " acima"}`; };
const farOf = m => { const p = act.where(), dx = (m.x - p.x) / 4, dy = (m.y - p.y) / 4, d = Math.round(Math.hypot(dx, dy)); return d < 6 ? "aqui" : `${d} ${["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"][Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8]}`; };

export const ATLAS = `<canvas aria-label="Mapa do que foi explorado"></canvas><p class="spot" aria-hidden="true"></p>
  <div class="tools"><button data-map="in" aria-label="Aproximar">+</button><button data-map="out" aria-label="Afastar">−</button><button data-map="me" aria-label="Centrar em você"><svg viewBox="-12 -12 24 24"><circle r="6"/><path d="M0-10V-6M0 10V6M-10 0H-6M10 0H6"/></svg></button><button data-map="put" aria-pressed="false" aria-label="Marcar um lugar">${signOf("flag")}</button></div>
  <aside class="spots"><div class="chosen" hidden></div><ul></ul><div class="shows"><label><input type="checkbox" data-show="own">Marcadores</label><label><input type="checkbox" data-show="chest">Baús</label><label><input type="checkbox" data-show="grid">Grade</label></div></aside>`;
export function buildMap(root, theMarks, where, places) {
  act = { marks: theMarks, where, places }; box = $(".atlas", root); canvas = $("canvas", box); const fingers = new Map(); let pinch = 0, moved = 0, long = 0;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; pinch = 0; moved = 0; clearTimeout(long); if (e.pointerType !== "mouse" && fingers.size === 1) long = setTimeout(() => { if (moved < 8) { moved = 99; put(...toWorld(...drag)); navigator.vibrate?.(12); } }, 480); };
  canvas.onpointermove = e => { over = [e.clientX, e.clientY]; spot(); if (!fingers.has(e.pointerId)) { canvas.style.cursor = placing ? "crosshair" : hitAt(e.clientX, e.clientY) ? "pointer" : ""; return; } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { moved = 99; const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomMap(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return; } const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.hypot(dx, dy); if (moved < 5) return; view.x -= dx / view.z; view.y -= dy / view.z; drag = [e.clientX, e.clientY]; drawMap(); };
  canvas.onpointerup = canvas.onpointercancel = e => { clearTimeout(long); fingers.delete(e.pointerId); const left = [...fingers.values()][0]; if (left) drag = left; pinch = 0; if (e.type === "pointerup" && moved < 5 && e.button === 0) { if (placing) put(...toWorld(e.clientX, e.clientY)); else choose(hitAt(e.clientX, e.clientY)); } };
  canvas.oncontextmenu = e => { e.preventDefault(); if (moved < 5) { const m = hitAt(e.clientX, e.clientY); if (m) choose(m); else put(...toWorld(e.clientX, e.clientY)); } };
  canvas.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); zoomMap(Math.exp(-clamp(e.deltaY, -200, 200) * 0.0022), e.clientX, e.clientY); }, { passive: false });
  for (const i of box.querySelectorAll("[data-show]")) { i.checked = shown[i.dataset.show]; i.onchange = () => { shown[i.dataset.show] = i.checked; localStorage.setItem("lychee-map", JSON.stringify(shown)); drawMap(); list(); }; }
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-map], [data-place], [data-sign]"); if (!b) return; const k = b.dataset.map; if (b.dataset.place) { const m = rows[+b.dataset.place]; if (m) { view.x = m.x / 4; view.y = m.y / 4; choose(m); } } else if (b.dataset.sign) { if (chosen) { chosen.own[0] = b.dataset.sign; again(); } }
    else if (k === "in" || k === "out") zoomMap(k === "in" ? 1.5 : 1 / 1.5); else if (k === "me") { const p = act.where(); view.x = p.x / 4; view.y = p.y / 4; drawMap(); } else if (k === "put") aimAt(!placing); else if (k === "guide" && chosen) { chosen.own[4] = chosen.own[4] ? 0 : 1; again(); } else if (k === "drop" && chosen) { const all = act.places(), n = all.indexOf(chosen.own); if (n >= 0) all.splice(n, 1); choose(null); } else if (k === "done") choose(null);
  });
  box.addEventListener("input", e => { if (e.target.matches(".chosen input") && chosen) { chosen.own[3] = e.target.value.slice(0, 28); drawMap(); list(); } }); box.addEventListener("keydown", e => { if (e.target.matches("input:not([type=checkbox])")) { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") choose(null); } });
}
const aimAt = on => { placing = on; $("[data-map=put]", box).setAttribute("aria-pressed", on); canvas.style.cursor = on ? "crosshair" : ""; };
function put(x, y) { const all = act.places(), own = ["flag", x, y, "", 0]; all.push(own); aimAt(false); choose(act.marks().find(m => m.own === own)); const i = $(".chosen input", box); if (i && matchMedia("(pointer: fine)").matches) i.focus(); }
const again = () => choose(act.marks().find(m => m.own === chosen.own));
function choose(m) {
  chosen = m || null; const c = $(".chosen", box); c.hidden = !chosen; if (chosen) {
    const own = chosen.own; c.innerHTML = own ? `<div class="name">${OWN[chosen.kind] ? "" : signOf(chosen.kind)}<input maxlength="28" aria-label="Nome do lugar" placeholder="${nameOf({ kind: chosen.kind })}"><button data-map="done" aria-label="Pronto">✓</button></div>${OWN[chosen.kind] ? `<div class="signs" role="group" aria-label="Símbolo">${Object.keys(OWN).map(k => `<button data-sign="${k}" aria-label="${OWN[k][0]}" aria-pressed="${k === chosen.kind}">${signOf(k)}</button>`).join("")}</div>` : ""}<p>${placeOf(chosen.x, chosen.y)}</p><div class="does"><button data-map="guide" aria-pressed="${!!chosen.guide}">${chosen.guide ? "Guiando" : "Guiar até lá"}</button><button data-map="drop">Apagar</button></div>` : `<div class="name">${signOf(chosen.kind)}<b>${nameOf(chosen)}</b><button data-map="done" aria-label="Fechar">✓</button></div><p>${placeOf(chosen.x, chosen.y)}</p>`;
    const i = $("input", c); if (i) i.value = own[3] || "";
  }
  drawMap(); list();
}
let rows = [];
function list() {
  const p = act.where(), ul = $("ul", box); rows = act.marks().filter(m => m.kind !== "me" && visible(m)).sort((a, b) => !!OWN[b.kind] - !!OWN[a.kind] || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 60); ul.replaceChildren(...rows.map((m, n) => { const li = document.createElement("li"), b = document.createElement("button"); b.dataset.place = n; b.innerHTML = signOf(m.kind) + "<span></span><i></i>"; $("span", b).textContent = nameOf(m); $("i", b).textContent = farOf(m); if (chosen && chosen.x === m.x && chosen.y === m.y && chosen.kind === m.kind) b.setAttribute("aria-current", "true"); if (m.guide) b.classList.add("led"); li.append(b); return li; }));
}
function spot() { if (over) $(".spot", box).textContent = placeOf(...toWorld(...over)); }
export function zoomMap(f, x, y) { const r = canvas.getBoundingClientRect(), dx = (x ?? r.left + r.width / 2) - r.left - r.width / 2, dy = (y ?? r.top + r.height / 2) - r.top - r.height / 2, z = clamp(view.z * f, 0.9, 22); view.x += dx / view.z - dx / z; view.y += dy / view.z - dy / z; view.z = z; drawMap(); }
export const panMap = (dx, dy) => { view.x += dx / view.z; view.y += dy / view.z; drawMap(); };
export function openMap(x, y) { view.x = x / 4; view.y = y / 4; chosen = null; aimAt(false); $(".chosen", box).hidden = true; if (fresh) { stamp++; fresh = false; } drawMap(); list(); }
export function drawMap() { if (fresh && performance.now() - drawnAt > 1500) { stamp++; fresh = false; drawnAt = performance.now(); } paintMap(canvas, view, true); }
// The same map, small, around one place.
export const miniMap = (c, x, y) => { if (fresh) { stamp++; fresh = false; } paintMap(c, { x: x / 4, y: y / 4, z: 4 }, false); };
function paintMap(canvas, view, open) {
  const r = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight, W = Math.round(w * r), H = Math.round(h * r), g = canvas.getContext("2d"), { x, y, z } = view; if (!W || !H) return; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } g.setTransform(1, 0, 0, 1, 0, 0);
  const near = []; for (const s of [...sheets.values()]) { const a = (s.i * SPAN / 4 - x) * z + w / 2, b = (s.j * SPAN / 4 - y) * z + h / 2, d = SPAN / 4 * z; if (a < w + 60 && b < h + 60 && a + d > -60 && b + d > -60 && sheet(s.i, s.j).c) near.push(s); }
  if (!chart(g, W, H, { x: x * 2, y: y * 2, per: 2 / z / r, grid: open && shown.grid }, near, SIDE, stamp)) { g.fillStyle = "#0b0d0f"; g.fillRect(0, 0, W, H); g.setTransform(r, 0, 0, r, 0, 0); for (const s of near) { const a = (s.i * SPAN / 4 - x) * z + w / 2, b = (s.j * SPAN / 4 - y) * z + h / 2, d = SIDE * z / 2; if (a < w && b < h && a + d > 0 && b + d > 0) g.drawImage(s.c, a, b, d, d); } }
  g.setTransform(r, 0, 0, r, 0, 0); const all = act.marks().filter(visible); if (open) { g.font = '600 13px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'; g.textAlign = "center"; g.lineJoin = "round"; }
  for (const m of all) { const a = (m.x / 4 - x) * z + w / 2, b = (m.y / 4 - y) * z + h / 2; if (a < -20 || b < -20 || a > w + 20 || b > h + 20) continue; const lit = open && chosen && chosen.x === m.x && chosen.y === m.y && chosen.kind === m.kind; mark(g, m.kind, a, b, open ? 1.15 : 1, lit); if (open && (m.name || lit)) { g.strokeStyle = "rgba(12,9,6,.85)"; g.lineWidth = 4; g.strokeText(nameOf(m), a, b + 27); g.fillStyle = "#fbf3e2"; g.fillText(nameOf(m), a, b + 27); } }
}
