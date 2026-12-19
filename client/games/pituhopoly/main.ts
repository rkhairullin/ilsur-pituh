import { chapters, costumes, challenge, goal, unlocked } from "./career.js";
import { checkpoint, restore } from "./storage.js";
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
const profile =
  "pituhopoly.v1." +
  document.querySelector("main")!.getAttribute("data-profile");
const progress = profile + ".career";
const career = new URLSearchParams(globalThis.location?.search).has("career");
const cleared = career ? unlocked(localStorage.getItem(progress)) : 0;
const stage = Math.min(cleared, 6);
const chapter = career ? chapters[stage] : undefined;
const names = lineup();
export const players = (
  chapter
    ? [
        "Ильсур",
        chapter.boss,
        ...names
          .slice(1)
          .filter((n) => n !== chapter.boss)
          .slice(0, 2),
      ]
    : names
).map(player);
function portrait(p: typeof hero) {
  if (career && p === hero)
    return `<i class="pawn suit" style="background-position:${(cleared % 3) * 50}% ${Math.floor(cleared / 3) * 50}%"></i>`;
  const id = rivals.indexOf(p.name) + 1;
  return `<i class="pawn" style="background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 100}%"></i>`;
}
const marks = ["♥", "◆", "▲", "✦"],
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
    const choices = items.map((e) => actions(hero, e, board).reverse());
    const options = choices.flat();
    let k = 0;
    dialog.innerHTML =
      "<h3>" +
      heading +
      " · " +
      hero.money +
      " ●</h3>" +
      items
        .map((e, index) => {
          const owner = e.owner?.name ?? "Свободно";
          return (
            "<p>" +
            titles[e.index] +
            " · " +
            owner +
            " · " +
            (e.pledged
              ? "Залог"
              : "Ур. " +
                e.level +
                " · Аренда " +
                rent({ ...e, owner: e.owner ?? hero }, board)) +
            "</p>" +
            choices[index]!.map(
              (o) =>
                `<button class="${o.label === "Купить" || o.label === "Улучшить" ? "primary" : ""}" value="${k++}">${o.label} · ${-o.cost}</button>`,
            ).join("")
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
  if (mode.disabled) save();
};
let round = 1,
  next = 0,
  key = crypto.randomUUID() as string;
const saveKey = career ? progress + "." + stage : profile;
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify(
        checkpoint(players, board, specialEvents, round, next, mode.value, key),
      ),
    );
  } catch {
    document.querySelector("article")!.textContent =
      "Не удалось сохранить партию";
  }
}
let balances = players.map((p) => p.money);
let levels = board.map((e) => e.level);
let eliminated = players.map((p) => p.out);
const effects = document.querySelector("#effects")!;
const sound = document.querySelector<HTMLButtonElement>("#sound")!;
const speed = document.querySelector<HTMLButtonElement>("#speed")!;
const music = document.querySelector<HTMLAudioElement>("#music")!;
music.volume = 0.14;
if (chapter) {
  titles[23] = chapter.place;
  music.src = new URL(`./songs/${stage}.mp3`, import.meta.url).href;
  mode.disabled = true;
  mode.innerHTML = '<option value="quick">Глава ' + (stage + 1) + "</option>";
  document.querySelector("main")!.className = "chapter city" + stage;
}
const coin = document.querySelector<HTMLAudioElement>("#coin")!;
const dice = document.querySelector<HTMLAudioElement>("#dice")!;
let fast = false,
  enabled = false;
speed.onclick = () => {
  fast = !fast;
  speed.textContent = fast ? "×4" : "×1";
  speed.setAttribute("aria-pressed", String(fast));
};
function play(clip: HTMLAudioElement) {
  if (enabled && !document.hidden)
    void clip.play().catch(() => {
      sound.title = "Звук недоступен";
    });
}
function syncAudio() {
  if (enabled && !document.hidden) play(music);
  else {
    for (const audio of [music, dice, coin]) audio.pause();
    window.speechSynthesis?.cancel();
  }
}
document.onvisibilitychange = syncAudio;
sound.onclick = () => {
  enabled = !enabled;
  sound.textContent = enabled ? "🔊" : "🔇";
  sound.setAttribute("aria-pressed", String(enabled));
  syncAudio();
};
function react(text: string) {
  if (enabled && !document.hidden && window.speechSynthesis) {
    const line = new SpeechSynthesisUtterance(text);
    line.lang = "ru-RU";
    window.speechSynthesis.speak(line);
  }
}
function animate(html: string) {
  effects.innerHTML = html;
  if (html.includes("coin")) play(coin);
  if (html.includes("throw")) play(dice);
  if (html.includes("construction")) react("Вот это стройка!");
  if (html.includes("depart")) react("Остался без перьев!");
  if (html.includes("parade")) react("Гуляем, курятник!");
}
function building(index: number) {
  return `<b style="background-position:${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%"></b>`;
}

function render(active: number, message: string) {
  const hero = players[0]!;
  document.querySelector("header")!.innerHTML =
    `<span>${portrait(hero)}Ильсур${costumes[cleared]}</span><strong>● ${hero.money}</strong><small>Раунд ${round}</small>`;
  document.querySelector("nav")!.innerHTML = players
    .slice(1)
    .map(
      (p, i) =>
        `<div>${portrait(p)} ${p.name}<br><em style="--ink:${inks[i + 1]}">${marks[i + 1]}</em> ${p.out ? "Выбыл" : p.money}</div>`,
    )
    .join("");
  const leaving = players.find((p, i) => p.out && !eliminated[i]);
  const built = board.findIndex((e, i) => e.level > levels[i]!);
  const coins = players.findIndex((p, i) => p.money > balances[i]!);
  if (leaving) animate('<div class="depart">' + portrait(leaving) + "</div>");
  else if (built >= 0)
    animate('<div class="construction">' + building(built) + "</div>");
  else if (coins >= 0)
    animate(
      `<div class="coin" style="--dest:${[58, 18, 50, 82][coins]}cqw">●</div>`,
    );
  balances = players.map((p) => p.money);
  levels = board.map((e) => e.level);
  eliminated = players.map((p) => p.out);
  let property = 0;
  document.querySelector("#board")!.innerHTML =
    `<figure><div class="skyline">${board.map((e, i) => (e.level ? building(i) : "")).join("")}</div><figcaption>${chapter?.city ?? "Родной курятник"}</figcaption></figure>` +
    tiles
      .map((tile, n) => {
        const x = n <= 6 ? n + 1 : n <= 12 ? 7 : n <= 18 ? 19 - n : 1;
        const y = n <= 6 ? 7 : n <= 12 ? 13 - n : n <= 18 ? 1 : n - 17;
        const special = typeof tile === "string";
        const pieces = players
          .map((p, i) =>
            !p.out && p.position === n
              ? `<span class="${active === i ? "jump" : ""}" style="--ink:${inks[i]}" title="${p.name}">${portrait(p)}</span>`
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
        return `<div class="cell ${special ? "event" : ""} ${players[active]!.position === n ? "active" : ""}" title="${titles[n]}" style="grid-area:${y}/${x};--zone:${zone}">${special ? tile : (pieces ? "<b></b>" : building(property - 1)) + tile}<div class="pieces">${pieces}</div>${flag}</div>`;
      })
      .join("");
  const article = document.querySelector("article")!;
  article.textContent = message;
  article.className = message.includes("🎰") ? "spin" : "";
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const die = () => 1 + Math.floor(Math.random() * 6);
let greeting = "Твой ход, Ильсур!";
try {
  const raw = localStorage.getItem(saveKey);
  if (raw) {
    const result = restore(raw, players, board, specialEvents);
    round = result.round;
    next = result.next;
    key = result.key;
    mode.value = result.mode;
    mode.disabled = true;
    manage.disabled = hero.out || next > 0;
    button.textContent = "Продолжить";
    greeting = "Партия восстановлена";
  }
} catch {
  greeting = "Не удалось загрузить сохранение";
}
if (chapter) {
  greeting = chapter.goal;
  void promptEvent(
    `Глава ${stage + 1} · ${chapter.city}<br>${chapter.story}<br><br>${chapter.goal}<br>Награда · ${chapter.reward}<br>${cleared === 7 ? "Ты король ночной жизни!" : ""}`,
    ["К игре"],
  );
}
render(0, greeting);
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = manage.disabled = mode.disabled = true;
  let summary = "";
  for (const [i, p] of players.entries()) {
    if (players.filter((x) => !x.out).length === 1) break;
    if (i < next || p.out) continue;
    next = i + 1;
    const delay = (ms: number) => wait(i && fast ? ms / 4 : ms);
    if (specialEvents.skip.delete(p)) {
      render(i, p.name + " · Пропуск хода");
      if (!i) summary = "Пропуск хода";
      save();
      await delay(650);
      continue;
    }
    const a = die(),
      b = die();
    animate(
      `<div class="throw"><i>${"⚀⚁⚂⚃⚄⚅"[a - 1]}</i><i>${"⚀⚁⚂⚃⚄⚅"[b - 1]}</i></div>`,
    );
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
      await delay(i === 0 ? 85 : 45);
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
    if (mode.value === "classic" && round > 20 && !p.out) {
      const fee = pay(p, (round - 20) * 15, board);
      note += " · Сбор −" + fee + (p.out ? " · Банкрот" : "");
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
    save();
    await delay(event ? 1600 : 650);
    if (players.filter((x) => !x.out).length === 1) break;
  }
  const best = winners(players, board, round, mode.value === "quick");
  if (chapter) {
    const achieved = goal(
      stage,
      hero,
      players[1]!,
      board,
      round,
      best.length === 1 && best[0] === hero,
    );
    if (achieved || best.length) {
      const passed = achieved && (await challenge(stage, promptEvent));
      if (passed) localStorage.setItem(progress, String(stage + 1));
      localStorage.removeItem(saveKey);
      render(0, passed ? "Получено · " + chapter.reward : "Попробуй ещё раз!");
      await promptEvent(
        passed
          ? (stage === 6 ? "Король ночной жизни!" : "Глава пройдена!") +
              "<br>" +
              chapter.reward
          : "Цель или испытание не выполнены",
        [passed ? "Дальше" : "Ещё раз"],
      );
      location.reload();
      return;
    }
  }
  if (best.length) {
    render(
      0,
      (best.length > 1 ? "Ничья · " : "Победа · ") +
        best.map((x) => x.name).join(", ") +
        " · " +
        wealth(best[0]!, board),
    );
    animate(
      '<div class="parade">🏳️‍🌈' + players.map(portrait).join("") + "🏳️‍🌈</div>",
    );
    const rank = document.querySelector<HTMLAnchorElement>("#rating")!;
    const classic = mode.value === "classic";
    rank.href = classic ? "/pituhopoly/classic/rating" : "/pituhopoly/rating";
    const url =
      "/api/games/" +
      (classic ? "pituhopoly-classic" : "pituhopoly") +
      "/rounds/" +
      key;
    const send = (body: object) =>
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    try {
      if (
        !(await send({})).ok ||
        !(
          await send({
            score: wealth(hero, board),
            caught: Number(best.length === 1 && best.includes(hero)),
          })
        ).ok
      )
        throw Error();
      rank.textContent = "Рейтинг";
    } catch {
      rank.textContent = "Повторить";
      rank.href = "/pituhopoly/";
      document.querySelector("article")!.textContent +=
        " · Результат не отправлен";
    }
    button.textContent = "Новая игра";
    button.onclick = () => {
      localStorage.removeItem(saveKey);
      location.reload();
    };
    button.disabled = false;
    return;
  }
  round++;
  next = 0;
  save();
  render(0, "Ильсур · " + summary);
  button.textContent = hero.out ? "ДАЛЬШЕ" : "БРОСИТЬ!";
  manage.disabled = hero.out;
  button.disabled = false;
};
