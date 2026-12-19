import { events, type Prompt } from "./events.js";
import {
  lineup,
  player,
  estate,
  actions,
  pay,
  rent,
  wants,
  winners,
  wealth,
  rivals,
  type Estate,
} from "./economy.js";
export const players = lineup().map(player);
const people = players.map(
    (p) => ["🐓", "🦚", "🐷", "🦆", "🐂", "🦩"][rivals.indexOf(p.name) + 1],
  ),
  marks = ["♥", "◆", "▲", "✦"],
  inks = ["#ff78bd", "#69eeff", "#a6ff62", "#ffbf44"];
const tiles = [
  "🏁",
  60,
  80,
  "🌈",
  100,
  120,
  "🚓",
  140,
  160,
  "🎰",
  180,
  200,
  "🪩",
  220,
  240,
  "🃏",
  260,
  280,
  "🏦",
  300,
  320,
  "💰",
  360,
  400,
];
const zones = [
  "#b77343",
  "#38ccff",
  "#ff61ac",
  "#ff8c23",
  "#fa404e",
  "#ffce00",
  "#18ca81",
  "#9745ee",
];
const titles = [
  "Старт",
  "Гаражи",
  "Общественный туалет",
  "Прайд",
  "Голубая лагуна",
  "Бар «У Бориса»",
  "Обезьянник",
  "Салон «Зайчик»",
  "Бутик «Каблучок»",
  "Казино",
  "Баня «Жаркий друг»",
  "Сауна «Два ствола»",
  "Дискотека",
  "Клуб «Красный петух»",
  "Кабаре «Распутник»",
  "Подстава",
  "Фитнес «Качок»",
  "Пляж «Без плавок»",
  "Ограбление",
  "Отель «Сладкая ночь»",
  "Казино «Джекпот»",
  "Общак",
  "Дворец Прайда",
  "Башня Ильсура",
];
export const board = tiles.flatMap((tile, index) =>
  typeof tile === "number" ? [estate(tile, index)] : [],
);
const hero = players[0]!;
const button = document.querySelector<HTMLButtonElement>("#roll")!;
const manage = document.querySelector<HTMLButtonElement>("#manage")!;
const mode = document.querySelector("select")!;
const dialog = document.querySelector("dialog")!;
export const specialEvents = events(players, board);
export const promptEvent: Prompt = (title, options) =>
  new Promise((resolve) => {
    dialog.innerHTML =
      "<h3>" +
      title +
      "</h3>" +
      options
        .map((label, i) => `<button value="${i}">${label}</button>`)
        .join("");
    dialog.returnValue = "-1";
    dialog.onclick = (ev) => {
      const key = (ev.target as HTMLButtonElement).value;
      if (key !== undefined) dialog.close(key);
    };
    dialog.onclose = () => resolve(Number(dialog.returnValue));
    dialog.showModal();
  });
const botChoice: Prompt = async () => 0;
function choose(items: Estate[], heading: string) {
  return new Promise<string>((resolve) => {
    const options = items.flatMap((e) => actions(hero, e, board));
    let k = 0;
    dialog.innerHTML =
      "<h3>" +
      heading +
      " · " +
      hero.money +
      " ●</h3>" +
      items
        .map((e) => {
          const owner = e.owner?.name ?? "Свободно";
          return (
            "<p>" +
            titles[e.index] +
            " · " +
            owner +
            " · " +
            (e.pledged
              ? "Залог"
              : "Ур. " + e.level + " · Аренда " + rent(e, board)) +
            "</p>" +
            actions(hero, e, board)
              .map(
                (o) =>
                  `<button value="${k++}">${o.label} · ${-o.cost}</button>`,
              )
              .join("")
          );
        })
        .join("") +
      '<button value="-1">Закрыть</button>';
    dialog.onclick = (ev) => {
      const key = (ev.target as HTMLButtonElement).value;
      if (key !== undefined) dialog.close(key);
    };
    dialog.returnValue = "-1";
    dialog.onclose = () => {
      const choice = options[Number(dialog.returnValue)];
      choice?.apply();
      resolve(choice?.label ?? "Пропуск");
    };
    dialog.showModal();
  });
}
manage.onclick = async () => {
  const owned = board.filter((e) => e.owner);
  render(
    0,
    await choose(owned, owned.length ? "Имущество" : "Пока нет владельцев"),
  );
};
let round = 1;
function render(active: number, message: string) {
  const hero = players[0]!;
  document.querySelector("header")!.innerHTML =
    `<span>🐓 Ильсур</span><strong>● ${hero.money}</strong><small>Раунд ${round}</small>`;
  document.querySelector("nav")!.innerHTML = players
    .slice(1)
    .map(
      (p, i) =>
        `<div>${people[i + 1]} ${p.name}<br><em style="--ink:${inks[i + 1]}">${marks[i + 1]}</em> ${p.out ? "Выбыл" : p.money}</div>`,
    )
    .join("");
  let property = 0;
  document.querySelector("#board")!.innerHTML =
    "<figure><figcaption>Родной курятник</figcaption></figure>" +
    tiles
      .map((tile, n) => {
        const x = n <= 6 ? n + 1 : n <= 12 ? 7 : n <= 18 ? 19 - n : 1;
        const y = n <= 6 ? 7 : n <= 12 ? 13 - n : n <= 18 ? 1 : n - 17;
        const special = typeof tile === "string";
        const pieces = players
          .map((p, i) =>
            !p.out && p.position === n
              ? `<span style="--ink:${inks[i]}" title="${p.name}">${people[i]}</span>`
              : "",
          )
          .join("");
        const zone = special
          ? "transparent"
          : zones[Math.floor(property++ / 2)];
        const asset = board.find((e) => e.index === n);
        const id = players.indexOf(asset?.owner!);
        const flag =
          id < 0
            ? ""
            : `<sup style="color:${inks[id]}">${marks[id]}${asset!.pledged ? "З" : asset!.level}</sup>`;
        return `<div class="cell ${special ? "event" : ""} ${players[active]!.position === n ? "active" : ""}" title="${titles[n]}" style="grid-area:${y}/${x};--zone:${zone}">${special ? tile : "<b>" + (pieces ? "&nbsp;" : ["🏠", "🏪", "🏩", "🏢"][Math.floor((property - 1) / 4)]) + "</b>" + tile}<div class="pieces">${pieces}</div>${flag}</div>`;
      })
      .join("");
  const article = document.querySelector("article")!;
  article.textContent = message;
  article.className = message.includes("🎰") ? "spin" : "";
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const die = () => 1 + Math.floor(Math.random() * 6);
render(0, "Твой ход, Ильсур!");
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = manage.disabled = mode.disabled = true;
  let summary = "";
  for (const [i, p] of players.entries()) {
    if (p.out) continue;
    if (specialEvents.skip.delete(p)) {
      render(i, p.name + " · Пропуск хода");
      if (!i) summary = "Пропуск хода";
      await wait(650);
      continue;
    }
    const a = die(),
      b = die();
    const start = p.position;
    const bonus = start + a + b >= tiles.length;
    button.textContent = p.name + " · " + a + " + " + b;
    for (let step = 1; step <= a + b; step++) {
      p.position = (start + step) % tiles.length;
      if (p.position === 0) p.money += 200;
      render(
        i,
        p.name +
          " · " +
          titles[p.position] +
          (p.position < start ? " · +200" : ""),
      );
      await wait(i === 0 ? 85 : 45);
    }

    const event = await specialEvents.land(p, i ? botChoice : promptEvent);
    const e = board.find((x) => x.index === p.position);
    let note = "";
    if (e) {
      if (e.owner && e.owner !== p) {
        const paid = pay(p, rent(e, board), board, e.owner);
        note = p.out ? "Банкрот" : "Аренда −" + paid;
      } else if (!e.owner) {
        const buy = actions(p, e, board)[0];
        if (!buy) note = "Не хватает монет";
        else if (i === 0) note = await choose([e], "Покупка");
        else if (wants(p, e, board)) {
          buy.apply();
          note = "Беру за " + e.price;
        } else note = "Пропущу";
      }
    }
    if (i && !p.out && (p.name === "Артур" || p.money > 400)) {
      const build = board
        .filter((x) => x.owner === p)
        .flatMap((x) => actions(p, x, board))
        .find((o) => o.label === "Улучшить");
      if (build) {
        build.apply();
        note += " · Строю!";
      }
    }
    const report = [
      event,
      titles[p.position],
      bonus ? "+200 за старт" : "",
      note,
    ]
      .filter(Boolean)
      .join(" · ");
    if (!i) summary = report;
    render(i, p.name + " · " + report);
    await wait(event ? 1600 : 650);
    if (players.filter((x) => !x.out).length === 1) break;
  }
  const best = winners(players, board, round, mode.value === "quick");
  if (best.length) {
    render(
      0,
      (best.length > 1 ? "Ничья · " : "Победа · ") +
        best.map((x) => x.name).join(", ") +
        " · " +
        wealth(best[0]!, board),
    );
    button.textContent = "Новая игра";
    button.onclick = () => location.reload();
    button.disabled = false;
    return;
  }
  round++;
  render(0, "Ильсур · " + summary);
  button.textContent = hero.out ? "ДАЛЬШЕ" : "БРОСИТЬ!";
  manage.disabled = hero.out;
  button.disabled = false;
};
