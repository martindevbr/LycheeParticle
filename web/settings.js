// What a person can set: pictures, sound, keys. One panel with tabs, used by the pause of "Sobreviver" and, in part,
// by the menu. All of it is kept in the browser and works at once.
import { store, tell, all } from "./state.js";
import { volume, setVolume, wake } from "./wild_sound.js";

export const settings = Object.assign({ graphics: "auto", shake: true, speed: 0.25, bright: 1, rate: false }, store.get("settings", {}));
export function setting(id, v) { settings[id] = v; store.set("settings", settings); apply(); tell("settings", settings); }
export function apply() { const f = settings.bright === 1 ? "" : `brightness(${settings.bright})`; for (const c of document.querySelectorAll("#world > canvas")) c.style.filter = f; }

// ---- keys ----

const FIRST = { left: "a", right: "d", up: "w", down: "s", jump: " ", other: "f", bag: "e", map: "m", swap: "r", arrow: "g", leave: "q", run: "shift" };
export const DOES = [["left", "Andar para a esquerda"], ["right", "Andar para a direita"], ["run", "Correr"], ["jump", "Pular"], ["down", "Abaixar, descer"], ["up", "Subir na escada ou corda"], ["other", "Abrir, retirar"], ["bag", "Mochila"], ["map", "Mapa"], ["swap", "Tocha na outra mão"], ["arrow", "Trocar de flecha"], ["leave", "Largar"]];
export const binds = Object.assign({ ...FIRST }, store.get("keys", {}));
const FIXED = [["Botão esquerdo", "Usar, quebrar, colocar"], ["Botão direito", "Abrir, retirar"], ["Ctrl", "Ver onde vai ficar"], ["1 a 0, roda", "Escolher na barra"], ["Ctrl + roda", "Aproximar"]];
const NAMES = { " ": "Espaço", arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓", shift: "Shift", tab: "Tab", enter: "Enter", backspace: "Apagar", capslock: "Caps" }, nameOf = k => NAMES[k] || k.toUpperCase();
export const actionOf = k => Object.keys(binds).find(a => binds[a] === k);
const TAKEN = /^(escape|control|alt|meta|altgraph|dead|process|f\d+|\d)$/;
let asks = null;
// True when the key was meant for the panel: it waits for one to bind.
export function bindKey(e) {
  if (!asks) return false; e.preventDefault(); const k = e.key.toLowerCase(); if (k === "escape") { asks = null; redraw(); return true; } if (TAKEN.test(k)) return true;
  const other = actionOf(k); if (other && other !== asks) binds[other] = binds[asks]; binds[asks] = k; asks = null; store.set("keys", binds); redraw(); return true;
}

// ---- the panel ----

const TABS = [["see", "Gráficos"], ["hear", "Som"], ["keys", "Controles"]], pick = (id, list) => `<div class="pick" data-set="${id}">${list.map(([v, n]) => `<button data-v="${v}" aria-pressed="${String(settings[id]) === String(v)}">${n}</button>`).join("")}</div>`;
const slide = (id, name, v, min, max, kind = "vol") => `<label class="vol"><span>${name}</span><input type="range" min="${min}" max="${max}" step="0.05" value="${v}" data-${kind}="${id}"></label>`, turn = (id, name) => `<label class="switch"><input type="checkbox" data-turn="${id}" ${settings[id] ? "checked" : ""}><span>${name}</span></label>`;
export const GRAPHICS = [["auto", "Automático"], ["high", "Alto"], ["low", "Leve"]];
export const volumes = () => [["all", "Geral"], ["effects", "Efeitos"], ["air", "Ambiente"], ["music", "Música"]].map(([k, n]) => slide(k, n, volume[k], 0, 1)).join("");
const PAGES = {
  see: () => `<h3>Qualidade</h3>${pick("graphics", GRAPHICS)}${slide("bright", "Brilho", settings.bright, 0.7, 1.5, "slide")}${turn("shake", "Tremer a tela em impactos")}${turn("rate", "Mostrar quadros por segundo")}${document.fullscreenEnabled ? `<label class="switch"><input type="checkbox" data-full ${document.fullscreenElement ? "checked" : ""}><span>Tela cheia</span></label>` : ""}`,
  hear: volumes,
  keys: () => `<dl class="keys">${DOES.map(([a, n]) => `<dt><button data-bind="${a}" ${asks === a ? 'class="asks"' : ""} aria-label="${n}: trocar tecla">${asks === a ? "Aperte uma tecla" : nameOf(binds[a])}</button></dt><dd>${n}</dd>`).join("")}${FIXED.map(([k, n]) => `<dt><kbd>${k}</kbd></dt><dd>${n}</dd>`).join("")}</dl>${Object.keys(FIRST).some(a => binds[a] !== FIRST[a]) ? '<button class="plain" data-first>Voltar às teclas originais</button>' : ""}`,
};
let tab = "see", box = null;
export const panel = () => `<section class="sets"><div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-page="${k}" aria-selected="${tab === k}">${n}</button>`).join("")}</div><div class="page">${PAGES[tab]()}</div></section>`;
function redraw() { if (!box?.isConnected) return; const at = document.activeElement?.dataset?.bind; box.outerHTML = panel(); box = document.querySelector(".sets"); if (at) box.querySelector(`[data-bind="${at}"]`)?.focus(); }
// Clicks and slides in the panel; false when they are not for it.
export function onClick(b) {
  if (!b.closest(".sets")) return false; box = b.closest(".sets"); const d = b.dataset;
  if (d.page) { tab = d.page; asks = null; redraw(); box.querySelector(`[data-page="${tab}"]`)?.focus(); } else if (d.v) { setting(b.parentNode.dataset.set, d.v); all("button", b.parentNode).forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (d.bind) { asks = asks === d.bind ? null : d.bind; redraw(); } else if (d.first != null) { Object.assign(binds, FIRST); store.set("keys", binds); redraw(); }
  return true;
}
export function onInput(t) { const d = t.dataset; if (d.vol) { wake(); setVolume(d.vol, +t.value); } else if (d.slide) setting(d.slide, +t.value); else if (d.turn) setting(d.turn, t.checked); else if (d.full != null) { if (t.checked) document.documentElement.requestFullscreen?.().catch(() => { t.checked = false; }); else document.exitFullscreen?.(); } }
export const waits = () => !!asks;
export const forget = () => { asks = null; };
