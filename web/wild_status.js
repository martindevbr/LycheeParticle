// How the person is: what stands beside them in the bag. Only what is true now is said.
import { clamp, num, esc } from "./state.js";
import { itemOf } from "./wild_items.js";

const ROWS = [["hp", "Vida"], ["food", "Comida"], ["air", "Fôlego"], ["warm", "Corpo"], ["soak", "Roupa"]];
export const statusHtml = `<div class="well"><dl class="how">${ROWS.map(([k, n]) => `<div data-how="${k}"><dt>${n}</dt><dd><p><i></i></p><span></span></dd></div>`).join("")}</dl><p class="force"></p><ul class="felt"></ul></div>`;
const step = (v, list) => list.find(([to]) => v <= to)[1];
const warmth = c => step(c, [[-0.75, "Congelando"], [-0.45, "Com frio"], [-0.2, "Fresco"], [0.25, "Bem"], [0.45, "Morno"], [0.75, "Com calor"], [9, "Queimando"]]);
const wetness = s => step(s, [[0.05, "Seca"], [0.3, "Úmida"], [0.7, "Molhada"], [9, "Encharcada"]]);
const BUFFS = ["", ["Pele de pedra", "#c9c1b5"], ["Pernas leves", "#8ae0d0"], ["Você brilha", "#ffe88a"], ["Protegido do calor", "#ff9a4a"]];

export function status(box, wild) {
  const { me } = wild, set = (k, v, text, low) => { const e = box.querySelector(`[data-how=${k}]`), s = clamp(v, 0, 1).toFixed(3); if (e.dataset.v !== s + text) { e.dataset.v = s + text; e.style.setProperty("--v", s); e.querySelector("span").textContent = text; e.classList.toggle("low", !!low); } };
  set("hp", me.hp / me.most, `${Math.max(0, Math.ceil(me.hp))} de ${Math.round(me.most)}`, me.hp < me.most * 0.28); set("food", me.food / 100, step(me.food, [[1, "Faminto"], [18, "Com fome"], [55, "Dá para comer"], [101, "Satisfeito"]]), me.food < 18);
  set("air", me.air / 100, me.air > 99 ? "Cheio" : `${Math.round(me.air)}%`, me.air < 30); set("warm", (me.cold + 1) / 2, me.burning ? "Em chamas" : warmth(me.cold), Math.abs(me.cold) > 0.75 || me.burning); set("soak", me.soak, wetness(me.soak));
  const hand = itemOf(wild.bag[wild.hand]?.[0]), dmg = hand?.opt?.dmg, force = `Proteção <b>${num(Math.round(me.armour))}</b>${dmg ? `<span>${esc(hand.name)} <b>${dmg}</b> de dano</span>` : ""}`, f = box.querySelector(".force"); if (f.dataset.v !== force) { f.dataset.v = force; f.innerHTML = force; }
  const felt = [me.sick > 0 && ["Resfriado: procure fogo, roupa seca ou sopa", "#b9e08a"], me.sick <= 0 && me.soak > 0.7 && ["Seque a roupa no fogo ou no sol", "#7cc8f4"], ...(me.buffs || []).map(([k, left]) => [BUFFS[k][0], BUFFS[k][1], left])].filter(Boolean);
  const html = felt.map(([t, c, left]) => `<li style="--c:${c}">${t}${left != null ? `<i style="--v:${left.toFixed(2)}"></i>` : ""}</li>`).join(""), l = box.querySelector(".felt"); if (l.dataset.v !== html) { l.dataset.v = html; l.innerHTML = html; }
}
