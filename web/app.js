// Starts the page and runs its loop: each picture moves the view, asks the engine for the next steps
// and draws the cells (gl.js) and what moves over them (overlay.js). Also the map, the card of the
// lens, the photo and the messages of failure. ?mock uses mock.js, ?scene=KEY opens a landscape,
// WebGPU (../red/stage.js) draws where the browser has it, ?gl keeps to WebGL2.
import { S, $, on, esc, formula, num, clamp, toast, phone, indoors } from "./state.js";
import { link, start, send, tick } from "./link.js";
import { makeRenderer } from "./gl.js";
import { makeOverlay } from "./overlay.js";
import { makePlants } from "./plants.js";
import { learn, setOwners, slideOwners } from "./species.js";
import { buildPalette, hold, find, paints } from "./palette.js";
import { buildPanels, openScene, newFrame, saved, useMap, pause, reach } from "./panels.js";
import { buildInput, pointer, moveView, keepInside, firstLook, limits, probed, setTool, collect, placeEdges, showsGhost } from "./input.js";
import { heard } from "./ghost.js";
import { buildMenu, openMenu, leaveMenu, enter, menuPad, quietView, settings } from "./menu.js";
import { blast } from "./ambient.js";
import { wildFrame, wildLines, wildView, wildPad, wildSaved, useWorld, wildSlide, wildInfo, wildLand, rescue, rescued } from "./wild.js";

let cells = $("#cells");
const query = new URLSearchParams(location.search), over = $("#over"), map = $("#map canvas");
let renderer, overlay, pictures = 0, counted = 0, fps = 60, clock = 0, fresh = true, frames = 0, last = 0, follow = null, failed = false, cost = 0, ground = null;      // ground: the natural line of the endless world, as it came last

function fail(title, text) {
  if (failed) return; failed = true;
  const box = $("#loading"); box.hidden = false; box.className = "failed";
  box.innerHTML = `<h2>${esc(title)}</h2><p>O mundo parou aqui. Recarregar a página abre outro.</p><pre>${esc(text)}</pre><button>Recarregar</button>`;
  $("button", box).onclick = () => location.reload();
}

// A canvas keeps the kind of its first context, so another way to draw needs a new one in its place.
async function plainRenderer() {
  const c = cells.cloneNode(); cells.replaceWith(c); cells = c;
  c.addEventListener("webglcontextlost", e => { e.preventDefault(); fail("A placa de vídeo reiniciou", "O contexto gráfico foi perdido."); });
  try { const r = await makeRenderer(c); if (r) return r; fail("Este navegador não tem WebGL2", "Atualize o navegador ou ligue a aceleração gráfica nas configurações."); }
  catch (e) { console.error(e); fail("O desenho do mundo falhou", String(e.message || e)); }
  return null;
}
const wet = c => renderer.setWater(c.materials.find(m => m.key === "agua").color);
// WebGPU stopped while the world runs: the world goes on in its worker, and WebGL2 draws it from here on.
async function gpuFailed(text) {
  console.warn("WebGL2 draws from now on. " + text); const r = await plainRenderer(); if (!r) return;
  r.grade = renderer.grade; renderer = r; if (window.lychee) window.lychee.renderer = r;
  if (S.catalog) wet(S.catalog); if (S.info?.wild && ground) renderer.setGround(ground); if (S.frame) renderer.upload(dress(S.frame));
}
if (navigator.gpu && !query.has("gl")) try { renderer = await import("./stage.js").then(m => m.makeStage(cells, gpuFailed)); } catch (e) { console.warn("WebGPU did not begin:", e); }
renderer ||= await plainRenderer();
const plants = makePlants(); let heavy = 0, light_ = 0, tries = 8, mean = 16.7, risen = false;
const low = document.createElement("canvas"); overlay = makeOverlay(over, plants, () => cells, low); S.paintBodies = overlay.paintBodies;

const dress = f => { setOwners(f.owners, f.w, f.h); plants.ambient.indoor = indoors(); const pix = plants.strip(f, S.view === "normal"); return { ...f, pix, surface: plants.surface, trunks: plants.trunks, ambient: plants.ambient }; };
const ratio = () => Math.min(2, devicePixelRatio || 1);
function resize() {
  const r = ratio(), { w: W, h: H } = S.box = { w: $("#world").clientWidth, h: $("#world").clientHeight };
  over.width = Math.round(W * r); over.height = Math.round(H * r);
  cells.width = Math.round(W * r); cells.height = Math.round(H * r);
  if (S.world.w) keepInside();
  if (S.frame && renderer && !failed) paint(performance.now());      // a new size clears both pictures
}
new ResizeObserver(resize).observe($("#world"));

// ---- from the engine ----

link.oncatalog = c => {
  for (const list of [c.wild?.items, c.wild?.foes]) for (const o of list || []) if (typeof o.tint === "number") o.tint = "#" + (o.tint & 0xffffff).toString(16).padStart(6, "0");
  S.catalog = c; learn(c); overlay.setCatalog(c); plants.ambient.learn(c); wet(c);
  buildPalette(c); buildPanels(); buildInput(); buildMenu();
  hold(find("matter", "agua") || find("matter", c.materials[0]?.key));
  const wanted = query.get("scene"), scene = c.scenes.find(s => s.key === wanted) || c.scenes.find(s => s.key === "paredao") || c.scenes[0];
  openScene(wanted ? scene.key : "floresta");
  if (wanted) enter("create"); else { openMenu(); rescued().then(ok => { if (ok) leaveMenu(); }); }
};
// The window of the endless world has slid: whatever is kept in window cells moves, before the new picture is read.
function slideAll(dx, dy) {
  S.cam.x += dx; S.cam.y += dy; pointer.cx += dx; pointer.cy += dy; if (S.pin) S.pin = [S.pin[0] + dx, S.pin[1] + dy];
  slideOwners(dx, dy); renderer.slide(dx, dy); if (plants.slide) plants.slide(dx, dy); else for (const p of [plants.ambient, plants.contacts]) p.slide(dx, dy); overlay.slide(dx, dy); wildSlide(dx, dy); for (const b of renderer.booms) { b.x += dx; b.y += dy; }
}
let worn = [], hold_ = [0, 0], till = 0;      // hold_: pictures until a big explosion makes time stand still, and for how many ms
link.onframe = (f, now) => {
  const size = f.w !== S.world.w || f.h !== S.world.h;
  if (S.frame) worn.push(S.frame);
  S.world = { w: f.w, h: f.h }; S.info = f.info; S.frame = f;
  const slid = f.info.wild?.slid; if (slid && (slid[0] || slid[1])) slideAll(...slid); if (f.info.wild) renderer.setOrigin(f.info.wild.ox, f.info.wild.oy); if (f.info.wild?.land) renderer.setGround(ground = f.info.wild.land);
  renderer.upload(dress(f));
  // below 1x the whole picture runs on a slower clock, so that what moves glides from tick to tick
  if (f.steps || fresh || size || link.paused || link.speed >= 1) overlay.push(f, clock);
  const g = f.info.grown;
  if (g && !fresh) { S.cam.x += g[0]; S.cam.y += g[1]; if (S.pin) S.pin = [S.pin[0] + g[0], S.pin[1] + g[1]]; keepInside(); shapeMap(); }
  else if (size || fresh) { fresh = false; firstLook(renderer.bedAt); follow = null; $("#loading").hidden = true; if (size) shapeMap(); }
  newFrame(f.info); for (let k = 0; k < (f.info.booms?.length || 0); k += 3) { const [x, y, power] = f.info.booms.slice(k, k + 3); renderer.boom(x, y, power, clock / 1000); blast(x, clock / 1000, power); if (power > 14 && !still_.matches && settings.shake && Math.hypot(x - S.cam.x, y - S.cam.y) * S.cam.z < S.box.w) hold_ = [2, Math.min(80, 34 + power)]; }
  if (f.info.probe) { card(f.info.probe); } S.memory = f.info.probe?.marks && (S.tool === "lens" || S.pin) ? f.info.probe : null;
  probed(f.info.probe); heard(f.info, overlay.paintBodies);
  wildFrame(f, now);
  if (S.mode !== "wild" && frames++ % 20 === 0) drawMap();
  // Buffers that nobody looks at any more go back to the engine, which fills them again: no garbage.
  worn = worn.filter(o => { if (o === overlay.shown || o === plants.reading) return true; link.back(o); return false; });
};
link.onsave = text => { if (!wildSaved(text)) saved(text); };
link.collect = () => [...collect(), ...wildLines()];
useWorld({ overlay, get renderer() { return renderer; }, plants, clock: () => clock, picture(size) { paint(performance.now()); const c = document.createElement("canvas"), r = over.width / S.box.w, w = Math.min(S.box.w, S.box.h * 1.7) * r, h = w / 1.7; c.width = size; c.height = size / 1.7; c.getContext("2d").drawImage(cells, (cells.width - w) / 2, (cells.height - h) / 2, w, h, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.8); } });
link.onerror = text => { console.error(text); if (rescue()) return; pause(true); fail("O motor parou", text); };
on("scene", () => { fresh = true; setOwners(null, 0, 0); overlay.clear(); $("#card").hidden = true; });
on("follow", key => { const k = S.catalog.animals.findIndex(a => a.key === key), list = S.info.animals.filter(a => a[1] === k); if (list.length) { follow = list[Math.random() * list.length | 0][0]; S.cam.z = Math.max(S.cam.z, 7); } });
over.addEventListener("pointerdown", () => { follow = null; }); over.addEventListener("wheel", () => { follow = null; }, { passive: true });

// ---- the card of the lens ----

function card(p) {
  if (S.tool !== "lens" && !S.pin) return;
  const c = $("#card"); c.hidden = false;
  c.innerHTML = `<header><i style="background:${esc(p.color)}"></i><b>${esc(p.title)}</b>${p.formula ? `<span>${formula(p.formula)}</span>` : ""}</header>${p.lines.map(l => `<p>${esc(l)}</p>`).join("")}`;
}
function placeCard() {
  const c = $("#card"); if (c.hidden) return;
  let x = pointer.x, y = pointer.y;
  if (S.pin) { x = (S.pin[0] - S.cam.x) * S.cam.z + S.box.w / 2; y = (S.pin[1] - S.cam.y) * S.cam.z + S.box.h / 2; } else if (!pointer.inside && !phone()) { c.hidden = true; return; }
  const w = c.offsetWidth, h = c.offsetHeight; const out = S.tool === "lens" ? (phone() ? 70 : 92) : 18; x += x + w + out + 10 > S.box.w ? -w - out : out; y += S.tool === "lens" ? -h / 2 : y + h + 100 > S.box.h ? -h - 12 : 16;
  c.style.transform = `translate(${clamp(x, 8, S.box.w - w - 8) | 0}px,${clamp(y, 8, S.box.h - h - 8) | 0}px)`;
}

// ---- the map ----

const small = document.createElement("canvas"); let image;
function shapeMap() { const k = S.world.w > 700 ? 4 : 2; small.width = S.world.w / k; small.height = S.world.h / k; image = small.getContext("2d", { willReadFrequently: true }).createImageData(small.width, small.height); map.width = 416; map.height = Math.round(416 * S.world.h / S.world.w); }
function drawMap() {
  const f = S.frame, k = f.w / small.width, d = image.data, day = 0.35 + 0.65 * f.info.day;
  for (let y = 0, o = 0; y < small.height; y++) for (let x = 0; x < small.width; x++, o += 4) {
    const i = (y * k * f.w + x * k) * 4, c = f.pix[i + 3] >> 5, s = y / small.height, v = c === 4 || c === 7 ? 1 : day;
    if (c === 0 || c === 3) { const sun = renderer.hollow(x * k, y * k) ? 0 : 1; d[o] = (70 + 110 * s) * day * sun + 26 * (1 - sun); d[o + 1] = (130 + 85 * s) * day * sun + 20 * (1 - sun); d[o + 2] = (180 + 45 * s) * (day * 0.8 + 0.2) * sun + 22 * (1 - sun); }
    else { d[o] = f.pix[i] * v; d[o + 1] = f.pix[i + 1] * v; d[o + 2] = f.pix[i + 2] * v; }
    d[o + 3] = 255;
  }
  small.getContext("2d").putImageData(image, 0, 0);
}
function paintMap() {
  const box = $("#map"), g = map.getContext("2d"), { w, h } = S.world, { cam } = S, k = map.width / w, hw = S.box.w / 2 / cam.z, hh = S.box.h / 2 / cam.z;
  box.hidden = Math.max(w * cam.z / S.box.w, h * cam.z / S.box.h) < (phone() ? 2.6 : 1.7);      // only when much is out of view
  if (box.hidden) return;
  g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, map.width, map.height);
  g.fillStyle = "rgba(6,24,28,.5)"; const x = (cam.x - hw) * k, y = (cam.y - hh) * k, W = hw * 2 * k, H = hh * 2 * k;
  g.beginPath(); g.rect(0, 0, map.width, map.height); g.rect(x, y, W, H); g.fill("evenodd"); g.strokeStyle = "#eaf6f4"; g.lineWidth = 3; g.strokeRect(Math.max(1.5, x), Math.max(1.5, y), Math.min(W, map.width - 3), Math.min(H, map.height - 3));
}
const jump = e => { if (e.buttons || e.type === "pointerdown") { const r = map.getBoundingClientRect(); S.cam.x = (e.clientX - r.left) / r.width * S.world.w; S.cam.y = (e.clientY - r.top) / r.height * S.world.h; follow = null; keepInside(); } };
map.addEventListener("pointerdown", e => { map.setPointerCapture(e.pointerId); jump(e); }); map.addEventListener("pointermove", jump);
useMap(() => small.width > 1 && small);

// ---- the photo ----

on("photo", () => {
  paint();
  const c = document.createElement("canvas"); c.width = over.width; c.height = over.height;
  const g = c.getContext("2d"); g.drawImage(cells, 0, 0, c.width, c.height); g.drawImage(over, 0, 0);
  c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `lychee-${S.scene || "mundo"}-${S.info.tick}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Foto salva."); });
});

// ---- the loop ----

function paint(now) {
  const t = clock / 1000, brush = pointer.inside && !["move", "grab", "lens", "rod"].includes(S.tool) && !(S.tool === "brush" && S.item && !paints(S.item) && S.item.kind !== "microbe");
  const high = plants.step(t), view = inDots(), tool = { x: brush ? pointer.cx : null, y: pointer.cy, r: S.size, color: S.tool === "brush" ? S.item?.color : null, pin: S.pin, ghost: showsGhost() ? [pointer.cx, pointer.cy] : null, lens: S.tool === "lens" ? S.pin || (pointer.inside ? [pointer.cx, pointer.cy] : null) : null };
  overlay.draw(view, view.ratio, clock, t, tool, link.paused);
  renderer.ripple(plants.contacts.surface, high); renderer.setLand(wildLand() || S.scene || "floresta", !!wildLand()); renderer.draw(view, t, overlay.flash, indoors()); document.body.classList.toggle("making", renderer.making);
  overlay.drawAbove(S.cam, over.width / S.box.w, clock, tool);
}
// The eye moves by whole points of the screen, or fine grain would shimmer as the view glides.
const still_ = matchMedia("(prefers-reduced-motion: reduce)");
function inDots() {
  const r = cells.width / S.box.w, z = S.cam.z, dot = 1, W = Math.ceil(cells.width / dot), H = Math.ceil(cells.height / dot), zoom = z * r / dot;
  if (low.width !== W || low.height !== H) { low.width = W; low.height = H; }
  // near an explosion the picture shakes, by whole points and not for long
  let sx = 0, sy = 0; if (!still_.matches) for (const b of plants.contacts.thuds) { const age = clock / 1000 - b.t; if (age < 0 || age > 1.5) continue; sy += b.power * Math.exp(-age * 7) * Math.cos(age * 62) / (1 + Math.hypot(b.x - S.cam.x, b.y - S.cam.y) * z / S.box.w * 2); }
  if (!still_.matches && settings.shake) for (const b of renderer.booms) { const age = clock / 1000 - b.t, far = Math.hypot(b.x - S.cam.x, b.y - S.cam.y) * z / S.box.w, a = age > 0.45 ? 0 : Math.min(9, Math.sqrt(b.power) * 0.95) * Math.exp(-age * 11) * Math.cos(age * 34) / (1 + far * 2), dx = S.cam.x - b.x, dy = S.cam.y - b.y, l = Math.hypot(dx, dy) + 0.5; sx -= a * dx / l; sy -= a * dy / l; }      // thrown away from it once, and back
  return { x: Math.round(sx) / zoom + Math.round((S.cam.x + (W * dot - cells.width) / 2 / (z * r)) * zoom) / zoom, y: Math.round(sy) / zoom + Math.round((S.cam.y - (H * dot - cells.height) / 2 / (z * r)) * zoom) / zoom, z, zoom, W, H, dot, ratio: r / dot, art: low };
}
// The drawing steps down when pictures take more than 18 ms for two seconds, and tries the better grade again
// after some calm; when that fails it waits twice as long before the next try.
function pace(ms) {
  if (settings.graphics !== "auto") { renderer.grade = settings.graphics === "high" ? 0 : renderer.grades - 2; return; }
  if (document.hidden || ms >= 100) return; mean += (ms - mean) * 0.04; if (mean > 18) { heavy += ms; light_ = 0; } else { heavy = 0; if (mean < 11 || mean > 16.3 && mean < 17.2) light_ += ms; }      // well below, or held at 60 by the screen
  if (heavy > 2000 && renderer.grade < renderer.grades - 1) { if (light_ === 0 && risen) { tries = Math.min(240, tries * 2); risen = false; } renderer.grade++; heavy = 0; mean = 16.7; }
  if (light_ > tries * 1000 && renderer.grade > 0) { renderer.grade--; light_ = 0; risen = true; }
}
function loop(now) {
  requestAnimationFrame(loop);
  if (failed) return;
  const ms = Math.min(100, now - last); last = now;
  clock += ms * (link.paused ? 1 : Math.min(1, link.speed));
  tick(now);
  if (!S.frame) return;
  if (hold_[0] && --hold_[0] === 0) till = now + hold_[1]; if (now < till) return;
  const gamepad = navigator.getGamepads?.().find(p => p?.connected); menuPad(gamepad, now); wildPad(gamepad, now);
  if (S.mode === "menu") quietView(clock / 1000);
  moveView(ms); if (S.mode === "create") placeEdges(); wildView(clock, ms);
  if (follow != null) { const a = S.info.animals.find(a => a[0] === follow); if (a) { S.cam.x += (a[2] - S.cam.x) * 0.08; S.cam.y += (a[3] - S.cam.y) * 0.08; keepInside(); } else follow = null; }
  const began = performance.now(); paint(now); placeCard(); cost += (performance.now() - began - cost) * 0.05;
  pictures++; pace(ms);
  if (now - counted > 700) {
    fps = pictures / (now - counted) * 1000; pictures = 0; counted = now;
    if (S.mode === "create") paintMap();
    const r = $("#wild .rate"); if (r) { r.hidden = !settings.rate; r.textContent = `${num(fps)} qps`; }
    $("#rate").textContent = `${num(fps)} quadros por segundo, ${num(link.stepMs, 1)} ms por passo` + "."; reach();
  } else if (S.mode === "create" && pictures % 6 === 0) paintMap();
}

resize();
if (!failed) { start(query.has("mock") ? "mock.js" : "worker.js"); requestAnimationFrame(loop); }
if (query.has("debug")) window.lychee = { wild: wildInfo, renderer, plants, overlay, S, link, send, setTool, fps: () => fps, cost: () => cost };
