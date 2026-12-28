// The first tabs of the panel: everything that can be put in the world, by category and group, with one
// search over all. An item is { kind, key, name, formula, group, color, desc, ... }; command(item)
// is the line of docs/PROTOCOL.md that puts it at a place.
import { S, $, all, esc, plain, formula, tell, on, store } from "./state.js";
import { icon } from "./icons.js";
import { drawBody, shine, palette as tint } from "./sprites.js";
import { order } from "./studio.js";
import { body } from "./ghost.js";
import { AGES } from "./lengths.js";
import { drawMicrobe, shapeOf } from "./micro.js";
import { openTable, FAMILIES } from "./table.js";

const KINDS = [["matter", "Matéria", "matter"], ["element", "Elementos", "grid"], ["plant", "Plantas", "leaf"], ["animal", "Animais", "paw"], ["microbe", "Micróbios", "germ"], ["body", "Objetos", "ball"]];
const TABS = [...KINDS, ["more", "Mundo", "world"]];
const START = ["agua", "areia", "oleo", "terra", "lava", "sal", "acido", "soda", "fogo"];     // offered first to a new person, if they exist
const GROUPS = {
  minerios: "Minérios",
  liquidos: "Líquidos", rochas: "Rochas e solos", gases: "Gases", quimicos: "Química", combustiveis: "Combustíveis", construcao: "Construção", vida: "Vida", explosivos: "Explosivos", nuclear: "Nuclear", energia: "Energia", dispositivos: "Dispositivos", metais: "Metais",
  selva: "Mata", campo: "Campo", lavoura: "Lavoura", pomar: "Pomar", jardim: "Jardim", agua: "Água", carnivora: "Carnívoras", fungo: "Fungos", deserto: "Deserto", mar: "Mar", recife: "Recife", coral: "Corais",
  terra: "Terra", solo: "Solo", ar: "Ar", aves: "Aves", insetos: "Insetos", mamiferos: "Mamíferos", peixes: "Peixes", repteis: "Répteis", anfibios: "Anfíbios", artico: "Ártico", savana: "Savana", floresta: "Floresta", polar: "Polar",
  light: "Fotossíntese", rot: "Decompositores", fix: "Fixadores de nitrogênio", ferment: "Fermentadores", methane: "Metanogênicos", chemo: "Fontes quentes", hunt: "Caçadores", graze: "Filtradores", tough: "Resistentes", virus: "Vírus", germ: "Doenças",
};
const groupName = g => GROUPS[plain(g)] || (g ? g[0].toUpperCase() + g.slice(1).replace(/_/g, " ") : "Outros");

let items = [], kind = "matter", tab = "matter", group = "", query = "";
const recent = store.get("recent", []);

export const find = (kind, key) => items.find(i => i.kind === kind && i.key === key);
export const byKey = key => key && key !== "ar" ? items.find(i => i.key === key) : null;
export const byName = name => { const n = plain(name); return items.find(i => plain(i.name) === n) || items.find(i => n.startsWith(plain(i.name) + " ") || plain(i.key) === n); };

export function command(item, x, y, n = 1) {
  const at = x.toFixed(1) + " " + y.toFixed(1);
  if (item.kind === "plant") return `plant ${item.key} ${at}`;
  if (item.kind === "animal") return `animal ${item.key} ${n} ${at}`;
  if (item.kind === "microbe") return `microbe ${item.key} ${n} ${at}`;
  if (item.kind === "body") return `body ${item.key} ${at}`;
}
export const paints = item => item.kind === "matter" || item.kind === "element";

// ---- pictures ----

const picture = { matter: drawMatterIcon, animal: drawAnimalIcon, microbe: drawMicrobeIcon, plant: drawPlantIcon, body: drawBodyIcon };
export function swatch(item) {
  if (picture[item.kind]) return `<canvas class="pic" width="92" height="68" data-kind="${item.kind}" data-key="${esc(item.key)}"></canvas>`;
  if (item.kind === "element") return `<i class="sym fam-${esc(item.fam)}">${esc(item.sym)}</i>`;
  return "";
}
// A picture is painted when its place in the list comes into view.
const seen = new IntersectionObserver(list => { for (const { target: c, isIntersecting } of list) { if (!isIntersecting) continue; seen.unobserve(c); if (c.dataset.done) continue; c.dataset.done = 1; const item = find(c.dataset.kind, c.dataset.key); if (item) picture[item.kind](c.getContext("2d"), item); } }, { rootMargin: "240px" });
export function paintPictures(root) {
  seen.disconnect();      // what the list showed before is gone
  for (const c of all("canvas.pic:not([data-done])", root)) seen.observe(c);
}
// Matter as it looks in the world: a heap of grains, a wave, a cloud, a block, or a spark for what does something else.
function drawMatterIcon(g, m) {
  let n = [...m.key].reduce((a, k) => a * 31 + k.charCodeAt(0) | 0, 7) >>> 0 || 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  const c = tint(m.color, m.color), form = m.form, shade = (a, w) => { g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(4,18,22,${-a})`; g.fill(w); };
  if (form === "P") {
    const top = x => 60 - 40 * Math.exp(-(((x - 46) / 21) ** 2)); g.fillStyle = c.a; g.beginPath(); g.moveTo(5, 60); for (let x = 5; x <= 87; x++) g.lineTo(x, top(x)); g.lineTo(87, 60); g.fill();
    for (let k = 0; k < 620; k++) { const x = 5 + rnd() * 82, t = top(x), y = t - 1.5 + rnd() ** 1.3 * (61 - t); g.fillStyle = rnd() < 0.4 ? c.l : rnd() < 0.5 ? c.a : c.d; g.fillRect(x, y, 1.9, 1.9); }
    for (let k = 0; k < 26; k++) { const x = 38 + rnd() * 16; g.fillStyle = c.a; g.fillRect(x, 2 + rnd() * 18, 1.9, 1.9); }
  } else if (form === "L") {
    const wave = (h, w) => { const p = new Path2D(); p.moveTo(8, 58); p.lineTo(8, h); for (let x = 8; x <= 84; x++) p.lineTo(x, h + Math.sin(x * 0.12 + w) * 3.4); p.lineTo(84, 58); p.quadraticCurveTo(84, 64, 76, 64); p.lineTo(16, 64); p.quadraticCurveTo(8, 64, 8, 58); return p; };
    g.fillStyle = c.d; g.fill(wave(22, 2)); const l = g.createLinearGradient(0, 24, 0, 64); l.addColorStop(0, c.l); l.addColorStop(0.35, c.a); l.addColorStop(1, c.d); g.fillStyle = l; g.fill(wave(28, 0));
    g.strokeStyle = "rgba(255,255,255,.62)"; g.lineWidth = 1.8; g.beginPath(); for (let x = 9; x <= 83; x++) g.lineTo(x, 28 + Math.sin(x * 0.12) * 3.4); g.stroke();
    for (const [x, y, r] of [[28, 48, 2.6], [58, 43, 1.8], [66, 53, 3]]) { const b = new Path2D(); b.arc(x, y, r, 0, 7); shade(0.3, b); }
  } else if (form === "G") {
    for (const [x, y, r, a] of [[32, 40, 19, 0.5], [58, 38, 21, 0.5], [45, 26, 18, 0.6], [47, 44, 20, 0.55], [68, 26, 9, 0.35], [24, 24, 8, 0.3]]) { const l = g.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r); l.addColorStop(0, c.l); l.addColorStop(0.5, c.a); l.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = a + 0.25; g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  } else if (form === "R") {
    const b = new Path2D(); b.roundRect(17, 9, 58, 52, 8); const l = g.createLinearGradient(17, 9, 60, 61); l.addColorStop(0, c.l); l.addColorStop(0.45, c.a); l.addColorStop(1, c.d); g.fillStyle = l; g.fill(b); g.save(); g.clip(b);
    for (let k = 0; k < 90; k++) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.10)" : "rgba(4,18,22,.13)"; g.beginPath(); g.ellipse(17 + rnd() * 58, 9 + rnd() * 52, 1 + rnd() * 4, 0.8 + rnd() * 1.6, rnd() * 0.6, 0, 7); g.fill(); }
    g.restore(); g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(24, 10.5); g.lineTo(68, 10.5); g.stroke();
  } else {
    const l = g.createRadialGradient(46, 34, 2, 46, 34, 31); l.addColorStop(0, "#fff"); l.addColorStop(0.22, c.l); l.addColorStop(0.5, c.a); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.beginPath(); g.arc(46, 34, 31, 0, 7); g.fill();
  }
}
function drawAnimalIcon(g, a) {
  const e = 111; order({ s: { key: a.key, shape: a.shape, c1: a.c1, c2: a.c2, size: a.size, group: a.group, birth: a.birth }, e, pose: { ph: 1, go: 0, t: 0.6 } }, p => { if (p) g.drawImage(p.body, 46 - e / 2, 36 - e / 2); });
}
function drawMicrobeIcon(g, m) {
  g.fillStyle = "#0f2a30"; g.beginPath(); g.arc(46, 34, 32, 0, 7); g.fill(); g.clip();
  g.translate(46, 34); g.rotate(-0.35); g.scale(50, 50); drawMicrobe(g, shapeOf(m), m.color, 0.6, 1);
}
function drawBodyIcon(g, b) {
  if (b.n > 6 && b.shape && S.paintBodies) { const p = body(JSON.parse(b.shape), S.paintBodies), k = Math.min(80 / p.c.width, 60 / p.c.height); g.imageSmoothingQuality = "high"; g.drawImage(p.c, 46 - p.c.width * k / 2, 34 - p.c.height * k / 2, p.c.width * k, p.c.height * k); return; }
  g.setTransform(25, 0, 0, 25, 46, b.n === 5 ? 28 : 34); drawBody(g, b.n); shine(g, b.n); }
function drawPlantIcon(g, p) {
  const name = plain(p.name + " " + p.key), c = tint(p.color, "#f3d7dd"), h = [...p.key].reduce((a, k) => a * 31 + k.charCodeAt(0) | 0, 7) >>> 0;
  const leaf = (x, y, l, w, a, f = c.a) => { g.fillStyle = f; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -w, l, 0); g.quadraticCurveTo(l * 0.5, w, 0, 0); g.fill(); g.restore(); };
  const ball = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, stem = (x0, y0, x1, y1, w, f) => { g.strokeStyle = f; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 3, (y0 + y1) / 2, x1, y1); g.stroke(); };
  g.fillStyle = "rgba(234,246,244,.13)"; g.beginPath(); g.ellipse(46, 63, 27, 3.5, 0, 0, 7); g.fill();
  if (/cact|mandacaru|xique|facheiro|coroa-de-frade|palma |opuntia|saguaro/.test(name)) { stem(46, 62, 46, 16, 13, c.a); stem(46, 44, 62, 26, 8, c.a); stem(46, 48, 30, 32, 8, c.d); for (let k = 0; k < 6; k++) ball(44 + k % 2 * 5, 20 + k * 7, 1, c.w); }
  else if (p.group === "fungo" || /cogum|fungo|bolor/.test(name)) { for (const [x, y, r] of [[36, 34, 17], [60, 44, 11]]) { stem(x, 62, x, y, r * 0.45, "#eadccb"); g.fillStyle = c.a; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); g.fill(); ball(x - r * 0.4, y - r * 0.35, r * 0.14, c.w); ball(x + r * 0.25, y - r * 0.45, r * 0.12, c.w); } }
  else if (/coral/.test(name)) { for (const [x, y] of [[26, 26], [38, 12], [52, 16], [66, 28]]) { stem(46, 62, x, y, 7, c.a); stem((46 + x) / 2, (62 + y) / 2, x + 8, y + 10, 5, c.l); } }
  else if (/coqueir|palm|acai|buriti|banan/.test(name)) { stem(44, 62, 48, 22, 5, "#8a6a48"); for (let k = 0; k < 8; k++) leaf(48, 21, 27, 6, k * 0.62 - 3.6, k % 2 ? c.a : c.d); }
  else if (/pinh|abeto|conif|cipreste|araucaria/.test(name)) { stem(46, 62, 46, 40, 5, "#7a5a40"); for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? c.a : c.d; g.beginPath(); g.moveTo(46, 5 + k * 9); g.lineTo(60 + k * 3.5, 26 + k * 10); g.lineTo(32 - k * 3.5, 26 + k * 10); g.fill(); } }
  else if (/regia|lotus|nenuf|ninfe|aguape/.test(name)) { for (const [x, y, r] of [[30, 50, 18], [62, 54, 16]]) { g.fillStyle = c.d; g.beginPath(); g.ellipse(x, y + 2, r, 6, 0, 0, 7); g.fill(); g.fillStyle = c.a; g.beginPath(); g.ellipse(x, y, r, 5.5, 0, 0, 7); g.fill(); } for (let k = 0; k < 7; k++) leaf(46, 46, 21, 5, -Math.PI / 2 + (k - 3) * 0.36, k % 2 ? "#fbe6ea" : "#f0b8c6"); }
  else if (p.group === "agua" || p.group === "mar" || /alga|kelp|sarga/.test(name)) for (let k = 0; k < 5; k++) { const x = 26 + k * 10; stem(x, 63, x + (k % 2 ? 7 : -6), 14 + (k * 13) % 22, 5, k % 2 ? c.a : c.d); }
  else if (p.group === "carnivora") { stem(46, 62, 46, 40, 4, c.d); for (const [x, y, a] of [[46, 38, -1.57], [34, 48, -2.7], [58, 48, -0.45]]) { leaf(x, y, 20, 10, a - 0.4, c.a); leaf(x, y, 20, 9, a + 0.4, "#d84a5c"); } }
  else if (/grama|capim|trigo|arroz|milho|cana|bambu|samamb|musgo/.test(name)) { for (let k = 0; k < 11; k++) leaf(30 + k * 3.3, 63, 30 + (h >> k & 7) * 2.6, 3.4, -Math.PI / 2 + (k - 5) * 0.11, k % 2 ? c.a : c.d); if (/trigo|arroz|milho/.test(name)) for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) ball(34 + k * 12 + (j % 2) * 3, 10 + j * 4 + k % 2 * 6, 2.6, "#e6bf4e"); }
  else if (p.group === "jardim" || /flor|rosa|sempre-viva|girassol|orquid|marga|ipe/.test(name) && p.group !== "selva") { const f = ["#e8506a", "#f6c21c", "#f4f0ea", "#a87be0", "#f08a4c"][h % 5]; for (const [x, y, r] of [[46, 22, 8.5], [28, 38, 6], [64, 36, 6]]) { stem(46, 62, x, y, 2.6, c.d); for (let k = 0; k < 6; k++) ball(x + Math.cos(k * 1.047) * r * 0.85, y + Math.sin(k * 1.047) * r * 0.85, r * 0.6, f); ball(x, y, r * 0.5, "#f2c14a"); } leaf(46, 58, 17, 5, -0.6); leaf(46, 58, 17, 5, -2.5, c.d); }
  else if (p.group === "lavoura") { stem(46, 63, 46, 28, 3, c.d); for (let k = 0; k < 7; k++) leaf(46, 56 - k * 5, 21 - k, 6, k % 2 ? -0.5 : -2.64, k % 3 ? c.a : c.d); }
  else { stem(46, 63, 46, 34, 6, "#7a5a40"); stem(46, 46, 58, 34, 3.5, "#7a5a40"); for (const [x, y, r, f] of [[31, 29, 13, c.d], [61, 29, 13, c.d], [46, 32, 13, c.a], [38, 19, 13, c.a], [54, 18, 12, c.l], [46, 24, 11, c.a]]) ball(x, y, r, f); if (p.group === "pomar") for (const [x, y] of [[36, 22], [54, 30], [48, 15], [60, 20], [30, 32]]) ball(x, y, 3, ["#e2453c", "#f3a02c", "#f0cf3a"][h % 3]); }
}

// ---- the panel ----

export function buildPalette(c) {
  const form = m => typeof m.form === "number" ? "PLGR"[m.form] : m.form || "X";
  items = [
    ...c.materials.map(m => ({ ...m, kind: "matter", form: form(m) })), ...c.presets.map(m => ({ ...m, kind: "matter", form: "X" })),
    ...c.elements.map(e => ({ ...e, key: e.sym, formula: e.sym, group: e.fam, kind: "element" })),
    ...c.plants.map(p => ({ ...p, kind: "plant" })), ...c.animals.map(a => ({ ...a, color: a.c1, kind: "animal" })),
    ...c.microbes.map(m => ({ ...m, group: m.role, kind: "microbe" })), ...c.bodies.map((name, n) => ({ kind: "body", key: String(n), n, name, group: "", color: "#c8b8b0", facts: (c.body_facts || [])[n], shape: (c.body_shapes || [])[n], desc: "" })),
  ];
  const seen = new Set(c.elements.map(e => e.sym));
  items = items.filter(i => i.kind !== "matter" || !seen.has(i.key));       // elements may be listed as materials too
  items.forEach(i => { i.text = plain([i.name, i.key, i.formula, i.kind === "element" ? i.z + " " + (FAMILIES[i.fam] || "") : groupName(i.group), i.desc].join(" ")); });

  $("#palette").innerHTML = `
    <div class="find">${icon("search")}<input type="search" placeholder="Buscar em tudo" aria-label="Buscar em tudo" autocomplete="off" spellcheck="false"></div>
    <div class="groups" role="group" aria-label="Grupos"></div>
    <div class="list" tabindex="-1"></div>`;
  $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<button role="tab" data-tab="${k}" aria-selected="false">${icon(i)}<span>${n}</span></button>`).join("");
  $("#tabs").onclick = e => { const b = e.target.closest("button"); if (b) openTab(b.dataset.tab); };
  $("#tabs").onkeydown = e => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { e.stopPropagation(); const k = (TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length; openTab(TABS[k][0]); $("[aria-selected=true]", $("#tabs")).focus(); } };
  const root = $("#palette"), list = $(".list", root), search = $("input[type=search]", root);
  root.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.group != null) { group = b.dataset.group; show(); }
    else if (b.dataset.key) { hold(find(b.dataset.of, b.dataset.key)); }
    else if (b.dataset.table != null) openTable();
  });
  const peek = e => { const b = e.target.closest?.("[data-key]"); about(b ? find(b.dataset.of, b.dataset.key) : S.item); };
  list.addEventListener("pointerover", peek); list.addEventListener("focusin", peek); list.addEventListener("pointerleave", () => about(S.item));
  search.addEventListener("input", () => { query = plain(search.value.trim()); show(); });
  search.addEventListener("keydown", e => { if (e.key === "Enter") { const b = $("[data-key]", list); if (b) b.click(); } if (e.key === "Escape") { search.value = query = ""; show(); search.blur(); } });
  const hand = $("#hand"), [own, value] = all(".temp input", hand), fixed = $(".fixed", hand);
  own.onchange = value.oninput = () => { value.disabled = !own.checked; S.temp = own.checked && value.value !== "" ? +value.value : null; };
  fixed.onchange = () => { S.block = fixed.checked; };
  S.age = [0, 1, 2].includes(store.get("age")) ? store.get("age") : 1;
  $("#age").innerHTML = AGES.map((name, k) => `<label><input type="radio" name="age" value="${k}"${k === S.age ? " checked" : ""}>${name}</label>`).join("");
  $("#age").onchange = e => { S.age = +e.target.value; store.set("age", S.age); };
  on("hold", () => { mark(); about(S.item); });
  openTab("matter");
}
export function openTab(name) {
  if (name !== tab) { query = $("#palette input[type=search]").value = ""; group = ""; }
  tab = name; const more = name === "more";
  all("#tabs button").forEach(b => { b.setAttribute("aria-selected", b.dataset.tab === name); b.tabIndex = b.dataset.tab === name ? 0 : -1; });
  $("#palette").hidden = more; tell("tab", name);
  if (!more) { kind = name; show(); }
}

function tile(i) {
  return `<button class="item" data-of="${i.kind}" data-key="${esc(i.key)}" aria-pressed="${i === S.item}">${swatch(i)}<span>${esc(i.name)}</span></button>`;
}
function show() {
  const root = $("#palette"), list = $(".list", root), chips = $(".groups", root);
  if (query) {
    chips.innerHTML = "";
    const words = query.split(/\s+/), score = i => plain(i.name).startsWith(query) || plain(i.key) === query ? 0 : plain(i.name).includes(query) ? 1 : 2;
    const hits = items.filter(i => words.every(w => i.text.includes(w))).sort((a, b) => score(a) - score(b));
    list.innerHTML = hits.length ? KINDS.map(k => [k, hits.filter(i => i.kind === k[0])]).sort((a, b) => (a[1].length ? score(a[1][0]) : 9) - (b[1].length ? score(b[1][0]) : 9)).map(([[, name], h]) => { return h.length ? `<h3>${name} <small>${h.length}</small></h3><div class="tiles">${h.slice(0, 80).map(tile).join("")}</div>` : ""; }).join("") : `<p class="none">Nada com esse nome. Tente uma fórmula, um símbolo ou um grupo, como “gases”.</p>`;
  } else {
    const mine = items.filter(i => i.kind === kind), groups = [...new Set(mine.map(i => i.group))].filter(Boolean);
    const label = g => kind === "element" ? FAMILIES[g] || g : groupName(g);
    chips.innerHTML = (groups.length > 1 ? `<button data-group="" aria-pressed="${!group}">Tudo</button>` + groups.map(g => `<button data-group="${esc(g)}" aria-pressed="${g === group}">${esc(label(g))}</button>`).join("") : "");
    const usual = kind === "matter" ? START.map(k => find("matter", k)).filter(Boolean) : [], used = recent.map(([k, key]) => find(k, key)).filter(i => i && i.kind === kind && !usual.includes(i));
    const last = group ? [] : [...used.slice(0, usual.length ? 3 : 9), ...usual];
    list.innerHTML = (kind === "element" ? `<button class="wide" data-table>${icon("grid")}Abrir tabela periódica</button>` : "") + (last.length ? `<h3>À mão</h3><div class="tiles">${last.map(tile).join("")}</div>` : "") +
      (groups.length ? groups : [""]).filter(g => !group || g === group).map(g => `${g ? `<h3>${esc(label(g))} <small>${mine.filter(i => i.group === g).length}</small></h3>` : ""}<div class="tiles">${mine.filter(i => (i.group || "") === g).map(tile).join("")}</div>`).join("");
  }
  list.scrollTop = 0;
  paintPictures(list);
}
function mark() { all(".item", $("#palette")).forEach(b => b.setAttribute("aria-pressed", S.item && b.dataset.key === S.item.key && b.dataset.of === S.item.kind)); }
function about(i) {
  $("#hand .paint").hidden = !S.item || !paints(S.item); $("#size").hidden = !!S.item && !paints(S.item) && S.item.kind !== "microbe";
  $("#age").hidden = S.item?.kind !== "animal";
  const box = $("#held"); if (box.dataset.shown === (i ? i.kind + i.key : "")) return; box.dataset.shown = i ? i.kind + i.key : "";
  box.innerHTML = i ? `${swatch(i)}<div><b>${esc(i.name)}</b>${i.formula ? ` <small>${formula(i.formula)}</small>` : i.size && i.kind === "microbe" ? ` <small>${i.size} µm</small>` : ""}<p title="${esc(i.desc)}">${esc(i.desc)}</p>${(i.facts || []).length ? `<ul>${i.facts.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>` : `<p class="none">Escolha algo para colocar no mundo.</p>`;
  const c = $("canvas", box); if (c) picture[i.kind](c.getContext("2d"), i);
}

export function hold(item, tool = "brush") {
  if (!item) return;
  S.item = item;
  const at = recent.findIndex(([k, key]) => k === item.kind && key === item.key);
  if (at >= 0) recent.splice(at, 1);
  recent.unshift([item.kind, item.key]); recent.length = Math.min(recent.length, 24); store.set("recent", recent);
  tell("hold", item); tell("tool", tool);
}

// The whole panel can be folded, so that the world takes the window.
export function togglePalette(open = document.body.classList.contains("folded")) {
  document.body.classList.toggle("folded", !open);
  const b = $("#fold"); b.innerHTML = icon(open ? "fold" : "unfold"); b.setAttribute("aria-expanded", open); b.title = b.ariaLabel = open ? "Recolher o painel (P)" : "Abrir o painel (P)";
}
export function focusSearch() { togglePalette(true); if (tab === "more") openTab("matter"); tell("tab", tab); $("#palette").hidden = false; $("#palette input[type=search]").focus(); }
