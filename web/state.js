// What the person has chosen, shared by all modules, and small helpers for the page.
// on(name, f) and tell(name, value) carry the few events between modules: hold, tool, frame, panel.

export const S = {
  catalog: null,
  mode: "create",         // menu, create, wild: see menu.js
  tool: "brush",          // see TOOLS in input.js
  item: null,             // what the brush holds: { kind, key, name, color, ... } of palette.js
  age: 1,                 // of the next animal: 0 young, 1 grown, 2 old
  size: 5, temp: null, block: false,
  scene: "aquario", view: "normal",
  cam: { x: 320, y: 160, z: 2 }, world: { w: 0, h: 0 }, info: null, frame: null,
  box: { w: 1, h: 1 },    // the part of the window that shows the world, in pixels
  life: true,             // the engine does not tell this one
  grew: null,             // the side that grew last and when
  pin: null,              // the place that the lens watches
};

const heard = {};
export const on = (name, f) => (heard[name] ||= []).push(f);
export const tell = (name, value) => (heard[name] || []).forEach(f => f(value));

export const $ = (q, from = document) => from.querySelector(q);
export const all = (q, from = document) => [...from.querySelectorAll(q)];
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const plain = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const num = (v, digits = 0) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: digits });
export const formula = s => esc(s).replace(/(?<=[A-Za-z)])\d+/g, "<sub>$&</sub>");
export const phone = () => innerWidth < 760;

export const store = {
  get(key, or) { try { return JSON.parse(localStorage.getItem("lychee." + key)) ?? or; } catch { return or; } },
  set(key, value) { try { localStorage.setItem("lychee." + key, JSON.stringify(value)); return true; } catch { return false; } },
};

let hiding;
export function toast(text, ms = 4200) {
  const t = $("#toast"); t.textContent = text; t.classList.add("on");
  clearTimeout(hiding); hiding = setTimeout(() => t.classList.remove("on"), ms);
}

// Scenes under a roof have a quiet backdrop instead of sky and hills.
const INDOORS = new Set(["aquario", "laboratorio", "reator", "petri", "circuito", "siderurgica", "playground", "sopa", "vazio", ""]);
export const indoors = () => S.mode !== "wild" && INDOORS.has(S.scene);
