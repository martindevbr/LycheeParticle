// The periodic table: 118 elements in their places, coloured by family, with search and details.
import { S, $, all, esc, plain, num } from "./state.js";
import { icon } from "./icons.js";
import { hold, find } from "./palette.js";

export const FAMILIES = { n: "Não metais", h: "Halogênios", g: "Gases nobres", a: "Alcalinos", b: "Alcalinoterrosos", s: "Semimetais", m: "Outros metais", t: "Metais de transição", l: "Lantanídeos", c: "Actinídeos" };

function cell(z) {       // [column, row] in the table
  if (z === 1) return [1, 1]; if (z === 2) return [18, 1];
  if (z >= 57 && z <= 71) return [z - 57 + 4, 9]; if (z >= 89 && z <= 103) return [z - 89 + 4, 10];
  for (const [first, row, gap] of [[3, 2, 1], [11, 3, 1], [19, 4, 0], [37, 5, 0], [55, 6, 2], [87, 7, 2]]) {
    const size = row < 4 ? 8 : row < 6 ? 18 : 32, k = z - first;
    if (k >= 0 && k < size) return [gap === 1 ? (k < 2 ? k + 1 : k + 11) : gap === 2 ? (k < 2 ? k + 1 : k - 13) : k + 1, row];
  }
}

let family = "", chosen = null;
export function openTable() {
  const sheet = $("#sheet"), list = S.catalog.elements;
  sheet.className = "table"; sheet.setAttribute("aria-label", "Tabela periódica");
  sheet.innerHTML = `
    <header><h2>Tabela periódica</h2><div class="find">${icon("search")}<input type="search" placeholder="Ouro, Au ou 79" aria-label="Buscar elemento" autocomplete="off"></div><button class="close" aria-label="Fechar">${icon("close")}</button></header>
    <div class="fams" role="group" aria-label="Famílias">${Object.entries(FAMILIES).map(([k, n]) => `<button data-fam="${k}" aria-pressed="false"><i class="fam-${k}"></i>${n}</button>`).join("")}</div>
    <div class="scroll"><div class="grid">
      ${list.map(e => { const [x, y] = cell(e.z); return `<button class="el fam-${esc(e.fam)}" data-z="${e.z}" style="grid-area:${y}/${x}" aria-label="${esc(e.name)}, ${esc(e.sym)}, número ${e.z}"><small>${e.z}</small><b>${esc(e.sym)}</b><span>${esc(e.name)}</span></button>`; }).join("")}
      <span class="row" style="grid-area:6/3">57 a 71</span><span class="row" style="grid-area:7/3">89 a 103</span>
      <div class="detail"></div>
    </div></div>
    <footer class="detail"></footer>`;
  const search = $("input", sheet), filter = () => { const q = plain(search.value.trim()); all(".el", sheet).forEach(b => { const e = list[b.dataset.z - 1]; b.classList.toggle("off", !(!family || e.fam === family) || !!q && !(plain(e.name).includes(q) || plain(e.sym) === q || String(e.z) === q)); }); };
  const show = e => {
    chosen = e; all(".el", sheet).forEach(b => b.setAttribute("aria-pressed", +b.dataset.z === e.z));
    const m = find("element", e.sym) || e;
    all(".detail", sheet).forEach(d => { d.innerHTML = `<div class="big fam-${esc(e.fam)}"><small>${e.z}</small><b>${esc(e.sym)}</b></div><div><h3>${esc(e.name)}</h3><p class="fam">${FAMILIES[e.fam] || esc(e.fam)}${e.gas ? ", gás no ambiente" : ""}${m.mass ? ", " + num(m.mass, 2) + " u" : ""}<i class="real" style="background:${esc(e.color)}" title="Cor no mundo"></i></p><p>${esc(e.desc || "Escolha e pinte para ver com o que ele reage.")}</p></div><button class="use">Usar no pincel</button>`; });
  };
  const use = () => { hold(find("element", chosen.sym)); sheet.close(); };
  sheet.onclick = ev => {
    const b = ev.target.closest("button");
    if (ev.target === sheet || b?.classList.contains("close")) return sheet.close();
    if (b?.dataset.fam) { family = family === b.dataset.fam ? "" : b.dataset.fam; all("[data-fam]", sheet).forEach(f => f.setAttribute("aria-pressed", f.dataset.fam === family)); filter(); }
    if (b?.dataset.z) show(list[b.dataset.z - 1]);
    if (b?.classList.contains("use")) use();
  };
  sheet.ondblclick = ev => { if (ev.target.closest(".el")) use(); };
  search.oninput = () => { filter(); const left = all(".el:not(.off)", sheet); if (search.value && left.length) show(list[left[0].dataset.z - 1]); };
  search.onkeydown = ev => { if (ev.key === "Enter" && chosen) use(); if (ev.key === "Escape") { ev.preventDefault(); if (search.value) { search.value = ""; filter(); } else sheet.close(); } };
  // arrows walk over the table
  $(".grid", sheet).onkeydown = ev => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key], z = +ev.target.dataset?.z; if (!move || !z) return;
    ev.preventDefault(); let [x, y] = cell(z);
    for (let k = 0; k < 18; k++) { x += move[0]; y += move[1]; const to = list.find(e => { const c = cell(e.z); return c[0] === x && c[1] === y; }); if (to) { $(`[data-z="${to.z}"]`, sheet).focus(); show(to); return; } }
  };
  family = "";
  show(S.item?.kind === "element" ? list.find(e => e.sym === S.item.key) : chosen || list[78] || list[0]);
  sheet.showModal(); $(".el[aria-pressed=true]", sheet)?.focus();
}
