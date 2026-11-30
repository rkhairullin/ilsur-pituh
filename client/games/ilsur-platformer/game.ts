import type { GameControls } from "./input.js";
import {
  LEVELS,
  activateCheckpoint,
  advanceCampaignTime,
  advanceLevel,
  createCampaignState,
  currentLevel,
  loseLife,
  levelDurationSeconds,
  setPaused,
  type CampaignState,
  type Brick,
  type EnemySpawn,
  type MovingPlatformDefinition,
} from "./campaign.js";

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;
export const WORLD_WIDTH = LEVELS[0]!.worldWidth;
export const GROUND_Y = LEVELS[0]!.groundY;
export const GRAVITY = 1800;
export const MOVE_SPEED = 260;
export const CROUCH_SPEED = 150;
export const JUMP_SPEED = 640;
export const MAX_JUMP_HEIGHT = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY);
export const FIRE_INTERVAL = 0.24;
export const PROJECTILE_GRAVITY = 1200;
export const PROJECTILE_LAUNCH_DOWN_SPEED = 160;
export const PROJECTILE_BOUNCE = 0.8;
export const PROJECTILE_MIN_BOUNCE_SPEED = 180;
export const TIME_BONUS_SECONDS_PER_SECOND = 10;
export const SCORE_VALUES = {
  coin: 100,
  enemy: 200,
  remainingSecond: 10,
} as const;

export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  facing: -1 | 1;
  grounded: boolean;
  crouched: boolean;
  jumpsUsed: number;
  size: "small" | "large" | "fire";
}

export interface Projectile {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
}

export interface MovingPlatformState extends MovingPlatformDefinition {
  direction: -1 | 1;
}

export interface Enemy extends EnemySpawn {
  direction: -1 | 1;
  homeX: number;
}

export interface BrickParticle {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  remainingSeconds: number;
}

export interface CoinPickup {
  id: string;
  x: number;
  y: number;
}

export interface GameState {
  campaign: CampaignState;
  player: Player;
  cameraX: number;
  projectiles: Projectile[];
  shotsFired: number;
  projectileBounces: number;
  fireCooldown: number;
  jumpHeld: boolean;
  cameraY: number;
  score: number;
  enemyDefeats: number;
  timeBonusPoints: number;
  timeBonusActive: boolean;
  timeBonusProgress: number;
  brokenBricks: string[];
  coinPickups: CoinPickup[];
  collectedGrowth: string[];
  inSecretRoom: boolean;
  movingPlatforms: MovingPlatformState[];
  enemies: Enemy[];
  particles: BrickParticle[];
  collectedFlowers: string[];
  hurtCooldown: number;
}

export const PLATFORMS: Platform[] = LEVELS[0]!.platforms;

const PLAYER_WIDTH = 42;
const PLAYER_SMALL_HEIGHT = 56;
const PLAYER_LARGE_HEIGHT = 88;
const PLAYER_CROUCHING_HEIGHT = 42;
const PROJECTILE_SPEED = 560;
const PROJECTILE_HALF_WIDTH = 7;
const PROJECTILE_HALF_HEIGHT = 4;
const MAX_FRAME_SECONDS = 0.05;

export function createGameState(encoreLevel = 0): GameState {
  const campaign = createCampaignState(encoreLevel);
  const level = currentLevel(campaign);
  return {
    campaign,
    player: {
      x: 80,
      y: level.groundY - PLAYER_SMALL_HEIGHT,
      width: PLAYER_WIDTH,
      height: PLAYER_SMALL_HEIGHT,
      velocityX: 0,
      velocityY: 0,
      facing: 1,
      grounded: true,
      crouched: false,
      jumpsUsed: 0,
      size: "small",
    },
    cameraX: 0,
    projectiles: [],
    shotsFired: 0,
    projectileBounces: 0,
    fireCooldown: 0,
    jumpHeld: false,
    cameraY: 0,
    score: 0,
    enemyDefeats: 0,
    timeBonusPoints: 0,
    timeBonusActive: false,
    timeBonusProgress: 0,
    brokenBricks: [],
    coinPickups: [],
    collectedGrowth: [],
    inSecretRoom: false,
    movingPlatforms: createMovingPlatforms(level.movingPlatforms),
    enemies: createEnemies(level.enemies),
    particles: [],
    collectedFlowers: [],
    hurtCooldown: 0,
  };
}

function createMovingPlatforms(definitions: MovingPlatformDefinition[]) {
  return definitions.map((platform) => ({
    ...platform,
    direction: platform.x === platform.fromX ? (1 as const) : (-1 as const),
  }));
}

function createEnemies(definitions: EnemySpawn[]) {
  return definitions.map((enemy) => ({
    ...enemy,
    direction: -1 as const,
    homeX: enemy.x,
  }));
}

function resetAtCheckpoint(state: GameState) {
  const level = currentLevel(state.campaign);
  const checkpoint = level.checkpoints[state.campaign.checkpointIndex]!;
  state.player.x = checkpoint.spawnX;
  state.player.size = "small";
  state.player.height = PLAYER_SMALL_HEIGHT;
  state.player.y = level.groundY - state.player.height;
  state.player.velocityX = 0;
  state.player.velocityY = 0;
  state.player.facing = 1;
  state.player.grounded = true;
  state.player.crouched = false;
  state.player.jumpsUsed = 0;
  state.projectiles = [];
  state.fireCooldown = 0;
  state.jumpHeld = false;
  state.particles = [];
  state.hurtCooldown = 0.9;
  const growthBeforeCheckpoint = new Set(
    level.growthPickups
      .filter((pickup) => pickup.x < checkpoint.spawnX)
      .map((pickup) => pickup.id),
  );
  state.collectedGrowth = state.collectedGrowth.filter((id) =>
    growthBeforeCheckpoint.has(id),
  );
  const flowersBeforeCheckpoint = new Set(
    level.fireFlowerPickups
      .filter((pickup) => pickup.x < checkpoint.spawnX)
      .map((pickup) => pickup.id),
  );
  state.collectedFlowers = state.collectedFlowers.filter((id) =>
    flowersBeforeCheckpoint.has(id),
  );
  state.cameraX = Math.min(
    Math.max(state.player.x - VIEW_WIDTH * 0.36, 0),
    level.worldWidth - VIEW_WIDTH,
  );
  state.cameraY = 0;
  state.inSecretRoom = false;
}

function resetForNextLevel(state: GameState) {
  const level = currentLevel(state.campaign);
  const height =
    state.player.size === "small" ? PLAYER_SMALL_HEIGHT : PLAYER_LARGE_HEIGHT;
  Object.assign(state.player, {
    x: 80,
    y: level.groundY - height,
    width: PLAYER_WIDTH,
    height,
    velocityX: 0,
    velocityY: 0,
    facing: 1 as const,
    grounded: true,
    crouched: false,
    jumpsUsed: 0,
  });
  state.cameraX = 0;
  state.cameraY = 0;
  state.projectiles = [];
  state.fireCooldown = 0;
  state.jumpHeld = false;
  state.brokenBricks = [];
  state.coinPickups = [];
  state.timeBonusActive = false;
  state.timeBonusProgress = 0;
  state.collectedGrowth = [];
  state.collectedFlowers = [];
  state.inSecretRoom = false;
  state.movingPlatforms = createMovingPlatforms(level.movingPlatforms);
  state.enemies = createEnemies(level.enemies);
  state.particles = [];
  state.hurtCooldown = 0;
}

function breakBrick(state: GameState, brick: Brick) {
  state.brokenBricks.push(brick.id);
  for (let index = 0; index < brick.coins; index += 1) {
    state.coinPickups.push({
      id: `${brick.id}-coin-${index + 1}`,
      x: brick.x + (brick.width * (index + 0.5)) / brick.coins - 10,
      y: brick.y - 28,
    });
  }
  const fragments: Array<[number, number]> = [
    [-135, -360],
    [-75, -510],
    [75, -510],
    [135, -360],
  ];
  for (const [velocityX, velocityY] of fragments) {
    state.particles.push({
      x: brick.x + brick.width / 2,
      y: brick.y + brick.height / 2,
      velocityX,
      velocityY,
      remainingSeconds: 0.72,
    });
  }
}

function damageEnemy(state: GameState, enemy: Enemy) {
  enemy.health -= 1;
  if (enemy.health > 0) return;
  state.enemies = state.enemies.filter((item) => item.id !== enemy.id);
  state.enemyDefeats += 1;
  state.score += SCORE_VALUES.enemy;
}

function updateMovingPlatforms(state: GameState, delta: number) {
  for (const platform of state.movingPlatforms) {
    platform.x += platform.speed * platform.direction * delta;
    if (platform.x >= platform.toX) {
      platform.x = platform.toX;
      platform.direction = -1;
    } else if (platform.x <= platform.fromX) {
      platform.x = platform.fromX;
      platform.direction = 1;
    }
  }
}

function updateEnemies(
  state: GameState,
  delta: number,
  previousBottom: number,
) {
  const player = state.player;
  for (const enemy of [...state.enemies]) {
    if (enemy.kind === "boss" && enemy.health <= 0) continue;
    enemy.x += enemy.speed * enemy.direction * delta;
    const leftBound = enemy.homeX - enemy.patrolDistance / 2;
    const rightBound = enemy.homeX + enemy.patrolDistance / 2;
    if (enemy.x < leftBound) enemy.direction = 1;
    if (enemy.x > rightBound) enemy.direction = -1;
    const overlapsX =
      player.x < enemy.x + enemy.width && player.x + player.width > enemy.x;
    const overlapsY =
      player.y < enemy.y + enemy.height && player.y + player.height > enemy.y;
    if (!overlapsX || !overlapsY) continue;
    if (player.velocityY > 0 && previousBottom <= enemy.y + 16) {
      damageEnemy(state, enemy);
      player.velocityY = -JUMP_SPEED * 0.55;
      player.grounded = false;
      player.jumpsUsed = 1;
      continue;
    }
    damagePlayer(state);
    if (state.campaign.status !== "playing") return true;
    return true;
  }
  return false;
}

export function pauseGame(state: GameState) {
  return setPaused(state.campaign, true);
}

export function resumeGame(state: GameState) {
  return setPaused(state.campaign, false);
}

export function restartGame(state: GameState) {
  const fresh = createGameState(state.campaign.encoreLevel);
  Object.assign(state, fresh);
}

export function startHarderEncore(state: GameState) {
  if (state.campaign.status !== "complete") return false;
  const currentLevelDefinition = currentLevel(state.campaign);
  const currentDuration = levelDurationSeconds(
    currentLevelDefinition,
    state.campaign.encoreLevel,
  );
  const nextDuration = levelDurationSeconds(
    currentLevelDefinition,
    state.campaign.encoreLevel + 1,
  );
  if (nextDuration >= currentDuration) return false;
  const fresh = createGameState(state.campaign.encoreLevel + 1);
  Object.assign(state, fresh);
  return true;
}

export function losePlayerLife(state: GameState) {
  const lost = loseLife(state.campaign);
  if (lost && state.campaign.status === "playing") {
    resetAtCheckpoint(state);
  }
  return lost;
}

function finishLevel(state: GameState) {
  const movedToNextLevel = advanceLevel(state.campaign);
  if (movedToNextLevel) resetForNextLevel(state);
}

function updateTimeBonus(state: GameState, elapsedSeconds: number) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return;
  state.timeBonusProgress += elapsedSeconds * TIME_BONUS_SECONDS_PER_SECOND;
  while (state.timeBonusProgress >= 1 && state.campaign.remainingSeconds > 0) {
    state.timeBonusProgress -= 1;
    state.campaign.remainingSeconds -= 1;
    state.timeBonusPoints += SCORE_VALUES.remainingSecond;
    state.score += SCORE_VALUES.remainingSecond;
  }
  if (state.campaign.remainingSeconds === 0) {
    state.timeBonusActive = false;
    state.timeBonusProgress = 0;
    finishLevel(state);
  }
}

function damagePlayer(state: GameState) {
  if (state.hurtCooldown > 0) return;
  state.hurtCooldown = 0.9;
  if (state.player.size === "fire") {
    state.player.size = "large";
    state.player.height = PLAYER_LARGE_HEIGHT;
    state.projectiles = [];
    state.fireCooldown = 0;
    return;
  }
  if (state.player.size === "large") {
    state.player.size = "small";
    state.player.height = PLAYER_SMALL_HEIGHT;
    state.player.y += PLAYER_LARGE_HEIGHT - PLAYER_SMALL_HEIGHT;
    state.projectiles = [];
    return;
  }
  losePlayerLife(state);
}

export function stepGame(
  state: GameState,
  controls: GameControls,
  deltaSeconds: number,
) {
  if (state.campaign.status !== "playing") return;
  if (state.timeBonusActive) {
    updateTimeBonus(state, deltaSeconds);
    return;
  }
  const timerResult = advanceCampaignTime(state.campaign, deltaSeconds);
  if (timerResult === "life-lost") {
    resetAtCheckpoint(state);
    return;
  }
  if (timerResult === "game-over") return;

  const delta = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_SECONDS);
  const level = currentLevel(state.campaign);
  const player = state.player;
  state.hurtCooldown = Math.max(0, state.hurtCooldown - delta);
  const boat = state.movingPlatforms.find(
    (platform) =>
      player.grounded &&
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      Math.abs(player.y + player.height - platform.y) < 2,
  );
  updateMovingPlatforms(state, delta);
  if (boat) player.x += boat.speed * boat.direction * delta;
  for (const particle of state.particles) {
    particle.remainingSeconds -= delta;
    particle.velocityY += GRAVITY * delta;
    particle.x += particle.velocityX * delta;
    particle.y += particle.velocityY * delta;
  }
  state.particles = state.particles.filter(
    (particle) => particle.remainingSeconds > 0,
  );
  const direction = Number(controls.right) - Number(controls.left);
  const canCrouch = controls.crouch && player.grounded;
  const standingHeight =
    player.size === "small" ? PLAYER_SMALL_HEIGHT : PLAYER_LARGE_HEIGHT;
  const nextHeight = canCrouch ? PLAYER_CROUCHING_HEIGHT : standingHeight;

  if (nextHeight !== player.height) {
    player.y += player.height - nextHeight;
    player.height = nextHeight;
  }
  player.crouched = canCrouch;
  player.velocityX = direction * (player.crouched ? CROUCH_SPEED : MOVE_SPEED);
  if (direction !== 0) player.facing = direction < 0 ? -1 : 1;

  const jumpStarted = controls.jump && !state.jumpHeld;
  if (jumpStarted && player.jumpsUsed < 2 && !player.crouched) {
    player.velocityY = -JUMP_SPEED;
    player.grounded = false;
    player.jumpsUsed += 1;
  }
  state.jumpHeld = controls.jump;

  const previousBottom = player.y + player.height;
  const boss = state.enemies.find((enemy) => enemy.kind === "boss");
  const nextX = Math.min(
    Math.max(player.x + player.velocityX * delta, 0),
    level.worldWidth - player.width,
  );
  player.x =
    boss && direction > 0 && nextX + player.width > boss.x
      ? Math.min(nextX, boss.x - player.width)
      : nextX;
  player.velocityY += GRAVITY * delta;
  player.y += player.velocityY * delta;
  player.grounded = false;

  if (player.velocityY >= 0) {
    for (const platform of [...level.platforms, ...state.movingPlatforms]) {
      const overlapsX =
        player.x < platform.x + platform.width &&
        player.x + player.width > platform.x;
      const crossesTop =
        previousBottom <= platform.y && player.y + player.height >= platform.y;
      if (overlapsX && crossesTop) {
        player.y = platform.y - player.height;
        player.velocityY = 0;
        player.grounded = true;
        player.jumpsUsed = 0;
        break;
      }
    }
  }

  const overlappingBrick = level.bricks.find(
    (brick: Brick) =>
      !state.brokenBricks.includes(brick.id) &&
      player.x < brick.x + brick.width &&
      player.x + player.width > brick.x &&
      previousBottom > brick.y + brick.height &&
      player.y < brick.y + brick.height &&
      player.velocityY < 0,
  );
  if (overlappingBrick) {
    if (player.size !== "small") {
      breakBrick(state, overlappingBrick);
    }
    player.y = overlappingBrick.y + overlappingBrick.height;
    player.velocityY = 0;
  }

  for (const pickup of level.growthPickups) {
    if (
      state.collectedGrowth.includes(pickup.id) ||
      player.x + player.width <= pickup.x ||
      player.x >= pickup.x + 34 ||
      player.y + player.height <= pickup.y ||
      player.y >= pickup.y + 34
    )
      continue;
    state.collectedGrowth.push(pickup.id);
    if (player.size === "small") {
      const feet = player.y + player.height;
      player.size = "large";
      player.height = PLAYER_LARGE_HEIGHT;
      player.y = feet - player.height;
    }
  }

  for (const flower of level.fireFlowerPickups) {
    if (
      state.collectedFlowers.includes(flower.id) ||
      player.size === "small" ||
      player.x + player.width <= flower.x ||
      player.x >= flower.x + 34 ||
      player.y + player.height <= flower.y ||
      player.y >= flower.y + 34
    )
      continue;
    state.collectedFlowers.push(flower.id);
    player.size = "fire";
  }

  const collectedCoins = new Set<string>();
  for (const coin of state.coinPickups) {
    if (
      player.x + player.width <= coin.x ||
      player.x >= coin.x + 20 ||
      player.y + player.height <= coin.y ||
      player.y >= coin.y + 24
    )
      continue;
    collectedCoins.add(coin.id);
    state.score += SCORE_VALUES.coin;
  }
  state.coinPickups = state.coinPickups.filter(
    (coin) => !collectedCoins.has(coin.id),
  );

  const secretRoom = level.secretRoom;
  if (
    secretRoom &&
    !state.inSecretRoom &&
    player.y + player.height >= level.groundY + 28 &&
    player.x + player.width > secretRoom.entryX &&
    player.x < secretRoom.entryX + secretRoom.entryWidth
  ) {
    state.inSecretRoom = true;
    state.score += secretRoom.points;
  }

  if (state.inSecretRoom && secretRoom && player.x >= secretRoom.exitX) {
    state.inSecretRoom = false;
    player.y = level.groundY - player.height;
    player.velocityY = 0;
    player.grounded = true;
    player.jumpsUsed = 0;
  }

  if (!state.inSecretRoom && player.y > level.groundY + 115) {
    losePlayerLife(state);
    return;
  }

  if (updateEnemies(state, delta, previousBottom)) return;

  state.fireCooldown = Math.max(0, state.fireCooldown - delta);
  if (controls.shoot && player.size === "fire" && state.fireCooldown === 0) {
    state.projectiles.push({
      x: player.x + (player.facing === 1 ? player.width : 0),
      y: player.y + player.height * 0.45,
      velocityX: player.facing * PROJECTILE_SPEED,
      velocityY: PROJECTILE_LAUNCH_DOWN_SPEED,
    });
    state.shotsFired += 1;
    state.fireCooldown = FIRE_INTERVAL;
  }

  for (const projectile of state.projectiles) {
    const previousBottom = projectile.y + PROJECTILE_HALF_HEIGHT;
    projectile.x += projectile.velocityX * delta;
    projectile.velocityY += PROJECTILE_GRAVITY * delta;
    projectile.y += projectile.velocityY * delta;

    const hitEnemy = state.enemies.find(
      (enemy) =>
        projectile.x + PROJECTILE_HALF_WIDTH > enemy.x &&
        projectile.x - PROJECTILE_HALF_WIDTH < enemy.x + enemy.width &&
        projectile.y + PROJECTILE_HALF_HEIGHT > enemy.y &&
        projectile.y - PROJECTILE_HALF_HEIGHT < enemy.y + enemy.height,
    );
    if (hitEnemy) {
      damageEnemy(state, hitEnemy);
      projectile.x = -1;
      continue;
    }

    if (projectile.velocityY > 0) {
      let landingPlatform: Platform | MovingPlatformState | undefined;
      for (const platform of [...level.platforms, ...state.movingPlatforms]) {
        const overlapsX =
          projectile.x + PROJECTILE_HALF_WIDTH > platform.x &&
          projectile.x - PROJECTILE_HALF_WIDTH < platform.x + platform.width;
        const crossesTop =
          previousBottom <= platform.y &&
          projectile.y + PROJECTILE_HALF_HEIGHT >= platform.y;
        if (
          overlapsX &&
          crossesTop &&
          (!landingPlatform || platform.y < landingPlatform.y)
        ) {
          landingPlatform = platform;
        }
      }

      if (landingPlatform) {
        projectile.y = landingPlatform.y - PROJECTILE_HALF_HEIGHT;
        projectile.velocityY = -Math.max(
          projectile.velocityY * PROJECTILE_BOUNCE,
          PROJECTILE_MIN_BOUNCE_SPEED,
        );
        state.projectileBounces += 1;
      }
    }
  }
  state.projectiles = state.projectiles.filter(
    (projectile) => projectile.x >= 0 && projectile.x <= level.worldWidth,
  );

  activateCheckpoint(state.campaign, player.x);
  if (player.x >= level.exitX) {
    if (!state.enemies.some((enemy) => enemy.kind === "boss")) {
      state.campaign.remainingSeconds = Math.ceil(
        state.campaign.remainingSeconds,
      );
      if (state.campaign.remainingSeconds > 0) {
        state.timeBonusActive = true;
        state.timeBonusProgress = 0;
        player.velocityX = 0;
        player.velocityY = 0;
      } else {
        finishLevel(state);
      }
    }
  }
  state.cameraX = Math.min(
    Math.max(player.x - VIEW_WIDTH * 0.36, 0),
    level.worldWidth - VIEW_WIDTH,
  );
  state.cameraY =
    state.inSecretRoom && secretRoom
      ? Math.max(0, secretRoom.floorY - VIEW_HEIGHT + 120)
      : 0;
}

export { LEVELS };
