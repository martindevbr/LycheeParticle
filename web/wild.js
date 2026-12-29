// The mode "Sobreviver": opens and keeps worlds, turns keys, mouse, touch and gamepad into `wild keys`, and leads
// the camera. The rules are in the engine (docs/WILD.md); pictures are in wild_scene.js, panels in wild_hud.js.
import { S, $, all, clamp, store, tell, toast } from "./state.js";
import { link, send, tick } from "./link.js";
import { pause as halt } from "./panels.js";
import { scene, guest, pushScene, slideScene, clearScene, whereNow, bit, portrait } from "./wild_scene.js";
import { nextArrow, root, buildHud, update, toggle, toggleMap, isOpen, mapOpen, cardOpen, busy, closeAll, card, closeCard, cardKey, compass, pause, pausePage, refreshMap, typing, warm, mirror } from "./wild_hud.js";
import { explore, mapBlob, readMap, clearMap, panMap, zoomMap } from "./wild_map.js";
import { keep, textOf, mapOf, newId, worlds, pack } from "./wild_store.js";
import { itemOf } from "./wild_items.js";
import { wake, play, place, hush, voiceOf } from "./wild_sound.js";
import { actionOf, bindKey, waits } from "./settings.js";

const LEFT = 1, RIGHT = 2, UP = 4, DOWN = 8, JUMP = 16, USE = 32, OTHER = 64, RUN = 128, ACTS = { run: RUN, left: LEFT, right: RIGHT, up: UP, down: DOWN, jump: JUMP, other: OTHER }, ARROWS = { arrowleft: LEFT, arrowright: RIGHT, arrowup: UP, arrowdown: DOWN }, bitOf = k => ACTS[actionOf(k)] || !actionOf(k) && ARROWS[k] || 0;
const HALF = 5.5, SIDE = 196, HIGH = 126;      // the engine keeps this much of the window around the person
let page = null, world = null, info = null, frame = null, down = 0, mouse = 0, touch = 0, pad = 0, stopped = false, played = 0, saving = null, wanted = false, near_ = store.get("nearness", 1), first = true, ahead = 0, lift = 0, aim = { x: 0, y: 0, dx: 9, dy: -5, mode: "mouse" }, dead = false, started = 0, slotOwed = 0, counts = 0, shakeUntil = 0, padRuns = false;
export const useWorld = p => { page = p; };
const on = () => S.mode === "wild";

// ---- worlds ----

export const seedOf = text => { const t = text.trim(); if (!t) return Math.random() * 2147483647 | 0; if (/^\d{1,9}$/.test(t)) return +t; let h = 7; for (const c of t) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return Math.abs(h); };
export function newWorld(name, seed, look) { begin({ id: newId(), name, seed: seedOf(seed), look, day: 1, marks: [], when: Date.now(), pic: "" }); send(`wild new ${world.seed}`); }
export async function openWorld(w) { let text = null; try { text = await textOf(w.id); } catch (e) { console.error(e); } if (!text) { toast("Este mundo não abriu. O arquivo dele está vazio."); return false; } const map = await mapOf(w.id).catch(() => null); begin(w); await readMap(map); send("wild load " + text); return true; }
// The engine has stopped: the page loads again and opens the world where it was last kept. Not twice within a minute,
// or a world that stops at once would go round for ever.
export function rescue() {
  if (!on() || !world) return false; const last = JSON.parse(sessionStorage.getItem("rescue") || "null"); if (last && last.id === world.id && Date.now() - last.t < 60000) return false;
  sessionStorage.setItem("rescue", JSON.stringify({ id: world.id, t: Date.now(), open: true })); location.reload(); return true;
}
export async function rescued() {
  const last = JSON.parse(sessionStorage.getItem("rescue") || "null"); if (!last?.open) return false; sessionStorage.setItem("rescue", JSON.stringify({ ...last, open: false }));
  const w = (await worlds().catch(() => [])).find(w => w.id === last.id); if (!w || !await openWorld(w)) return false; toast("O jogo falhou e voltou ao último ponto salvo.", 6000); return true;
}
function begin(w) {
  buildOnce(); closeAll(); clearScene(); clearMap(); world = w; scene.look = w.look; info = null; first = true; dead = false; played = 0; since = -50000; down = mouse = touch = pad = 0; stopped = false; S.scene = ""; S.pin = null; S.tool = "move"; page.overlay.guest = guest; tell("scene"); S.mode = "wild"; document.body.dataset.mode = "wild"; link.speed = 1; halt(false); wake(); warm(); started = performance.now(); aim.mode = matchMedia("(pointer: coarse)").matches ? "touch" : "mouse"; navigator.storage?.persist?.();
}
// The text of the engine comes a moment after it is asked; what waits for it goes on then.
function save(then) { if (!world || !info) { then?.(); return; } if (then) (saving ||= []).push(then); saving ||= []; if (!wanted) { wanted = true; send("wild save"); } tick(performance.now()); }
export function wildSaved(text) {
  if (!wanted) return false; wanted = false; const w = world, done = saving || []; saving = null; if (!w) return true; let pic = w.pic; try { if (!cardOpen() && !document.hidden) pic = page.picture(360); } catch (e) { console.error(e); } Object.assign(w, { day: info?.day || w.day, when: Date.now(), pic });
  (async () => { try { await keep({ ...w }, text, await mapBlob()); } catch (e) { console.error(e); toast("O navegador não guardou o mundo. Exporte em arquivo no menu.", 6000); } done.forEach(f => f()); })(); return true;
}
function leave() { save(() => { send("wild stop"); page.overlay.guest = null; closeAll(); root.hidden = true; info = null; world = null; clearScene(); hush(); tell("menu"); }); }
addEventListener("visibilitychange", () => { if (document.hidden && on()) { if (!stopped && !dead) stop(true); else save(); hush(); } }); addEventListener("pagehide", () => { if (on()) save(); });

// ---- from the engine ----

const pan = x => clamp((x - (info?.me.x ?? S.cam.x)) / 70, -1, 1);      // seen from the person, who has the ears
export function wildFrame(f) {
  if (!on()) return; const w = f.info.wild; if (!w) return; if (wanted) setTimeout(() => tick(performance.now())); info = w; frame = f; const { me } = w;
  if (first) { root.hidden = false; S.cam.x = me.x; S.cam.y = me.y - 8; if (!world.home) world.home = [w.ox + me.x, w.oy + me.y]; } if (w.home) world.home = w.home;
  pushScene(w, f.info.tick); update(w, f.info); noises(w); chests(w); if (++counts % 2 === 0) explore(f, w, page.renderer.hollow);
  if (me.dead && !dead) { dead = true; stopped = false; toggle(false); toggleMap(false); world.marks = world.marks.filter(m => m[0] !== "death"); world.marks.push(["death", w.ox + me.x | 0, w.oy + me.y | 0]); setTimeout(() => { if (dead && on()) card("Você morreu", `Dia ${w.day}`, [["again", "Voltar"], ["menu", "Menu"]]); }, 1300); } if (!me.dead && dead) { dead = false; closeCard(); first = true; S.cam.x = me.x; S.cam.y = me.y - 8; }
  if (counts % 90 === 0) save_();
}
let since = 0;      // the first time after ten seconds, then each minute
const save_ = () => { if (played - since > 60000) { since = played; save(); } };
export function wildSlide(dx, dy) { if (!on()) return; slideScene(dx, dy); aim.x += dx; aim.y += dy; }
function chests(w) { for (const o of w.fixtures) if (o[6] && /^bau/.test(itemOf(o[1])?.key || "") && o[0] === w.chest?.id) { const x = w.ox + o[2] + o[4] / 2, y = w.oy + o[3]; if (!world.marks.some(m => m[0] === "chest" && Math.abs(m[1] - x) < 6 && Math.abs(m[2] - y) < 6)) world.marks.push(["chest", x, y]); } }
export function marks() {
  if (!info || !world) return []; const { ox, oy, me } = info, out = world.marks.map(own => ({ kind: own[0], x: own[1], y: own[2], name: own[3], guide: own[4] != null ? !!own[4] : own[0] === "death", own })); if (world.home) out.push({ kind: info.home ? "bed" : "start", x: world.home[0], y: world.home[1], guide: true }); for (const o of info.foes) if (S.catalog.wild.foes[o[1]]?.way === "boss") out.push({ kind: "boss", x: ox + o[2], y: oy + o[3], guide: true }); out.push({ kind: "me", x: ox + me.x, y: oy + me.y }); return out;
}
// What lies at a cell, for its sound and the pieces that fly from it.
function matterAt(x, y) { const f = frame, i = ((y | 0) * f.w + (x | 0)) * 4; if (x < 0 || y < 0 || x >= f.w || y >= f.h) return null; const c = f.pix[i + 3] >> 5; return c === 1 || c === 5 || c === 6 ? { c, extra: f.pix[i + 3] & 31, rgb: `rgb(${f.pix[i]},${f.pix[i + 1]},${f.pix[i + 2]})`, v: [f.pix[i], f.pix[i + 1], f.pix[i + 2]] } : null; }
const voice = m => { if (!m) return "earth"; if (m.c === 5) return "wood"; if (m.c === 6) return "glass"; const [r, g, b] = m.v, lum = (r + g + b) / 3; return lum > 205 ? "snow" : r > 170 && g > 130 && b < r - 40 ? "sand" : Math.max(r, g, b) - Math.min(r, g, b) < 26 ? "stone" : r > g && r - b > 22 ? "earth" : "stone"; };
let strokeAt = 0;
function noises(w) {
  const { me } = w, walls = w.layer > 1 ? 1 : 0, held = itemOf(w.bag[w.hand]?.[0]);
  const chips = w.chips || []; for (let k = 0; k < chips.length; k += 3) { const wood = chips[k + 2] === 217 || chips[k + 2] === 218; if (!wood) { const m = matterAt(chips[k], chips[k + 1]); for (let n = 0; n < 3; n++) bit(chips[k] + (Math.random() - 0.5) * 4, chips[k + 1], m?.rgb || "#8b867c", 12, 1, 0.5, 0.7); continue; } for (let n = 0; n < 2; n++) bit(chips[k] + (Math.random() - 0.5) * 3, chips[k + 1], ["#8a6238", "#5f4226", "#b98b55"][Math.random() * 3 | 0], 26, 0.9, wood ? 0.75 : 0.45, 0.8); }
  const plops = w.plops || []; for (let k = 0; k < plops.length; k += 3) play("splash", { pan: pan(plops[k]), off: Math.hypot(plops[k] - me.x, plops[k + 1] - me.y) + 26, walls });      // a small splash: heard as from further off
  if (me.pose === 4 && Math.hypot(me.vx, me.vy) > 0.15 && performance.now() > strokeAt) { strokeAt = performance.now() + 1500 + Math.random() * 500; play("swim", { walls }); }
  for (const [whole, x, y] of w.sounds) { const [key, of] = whole.split(":");
    const at = /dig|break/.test(key) && w.aim ? [w.aim.x + 2, w.aim.y + 2] : [x, y + 1], m = matterAt(...at), matter = of || (key === "place" && held ? voiceOf(held.key) : voice(m)); play(key, { pan: pan(at[0]), off: Math.hypot(at[0] - me.x, at[1] - me.y + 6), walls, matter });
    if (/dig|break/.test(key) && m) for (let k = 0; k < (key === "dig" ? 4 : 14); k++) bit(at[0] + (Math.random() - 0.5) * 3, at[1] + (Math.random() - 0.5) * 3, m.rgb, key === "dig" ? 18 : 26, 0.7, 0.5); if (/land|jump/.test(key) && m) for (let k = 0; k < 6; k++) bit(me.x + (Math.random() - 0.5) * 4, me.y - 0.4, m.rgb, 14, 0.45, 0.36, 0.3); if (key === "hurt" || key === "fell") shakeUntil = performance.now() + 220;
  }
}

// ---- hands ----

export function wildLines() {
  if (!on() || !info || stopped) return []; const keys = busy() ? 0 : down | mouse | touch | pad, move = isOpen() ? (typing() ? 0 : down & (LEFT | RIGHT | UP | DOWN | JUMP)) | touch & 31 | pad & 31 : keys, out = [`wild keys ${move} ${aim.x.toFixed(1)} ${aim.y.toFixed(1)}`]; if (slotOwed) { out.push(`wild slot ${(info.hand + slotOwed + 100) % 10}`); slotOwed = 0; } return out;
}
const near = v => { near_ = clamp(near_ * v, 0.55, 2.4); store.set("nearness", near_); };
let built = false;
function buildOnce() {
  if (built) return; built = true; buildHud({ marks, places: () => world.marks, where: () => ({ x: info.ox + info.me.x, y: info.oy + info.me.y }), pause: () => stop(true), card: chosen });
  const c = $("#over"), fingers = new Map(); let pinch = 0, tap = null; const point = e => { aim.px = e.clientX; aim.py = e.clientY; };
  c.addEventListener("pointerdown", e => { if (!on()) return; wake(); try { c.setPointerCapture(e.pointerId); } catch { } if (busy() && !isOpen()) return; if (isOpen()) { toggle(false); return; } fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.pointerType === "touch") { if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); touch &= ~USE; clearTimeout(tap?.wait); tap = null; return; } aim.mode = "finger"; point(e); tap = { t: performance.now(), x: e.clientX, y: e.clientY, wait: setTimeout(() => { if (tap) { touch |= USE; tap = null; } }, 130) }; return; }
    aim.mode = "mouse"; point(e); if (e.button === 0) mouse |= USE; if (e.button === 2) mouse |= OTHER; e.preventDefault(); });
  c.addEventListener("pointermove", e => { if (!on()) return; if (e.pointerType !== "touch") { aim.mode = "mouse"; point(e); return; } if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) near(d / pinch); pinch = d; return; } point(e); });
  const up = e => { fingers.delete(e.pointerId); if (e.pointerType === "touch") { if (tap) { clearTimeout(tap.wait); tap = null; const key = info?.aim?.does === "open" ? OTHER : USE; touch |= key; setTimeout(() => { touch &= ~key; }, 110); } else touch &= ~USE; pinch = 0; if (aim.mode === "finger") aim.mode = "touch"; return; } if (e.button === 0 || e.type !== "pointerup") mouse &= ~USE; if (e.button === 2 || e.type !== "pointerup") mouse &= ~OTHER; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  addEventListener("wheel", e => { if (!on() || stopped) return; if (e.ctrlKey) { e.preventDefault(); near(Math.exp(-clamp(e.deltaY, -100, 100) * 0.004)); return; } if (e.target.closest?.(".list, .atlas, .open")) return; slotOwed += Math.sign(e.deltaY); }, { passive: false });
  const stick = $(".stick", root), lean = e => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.max(1, Math.hypot(x, y)); $("i", stick).style.transform = `translate(${x / d * 60}%,${y / d * 60}%)`; touch = touch & ~(15 | RUN) | (x < -0.28 ? LEFT : x > 0.28 ? RIGHT : 0) | (y < -0.55 ? UP : y > 0.55 ? DOWN : 0) | (Math.abs(x) > 1.05 ? RUN : 0); if (aim.mode === "touch" && Math.abs(x) > 0.2) { aim.dx = Math.sign(x) * 8; aim.dy = clamp(-5 + y * 9, -14, 6); } }, rest = () => { touch &= ~(15 | RUN); $("i", stick).style.transform = ""; };
  stick.onpointerdown = e => { wake(); stick.setPointerCapture(e.pointerId); lean(e); }; stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) lean(e); }; stick.onpointerup = stick.onpointercancel = rest;
  for (const b of all(".pads button", root)) { const k = +b.dataset.k; b.onpointerdown = e => { wake(); b.setPointerCapture(e.pointerId); touch |= k; }; b.onpointerup = b.onpointercancel = () => { touch &= ~k; }; }
}
addEventListener("keydown", e => {
  if (!on() || !info || $("#sheet").open || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (e.ctrlKey) { scene.placing = !busy(); if ("=+-0".includes(k)) { e.preventDefault(); near(k === "-" ? 0.87 : k === "0" ? 1 / near_ : 1.15); return; } if (!bitOf(k) || busy()) return; } if (typing() || e.target.matches?.("input") && !(cardOpen() && k === "escape")) return; wake();
  if (cardOpen()) { if (bindKey(e)) return; const d = { arrowup: -1, arrowleft: -1, arrowdown: 1, arrowright: 1 }[k]; if (d) { e.preventDefault(); cardKey(d); } else if (k === "escape" && stopped) back(); return; }
  if (k === "escape") { if (isOpen()) toggle(false); else if (mapOpen()) toggleMap(false); else stop(true); return; } const does = actionOf(k); if (does === "bag" || k === "i" && !does || k === "tab" && !does) { e.preventDefault(); if (!e.repeat) toggle(); return; } if (does === "map") { if (!e.repeat) toggleMap(); return; }
  if (mapOpen()) { const v = { arrowleft: [-60, 0], arrowright: [60, 0], arrowup: [0, -60], arrowdown: [0, 60], a: [-60, 0], d: [60, 0], w: [0, -60], s: [0, 60] }[k]; if (v) { e.preventDefault(); panMap(...v); } else if (k === "+" || k === "=") zoomMap(1.3); else if (k === "-") zoomMap(1 / 1.3); return; }
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(k) ? k : null); if (digit) { send(`wild slot ${(+digit + 9) % 10}`); return; }      // also while Shift is held
  if (does === "swap") { if (e.repeat) return; send("wild swap"); play("pick"); return; } if (does === "arrow") { if (!e.repeat) nextArrow(); return; } if (does === "leave") { if (e.repeat) return; send(`wild drop ${info.hand} 1`); return; } if (bitOf(k)) { down |= bitOf(k); e.preventDefault(); if (document.activeElement?.closest?.("#wild")) document.activeElement.blur(); }
});
// Ctrl shows where things go. Ctrl and W would close the page while one climbs: the browser asks first.
addEventListener("beforeunload", e => { if (on() && scene.placing && info) e.preventDefault(); });
addEventListener("keyup", e => { if (!e.ctrlKey) scene.placing = false; down &= ~bitOf(e.key.toLowerCase()); }); addEventListener("blur", () => { scene.placing = false; down = mouse = touch = 0; });

let was = [], again = 0; const COARSE = matchMedia("(pointer: coarse)");
export function wildPad(p, now) {
  if (!on() || !info) return; if (!p) { pad = 0; return; } const b = n => p.buttons[n]?.pressed, hit = n => b(n) && !was[n], [x, y, u = 0, v = 0] = p.axes, step = b(15) || x > 0.6 ? 1 : b(14) || x < -0.6 ? -1 : 0, tall = b(13) || y > 0.6 ? 1 : b(12) || y < -0.6 ? -1 : 0;
  if (waits()) { was = p.buttons.map(q => q.pressed); return; } if (hit(9)) { if (stopped) stop(false); else if (busy()) closePanels(); else stop(true); } else if (cardOpen()) { if ((step || tall) && now > again) { cardKey(step || tall); again = now + 260; } if (hit(0)) document.activeElement?.click?.(); if (hit(1) && stopped) back(); } else if (hit(3)) toggle(); else if (hit(8)) toggleMap(); else if (hit(1) && busy()) closePanels(); else if (mapOpen()) { panMap(x * 9 * (Math.abs(x) > 0.2), y * 9 * (Math.abs(y) > 0.2)); if (Math.abs(v) > 0.3) zoomMap(1 - v * 0.03); }
  else if (isOpen()) { if ((step || tall) && now > again) { again = now + 170; roam(step, tall); } if (hit(0)) press(document.activeElement); }
  if (hit(10)) padRuns = !padRuns; if (Math.abs(x) < 0.35 && !b(14) && !b(15)) padRuns = false; if (hit(4)) slotOwed--; if (hit(5)) slotOwed++; pad = busy() ? 0 : (x < -0.35 || b(14) ? LEFT : 0) | (x > 0.35 || b(15) ? RIGHT : 0) | (y < -0.6 || b(12) ? UP : 0) | (y > 0.6 || b(13) ? DOWN : 0) | (b(0) ? JUMP : 0) | (b(7) || b(2) ? USE : 0) | (b(6) || b(1) ? OTHER : 0) | (padRuns ? RUN : 0); if (pad) wake();
  if (Math.hypot(u, v) > 0.3) { aim.mode = "touch"; aim.dx = u * 13; aim.dy = -7 + v * 13; } else if (aim.mode === "touch" && !COARSE.matches && pad & 3) { aim.dx = pad & 1 ? -8 : 8; } was = p.buttons.map(q => q.pressed);
}
const closePanels = () => { toggle(false); toggleMap(false); }, press = b => { if (!b) return; const r = b.getBoundingClientRect(), at = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, pointerType: "mouse", button: 0 }; if (b.matches(".slot, [data-make]")) { b.dispatchEvent(new PointerEvent("pointerdown", at)); b.dispatchEvent(new PointerEvent("pointerup", at)); } else b.click(); };
function roam(dx, dy) { const list = all(".open button, .bar .slot", root).filter(b => b.offsetParent), a = document.activeElement, r = list.includes(a) ? a.getBoundingClientRect() : null; if (!r) { list.find(b => b.matches(".slot"))?.focus(); return; } let best = null, d = 1e9; for (const b of list) { if (b === a) continue; const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2, along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) continue; const e = along + side * 2.2; if (e < d) { d = e; best = b; } } best?.focus(); best?.scrollIntoView?.({ block: "nearest" }); }

// ---- pause and death ----

// One step back: from the settings to the planks, from the planks to the world.
function back() { if (pausePage()) pause(world); else stop(false); }

function stop(v) { if (dead || !info) return; stopped = v; down = mouse = touch = 0; halt(v); if (v) { closePanels(); pause(world); save(); hush(); } else closeCard(); }
async function copy() { const w = { ...world }, a = document.createElement("a"); a.href = URL.createObjectURL(await pack(w)); a.download = `${w.name.replace(/[^\p{L}\p{N} _-]/gu, "") || "mundo"}.lychee-mundo`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast("Cópia do mundo na pasta de downloads."); }
function chosen(what) { if (what === "on") stop(false); else if (what === "map") { stop(false); toggleMap(true); } else if (what === "sets") pause(world, pausePage() === "sets" ? "" : "sets"); else if (what === "file") save(copy); else if (what === "again") { send("wild again"); closeCard(); } else if (what === "menu") { closeCard(); stopped = false; halt(false); if (dead) { send("wild again"); } leave(); } }

// The ears are under water, not only the feet.
const under = me => { const i = ((me.y - 9.5 | 0) * frame.w + (me.x | 0)) * 4; return frame.pix[i + 3] >> 5 === 2 && (frame.pix[i + 3] & 31) > 3; };
// Fire and open water near the person, 0 to 1, for the sounds of the place. Water is sought twice a second.
let shore = 0;
function nearby(me) {
  let fire = 0; for (const f of info.fixtures) { const k = itemOf(f[1]).key, d = Math.hypot(f[2] - me.x, f[3] - me.y); if (k === "fogueira" || k === "fornalha") fire = Math.max(fire, 1 - d / 70); else if (k === "tocha") fire = Math.max(fire, 0.4 * (1 - d / 36)); }
  if (counts % 30 === 0) { const W = frame.w, H = frame.h; shore = 0; for (let dx = -80; dx <= 80; dx += 8) for (let dy = -24; dy <= 24; dy += 6) { const x = me.x + dx | 0, y = me.y + dy | 0; if (x > 0 && y > 0 && x < W && y < H && frame.pix[(y * W + x) * 4 + 3] >> 5 === 2) shore = Math.max(shore, 1 - Math.hypot(dx, dy) / 90); } }
  return { fire: Math.max(0, fire), water: shore };
}

// ---- the camera, for every picture ----

export function wildView(clock, ms) {
  if (!on() || !info) return; if (!stopped) played += ms; const at = whereNow(); if (!at) return; const { me } = info, { box, cam } = S, least = Math.max(box.w / 2 / (SIDE - 10), box.h / 2 / (HIGH - 6)), z = clamp(Math.max(5.2, Math.sqrt(box.w * box.h) / 128) * near_, least, Math.max(least, 22));
  const ease = t => first ? 1 : 1 - Math.exp(-ms / t); cam.z += (z - cam.z) * ease(130); const hw = box.w / 2 / cam.z, hh = box.h / 2 / cam.z, room = Math.max(0, SIDE - hw - 4), tall = Math.max(0, HIGH - hh - 2);
  ahead += (clamp(me.vx / 0.9, -1, 1) * hw * 0.16 - ahead) * ease(520); let lx = 0, ly = 0; if (aim.mode === "mouse" && aim.px != null && !busy()) { lx = (aim.px / box.w - 0.5) * hw * 0.22; ly = (aim.py / box.h - 0.5) * hh * 0.22; } lift += (clamp(me.vy / 2.4, -0.3, 1) * hh * 0.22 - lift) * ease(420);
  const tx = at.x + clamp(ahead + lx, -room, room), ty = at.y - HALF + clamp(lift + ly - (box.h > box.w * 1.3 ? -hh * 0.12 : hh * 0.05), -tall, tall); cam.x += (tx - cam.x) * ease(120); cam.y += (ty - cam.y) * ease(me.ground ? 150 : 95); cam.x = clamp(cam.x, at.x - Math.max(room, 1), at.x + Math.max(room, 1)); cam.x = clamp(cam.x, hw + 2, S.world.w - hw - 2); cam.y = clamp(cam.y, hh + 2, S.world.h - hh - 2); first = false;
  const left = shakeUntil - performance.now(); if (left > 0) cam.x += Math.sin(left * 0.09) * left / 220 * 2.4 / cam.z;
  if (aim.mode === "touch") { aim.x = at.x + aim.dx; aim.y = at.y + aim.dy; } else if (aim.px != null) { aim.x = cam.x + (aim.px - box.w / 2) / cam.z; aim.y = cam.y + (aim.py - box.h / 2) / cam.z; } else { aim.x = at.x + 8; aim.y = at.y - 5; }
  scene.over = [aim.x, aim.y]; const dir = me.dir < 0 ? -1 : 1; scene.aim = Math.atan2(aim.y - (at.y - 8.3), (aim.x - at.x) * dir); if (Math.abs(scene.aim) > Math.PI / 2) scene.aim = Math.sign(scene.aim) * (Math.PI - Math.abs(scene.aim)); scene.busy = busy();
  const glass = mirror(); if (glass && counts % 2 === 0) portrait(glass, scene.look, 33, { item: null, wear: me.wear.map(n => n >= 0 ? itemOf(n) : null) });
  if (counts % 3 === 0) { compass(marks(), { x: info.ox + me.x, y: info.oy + me.y }); if (counts % 12 === 0) refreshMap(); } if (!stopped) place({ layer: info.layer, day: frame.info.day, wet: under(me), danger: info.foes.length > 2, rain: frame.info.weather === 2 || frame.info.weather === 4 ? 1 : 0, wind: Math.min(1, Math.abs(frame.info.wind || 0) / 6), ...nearby(me) });
}
// The far land (distance.js) of the biome a person has been in for a while, so that borders do not flicker.
const FAR = { gelo: "polo", mar: "restinga", cratera: "vulcao", vidro: "deserto", queimada: "vulcao", cristais: "montanha", ermo: "cerrado", fungos: "pantano" };
let there = "", there_ = 0, far = null;
export function wildLand() {
  if (!info) { far = null; return null; } const b = info.biome || "campo", t = performance.now();
  if (b !== there) { there = b; there_ = t; } if (!far || t - there_ > 3000) far = FAR[b] || b; return far;
}
export const wildInfo = () => ({ info, world, aim, scene });
