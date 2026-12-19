const people = ["🐓", "🦚", "🐷", "🦆"],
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
const players = ["Ильсур", "Павлик", "Боря", "Эдик"].map((name) => ({
  name,
  money: 1500,
  position: 0,
}));
const button = document.querySelector("button")!;
let round = 1;
function render(active: number, message: string) {
  const hero = players[0]!;
  document.querySelector("header")!.innerHTML =
    `<span>🐓 Ильсур</span><strong>● ${hero.money}</strong><small>Раунд ${round}</small>`;
  document.querySelector("nav")!.innerHTML = players
    .slice(1)
    .map(
      (p, i) =>
        `<div>${people[i + 1]} ${p.name}<br><em style="--ink:${inks[i + 1]}">${marks[i + 1]}</em> ${p.money}</div>`,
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
            p.position === n
              ? `<span style="--ink:${inks[i]}" title="${p.name}">${people[i]}</span>`
              : "",
          )
          .join("");
        const zone = special
          ? "transparent"
          : zones[Math.floor(property++ / 2)];
        return `<div class="cell ${special ? "event" : ""} ${players[active]!.position === n ? "active" : ""}" title="${titles[n]}" style="grid-area:${y}/${x};--zone:${zone}">${special ? tile : "<b>" + (pieces ? "&nbsp;" : ["🏠", "🏪", "🏩", "🏢"][Math.floor((property - 1) / 4)]) + "</b>" + tile}<div class="pieces">${pieces}</div></div>`;
      })
      .join("");
  document.querySelector("article")!.textContent = message;
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const die = () => 1 + Math.floor(Math.random() * 6);
render(0, "Твой ход, Ильсур!");
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = true;
  let summary = "";
  for (const [i, p] of players.entries()) {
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
    if (i === 0)
      summary = titles[p.position] + (bonus ? " · +200 за старт" : "");
    await wait(450);
  }
  round++;
  render(0, "Ильсур · " + summary);
  button.textContent = "БРОСИТЬ!";
  button.disabled = false;
};
