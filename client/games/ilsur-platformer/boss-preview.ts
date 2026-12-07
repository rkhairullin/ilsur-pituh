import {
  clearInput,
  createInputState,
  pressPointer,
  readControls,
  releasePointer,
  updateKeyboardInput,
} from "./input.js";
import { BOSS_EFFECT_URLS, BOSS_POSE_URLS, BOSS_SPRITE_URLS } from "./scene.js";

export const BOSS_PREVIEWS = {
  meadow: {
    name: "Травокруш",
    taunt: "Ильсур, сейчас я тебя так затопчу, что здесь вырастет новый луг!",
    health: 5,
    color: "#76502e",
    accent: "#78b84e",
    palette: "meadow",
  },
  dungeon: {
    name: "Жароклык",
    taunt: "Приготовься стать угольком!",
    health: 5,
    color: "#50333c",
    accent: "#ef6d3d",
    palette: "dungeon",
  },
  water: {
    name: "Грозокрыл",
    taunt: "Сейчас я поджарю тебя прямо в воде!",
    health: 5,
    color: "#146b82",
    accent: "#57e8ed",
    palette: "water",
  },
  mountains: {
    name: "Сугробыч",
    taunt: "Ещё шаг — и ты станешь частью этого сугроба!",
    health: 5,
    color: "#cfeafa",
    accent: "#6da5cb",
    palette: "mountains",
  },
  final: {
    name: "Директор скуки",
    taunt: "Ильсур, я прикончу твой выход!",
    health: 9,
    color: "#4e4854",
    accent: "#aaa0b2",
    palette: "boss",
  },
} as const;

export type BossPreviewId = keyof typeof BOSS_PREVIEWS;
export type BossPhase =
  "intro" | "idle" | "warning" | "attack" | "recovery" | "hurt" | "defeated";
export type PreviewStatus = "playing" | "won" | "lost";

export interface PreviewProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: "fire" | "snow" | "electric";
}

export interface BossPreviewState {
  id: BossPreviewId;
  status: PreviewStatus;
  phase: BossPhase;
  phaseTime: number;
  age: number;
  timer: number;
  player: {
    x: number;
    y: number;
    vy: number;
    facing: -1 | 1;
    size: "small" | "large" | "fire";
    lives: number;
    invulnerable: number;
    grounded: boolean;
  };
  boss: {
    x: number;
    y: number;
    health: number;
    maxHealth: number;
    targetX: number;
    flash: number;
    attackHit: boolean;
  };
  pickups: { mushroom: boolean; flower: boolean };
  projectiles: PreviewProjectile[];
  shootCooldown: number;
  jumpHeld: boolean;
  message: string;
}

export interface PreviewControls {
  left: boolean;
  right: boolean;
  jump: boolean;
  crouch: boolean;
  shoot: boolean;
}

export function isBossPreviewId(value: string | null): value is BossPreviewId {
  return value !== null && Object.hasOwn(BOSS_PREVIEWS, value);
}

export function renderFightResult(
  panel: HTMLElement,
  title: HTMLElement,
  status: PreviewStatus,
) {
  panel.hidden = status === "playing";
  title.textContent = status === "won" ? "Победа!" : "Поражение";
}

export function createBossPreviewState(id: BossPreviewId): BossPreviewState {
  const health = BOSS_PREVIEWS[id].health;
  return {
    id,
    status: "playing",
    phase: "intro",
    phaseTime: 1.9,
    age: 0,
    timer: 300,
    player: {
      x: 132,
      y: 394,
      vy: 0,
      facing: 1,
      size: "small",
      lives: 3,
      invulnerable: 0,
      grounded: true,
    },
    boss: {
      x: 744,
      y: 346,
      health,
      maxHealth: health,
      targetX: 160,
      flash: 0,
      attackHit: false,
    },
    pickups: { mushroom: false, flower: false },
    projectiles: [],
    shootCooldown: 0,
    jumpHeld: false,
    message: BOSS_PREVIEWS[id].taunt,
  };
}

function setPhase(state: BossPreviewState, phase: BossPhase, time: number) {
  state.phase = phase;
  state.phaseTime = time;
}

function damagePlayer(state: BossPreviewState) {
  if (state.player.invulnerable > 0) return;
  state.player.invulnerable = 1.15;
  if (state.player.size === "fire") state.player.size = "large";
  else if (state.player.size === "large") state.player.size = "small";
  else {
    state.player.lives -= 1;
    if (state.player.lives <= 0) {
      state.status = "lost";
      state.message = "Ильсур пал! Попробуй ещё раз от флага.";
      return;
    }
    state.player.x = 132;
    state.player.y = 394;
    state.player.vy = 0;
    state.player.size = "small";
    state.player.grounded = true;
    state.pickups = { mushroom: false, flower: false };
    state.projectiles = [];
    state.boss.x = 744;
    state.boss.y = 346;
    state.boss.health = state.boss.maxHealth;
    state.boss.attackHit = false;
    setPhase(state, "idle", 1.1);
    state.message = "Флаг сработал! Босс восстановил силы.";
  }
}

function damageBoss(state: BossPreviewState) {
  if (state.phase !== "recovery" || state.boss.health <= 0) return false;
  state.boss.health -= 1;
  state.boss.flash = 0.22;
  if (state.boss.health <= 0) {
    setPhase(state, "defeated", 1.25);
    state.message = "";
    return true;
  }
  setPhase(state, "hurt", 0.22);
  state.message = "Попал! Босс пошатнулся.";
  return true;
}

function beginWarning(state: BossPreviewState) {
  state.boss.targetX = state.player.x + 20;
  state.boss.attackHit = false;
  setPhase(state, "warning", 0.95);
  state.message = "";
}

function launchAttack(state: BossPreviewState) {
  const { id, boss, player } = state;
  if (id === "meadow") {
    boss.x = Math.max(420, boss.x - 235);
  } else if (id === "dungeon") {
    state.projectiles.push({
      x: boss.x + 14,
      y: boss.y + 30,
      vx: -260,
      vy: -110,
      kind: "fire",
    });
    boss.y = 286;
  } else if (id === "water") {
    state.projectiles.push({
      x: boss.x,
      y: 338,
      vx: -350,
      vy: 0,
      kind: "electric",
    });
  } else if (id === "mountains") {
    state.projectiles.push({
      x: boss.x,
      y: boss.y + 20,
      vx: -230,
      vy: -250,
      kind: "snow",
    });
  }
  boss.attackHit = true;
}

function hitPlayerWithAttack(state: BossPreviewState) {
  const playerCenter = state.player.x + 20;
  if (state.id === "final") {
    const inStrikeLane = Math.abs(playerCenter - state.boss.targetX) < 42;
    const behindPillar = [380, 550].some(
      (pillarX) => Math.abs(playerCenter - pillarX) < 30,
    );
    if (inStrikeLane && !behindPillar) damagePlayer(state);
    return;
  }
  if (state.id === "meadow") {
    const inChargePath = state.player.x < state.boss.x + 120;
    if (inChargePath) damagePlayer(state);
  }
}

function stepBossPhase(state: BossPreviewState, delta: number) {
  state.phaseTime = Math.max(0, state.phaseTime - delta);
  if (state.phase === "intro" && state.phaseTime === 0) {
    state.message = "";
    setPhase(state, "idle", 0.8);
  } else if (state.phase === "idle" && state.phaseTime === 0) {
    beginWarning(state);
  } else if (state.phase === "warning" && state.phaseTime === 0) {
    launchAttack(state);
    hitPlayerWithAttack(state);
    setPhase(state, "attack", 0.48);
  } else if (state.phase === "attack" && state.phaseTime === 0) {
    state.boss.x = 744;
    state.boss.y = 346;
    setPhase(state, "recovery", 1.05);
  } else if (state.phase === "recovery" && state.phaseTime === 0) {
    state.message = "";
    setPhase(state, "idle", 0.95);
  } else if (state.phase === "hurt" && state.phaseTime === 0) {
    state.message = "";
    setPhase(state, "recovery", 0.45);
  } else if (state.phase === "defeated" && state.phaseTime === 0) {
    state.status = "won";
    state.message = "Босс побеждён! Путь к замку открыт.";
  }
}

function overlaps(
  left: number,
  top: number,
  width: number,
  height: number,
  otherLeft: number,
  otherTop: number,
  otherWidth: number,
  otherHeight: number,
) {
  return (
    left < otherLeft + otherWidth &&
    left + width > otherLeft &&
    top < otherTop + otherHeight &&
    top + height > otherTop
  );
}

function movePlayer(
  state: BossPreviewState,
  controls: PreviewControls,
  delta: number,
) {
  const player = state.player;
  const direction = Number(controls.right) - Number(controls.left);
  player.facing = direction === 0 ? player.facing : direction < 0 ? -1 : 1;
  player.x = Math.min(900, Math.max(48, player.x + direction * 260 * delta));
  if (player.y >= 394 && player.vy >= 0) {
    player.y = 394;
    player.vy = 0;
    player.grounded = true;
  }
  const jumpStarted = controls.jump && !state.jumpHeld;
  if (jumpStarted && player.grounded) {
    player.vy = -600;
    player.grounded = false;
  }
  state.jumpHeld = controls.jump;
  const previousBottom = player.y + 56;
  player.vy += 1500 * delta;
  player.y = Math.min(394, player.y + player.vy * delta);
  if (player.y === 394) {
    player.vy = 0;
    player.grounded = true;
  }
  if (!state.pickups.mushroom && player.x + 42 >= 230) {
    state.pickups.mushroom = true;
    player.size = "large";
    state.message = "Гриб: Ильсур стал большим!";
  }
  if (!state.pickups.flower && player.x + 42 >= 340) {
    state.pickups.flower = true;
    player.size = "fire";
    state.message = "Цветок: теперь можно стрелять!";
  }
  if (
    state.boss.health > 0 &&
    overlaps(player.x, player.y, 42, 56, state.boss.x, state.boss.y, 94, 104)
  ) {
    if (player.vy > 0 && previousBottom <= state.boss.y + 16) {
      player.y = state.boss.y - 56;
      player.vy = -300;
      player.grounded = false;
      damageBoss(state);
    } else if (state.id === "meadow" && state.phase === "attack") {
      damagePlayer(state);
    } else {
      player.x = Math.min(player.x, state.boss.x - 44);
    }
  }
}

function stepProjectiles(state: BossPreviewState, delta: number) {
  state.projectiles = state.projectiles.filter((projectile) => {
    projectile.vy += projectile.kind === "electric" ? 0 : 680 * delta;
    projectile.x += projectile.vx * delta;
    projectile.y += projectile.vy * delta;
    if (
      projectile.kind === "fire" &&
      overlaps(
        projectile.x - 10,
        projectile.y - 8,
        20,
        16,
        state.boss.x,
        state.boss.y,
        94,
        104,
      )
    ) {
      damageBoss(state);
      return false;
    }
    if (
      projectile.kind !== "fire" &&
      overlaps(
        projectile.x - 12,
        projectile.y - 10,
        24,
        20,
        state.player.x,
        state.player.y,
        42,
        56,
      )
    ) {
      damagePlayer(state);
      return false;
    }
    return projectile.x > -40 && projectile.x < 1000 && projectile.y < 560;
  });
}

export function stepBossPreview(
  state: BossPreviewState,
  controls: PreviewControls,
  elapsedSeconds: number,
) {
  if (state.status !== "playing") return;
  const delta = Math.min(0.05, Math.max(0, elapsedSeconds));
  if (delta === 0) return;
  state.age += delta;
  state.player.invulnerable = Math.max(0, state.player.invulnerable - delta);
  state.boss.flash = Math.max(0, state.boss.flash - delta);
  state.shootCooldown = Math.max(0, state.shootCooldown - delta);
  if (state.phase !== "intro" && state.phase !== "defeated") {
    state.timer = Math.max(0, state.timer - delta);
    if (state.timer === 0) {
      state.status = "lost";
      state.message = "Время вышло! Попробуй ещё раз от флага.";
      return;
    }
  }
  if (state.phase === "intro") {
    stepBossPhase(state, delta);
    return;
  }
  if (state.phase !== "defeated") movePlayer(state, controls, delta);
  if (
    controls.shoot &&
    state.player.size === "fire" &&
    state.shootCooldown === 0
  ) {
    state.projectiles.push({
      x: state.player.x + (state.player.facing === 1 ? 42 : 0),
      y: state.player.y + 32,
      vx: state.player.facing * 520,
      vy: 110,
      kind: "fire",
    });
    state.shootCooldown = 0.3;
  }
  stepProjectiles(state, delta);
  if (state.status === "playing") stepBossPhase(state, delta);
}

const bossPoseImageSources = Object.fromEntries(
  Object.entries(BOSS_POSE_URLS).flatMap(([id, poses]) =>
    Object.entries(poses).map(([pose, src]) => [
      `boss-pose-${id}-${pose}`,
      src!,
    ]),
  ),
);
const bossEffectImageSources = Object.fromEntries(
  Object.entries(BOSS_EFFECT_URLS).map(([name, src]) => [
    `boss-effect-${name}`,
    src,
  ]),
);
const imageSources = {
  small: new URL(
    "./assets/art/player/approved/small-idle-right.png",
    import.meta.url,
  ).href,
  large: new URL(
    "./assets/art/player/approved/large-idle-right.png",
    import.meta.url,
  ).href,
  fire: new URL(
    "./assets/art/player/approved/fire-idle-right.png",
    import.meta.url,
  ).href,
  finalBoss: new URL("./assets/art/enemies/final-boss.webp", import.meta.url)
    .href,
  ...Object.fromEntries(
    Object.entries(BOSS_SPRITE_URLS).map(([id, src]) => [`boss-${id}`, src]),
  ),
  ...bossPoseImageSources,
  ...bossEffectImageSources,
  bossFireball: new URL("./assets/art/items/fireball.webp", import.meta.url)
    .href,
} as const;
const loadedImages = new Map<string, HTMLImageElement>();
for (const [key, src] of Object.entries(imageSources)) {
  const image = new Image();
  image.src = src;
  loadedImages.set(key, image);
}

function drawPixelBoss(
  context: CanvasRenderingContext2D,
  state: BossPreviewState,
) {
  const { id, boss, phase, age } = state;
  const data = BOSS_PREVIEWS[id];
  const pose =
    phase === "defeated"
      ? "defeated"
      : phase === "hurt"
        ? "hurt"
        : phase === "attack"
          ? id === "final"
            ? "attack-lightning"
            : "attack"
          : phase === "warning" && id === "dungeon"
            ? "windup"
            : undefined;
  const image =
    (pose && loadedImages.get(`boss-pose-${id}-${pose}`)) ||
    loadedImages.get(`boss-${id}`);
  if (image?.complete && image.naturalWidth > 0) {
    const bob = phase === "idle" ? Math.sin(age * 4) * 2 : 0;
    const recoil = phase === "hurt" ? -7 : 0;
    const targetWidth = id === "water" ? 174 : id === "meadow" ? 154 : 142;
    const targetHeight = id === "water" ? 116 : 134;
    const scale = Math.min(
      targetWidth / image.naturalWidth,
      targetHeight / image.naturalHeight,
    );
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const x = boss.x + 47 + recoil;
    const y = boss.y + 92 + bob;
    context.save();
    if (phase === "hurt" || boss.flash > 0) context.filter = "brightness(2.5)";
    if (phase === "defeated") {
      context.globalAlpha = Math.max(0.15, state.phaseTime / 1.25);
    }
    // Bosses face the player from the right side of the arena.
    context.translate(x * 2, 0);
    context.scale(-1, 1);
    context.imageSmoothingEnabled = false;
    context.drawImage(
      image,
      x - drawWidth / 2,
      y - drawHeight,
      drawWidth,
      drawHeight,
    );
    context.restore();
    return;
  }
  const recoil = phase === "hurt" ? -7 : 0;
  const bob = phase === "idle" ? Math.sin(age * 4) * 2 : 0;
  const x = boss.x + recoil;
  const y = boss.y + bob + (phase === "defeated" ? 40 : 0);
  context.save();
  if (phase === "hurt" || boss.flash > 0) context.filter = "brightness(2.5)";
  if (phase === "defeated")
    context.globalAlpha = Math.max(0.15, state.phaseTime / 1.25);
  context.fillStyle = data.color;
  if (id === "meadow") {
    context.fillRect(x + 12, y + 28, 74, 62);
    context.fillRect(x + 2, y + 30, 34, 42);
    context.fillRect(x + 11, y + 80, 16, 24);
    context.fillRect(x + 66, y + 80, 16, 24);
    context.fillStyle = data.accent;
    context.fillRect(x + 18, y + 16, 56, 24);
    context.fillStyle = "#f5e5bc";
    context.fillRect(x - 10, y + 34, 22, 8);
    context.fillRect(x + 3, y + 21, 9, 21);
    context.fillStyle = "#f4cb62";
    context.fillRect(x + 22, y + 8, 8, 8);
    context.fillRect(x + 45, y + 2, 9, 9);
    context.fillRect(x + 63, y + 10, 8, 8);
  } else if (id === "dungeon") {
    context.fillRect(x + 20, y + 35, 60, 56);
    context.fillRect(x + 4, y + 40, 28, 30);
    context.fillRect(x + 73, y + 39, 22, 16);
    context.fillRect(x + 25, y + 78, 15, 26);
    context.fillRect(x + 60, y + 78, 15, 26);
    context.fillStyle = data.accent;
    context.fillRect(x + 15, y + 18, 58, 26);
    context.fillRect(x + 37, y + 5, 18, 20);
    context.fillRect(x + 75, y + 32, 18, 8);
    context.fillStyle = "#f4cb62";
    context.fillRect(x + 6, y + 48, 8, 6);
  } else if (id === "water") {
    context.beginPath();
    context.moveTo(x + 8, y + 55);
    context.lineTo(x + 40, y + 24);
    context.lineTo(x + 82, y + 42);
    context.lineTo(x + 92, y + 56);
    context.lineTo(x + 82, y + 72);
    context.lineTo(x + 40, y + 90);
    context.closePath();
    context.fill();
    context.fillRect(x + 84, y + 52, 38, 7);
    context.fillStyle = data.accent;
    context.fillRect(x + 21, y + 52, 38, 7);
    context.fillRect(x + 44, y + 38, 9, 9);
  } else if (id === "final") {
    context.fillStyle = "#77717d";
    context.fillRect(x + 16, y + 26, 66, 76);
    context.fillRect(x + 2, y + 39, 28, 25);
    context.fillRect(x + 70, y + 38, 24, 24);
    context.fillStyle = data.accent;
    context.fillRect(x + 22, y + 12, 55, 24);
    context.fillStyle = "#f4cb62";
    context.fillRect(x + 30, y + 3, 9, 14);
    context.fillRect(x + 46, y - 3, 10, 18);
    context.fillRect(x + 63, y + 3, 9, 14);
  } else {
    context.fillRect(x + 17, y + 20, 62, 72);
    context.fillRect(x + 2, y + 39, 27, 20);
    context.fillRect(x + 72, y + 39, 24, 18);
    context.fillRect(x + 25, y + 80, 16, 24);
    context.fillRect(x + 58, y + 80, 16, 24);
    context.fillStyle = "#fff7fc";
    context.fillRect(x + 26, y + 8, 46, 20);
    context.fillStyle = data.accent;
    context.fillRect(x + 47, y + 37, 10, 8);
  }
  context.fillStyle = "#251137";
  context.fillRect(x + 30, y + 38, 5, 6);
  context.fillRect(x + 57, y + 38, 5, 6);
  context.restore();
}

function drawAttackEffect(
  context: CanvasRenderingContext2D,
  state: BossPreviewState,
) {
  const { phase, id, boss } = state;
  if (phase === "warning") {
    if (id === "water") {
      context.fillStyle = "#f4cb62";
      context.fillRect(110, 332, 730, 12);
      context.fillStyle = "#fff7fc";
      for (let x = 120; x < 830; x += 42) {
        context.fillRect(x, 334, 12, 8);
      }
    } else {
      context.fillStyle = id === "final" ? "#f4cb62" : "#ed5c64";
      context.fillRect(boss.targetX - 38, 426, 76, 12);
      context.fillStyle = "#fff7fc";
      for (let x = boss.targetX - 32; x < boss.targetX + 34; x += 16) {
        context.fillRect(x, 429, 7, 6);
      }
      if (id === "final") {
        context.globalAlpha = 0.45;
        context.fillRect(boss.targetX - 34, 60, 68, 362);
        context.globalAlpha = 1;
      }
    }
  }
  if (phase === "attack" && id === "final") {
    const lightning = loadedImages.get("boss-effect-lightningStrike");
    if (lightning?.complete && lightning.naturalWidth > 0) {
      context.drawImage(lightning, boss.targetX - 46, 24, 92, 400);
    } else {
      context.fillStyle = "#62d9dc";
      context.fillRect(boss.targetX - 13, 30, 26, 400);
      context.fillStyle = "#fff7fc";
      context.fillRect(boss.targetX - 5, 30, 10, 390);
    }
    context.fillStyle = "#f4cb62";
    context.fillRect(boss.targetX - 38, 420, 76, 18);
  }
  if (phase === "attack" && id === "water") {
    const bolt = loadedImages.get("boss-effect-electricBolt");
    if (bolt?.complete && bolt.naturalWidth > 0) {
      context.drawImage(bolt, 270, 320, 500, 48);
    } else {
      context.fillStyle = "#62d9dc";
      context.fillRect(110, 338, 730, 12);
    }
  }
  if (phase === "attack" && id === "meadow") {
    context.fillStyle = "#d9ad78";
    for (let x = 390; x < 590; x += 34) context.fillRect(x, 432, 20, 7);
  }
}

function drawPreviewProjectile(
  context: CanvasRenderingContext2D,
  shot: PreviewProjectile,
) {
  if (shot.kind === "snow") {
    const snowball = loadedImages.get("boss-effect-snowball");
    if (snowball?.complete && snowball.naturalWidth > 0) {
      context.drawImage(snowball, shot.x - 16, shot.y - 16, 32, 32);
      return;
    }
    context.fillStyle = "#eaf8ff";
    context.beginPath();
    context.arc(shot.x, shot.y, 14, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#6da5cb";
    context.lineWidth = 3;
    context.stroke();
  } else if (shot.kind === "electric") {
    const bolt = loadedImages.get("boss-effect-electricBolt");
    if (bolt?.complete && bolt.naturalWidth > 0) {
      context.drawImage(bolt, shot.x - 20, shot.y - 12, 38, 24);
      return;
    }
    context.strokeStyle = "#f4cb62";
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(shot.x + 18, shot.y - 10);
    context.lineTo(shot.x + 5, shot.y + 3);
    context.lineTo(shot.x + 16, shot.y + 8);
    context.lineTo(shot.x, shot.y + 20);
    context.stroke();
  } else {
    const fireball = loadedImages.get("bossFireball");
    if (fireball?.complete && fireball.naturalWidth > 0) {
      context.drawImage(fireball, shot.x - 18, shot.y - 12, 36, 24);
      return;
    }
    context.fillStyle = "#ff8c42";
    context.beginPath();
    context.ellipse(shot.x, shot.y, 15, 9, 0, 0, Math.PI * 2);
    context.fill();
  }
}

export function drawBossPreview(
  context: CanvasRenderingContext2D,
  state: BossPreviewState,
  width: number,
  height: number,
) {
  context.save();
  context.scale(width / 960, height / 540);
  const palette = BOSS_PREVIEWS[state.id].palette;
  const skies: Record<
    (typeof BOSS_PREVIEWS)[BossPreviewId]["palette"],
    string
  > = {
    meadow: "#477b80",
    dungeon: "#3b263c",
    water: "#245a78",
    mountains: "#4c7195",
    boss: "#35213f",
  };
  context.fillStyle = skies[palette];
  context.fillRect(0, 0, 960, 540);
  context.fillStyle = "#ffffff22";
  context.fillRect(84, 80, 100, 24);
  context.fillRect(690, 118, 140, 20);
  context.fillStyle = palette === "mountains" ? "#a8cce0" : "#335d54";
  context.fillRect(0, 350, 960, 92);
  context.fillStyle =
    palette === "dungeon" || palette === "boss" ? "#463147" : "#6d8f5c";
  context.fillRect(0, 442, 960, 98);
  context.fillStyle = "#c7b083";
  context.fillRect(0, 438, 960, 8);
  // The checkpoint flag remains at the player's respawn point.
  context.fillStyle = "#f4cb62";
  context.fillRect(84, 374, 5, 64);
  context.fillStyle = "#ed5c85";
  context.fillRect(89, 378, 32, 18);
  context.fillStyle = "#fff7fc";
  context.font = "bold 15px system-ui";
  context.fillText("ФЛАГ", 67, 365);
  if (state.id === "final") {
    for (const pillarX of [380, 550]) {
      context.fillStyle = "#665970";
      context.fillRect(pillarX - 18, 300, 36, 142);
      context.fillStyle = "#998aa3";
      context.fillRect(pillarX - 23, 294, 46, 12);
    }
  }
  if (!state.pickups.mushroom) {
    context.fillStyle = "#f4cb62";
    context.fillRect(230, 408, 28, 24);
    context.fillStyle = "#ed5c64";
    context.fillRect(226, 400, 36, 12);
  }
  if (!state.pickups.flower) {
    context.fillStyle = "#238443";
    context.fillRect(344, 406, 8, 28);
    context.fillStyle = "#ed5c85";
    context.fillRect(330, 396, 16, 14);
    context.fillRect(350, 396, 16, 14);
    context.fillRect(340, 388, 16, 14);
  }
  drawAttackEffect(context, state);
  drawPixelBoss(context, state);
  for (const shot of state.projectiles) drawPreviewProjectile(context, shot);
  const playerImage = loadedImages.get(state.player.size);
  const playerHeight = state.player.size === "small" ? 56 : 88;
  if (playerImage?.complete && playerImage.naturalWidth > 0) {
    context.save();
    if (state.player.facing < 0) {
      context.translate(state.player.x * 2 + 42, 0);
      context.scale(-1, 1);
    }
    context.globalAlpha =
      state.player.invulnerable > 0 && state.age % 0.12 < 0.06 ? 0.45 : 1;
    context.drawImage(
      playerImage,
      state.player.x,
      state.player.y + 56 - playerHeight,
      42,
      playerHeight,
    );
    context.restore();
  }
  if (state.id === "final" && state.phase === "attack") {
    context.fillStyle = "#a9ffff";
    context.font = "bold 14px system-ui";
    context.fillText("УКРЫТИЕ", 348, 286);
    context.fillText("УКРЫТИЕ", 518, 286);
  }
  context.restore();
}

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
const context = canvas?.getContext("2d");
const stateOutput = document.querySelector<HTMLOutputElement>("#preview-state");
const nameOutput = document.querySelector<HTMLElement>("#boss-name");
const healthBar = document.querySelector<HTMLMeterElement>("#health-bar");
const healthValue = document.querySelector<HTMLElement>("#health-value");
const messageOutput = document.querySelector<HTMLElement>("#boss-message");
const resultPanel = document.querySelector<HTMLElement>("#fight-result");
const resultTitle = document.querySelector<HTMLElement>("#result-title");
const retryButton = document.querySelector<HTMLButtonElement>("#retry");
if (
  !canvas ||
  !context ||
  !stateOutput ||
  !nameOutput ||
  !healthBar ||
  !healthValue ||
  !messageOutput ||
  !resultPanel ||
  !resultTitle ||
  !retryButton
) {
  throw new Error("Не удалось открыть прототип боссов");
}

const input = createInputState();
let selectedBoss: BossPreviewId = isBossPreviewId(
  new URLSearchParams(location.search).get("boss"),
)
  ? (new URLSearchParams(location.search).get("boss") as BossPreviewId)
  : "meadow";
let state = createBossPreviewState(selectedBoss);
let previousFrame = 0;

function selectBoss(id: BossPreviewId) {
  selectedBoss = id;
  state = createBossPreviewState(id);
  history.replaceState(null, "", `?boss=${id}`);
  nameOutput!.textContent = BOSS_PREVIEWS[id].name;
  healthBar!.max = BOSS_PREVIEWS[id].health;
  healthBar!.value = BOSS_PREVIEWS[id].health;
  document
    .querySelectorAll<HTMLButtonElement>("[data-boss]")
    .forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.boss === id));
    });
  resultPanel!.hidden = true;
  previousFrame = 0;
}

document
  .querySelectorAll<HTMLButtonElement>("[data-boss]")
  .forEach((button) => {
    const candidate = button.dataset.boss ?? null;
    if (isBossPreviewId(candidate)) {
      button.addEventListener("click", () => selectBoss(candidate));
    }
  });
retryButton.addEventListener("click", () => selectBoss(selectedBoss));
window.addEventListener("keydown", (event) => {
  if (updateKeyboardInput(input, event.code, true)) event.preventDefault();
});
window.addEventListener("keyup", (event) => {
  if (updateKeyboardInput(input, event.code, false)) event.preventDefault();
});
for (const button of document.querySelectorAll<HTMLButtonElement>(
  "[data-action]",
)) {
  const action = button.dataset.action;
  if (
    action !== "left" &&
    action !== "right" &&
    action !== "jump" &&
    action !== "crouch" &&
    action !== "shoot"
  )
    continue;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pressPointer(input, event.pointerId, action);
    button.setAttribute("aria-pressed", "true");
  });
  const release = (event: PointerEvent) => {
    releasePointer(input, event.pointerId);
    button.setAttribute("aria-pressed", "false");
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}
window.addEventListener("blur", () => clearInput(input));
window.addEventListener("pagehide", () => clearInput(input));

function renderFrame(now: number) {
  const elapsed = previousFrame === 0 ? 0 : (now - previousFrame) / 1000;
  previousFrame = now;
  stepBossPreview(state, readControls(input), elapsed);
  drawBossPreview(context!, state, canvas!.width, canvas!.height);
  nameOutput!.textContent = BOSS_PREVIEWS[state.id].name;
  healthBar!.max = state.boss.maxHealth;
  healthBar!.value = state.boss.health;
  healthValue!.textContent = `${state.boss.health}/${state.boss.maxHealth}`;
  messageOutput!.textContent = state.message;
  renderFightResult(resultPanel!, resultTitle!, state.status);
  stateOutput!.dataset.boss = state.id;
  stateOutput!.dataset.bossPhase = state.phase;
  stateOutput!.dataset.bossHealth = String(state.boss.health);
  stateOutput!.dataset.status = state.status;
  stateOutput!.dataset.playerX = String(Math.round(state.player.x));
  stateOutput!.dataset.playerSize = state.player.size;
  stateOutput!.dataset.lives = String(state.player.lives);
  stateOutput!.dataset.mushroomCollected = String(state.pickups.mushroom);
  stateOutput!.dataset.flowerCollected = String(state.pickups.flower);
  stateOutput!.dataset.attackTargetX = String(Math.round(state.boss.targetX));
  requestAnimationFrame(renderFrame);
}

selectBoss(selectedBoss);
requestAnimationFrame(renderFrame);
