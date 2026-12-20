import { choices, type Room } from "../../../server/pituhopoly/room.js";
import { tiles, titles } from "../../../server/pituhopoly/map.js";
type View = {
  id: string;
  who: number;
  game: Room;
  online: boolean[];
  canTimeout: boolean;
};
const marks = ["♥", "◆", "▲", "✦"];
const pieces = ["🐓", "🦚", "🐷", "🦆"];
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
function button(command: string, label: string, primary = false) {
  return `<button data-command="${command}" class="${primary ? "primary" : ""}">${label}</button>`;
}
function board(r: Room) {
  return (
    '<div class="board"><div class="city"><b>' +
    escape(r.message) +
    "</b></div>" +
    tiles
      .map((tile, n) => {
        const x = n <= 6 ? n + 1 : n <= 12 ? 7 : n <= 18 ? 19 - n : 1;
        const y = n <= 6 ? 7 : n <= 12 ? 13 - n : n <= 18 ? 1 : n - 17;
        const k = r.assets.findIndex((e) => e.index === n);
        const e = r.assets[k];
        const tokens = r.players
          .map((p, i) => (!p.out && p.position === n ? pieces[i] : ""))
          .join("");
        const flag =
          e && e.owner >= 0
            ? `<small>${marks[e.owner]}${e.pledged ? "З" : e.level}</small>`
            : "";
        return `<div class="tile" style="grid-area:${y}/${x}" title="${titles[n]}">${e ? `<i style="background-position:${((k % 4) * 100) / 3}% ${(Math.floor(k / 4) * 100) / 3}%"></i>` : ""}${tile}${tokens ? "<span>" + tokens + "</span>" : ""}${flag}</div>`;
      })
      .join("") +
    "</div>"
  );
}
export function display({ game: r, who, online, canTimeout }: View) {
  const me = r.players[who]!;
  const lobby = r.phase === "lobby";
  const playing = r.phase !== "done";
  let html =
    `<h1>${r.quick ? "20 раундов" : "Классика"} · ${lobby ? "Комната" : playing ? "Раунд " + r.round : "Финал"}</h1><div class="seats">` +
    r.players
      .map(
        (p, i) =>
          `<div class="seat ${i === r.turn ? "active" : ""}">${pieces[i]} ${escape(p.name)} ${i === who ? "(ты)" : ""}<br>${online[i] ? "🟢" : "⚪"} ${lobby ? (p.ready ? "Готов" : "В ожидании") : p.out ? "Выбыл" : marks[i] + " " + p.money + " ●"}</div>`,
      )
      .join("") +
    "</div>";
  if (lobby) {
    html +=
      '<p>Приглашение · от 2 до 4 игроков</p><input readonly aria-label="Ссылка" value="' +
      location.href +
      '"><div class="row">' +
      button("copy", "Копировать") +
      button("ready", me.ready ? "Не готов" : "Готов", true) +
      "</div>";
    if (!who && r.players.length >= 2 && r.players.every((p) => p.ready))
      html += button("start", "Начать партию", true);
  } else {
    html +=
      "<p>" +
      (!playing
        ? "Победа · " + escape(r.victors.join(", "))
        : "Ход · " +
          escape(r.players[r.turn]!.name) +
          " · 🎲 " +
          r.dice.join(" + ")) +
      "</p>" +
      board(r);
    if (playing && who === r.turn) {
      html +=
        '<div class="actions">' +
        (r.phase === "roll"
          ? button("roll", "Бросить!", true)
          : button("end", "Передать ход", true));
      for (const a of choices(r))
        html += button(
          a.label + ":" + a.index,
          a.label + " · " + titles[a.index] + " · " + -a.cost,
        );
      html += "</div>";
    } else if (playing && canTimeout && !me.out)
      html += button("timeout", "Вывести неактивного игрока");
  }
  return (
    html +
    (playing && !me.out
      ? '<div class="leave">' + button("leave", "Покинуть комнату") + "</div>"
      : '<p><a href="/pituhopoly/friends">Создать новую комнату</a></p>')
  );
}
const panel = document.querySelector("section")!;
const status = document.querySelector("output")!;
const storageKey = "seat." + document.querySelector("main")!.dataset.profile;
const token = localStorage.getItem(storageKey) ?? crypto.randomUUID();
localStorage.setItem(storageKey, token);
let id = new URLSearchParams(location.search).get("room");
let current: View | undefined;
let busy = false;
let generation = 0;
export async function send(command: string) {
  if (busy) return;
  const ticket = ++generation;
  busy = command !== "poll";
  try {
    if (command === "copy") {
      await navigator.clipboard.writeText(location.href);
      status.textContent = "Ссылка скопирована";
      return;
    }
    if (
      command === "leave" &&
      !confirm("Выйти из комнаты и отказаться от места?")
    )
      return;
    const response = await fetch("/api/pituhopoly/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        token,
        command,
        version: current?.game.version,
      }),
    });
    if (ticket !== generation) return;
    if (!response.ok) {
      status.textContent =
        response.status === 409
          ? "Комната изменилась или заполнена"
          : "Комната недоступна";
      return;
    }
    if (command === "leave") {
      location.assign("/pituhopoly/friends");
      return;
    }
    const view: View = await response.json();
    if (!id) {
      id = view.id;
      history.replaceState(null, "", "?room=" + id);
    }
    status.textContent = "В сети";
    if (JSON.stringify(current) !== JSON.stringify(view))
      panel.innerHTML = display(view);
    current = view;
  } catch {
    status.textContent =
      command === "copy"
        ? "Скопируй ссылку из поля"
        : "Связь потеряна · повторяем";
  } finally {
    if (ticket === generation) busy = false;
  }
}
panel.onclick = (ev) => {
  const command = (ev.target as HTMLElement).dataset.command;
  if (command) void send(command);
};
if (id) void send("join");
else
  panel.innerHTML =
    '<img src="/catalog/pituhopoly.webp" alt="Питухополия"><h1>Создать комнату</h1><div class="row">' +
    button("quick", "20 раундов", true) +
    button("classic", "Классика") +
    "</div>";
setInterval(() => {
  if (id) void send(current ? "poll" : "join");
}, 1500);
