import {
  createGameState,
  pauseGame,
  restartGame,
  resumeGame,
  startHarderEncore,
  stepGame,
} from "./game.js";
import { renderCampaignStatus } from "./campaign-ui.js";
import {
  clearInput,
  createInputState,
  isGameAction,
  pressPointer,
  readControls,
  releasePointer,
  updateKeyboardInput,
} from "./input.js";
import { drawPlatformerScene } from "./scene.js";
import { currentLevel } from "./campaign.js";

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
const context = canvas?.getContext("2d");
const gameStateOutput =
  document.querySelector<HTMLOutputElement>("#game-state");
const gameSurface = document.querySelector<HTMLElement>(".prototype");
const levelNameOutput = document.querySelector<HTMLElement>("#level-name");
const levelTimeOutput = document.querySelector<HTMLElement>("#level-time");
const livesOutput = document.querySelector<HTMLElement>("#lives");
const scoreOutput = document.querySelector<HTMLElement>("#score");
const timeBonusOutput = document.querySelector<HTMLElement>("#time-bonus");
const checkpointOutput =
  document.querySelector<HTMLElement>("#checkpoint-name");
const bossStatus = document.querySelector<HTMLElement>("#boss-status");
const bossHealth = document.querySelector<HTMLElement>("#boss-health");
const pauseButton = document.querySelector<HTMLButtonElement>("#pause");
const campaignOverlay =
  document.querySelector<HTMLElement>("#campaign-overlay");
const overlayTitle = document.querySelector<HTMLElement>("#overlay-title");
const overlayMessage = document.querySelector<HTMLElement>("#overlay-message");
const resumeButton = document.querySelector<HTMLButtonElement>("#resume");
const restartButton = document.querySelector<HTMLButtonElement>("#restart");
const catalogLink = document.querySelector<HTMLAnchorElement>("#catalog");

if (
  !canvas ||
  !context ||
  !gameStateOutput ||
  !gameSurface ||
  !levelNameOutput ||
  !levelTimeOutput ||
  !livesOutput ||
  !scoreOutput ||
  !timeBonusOutput ||
  !checkpointOutput ||
  !bossStatus ||
  !bossHealth ||
  !pauseButton ||
  !campaignOverlay ||
  !overlayTitle ||
  !overlayMessage ||
  !resumeButton ||
  !restartButton ||
  !catalogLink
) {
  throw new Error("Не удалось подготовить Canvas третьей игры");
}

const gameCanvas = canvas;
const gameContext = context;
const statusOutput = gameStateOutput;
const interactiveSurface = gameSurface;
const levelLabel = levelNameOutput;
const timeLabel = levelTimeOutput;
const livesLabel = livesOutput;
const scoreLabel = scoreOutput;
const timeBonusLabel = timeBonusOutput;
const checkpointLabel = checkpointOutput;
const bossStatusLabel = bossStatus;
const bossHealthLabel = bossHealth;
const pauseControl = pauseButton;
const overlay = campaignOverlay;
const titleLabel = overlayTitle;
const messageLabel = overlayMessage;
const resumeControl = resumeButton;
const restartControl = restartButton;
const catalogControl = catalogLink;
const statusElements = {
  levelName: levelLabel,
  levelTime: timeLabel,
  lives: livesLabel,
  checkpoint: checkpointLabel,
  pause: pauseControl,
  overlay,
  title: titleLabel,
  message: messageLabel,
  resume: resumeControl,
  restart: restartControl,
  catalog: catalogControl,
};
const input = createInputState();
let game = createGameState();
const actionButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-action]"),
).flatMap((button) => {
  const action = button.dataset.action;
  return isGameAction(action) ? [{ button, action }] : [];
});

interactiveSurface.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

function syncButtons() {
  const controls = readControls(input);
  for (const { button, action } of actionButtons) {
    button.setAttribute("aria-pressed", String(controls[action]));
    if (action === "shoot") button.disabled = game.player.size !== "fire";
  }
}

window.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (!updateKeyboardInput(input, event.code, true)) return;
  event.preventDefault();
  syncButtons();
});

window.addEventListener("keyup", (event) => {
  if (!updateKeyboardInput(input, event.code, false)) return;
  event.preventDefault();
  syncButtons();
});

for (const { button, action } of actionButtons) {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pressPointer(input, event.pointerId, action);
    syncButtons();
  });

  const release = (event: PointerEvent) => {
    releasePointer(input, event.pointerId);
    syncButtons();
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

function clearHeldInput() {
  clearInput(input);
  syncButtons();
}

function pause() {
  if (!pauseGame(game)) return;
  clearHeldInput();
  previousFrameTime = null;
  updateStatus();
}

function resume() {
  if (!resumeGame(game)) return;
  previousFrameTime = null;
  updateStatus();
}

function togglePause() {
  if (game.campaign.status === "playing") pause();
  else if (game.campaign.status === "paused") resume();
}

pauseControl.addEventListener("click", pause);
resumeControl.addEventListener("pointerup", resume);
resumeControl.addEventListener("click", resume);
function activateRestart() {
  if (game.campaign.status === "complete") startHarderEncore(game);
  else restartGame(game);
  clearHeldInput();
  previousFrameTime = null;
  updateStatus();
}
let lastRestartPointerActivation = -Infinity;
restartControl.addEventListener("pointerup", (event) => {
  if (event.button !== 0) return;
  lastRestartPointerActivation = performance.now();
  activateRestart();
});
restartControl.addEventListener("click", () => {
  if (performance.now() - lastRestartPointerActivation < 250) return;
  activateRestart();
});

window.addEventListener("keydown", (event) => {
  if (event.code !== "Escape" || event.repeat) return;
  event.preventDefault();
  togglePause();
});

window.addEventListener("blur", () => {
  clearHeldInput();
  pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearHeldInput();
    pause();
  }
});

let previousFrameTime: number | null = null;

function updateStatus() {
  renderCampaignStatus(game.campaign, statusElements, statusOutput);
  scoreLabel.textContent = String(game.score);
  statusOutput.dataset.score = String(game.score);
  statusOutput.dataset.enemyDefeats = String(game.enemyDefeats);
  statusOutput.dataset.timeBonus = String(game.timeBonusPoints);
  statusOutput.dataset.timeBonusActive = String(game.timeBonusActive);
  timeBonusLabel.hidden = !game.timeBonusActive;
  statusOutput.dataset.playerSize = game.player.size;
  statusOutput.dataset.inSecretRoom = String(game.inSecretRoom);
  statusOutput.dataset.brokenBricks = String(game.brokenBricks.length);
  statusOutput.dataset.coinPickups = String(game.coinPickups.length);
  const boss = game.enemies.find((enemy) => enemy.kind === "boss");
  bossStatusLabel.hidden = !boss;
  bossHealthLabel.textContent = String(boss?.health ?? 0);
  statusOutput.dataset.bossHealth = String(boss?.health ?? 0);
}

function renderFrame(now: number) {
  const elapsedSeconds =
    previousFrameTime === null
      ? 0
      : Math.max((now - previousFrameTime) / 1000, 0);
  previousFrameTime = now;
  stepGame(game, readControls(input), elapsedSeconds);
  drawPlatformerScene(gameContext, gameCanvas.width, gameCanvas.height, game);
  statusOutput.dataset.playerX = String(Math.round(game.player.x));
  statusOutput.dataset.playerY = String(Math.round(game.player.y));
  statusOutput.dataset.grounded = String(game.player.grounded);
  statusOutput.dataset.jumpsUsed = String(game.player.jumpsUsed);
  statusOutput.dataset.crouched = String(game.player.crouched);
  statusOutput.dataset.shotsFired = String(game.shotsFired);
  statusOutput.dataset.projectileBounces = String(game.projectileBounces);
  statusOutput.dataset.cameraX = String(Math.round(game.cameraX));
  statusOutput.dataset.cameraY = String(Math.round(game.cameraY));
  const nextPit = currentLevel(game.campaign).pits.find(
    (pit) => pit.x + pit.width > game.player.x,
  );
  statusOutput.dataset.nextPitX = nextPit ? String(nextPit.x) : "";
  statusOutput.dataset.nextPitWidth = nextPit ? String(nextPit.width) : "";
  const nextEnemy = game.enemies
    .filter(
      (enemy) =>
        enemy.kind !== "boss" && enemy.x + enemy.width >= game.player.x,
    )
    .reduce<(typeof game.enemies)[number] | undefined>(
      (nearest, enemy) => (!nearest || enemy.x < nearest.x ? enemy : nearest),
      undefined,
    );
  statusOutput.dataset.nextEnemyX = nextEnemy
    ? String(Math.round(nextEnemy.x))
    : "";
  statusOutput.dataset.nextEnemyId = nextEnemy?.id ?? "";
  const currentBoat = game.movingPlatforms.find(
    (platform) =>
      game.player.grounded &&
      game.player.x + game.player.width > platform.x &&
      game.player.x < platform.x + platform.width &&
      Math.abs(game.player.y + game.player.height - platform.y) < 2,
  );
  statusOutput.dataset.onBoat = String(Boolean(currentBoat));
  statusOutput.dataset.onBoatId = currentBoat?.id ?? "";
  statusOutput.dataset.onBoatX = currentBoat
    ? String(Math.round(currentBoat.x))
    : "";
  statusOutput.dataset.onBoatWidth = currentBoat
    ? String(currentBoat.width)
    : "";
  updateStatus();
  syncButtons();
  requestAnimationFrame(renderFrame);
}

requestAnimationFrame(renderFrame);
