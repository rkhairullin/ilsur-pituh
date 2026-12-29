import type { AntistressRecord } from "./antistress.js";
import { durakMinimum, type RecordEntry } from "./leaderboard.js";

type GameCard = {
  title: string;
  catalogTitle?: string;
  href: string;
  image: string;
  imageAlt: string;
  description: string;
  id: string;
};

export const quickGame: GameCard = {
  id: "pituhopoly",
  href: "/pituhopoly/",
  title: "Ильсур — Питухополия",
  image: "/catalog/pituhopoly.webp",
  imageAlt: "Ильсур бросает кубики над ночным городом",
  description:
    "Покупай клубы, собирай аренду и разоряй соперников. От гаража до Дворца Прайда — один удачный бросок!",
};
export const classicGame = {
  ...quickGame,
  id: "pituhopoly-classic",
  href: "/pituhopoly/classic/",
  title: "Питухополия · Классика",
};
export const games: GameCard[] = [
  {
    title: "Ильсур ловит члены",
    href: "/ilsur-lovit-chleny/",
    image: "/catalog/disco-cover.webp",
    imageAlt: "Ильсур в красных перьях ловит бананы из диско-пушки",
    description:
      "Диско-пушки палят членами, а у Ильсура опять руки заняты. Помоги ему поймать их ртом, держи темп и докажи, что у Ильсура глубокая глотка",
    id: "ilsur-lovit-chleny",
  },
  {
    title: "Ильсур-Пакман-Членоед",
    href: "/packman/",
    image: "/catalog/packman-cover.webp",
    imageAlt: "Ильсур и радужные петухи в лабиринте",
    description:
      "Ильсур мчит по радужному лабиринту, собирает члены и ускользает от четырёх очень разных поклонников",
    id: "ilsur-pacman",
  },
  {
    title: "Ильсур — Питушарио",
    catalogTitle: "Питушарио",
    href: "/ilsur-platformer/",
    image: "/catalog/platformer-cover.webp",
    imageAlt:
      "Обложка «Питушарио»: Ильсур и Жених перед королём-волком и врагами",
    description:
      "Радуга здесь не фон, а маршрут прайд-парада. Трубы делают каминг-аут, грибы выходят из шкафа, а финальный босс всё ещё не понял, что уровень давно стал инклюзивным",
    id: "ilsur-platformer",
  },
  {
    title: "Ильсур — Прайд-блоки",
    catalogTitle: "Прайд-блоки",
    href: "/pride/",
    image: "/catalog/pride-cover.webp",
    imageAlt: "Ильсур в радужном боа и петух в очках на обложке «Прайд-блоков»",
    description:
      "На танцполе тесно! Крути Ильсура, собирай полные ряды и освобождай место для следующего петуха. Четыре линии за раз — и весь клуб твой!",
    id: "pride",
  },
  {
    title: "Ильсур — Дурак",
    href: "/durak/",
    image: "/catalog/durak-cover.webp",
    imageAlt: "Ильсур с веером карт",
    description:
      "Подкидной на двоих. Ильсур приберёг козырь под радужным крылом. Оставь его с полной рукой!",
    id: "durak",
  },
  quickGame,
];

const antistress: GameCard = {
  id: "antistress",
  title: "Ильсур — Антистресс",
  href: "/antistress/",
  image: "/catalog/antistress-cover.webp",
  imageAlt: "Ильсур в радужных перьях уворачивается от боксёрской перчатки",
  description:
    "Разнеси курятник, клонируй Ильсура и заполни шкалу абсурда. Один петух — это антистресс. Три — уже прайд-парад!",
};

function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]!);
}

function countLabel(id: string) {
  if (id.startsWith("pituhopoly")) return "Побед";
  return id === "durak"
    ? "Карт у Ильсура при победе"
    : id === "pride"
      ? "Линий"
      : "Членов напихано";
}
function durakSummary(record: RecordEntry) {
  const rate = ((100 * record.wins!) / record.games!).toLocaleString("ru-RU", {
    maximumFractionDigits: 2,
  });
  return `${rate}% побед (${record.wins} из ${record.games}) · Рекорд: ${record.score} очк.`;
}

function antistressSummary(row: AntistressRecord) {
  return `Очков: ${row.points} · Ударов: ${row.hits} · Комбо: ×${row.combo} · Полных шкал: ${row.meters} · Достижений: ${row.achievements}`;
}

export function renderAntistressRating(
  top: AntistressRecord[],
  personal: AntistressRecord | undefined,
) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <title>Рейтинг · Ильсур — Антистресс</title><link rel="stylesheet" href="/catalog/catalog.css"></head>
 <body><main class="catalog rating-page antistress-rating">
 <nav><a class="catalog-button" href="/">Каталог игр</a><a class="catalog-button" href="/antistress/instructions">Играть</a></nav>
 <h1>Ильсур — Антистресс</h1>
 <section><h2>Твоё место</h2><p>${personal ? `Место: ${personal.place} · ${antistressSummary(personal)}` : "У тебя пока нет результата"}</p></section>
 <section><h2>Топ-20 за всё время</h2>
 <p>Складываем очки за все игры. В серии каждый следующий удар даёт на очко больше. Например, три удара подряд приносят 6 очков. При равенстве очков выше тот, у кого лучшее комбо. Если и оно совпадает, выигрывает тот, кто сделал меньше ударов.</p>
 ${renderAntistressRows(top, true)}</section></main></body></html>`;
}

function renderAntistressRows(records: AntistressRecord[], full = false) {
  if (!records.length) return "<p>Пока нет результатов</p>";
  return `<ol>${records
    .map((row) => {
      const name = escapeHtml(row.nickname);
      const medal = ["🥇 ", "🥈 ", "🥉 "][row.place - 1] ?? "";
      return full
        ? `<li><strong>${medal}${name}</strong><span>${antistressSummary(row)}</span></li>`
        : `<li>${name} · Очков: ${row.points} · Ударов: ${row.hits}</li>`;
    })
    .join("")}</ol>`;
}

function renderRecords(records: RecordEntry[], withDate = false, gameId = "") {
  if (!records.length) return "<p>Пока нет результатов</p>";
  return `<ol>${records.map((record) => `<li>${withDate ? (["🥇 ", "🥈 ", "🥉 "][record.place - 1] ?? "") : ""}${escapeHtml(record.nickname)}${gameId === "durak" ? ` · ${durakSummary(record)}` : gameId === "ilsur-pacman" ? ` · ${countLabel(gameId)}: ${record.caught} · Круг: ${record.circle} · Раунд: ${record.round}` : gameId === "ilsur-platformer" ? ` · Очков: ${record.score} · Время: ${formatElapsed(record.elapsedMs)}${encoreProgress(record.encoreLevel)}` : ` · Очков: ${record.score} · ${countLabel(gameId)}: ${record.caught}`}${withDate ? ` · Дата: ${new Date(record.finishedAt).toISOString().slice(0, 10)}` : ""}</li>`).join("")}</ol>`;
}

function encoreProgress(level: number) {
  return level > 0 ? ` · На бис до уровня ${level}` : "";
}

function formatElapsed(milliseconds: number | null) {
  if (milliseconds === null) return "—";
  const seconds = Math.floor(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function renderRating(
  game: GameCard,
  records: RecordEntry[],
  personal: RecordEntry | undefined,
  totals: { games: number; score: number; caught: number },
  latest?: Pick<RecordEntry, "score" | "caught"> &
    Partial<
      Pick<RecordEntry, "circle" | "round" | "elapsedMs" | "encoreLevel">
    >,
) {
  if (game.id.startsWith("pituhopoly")) {
    const badges = [
      totals.games >= 1 ? "Первый круг" : "",
      totals.caught >= 1 ? "Король района" : "",
      totals.caught >= 5 ? "Магнат" : "",
    ].filter(Boolean);
    return `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Рейтинг Питухополии</title><link rel="stylesheet" href="/catalog/catalog.css"><main class="catalog rating-page"><nav><a class="catalog-button" href="/pituhopoly/instructions">Правила</a> <a class="catalog-button" href="/">Каталог</a></nav><h1>Питухополия · ${game.id === quickGame.id ? "20 раундов" : "Классика"}</h1><nav><a class="catalog-button" href="/pituhopoly/rating">20 раундов</a> <a class="catalog-button" href="/pituhopoly/classic/rating">Классика</a></nav><section><h2>Твоя статистика</h2><p>Партий — ${totals.games} · Побед — ${totals.caught}</p><p>Рекорд — ${personal?.score ?? 0} · Место — ${personal?.place ?? "—"}</p><h2>Достижения</h2><p>${badges.join(" · ") || "Заверши первую партию"}</p></section><section><h2>Топ-20 по капиталу</h2>${renderRecords(records, true, game.id)}</section></main></html>`;
  }
  const isPackman = game.id === "ilsur-pacman";
  const isPlatformer = game.id === "ilsur-platformer";
  const recordSummary = (record: RecordEntry) =>
    isPackman
      ? `Членов напихано: ${record.caught} · Круг: ${record.circle} · Раунд: ${record.round}`
      : isPlatformer
        ? `Очков: ${record.score} · Время прохождения: ${formatElapsed(record.elapsedMs)}${encoreProgress(record.encoreLevel)}`
        : `Очков: ${record.score} · ${countLabel(game.id)}: ${record.caught}`;
  const platformerLatest = latest
    ? `Очков: ${latest.score} · Время прохождения: ${formatElapsed(latest.elapsedMs ?? null)}${encoreProgress(latest.encoreLevel ?? 0)}`
    : "";
  const isDurak = game.id === "durak";
  const rankings = `<section><h2>Топ-20</h2>${isDurak ? `<p>По проценту побед за всё время. Для участия нужно завершить минимум ${durakMinimum} партий. При равном проценте выше игрок с большим рекордом в очках.</p>` : ""}${renderRecords(records, true, game.id)}</section>`;
  const personalResults = isDurak
    ? `<section><h2>Твоё место</h2><p>${personal?.place ? `Место: ${personal.place}` : `До попадания в рейтинг: ${totals.games} из ${durakMinimum} партий завершено`}</p>${personal ? `<p>${durakSummary(personal)}</p>` : ""}${latest ? `<p>Последняя игра · Очков: ${latest.score}</p>` : ""}</section>`
    : isPlatformer
      ? `<section><h2>Личные результаты</h2><p>${personal ? `Место: ${personal.place} · ${recordSummary(personal)}` : "У тебя пока нет результата"}</p>${latest ? `<p>Последняя игра · ${platformerLatest}</p>` : ""}</section>`
      : `<section><h2>Твоё место</h2><p>${personal ? `Место: ${personal.place} · ${recordSummary(personal)}` : "У тебя пока нет результата"}</p>${latest ? `<p>Последняя игра · ${isPackman ? `Членов напихано: ${latest.caught} · Круг: ${latest.circle} · Раунд: ${latest.round}` : `Очков: ${latest.score} · ${countLabel(game.id)}: ${latest.caught}`}</p>` : ""}</section>`;
  const totalsContent = isPlatformer
    ? `<section><h2>Завершено серий</h2><p>${totals.games}</p></section>`
    : `<section><h2>За всё время</h2><dl>
<dt>Сыграно партий:</dt><dd>${totals.games}</dd>
${isPackman ? "" : `<dt>Очков:</dt><dd>${totals.score}</dd>`}
<dt>${countLabel(game.id)}:</dt><dd>${totals.caught}</dd>
</dl></section>`;
  return `<!doctype html>
<html lang="ru">
<head>
<link rel="icon" href="/icons/icon-192.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/icons/manifest.webmanifest">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Рейтинг · ${game.title}</title>
<link rel="stylesheet" href="/catalog/catalog.css">
</head>
<body>
<main class="catalog rating-page">
<nav><a class="catalog-button" href="/">Каталог игр</a> <a class="catalog-button" href="${isPlatformer ? game.href : `${game.href}instructions`}">Играть</a></nav>
<h1>Рейтинг · ${game.title}</h1>
${rankings}
${personalResults}
${totalsContent}
</main>
</body>
</html>`;
}

export function renderCatalog(
  nickname: string,
  top: (game: string) => RecordEntry[],
  antistressTop: AntistressRecord[] = [],
) {
  const listedGames = games.filter((game) => game.id !== quickGame.id);
  listedGames.push(antistress);
  const cards = listedGames
    .map((game) => {
      const title = game.catalogTitle ?? game.title;
      const cover = `<img src="${game.image}" alt="${game.imageAlt}" width="1200" height="675"${game === antistress ? ' loading="lazy" decoding="async"' : ""}>`;
      const launchHref = `${game.href}instructions`;
      return `<article class="game-card">
  <a class="game-card__preview" href="${launchHref}" aria-label="Открыть игру ${title}" style="--cover: url('${game.image}')">
    ${game === antistress ? `<picture><source media="(max-width: 960px)" srcset="/catalog/antistress-mobile.webp">${cover}</picture>` : cover}
    <span class="game-card__play-indicator" aria-hidden="true">▶</span>
  </a>
  <div class="game-card__body">
    <h2>${title}</h2>
    <p class="game-card__description">${game.description}</p>
    <div class="game-card__rating"><h3>Топ-5</h3>${game === antistress ? renderAntistressRows(antistressTop) : renderRecords(top(game.id), false, game.id)}<a href="${game.href}rating">Полный рейтинг</a></div>
    <a class="catalog-button" href="${launchHref}">К игре</a>
  </div>
 </article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="ru">
  <head>
<link rel="icon" href="/icons/icon-192.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/icons/manifest.webmanifest">
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
    <meta name="color-scheme" content="dark">
    <title>Ильсур - пИтух</title>
    <link rel="stylesheet" href="/catalog/catalog.css">
  </head>
  <body>
    <main class="catalog" aria-label="Игры, где можно отпетушить Ильсура">
      <header class="catalog-header">
        <div class="catalog-brand">
          <p class="catalog-kicker">ВСЕ ВОКРУГ ЗНАЮТ, ЧТО</p>
          <h1>Ильсур - пИтух</h1>
        </div>
        <div class="catalog-account">
          <p id="player-nickname">Привет, <b>${escapeHtml(nickname)}</b></p>
          <div class="catalog-account-actions">
            <form method="get" action="/"><button class="refresh-button" type="submit">Обновить рейтинг</button></form>
            <form method="post" action="/logout"><button class="logout-button" type="submit">Выйти</button></form>
          </div>
        </div>
      </header>
      <section class="catalog-library" aria-labelledby="library-title">
        <div class="section-heading">
          <div>
            <p class="catalog-kicker">ВЫБИРАЙ И ЗАЛЕТАЙ</p>
            <h2 id="library-title">Игры, где можно отпетушить Ильсура</h2>
          </div>
          <p class="library-count">${String(listedGames.length).padStart(2, "0")} <span>ИГР</span></p>
        </div>
        <div class="game-grid">${cards}</div>
      </section>
    </main>
  </body>
</html>`;
}
