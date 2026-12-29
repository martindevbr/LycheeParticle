// The first screen: the modes of the game over a living world. Each mode has a page beside the list with
// what can be chosen there. Arrows, Enter and Esc work as in any game, and so does a gamepad.
import { S, $, all, on, tell, esc, num, store, phone } from "./state.js";
import { icon, lychee } from "./icons.js";
import { link } from "./link.js";
import { openScene, openScenes, openHelp, sceneStyle, pause, load } from "./panels.js";
import { setTool } from "./input.js";
import { startPlay, stopPlay, PLACES } from "./play.js";
import { startSafari, stopSafari, album } from "./safari.js";

// S.mode: menu, create, play, safari. The page looks at it to know who has the keys and the pointer.
const LABS = ["laboratorio", "vulcao", "reator", "circuito", "siderurgica", "aquario", "aquario_recife", "aquario_amazonico", "playground", "petri", "gota", "sopa", "vazio"];
const WILD = ["paredao", "savana", "floresta", "recife", "amazonia", "cerrado", "pantano", "taiga", "montanha", "campo", "caatinga", "mangue", "outono", "polo", "abismo", "deserto", "restinga", "fazenda", "tundra", "jardim"];
const record = key => store.get("play", {})[key];
const clock = t => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

const MODES = {
  play: {
    name: "Metamorfose", line: "Seja todos os bichos",
    text: "Você é uma pequena luz. Entre no corpo dos animais para nadar, voar e cavar, ache as sete sementes e volte antes que as sombras alcancem você.",
    go: "Começar", keys: () => PLACES,
    note: key => { const r = record(key); return r ? `Melhor: ${clock(r.time)}, ${r.forms} ${r.forms === 1 ? "forma" : "formas"}` : "Ainda não concluído"; },
    start: key => { openScene(key); startPlay(key); },
  },
  create: {
    name: "Criação", line: "O mundo é seu",
    text: "Pinte matéria, plante, solte bichos e provoque desastres. Tudo tem peso, calor e química.",
    go: "Criar aqui", keys: () => WILD, extra: true,
    start: key => { if (key !== S.scene) openScene(key); },
  },
  lab: {
    name: "Laboratório", line: "Experiências prontas",
    text: "Vulcão, reator, circuitos, aquários e lâminas de microscópio, prontos para mexer.",
    go: "Abrir", keys: () => LABS,
    start: key => { if (key !== S.scene) openScene(key); },
  },
  safari: {
    name: "Safári", line: "Fotografe sem tocar",
    text: "Passeie, espere e fotografe. Cada espécie nova entra no seu álbum.",
    go: "Sair a campo", keys: () => WILD,
    note: () => { const n = Object.keys(album()).length; return `${num(n)} de ${num(S.catalog.animals.length)} espécies no álbum`; },
    start: key => { if (key !== S.scene) openScene(key); startSafari(); },
  },
  set: { name: "Ajustes", line: "" },
};
const GRAPHICS = [["auto", "Automático"], ["high", "Alto"], ["low", "Leve"]];
export const settings = Object.assign({ graphics: "auto", shake: true, speed: 0.25 }, store.get("settings", {}));

let mode = "play", chosen = {}, before = null, wait = 0;
// The world behind the menu is the place that was chosen, alive.
function look(key) { clearTimeout(wait); if (!key || key === S.scene || before) return; wait = setTimeout(() => { if (S.mode === "menu" && !root.hidden) openScene(key); }, 450); }
const root = document.createElement("section"); root.id = "title"; root.hidden = true; root.setAttribute("aria-label", "Menu inicial");

function draw() {
  root.innerHTML = `<div class="veil"></div>
    <header>${lychee()}<h1>Lychee<b>Particle</b></h1></header>
    <nav aria-label="Modos">${before ? `<button data-back><b>Continuar</b></button>` : ""}${Object.entries(MODES).map(([k, m]) => `<button data-mode="${k}"><b>${m.name}</b>${m.line ? `<span>${m.line}</span>` : ""}</button>`).join("")}</nav>
    <article></article>`;
  show(mode);
}
function show(k) {
  mode = k; const m = MODES[k], box = $("article", root);
  all("[data-mode]", root).forEach(b => b.setAttribute("aria-current", b.dataset.mode === k));
  if (k === "set") { drawSettings(box); return; }
  const keys = m.keys().filter(x => S.catalog.scenes.some(s => s.key === x)), pics = store.get("pics", {});
  chosen[k] ||= keys.includes(S.scene) ? S.scene : keys[0];
  box.innerHTML = `<p class="about">${m.text}</p>
    <div class="places" role="radiogroup" aria-label="Cenário">${keys.map(x => { const s = S.catalog.scenes.find(q => q.key === x), won = k === "play" && record(x); return `<button role="radio" data-place="${x}" aria-checked="${x === chosen[k]}" tabindex="${x === chosen[k] ? 0 : -1}"><i style="${sceneStyle(x, pics)}"></i><span>${esc(s.name)}</span>${won ? `<em aria-label="Concluído">${icon("seed")}</em>` : ""}</button>`; }).join("")}</div>
    <footer><button class="go">${icon("play")}${m.go}</button>${m.extra ? `<button data-blank>${icon("plus")}Mundo vazio</button><button data-open>${icon("file")}Abrir arquivo</button>` : ""}<p class="note"></p></footer>`;
  const saves = m.extra ? store.get("saves", []) : [];
  if (saves.length) $("footer", box).insertAdjacentHTML("beforebegin", `<div class="kept">${saves.slice(0, 4).map((s, n) => `<button data-save="${n}">${s.pic ? `<img src="${s.pic}" alt="">` : ""}<span>${esc(s.name)}<small>${esc(s.when)}</small></span></button>`).join("")}</div>`);
  mark(); if (S.info) look(chosen[k]);
}
function mark() {
  const m = MODES[mode], key = chosen[mode];
  all("[data-place]", root).forEach(b => { const is = b.dataset.place === key; b.setAttribute("aria-checked", is); b.tabIndex = is ? 0 : -1; });
  const note = $(".note", root); if (note) note.textContent = m.note ? m.note(key) : "";
}
function drawSettings(box) {
  const pick = (id, list) => `<div class="pick" data-set="${id}">${list.map(([v, n]) => `<button data-v="${v}" aria-pressed="${String(settings[id]) === String(v)}">${n}</button>`).join("")}</div>`;
  box.innerHTML = `<div class="settings"><h2>Gráficos</h2>${pick("graphics", GRAPHICS)}<h2>Velocidade ao abrir</h2>${pick("speed", [[0.25, "0,25×"], [0.5, "0,5×"], [1, "1×"]])}<label class="switch"><input type="checkbox" data-shake ${settings.shake ? "checked" : ""}><span>Tremer a tela em impactos</span></label></div><footer><button data-help>${icon("help")}Controles da criação</button></footer>`;
}
function setting(id, v) { settings[id] = v; store.set("settings", settings); tell("settings", settings); }

function go() { clearTimeout(wait); const m = MODES[mode], key = chosen[mode]; close(); if (mode === "create" || mode === "lab") enter("create"); m.start(key); }
// Leaves the menu for a mode; its own module sets the rest up.
export function enter(name) {
  S.mode = name; document.body.dataset.mode = name;
  if (name === "create") { link.speed = settings.speed; setTool("brush"); pause(false); }
}
function close() { clearTimeout(wait); root.hidden = true; before = null; }

export function openMenu(from = null) {
  if (S.mode === "play") stopPlay(); if (S.mode === "safari") stopSafari();
  before = from; S.mode = "menu"; document.body.dataset.mode = "menu"; S.pin = null; $("#card").hidden = true;
  link.speed = 0.25; pause(false); setTool("move"); root.hidden = false; draw();
  (before ? $("[data-back]", root) : $(`[data-mode="${mode}"]`, root)).focus({ preventScroll: true });
}

root.onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.mode) { show(d.mode); if (phone()) $("article", root).scrollIntoView({ behavior: "smooth", block: "start" }); }
  else if (d.back != null) { close(); enter("create"); }
  else if (d.place) { if (chosen[mode] === d.place && e.detail > 1) return go(); chosen[mode] = d.place; mark(); look(d.place); }
  else if (d.blank != null) { close(); enter("create"); openScenes(); }
  else if (d.open != null) { close(); enter("create"); $("#open").click(); }
  else if (d.save) { const s = store.get("saves", [])[d.save]; close(); enter("create"); load(s.text, s.name); }
  else if (d.help != null) openHelp();
  else if (d.v) { const id = b.parentNode.dataset.set; setting(id, id === "speed" ? +d.v : d.v); all("button", b.parentNode).forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (b.classList.contains("go")) go();
};
root.onchange = e => { if (e.target.dataset.shake != null) setting("shake", e.target.checked); };

// One step of the arrows: up and down in the list of modes, all ways among the places.
export function step(dx, dy) {
  const at = document.activeElement, modes = all("nav button", root), places = all("[data-place]", root);
  if (modes.includes(at)) {
    if (dy) { const b = modes[(modes.indexOf(at) + dy + modes.length) % modes.length]; b.focus(); if (b.dataset.mode) show(b.dataset.mode); }
    if (dx > 0) (places.find(p => p.tabIndex === 0) || $("article button", root))?.focus();
  } else if (places.includes(at)) {
    const wide = places.filter(p => p.offsetTop === places[0].offsetTop).length, n = places.indexOf(at) + dx + dy * wide;
    if (dx < 0 && places.indexOf(at) % wide === 0) $(`[data-mode="${mode}"]`, root).focus();
    else if (places[n]) { chosen[mode] = places[n].dataset.place; mark(); places[n].focus(); look(chosen[mode]); }
    else if (dy > 0) $(".go", root).focus();
  } else {
    const list = all("article button, article input", root), n = list.indexOf(at) + dx + dy;
    if (n < 0 || dx < 0 && at.classList.contains("go")) $(`[data-mode="${mode}"]`, root).focus(); else list[Math.min(n, list.length - 1)]?.focus();
  }
}
addEventListener("keydown", e => {
  if (S.mode !== "menu" || root.hidden || $("#sheet").open) return;
  const way = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[e.key.toLowerCase()];
  if (way) { e.preventDefault(); step(...way); }
  else if (e.key === "Enter" && document.activeElement.dataset.place) { e.preventDefault(); go(); }
  else if (e.key === "Escape" && before) { close(); enter("create"); }
});

// The gamepad in the menu: the cross or the stick, A to choose.
let held = 0;
export function menuPad(pad, now) {
  if (S.mode !== "menu" || root.hidden || !pad) return;
  const b = n => pad.buttons[n]?.pressed, x = pad.axes[0] > 0.6 || b(15) ? 1 : pad.axes[0] < -0.6 || b(14) ? -1 : 0, y = pad.axes[1] > 0.6 || b(13) ? 1 : pad.axes[1] < -0.6 || b(12) ? -1 : 0;
  if (!x && !y && !b(0)) { held = 0; return; }
  if (now < held) return;
  held = now + (held ? 170 : 340); if (b(0)) { held = now + 600; const a = document.activeElement; if (a?.dataset.place) go(); else a?.click?.(); } else step(x, y);
}

export function buildMenu() {
  document.body.append(root);
  const b = document.createElement("button"); b.id = "home"; b.title = "Menu inicial"; b.setAttribute("aria-label", "Menu inicial"); b.innerHTML = icon("home"); b.onclick = () => openMenu(true); $("#head").prepend(b);
  on("menu", () => openMenu()); on("again", key => { openScene(key); startPlay(key); });
  tell("settings", settings);
}
export const quietView = t => { S.cam.x += Math.sin(t * 0.05) * 0.012; };      // the world behind the menu drifts slowly
