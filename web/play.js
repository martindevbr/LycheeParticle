// The mode "Metamorfose" on the page: keys, touch and gamepad become `play keys N`; the picture of the
// spirit, its seeds and the shades is painted over the world; and the few signs a player needs.
// What happens is decided by src/play/hero.lych; here nothing is.
import { S, $, all, tell, esc, clamp, store, phone } from "./state.js";
import { icon } from "./icons.js";
import { link, send } from "./link.js";
import { pause } from "./panels.js";
import { limits, keepInside } from "./input.js";

export const PLACES = ["floresta", "campo", "savana", "outono", "taiga", "cerrado", "amazonia", "montanha"];
const LEFT = 1, RIGHT = 2, UP = 4, DOWN = 8, JUMP = 16, CHANGE = 32;
const KEYS = { a: LEFT, arrowleft: LEFT, d: RIGHT, arrowright: RIGHT, w: UP, arrowup: UP, s: DOWN, arrowdown: DOWN, " ": JUMP, e: CHANGE, enter: CHANGE, shift: CHANGE };
const SKILL = ["corre e pula", "voa", "nada", "cava"], PLACE = ["no chão", "no céu", "na água", "na terra"], GLYPH = ["paw", "wing", "water", "dig"];
const COLOR = ["#ffe08a", "#bfe6ff", "#7df0e0", "#ffb27a"];

let down = 0, touch = 0, pad = 0, sent = -1, scene = "", h = null, old = null, at = 0, gap = 50, shown = null, over = false, stopped = false, told = {}, trail = [], motes = [], seen = 0, light = 100, begun = 0, find = () => null;
export const useAnimals = f => { find = f; };

const box = document.createElement("div"); box.id = "play"; box.hidden = true;
box.innerHTML = `<canvas></canvas>
  <div class="hud"><div class="life" role="meter" aria-label="Luz" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="lives" aria-label="Vidas"></div></div>
  <div class="goal" aria-label="Sementes"></div>
  <button class="stop" aria-label="Pausar" title="Pausar (Esc)">${icon("pause")}</button>
  <div class="form" hidden><b></b><span></span><i></i></div>
  <p class="say" role="status" hidden></p>
  <div class="stick" aria-hidden="true"><i></i></div><div class="pads"><button data-k="${CHANGE}" aria-label="Trocar de corpo">${icon("swap")}</button><button data-k="${JUMP}" aria-label="Pular ou subir">${icon("up")}</button></div>
  <section class="end" hidden></section>`;
document.body.append(box);
const canvas = $("canvas", box), g = canvas.getContext("2d");

export function startPlay(key) {
  scene = key; S.mode = "play"; document.body.dataset.mode = "play"; box.hidden = false; $(".end", box).hidden = true;
  h = old = shown = null; trail = []; motes = []; told = {}; over = stopped = false; down = touch = pad = 0; sent = -1; seen = 0; light = 100; begun = performance.now();
  link.speed = 1; pause(false); send("play start"); document.activeElement?.blur?.();
}
export function stopPlay() { send("play stop"); box.hidden = true; h = null; }

// A new state of the engine.
export function playFrame(info, now) {
  if (S.mode !== "play" || !info.hero) return;
  if (h) { const d = now - at; if (d < 200) gap += (d - gap) * 0.15; }
  if (!h) { S.cam.x = info.hero.x; S.cam.y = info.hero.y; S.cam.z = 5; }
  old = h || info.hero; h = info.hero; at = now;
  if (Math.abs(h.x - old.x) + Math.abs(h.y - old.y) > 30) old = h;      // it was brought back
  if (h.got > seen) { seen = h.got; const q = h.seeds.filter((s, k) => s[3] && !old.seeds[k]?.[3])[0]; if (q) burst(q[0], q[1], COLOR[q[2]], 46); say(WORDS[h.got], 5200); }
  if (h.form && h.form !== old.form) { burst(h.x, h.y, "#fff3c4", 24); }
  if (h.hurt > old.hurt + 5) burst(h.x, h.y, "#9a86ff", 18);
  signs();
  if (h.state && !over) finish();
}
const WORDS = [, "Uma semente. O mundo sentiu.", "Duas. As nuvens se juntam.", "Três. O céu abriu e as sombras acordaram.", "Quatro. O vento cresce.", "Cinco. Vem tempestade.", "Seis. O chão treme. Falta uma.", "Todas! Volte para o círculo de luz."];

export function playLines() {
  const keys = stopped || over ? 0 : down | touch | pad;
  if (S.mode !== "play" || keys === sent) return []; sent = keys; return [`play keys ${keys}`];
}

// ---- signs ----

let quiet;
function say(text, ms = 4600) { const p = $(".say", box); p.textContent = text; p.hidden = false; clearTimeout(quiet); quiet = setTimeout(() => { p.hidden = true; }, ms); }
const once = (k, text, ms) => { if (!told[k]) { told[k] = 1; say(text, ms); } };
const animal = id => { const a = S.info.animals.find(q => q[0] === id); return a && S.catalog.animals[a[1]]; };
function signs() {
  const life = $(".life", box); light += (h.light - light) * 0.3; life.style.setProperty("--v", clamp(h.light, 0, 100) / 100); life.setAttribute("aria-valuenow", Math.round(h.light)); life.classList.toggle("low", h.light < 30);
  const lives = $(".lives", box); if (lives.dataset.n !== String(h.lives)) { lives.dataset.n = h.lives; lives.innerHTML = "<i></i>".repeat(Math.max(0, h.lives)); }
  const goal = $(".goal", box), marks = h.seeds.map(s => s[2] + "" + s[3]).join(); if (goal.dataset.m !== marks) { goal.dataset.m = marks; goal.innerHTML = h.seeds.map(s => `<i class="${s[3] ? "got" : ""}" style="--c:${COLOR[s[2]]}" title="${PLACE[s[2]]}">${icon(GLYPH[s[2]])}</i>`).join(""); }
  const form = $(".form", box), a = h.form && animal(h.form); form.hidden = !a; if (a) { $("b", form).textContent = a.name; $("span", form).textContent = SKILL[h.skill]; form.style.setProperty("--v", h.left); form.classList.toggle("low", h.left < 0.2); }
  const t = performance.now() - begun, touchy = matchMedia("(pointer: coarse)").matches;
  if (t > 700) once("go", touchy ? "Use o círculo da esquerda para andar e a seta para pular." : "A e D para andar, espaço para pular.");
  if (t > 6500) once("aim", "As setas de luz apontam para as sementes.");
  if (h.near && !h.form && t > 3000) once("body", touchy ? "Chegue perto de um bicho e toque no botão de trocar." : "Perto de um bicho, aperte E para entrar nele.");
  if (h.form) once("s" + h.skill, [`Neste corpo você ${SKILL[0]} mais. Aperte para trocar outra vez quando quiser.`, "Segure para cima e voe.", "Nade em qualquer direção. Fora da água você enfraquece.", "Segure para baixo e cave."][h.skill]);
  if (h.shades.length) once("dark", "Sombras! Elas não reconhecem você dentro de um bicho.");
}

// ---- the end and the pause ----

const clock = t => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
function finish() {
  over = true; const won = h.state === 1, time = h.ticks / 60, all_ = store.get("play", {}), best = all_[scene];
  if (won && (!best || time < best.time)) { all_[scene] = { time, forms: h.worn }; store.set("play", all_); }
  setTimeout(() => card(won ? "O mundo floresceu" : "A luz se apagou", won ? `${clock(time)}, com ${h.worn} ${h.worn === 1 ? "forma" : "formas"} de vida.${!best || time < best.time ? " É o seu melhor tempo." : ` O melhor é ${clock(best.time)}.`}` : `Você achou ${h.got} de ${h.seeds.length} sementes.`, [["again", "Jogar de novo"], ["menu", "Menu"]]), won ? 1500 : 700);
}
function card(title, text, buttons) { const e = $(".end", box); e.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ""}<div>${buttons.map(([k, n]) => `<button data-do="${k}">${n}</button>`).join("")}</div>`; e.hidden = false; $("button", e).focus(); }
function halt(v = !stopped) {
  if (over) return; stopped = v; pause(v);
  if (v) card("Pausa", "", [["on", "Continuar"], ["again", "Recomeçar"], ["menu", "Menu"]]); else $(".end", box).hidden = true;
}
box.onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.classList.contains("stop")) halt(); else if (b.dataset.do === "on") halt(false); else if (b.dataset.do === "again") tell("again", scene); else if (b.dataset.do === "menu") tell("menu");
};

// ---- keys, touch, gamepad ----

addEventListener("keydown", e => {
  if (S.mode !== "play" || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === "escape" || k === "p") { halt(); return; }
  if (!$(".end", box).hidden) { const list = all(".end button", box), n = list.indexOf(document.activeElement), d = { arrowup: -1, arrowleft: -1, arrowdown: 1, arrowright: 1 }[k]; if (d) { e.preventDefault(); list[(n + d + list.length) % list.length].focus(); } return; }
  if (KEYS[k]) { down |= KEYS[k]; e.preventDefault(); }
});
addEventListener("keyup", e => { down &= ~(KEYS[e.key.toLowerCase()] || 0); });
addEventListener("blur", () => { down = touch = 0; if (S.mode === "play" && !stopped && h && !h.state) halt(true); });
const stick = $(".stick", box);
const lean = e => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.max(1, Math.hypot(x, y)); $("i", stick).style.transform = `translate(${x / d * 60}%,${y / d * 60}%)`; touch = touch & (JUMP | CHANGE) | (x < -0.28 ? LEFT : x > 0.28 ? RIGHT : 0) | (y < -0.45 ? UP : y > 0.45 ? DOWN : 0); };
const rest = () => { touch &= JUMP | CHANGE; $("i", stick).style.transform = ""; };
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); lean(e); }; stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) lean(e); }; stick.onpointerup = stick.onpointercancel = rest;
for (const b of all(".pads button", box)) { const k = +b.dataset.k; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); touch |= k; }; b.onpointerup = b.onpointercancel = () => { touch &= ~k; }; }
let start_ = false;
export function playPad(p) {
  if (S.mode !== "play") return; if (!p) { pad = 0; return; } const b = n => p.buttons[n]?.pressed, [x, y] = p.axes;
  if (b(9) && !start_) halt(); start_ = b(9); if (!$(".end", box).hidden && b(0)) { document.activeElement?.click?.(); return; }
  pad = (x < -0.35 || b(14) ? LEFT : 0) | (x > 0.35 || b(15) ? RIGHT : 0) | (y < -0.5 || b(12) ? UP : 0) | (y > 0.5 || b(13) ? DOWN : 0) | (b(0) ? JUMP : 0) | (b(2) || b(3) ? CHANGE : 0);
}

// ---- the picture ----

function burst(x, y, color, n) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = 0.2 + Math.random() * 0.9; motes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.2, t: 0, long: 500 + Math.random() * 900, color }); } if (motes.length > 260) motes = motes.slice(-260); }
const glows = {};
function glow(color) { return glows[color] ||= (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const q = c.getContext("2d"), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, color); r.addColorStop(0.35, color + "66"); r.addColorStop(1, color + "00"); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c; })(); }
const lamp = (x, y, r, color, a) => { g.globalAlpha = a; g.drawImage(glow(color), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

export function playView(now, ms) {
  if (S.mode !== "play" || !h) return;
  const k = clamp((now - at) / gap, 0, 1.25); let x = old.x + (h.x - old.x) * k, y = old.y + (h.y - old.y) * k;
  const body = h.form && find(h.form); if (body) { x = body.x; y = body.y; }
  shown = { x, y };
  // The eye runs ahead of it and lets it move a little before it follows.
  const z = Math.max(limits().fill, phone() ? 4.6 : S.box.w / 210), ease = 1 - Math.exp(-ms * 0.006), far = S.box.w / z * 0.10;
  S.cam.z += (z - S.cam.z) * ease * 0.6; S.cam.x += (x + h.dir * far * Math.min(1, Math.abs(h.vx)) - S.cam.x) * ease; S.cam.y += (y - S.box.h / z * 0.15 - S.cam.y) * ease; keepInside();
}
export function playDraw(now, ms) {
  if (S.mode !== "play" || !h || !shown) return;
  const r = Math.min(2, devicePixelRatio || 1), W = Math.round(S.box.w * r), H = Math.round(S.box.h * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const z = S.cam.z * r, X = x => (x - S.cam.x) * z + W / 2, Y = y => (y - S.cam.y) * z + H / 2, t = now / 1000, { x, y } = shown;
  g.clearRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
  for (const s of h.shades) shade(X(s[0]), Y(s[1]), z, t, s[2], s[0]);
  g.globalCompositeOperation = "lighter";
  // the way home, bright once all is found
  const done = h.got >= h.seeds.length, hx = X(h.home[0]), hy = Y(h.home[1] + 3); lamp(hx, hy - z * 3, z * (done ? 16 : 7), "#ffe9a8", done ? 0.55 + 0.2 * Math.sin(t * 3) : 0.22);
  g.strokeStyle = "#ffe9a8"; g.lineWidth = Math.max(1, z * 0.22); for (let n = 0; n < (done ? 3 : 1); n++) { const q = (t * 0.4 + n / 3) % 1; g.globalAlpha = done ? 1 - q : 0.4; g.beginPath(); g.ellipse(hx, hy - (done ? q * z * 12 : 0), z * 6, z * 1.6, 0, 0, 6.29); g.stroke(); } g.globalAlpha = 1;
  for (const s of h.seeds) if (!s[3]) seed(X(s[0]), Y(s[1]) + Math.sin(t * 1.8 + s[0]) * z * 0.7, z, t, COLOR[s[2]]);
  motes = motes.filter(m => m.t < m.long); for (const m of motes) { m.t += ms; m.x += m.vx * ms * 0.03; m.y += m.vy * ms * 0.03; m.vx *= 0.985; m.vy = m.vy * 0.985 + 0.0006 * ms; lamp(X(m.x), Y(m.y), z * 0.9, m.color, 1 - m.t / m.long); }
  if (!h.state || h.state === 1) spirit(X(x), Y(y), z, t, ms, x, y);
  if (h.near && !stopped) enterSign(z, r, X, Y);
  if (!over) arrows(W, H, r, X, Y, done, t);
}
function seed(x, y, z, t, color) {
  lamp(x, y, z * 7, color, 0.5 + 0.15 * Math.sin(t * 2.6 + x)); lamp(x, y, z * 2.6, "#ffffff", 0.9);
  g.save(); g.translate(x, y); g.rotate(t * 0.6); g.fillStyle = color; g.globalAlpha = 0.9; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -z * 2.6); g.quadraticCurveTo(z * 0.5, -z * 0.5, 0, 0); g.quadraticCurveTo(-z * 0.5, -z * 0.5, 0, -z * 2.6); g.fill(); } g.restore();
}
// A drop of light with two leaves for ears; in a body only its glow is left.
function spirit(x, y, z, t, ms, wx, wy) {
  const last = trail[trail.length - 1]; if (!last || Math.hypot(last[0] - wx, last[1] - wy) > 0.8) trail.push([wx, wy, t]); trail = trail.filter(p => t - p[2] < 0.55);
  for (const p of trail) { const a = 1 - (t - p[2]) / 0.55; lamp((p[0] - wx) * z + x, (p[1] - wy) * z + y, z * 2.6 * a, "#ffd98a", 0.28 * a); }
  const strong = 0.45 + 0.55 * h.light / 100, blink = h.hurt > 0 && Math.sin(t * 40) > 0;
  if (h.form) { lamp(x, y, z * 9, "#ffe2a0", 0.34 * strong); return; }
  lamp(x, y, z * 13, "#ffcf7a", 0.42 * strong); if (blink) return;
  g.globalCompositeOperation = "source-over";
  const air = !h.ground, tall = 1 + clamp(-h.vy, -1, 1) * (air ? 0.16 : 0) + (air ? 0 : Math.sin(t * 5) * 0.03), wide = 1 / tall, run = h.ground ? Math.abs(h.vx) : 0, hop = Math.abs(Math.sin(t * 11)) * run * 0.7;
  g.save(); g.translate(x, y - hop * z); g.scale(h.dir * wide * z, tall * z); g.rotate(clamp(Math.abs(h.vx) * 0.16, 0, 0.2));
  for (const s of [-1, 1]) { g.save(); g.translate(s * 0.7 - 0.2, -2.3); g.rotate(s * 0.45 - Math.abs(h.vx) * 0.5 + Math.sin(t * 3 + s) * 0.07 - h.vy * 0.15); g.fillStyle = s < 0 ? "#7fc46d" : "#a5de88"; g.beginPath(); g.moveTo(0, 0.2); g.quadraticCurveTo(1, -1.2, 0, -2.6); g.quadraticCurveTo(-1, -1.2, 0, 0.2); g.fill(); g.restore(); }
  const skin = g.createRadialGradient(0.5, -0.9, 0.2, 0, 0, 3.4); skin.addColorStop(0, "#fffdf2"); skin.addColorStop(0.55, "#ffe9b0"); skin.addColorStop(1, "#f7ab5e");
  g.fillStyle = skin; g.beginPath(); g.moveTo(0, -2.9); g.bezierCurveTo(1.7, -2.6, 2.5, -0.6, 2.3, 1); g.bezierCurveTo(2.1, 2.6, 1.1, 3, 0, 3); g.bezierCurveTo(-1.1, 3, -2.1, 2.6, -2.3, 1); g.bezierCurveTo(-2.5, -0.6, -1.7, -2.6, 0, -2.9); g.fill();
  const shut = t % 3.7 < 0.12 ? 0.12 : 1; g.fillStyle = "#4a2a1c"; for (const e of [0.35, 1.55]) { g.beginPath(); g.ellipse(e, -0.2, 0.33, 0.56 * shut, 0, 0, 6.29); g.fill(); } g.fillStyle = "#fff"; if (shut === 1) for (const e of [0.45, 1.65]) { g.beginPath(); g.arc(e, -0.42, 0.13, 0, 6.29); g.fill(); }
  g.fillStyle = "rgba(255,120,90,.4)"; g.beginPath(); g.ellipse(-0.35, 0.75, 0.4, 0.25, 0, 0, 6.29); g.ellipse(2, 0.75, 0.25, 0.25, 0, 0, 6.29); g.fill();
  g.restore(); g.globalCompositeOperation = "lighter";
}
function shade(x, y, z, t, sees, id) {
  g.save(); g.translate(x, y); g.globalAlpha = 0.85;
  const r = g.createRadialGradient(0, 0, 0, 0, 0, z * 7); r.addColorStop(0, "rgba(12,6,30,.95)"); r.addColorStop(0.45, "rgba(24,12,52,.6)"); r.addColorStop(1, "rgba(24,12,52,0)"); g.fillStyle = r; g.beginPath(); g.arc(0, 0, z * 7, 0, 6.29); g.fill();
  g.fillStyle = "#0d0720"; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 6.283, w = z * (3 + Math.sin(a * 3 + t * 3 + id) * 0.45 + Math.max(0, Math.sin(a)) * (1.4 + Math.sin(a * 7 + t * 6) * 0.8)); g.lineTo(Math.cos(a) * w * 0.85, Math.sin(a) * w); } g.fill();
  g.fillStyle = sees ? "#ff7ab8" : "#a996ff"; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * z, -z * 0.4, z * 0.42, z * (sees ? 0.32 : 0.6), e * -0.35, 0, 6.29); g.fill(); } g.restore(); g.globalAlpha = 1;
}
function enterSign(z, r, X, Y) {
  const a = find(h.near); if (!a) return; const x = X(a.x), y = Y(a.y - a.size * 0.55) - 20 * r, name = `${matchMedia("(pointer: coarse)").matches ? "" : "E  "}${animal(h.near)?.name || ""}`; g.globalCompositeOperation = "source-over";
  g.strokeStyle = COLOR[h.nearSkill]; g.lineWidth = 1.6 * r; g.globalAlpha = 0.8; g.setLineDash([5 * r, 5 * r]); g.lineDashOffset = -performance.now() / 40; g.beginPath(); g.ellipse(X(a.x), Y(a.y), Math.max(12 * r, a.size * z * 0.62), Math.max(10 * r, a.size * z * 0.45), 0, 0, 6.29); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  g.font = `600 ${13 * r}px "Segoe UI", system-ui, sans-serif`; const w = g.measureText(name).width + 22 * r; g.fillStyle = "rgba(12,31,34,.86)"; g.beginPath(); g.roundRect(x - w / 2, y - 13 * r, w, 25 * r, 12 * r); g.fill(); g.fillStyle = "#eaf6f4"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, x, y);
}
function arrows(W, H, r, X, Y, done, t) {
  g.globalCompositeOperation = "source-over"; const goals = done ? [[h.home[0], h.home[1], 0, 0, "#ffe9a8"]] : h.seeds.filter(s => !s[3]).map(s => [...s, COLOR[s[2]]]).sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.y) - Math.hypot(b[0] - h.x, b[1] - h.y)).slice(0, 3), m = 46 * r, low = phone() ? 190 * r : 90 * r;
  goals.forEach((s, n) => { const x = X(s[0]), y = Y(s[1]); if (x > 0 && x < W && y > 0 && y < H) return; const px = clamp(x, m, W - m), py = clamp(y, m + 50 * r, H - low), a = Math.atan2(y - py, x - px), k = (n ? 0.7 : 1) * r; g.save(); g.translate(px, py); g.rotate(a); g.translate(Math.sin(t * 4) * 3 * r, 0); g.globalAlpha = n ? 0.55 : 0.95; g.fillStyle = s[4]; g.shadowColor = "rgba(4,16,20,.7)"; g.shadowBlur = 8 * r; g.beginPath(); g.moveTo(15 * k, 0); g.lineTo(-8 * k, -10 * k); g.lineTo(-3 * k, 0); g.lineTo(-8 * k, 10 * k); g.fill(); g.restore(); });
  g.globalAlpha = 1;
}
