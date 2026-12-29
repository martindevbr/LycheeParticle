// What is behind "Mais" (ambiente, visões, população, caderno, arquivo, tamanho do mundo), the three main
// buttons, the time, the line of state over the world, and the sheets of scenes and help. Each entry of PANELS has a title and draw(root); update(root) runs with new numbers.
import { S, $, all, esc, num, tell, on, store, toast } from "./state.js";
import { icon, lychee } from "./icons.js";
import { link, send, stepOnce } from "./link.js";
import { SCENES } from "./scenes.js";
import { find, swatch, paintPictures, togglePalette, openTab } from "./palette.js";

const SEASONS = ["Primavera", "Verão", "Outono", "Inverno"], WEATHER = ["Natural", "Limpo", "Chuva", "Neve", "Tempestade"], SPEEDS = [0.1, 0.25, 0.5, 1, 2, 4, 8, 16];
const set = (name, value) => send(`set ${name} ${value}`);
const hourOf = t => { const m = Math.floor((t % 1) * 1440); return String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };

// ---- numbers over time ----

let past = [], stats = null, trend = {};
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
function record(s) {
  stats = s;
  past.push([s.plants, sum(s.animals), sum(s.microbes)]);
  if (past.length > 600) past = past.filter((_, k) => k % 2 === 0);
  for (const o of [s.animals, s.microbes, s.species || {}]) for (const k in o) { const t = trend[k] ||= []; t.push(o[k]); if (t.length > 40) t.shift(); }
}
function curve(canvas, values, color) {
  const g = canvas.getContext("2d"), w = canvas.width = canvas.clientWidth * devicePixelRatio, h = canvas.height = canvas.clientHeight * devicePixelRatio, top = Math.max(1, ...values) * 1.1;
  if (values.length < 2) return;
  const X = k => k / (values.length - 1) * (w - 4) + 1, Y = v => h - 2 - v / top * (h - 5);
  g.beginPath(); values.forEach((v, k) => g.lineTo(X(k), Y(v))); g.strokeStyle = color; g.lineWidth = 1.8 * devicePixelRatio; g.lineJoin = "round"; g.stroke();
  g.lineTo(X(values.length - 1), h); g.lineTo(1, h); g.globalAlpha = 0.14; g.fillStyle = color; g.fill();
}

// ---- the panels ----

const slider = (id, label, min, max, step) => `<label class="slide"><span>${label}</span><output></output><input type="range" data-set="${id}" min="${min}" max="${max}" step="${step}"></label>`;
const pick = (id, list) => `<div class="pick" data-pick="${id}">${list.map(([v, n]) => `<button data-v="${v}" aria-pressed="false">${n}</button>`).join("")}</div>`;
const flip = (id, name, desc) => `<label class="switch"><input type="checkbox" data-flip="${id}"><span>${name}<small>${desc}</small></span></label>`;
const UNIT = { gravity: v => num(v, 1) + " m/s²", temp: v => num(v) + " °C", wind: v => (Math.abs(v) < 0.05 ? "calmo" : num(Math.abs(v), 1) + (v > 0 ? " para a direita" : " para a esquerda")), time: hourOf };
let touched = {};      // sliders just moved by hand are not moved back by an older frame

const VIEWS = [["normal", "Normal", "Como os olhos veem"], ["temp", "Temperatura", "Do gelo à lava", ["-30 °C", "13", "56", "3.000"]], ["pressao", "Pressão do ar", "Ventos nascem das diferenças", ["baixa", "", "normal", "alta"]], ["o2", "Oxigênio", "O que bichos e fogo gastam", ["nada", "", "", "muito"]], ["co2", "Gás carbônico", "O que as plantas consomem", ["nada", "", "", "muito"]], ["nutrientes", "Nutrientes", "O adubo do solo e da água", ["pobre", "", "", "rico"]], ["ph", "Acidez", "pH da água e do solo", ["14, base", "9", "5", "0, ácido"]], ["radiacao", "Radiação", "O que os núcleos soltam", ["nada", "", "", "perigosa"]], ["luz", "Luz", "Sol, fogo e lâmpadas", ["escuro", "", "", "claro"]], ["umidade", "Umidade", "Do ar e do solo", ["seco", "", "", "molhado"]], ["eletrica", "Eletricidade", "Por onde passa corrente", ["parada", "", "", "agora"]], ["toxinas", "Toxinas", "Venenos e antibióticos", ["limpo", "", "", "tóxico"]]];

const PANELS = {
  env: {
    title: "Ambiente", icon: "sliders",
    draw(r) {
      r.innerHTML = slider("time", "Hora", 0, 0.999, 0.001) + pick("season", SEASONS.map((n, k) => [k, n])) + pick("weather", WEATHER.map((n, k) => [k, n])) +
        slider("temp", "Temperatura", -60, 80, 1) + slider("wind", "Vento", -4, 4, 0.1) + slider("gravity", "Gravidade", 0, 25, 0.1) + pick("gravity", [[0, "Zero"], [1.6, "Lua"], [9.8, "Terra"], [24.8, "Júpiter"]]) +
        `<div class="flips">${flip("clock", "Relógio", "O dia passa sozinho")}${flip("sealed", "Ecossistema fechado", "Nada entra e nada sai")}${flip("life", "Vida", "Plantas, bichos e micróbios agem")}</div>`;
      const move = (id, v) => { touched[id] = performance.now(); S.info[id] = v; if (id === "life") S.life = !!v; set(id, v); this.update(r); };
      r.oninput = e => { if (e.target.dataset.set) move(e.target.dataset.set, +e.target.value); if (e.target.dataset.flip) move(e.target.dataset.flip, e.target.checked ? 1 : 0); };
      r.onclick = e => { const b = e.target.closest("[data-v]"); if (b) move(b.parentNode.dataset.pick, +b.dataset.v); };
    },
    update(r) {
      const i = S.info, fresh = id => performance.now() - (touched[id] || -9e9) < 500;
      all("[data-set]", r).forEach(x => { const id = x.dataset.set, v = i[id] ?? 0; if (!fresh(id) && document.activeElement !== x || document.activeElement !== x) x.value = v; $("output", x.parentNode).textContent = UNIT[id](v); });
      all("[data-pick]", r).forEach(p => all("button", p).forEach(b => b.setAttribute("aria-pressed", Math.abs((i[p.dataset.pick] ?? 0) - b.dataset.v) < 0.05)));
      all("[data-flip]", r).forEach(x => { if (!fresh(x.dataset.flip)) x.checked = x.dataset.flip === "life" ? S.life : !!i[x.dataset.flip]; });
    },
  },
  view: {
    title: "Modos de ver", icon: "eye",
    draw(r) { r.innerHTML = `<div class="views">${VIEWS.map(([k, n, d]) => `<button data-view="${k}" aria-pressed="${k === S.view}"><b>${n}</b><small>${d}</small></button>`).join("")}</div>`; r.onclick = e => { const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view); }; },
  },
  life: {
    title: "População", icon: "paw",
    draw(r) {
      r.innerHTML = `<div class="curves">${[["Plantas"], ["Animais"], ["Micróbios"]].map(([n]) => `<figure><figcaption>${n}<b></b></figcaption><canvas></canvas></figure>`).join("")}</div><dl class="facts"></dl><p class="none">Os gases são comparados com o ar de hoje, que é 100 %.</p><h3>Espécies vivas</h3><div class="alive"></div>`;
      r.onclick = e => { const b = e.target.closest("[data-find]"); if (b) tell("follow", b.dataset.find); };
      if (stats) this.stats(r); else $(".alive", r).innerHTML = `<p class="none">A primeira contagem chega em instantes.</p>`;
    },
    stats(r) {
      const last = past[past.length - 1], colors = ["#86cf7c", "#ff9a7d", "#9fc3f5"];
      all(".curves figure", r).forEach((f, k) => { $("b", f).textContent = num(last[k]); curve($("canvas", f), past.map(p => p[k]), colors[k]); });
      $(".facts", r).innerHTML = [["Oxigênio", num(stats.o2 * 100) + " %"], ["Gás carbônico", num(stats.co2 * 100) + " %"], ["Água", num(stats.water)], ["Temperatura média", num(stats.t, 1) + " °C"], ["Nascimentos", num(stats.births)], ["Mortes", num(stats.deaths)], ["Fissões", num(stats.fissions)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
      const rows = [["animal", stats.animals], ["plant", stats.species], ["microbe", stats.microbes]].flatMap(([kind, o]) => Object.entries(o || {}).filter(([, n]) => n > 0).map(([key, n]) => ({ kind, key, n, item: find(kind, key) }))).sort((a, b) => (a.kind > b.kind) - (a.kind < b.kind) || b.n - a.n), box = $(".alive", r), at = r.scrollTop;
      const names = rows.map(x => x.key).join(); if (box.dataset.names !== names) { box.dataset.names = names; box.innerHTML = rows.map(x => `<button ${x.kind === "animal" ? `data-find="${esc(x.key)}" title="Levar a vista até um"` : "disabled"}>${x.item ? swatch(x.item) : "<i></i>"}<span>${esc(x.item?.name || x.key)}</span><canvas class="mini"></canvas><b></b></button>`).join("") || `<p class="none">Nada vivo por aqui ainda. Plante algo ou solte uns micróbios na água.</p>`; paintPictures(box); r.scrollTop = at; }
      all("button", box).forEach((b, k) => { $("b", b).textContent = num(rows[k].n); curve($(".mini", b), trend[rows[k].key] || [], colors[{ plant: 0, animal: 1, microbe: 2 }[rows[k].kind]]); });
    },
  },
  notes: {
    title: "Caderno", icon: "book",
    draw(r) {
      const found = Object.entries(notes.found).sort((a, b) => b[1] - a[1]);
      r.innerHTML = `<div class="score"><div><b>${num(found.length)}</b><span>${found.length === 1 ? "substância formada" : "substâncias formadas"} em reações</span></div><div><b>${num(notes.facts.length)}</b><span>${notes.facts.length === 1 ? "acontecimento" : "acontecimentos"}</span></div></div>` +
        (found.length ? `<div class="found">${found.map(([k, n]) => `<span title="${num(n)} ${n === 1 ? "vez" : "vezes"}">${esc(k)}</span>`).join("")}</div>` : `<p class="none">Junte duas substâncias e veja se algo acontece. Cada fórmula nova fica guardada aqui.</p>`) +
        `<h3>Agora</h3><ol class="log">${log.map(l => `<li><time>${l.at}</time>${esc(l.text)}</li>`).join("") || "<li>Nada ainda.</li>"}</ol>`;
    },
  },
  file: {
    title: "Arquivo", icon: "file",
    draw(r) {
      const saves = store.get("saves", []);
      r.innerHTML = `<div class="acts"><button data-do="keep">${icon("plus")}Guardar aqui</button><button data-do="down">${icon("file")}Salvar em arquivo</button><button data-do="open">${icon("book")}Abrir arquivo</button><button data-do="photo">${icon("camera")}Foto em PNG</button></div>
        <h3>Guardados neste navegador</h3><div class="saves">${saves.map((s, k) => `<div><button data-load="${k}">${s.pic ? `<img src="${s.pic}" alt="">` : ""}<span><b>${esc(s.name)}</b><small>${esc(s.when)}</small></span></button><button data-drop="${k}" aria-label="Apagar ${esc(s.name)}">${icon("trash")}</button></div>`).join("") || `<p class="none">Nenhum mundo guardado.</p>`}</div>`;
      r.onclick = e => {
        const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
        if (d.do === "keep" || d.do === "down") { saving = d.do; send("save"); }
        if (d.do === "open") $("#open").click(); if (d.do === "photo") tell("photo");
        if (d.load) { load(saves[d.load].text, saves[d.load].name); } if (d.drop) { saves.splice(d.drop, 1); store.set("saves", saves); this.draw(r); }
      };
    },
  },
  size: {
    title: "Tamanho do mundo", icon: "world",
    draw(r) {
      r.innerHTML = `<p class="none">O mundo cresce para o lado que você quiser, e a paisagem continua dali. Os mesmos sinais de mais aparecem nas bordas dele.</p><div class="cross">${SIDES.map(([k, , name]) => `<button data-grow="${k}" class="to-${k}" aria-label="${name}" title="${name}">${icon("plus")}</button>`).join("")}<b></b></div><h3>Quanto cresce por toque</h3><div class="pick">${[32, 64, 128].map(n => `<button data-step="${n}">${n} células</button>`).join("")}</div>`;
      r.onclick = e => { const d = e.target.closest("button")?.dataset; if (d?.grow) grow(d.grow); if (d?.step) { growBy = +d.step; this.update(r); } };
    },
    update(r) { const { w, h } = S.world; $(".cross b", r).textContent = `${num(w)} × ${num(h)}`; all("[data-grow]", r).forEach(b => { b.disabled = !canGrow(b.dataset.grow); }); all("[data-step]", r).forEach(b => b.setAttribute("aria-pressed", +b.dataset.step === growBy)); },
  },
};

// ---- a larger world ----

export const SIDES = [["left", "Esquerda", "Expandir para a esquerda"], ["right", "Direita", "Expandir para a direita"], ["up", "Cima", "Expandir para cima"], ["down", "Baixo", "Expandir para baixo"]];
let growBy = 64;
export const canGrow = side => side === "left" || side === "right" ? S.world.w < 2048 : S.world.h < 768;
export function grow(side) { if (canGrow(side)) { send(`grow ${side} ${growBy}`); S.grew = [side, performance.now()]; } else toast("O mundo já tem o maior tamanho possível nesse sentido."); }

let open = null, saving = "", more = false;
export function openPanel(name) {      // a page of "Mais"; the same name again goes back to its list
  open = name === open ? null : name;
  if (open) { togglePalette(true); if (!more) { const n = open; openTab("more"); open = n; } }
  const side = $("#side"); side.hidden = !open; $("#more").hidden = !more || !!open;
  if (!open) return;
  side.innerHTML = `<header><button class="back" aria-label="Voltar">${icon("back")}</button><h2>${PANELS[open].title}</h2></header><div class="body"></div>`;
  $(".back", side).onclick = () => openPanel(open);
  const r = $(".body", side); PANELS[open].draw(r); PANELS[open].update?.(r); side.scrollTop = 0;
}
on("tab", name => { more = name === "more"; open = null; $("#side").hidden = true; $("#more").hidden = !more; });
export const panelOpen = () => open;

export function setView(name) {
  S.view = name; send("view " + name);
  const [, title, , marks] = VIEWS.find(v => v[0] === name), box = $("#legend");
  all("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === name));
  box.hidden = !marks; if (marks) box.innerHTML = `<b>${title}</b><i></i><div>${marks.map(m => `<span>${m}</span>`).join("")}</div><button aria-label="Voltar à visão normal">${icon("close")}</button>`;
  if (marks) $("button", box).onclick = () => setView("normal");
}

// ---- notes of what was found ----

const notes = store.get("notes", { found: {}, facts: [] }), log = []; let dirty = false;
function note(info) {
  for (const [, , text] of info.labels || []) { if (!notes.found[text]) log.unshift({ at: hourOf(info.time), text: "Primeira vez: " + text }); notes.found[text] = (notes.found[text] || 0) + 1; dirty = true; }
  for (const text of info.news || []) { log.unshift({ at: hourOf(info.time), text }); if (!notes.facts.includes(text)) notes.facts.push(text); if (notes.facts.length > 500) notes.facts.shift(); dirty = true; }
  if (log.length > 120) log.length = 120;
}
setInterval(() => { if (!dirty) return; dirty = false; store.set("notes", notes); if (open === "notes") PANELS.notes.draw($("#side .body")); }, 1000);

// ---- saves ----

export function saved(text) {
  const when = new Date(), name = S.catalog.scenes.find(s => s.key === S.scene)?.name || "Mundo";
  if (saving === "down") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = `${S.scene || "mundo"}-${when.toISOString().slice(0, 16).replace(/[T:]/g, "-")}.lychee`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Mundo salvo em arquivo."); return; }
  const list = store.get("saves", []); list.unshift({ name, when: when.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }), text, pic: thumb() });
  if (store.set("saves", list)) toast("Mundo guardado neste navegador."); else toast("Não coube no navegador. Salve em arquivo.");
  if (open === "file") PANELS.file.draw($("#side .body"));
}
export function load(text, name = "Mundo") { send("load " + text.trim()); S.scene = ""; $("#scene span").textContent = name; tell("scene"); toast("Mundo aberto."); }
$("#open").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (f) load(await f.text(), f.name.replace(/\.\w+$/, "")); };
let mapOf = () => null; export const useMap = f => { mapOf = f; };
function thumb() { const m = mapOf(); if (!m) return ""; const c = document.createElement("canvas"); c.width = 176; c.height = 88; const s = Math.max(176 / m.width, 88 / m.height); const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(m, (176 - m.width * s) / 2, (88 - m.height * s) / 2, m.width * s, m.height * s); return c.toDataURL("image/jpeg", 0.8); }

// ---- scenes and help ----

let seenAt = 0;
export function openScene(key) {
  S.scene = key; S.pin = null; S.life = true; past = []; trend = {}; stats = null; seenAt = performance.now() + 3500;
  send(`scene ${key} ${Math.random() * 1e6 | 0 || 1}`); if (S.info && S.info.pace !== 1) set("pace", S.info.pace ?? 1); if (S.view !== "normal") send("view " + S.view);
  $("#scene span").textContent = S.catalog.scenes.find(s => s.key === key)?.name || key;
  tell("scene");
}
// scenes.jpg has a picture of each scene, 5 in a row, in the order of scenes.js; others show the last visit.
export const sceneStyle = (key, pics) => { const n = SCENES.indexOf(key), rows = Math.ceil(SCENES.length / 5); return n >= 0 ? `background:url(scenes.jpg) ${n % 5 * 25}% ${(n / 5 | 0) / Math.max(1, rows - 1) * 100}% / 500% ${rows * 100}%` : pics[key] ? `background-image:url(${pics[key]})` : ""; };
export function openScenes() {
  const sheet = $("#sheet"), pics = store.get("pics", {}); sheet.className = "scenes"; sheet.setAttribute("aria-label", "Cenas");
  sheet.innerHTML = `<header><h2>Cenas</h2><button class="close" aria-label="Fechar">${icon("close")}</button></header><div class="scroll"><div class="cards">${S.catalog.scenes.map(s => `<button data-scene="${esc(s.key)}" ${s.key === S.scene ? 'aria-current="true"' : ""}><i style="${sceneStyle(s.key, pics)}"></i><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></button>`).join("")}</div>
    <form class="blank"><b>Mundo vazio</b><label>Tamanho <select><option value="320 192">Pequeno, 320 × 192</option><option value="640 320" selected>Médio, 640 × 320</option><option value="1280 384">Grande, 1280 × 384</option></select></label><button>Criar</button></form></div>`;
  sheet.onclick = e => { const b = e.target.closest("button"); if (e.target === sheet || b?.classList.contains("close")) sheet.close(); if (b?.dataset.scene) { openScene(b.dataset.scene); sheet.close(); } };
  sheet.ondblclick = null;
  $(".blank", sheet).onsubmit = e => { e.preventDefault(); send("new " + $("select", sheet).value); S.scene = ""; past = []; trend = {}; $("#scene span").textContent = "Mundo vazio"; tell("scene"); sheet.close(); };
  sheet.showModal();
}
export function openHelp() {
  const sheet = $("#sheet"), keys = list => list.map(([k, t]) => `<div><dt>${k.split(" ").map(x => `<kbd>${x}</kbd>`).join("")}</dt><dd>${t}</dd></div>`).join(""); sheet.className = "help"; sheet.setAttribute("aria-label", "Ajuda");
  sheet.innerHTML = `<header><h2>Ajuda</h2><button class="close" aria-label="Fechar">${icon("close")}</button></header><div class="scroll"><p>Escolha algo no painel e solte no mundo. Cada célula tem temperatura e composição próprias, e as reações acontecem quando as substâncias se encontram. A lupa mostra os micróbios; bem perto, eles também aparecem. Os sinais de mais nas bordas aumentam o mundo.</p><div class="cols">
    <section><h3>Vista</h3><dl>${keys([["Rolar", "Aproximar e afastar"], ["Arrastar", "Com o botão direito ou do meio, mover"], ["← ↑ ↓ →", "Mover"], ["PgUp PgDn", "Aproximar e afastar"], ["0", "Ver o mundo inteiro"]])}</dl><p class="touch">No toque, use dois dedos para mover e aproximar.</p></section>
    <section><h3>Tempo</h3><dl>${keys([["Espaço", "Pausar e continuar"], ["S", "Um passo"], ["− +", "Mais devagar e mais rápido"], ["1 a 8", "Velocidade, de 0,1 a 16 vezes"]])}</dl><h3>Paleta</h3><dl>${keys([["/", "Buscar em tudo"], ["P", "Recolher ou abrir o painel"], ["T", "Tabela periódica"], ["I", "Pegar o que está sob o ponteiro"], ["[ ]", "Tamanho do pincel"], ["Z", "Virar o bicho antes de pôr"]])}</dl></section>
    <section><h3>Ferramentas</h3><dl>${keys([["B", "Pincel"], ["G", "Pegar bichos e objetos, tocar em plantas e chaves"], ["C", "Alimentar os bichos"], ["A", "Pescar"], ["L", "Lupa: clique para fixar"], ["X", "Borracha"], ["H", "Mover a vista"], ["M", "Mexer"], ["V", "Vento"], ["Q", "Aquecer"], ["E", "Esfriar"], ["F", "Faísca"], ["N", "Nêutrons"], ["R", "Laser"], ["W", "Regar"], ["U", "Adubar"]])}</dl></section></div></div>`;
  sheet.onclick = e => { if (e.target === sheet || e.target.closest(".close")) sheet.close(); }; sheet.ondblclick = null;
  sheet.showModal();
}

// ---- the bar of time and the menu ----

const times = v => num(v, 2) + "×";
export function setSpeed(v) { link.speed = v; short = 0; $("#pace p").hidden = true; pause(false); }
// One step faster or slower, from the keyboard.
export const faster = d => setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(link.speed) + d))]);
let short = 0;
// Says so when the engine stays behind the chosen speed for a while.
export function reach() {
  const behind = !link.paused && link.speed >= 1 && link.real < link.speed * 0.85, p = $("#pace p"); short = Math.max(0, Math.min(5, short + (behind ? 1 : -1)));
  if (short === 5) { p.hidden = false; p.textContent = `Este mundo é grande: o motor chega a ${num(link.real, 1)}×.`; } else if (!short) p.hidden = true;
}
function setPace(v) { S.info.pace = v; touched.pace = performance.now(); set("pace", v); showPace(); }
function showPace() { const p = $("#lively"), v = S.info?.pace ?? 1; if (performance.now() - (touched.pace || -9e9) > 600 && document.activeElement !== p || p.value === "") p.value = v; $("output", p.parentNode).textContent = times(v); }
export function pause(v = !link.paused) { link.paused = v; drawTime(); }
function drawTime() {
  const b = $("#mains [data-pause]"); b.innerHTML = icon(link.paused ? "play" : "pause"); b.title = b.ariaLabel = link.paused ? "Continuar (espaço)" : "Pausar (espaço)"; document.body.classList.toggle("paused", link.paused);
  $("#speed").textContent = times(link.speed); const k = SPEEDS.indexOf(link.speed); $("#pace [data-d='-1']").disabled = k === 0; $("#pace [data-d='1']").disabled = k === SPEEDS.length - 1;
}
export function buildPanels() {
  $("#scene").innerHTML = lychee() + `<span></span>` + icon("down"); $("#scene").onclick = openScenes;
  $("#fold").onclick = () => togglePalette(); togglePalette(true);
  $("#mains").innerHTML = `<button data-pause></button><button data-step title="Avançar um passo (S)" aria-label="Avançar um passo">${icon("step")}</button>`;
  $("#mains").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.pause != null) pause(); else { pause(true); stepOnce(); } };
  $("#pace").innerHTML = `<button data-d="-1" title="Mais devagar (−)" aria-label="Mais devagar">${icon("minus")}</button><output id="speed" title="Velocidade"></output><button data-d="1" title="Mais rápido (+)" aria-label="Mais rápido">${icon("plus")}</button><p hidden></p>`;
  $("#pace").onclick = e => { const b = e.target.closest("button"); if (b) faster(+b.dataset.d); };
  $("#beat").innerHTML = `<label class="slide"><span>Ritmo dos animais</span><output></output><input id="lively" type="range" min="0.25" max="3" step="0.25"></label>`; $("#lively").oninput = e => setPace(+e.target.value); showPace();
  $("#menu").innerHTML = Object.entries(PANELS).map(([k, p]) => `<button data-panel="${k}">${icon(p.icon)}<span>${p.title}</span></button>`).join("") + `<button data-help>${icon("help")}<span>Ajuda</span></button>`;
  $("#menu").onclick = e => { const b = e.target.closest("button"); if (b?.dataset.panel) openPanel(b.dataset.panel); else if (b) openHelp(); };
  $("#edges").innerHTML = SIDES.map(([k, , name]) => `<button data-grow="${k}" aria-label="${name}" title="${name}" hidden>${icon("plus")}</button>`).join("");
  $("#edges").onclick = e => { const b = e.target.closest("button"); if (b) grow(b.dataset.grow); };
  drawTime();
}
export const speedKey = k => SPEEDS[k - 1] && setSpeed(SPEEDS[k - 1]);

let turn = 0;
export function newFrame(info) {
  note(info);
  if (info.stats) { record(info.stats); if (open === "life") PANELS.life.stats($("#side .body")); }
  if (turn++ % 10) return;
  if (stats && !link.paused || !$("#status b").textContent) { const kinds = new Set(info.animals.filter(a => a[7] !== 5).map(a => a[1])).size, n = info.animals.length, p = stats?.plants || 0;
    $("#status b").textContent = [n ? `${num(n)} ${n === 1 ? "animal" : "animais"}${kinds > 1 ? ` de ${kinds} espécies` : ""}` : "", p ? `${num(p)} ${p === 1 ? "planta" : "plantas"}` : ""].filter(Boolean).join(", ") + (n || p ? ". " : "") + `${num(info.temp)} °C, ${hourOf(info.time)}, ${(SEASONS[info.season] || "").toLowerCase()}`; }
  showPace(); if (open === "env" || open === "size") PANELS[open].update($("#side .body"));
  if (seenAt && performance.now() > seenAt && S.scene) { seenAt = 0; const pics = store.get("pics", {}); if (S.view === "normal" && !SCENES.includes(S.scene)) { pics[S.scene] = thumb(); store.set("pics", pics); } }
}
