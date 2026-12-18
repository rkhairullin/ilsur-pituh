import { Game, shape } from "./game.js";
import { BackgroundMusic } from "../../shared/music/player.js";
import { musicTracks } from "../../shared/music/playlist.js";
import tiles from "./tiles.webp";

const el = (id: string) => document.getElementById(id)!;
const canvas = (id: string) => (el(id) as HTMLCanvasElement).getContext("2d")!;
const field = canvas("field"),
  next = canvas("next");
const overlay = document.querySelector("aside")!,
  play = document.querySelector<HTMLButtonElement>(".play")!,
  status = el("status");
const music = new BackgroundMusic(musicTracks);
const img = new Image();
let game = new Game(),
  running = false,
  enabled = true,
  started = false;
let timer = 0,
  flash = 0;
const held = new Map<number, number>();
const grid = document.createElement("canvas");
grid.width = 1280;
grid.height = 2560;
const bg = grid.getContext("2d")!;
bg.fillStyle = "#100923";
bg.fillRect(0, 0, 1280, 2560);
bg.fillStyle = "#21153c";
for (let x = 0; x < 10; x++)
  for (let y = 0; y < 20; y++) bg.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
function tile(
  ctx: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  size = 128,
) {
  ctx.drawImage(
    img,
    (id % 4) * 128,
    Math.floor(id / 4) * 128,
    128,
    128,
    x * size,
    y * size,
    size,
    size,
  );
}
function render() {
  field.drawImage(grid, 0, 0);
  game.board.forEach((row, y) =>
    row.forEach((id, x) => {
      if (id >= 0) tile(field, id, x, y);
    }),
  );
  if (!game.over) {
    const landing = game.landing();
    field.globalAlpha = 0.32;
    for (const c of game.cells)
      tile(field, c.tile, game.x + c.x, landing + c.y);
    field.globalAlpha = 1;
    for (const c of game.cells) tile(field, c.tile, game.x + c.x, game.y + c.y);
  }
  next.clearRect(0, 0, 384, 192);
  const { size, cells } = shape(game.next);
  for (const c of cells)
    tile(next, c.tile, c.x + (4 - size) / 2, c.y - (size === 4 ? 0.5 : 0), 96);
  el("score").textContent = String(game.score);
  el("lines").textContent = String(game.lines);
  el("level").textContent = String(game.level);
}
let key = "",
  opening: Promise<boolean>;
async function post(id: string, body: object) {
  try {
    return (
      await fetch("/api/games/pride/rounds/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      })
    ).ok;
  } catch {
    return false;
  }
}
function startRound() {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  key = hex.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
  opening = post(key, {});
}
async function save() {
  const id = key,
    result = { score: game.score, caught: game.lines };
  el("retry").hidden = true;
  status.textContent = "Сохраняем результат…";
  const ok =
    ((await opening) || (await post(id, {}))) && (await post(id, result));
  if (key !== id) return;
  status.textContent = ok
    ? "Результат в рейтинге!"
    : "Не удалось сохранить результат.";
  el("retry").hidden = ok;
}
el("retry").onclick = () => void save();
function stop() {
  if (!running) return;
  running = false;
  clearTimeout(timer);
  music.pause();
  held.forEach((t) => clearTimeout(t));
  held.clear();
  overlay.hidden = false;
  document.querySelector("h1")!.textContent = game.over
    ? "Танцпол забит!"
    : "Пауза";
  play.textContent = game.over ? "Ещё партию" : "Продолжить";
  status.textContent = "Очки · " + game.score;
  if (game.over) {
    document.querySelector("h1")!.textContent += " " + game.score;
    void save();
  }
}
function schedule() {
  clearTimeout(timer);
  timer = window.setTimeout(
    () => {
      if (!game.move(0, 1)) lock();
      else {
        render();
        schedule();
      }
    },
    Math.max(95, 850 * Math.pow(0.81, game.level - 1)),
  );
}
function lock() {
  const old = game.score;
  game.lock();
  if (old !== game.score) {
    const out = document.querySelector("output")!;
    out.textContent = "Ку-ка-ре-ку! +" + (game.score - old);
    clearTimeout(flash);
    flash = window.setTimeout(() => (out.textContent = ""), 800);
  }
  render();
  if (game.over) stop();
  else schedule();
}
function action(key: string) {
  if (!running) return;
  switch (key) {
    case "ArrowLeft":
      game.move(-1, 0);
      break;
    case "ArrowRight":
      game.move(1, 0);
      break;
    case "ArrowUp":
      game.rotate();
      break;
    case "ArrowDown":
      if (!game.move(0, 1)) return lock();
      break;
    case "Space":
      game.y = game.landing();
      return lock();
  }
  render();
}
play.onclick = () => {
  if (!started || game.over) {
    if (game.over) game = new Game();
    started = true;
    startRound();
    el("retry").hidden = true;
  }
  overlay.hidden = true;
  running = true;
  if (enabled) music.start();
  render();
  schedule();
};
el("pause").onclick = stop;
el("audio").onclick = () => {
  enabled = !enabled;
  el("audio").textContent = enabled ? "♫" : "×♫";
  if (running && enabled) music.start();
  else music.pause();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    stop();
    return;
  }
  if (
    !running ||
    !["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(
      e.code,
    )
  )
    return;
  e.preventDefault();
  if (!e.repeat || !["ArrowUp", "Space"].includes(e.code)) action(e.code);
});
for (const button of document.querySelectorAll<HTMLButtonElement>(
  "footer button",
)) {
  const code = button.dataset.key!;
  button.onpointerdown = (e) => {
    if (!running) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    action(code);
    if (code === "ArrowUp" || !running) return;
    const repeat = () => {
      action(code);
      if (running)
        held.set(
          e.pointerId,
          window.setTimeout(repeat, code === "ArrowDown" ? 48 : 85),
        );
    };
    held.set(e.pointerId, window.setTimeout(repeat, 180));
  };
  button.onlostpointercapture =
    button.onpointercancel =
    button.onpointerup =
      (e) => {
        clearTimeout(held.get(e.pointerId));
        held.delete(e.pointerId);
      };
  button.onclick = (e) => {
    if (e.detail === 0) action(code);
  };
}
const loading = document.querySelector<HTMLElement>(".game-loading")!;
const soundtrack = music.preload();
el("stage").textContent = "Загружаем фигуры…";
img.onload = async () => {
  el("stage").textContent = "Настраиваем музыку…";
  await soundtrack;
  loading.hidden = true;
  render();
  play.disabled = false;
  status.textContent = "Собери ряд. Зажги танцпол!";
};
img.onerror = () => {
  loading.hidden = true;
  status.textContent = "Фигуры не загрузились";
  play.textContent = "Обновить";
  play.disabled = false;
  play.onclick = () => location.reload();
};
img.src = tiles;
