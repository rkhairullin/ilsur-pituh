import { Color, type SkinnedMesh } from "three";
import { items } from "./items.js";
import { outfits, prices, badges } from "./progress.js";
import type { hud } from "./hud.js";
import "./shop.css";

import { winterIcon } from "./winter-icons.js";
import { winterItem } from "./winter.js";
function wardrobe(hero: SkinnedMesh) {
  const { geometry, skeleton } = hero;
  const color = geometry.getAttribute("color"),
    base = color.clone();
  const pos = geometry.getAttribute("position"),
    skin = geometry.getAttribute("skinIndex");
  return (id: string) => {
    const palette = outfits
      .find(([key]) => key === id)?.[3]
      .split(" ")
      .map((hex) => new Color("#" + hex));
    for (let i = 0; i < pos.count; i++) {
      const bone = skeleton.bones[skin.getX(i)]!.name;
      if (!["Body", "WingL", "WingR", "Tail"].includes(bone)) continue;
      if (!palette) {
        color.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i));
        continue;
      }
      const x = Math.abs(pos.getX(i)),
        y = pos.getY(i);
      const stripe =
        id === "santa"
          ? bone === "Tail"
            ? Math.floor(Math.abs(pos.getZ(i)) * 4)
            : y < 0.59 || y > 1.54 || x < 0.09
              ? 1
              : y > 0.85 && y < 1
                ? 3
                : bone === "Body"
                  ? 0
                  : 2
          : id === "tux"
            ? y > 1.55 && x < 0.26
              ? 2
              : x < y * 0.36 - 0.25
                ? 1
                : 0
            : bone === "Tail"
              ? Math.floor(Math.abs(pos.getZ(i)) * 5)
              : Math.floor(
                  Math.abs(
                    3 -
                      y +
                      (id === "tiger" ? Math.sin(x * 10) * 0.16 : x * 0.42),
                  ) * (palette.length === 6 ? 4 : 3),
                );
      const c = palette[stripe % palette.length]!;
      const light =
        0.58 + 0.42 * Math.max(base.getX(i), base.getY(i), base.getZ(i));
      color.setXYZ(i, c.r * light, c.g * light, c.b * light);
    }
    color.needsUpdate = true;
  };
}

export function shop(
  signal: AbortSignal,
  ui: ReturnType<typeof hud>,
  hero: SkinnedMesh,
  restart: () => void,
  onDress: () => void,
) {
  const { progress: p, score } = ui;
  const dress = wardrobe(hero);
  if (p.wearing) dress(p.wearing);
  const open = document.createElement("button");
  open.className = "wallet";
  open.setAttribute("aria-label", "Магазин и прогресс");
  score.replaceWith(open);
  open.append(score, "Магазин");
  const dialog = document.createElement("dialog");
  dialog.className = "boutique";
  dialog.setAttribute("aria-label", "Магазин и прогресс");
  dialog.innerHTML = `<header><strong>Гримёрка</strong><b></b><button aria-pressed="false">∞ Свободная игра</button><button aria-label="Закрыть">×</button></header>
 <div class="tabs"><button>Костюмы</button><button>Арсенал</button><button>Достижения</button></div>
 <small aria-live="polite"></small><div class="goods"></div>`;
  const toast = document.createElement("div");
  toast.className = "prize";
  toast.hidden = true;
  toast.setAttribute("aria-live", "polite");
  document.body.append(dialog, toast);
  const balance = dialog.querySelector("b")!,
    note = dialog.querySelector("small")!,
    goods = dialog.querySelector<HTMLElement>(".goods")!;
  const [mode, close, ...tabs] = dialog.querySelectorAll("button");
  let tab = 0,
    timer = 0;
  function announce(message: string) {
    if (!message) return;
    if (dialog.open) {
      draw();
      note.textContent = message;
      return;
    }
    toast.textContent = "🏆 " + message;
    toast.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => (toast.hidden = true), 3200);
  }
  function draw(featured = "") {
    balance.textContent = "🪙 " + p.coins;
    mode!.setAttribute("aria-pressed", String(p.free));
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === tab)));
    note.textContent =
      (p.temporary ? "Без сохранения · " : "") +
      (p.free
        ? "Весь арсенал открыт. Награды и покупки на паузе."
        : [
            "Попадай подряд с интервалом до 1,5 с — каждое попадание принесёт на монету больше.",
            "Покупка навсегда открывает предмет в каталоге.",
            "Испытано предметов: " +
              p.tried.size +
              " · Награды начисляются один раз.",
          ][tab]);
    goods.replaceChildren();
    function card(id: string, name: string, icon: string, palette?: string) {
      const b = document.createElement("button");
      const holiday = winterItem(id);
      b.classList.toggle("festive", !!holiday || id === "santa");
      const price = p.catalog.get(id)!;
      const own = p.unlocked(id);
      const active = p.wearing === id;
      const available = own || (!palette && p.free);
      const label = available
        ? palette
          ? active
            ? "Снять"
            : "Надеть"
          : "Открыто"
        : "🪙 " + price;
      const thumb = winterIcon(id);
      b.innerHTML =
        "<i>" +
        (thumb ? '<img alt="" src="' + thumb + '">' : icon) +
        "</i><strong>" +
        name +
        "</strong>" +
        (holiday ? "<span>" + holiday[2] + "</span>" : "") +
        "<em>" +
        label +
        "</em>";
      if (palette && !thumb)
        b.querySelector("i")!.style.background =
          "linear-gradient(135deg,#" + palette.replaceAll(" ", ",#") + ")";
      b.classList.toggle("owned", available);
      b.classList.toggle("featured", featured === id || active);
      if (!available)
        b.setAttribute("aria-label", name + " · Купить за " + price + " монет");
      b.disabled = available ? !palette : p.free || price > p.coins;
      b.onclick = () => {
        const bonus = p.use(id);
        if (palette) {
          dress(p.wearing);
          onDress();
        }
        ui.display();
        ui.refresh();
        draw();
        if (bonus) note.textContent = bonus;
        const index = palette ? outfits.findIndex(([key]) => key === id) : -1;
        if (index >= 0) (goods.children[index] as HTMLButtonElement).focus();
        else tabs[tab]!.focus();
      };
      goods.append(b);
    }
    if (tab === 0)
      for (const [id, name, , palette] of outfits) card(id, name, "", palette);
    if (tab === 1) {
      for (const festive of [true, false])
        for (const item of items)
          if (prices.has(item.id) && (item.category === "winter") === festive)
            card(item.id, item.name, item.icon);
    }
    if (tab === 2)
      for (const [id, title, hint, bonus] of badges) {
        const won = p.earned.has(id),
          secret = !won && (id === "date" || id === "closet");
        const row = document.createElement("article");
        row.innerHTML =
          "<i>" +
          (won ? "🏆" : secret ? "?" : "☆") +
          "</i><div><strong>" +
          (secret ? "Секретное достижение" : title) +
          "</strong><br>" +
          (secret
            ? id === "date"
              ? "Для двоих нужен Купидон…"
              : "В шкафу ещё есть место…"
            : hint) +
          "</div><em>" +
          (won ? "✓" : "+" + bonus + " 🪙") +
          "</em>";
        goods.append(row);
      }
  }
  function show(id = "", arsenal = false) {
    document.querySelector("details")!.open = false;
    tab = id || arsenal ? 1 : 0;
    draw(id);
    dialog.showModal();
    goods.scrollTop = 0;
    if (id)
      goods.querySelector?.(".featured")?.scrollIntoView({ block: "nearest" });
  }
  ui.shopButton.onclick = () => show("", true);
  open.onclick = () => show();
  close!.onclick = () => dialog.close();
  dialog.onclose = () =>
    (ui.shopButton.hidden
      ? document.querySelector("summary")!
      : ui.shopButton
    ).focus();
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        tab = i;
        draw();
        goods.scrollTop = 0;
      }),
  );
  mode!.onclick = () => {
    p.free = !p.free;
    p.save();
    restart();
    draw();
  };
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    dialog.remove();
    toast.remove();
  });
  return { show, announce };
}
