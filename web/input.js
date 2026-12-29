// Pointer and keyboard. Turns gestures into the commands of docs/PROTOCOL.md: collect() gives the lines
// of what is held down now and is called once for each request; moves of the view change S.cam.
import { S, $, all, on, tell, clamp, toast, num, phone, indoors } from "./state.js";
import { icon } from "./icons.js";
import { link, send, stepOnce } from "./link.js";
import { command, paints, hold, byName, byKey, togglePalette, focusSearch } from "./palette.js";
import { openPanel, panelOpen, openHelp, pause, speedKey, faster, SIDES, canGrow } from "./panels.js";
import { openTable } from "./table.js";
import { asks, puts, holds, flip } from "./ghost.js";

// id: [icon, name, key, word of `tool`, hint]
export const TOOLS = {
  brush: ["brush", "Pincel", "b", "", "Pinta o que está escolhido no painel"],
  grab: ["hand", "Pegar", "g", "", "Arrasta bichos e objetos. Um toque aciona chaves e plantas"],
  food: ["food", "Alimentar", "c", "", "Joga a comida de que os bichos dali gostam. Eles sentem o cheiro e vêm"],
  rod: ["rod", "Pescar", "a", "", "Leve o anzol até a água e espere. Clique para soltar o peixe"],
  lens: ["lens", "Lupa", "l", "", "Mostra o que há sob o ponteiro. Toque para fixar"],
  move: ["move", "Mover a vista", "h", "", "Arrasta a vista"],
  stir: ["stir", "Mexer", "m", "stir", "Mistura líquidos e pós"],
  wind: ["wind", "Vento", "v", "wind", "Arraste na direção do sopro"],
  heat: ["heat", "Aquecer", "q", "heat", "Esquenta enquanto está apertado"],
  cool: ["cool", "Esfriar", "e", "cool", "Esfria enquanto está apertado"],
  spark: ["spark", "Faísca", "f", "spark", "Dá uma descarga elétrica"],
  neutron: ["neutron", "Nêutrons", "n", "neutron", "Dispara nêutrons, que partem núcleos pesados"],
  laser: ["laser", "Laser", "r", "laser", "Um feixe de luz que atravessa vidro"],
  water: ["water", "Regar", "w", "water", "Molha o solo"],
  feed: ["feed", "Adubar", "u", "fertilize", "Põe nutrientes no solo e na água"],
  erase: ["erase", "Borracha", "x", "", "Apaga células"],
};
const EVENTS = { raio: "Raio", meteoro: "Meteoro", terremoto: "Terremoto", tornado: "Tornado", vulcao: "Vulcão", tsunami: "Tsunami", eclipse: "Eclipse", praga: "Praga" };
const EVERYWHERE = ["eclipse", "terremoto", "tsunami"];

export const pointer = { x: 0, y: 0, cx: 0, cy: 0, inside: false };     // in the page and in cells
const fingers = new Map();
let doing = null, path = [], from = null, pan = null, pinch = null, wantPick = false, armed = null, finger = false, glide = { x: 0, y: 0 };
const pressed = new Set();

const cell = (x, y) => [S.cam.x + (x - S.box.w / 2) / S.cam.z, S.cam.y + (y - S.box.h / 2) / S.cam.z];
export const limits = () => { const { w, h } = S.world; return { fit: Math.min(S.box.w / w, S.box.h / h), fill: Math.max(S.box.w / w, S.box.h / h) }; };
const NEAREST = 260;      // pixels for a cell: from there a protozoan of true size can be seen
export function keepInside() {
  const { cam, world } = S, { fit } = limits();
  cam.z = clamp(cam.z, fit * 0.98, NEAREST);
  const hw = S.box.w / 2 / cam.z, hh = S.box.h / 2 / cam.z;
  cam.x = hw * 2 >= world.w ? world.w / 2 : clamp(cam.x, hw - 40 / cam.z, world.w - hw + 40 / cam.z);
  cam.y = hh * 2 >= world.h ? world.h / 2 : clamp(cam.y, hh - 40 / cam.z, world.h - hh + 90 / cam.z);
}
export function zoom(f, x = S.box.w / 2, y = S.box.h / 2) {
  const [a, b] = cell(x, y); S.cam.z = clamp(S.cam.z * f, limits().fit * 0.98, NEAREST);
  S.cam.x = a - (x - S.box.w / 2) / S.cam.z; S.cam.y = b - (y - S.box.h / 2) / S.cam.z; keepInside(); aim();
}
export function fitWorld() { S.cam.z = limits().fit; S.cam.x = S.world.w / 2; S.cam.y = S.world.h / 2; keepInside(); aim(); }
// The first look at a world is close, so that a small fish is as long as a finger: where most animals are.
// Scenes with one main subject say here what to show: `zoom` alone is how near the usual search looks; `glow` looks
// at the top of what glows; `wide` shows all that was built, from wall to wall.
const SUBJECT = { gota: { zoom: 27 }, petri: { zoom: 36 }, sopa: { zoom: 60 }, vulcao: { glow: 5.4 }, reator: { wide: 1 }, playground: { wide: 1 }, circuito: { wide: 1 }, siderurgica: { wide: 1 }, laboratorio: { wide: 1 } };
function lookAtSubject({ glow, wide }) {
  const { w, h } = S.world, { pix } = S.frame, { cam } = S;
  if (wide) { cam.z = phone() ? limits().fill : S.box.w / w; cam.x = w / 2; cam.y = h - S.box.h / cam.z / 2; }
  if (glow) { let i = 0, n = 0, x = 0; while (i < w * h && pix[i * 4 + 3] >> 5 !== 4) i++; const y = i / w | 0; if (y >= h) return false; for (; i < Math.min(h, y + 12) * w; i++) if (pix[i * 4 + 3] >> 5 === 4) { n++; x += i % w; } cam.z = Math.max(limits().fill, phone() ? glow * 0.6 : glow); cam.x = x / n; cam.y = y + S.box.h / cam.z * 0.10; }
  keepInside(); aim(); return true;
}
export function firstLook(bedAt) {
  const subject = SUBJECT[S.scene]; if (subject && !subject.zoom && lookAtSubject(subject)) return;
  const { w, h } = S.world, z = S.cam.z = Math.max(limits().fill, subject?.zoom || (phone() ? 6 : 9.3)), W = S.box.w / z, H = S.box.h / z, m = S.frame.microbes;
  // where nothing walks, look where the microbes are
  let list = S.info.animals.length ? S.info.animals : Array.from({ length: Math.min(600, m.length / 6 | 0) }, (_, k) => [0, m[k * 6], (m[k * 6 + 2] | m[k * 6 + 3] << 8) / 32, (m[k * 6 + 4] | m[k * 6 + 5] << 8) / 64]);
  if (!S.info.animals.length) { const swim = list.filter(a => S.frame.pix[((a[3] | 0) * w + (a[2] | 0)) * 4 + 3] >> 5 === 2); if (swim.length > 5) list = swim; }      // not those inside the rock
  if (list.length < 3) {      // a built scene without life: all of it, around what was built
    const { fit, fill } = limits(); S.cam.z = Math.min(fill, fit * 1.5); let n = 0, x = 0, y = 0; for (let i = 0; i < w * h; i += 7) if (S.frame.pix[i * 4 + 3] >> 5) { n++; x += i % w; y += i / w | 0; }
    S.cam.x = n ? x / n : w / 2; S.cam.y = n ? y / n : h / 2; keepInside(); aim(); return;
  }
  // of each column: leaves well above the ground, water over the ground
  const tall = new Uint16Array(w + 1), wet = new Uint16Array(w + 1), { pix } = S.frame; for (let x = 0; x < w; x++) { const y = bedAt(x) | 0, kind = d => y - d < 0 || y - d >= h ? 0 : pix[((y - d) * w + x) * 4 + 3] >> 5; let n = 0; for (let d = 12; d < 60; d += 3) if (kind(d) === 5) n++; tall[x + 1] = tall[x] + (n > 1); wet[x + 1] = wet[x] + (kind(3) === 2); }
  let best = [w / 2, h / 2], most = -1;
  for (let x = Math.min(w, W) / 2; x <= w - Math.min(w, W) / 2 + 1; x += Math.min(12, W / 5)) for (let y = Math.min(h, H) / 2; y <= h - Math.min(h, H) / 2 + 1; y += Math.min(10, H / 5)) {
    let n = 0; const kinds = new Set();
    for (const a of list) { const dx = Math.abs(a[2] - x) / W * 2, dy = Math.abs(a[3] - y) / H * 2; if (dx < 0.92 && dy < 0.85) { n += 1 - 0.4 * dx - 0.3 * dy; kinds.add(a[1]); } }
    n = Math.min(n, S.info.animals.length ? 16 : 600) + kinds.size * 3;
    if (S.info.animals.length) { const a = Math.max(0, x - W * 0.42 | 0), b = Math.min(w, x + W * 0.42 | 0), part = v => (v[b] - v[a]) / (b - a), water = part(wet); n += 26 * Math.min(1, part(tall) / 0.35) + 12 * Math.min(1, water / 0.18, (1 - water) / 0.3); }      // trees and a shore make the better first picture
    if (n > most) { most = n; best = [x, y]; }
  }
  [S.cam.x, S.cam.y] = best;
  // in a landscape about a quarter of the window is ground, the rest is for what lives on it
  const face = levelAt(S.cam.x, W, bedAt); if (S.info.animals.length && !indoors() && face < h * 0.92) S.cam.y = Math.min(Math.max(S.cam.y, face - H * 0.24), face - H * 0.20);
  keepInside(); aim();
}
// The middle height of the ground (or bed) in a stretch of the world.
function levelAt(x0, W, bedAt) {
  const all = []; for (let x = Math.max(0, x0 - W / 2 | 0); x < Math.min(S.world.w, x0 + W / 2); x += 4) all.push(bedAt(x));
  return all.sort((a, b) => a - b)[all.length >> 1];
}
const aim = () => { [pointer.cx, pointer.cy] = cell(pointer.x, pointer.y); };

export function setTool(id) {
  if (S.tool === "rod" && id !== "rod") send("hook off");
  armed = null; S.tool = id;
  all("button[data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === id)); showKit(false); all("#events button").forEach(b => b.setAttribute("aria-pressed", false));
  hint();
  $("#size").classList.toggle("off", ["grab", "lens", "move", "rod"].includes(id));
  if (id !== "lens" && !S.pin) $("#card").hidden = true;
  $("#over").dataset.tool = id;
}
function hint() { $("#status span").textContent = armed ? `${EVENTS[armed]}: toque no lugar.` : S.tool === "brush" ? S.item ? `Toque no mundo para ${paints(S.item) ? "pintar com" : "pôr"} ${S.item.name}.${S.item.kind === "animal" && !phone() ? " Z vira para o outro lado." : ""}` : "" : TOOLS[S.tool][1] + ". " + TOOLS[S.tool][4] + "."; }
export function setSize(v) { S.size = clamp(Math.round(v), 1, 40); $("#size input").value = S.size; $("#size output").textContent = S.size; }
export const pick = () => { wantPick = true; };

// What a probe found: the item with that name goes to the brush.
export function probed(p) { if (!wantPick) return; wantPick = false; const item = p && (byKey(p.key) || byName(p.title)); if (item) { hold(item); toast(item.name + " no pincel", 1600); } else toast(p ? `${p.title}: não está no painel` : "Nada aqui", 1600); }

export function collect() {
  if (S.mode === "wild") return [];
  const lines = [], r = S.size, at = () => pointer.cx.toFixed(2) + " " + pointer.cy.toFixed(2);
  if (wantPick) lines.push("probe " + at());
  else if (S.pin) lines.push(`probe ${S.pin[0].toFixed(1)} ${S.pin[1].toFixed(1)}`);
  else if (S.tool === "lens" && pointer.inside) lines.push("probe " + at());
  if (showsGhost()) lines.push(...asks(S.item, pointer.cx, pointer.cy));
  if (S.tool === "rod" && pointer.inside && !pan && !pinch) lines.push("hook " + at());
  if (!doing || doing === "aim") return lines;
  const here = [pointer.cx, pointer.cy], [dx, dy] = [here[0] - from[0], here[1] - from[1]];
  if (doing === "food") { if (Math.hypot(dx, dy) < 7) return lines; lines.push(`feed ${3 + r} ${at()}`); }
  else if (doing === "paint" || doing === "erase") {
    const key = doing === "erase" ? "ar" : S.item.key, t = doing === "erase" || S.temp == null ? "-" : S.temp;
    path.push(here); if (path.length > 12) path = path.filter((_, k) => k % 2 === 0 || k === path.length - 1);
    let a = from; for (const b of path) { if (b === here || Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.7) { lines.push(`paint ${key} ${t} ${doing === "paint" && S.block ? 1 : 0} ${r} ${a.map(v => v.toFixed(1)).join(" ")} ${b.map(v => v.toFixed(1)).join(" ")}`); a = b; } }
    path = [];
  } else if (doing === "tool") lines.push(`tool ${TOOLS[S.tool][3]} ${r} ${at()} ${dx.toFixed(2)} ${dy.toFixed(2)}`);
  else if (doing === "drag") lines.push("drag " + at());
  else if (doing === "place") {
    const gap = S.item.kind === "microbe" ? 3 : S.item.kind === "plant" ? 9 : Math.max(12, (S.item.size || 8) * 1.2);
    if (Math.hypot(dx, dy) < gap) return lines;
    lines.push(put());
  }
  from = here;
  return lines;
}
const put = () => holds(S.item) ? puts(S.item, pointer.cx, pointer.cy) : command(S.item, pointer.cx, pointer.cy, S.size * 2);
export const showsGhost = () => S.mode !== "wild" && S.tool === "brush" && !armed && holds(S.item) && pointer.inside && !pan && !pinch;

function begin() {
  from = [pointer.cx, pointer.cy]; path = [];
  if (armed) { const e = armed; send(`event ${e} ${from[0].toFixed(1)} ${from[1].toFixed(1)}`); setTool("brush"); return; }
  if (S.tool === "lens") { S.pin = S.pin && Math.hypot(S.pin[0] - from[0], S.pin[1] - from[1]) * S.cam.z < 24 ? null : from; if (!S.pin && phone()) $("#card").hidden = true; }
  else if (S.tool === "grab") { doing = "drag"; send(`grab ${from[0].toFixed(1)} ${from[1].toFixed(1)}`); }
  else if (S.tool === "erase") doing = "erase";
  else if (S.tool === "food") { doing = "food"; send(`feed ${3 + S.size} ${from[0].toFixed(1)} ${from[1].toFixed(1)}`); }
  else if (S.tool === "rod") { if (S.info.hook?.[2]) send("hook off"); }
  else if (S.tool === "brush") { if (!S.item) return togglePalette(true); if (paints(S.item)) doing = "paint"; else if (finger && holds(S.item)) doing = "aim"; else { doing = "place"; send(put()); } }      // a finger hides the place: it aims first and puts when it leaves
  else if (S.tool !== "move") doing = "tool";
}
function end(cancel) {
  if (doing === "paint" || doing === "erase") { if (!cancel) send(...collect().filter(l => l.startsWith("paint"))); }
  if (doing === "drag") send("drop");
  if (doing === "aim" && !cancel) send(put());
  doing = null; path = [];
}

// The tools at hand are in the dock; all of them, and the great events, open over it.
const QUICK = ["brush", "grab", "food", "rod", "lens", "erase"];
function showKit(open) {
  const b = $("#quick [data-kit]"), far = armed || !QUICK.includes(S.tool); $("#kit").hidden = !open; if (!b) return;
  b.setAttribute("aria-expanded", open); b.setAttribute("aria-pressed", far); b.innerHTML = icon(armed ? "storm" : far ? TOOLS[S.tool][0] : "more") + `<span>${armed ? EVENTS[armed] : far ? TOOLS[S.tool][1] : "Mais"}</span>`;
}
export function buildInput() {
  $("#quick").innerHTML = QUICK.map(id => { const [i, name, key, , about] = TOOLS[id]; return `<button data-tool="${id}" title="${about} (${key.toUpperCase()})" aria-pressed="false">${icon(i)}<span>${name.split(" ")[0]}</span></button>`; }).join("") + `<button data-kit aria-controls="kit" aria-expanded="false" title="Todas as ferramentas e os acontecimentos"></button>`;
  $("#quick").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.tool) setTool(b.dataset.tool); else showKit($("#kit").hidden); };
  addEventListener("pointerdown", e => { if (!e.target.closest?.("#kit, #dock")) showKit(false); }, true);
  $("#tools").innerHTML = Object.entries(TOOLS).map(([id, [i, name, key, , about]]) => `<button data-tool="${id}" title="${about} (${key.toUpperCase()})" aria-pressed="false">${icon(i)}<span>${name}</span></button>`).join("");
  $("#tools").onclick = e => { const b = e.target.closest("button"); if (b) setTool(b.dataset.tool); };
  $("#events").innerHTML = Object.entries(EVENTS).map(([k, n]) => `<button data-event="${k}" aria-pressed="false"><span>${n}</span></button>`).join("");
  $("#events").onclick = e => {
    const k = e.target.closest("button")?.dataset.event; if (!k) return; setTool("brush");
    if (EVERYWHERE.includes(k)) { send(`event ${k} ${S.cam.x.toFixed(1)} ${S.cam.y.toFixed(1)}`); return; }
    armed = k; $(`#events [data-event=${k}]`).setAttribute("aria-pressed", true); showKit(false); hint();
  };
  $("#size input").oninput = e => setSize(+e.target.value);
  on("tool", setTool); setSize(S.size); setTool("brush");

  const c = $("#over");
  c.addEventListener("contextmenu", e => e.preventDefault());
  c.addEventListener("pointerdown", e => {
    if (S.mode === "wild") return; c.focus({ preventScroll: true });
    try { c.setPointerCapture(e.pointerId); } catch { }
    fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1 || e.pointerType === "mouse") { pointer.x = e.clientX; pointer.y = e.clientY; } pointer.inside = true; finger = e.pointerType === "touch"; aim(); glide = { x: 0, y: 0 };
    if (e.pointerType === "touch" && fingers.size === 2) { end(true); pan = null; pinch = spread(); return; }
    if (e.button === 1 || e.button === 2 || S.tool === "move" && !armed) { pan = { x: e.clientX, y: e.clientY, moved: 0, button: e.button }; c.classList.add("panning"); e.preventDefault(); return; }
    if (e.button === 0 && fingers.size === 1) begin();
  });
  c.addEventListener("pointermove", e => {
    if (S.mode === "wild") return;
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && fingers.size >= 2) { const now = spread(); shift(now.x - pinch.x, now.y - pinch.y); zoom(now.d / pinch.d, now.x, now.y); pinch = now; return; }
    if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; pan.moved += Math.abs(dx) + Math.abs(dy); if (pan.moved > 4 || pan.button === 0) { shift(dx, dy); glide = { x: dx, y: dy }; } pan.x = e.clientX; pan.y = e.clientY; }
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; aim();
    if (doing === "paint" || doing === "erase") for (const p of e.getCoalescedEvents?.() || []) path.push(cell(p.clientX, p.clientY));
  });
  const up = e => {
    if (S.mode === "wild") return;
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) pinch = null; return; }
    if (pan) { if (pan.moved <= 4 && pan.button === 2 && e.type === "pointerup") pick(); pan = null; c.classList.remove("panning"); return; }
    if (doing === "drag" && Math.hypot(pointer.cx - from0[0], pointer.cy - from0[1]) * S.cam.z < 6 && e.type === "pointerup") send(`click ${pointer.cx.toFixed(1)} ${pointer.cy.toFixed(1)}`);
    end(e.type !== "pointerup"); if (e.pointerType === "touch") pointer.inside = false;
  };
  let from0 = [0, 0]; c.addEventListener("pointerdown", () => { from0 = [pointer.cx, pointer.cy]; });
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("pointerleave", () => { if (!doing) pointer.inside = false; });
  c.addEventListener("wheel", e => { e.preventDefault(); if (S.mode === "wild") return; if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY); else shift(-e.deltaX, 0); }, { passive: false });

  addEventListener("keydown", e => {
    if ($("#sheet").open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.mode !== "create") return;
    const typing = e.target.matches?.("input:not([type=range]):not([type=checkbox]):not([type=radio]), select"), k = e.key.toLowerCase();
    if (e.key === "Escape") { if (!$("#kit").hidden) { showKit(false); return; } if (S.pin) { S.pin = null; $("#card").hidden = true; } else if (panelOpen()) openPanel(panelOpen()); else setTool("brush"); return; }
    if (typing) return;
    if (k.startsWith("arrow")) { if (e.target.matches?.("input")) return; pressed.add(k); e.preventDefault(); return; }
    const button = e.target.matches?.("button, input");
    if (k === " ") { if (button) return; pause(); e.preventDefault(); return; }
    const tool = Object.keys(TOOLS).find(t => TOOLS[t][2] === k);
    if (tool) setTool(tool);
    else if (k === "s") { pause(true); stepOnce(); }
    else if (k >= "1" && k <= "8") speedKey(+k);
    else if (k === "+" || k === "=" || k === ".") faster(1); else if (k === "-" || k === ",") faster(-1); else if (k === "pageup") { e.preventDefault(); zoom(1.3); } else if (k === "pagedown") { e.preventDefault(); zoom(1 / 1.3); } else if (k === "0") fitWorld();
    else if (k === "z") flip(); else if (k === "[") setSize(S.size - (S.size > 10 ? 3 : 1)); else if (k === "]") setSize(S.size + (S.size >= 10 ? 3 : 1));
    else if (k === "/") { e.preventDefault(); focusSearch(); } else if (k === "p") togglePalette(); else if (k === "t") openTable(); else if (k === "i") pick(); else if (k === "?") openHelp();
  });
  addEventListener("keyup", e => pressed.delete(e.key.toLowerCase())); addEventListener("blur", () => { pressed.clear(); end(true); fingers.clear(); pan = pinch = null; });
}
function spread() { const [a, b] = [...fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; }
function shift(dx, dy) { S.cam.x -= dx / S.cam.z; S.cam.y -= dy / S.cam.z; keepInside(); aim(); }

// The round "+" at each side of the world, where its edge is in view or the pointer is near it.
export function placeEdges() {
  const { w, h } = S.world, { cam, box } = S, X = x => (x - cam.x) * cam.z + box.w / 2, Y = y => (y - cam.y) * cam.z + box.h / 2, l = X(0), r = X(w), t = Y(0), b = Y(h), midX = (Math.max(l, 0) + Math.min(r, box.w)) / 2, midY = (Math.max(t, 0) + Math.min(b, box.h)) / 2;
  const at = { left: [l, midY, l > -70], right: [r, midY, r < box.w + 70], up: [midX, t, t > -70], down: [midX, b, b < box.h + 70] };
  for (const [side] of SIDES) {
    const e = $(`#edges [data-grow=${side}]`), [x, y, seen] = at[side], px = clamp(x, 30, box.w - 30), py = clamp(y, 30, box.h - 92); e.hidden = !canGrow(side) || !seen && !(S.grew?.[0] === side && performance.now() - S.grew[1] < 6000);      // the one just used stays for more
    if (e.hidden) continue;
    e.style.transform = `translate(${px - 22 | 0}px,${py - 22 | 0}px)`; e.classList.toggle("near", pointer.inside && Math.hypot(pointer.x - px, pointer.y - py) < 150);
  }
}

// Called for every picture: keys held down and the last push of a pan go on for a while.
export function moveView(ms) {
  const v = ms * 0.7; let x = 0, y = 0;
  if (pressed.has("arrowleft")) x += v; if (pressed.has("arrowright")) x -= v; if (pressed.has("arrowup")) y += v; if (pressed.has("arrowdown")) y -= v;
  if (x || y) shift(x, y);
  else if (!pan && !pinch && Math.abs(glide.x) + Math.abs(glide.y) > 0.4) { shift(glide.x, glide.y); glide.x *= 0.9; glide.y *= 0.9; }
}
