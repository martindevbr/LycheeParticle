// The mode "Safári": nothing can be changed, only looked at and photographed. A photograph counts when an
// animal is well in the frame; each new species goes into the album, which stays in this browser.
import { S, $, on, tell, esc, num, store } from "./state.js";
import { icon } from "./icons.js";
import { link } from "./link.js";
import { setTool } from "./input.js";
import { pause } from "./panels.js";

export const album = () => store.get("album", {});
let picture = null, lens = null;
export const useCamera = shot => { picture = shot; };

const box = document.createElement("div"); box.id = "safari"; box.hidden = true;
box.innerHTML = `<header><button data-menu aria-label="Menu inicial" title="Menu inicial">${icon("home")}</button><p></p><button data-album>${icon("book")}<span>Álbum</span></button></header><div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div><button class="shot" aria-label="Fotografar" title="Fotografar (espaço)">${icon("camera")}</button><figure class="print" hidden><img alt=""><figcaption></figcaption></figure>`;
document.body.append(box);

export function startSafari() {
  S.mode = "safari"; document.body.dataset.mode = "safari"; link.speed = 0.5; pause(false); setTool("move"); box.hidden = false; count();
}
export function stopSafari() { box.hidden = true; }
function count() { $("header p", box).textContent = `${num(Object.keys(album()).length)} de ${num(S.catalog.animals.length)} espécies`; }

// Who is in the middle of the frame, and its name under it.
export function safariFrame() {
  if (S.mode !== "safari" || !S.info) return;
  const half = Math.min(S.box.w, S.box.h) * 0.3 / S.cam.z; lens = null; let best = 1;
  for (const a of S.info.animals) { if (a[6] === 5) continue; const d = Math.max(Math.abs(a[2] - S.cam.x), Math.abs(a[3] - S.cam.y)) / half; if (d < best && a[5] * S.cam.z > 16) { best = d; lens = a; } }
  box.classList.toggle("on", !!lens);
}
function shoot() {
  const print = $(".print", box); box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash");
  if (!lens) { print.hidden = false; $("img", print).hidden = true; $("figcaption", print).textContent = "Nenhum bicho no quadro. Chegue mais perto."; return hide(print); }
  const a = S.catalog.animals[lens[1]], book = album(), is = !book[a.key], side = Math.min(S.box.w, S.box.h) * 0.6, pic = picture(S.box.w / 2 - side / 2, S.box.h / 2 - side / 2, side, 260);
  if (is) { book[a.key] = pic; store.set("album", book); count(); }
  print.hidden = false; $("img", print).hidden = false; $("img", print).src = pic; $("figcaption", print).innerHTML = `<b>${esc(a.name)}</b>${is ? "Espécie nova no álbum" : "Você já tinha esta"}`; hide(print);
}
let timer; const hide = p => { clearTimeout(timer); timer = setTimeout(() => { p.hidden = true; }, 3200); };
function openAlbum() {
  const sheet = $("#sheet"), book = album(); sheet.className = "scenes album"; sheet.setAttribute("aria-label", "Álbum");
  const list = [...S.catalog.animals].sort((a, b) => !!book[b.key] - !!book[a.key]);
  sheet.innerHTML = `<header><h2>Álbum</h2><button class="close" aria-label="Fechar">${icon("close")}</button></header><div class="scroll"><div class="prints">${list.map(a => book[a.key] ? `<figure><img src="${book[a.key]}" alt=""><figcaption>${esc(a.name)}</figcaption></figure>` : `<figure class="missing"><i>${icon("paw")}</i><figcaption>${esc(a.name)}</figcaption></figure>`).join("")}</div></div>`;
  sheet.onclick = e => { if (e.target === sheet || e.target.closest(".close")) sheet.close(); }; sheet.showModal();
}
box.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.menu != null) tell("menu"); else if (b.dataset.album != null) openAlbum(); else shoot(); };
addEventListener("keydown", e => { if (S.mode !== "safari" || $("#sheet").open) return; if (e.key === " " || e.key === "Enter" && !e.target.matches?.("button")) { e.preventDefault(); shoot(); } else if (e.key === "Escape") tell("menu"); });
on("scene", () => { lens = null; });
