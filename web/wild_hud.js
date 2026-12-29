// What lies over the world of "Sobreviver": life, the bar, the bag, crafting, a chest, the map and the cards.
// It only shows info.wild and sends commands (docs/WILD.md); wild.js holds the game.
import { readyChart } from "./wild_chart.js";
import { S, $, all, esc, clamp, plain, num } from "./state.js";
import { icon } from "./icons.js";
import { send } from "./link.js";
import { iconOf, itemOf } from "./wild_items.js";
import { ATLAS, buildMap, openMap, drawMap, miniMap, mark, markColor } from "./wild_map.js";
import { play, wake } from "./wild_sound.js";
import { onClick, onInput, forget, panel } from "./settings.js";
import { carve } from "./wild_wood.js";
import { status, statusHtml } from "./wild_status.js";

export const root = document.createElement("section"); root.id = "wild"; root.hidden = true; root.setAttribute("aria-label", "Sobreviver");
const coarse = matchMedia("(pointer: coarse)"), GLYPH = {
  heart: "M12 20C5 15 3.500 11.500 3.500 8.700A4.400 4.400 0 0 1 12 7a4.400 4.400 0 0 1 8.500 1.700C20.500 11.500 19 15 12 20Z", meat: "M12 7.500c-1.500-1.700-6.500-1.800-7 3.500-.4 4.500 2.300 9 4.800 9 1 0 1.200-.6 2.200-.6s1.200.6 2.200.6c2.500 0 5.200-4.500 4.800-9-.5-5.300-5.500-5.200-7-3.500ZM12 7.500c0-2 1-3.500 3-4", drop: "M9 16a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM17.500 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM17.500 9.500a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400Z",
  shield: "M12 3.500 19 6v6c0 4.500-3 7-7 8.500C8 19 5 16.500 5 12V6Z", bag: "M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8M6.500 8h11a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 18.500v-9A1.500 1.500 0 0 1 6.500 8ZM8.500 13h7v3.500h-7Z", map: "M4 6.500 9.500 4l5 2.500L20 4v13.500L14.500 20l-5-2.500L4 20ZM9.500 4v13.500M14.500 6.500V20", craft: "m13 7 4 4M4.500 19.500 14 10M12 5.500 14.500 3l6.500 6.500L18.500 12ZM5 5l4 4", sort: "M5 7h14M7.500 12h9M10 17h4", chest: "M4.500 10.500c0-3 1.500-4.500 3.500-4.500h8c2 0 3.500 1.500 3.500 4.500V19h-15ZM4.500 11.500h15M10.500 10h3v3.500h-3Z", use: "M5 19 14.500 9.500M12 5c4-1.500 7 1.500 7 7M12 5l7 7", other: "M8 12.500V6a1.500 1.500 0 0 1 3 0v5m0-6.300a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V14a6.500 6.500 0 0 1-6.500 6.500C7 20.500 6 17 4.500 14.500a1.500 1.500 0 0 1 2.500-1.500L8 14.500",
  down: "M12 5v13M6.500 12.500 12 18l5.500-5.500",
}, glyph = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[n]}"/></svg>`;
const slot = (n, cls = "") => `<button class="slot ${cls}" data-s="${n}"><i></i><b></b><u></u></button>`, range = (a, b, cls) => Array.from({ length: b - a }, (_, k) => slot(a + k, cls)).join("");
root.innerHTML = `
  <div class="vital"><div class="hp" role="meter" aria-label="Vida">${glyph("heart")}<p><i></i><s></s></p><span></span></div><div class="fd" role="meter" aria-label="Fome">${glyph("meat")}<p><i></i></p></div><div class="ar" role="meter" aria-label="Ar" hidden>${glyph("drop")}<p><i></i></p></div><div class="marks"></div><p class="aimfor" aria-live="polite"></p></div>
  <canvas class="compass" width="560" height="68" hidden aria-hidden="true"></canvas>
  <div class="when"><div class="sky"><svg viewBox="0 0 44 26" aria-hidden="true"><path d="M4 23a18 18 0 0 1 36 0"/><circle r="4.500"/></svg><p><b></b><span></span></p></div><button data-do="map" title="Mapa (M)" aria-label="Mapa">${glyph("map")}</button><button data-do="bag" title="Mochila (E)" aria-label="Mochila">${glyph("bag")}</button><button data-do="pause" title="Pausa (Esc)" aria-label="Pausa">${icon("pause")}</button></div>
  <ul class="loot" aria-live="polite"></ul>
  <div class="boss" hidden><b></b><p><i></i></p></div><p class="held" aria-live="polite"></p>
  <div class="bar" role="toolbar" aria-label="Itens à mão"><div class="quiver" role="group" aria-label="Flechas" hidden></div>${slot(45, "off")}${range(0, 10)}</div>
  <div class="stick" aria-label="Andar"><i></i></div><div class="pads"><button data-k="64" aria-label="Interagir">${glyph("other")}</button><button data-k="32" aria-label="Usar">${glyph("use")}</button><button data-k="16" aria-label="Pular">${icon("up")}</button></div>
  <div class="open" hidden>
    <nav><button data-tab="bag">Mochila</button><button data-tab="me">Você</button><button data-tab="craft">Criar</button><button data-tab="chest" hidden>Baú</button><button class="shut" data-do="bag" aria-label="Fechar">${icon("close")}</button></nav>
    <div class="self"><div class="niche"><div class="gear">${range(40, 43, "worn")}</div><canvas class="me" width="240" height="300" aria-hidden="true"></canvas><div class="gear">${range(43, 45, "worn")}${slot(45, "worn off")}</div></div>${statusHtml}</div>
    <div class="mine"><div class="chest" hidden><header><canvas width="80" height="80" aria-hidden="true"></canvas><h2></h2><button data-do="all" title="Pegar tudo" aria-label="Pegar tudo">${glyph("down")}</button></header><div class="slots">${range(100, 130)}</div></div>
      <div class="pack"><header>${glyph("bag")}<h2>Mochila</h2></header><div class="slots">${range(10, 40)}</div><footer><div class="info"></div><button data-do="sort" title="Arrumar" aria-label="Arrumar">${glyph("sort")}</button><button class="slot bin" data-s="-2" title="Jogar fora" aria-label="Jogar fora">${icon("trash")}</button></footer></div></div>
    <div class="craft"><header><label>${icon("search")}<input type="search" placeholder="Criar" aria-label="Buscar o que criar" autocomplete="off"></label><div class="at"></div></header><div class="list"></div></div>
  </div>
  <div class="atlas" hidden>${ATLAS}<button class="shut" data-do="map" aria-label="Fechar mapa">${icon("close")}</button></div>
  <p class="rate" hidden></p><div class="card" hidden></div><div class="tip" hidden></div><canvas class="carry" width="96" height="96" hidden></canvas>`;

let info = null, act = {}, tab = "bag", at = "", carry = null, list = "", drag = null, repeat = 0, heldTimer = 0, lastHand = "", goal = "";
const q = s => $(s, root);
export const isOpen = () => !q(".open").hidden, mapOpen = () => !q(".atlas").hidden, cardOpen = () => !q(".card").hidden;
export const busy = () => isOpen() || mapOpen() || cardOpen();
const urls = new Map(), url = n => { let u = urls.get(n); if (!u) { const c = iconOf(n, 96); if (!c) return ""; u = c.toDataURL(); urls.set(n, u); } return u; };
export function warm() { readyChart(); let n = 0; const all_ = S.catalog.wild.items.length, idle = window.requestIdleCallback || (f => setTimeout(f, 30)); (function next() { if (n >= all_) return; const until = performance.now() + 2; while (n < all_ && performance.now() < until) url(n++); idle(next); })(); }
const at_ = n => n >= 100 ? info?.chest?.items[n - 100] : info?.bag[n], count = n => n > 999 ? "999+" : n > 1 ? n : "";

function paintSlot(b) {
  const n = +b.dataset.s; if (n === -2) return; const v = at_(n), key = v ? v.join() : ""; if (b.dataset.v === key) return; b.dataset.v = key; const [i, c, u] = b.children; i.style.backgroundImage = v ? `url(${url(v[0])})` : ""; c.textContent = v ? count(v[1]) : ""; const item = v && itemOf(v[0]); u.style.cssText = item && v[2] > 0 ? `--w:${1 - v[2]};--c:${v[2] > 0.75 ? "#ff7a59" : v[2] > 0.45 ? "#ffd166" : "#86cf7c"}` : ""; b.setAttribute("aria-label", item ? `${item.name}${v[1] > 1 ? ", " + v[1] : ""}` : "Vazio");
}
const set = (e, v) => { if (e.textContent !== v) e.textContent = v; }, bar = (e, v) => { const t = v.toFixed(3); if (e.dataset.v !== t) { e.dataset.v = t; e.style.setProperty("--v", t); } };

// With a bow in the hand: the arrows at hand, the one that flies next lit.
let shafts = "";
const isArrow = i => /^flecha/.test(itemOf(i)?.key || ""), arrowsOf = w => { const sum = new Map(); w.bag.forEach((v, n) => { if (v && n < 40 && isArrow(v[0])) sum.set(v[0], (sum.get(v[0]) || 0) + v[1]); }); return [...sum].sort((a, b) => a[0] - b[0]); };
function quiver(wild) {
  const h = wild.bag[wild.hand], bow = /^(arco|besta)/.test(h && itemOf(h[0])?.key || ""), list = bow ? arrowsOf(wild) : [], key = bow ? list.join(";") + "|" + wild.arrow : ""; if (key === shafts) return; shafts = key; const e = q(".quiver"); e.hidden = !bow;
  e.innerHTML = list.length ? list.map(([i, n]) => `<button data-arrow="${i}" aria-pressed="${i === wild.arrow}" title="${itemOf(i).name}" aria-label="${itemOf(i).name}, ${n}"><i style="background-image:url(${url(i)})"></i><b>${count(n)}</b></button>`).join("") : "<span>Sem flechas</span>";
}
// The next sort of arrow; false when there is no choice.
export function nextArrow() { const h = info?.bag[info.hand]; if (!h || !/^(arco|besta)/.test(itemOf(h[0])?.key || "")) return false; const l = arrowsOf(info); if (l.length < 2) return false; send(`wild arrow ${l[(l.findIndex(a => a[0] === info.arrow) + 1) % l.length][0]}`); play("click"); return true; }

// What was picked up: a row for each kind, that counts on while more of it comes, newest first.
let had = null; const rows = new Map(), STAY = 5200, MOST = 8;
// A line of words among what was picked up.
function tell(key, words) {
  const n = numberOfKind(key), e = document.createElement("li"); e.innerHTML = `<i style="background-image:url(${url(n)})"></i><span>${esc(words)}</span>`; q(".loot").prepend(e); setTimeout(() => e.remove(), 5200);
}
function loot(bag) {
  const now = new Map(); for (const v of bag) if (v) now.set(v[0], (now.get(v[0]) || 0) + v[1]); const old = had; had = now; if (!old || isOpen()) return;
  for (const [n, c] of now) { const more = c - (old.get(n) || 0), item = itemOf(n); if (more <= 0 || !item) continue;
    let r = rows.get(n); if (r) r.n += more; else { const e = document.createElement("li"); e.innerHTML = `<i style="background-image:url(${url(n)})"></i><span>${esc(item.name)}</span><b></b>`; r = { e, n: more }; rows.set(n, r); q(".loot").prepend(e); }
    r.e.lastChild.textContent = `+${num(r.n)}`; r.e.classList.remove("go", "more"); void r.e.offsetWidth; r.e.classList.add("more"); clearTimeout(r.at); r.at = setTimeout(leave, STAY, n); }
  if (rows.size > MOST) for (const n of [...rows.keys()].slice(0, rows.size - MOST)) leave(n);
}
function leave(n) { const r = rows.get(n); if (!r) return; rows.delete(n); clearTimeout(r.at); r.e.classList.add("go"); setTimeout(() => r.e.remove(), 320); }

// For every new state of the engine.
export function update(wild, world) {
  const slept = info && wild.home && String(wild.home) !== String(info.home || ""); info = wild; loot(wild.bag); if (slept) tell("cama", "Você renasce aqui"); const { me } = wild, life = clamp(me.hp / me.most, 0, 1), hp = q(".hp"); bar(hp, life); set($("span", hp), String(Math.max(0, Math.ceil(me.hp)))); hp.style.setProperty("--m", Math.min(1.7, 0.75 + me.most / 400)); hp.classList.toggle("low", life < 0.28);
  const f = q(".fd"); bar(f, me.food / 100); f.classList.toggle("low", me.food < 18); f.classList.toggle("used", !!me.runs); const a = q(".ar"); a.hidden = me.air > 99; if (!a.hidden) { bar(a, me.air / 100); a.classList.toggle("low", me.air < 30); }
  const buffs = [me.armour > 0 && `<span title="Armadura">${glyph("shield")}${Math.round(me.armour)}</span>`, ...(me.buffs || []).map(([k, p]) => `<span class="buff" style="--v:${p.toFixed(1)};--c:${["", "#b8b0a4", "#8ae0d0", "#ffe88a", "#ff9a4a"][k]}" title="${["", "Pele de pedra", "Pernas leves", "Você brilha", "Protegido do calor"][k]}">${icon(["", "ball", "wind", "seed", "heat"][k])}</span>`), me.soak > 0.3 && `<span class="buff" style="--v:${me.soak.toFixed(1)};--c:#7cc8f4" title="${me.soak > 0.7 ? "Encharcado: seque perto do fogo" : "Roupa molhada"}">${icon("water")}</span>`, me.sick > 0 && `<span class="sick" title="Fogo e roupa seca ajudam. Sopa cura.">${icon("cool")}Resfriado</span>`, Math.abs(me.cold) > 0.45 && `<span class="${me.cold < 0 ? "ice" : "hot"}" title="${me.cold < 0 ? "Frio" : "Calor"}">${icon(me.cold < 0 ? "cool" : "heat")}</span>`].filter(Boolean).join(""), m = q(".marks"); if (m.dataset.v !== buffs) { m.dataset.v = buffs; m.innerHTML = buffs; }
  const u = ((world.time ?? 0.5) + 0.75) % 1, day = u < 0.5, w = (day ? u : u - 0.5) * 2, sky = q(".sky"), c = $("circle", sky), ang = Math.PI * (1 - w); c.setAttribute("cx", (22 + Math.cos(ang) * 18).toFixed(1)); c.setAttribute("cy", (23 - Math.sin(ang) * 18).toFixed(1)); sky.classList.toggle("night", !day); set($("b", sky), `Dia ${wild.day}`); const deep = Math.round(wild.depth * 0.65), biome = S.catalog.wild.biomes.find(b => b.key === wild.biome)?.name; set($("span", sky), wild.layer > 1 ? `${num(Math.max(1, deep))} m abaixo` : wild.layer === 0 && deep < -40 ? `${num(-deep)} m acima` : biome || "");
  for (const b of all(".bar .slot", root)) { paintSlot(b); const is = +b.dataset.s === wild.hand; if (b.classList.contains("on") !== is) { b.classList.toggle("on", is); b.setAttribute("aria-pressed", is); } }
  quiver(wild); const h = at_(wild.hand), name = h ? itemOf(h[0])?.name : "", id = wild.hand + name; if (id !== lastHand) { lastHand = id; const e = q(".held"); e.textContent = name || ""; e.classList.add("on"); clearTimeout(heldTimer); heldTimer = setTimeout(() => e.classList.remove("on"), 1500); }
  const g = wild.goal?.text || ""; if (g !== goal) { const e = q(".aimfor"), first = !goal; if (first) { e.textContent = g; e.classList.toggle("on", !!g); } else { e.classList.add("done"); setTimeout(() => { e.classList.remove("done"); e.textContent = g; e.classList.toggle("on", !!g); }, 1300); } goal = g; }
  const boss = wild.foes.find(o => S.catalog.wild.foes[o[1]]?.way === "boss"), bb = q(".boss"); bb.hidden = !boss; if (boss) { set($("b", bb), S.catalog.wild.foes[boss[1]].name); bar(bb, boss[7]); }
  if (wild.chest && q(".chest").hidden) { toggle(true); tab = coarse.matches && innerWidth < 900 ? "chest" : tab; tabs(); } if (!wild.chest && !q(".chest").hidden) tabs();
  if (isOpen()) { for (const b of all(".open .slot", root)) paintSlot(b); status(q(".self"), info); recipes(); if (carry && !at_(carry.from)) drop(); }
}
function tabs() { const chest = !!info?.chest; q(".chest").hidden = !chest; q("[data-tab=chest]").hidden = !chest; if (!chest && tab === "chest") tab = "bag"; if (chest) { const n = numberOfKind(info.chest.kind), c = q(".chest canvas"), g = c.getContext("2d"), pic = iconOf(n, 80); set(q(".chest h2"), itemOf(n)?.name || "Baú"); g.clearRect(0, 0, 80, 80); if (pic) g.drawImage(pic, 0, 0, 80, 80); } q(".open").dataset.tab = tab; q(".open").classList.toggle("with", chest); all("[data-tab]", root).forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === tab)); }
const numberOfKind = key => S.catalog.wild.items.findIndex(i => i.key === key);
export function toggle(open = !isOpen()) { const o = q(".open"); if (open === !o.hidden) return; o.hidden = !open; root.classList.toggle("busy", busy()); drop(); tip(null); if (open) { if (mapOpen()) toggleMap(false); list = ""; tabs(); if (info) { for (const b of all(".open .slot", root)) paintSlot(b); status(q(".self"), info); recipes(); } } else if (info?.chest) send("wild open 0"); play("click"); }
export function toggleMap(open = !mapOpen()) { q(".atlas").hidden = !open; root.classList.toggle("busy", busy()); if (open) { toggle(false); const p = act.where(); openMap(p.x, p.y); } play("click"); }
export const refreshMap = () => { if (mapOpen()) drawMap(); };
export function closeAll() { had = null; for (const n of [...rows.keys()]) leave(n); toggle(false); toggleMap(false); q(".card").hidden = true; root.classList.remove("busy"); goal = ""; lastHand = ""; q(".aimfor").textContent = ""; q(".aimfor").className = "aimfor"; info = null; for (const b of all(".slot", root)) delete b.dataset.v; }

// ---- making things ----

const have = n => { const item = itemOf(n), ids = item?.any || [n]; let c = 0; for (let k = 0; k < 40; k++) { const v = info.bag[k]; if (v && ids.includes(v[0])) c += v[1]; } return c; };
function recipes() {
  const find = plain(q(".craft input").value.trim()), R = S.catalog.wild.recipes, sign = [find, at, info.can.join(), info.near.join(), info.bag.slice(0, 40).map(v => v ? v[0] + ":" + v[1] : "").join()].join("|"); if (sign === list) return; list = sign;
  const can = new Set(info.can), kinds = ["", ...new Set(R.map(r => r.at).filter(Boolean))]; const tabs_ = kinds.map(k => `<button data-at="${k}" aria-pressed="${k === at}" class="${!k || info.near.includes(k) ? "near" : ""}" title="${k ? esc(itemOf(numberOfKind(k))?.name) : "Tudo"}" aria-label="${k ? esc(itemOf(numberOfKind(k))?.name) : "Tudo"}">${k ? `<i style="background-image:url(${url(numberOfKind(k))})"></i>` : glyph("craft")}</button>`).join(""), place = q(".at"); if (place.dataset.v !== tabs_) { place.dataset.v = tabs_; place.innerHTML = tabs_; }
  const rows = R.map((r, n) => { const item = itemOf(r.out), needs = r.needs.map(([i, c]) => [i, c, have(i)]), got = needs.reduce((s, [, c, h]) => s + Math.min(1, h / c), 0) / needs.length; return { r, n, item, needs, can: can.has(n), rank: can.has(n) ? 3 : item?.key === "bancada" && !info.near.includes("bancada") && !have(r.out) ? 2.9 : got * 2 + (!r.at || info.near.includes(r.at) ? 0.6 : 0), got }; }).filter(o => o.item && (!at || o.r.at === at) && (find ? plain(o.item.name).includes(find) || o.needs.some(([i]) => plain(itemOf(i)?.name || "").includes(find)) : at || o.can || o.got > 0 || !o.r.at)).sort((a, b) => b.rank - a.rank || a.n - b.n).slice(0, 80);
  const box = q(".list"), top = box.scrollTop; box.innerHTML = rows.map(o => `<button data-make="${o.n}" class="${o.can ? "can" : ""}" ${o.can ? "" : "aria-disabled=true"}><i style="background-image:url(${url(o.r.out)})"></i><span><b>${esc(o.item.name)}${o.r.n > 1 ? ` <small>${o.r.n}</small>` : ""}</b><em>${o.needs.map(([i, c, h]) => `<span class="${h >= c ? "ok" : ""}" title="${esc(itemOf(i)?.name)}"><i style="background-image:url(${url(i)})"></i>${h >= c ? c : `${h}/${c}`}</span>`).join("")}${o.r.at && !info.near.includes(o.r.at) ? `<span class="far" title="Precisa de ${esc(itemOf(numberOfKind(o.r.at))?.name)} por perto"><i style="background-image:url(${url(numberOfKind(o.r.at))})"></i></span>` : ""}</em></span></button>`).join("") || `<p>${find ? "Nada com esse nome." : "Junte madeira, pedra e fibra para começar."}</p>`; box.scrollTop = top;
}
const make = n => { if (info?.can.includes(n)) { send(`wild make ${n} 1`); play("craft"); const b = q(`[data-make="${n}"]`); b?.classList.remove("made"); void b?.offsetWidth; b?.classList.add("made"); } };

// ---- moving things ----

function drop() { carry = null; q(".carry").hidden = true; all(".slot.from", root).forEach(b => b.classList.remove("from")); }
function lift(from, n) { const v = at_(from); if (!v) return; drop(); carry = { from, n: n || v[1] }; const c = q(".carry"), g = c.getContext("2d"); g.clearRect(0, 0, 96, 96); g.drawImage(iconOf(v[0], 96), 0, 0); c.hidden = coarse.matches && !drag; q(`.slot[data-s="${from}"]`)?.classList.add("from"); }
function put(to) { const v = at_(carry.from); if (v && to !== carry.from) { if (to === -2) { send(`wild trash ${carry.from} ${carry.n}`); play("close"); } else { send(`wild move ${carry.from} ${to} ${carry.n >= v[1] ? 0 : carry.n}`); play("click"); } } drop(); }
// To the other side with one click: a chest and the bag, what is worn, the bar and the bag.
function quick(from) {
  const v = at_(from), item = v && itemOf(v[0]); if (!item) return; if (info.chest && (from >= 100 || from < 40)) { send(`wild quick ${from}`); play("click"); return; } let places = []; const span = (a, b) => Array.from({ length: b - a }, (_, k) => a + k); if (from >= 40) places = span(10, 40); else if (item.kind === "armour") places = [40 + (item.opt?.at || 0)]; else if (item.kind === "charm") places = [info.bag[43] && !info.bag[44] ? 44 : 43]; else places = from < 10 ? span(10, 40) : span(0, 10);
  let left = v[1]; for (const p of places) { const o = at_(p); if (o && o[0] === v[0] && o[1] < item.stack) { send(`wild move ${from} ${p} ${Math.min(left, item.stack - o[1])}`); left -= Math.min(left, item.stack - o[1]); if (left <= 0) break; } } if (left > 0) { const p = places.length === 1 ? places[0] : places.find(k => !at_(k)); if (p != null) send(`wild move ${from} ${p} ${places.length === 1 ? 0 : left}`); } play("click");
}
// Shift and a held button: every slot of that side the pointer passes goes over, also those between two events.
let sweep = null;
function sweepOver(e) {
  const way = e.getCoalescedEvents?.(); for (const p of way?.length ? way : [e]) { const b = document.elementFromPoint(p.clientX, p.clientY)?.closest?.(".slot"), n = b ? +b.dataset.s : -1; if (n < 0 || n >= 40 && n < 100 || n >= 100 !== sweep.chest || sweep.seen.has(n)) continue; sweep.seen.add(n); quick(n); }
}
const POWER = ["terra", "pedra", "minério de ferro", "ouro", "titânio", "metal duro", "diamante"];
const facts = i => { const o = i.opt || {}; return [o.dmg && `${o.dmg} de dano`, o.def && `${o.def} de armadura`, o.pow != null && i.kind === "tool" && `quebra até ${POWER[o.pow] || "tudo"}`, o.heal && `cura ${o.heal}`, o.eat && `sacia ${o.eat}`].filter(Boolean).join(", "); };
// Over the open bag what a thing is stands in one place, at the foot of the bag; elsewhere it follows the pointer.
function tell_(v) { const i = v && itemOf(v[0]), html = i ? `<b>${esc(i.name)}</b><span>${facts(i)}</span><p>${esc(i.about)}</p>` : "", e = q(".info"); if (e.dataset.v !== html) { e.dataset.v = html; e.innerHTML = html; } }
function tip(v, x, y) { const t = q(".tip"), i = v && itemOf(v[0]); if (isOpen() && !coarse.matches && v) tell_(v); t.hidden = !i || isOpen() || coarse.matches || !!carry; if (!i) return; const f = facts(i); t.innerHTML = `<b>${esc(i.name)}</b>${f ? `<span>${f}</span>` : ""}<p>${esc(i.about)}</p>`; if (!t.hidden) { const w = t.offsetWidth, h = t.offsetHeight; t.style.transform = `translate(${clamp(x + 16, 8, innerWidth - w - 8)}px,${clamp(y + 18 + h > innerHeight ? y - h - 12 : y + 18, 8, innerHeight - h - 8)}px)`; } }

export function buildHud(on) {
  act = on; document.body.append(root); carve(root); buildMap(root, act.marks, act.where, act.places); let last = 0, long = 0;
  root.addEventListener("contextmenu", e => e.preventDefault());
  root.addEventListener("pointerdown", e => {
    wake(); const b = e.target.closest(".slot"), m = e.target.closest("[data-make]"); if (m && e.button === 0 && e.pointerType === "mouse") { const n = +m.dataset.make; make(n); clearTimeout(repeat); repeat = setTimeout(function again() { make(n); repeat = setTimeout(again, 110); }, 420); return; }
    if (!b) { if (carry && !e.target.closest(".self, .mine, .craft, .bar, nav")) { const v = at_(carry.from); if (v && carry.from < 100) send(`wild drop ${carry.from} ${carry.n}`); drop(); } return; } const n = +b.dataset.s; if (!isOpen()) { send(n === 45 ? "wild swap" : `wild slot ${n}`); play("click"); return; } e.preventDefault(); b.releasePointerCapture?.(e.pointerId);
    if (carry) { put(n); return; } const v = at_(n); if (!v) return; if (e.shiftKey && e.button === 0) { sweep = info.chest && { chest: n >= 100, seen: new Set([n]) }; quick(n); tip(null); return; } if (e.button === 2) { lift(n, Math.ceil(v[1] / 2)); follow(e); return; }
    if (coarse.matches) { tell_(v); if (performance.now() - last < 320 && drag?.n === n) { drop(); quick(n); drag = null; return; } last = performance.now(); } drag = { n, x: e.clientX, y: e.clientY, moved: false }; clearTimeout(long); if (coarse.matches) long = setTimeout(() => { if (drag && !drag.moved) { lift(n, Math.ceil(v[1] / 2)); drag = null; } }, 480); lift(n); follow(e); tip(null);
  });
  const follow = e => { const c = q(".carry"); c.style.transform = `translate(${e.clientX - 24}px,${e.clientY - 24}px)`; };
  addEventListener("pointermove", e => { if (root.hidden) return; if (sweep) { if (!(e.buttons & 1) || !e.shiftKey || !info?.chest) sweep = null; else { sweepOver(e); return; } } if (carry) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { drag.moved = true; q(".carry").hidden = false; } follow(e); return; } if (!isOpen()) return; const b = e.target.closest?.(".slot, [data-make]"); tip(b ? b.dataset.make ? [S.catalog.wild.recipes[+b.dataset.make].out] : at_(+b.dataset.s) : null, e.clientX, e.clientY); });
  addEventListener("pointerup", e => { sweep = null; clearTimeout(repeat); clearTimeout(long); if (!drag) return; const d = drag; if (!coarse.matches) drag = null; if (!d.moved || !carry) return; drag = null; const over = document.elementFromPoint(e.clientX, e.clientY), b = over?.closest?.(".slot"); if (b) put(+b.dataset.s); else { if (!over?.closest?.(".self, .mine, .craft, .bar") && carry.from < 100) send(`wild drop ${carry.from} ${carry.n}`); drop(); } });
  root.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || onClick(b)) return; const d = b.dataset; if (d.make != null) { if (e.detail === 0 || coarse.matches) make(+d.make); return; } if (d.at != null) { at = d.at; list = ""; recipes(); return; } if (d.tab) { tab = d.tab; tabs(); return; } if (b.closest(".card")) { act.card(d.do); return; }
    if (d.arrow) { send(`wild arrow ${d.arrow}`); play("click"); b.blur(); return; }
    if (d.do === "bag") toggle(); else if (d.do === "map") toggleMap(); else if (d.do === "pause") act.pause(); else if (d.do === "sort") { send("wild sort"); play("click"); } else if (d.do === "all") { let free = Array.from({ length: 40 }, (_, k) => (k + 10) % 40).filter(k => !info.bag[k]); info.chest?.items.forEach((v, k) => { if (!v) return; const same = info.bag.findIndex((o, n) => n < 40 && o && o[0] === v[0] && o[1] + v[1] <= itemOf(v[0]).stack), to = same >= 0 ? same : free.shift(); if (to != null) send(`wild move ${100 + k} ${to} 0`); }); play("pick"); }
  });
  q(".craft input").oninput = () => { list = ""; recipes(); }; q(".craft input").onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") { if (e.target.value) { e.target.value = ""; list = ""; recipes(); } else e.target.blur(); } if (e.key === "Enter") q(".list button.can")?.click(); };
  root.addEventListener("input", e => { if (e.target.closest(".sets")) onInput(e.target); });
}
export const typing = () => document.activeElement === q(".craft input");
export const mirror = () => isOpen() ? q(".me") : null;

// The pause: planks on a rope, and beside them the world as it was left. Its pages are "", "sets" and "file".
let leaf = "";
export const pausePage = () => leaf;
export function pause(world, page = "") {
  leaf = page; const c = q(".card"), biome = S.catalog.wild.biomes.find(b => b.key === info?.biome)?.name, SIGNS = [["on", "Continuar"], ["map", "Mapa"], ["sets", "Ajustes"], ["file", "Guardar cópia"], ["menu", "Salvar e sair"]];
  if (c.hidden || !c.classList.contains("halt")) { c.className = "card halt"; c.innerHTML = `<nav>${SIGNS.map(([k, n]) => `<button data-do="${k}"><span>${n}</span></button>`).join("")}</nav><article></article>`; }
  $("article", c).innerHTML = page === "sets" ? `<h2>Ajustes</h2>${panel()}` : `<h2>${esc(world.name)}</h2><p class="where">Dia ${info.day}${biome ? `, ${esc(biome)}` : ""}</p><canvas class="mini" aria-label="Arredores já explorados"></canvas>${info.goal?.text ? `<p class="next">${esc(info.goal.text)}</p>` : ""}`;
  all("nav button", c).forEach(b => b.setAttribute("aria-current", b.dataset.do === page)); c.classList.toggle("deep", !!page); c.hidden = false; root.classList.add("busy"); if (!page) { const p = act.where(); miniMap($(".mini", c), p.x, p.y); }
  $(`[data-do="${page || "on"}"]`, c).focus({ preventScroll: true });
}
export function card(title, text, buttons, extra = "") { const c = q(".card"); c.className = "card"; c.innerHTML = `<div><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ""}${extra}<nav>${buttons.map(([k, n]) => `<button data-do="${k}">${n}</button>`).join("")}</nav></div>`; c.hidden = false; root.classList.add("busy"); $("nav button", c).focus({ preventScroll: true }); }
export function closeCard() { forget(); q(".card").hidden = true; root.classList.toggle("busy", busy()); }
export function cardKey(d) { const l = all(".card button", root), n = l.indexOf(document.activeElement); l[(n + d + l.length) % l.length]?.focus(); }

// The compass: where home, the place of death and a boss are, left and right, with a small arrow for the height.
export function compass(marks, me) {
  const c = q(".compass"), far = marks.filter(m => m.kind !== "me" && m.guide && Math.hypot(m.x - me.x, m.y - me.y) > 70); c.hidden = !far.length || busy(); if (c.hidden) return; const g = c.getContext("2d"), W = 560, m = 280; g.clearRect(0, 0, W, 68); const l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0, "rgba(234,246,244,0)"); l.addColorStop(0.5, "rgba(234,246,244,.6)"); l.addColorStop(1, "rgba(234,246,244,0)"); g.fillStyle = l; g.fillRect(0, 33, W, 2.5); g.fillStyle = "#ff7a59"; g.fillRect(m - 1.5, 25, 3, 18);
  for (const o of far) { const dx = o.x - me.x, dy = o.y - me.y, x = m + Math.sign(dx) * Math.min(1, Math.sqrt(Math.abs(dx) / 2600)) * 246; if (Math.abs(dy) > 40) { g.strokeStyle = markColor(o.kind); g.lineWidth = 3.5; g.lineCap = "round"; g.beginPath(); const s = dy > 0 ? 1 : -1; g.moveTo(x - 6, 34 + s * 24); g.lineTo(x, 34 + s * 30); g.lineTo(x + 6, 34 + s * 24); g.stroke(); } mark(g, o.kind, x, 34, 1.7); }
}
