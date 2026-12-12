import type { GameControls } from "./input.js";
import {
  INITIAL_LIVES,
  LEVELS,
  activateCheckpoint,
  advanceCampaignTime,
  advanceLevel,
  levelGoalLayout,
  createCampaignState,
  currentLevel,
  encoreSpeedMultiplier,
  loseLife,
  levelDurationSeconds,
  setPaused,
  type CampaignState,
  type Brick,
  type BounceCloud,
  type EnemySpawn,
  type RotatingFireHazard,
  type MovingPlatformDefinition,
  type PipeDefinition,
  type SecretRoom,
  type BossType,
} from "./campaign.js";
import { BOSS_DESIGNS } from "./bosses.js";

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;
export const WORLD_WIDTH = LEVELS[0]!.worldWidth;
export const GROUND_Y = LEVELS[0]!.groundY;
export const GRAVITY = 1800;
export const MOVE_SPEED = 260;
export const BOSS_VULNERABLE_SECONDS = 2.5;
export const BOSS_AIR_MINION_ATTACK_SECONDS = 1.2;
const SHOOTING_RUN_MULTIPLIER = 1.35;
export const CROUCH_SPEED = 150;
export const JUMP_SPEED = 640;
export const MAX_JUMP_HEIGHT = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY);
export const FIRE_INTERVAL = 0.24;
export const PROJECTILE_GRAVITY = 1200;
export const PROJECTILE_LAUNCH_DOWN_SPEED = 160;
export const PROJECTILE_BOUNCE = 0.8;
export const PROJECTILE_MIN_BOUNCE_SPEED = 180;
export const TIME_BONUS_SECONDS_PER_SECOND = 30;
export const FLAGPOLE_HEIGHT = 232;
const PLAYER_HURT_COOLDOWN_SECONDS = 4.5;
const PIPE_FLOWER_CYCLE_SECONDS = 4.8;
const PIPE_FLOWER_TRANSITION_SECONDS = 0.75;
const ENEMY_DEFEAT_ANIMATION_SECONDS = 0.48;
const MOUNTAIN_LANDING_SLIDE_SPEED = 120;
export const PIPE_FLOWER_DEFEAT_ANIMATION_SECONDS = 0.72;
export const SCORE_VALUES = {
  coin: 100,
  enemy: 200,
  boss: 10_000,
  finalBoss: 50_000,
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
  homeY: number;
  age: number;
  velocityY: number;
  grounded: boolean;
  attackCooldown: number;
  windupSeconds: number;
  vulnerableSeconds: number;
  damagedDuringRecovery: boolean;
  flashSeconds: number;
  visible: boolean;
  maxHealth: number;
  bossAttackCount: number;
  bossAttackMode:
    | "none"
    | "charge"
    | "dive"
    | "jump"
    | "lightning"
    | "fire"
    | "snow"
    | "electric";
  attackTargetX: number;
  attackTargetY: number;
  attackStartX: number;
  specialAttackSeconds: number;
  slamImpactSeconds: number;
  attackHit: boolean;
  introPlayed: boolean;
}

export interface DefeatedEnemy extends Enemy {
  defeatTimeRemaining: number;
  defeatVelocityX: number;
  defeatVelocityY: number;
}

export interface EnemyProjectile {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  kind:
    | "paper"
    | "bubble"
    | "fire"
    | "snow"
    | "electric"
    | "cannonball"
    | "stalactite";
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

export interface AirBubble {
  x: number;
  y: number;
  size: number;
  remainingSeconds: number;
}

export interface GameState {
  campaign: CampaignState;
  player: Player;
  cameraX: number;
  bossArenaCameraX: number | null;
  projectiles: Projectile[];
  enemyProjectiles: EnemyProjectile[];
  worldTime: number;
  shotsFired: number;
  projectileBounces: number;
  fireCooldown: number;
  jumpHeld: boolean;
  jumpBufferSeconds: number;
  cloudBounceWindowSeconds: number;
  disruptedCloudId: string | null;
  disruptedCloudSeconds: number;
  stormClouds: Array<BounceCloud & { remainingSeconds: number }>;
  cameraY: number;
  score: number;
  elapsedSeconds: number;
  flagBonusPoints: number;
  flagHeight: number;
  enemyDefeats: number;
  timeBonusPoints: number;
  timeBonusActive: boolean;
  timeBonusProgress: number;
  ending:
    "none" | "flag" | "slide" | "castle" | "timeBonus" | "death" | "defeat";
  endingSeconds: number;
  reducedMotion: boolean;
  pausedEnding: GameState["ending"];
  brokenBricks: string[];
  brickBumps: number;
  brickRowHitY: number | null;
  coinPickups: CoinPickup[];
  collectedSecretCoins: string[];
  collectedGrowth: string[];
  inSecretRoom: boolean;
  secretPipeId: string | null;
  secretRoomUsed: boolean;
  mountainJumpDirection: -1 | 0 | 1;
  pipeSecretRoom: PipeSecretRoom | null;
  movingPlatforms: MovingPlatformState[];
  enemies: Enemy[];
  defeatedEnemies: DefeatedEnemy[];
  particles: BrickParticle[];
  airBubbles: AirBubble[];
  airBubbleSpawnSeconds: number;
  collectedFlowers: string[];
  hurtCooldown: number;
  knockbackSeconds: number;
  stompProtectionSeconds: number;
  bossIntroSeconds: number;
  bossIntroText: string;
  bossMinionSpawnSeconds: number;
  bossMinionSerial: number;
}

export interface PipeSecretRoom {
  phase: "entering" | "playing" | "exiting";
  phaseSeconds: number;
  roomWidth: number;
  floorY: number;
  entryPipeX: number;
  exitPipeX: number;
  entryPipeWidth: number;
  entryPipeHeight: number;
  platforms: Platform[];
  coins: SecretRoom["coins"];
  returnX: number;
  returnY: number;
  returnCameraX: number;
  exitArmed: boolean;
  transitionStartY?: number;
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
const ENEMIES_PER_EXTRA_LIFE = 3;
const MAX_LIVES = 6;
const WATER_GRAVITY = 520;
const SWIM_STROKE_SPEED = JUMP_SPEED * 0.68;

export function flagBonusForHeight(height: number) {
  const safeHeight = Number.isFinite(height) ? height : 0;
  const ratio = Math.min(1, Math.max(0, safeHeight / FLAGPOLE_HEIGHT));
  if (ratio >= 0.8) return 5000;
  if (ratio >= 0.6) return 2000;
  if (ratio >= 0.4) return 800;
  if (ratio >= 0.2) return 400;
  return 100;
}

export function createGameState(
  encoreLevel = 0,
  startAt?: { levelIndex: number; checkpointIndex: number },
): GameState {
  const campaign = createCampaignState(encoreLevel);
  if (startAt) {
    campaign.levelIndex = startAt.levelIndex;
    campaign.checkpointIndex = startAt.checkpointIndex;
  }
  const level = currentLevel(campaign);
  if (startAt) {
    campaign.remainingSeconds = levelDurationSeconds(
      level,
      campaign.encoreLevel,
    );
  }
  const enemies = createEnemies(level.enemies);
  for (const boss of enemies.filter((enemy) => enemy.kind === "boss"))
    boss.visible = false;
  return {
    campaign,
    player: {
      x: level.checkpoints[campaign.checkpointIndex]!.spawnX,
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
    cameraX: Math.max(
      0,
      level.checkpoints[campaign.checkpointIndex]!.spawnX - VIEW_WIDTH * 0.36,
    ),
    bossArenaCameraX: null,
    projectiles: [],
    enemyProjectiles: [],
    worldTime: 0,
    shotsFired: 0,
    projectileBounces: 0,
    fireCooldown: 0,
    jumpHeld: false,
    jumpBufferSeconds: 0,
    cloudBounceWindowSeconds: 0,
    disruptedCloudId: null,
    disruptedCloudSeconds: 0,
    stormClouds: [],
    cameraY: 0,
    score: 0,
    elapsedSeconds: 0,
    flagBonusPoints: 0,
    flagHeight: FLAGPOLE_HEIGHT,
    enemyDefeats: 0,
    timeBonusPoints: 0,
    timeBonusActive: false,
    timeBonusProgress: 0,
    ending: "none",
    endingSeconds: 0,
    reducedMotion:
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    pausedEnding: "none",
    brokenBricks: [],
    brickBumps: 0,
    brickRowHitY: null,
    coinPickups: level.bonusCoins.map((coin) => ({ ...coin })),
    collectedSecretCoins: [],
    collectedGrowth: [],
    inSecretRoom: false,
    secretPipeId: chooseSecretPipe(level.pipes),
    secretRoomUsed: false,
    mountainJumpDirection: 0,
    pipeSecretRoom: null,
    movingPlatforms: createMovingPlatforms(level.movingPlatforms),
    enemies,
    defeatedEnemies: [],
    particles: [],
    airBubbles: [],
    airBubbleSpawnSeconds: 0,
    collectedFlowers: [],
    hurtCooldown: 0,
    knockbackSeconds: 0,
    stompProtectionSeconds: 0,
    bossIntroSeconds: 0,
    bossIntroText: "",
    bossMinionSpawnSeconds: 0,
    bossMinionSerial: 0,
  };
}

export function getSubmersion(player: Player, level = LEVELS[0]!) {
  if (level.waterSurfaceY === null) return 0;
  return Math.min(
    1,
    Math.max(
      0,
      (player.y + player.height - level.waterSurfaceY) / player.height,
    ),
  );
}

function createMovingPlatforms(definitions: MovingPlatformDefinition[]) {
  return definitions.map((platform) => ({
    ...platform,
    direction: platform.initialDirection ?? (1 as const),
  }));
}

function createEnemies(definitions: EnemySpawn[]): Enemy[] {
  return definitions.map((enemy) => ({
    ...enemy,
    direction: -1 as const,
    homeX: enemy.x,
    homeY: enemy.y,
    age: 0,
    velocityY: 0,
    grounded: true,
    attackCooldown: enemy.kind === "boss" ? 1.2 : 2.8,
    windupSeconds: 0,
    vulnerableSeconds: 0,
    damagedDuringRecovery: false,
    flashSeconds: 0,
    visible: true,
    maxHealth: enemy.health,
    bossAttackCount: 0,
    bossAttackMode: "none" as const,
    attackTargetX: enemy.x,
    attackTargetY: enemy.y,
    attackStartX: enemy.x,
    specialAttackSeconds: 0,
    slamImpactSeconds: 0,
    attackHit: false,
    introPlayed: false,
  }));
}

function scheduleBossAttack(enemy: Enemy, player: Player) {
  const type = enemy.bossType ?? "final";
  const attackIndex = enemy.bossAttackCount;
  enemy.bossAttackCount += 1;
  enemy.attackTargetX = player.x + player.width / 2;
  enemy.attackTargetY = player.y + player.height / 2;
  enemy.attackHit = false;
  if (type === "meadow") enemy.bossAttackMode = "charge";
  else if (type === "dungeon")
    enemy.bossAttackMode = attackIndex % 2 === 0 ? "fire" : "dive";
  else if (type === "water")
    enemy.bossAttackMode = attackIndex % 2 === 0 ? "electric" : "dive";
  else if (type === "mountains")
    enemy.bossAttackMode = attackIndex % 2 === 0 ? "snow" : "charge";
  else if (type === "sky")
    enemy.bossAttackMode = attackIndex % 2 === 0 ? "lightning" : "electric";
  else
    enemy.bossAttackMode =
      attackIndex % 3 === 1
        ? "jump"
        : attackIndex % 3 === 2
          ? "lightning"
          : "fire";
  enemy.windupSeconds = enemy.bossAttackMode === "lightning" ? 1.1 : 0.8;
}

export const GOLEM_SLAM_SECONDS = 0.42;
export const GOLEM_SLAM_IMPACT_SECONDS = 0.24;

function spawnGolemStalactites(state: GameState, golem: Enemy) {
  const golemVisible =
    golem.x + golem.width > state.cameraX &&
    golem.x < state.cameraX + VIEW_WIDTH;
  if (!golemVisible) return;
  const seed = state.worldTime * 19.7 + state.enemyProjectiles.length * 0.91;
  const margin = 16;
  const span = VIEW_WIDTH - margin * 2;
  for (let index = 0; index < 3; index += 1) {
    const random = Math.abs(Math.sin(seed + index * 41.3) * 43758.5453) % 1;
    state.enemyProjectiles.push({
      x: state.cameraX + margin + ((index + random) / 3) * span,
      y: -24,
      velocityX: 0,
      velocityY: 0,
      kind: "stalactite",
    });
  }
}

function openBossRecovery(enemy: Enemy) {
  enemy.vulnerableSeconds = BOSS_VULNERABLE_SECONDS;
  enemy.damagedDuringRecovery = false;
  enemy.windupSeconds = 0;
}

function isUnderLightningShelter(state: GameState, targetX: number) {
  const level = currentLevel(state.campaign);
  const playerCenter = state.player.x + state.player.width / 2;
  const playerBottom = state.player.y + state.player.height;
  return level.bossShelters.some(
    (shelter) =>
      targetX >= shelter.x &&
      targetX <= shelter.x + shelter.width &&
      playerCenter >= shelter.x + 8 &&
      playerCenter <= shelter.x + shelter.width - 8 &&
      Math.abs(playerBottom - shelter.y) <= 8,
  );
}

function updateBossMinion(enemy: Enemy, player: Player, delta: number) {
  if (enemy.kind === "boss-air-minion") {
    if (enemy.specialAttackSeconds > 0) {
      const duration = BOSS_AIR_MINION_ATTACK_SECONDS;
      const progress = 1 - enemy.specialAttackSeconds / duration;
      enemy.x =
        enemy.attackStartX +
        (enemy.attackTargetX - enemy.attackStartX) * progress;
      enemy.y = enemy.homeY + (enemy.attackTargetY - enemy.homeY) * progress;
      enemy.specialAttackSeconds = Math.max(
        0,
        enemy.specialAttackSeconds - delta,
      );
      if (enemy.specialAttackSeconds === 0) {
        enemy.x = enemy.homeX;
        enemy.y = enemy.homeY;
        enemy.attackCooldown = 2.4;
      }
      return;
    }
    enemy.x += enemy.direction * enemy.speed * delta;
    enemy.y = enemy.homeY + Math.sin(enemy.age * 3) * 18;
    if (enemy.x < enemy.homeX - enemy.patrolDistance / 2) enemy.direction = 1;
    if (enemy.x > enemy.homeX + enemy.patrolDistance / 2) enemy.direction = -1;
    enemy.attackCooldown -= delta;
    if (enemy.attackCooldown <= 0) {
      enemy.attackStartX = enemy.x;
      enemy.attackTargetX = player.x + player.width / 2 - enemy.width / 2;
      enemy.attackTargetY = player.y + player.height / 2;
      enemy.specialAttackSeconds = BOSS_AIR_MINION_ATTACK_SECONDS;
    }
    return;
  }
  if (enemy.specialAttackSeconds > 0) {
    enemy.x += enemy.direction * enemy.speed * 3.2 * delta;
    enemy.specialAttackSeconds = Math.max(
      0,
      enemy.specialAttackSeconds - delta,
    );
    if (enemy.specialAttackSeconds === 0) enemy.attackCooldown = 2.4;
    return;
  }
  enemy.x += enemy.speed * enemy.direction * delta;
  if (enemy.x < enemy.homeX - enemy.patrolDistance / 2) enemy.direction = 1;
  if (enemy.x > enemy.homeX + enemy.patrolDistance / 2) enemy.direction = -1;
  enemy.attackCooldown -= delta;
  if (enemy.attackCooldown <= 0) {
    enemy.direction = player.x < enemy.x ? -1 : 1;
    enemy.specialAttackSeconds = 0.62;
  }
}

function spawnFinalBossMinion(state: GameState, boss: Enemy, player: Player) {
  const air = state.bossMinionSerial % 2 === 0;
  const kind = air ? "boss-air-minion" : "boss-ground-minion";
  const id = `final-helper-${state.bossMinionSerial + 1}`;
  state.bossMinionSerial += 1;
  const level = currentLevel(state.campaign);
  const minX = state.bossArenaCameraX ?? boss.homeX - 390;
  const minionWidth = 48;
  const maxX = minX + VIEW_WIDTH - minionWidth;
  const playerIsRightOfCenter =
    player.x + player.width / 2 >= minX + VIEW_WIDTH / 2;
  const spawnAtLeft = playerIsRightOfCenter;
  const spawnX = spawnAtLeft ? minX : maxX;
  const definition: EnemySpawn = {
    id,
    kind,
    x: spawnX,
    y: air ? level.groundY - 230 : level.groundY - 48,
    width: minionWidth,
    height: 48,
    patrolDistance: 300,
    speed: air ? 90 : 115,
    health: 2,
  };
  const [minion] = createEnemies([definition]);
  minion!.direction = spawnAtLeft ? 1 : -1;
  minion!.attackCooldown = 3.2;
  state.enemies.push(minion!);
  state.bossMinionSpawnSeconds = 2.4;
}

export function chooseSecretPipe(pipes: PipeDefinition[]) {
  const orderedPipes = [...pipes].sort((left, right) => left.x - right.x);
  if (orderedPipes.length === 0) return null;
  const index = Math.min(
    orderedPipes.length - 1,
    Math.floor(Math.random() * orderedPipes.length),
  );
  return orderedPipes[index]!.id;
}

function resetAtCheckpoint(state: GameState) {
  const level = currentLevel(state.campaign);
  const checkpoint = level.checkpoints[state.campaign.checkpointIndex]!;
  const bossDefinition = level.enemies.find((enemy) => enemy.kind === "boss");
  state.bossArenaCameraX = null;
  state.bossMinionSpawnSeconds = 0;
  state.bossMinionSerial = 0;
  if (bossDefinition) {
    state.enemies = state.enemies.filter(
      (enemy) =>
        enemy.kind !== "boss" &&
        enemy.kind !== "boss-air-minion" &&
        enemy.kind !== "boss-ground-minion",
    );
    state.enemies.push(...createEnemies([bossDefinition]));
    state.enemies.find((enemy) => enemy.kind === "boss")!.visible = false;
    state.defeatedEnemies = state.defeatedEnemies.filter(
      (enemy) =>
        enemy.kind !== "boss" &&
        enemy.kind !== "boss-air-minion" &&
        enemy.kind !== "boss-ground-minion",
    );
  }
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
  state.brickRowHitY = null;
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.fireCooldown = 0;
  state.jumpHeld = false;
  state.jumpBufferSeconds = 0;
  state.cloudBounceWindowSeconds = 0;
  state.disruptedCloudId = null;
  state.disruptedCloudSeconds = 0;
  state.stormClouds = [];
  state.particles = [];
  state.hurtCooldown = PLAYER_HURT_COOLDOWN_SECONDS;
  state.knockbackSeconds = 0;
  state.stompProtectionSeconds = 0;
  state.collectedGrowth = [];
  state.collectedFlowers = [];
  state.player.size = "small";
  state.player.height = PLAYER_SMALL_HEIGHT;
  state.player.y = level.groundY - state.player.height;
  state.cameraX = Math.min(
    Math.max(state.player.x - VIEW_WIDTH * 0.36, 0),
    level.worldWidth - VIEW_WIDTH,
  );
  state.cameraY = 0;
  state.inSecretRoom = false;
  state.flagBonusPoints = 0;
  state.flagHeight = FLAGPOLE_HEIGHT;
  state.timeBonusActive = false;
  state.timeBonusProgress = 0;
  state.ending = "none";
  state.endingSeconds = 0;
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
  state.bossArenaCameraX = null;
  state.cameraY = 0;
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.fireCooldown = 0;
  state.jumpHeld = false;
  state.brokenBricks = [];
  state.brickBumps = 0;
  state.brickRowHitY = null;
  state.coinPickups = level.bonusCoins.map((coin) => ({ ...coin }));
  state.collectedSecretCoins = [];
  state.timeBonusActive = false;
  state.timeBonusProgress = 0;
  state.flagBonusPoints = 0;
  state.flagHeight = FLAGPOLE_HEIGHT;
  state.ending = "none";
  state.endingSeconds = 0;
  state.collectedGrowth = [];
  state.collectedFlowers = [];
  state.inSecretRoom = false;
  state.secretPipeId = chooseSecretPipe(level.pipes);
  state.secretRoomUsed = false;
  state.mountainJumpDirection = 0;
  state.pipeSecretRoom = null;
  state.movingPlatforms = createMovingPlatforms(level.movingPlatforms);
  state.enemies = createEnemies(level.enemies);
  for (const boss of state.enemies.filter((enemy) => enemy.kind === "boss"))
    boss.visible = false;
  state.defeatedEnemies = [];
  state.particles = [];
  state.hurtCooldown = 0;
  state.knockbackSeconds = 0;
  state.stompProtectionSeconds = 0;
  state.bossIntroSeconds = 0;
  state.bossIntroText = "";
  state.bossMinionSpawnSeconds = 0;
  state.bossMinionSerial = 0;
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

function damageEnemy(
  state: GameState,
  enemy: Enemy,
  knockbackDirection = enemy.direction,
) {
  if (
    enemy.kind === "boss" &&
    (enemy.vulnerableSeconds <= 0 || enemy.damagedDuringRecovery)
  ) {
    return;
  }
  enemy.health -= 1;
  enemy.flashSeconds = 0.55;
  if (enemy.kind === "boss") enemy.damagedDuringRecovery = true;
  if (enemy.health > 0) return;
  if (enemy.kind === "boss") {
    state.bossArenaCameraX = null;
    state.score +=
      enemy.bossType === "final" ? SCORE_VALUES.finalBoss : SCORE_VALUES.boss;
    if (enemy.bossType === "final") {
      state.enemies = state.enemies.filter(
        (item) =>
          item.kind !== "boss-air-minion" && item.kind !== "boss-ground-minion",
      );
    }
  }
  state.enemies = state.enemies.filter((item) => item.id !== enemy.id);
  state.defeatedEnemies.push({
    ...enemy,
    defeatTimeRemaining:
      enemy.kind === "pipe-flower"
        ? PIPE_FLOWER_DEFEAT_ANIMATION_SECONDS
        : ENEMY_DEFEAT_ANIMATION_SECONDS,
    defeatVelocityX:
      knockbackDirection * (enemy.kind === "pipe-flower" ? 190 : 220),
    defeatVelocityY: enemy.kind === "pipe-flower" ? -205 : -250,
  });
  state.enemyDefeats += 1;
  state.score += SCORE_VALUES.enemy;
  if (state.enemyDefeats % ENEMIES_PER_EXTRA_LIFE === 0) {
    state.campaign.lives = Math.min(state.campaign.lives + 1, MAX_LIVES);
  }
}

function updatePipeFlower(enemy: Enemy) {
  const cycle = enemy.age % PIPE_FLOWER_CYCLE_SECONDS;
  const openingStart = PIPE_FLOWER_TRANSITION_SECONDS;
  const openingEnd = openingStart + PIPE_FLOWER_TRANSITION_SECONDS;
  const closingStart =
    PIPE_FLOWER_CYCLE_SECONDS - 2 * PIPE_FLOWER_TRANSITION_SECONDS;
  const closingEnd = closingStart + PIPE_FLOWER_TRANSITION_SECONDS;
  let emergence = 0;
  if (cycle < openingStart) {
    emergence = 0;
  } else if (cycle < openingEnd) {
    emergence = (cycle - openingStart) / PIPE_FLOWER_TRANSITION_SECONDS;
  } else if (cycle < closingStart) {
    emergence = 1;
  } else if (cycle < closingEnd) {
    emergence = (closingEnd - cycle) / PIPE_FLOWER_TRANSITION_SECONDS;
  }
  enemy.visible = emergence > 0;
  enemy.y = enemy.homeY + enemy.height * (1 - emergence);
}

function distanceToSegment(
  pointX: number,
  pointY: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
) {
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  const projection =
    lengthSquared === 0
      ? 0
      : Math.min(
          1,
          Math.max(
            0,
            ((pointX - startX) * deltaX + (pointY - startY) * deltaY) /
              lengthSquared,
          ),
        );
  const closestX = startX + projection * deltaX;
  const closestY = startY + projection * deltaY;
  return Math.hypot(pointX - closestX, pointY - closestY);
}

function isHazardActive(hazard: RotatingFireHazard, worldTime: number) {
  const cycle =
    (((worldTime + hazard.phaseSeconds) % hazard.periodSeconds) +
      hazard.periodSeconds) %
    hazard.periodSeconds;
  return cycle < hazard.activeSeconds;
}

function updateFireHazards(state: GameState, delta: number) {
  state.worldTime += delta;
  const playerCenterX = state.player.x + state.player.width / 2;
  const playerCenterY = state.player.y + state.player.height / 2;
  const level = currentLevel(state.campaign);
  for (const hazard of level.fireHazards) {
    if (!isHazardActive(hazard, state.worldTime)) continue;
    const angle = state.worldTime * 2.4 + hazard.phaseSeconds;
    const endX = hazard.x + Math.cos(angle) * hazard.length;
    const endY = hazard.y + Math.sin(angle) * hazard.length;
    if (
      distanceToSegment(
        playerCenterX,
        playerCenterY,
        hazard.x,
        hazard.y,
        endX,
        endY,
      ) < 18
    ) {
      damagePlayer(state, hazard.x);
      return;
    }
  }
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
  for (const enemy of state.defeatedEnemies) {
    enemy.defeatTimeRemaining = Math.max(0, enemy.defeatTimeRemaining - delta);
    enemy.x += enemy.defeatVelocityX * delta;
    enemy.defeatVelocityY += 900 * delta;
    enemy.y += enemy.defeatVelocityY * delta;
  }
  state.defeatedEnemies = state.defeatedEnemies.filter(
    (enemy) => enemy.defeatTimeRemaining > 0,
  );
  const finalBoss = state.enemies.find(
    (enemy) =>
      enemy.kind === "boss" && enemy.bossType === "final" && enemy.visible,
  );
  if (finalBoss && finalBoss.health > 0 && finalBoss.introPlayed) {
    const minionCount = state.enemies.filter(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ).length;
    if (minionCount === 0) {
      if (state.bossMinionSpawnSeconds <= 0)
        spawnFinalBossMinion(state, finalBoss, player);
      else
        state.bossMinionSpawnSeconds = Math.max(
          0,
          state.bossMinionSpawnSeconds - delta,
        );
    }
  } else {
    state.bossMinionSpawnSeconds = 0;
  }
  for (const enemy of [...state.enemies]) {
    if (enemy.kind === "boss" && enemy.health <= 0) continue;
    if (enemy.kind === "boss" && !enemy.visible) continue;
    if (enemy.kind === "boss" && !enemy.introPlayed) {
      enemy.windupSeconds = 0;
      enemy.specialAttackSeconds = 0;
      enemy.bossAttackMode = "none";
      enemy.attackCooldown = 0.35;
      continue;
    }
    enemy.age += delta;
    if (enemy.kind === "golem") {
      enemy.slamImpactSeconds = Math.max(0, enemy.slamImpactSeconds - delta);
      const slamLands =
        enemy.specialAttackSeconds > 0 && enemy.specialAttackSeconds <= delta;
      enemy.specialAttackSeconds = Math.max(
        0,
        enemy.specialAttackSeconds - delta,
      );
      if (slamLands) {
        spawnGolemStalactites(state, enemy);
        enemy.slamImpactSeconds = GOLEM_SLAM_IMPACT_SECONDS;
      }
    }
    enemy.flashSeconds = Math.max(0, enemy.flashSeconds - delta);
    enemy.vulnerableSeconds = Math.max(0, enemy.vulnerableSeconds - delta);
    if (enemy.kind === "burrower") {
      const cycle = enemy.age % 3.8;
      enemy.visible = cycle >= 1.1;
      if (cycle < 1.1) {
        enemy.y = enemy.homeY + enemy.height - 8;
        enemy.windupSeconds = cycle > 0.6 ? 0.5 : 0;
      } else {
        enemy.y = enemy.homeY;
      }
    }
    if (enemy.kind === "pipe-flower") updatePipeFlower(enemy);
    const stationary =
      enemy.kind === "pipe-flower" ||
      enemy.kind === "jellyfish" ||
      enemy.kind === "snowman" ||
      enemy.kind === "golem" ||
      enemy.kind === "cannon" ||
      enemy.kind === "spider" ||
      enemy.kind === "dragon";
    if (enemy.kind === "boss") {
      if (enemy.specialAttackSeconds <= 0)
        enemy.direction =
          player.x + player.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
      if (enemy.bossAttackMode === "charge" && enemy.specialAttackSeconds > 0) {
        enemy.x += enemy.direction * enemy.speed * 5 * delta;
        enemy.specialAttackSeconds = Math.max(
          0,
          enemy.specialAttackSeconds - delta,
        );
        if (enemy.specialAttackSeconds === 0) {
          const arenaLeft = state.bossArenaCameraX ?? 0;
          enemy.x = Math.max(
            arenaLeft,
            Math.min(arenaLeft + VIEW_WIDTH - enemy.width, enemy.x),
          );
          enemy.bossAttackMode = "none";
          if (enemy.bossType === "meadow" || enemy.bossType === "mountains") {
            openBossRecovery(enemy);
            enemy.attackCooldown = BOSS_VULNERABLE_SECONDS + 0.5;
          } else {
            enemy.attackCooldown = 1.8;
          }
        }
      } else if (
        enemy.bossAttackMode === "dive" &&
        enemy.specialAttackSeconds > 0
      ) {
        const duration = 0.95;
        const progress = 1 - enemy.specialAttackSeconds / duration;
        enemy.x =
          enemy.attackStartX +
          (enemy.attackTargetX - enemy.attackStartX) * progress;
        enemy.y = enemy.homeY - Math.sin(progress * Math.PI) * 132;
        enemy.specialAttackSeconds = Math.max(
          0,
          enemy.specialAttackSeconds - delta,
        );
        if (enemy.specialAttackSeconds === 0) {
          enemy.x = enemy.attackTargetX;
          enemy.y = enemy.homeY;
          enemy.bossAttackMode = "none";
          if (enemy.bossType === "dungeon" || enemy.bossType === "water") {
            openBossRecovery(enemy);
            enemy.attackCooldown = BOSS_VULNERABLE_SECONDS + 0.5;
          } else {
            enemy.attackCooldown = 1.8;
          }
        }
      } else if (
        enemy.bossAttackMode === "jump" &&
        enemy.specialAttackSeconds > 0
      ) {
        const duration = 1.05;
        const progress = 1 - enemy.specialAttackSeconds / duration;
        enemy.x =
          enemy.attackStartX +
          (enemy.attackTargetX - enemy.attackStartX) * progress;
        enemy.y = enemy.homeY - Math.sin(progress * Math.PI) * 168;
        enemy.specialAttackSeconds = Math.max(
          0,
          enemy.specialAttackSeconds - delta,
        );
        if (enemy.specialAttackSeconds === 0) {
          enemy.x = enemy.attackTargetX;
          enemy.y = enemy.homeY;
          enemy.bossAttackMode = "none";
          enemy.attackCooldown = 1.8;
        }
      } else if (
        enemy.bossAttackMode === "lightning" &&
        enemy.specialAttackSeconds > 0
      ) {
        if (!enemy.attackHit) {
          enemy.attackHit = true;
          const playerCenter = player.x + player.width / 2;
          if (
            Math.abs(playerCenter - enemy.attackTargetX) < 70 &&
            !isUnderLightningShelter(state, enemy.attackTargetX)
          ) {
            damagePlayer(state, enemy.attackTargetX);
            if (state.ending === "death") return true;
          }
          const skyLevel = currentLevel(state.campaign);
          const closestCloud = skyLevel.bounceClouds
            .filter((candidate) => !candidate.protectedDuringBossFight)
            .reduce<BounceCloud | undefined>(
              (closest, candidate) =>
                !closest ||
                Math.abs(
                  candidate.x + candidate.width / 2 - enemy.attackTargetX,
                ) <
                  Math.abs(closest.x + closest.width / 2 - enemy.attackTargetX)
                  ? candidate
                  : closest,
              undefined,
            );
          if (enemy.bossType === "sky" && closestCloud) {
            state.disruptedCloudId = closestCloud.id;
            state.disruptedCloudSeconds = 1.35;
            state.stormClouds.push({
              id: `storm-cloud-${Math.floor(state.worldTime * 1000)}`,
              x: Math.max(
                0,
                Math.min(skyLevel.worldWidth - 164, enemy.attackTargetX + 180),
              ),
              y: 362,
              width: 164,
              height: 30,
              pulsePhase: state.worldTime,
              remainingSeconds: 4,
            });
          }
        }
        enemy.specialAttackSeconds = Math.max(
          0,
          enemy.specialAttackSeconds - delta,
        );
        if (enemy.specialAttackSeconds === 0) {
          enemy.bossAttackMode = "none";
          if (enemy.bossType === "sky" || enemy.bossType === "final") {
            openBossRecovery(enemy);
            enemy.attackCooldown = BOSS_VULNERABLE_SECONDS + 0.5;
          } else {
            enemy.attackCooldown = 1.9;
          }
        }
      } else if (enemy.vulnerableSeconds > 0) {
        // Every boss pauses movement and attacks during its recovery window.
      } else {
        enemy.direction =
          player.x + player.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        if (enemy.windupSeconds <= 0) {
          enemy.x += enemy.speed * enemy.direction * delta;
        }
        const leftBound = enemy.homeX - enemy.patrolDistance / 2;
        const rightBound = enemy.homeX + enemy.patrolDistance / 2;
        enemy.x = Math.max(leftBound, Math.min(rightBound, enemy.x));
      }
    } else if (
      enemy.kind === "boss-air-minion" ||
      enemy.kind === "boss-ground-minion"
    ) {
      updateBossMinion(enemy, player, delta);
    } else {
      if (enemy.kind === "rat" && enemy.age <= delta)
        enemy.direction = enemy.x > player.x ? -1 : 1;
      if (enemy.kind === "snowball")
        enemy.direction =
          enemy.x + enemy.width / 2 > player.x + player.width / 2 ? -1 : 1;
      if (
        enemy.kind === "cannon" ||
        enemy.kind === "golem" ||
        enemy.kind === "dragon"
      )
        enemy.direction =
          enemy.x + enemy.width / 2 > player.x + player.width / 2 ? -1 : 1;
      if (!stationary) enemy.x += enemy.speed * enemy.direction * delta;
      if (enemy.kind !== "rat" && enemy.kind !== "snowball") {
        const leftBound = enemy.homeX - enemy.patrolDistance / 2;
        const rightBound = enemy.homeX + enemy.patrolDistance / 2;
        if (enemy.x < leftBound) enemy.direction = 1;
        if (enemy.x > rightBound) enemy.direction = -1;
        if (enemy.x < leftBound) enemy.x = leftBound;
        if (enemy.x > rightBound) enemy.x = rightBound;
      }
    }
    if (enemy.kind === "flyer") {
      enemy.y = enemy.homeY + Math.sin(enemy.age * 2.2) * 36;
    } else if (enemy.kind === "fish") {
      enemy.y = enemy.homeY + Math.sin(enemy.age * 3.4) * 24;
      if (enemy.age % 2.8 > 2.1) enemy.speed = 170;
      else enemy.speed = 90;
    } else if (enemy.kind === "jellyfish" || enemy.kind === "storm-orb") {
      enemy.y = enemy.homeY + Math.sin(enemy.age * 1.8) * 20;
    } else if (enemy.kind === "gust") {
      enemy.y = enemy.homeY + Math.sin(enemy.age * 2.1) * 26;
    } else if (enemy.kind === "cloud-ray") {
      enemy.y = enemy.homeY + Math.sin(enemy.age * 2.8) * 46;
    } else if (enemy.kind === "spider") {
      const phase = (enemy.age % 4.2) / 4.2;
      enemy.y = enemy.homeY + Math.sin(phase * Math.PI) * 190;
    } else if (enemy.kind === "bat") {
      const phase = (enemy.age % 4) / 4;
      const progress = phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
      enemy.direction = phase < 0.5 ? 1 : -1;
      enemy.x =
        enemy.homeX -
        enemy.patrolDistance / 2 +
        progress * enemy.patrolDistance;
      enemy.y = enemy.homeY + 4 * 138 * progress * (1 - progress);
    } else if (enemy.kind === "snowball") {
      const level = currentLevel(state.campaign);
      const centerX = enemy.x + enemy.width / 2;
      const inPit = level.pits.some(
        ({ x, width }) => centerX >= x && centerX <= x + width,
      );
      if (enemy.grounded && inPit) enemy.grounded = false;
      if (!enemy.grounded) {
        const previousBottom = enemy.y + enemy.height;
        enemy.velocityY += GRAVITY * delta;
        enemy.y += enemy.velocityY * delta;
        const surfaces = [
          ...level.platforms,
          ...state.movingPlatforms,
          ...(!inPit
            ? [{ x: centerX - 1, y: level.groundY, width: 2, height: 0 }]
            : []),
        ];
        const landing = surfaces.find(
          (surface) =>
            centerX >= surface.x &&
            centerX <= surface.x + surface.width &&
            previousBottom <= surface.y &&
            enemy.y + enemy.height >= surface.y,
        );
        if (landing) {
          enemy.y = landing.y - enemy.height;
          enemy.velocityY = 0;
          enemy.grounded = true;
        }
      }
    } else if (enemy.kind === "rat") {
      const level = currentLevel(state.campaign);
      const centerX = enemy.x + enemy.width / 2;
      const inPit = level.pits.some(
        ({ x, width }) => centerX >= x && centerX <= x + width,
      );
      if (
        enemy.grounded &&
        inPit &&
        enemy.y + enemy.height >= level.groundY - 2
      ) {
        enemy.grounded = false;
        enemy.velocityY = 0;
      }
      if (!enemy.grounded) {
        enemy.velocityY += GRAVITY * delta;
        enemy.y += enemy.velocityY * delta;
        if (enemy.y > level.groundY + enemy.height + 24) enemy.visible = false;
      }
    }

    const ranged =
      enemy.kind === "thrower" ||
      enemy.kind === "snowman" ||
      enemy.kind === "jellyfish" ||
      enemy.kind === "storm-orb" ||
      enemy.kind === "cannon" ||
      enemy.kind === "golem" ||
      enemy.kind === "dragon" ||
      enemy.kind === "boss";
    if (ranged && enemy.visible) {
      if (enemy.windupSeconds > 0) {
        enemy.windupSeconds = Math.max(0, enemy.windupSeconds - delta);
        if (enemy.windupSeconds === 0) {
          const directionToPlayer = player.x < enemy.x ? -1 : 1;
          if (
            enemy.kind === "snowman" ||
            enemy.kind === "cannon" ||
            enemy.kind === "dragon"
          )
            enemy.direction = directionToPlayer;
          if (enemy.kind === "golem") {
            enemy.specialAttackSeconds = GOLEM_SLAM_SECONDS;
            enemy.attackCooldown = 3.2;
            continue;
          }
          const bossShot = enemy.kind === "boss";
          if (bossShot && enemy.bossAttackMode === "charge") {
            enemy.direction = directionToPlayer;
            const arenaLeft = state.bossArenaCameraX ?? 0;
            enemy.attackTargetX = Math.max(
              arenaLeft,
              Math.min(
                arenaLeft + VIEW_WIDTH - enemy.width,
                player.x + player.width / 2 - enemy.width / 2,
              ),
            );
            enemy.specialAttackSeconds = Math.max(
              0.35,
              Math.abs(enemy.attackTargetX - enemy.x) / (enemy.speed * 5),
            );
            enemy.attackCooldown = 1.8;
          } else if (bossShot && enemy.bossAttackMode === "dive") {
            enemy.attackStartX = enemy.x;
            const arenaLeft = state.bossArenaCameraX ?? 0;
            enemy.attackTargetX = Math.max(
              arenaLeft,
              Math.min(
                arenaLeft + VIEW_WIDTH - enemy.width,
                player.x + player.width / 2 - enemy.width / 2,
              ),
            );
            enemy.specialAttackSeconds = 0.95;
            enemy.attackCooldown = 1.8;
          } else if (bossShot && enemy.bossAttackMode === "lightning") {
            enemy.specialAttackSeconds = 0.24;
            enemy.attackCooldown = 1.8;
          } else if (bossShot && enemy.bossAttackMode === "jump") {
            enemy.attackStartX = enemy.x;
            const arenaLeft = state.bossArenaCameraX ?? 0;
            enemy.attackTargetX = Math.max(
              arenaLeft,
              Math.min(
                player.x + player.width / 2 - enemy.width / 2,
                arenaLeft + VIEW_WIDTH - enemy.width,
              ),
            );
            enemy.direction = enemy.attackTargetX < enemy.x ? -1 : 1;
            enemy.specialAttackSeconds = 1.05;
            enemy.attackCooldown = 1.8;
          } else {
            const snowmanShot = enemy.kind === "snowman";
            const projectileKind = snowmanShot
              ? "snow"
              : enemy.kind === "cannon"
                ? "cannonball"
                : enemy.kind === "dragon"
                  ? "fire"
                  : bossShot
                    ? enemy.bossAttackMode === "snow"
                      ? "snow"
                      : enemy.bossAttackMode === "electric"
                        ? "electric"
                        : "fire"
                    : enemy.kind === "jellyfish"
                      ? "bubble"
                      : enemy.kind === "storm-orb"
                        ? "electric"
                        : "paper";
            const direction = directionToPlayer;
            const targetOffset =
              player.x + player.width / 2 - (enemy.x + enemy.width / 2);
            const snowballSpeed = Math.max(
              190,
              Math.min(360, Math.abs(targetOffset) / 0.82),
            );
            const projectileX = enemy.x + enemy.width / 2;
            const projectileY =
              bossShot && projectileKind === "electric"
                ? enemy.attackTargetY
                : enemy.y + enemy.height * 0.45;
            const bossShotTargetOffset = enemy.attackTargetX - projectileX;
            const bossShotFlightSeconds = Math.max(
              0.35,
              Math.min(
                1.8,
                Math.abs(bossShot ? bossShotTargetOffset : targetOffset) / 360,
              ),
            );
            const bossShotVelocityY =
              (enemy.attackTargetY -
                projectileY -
                (PROJECTILE_GRAVITY * 0.55 * bossShotFlightSeconds ** 2) / 2) /
              bossShotFlightSeconds;
            state.enemyProjectiles.push({
              x: projectileX,
              y: projectileY,
              velocityX: bossShot
                ? (enemy.attackTargetX - projectileX) / bossShotFlightSeconds
                : snowmanShot
                  ? direction * snowballSpeed
                  : enemy.kind === "cannon"
                    ? directionToPlayer * 165
                    : enemy.kind === "dragon"
                      ? directionToPlayer * 225
                      : enemy.kind === "jellyfish"
                        ? 0
                        : directionToPlayer *
                          (projectileKind === "electric" ? 440 : 190),
              velocityY: snowmanShot
                ? -360
                : enemy.kind === "cannon" || enemy.kind === "dragon"
                  ? 0
                  : enemy.kind === "jellyfish"
                    ? 110
                    : projectileKind === "electric"
                      ? 0
                      : bossShot
                        ? bossShotVelocityY
                        : -190,
              kind: projectileKind,
            });
            if (bossShot) {
              enemy.bossAttackMode = "none";
            }
            enemy.attackCooldown = snowmanShot
              ? 2.35
              : enemy.kind === "cannon"
                ? 2.4
                : enemy.kind === "dragon"
                  ? 2.2
                  : bossShot
                    ? 1.8
                    : 2.8;
          }
        }
      } else if (enemy.kind !== "boss" || enemy.bossAttackMode === "none") {
        enemy.attackCooldown -= delta;
        if (enemy.attackCooldown <= 0) {
          if (enemy.kind === "boss") scheduleBossAttack(enemy, player);
          else enemy.windupSeconds = 0.42;
        }
      }
    }
    if (!enemy.visible) continue;
    if (enemy.kind === "boss" && state.bossArenaCameraX !== null) {
      enemy.x = Math.max(
        state.bossArenaCameraX,
        Math.min(enemy.x, state.bossArenaCameraX + VIEW_WIDTH - enemy.width),
      );
    }
    if (
      (enemy.kind === "boss-air-minion" ||
        enemy.kind === "boss-ground-minion") &&
      state.bossArenaCameraX !== null
    ) {
      enemy.x = Math.max(
        state.bossArenaCameraX,
        Math.min(enemy.x, state.bossArenaCameraX + VIEW_WIDTH - enemy.width),
      );
    }
    const collisionInset =
      enemy.kind === "boss" &&
      player.velocityY > 0 &&
      previousBottom <= enemy.y + 16
        ? 0
        : 6;
    const overlapsX =
      player.x + collisionInset < enemy.x + enemy.width - collisionInset &&
      player.x + player.width - collisionInset > enemy.x + collisionInset;
    const overlapsY =
      player.y < enemy.y + enemy.height && player.y + player.height > enemy.y;
    if (!overlapsX || !overlapsY) continue;
    if (player.velocityY > 0 && previousBottom <= enemy.y + 16) {
      if (enemy.kind === "boss") {
        enemy.direction =
          player.x + player.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        damageEnemy(
          state,
          enemy,
          player.x + player.width / 2 < enemy.x + enemy.width / 2 ? 1 : -1,
        );
      } else if (enemy.kind !== "pipe-flower") {
        damageEnemy(
          state,
          enemy,
          player.x + player.width / 2 < enemy.x + enemy.width / 2 ? 1 : -1,
        );
      }
      player.velocityY = -JUMP_SPEED * 0.55;
      player.grounded = false;
      player.jumpsUsed = 1;
      state.stompProtectionSeconds = 0.22;
      continue;
    }
    if (state.stompProtectionSeconds > 0 && player.velocityY < 0) continue;
    if (state.hurtCooldown > 0) continue;
    damagePlayer(state, enemy.x + enemy.width / 2);
    return true;
  }
  return false;
}

export function pauseGame(state: GameState) {
  if (state.ending !== "none" && state.campaign.status === "playing") {
    state.pausedEnding = state.ending;
    state.campaign.status = "paused";
    return true;
  }
  return setPaused(state.campaign, true);
}

export function resumeGame(state: GameState) {
  if (state.campaign.status === "paused" && state.pausedEnding !== "none") {
    state.campaign.status = "playing";
    state.ending = state.pausedEnding;
    state.pausedEnding = "none";
    return true;
  }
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
  if (state.ending !== "none" || state.campaign.status === "game-over") {
    return false;
  }
  const lost = loseLife(state.campaign);
  if (lost) {
    state.campaign.status = "playing";
    state.ending = "death";
    state.endingSeconds = 0;
    state.pausedEnding = "none";
    state.timeBonusActive = false;
    state.player.velocityX = 0;
    state.player.velocityY = -360;
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fireCooldown = 0;
    state.jumpHeld = false;
  }
  return lost;
}

function finishLevel(state: GameState) {
  const movedToNextLevel = advanceLevel(state.campaign);
  if (movedToNextLevel) {
    state.campaign.lives = Math.max(state.campaign.lives, INITIAL_LIVES);
    resetForNextLevel(state);
  }
}

function beginLevelEnding(state: GameState) {
  const level = currentLevel(state.campaign);
  const goal = levelGoalLayout(level, state.campaign.levelIndex);
  state.flagHeight = Math.min(
    FLAGPOLE_HEIGHT,
    Math.max(0, level.groundY - (state.player.y + state.player.height)),
  );
  state.flagBonusPoints = flagBonusForHeight(state.flagHeight);
  state.score += state.flagBonusPoints;
  state.player.x = goal.flagX - state.player.width / 2;
  state.player.y = level.groundY - state.player.height - state.flagHeight;
  state.ending = "flag";
  state.endingSeconds = 0;
  state.pausedEnding = "none";
  state.timeBonusActive = false;
  state.timeBonusProgress = 0;
  state.player.velocityX = 0;
  state.player.velocityY = 0;
  state.player.grounded = false;
}

function enterCastle(state: GameState) {
  state.ending = "timeBonus";
  state.endingSeconds = 0;
  state.timeBonusActive = true;
  state.timeBonusProgress = 0;
}

function stepEnding(state: GameState, elapsed: number) {
  const delta = Math.max(0, Math.min(elapsed, MAX_FRAME_SECONDS));
  state.endingSeconds += delta;
  const short = state.reducedMotion;
  if (state.ending === "death" || state.ending === "defeat") {
    const deathDuration = short ? 0.38 : 0.95;
    const riseDuration = deathDuration * 0.28;
    const hangDuration = deathDuration * 0.14;
    const fallStart = riseDuration + hangDuration;
    if (state.endingSeconds < riseDuration) {
      state.player.y -= delta * (short ? 130 : 210);
    } else if (state.endingSeconds >= fallStart) {
      state.player.velocityY += GRAVITY * delta * 0.9;
    } else {
      state.player.velocityY = 0;
    }
    state.player.y += state.player.velocityY * delta;
    if (state.endingSeconds >= deathDuration) {
      if (state.campaign.lives > 0) {
        resetAtCheckpoint(state);
        state.ending = "none";
        state.endingSeconds = 0;
      } else {
        state.ending = "none";
        state.campaign.status = "game-over";
      }
    }
    return;
  }
  const flagTime = short ? 0.08 : 0.35;
  const slideTime = short ? 0.1 : 0.65;
  const level = currentLevel(state.campaign);
  const goal = levelGoalLayout(level, state.campaign.levelIndex);
  if (state.ending === "flag") {
    state.player.y = level.groundY - state.player.height - state.flagHeight;
    if (state.endingSeconds >= flagTime) {
      state.ending = "slide";
      state.endingSeconds = 0;
    }
  } else if (state.ending === "slide") {
    state.flagHeight = short
      ? 0
      : Math.max(0, state.flagHeight - (FLAGPOLE_HEIGHT / slideTime) * delta);
    state.player.y = level.groundY - state.player.height - state.flagHeight;
    if (state.endingSeconds >= slideTime) {
      state.flagHeight = 0;
      state.player.y = level.groundY - state.player.height;
      state.player.grounded = true;
      state.ending = "castle";
      state.endingSeconds = 0;
    }
  } else {
    state.player.x = short
      ? goal.doorEntryX
      : Math.min(goal.doorEntryX, state.player.x + delta * 190);
    state.cameraX = Math.min(
      Math.max(state.player.x - VIEW_WIDTH * 0.36, 0),
      level.worldWidth - VIEW_WIDTH,
    );
    if (state.player.x >= goal.doorEntryX) {
      enterCastle(state);
    }
  }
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
    if (state.ending === "timeBonus") {
      state.ending = "none";
      state.endingSeconds = 0;
      finishLevel(state);
    }
  }
}

function damagePlayer(state: GameState, sourceX: number) {
  if (state.hurtCooldown > 0) return;
  state.hurtCooldown = PLAYER_HURT_COOLDOWN_SECONDS;
  state.knockbackSeconds = 0.22;
  state.player.velocityX =
    state.player.x + state.player.width / 2 < sourceX ? -300 : 300;
  state.player.velocityY = -260;
  state.player.grounded = false;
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

const SECRET_ROOM_TRANSITION_SECONDS = 0.65;
const SECRET_ROOM_PIPE_HEIGHT = 88;
const SECRET_ROOM_PIPE_WIDTH = 84;

function startSecretRoom(state: GameState, definition: SecretRoom) {
  const entryPipeX = definition.entryPipeX;
  const returnX = state.player.x;
  const returnCameraX = state.cameraX;
  const standingHeight =
    state.player.size === "small" ? PLAYER_SMALL_HEIGHT : PLAYER_LARGE_HEIGHT;
  const returnY = state.player.y + state.player.height - standingHeight;
  state.pipeSecretRoom = {
    phase: "entering",
    phaseSeconds: 0,
    roomWidth: definition.width,
    floorY: definition.floorY,
    entryPipeX,
    exitPipeX: definition.exitPipeX,
    entryPipeWidth: SECRET_ROOM_PIPE_WIDTH,
    entryPipeHeight: SECRET_ROOM_PIPE_HEIGHT,
    platforms: definition.platforms.map((platform) => ({ ...platform })),
    coins: definition.coins
      .filter((coin) => !state.collectedSecretCoins.includes(coin.id))
      .map((coin) => ({ ...coin })),
    returnX,
    returnY,
    returnCameraX,
    exitArmed: false,
  };
  state.inSecretRoom = true;
  state.secretRoomUsed = true;
  state.player.x =
    entryPipeX + (SECRET_ROOM_PIPE_WIDTH - state.player.width) / 2;
  state.player.height = standingHeight;
  state.player.y = definition.floorY - standingHeight + 16;
  state.player.velocityX = 0;
  state.player.velocityY = 0;
  state.player.grounded = false;
  state.player.crouched = false;
  state.cameraX = 0;
  state.cameraY = Math.max(0, definition.floorY - VIEW_HEIGHT + 80);
  state.jumpHeld = false;
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.airBubbles = [];
}

function stepPipeSecretRoom(
  state: GameState,
  room: PipeSecretRoom,
  controls: GameControls,
  deltaSeconds: number,
  speedScale: number,
) {
  const delta = Number.isFinite(deltaSeconds)
    ? Math.max(0, Math.min(deltaSeconds, 0.05))
    : 0;
  const player = state.player;
  const pipeTop = room.floorY - room.entryPipeHeight;
  const pipes: Platform[] = [room.entryPipeX, room.exitPipeX].map((x) => ({
    x,
    y: pipeTop,
    width: room.entryPipeWidth,
    height: room.entryPipeHeight,
  }));

  if (room.phase === "entering" || room.phase === "exiting") {
    room.phaseSeconds += delta;
    const progress = Math.min(
      1,
      room.phaseSeconds / SECRET_ROOM_TRANSITION_SECONDS,
    );
    const standingY = pipeTop - player.height;
    const hiddenY = room.floorY - player.height + 16;
    player.y =
      room.phase === "entering"
        ? hiddenY + (standingY - hiddenY) * progress
        : (room.transitionStartY ?? standingY) +
          (hiddenY - (room.transitionStartY ?? standingY)) * progress;
    player.velocityX = 0;
    player.velocityY = 0;
    player.grounded = progress >= 1 && room.phase === "entering";
    state.cameraX = 0;
    state.cameraY = Math.max(0, room.floorY - VIEW_HEIGHT + 80);
    if (progress >= 1 && room.phase === "entering") {
      room.phase = "playing";
      room.phaseSeconds = 0;
    } else if (progress >= 1) {
      player.x = room.returnX;
      player.y = room.returnY;
      player.velocityX = 0;
      player.velocityY = 0;
      player.grounded = true;
      state.cameraX = room.returnCameraX;
      state.cameraY = 0;
      state.inSecretRoom = false;
      state.pipeSecretRoom = null;
    }
    return;
  }

  if (!controls.crouch) room.exitArmed = true;
  const direction = Number(controls.right) - Number(controls.left);
  const canCrouch = controls.crouch && player.grounded;
  player.crouched = canCrouch;
  player.velocityX =
    direction * (canCrouch ? CROUCH_SPEED : MOVE_SPEED) * speedScale;
  if (direction !== 0) player.facing = direction < 0 ? -1 : 1;
  const jumpStarted = controls.jump && !state.jumpHeld;
  if (jumpStarted && player.jumpsUsed < 2 && !player.crouched) {
    player.velocityY = -JUMP_SPEED;
    player.grounded = false;
    player.jumpsUsed += 1;
  }
  state.jumpHeld = controls.jump;

  const surfaces = [...room.platforms, ...pipes];
  const oldX = player.x;
  const nextX = Math.max(
    0,
    Math.min(
      room.roomWidth - player.width,
      player.x + player.velocityX * delta,
    ),
  );
  player.x = nextX;
  for (const surface of surfaces) {
    const overlapsY =
      player.y < surface.y + surface.height &&
      player.y + player.height > surface.y;
    const overlapsX =
      player.x < surface.x + surface.width &&
      player.x + player.width > surface.x;
    if (!overlapsX || !overlapsY) continue;
    if (nextX > oldX) player.x = surface.x - player.width;
    else if (nextX < oldX) player.x = surface.x + surface.width;
    player.velocityX = 0;
    break;
  }

  const previousBottom = player.y + player.height;
  player.velocityY += GRAVITY * delta;
  player.y += player.velocityY * delta;
  player.grounded = false;
  if (player.velocityY >= 0) {
    const currentBottom = player.y + player.height;
    let landingY =
      previousBottom <= room.floorY && currentBottom >= room.floorY
        ? room.floorY
        : null;
    for (const surface of surfaces) {
      const overlapsX =
        player.x < surface.x + surface.width &&
        player.x + player.width > surface.x;
      const crossedTop =
        previousBottom <= surface.y && currentBottom >= surface.y;
      if (
        overlapsX &&
        crossedTop &&
        (landingY === null || surface.y < landingY)
      ) {
        landingY = surface.y;
      }
    }
    if (landingY !== null) {
      player.y = landingY - player.height;
      player.velocityY = 0;
      player.grounded = true;
      player.jumpsUsed = 0;
    }
  }

  room.coins = room.coins.filter((coin) => {
    const collected =
      player.x + player.width > coin.x &&
      player.x < coin.x + 20 &&
      player.y + player.height > coin.y &&
      player.y < coin.y + 24;
    if (collected) {
      state.score += SCORE_VALUES.coin;
      state.collectedSecretCoins.push(coin.id);
    }
    return !collected;
  });

  const standingByPipe = pipes.find(
    (candidate) =>
      player.grounded &&
      player.y < room.floorY &&
      player.y + player.height >= candidate.y &&
      player.x + player.width > candidate.x &&
      player.x < candidate.x + candidate.width,
  );
  if (controls.crouch && room.exitArmed && standingByPipe) {
    room.transitionStartY = player.y;
    player.x = standingByPipe.x + (standingByPipe.width - player.width) / 2;
    room.phase = "exiting";
    room.phaseSeconds = 0;
    player.grounded = false;
  }

  state.cameraX = Math.max(
    0,
    Math.min(player.x - VIEW_WIDTH * 0.36, room.roomWidth - VIEW_WIDTH),
  );
  state.cameraY = Math.max(0, room.floorY - VIEW_HEIGHT + 80);
}

export function stepGame(
  state: GameState,
  controls: GameControls,
  deltaSeconds: number,
  speedScale = 1,
) {
  if (state.campaign.status !== "playing") return;
  if (Number.isFinite(deltaSeconds) && deltaSeconds > 0)
    state.elapsedSeconds += deltaSeconds;
  if (state.bossIntroSeconds > 0) {
    state.bossIntroSeconds = Math.max(0, state.bossIntroSeconds - deltaSeconds);
    return;
  }
  const approachingBoss = state.enemies.find(
    (enemy) => enemy.kind === "boss" && !enemy.introPlayed,
  );
  const level = currentLevel(state.campaign);
  const bossCheckpoint = level.checkpoints.at(-1);
  if (
    approachingBoss?.bossType &&
    bossCheckpoint !== undefined &&
    state.campaign.checkpointIndex === level.checkpoints.length - 1 &&
    state.cameraX > bossCheckpoint.x + 40
  ) {
    const rightmostX = Math.min(
      level.worldWidth - approachingBoss.width,
      state.cameraX + VIEW_WIDTH - approachingBoss.width - 24,
    );
    approachingBoss.x = rightmostX;
    approachingBoss.homeX =
      state.cameraX + (VIEW_WIDTH - approachingBoss.width) / 2;
    approachingBoss.patrolDistance = VIEW_WIDTH - approachingBoss.width;
    approachingBoss.direction = -1;
    const arenaLeft = state.cameraX;
    const arenaRight = arenaLeft + VIEW_WIDTH;
    state.enemies = state.enemies.filter((enemy) => {
      if (enemy.kind === "boss") return true;
      const patrolLeft = enemy.x - enemy.patrolDistance / 2;
      const patrolRight = enemy.x + enemy.width + enemy.patrolDistance / 2;
      return patrolRight <= arenaLeft || patrolLeft >= arenaRight;
    });
    state.enemyProjectiles = [];
    approachingBoss.introPlayed = true;
    approachingBoss.visible = true;
    state.bossArenaCameraX = state.cameraX;
    state.bossMinionSpawnSeconds =
      approachingBoss.bossType === "final" ? 1.5 : 0;
    state.bossIntroText = BOSS_DESIGNS[approachingBoss.bossType].taunt;
    state.bossIntroSeconds = 1.9;
    return;
  }
  if (state.timeBonusActive) {
    updateTimeBonus(state, deltaSeconds);
    return;
  }
  if (state.ending !== "none") {
    stepEnding(state, deltaSeconds);
    return;
  }
  if (state.pipeSecretRoom) {
    stepPipeSecretRoom(
      state,
      state.pipeSecretRoom,
      controls,
      deltaSeconds,
      speedScale,
    );
    return;
  }
  const timerResult = advanceCampaignTime(state.campaign, deltaSeconds);
  if (timerResult === "life-lost") {
    state.ending = "death";
    state.endingSeconds = 0;
    state.player.velocityX = 0;
    state.player.velocityY = -360;
    state.projectiles = [];
    state.enemyProjectiles = [];
    return;
  }
  if (timerResult === "game-over") {
    state.campaign.status = "playing";
    state.ending = "death";
    state.endingSeconds = 0;
    state.player.velocityX = 0;
    state.player.velocityY = -360;
    return;
  }

  const delta = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_SECONDS);
  const worldDelta = delta * encoreSpeedMultiplier(state.campaign.encoreLevel);
  updateFireHazards(state, worldDelta);
  const flagX = levelGoalLayout(level, state.campaign.levelIndex).flagX;
  const player = state.player;
  state.disruptedCloudSeconds = Math.max(
    0,
    state.disruptedCloudSeconds - delta,
  );
  if (state.disruptedCloudSeconds === 0) state.disruptedCloudId = null;
  for (const cloud of state.stormClouds) cloud.remainingSeconds -= delta;
  state.stormClouds = state.stormClouds.filter(
    (cloud) => cloud.remainingSeconds > 0,
  );
  state.jumpBufferSeconds = Math.max(0, state.jumpBufferSeconds - delta);
  state.cloudBounceWindowSeconds = Math.max(
    0,
    state.cloudBounceWindowSeconds - delta,
  );
  state.hurtCooldown = Math.max(0, state.hurtCooldown - delta);
  state.knockbackSeconds = Math.max(0, state.knockbackSeconds - delta);
  state.stompProtectionSeconds = Math.max(
    0,
    state.stompProtectionSeconds - delta,
  );
  const boat = state.movingPlatforms.find(
    (platform) =>
      player.grounded &&
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      Math.abs(player.y + player.height - platform.y) < 2,
  );
  updateMovingPlatforms(state, worldDelta);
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
  const direction =
    state.knockbackSeconds > 0
      ? 0
      : Number(controls.right) - Number(controls.left);
  const canCrouch = controls.crouch && player.grounded;
  const wasGroundedBeforeMovement = player.grounded;
  const submersion = getSubmersion(player, level);
  const isSwimming = submersion >= 0.6;
  if (level.palette === "water" && isSwimming) {
    for (const bubble of state.airBubbles) {
      bubble.y -= 72 * delta;
      bubble.remainingSeconds -= delta;
    }
    state.airBubbles = state.airBubbles.filter(
      (bubble) =>
        bubble.remainingSeconds > 0 && bubble.y > level.waterSurfaceY!,
    );
    state.airBubbleSpawnSeconds -= delta;
    if (state.airBubbleSpawnSeconds <= 0) {
      state.airBubbles.push({
        x: player.x + player.width / 2,
        y: player.y + 14,
        size: 6,
        remainingSeconds: 1.8,
      });
      state.airBubbleSpawnSeconds = 0.24;
    }
  } else {
    state.airBubbles = [];
    state.airBubbleSpawnSeconds = 0;
  }
  const standingHeight =
    player.size === "small" ? PLAYER_SMALL_HEIGHT : PLAYER_LARGE_HEIGHT;
  const nextHeight = canCrouch ? PLAYER_CROUCHING_HEIGHT : standingHeight;

  if (nextHeight !== player.height) {
    player.y += player.height - nextHeight;
    player.height = nextHeight;
  }
  player.crouched = canCrouch;
  if (state.knockbackSeconds === 0) {
    if (direction !== 0) {
      const groundSpeed = player.crouched ? CROUCH_SPEED : MOVE_SPEED;
      const shootingRunMultiplier =
        controls.shoot && !player.crouched ? SHOOTING_RUN_MULTIPLIER : 1;
      const targetVelocity =
        direction *
        groundSpeed *
        shootingRunMultiplier *
        speedScale *
        (1 - submersion * 0.5);
      if (level.palette === "mountains") {
        const acceleration = 1100 * delta;
        player.velocityX += Math.max(
          -acceleration,
          Math.min(acceleration, targetVelocity - player.velocityX),
        );
      } else {
        player.velocityX = targetVelocity;
      }
    } else if (level.palette === "mountains") {
      player.velocityX *= Math.max(0, 1 - 2 * delta);
      if (Math.abs(player.velocityX) < 8) player.velocityX = 0;
    } else if (submersion > 0) {
      player.velocityX *= Math.max(0, 1 - 8 * submersion * delta);
    } else {
      player.velocityX = 0;
    }
  }
  if (direction !== 0) player.facing = direction < 0 ? -1 : 1;

  const boss = state.enemies.find((enemy) => enemy.kind === "boss");
  const jumpStarted = controls.jump && !state.jumpHeld;
  const cloudLevel = level.bounceClouds.length > 0;
  if (jumpStarted && !player.crouched) {
    if (cloudLevel && !isSwimming) {
      if (state.cloudBounceWindowSeconds > 0) {
        player.velocityY = -JUMP_SPEED * 1.38;
        player.grounded = false;
        state.cloudBounceWindowSeconds = 0;
        state.jumpBufferSeconds = 0;
      } else if (player.grounded) {
        player.velocityY = -JUMP_SPEED;
        player.grounded = false;
        player.jumpsUsed += 1;
      } else {
        state.jumpBufferSeconds = 0.22;
      }
    } else if (isSwimming || player.jumpsUsed < 2) {
      player.velocityY = -(isSwimming ? SWIM_STROKE_SPEED : JUMP_SPEED);
      player.grounded = false;
      player.jumpsUsed += 1;
      if (level.palette === "mountains") {
        state.mountainJumpDirection =
          direction < 0 ? -1 : direction > 0 ? 1 : 0;
      }
    }
  }
  state.jumpHeld = controls.jump;

  const previousBottom = player.y + player.height;
  let nextX = Math.min(
    Math.max(player.x + player.velocityX * delta, 0),
    level.worldWidth - player.width,
  );
  for (const obstacle of level.solidObstacles) {
    const overlapsY =
      player.y < obstacle.y + obstacle.height &&
      player.y + player.height > obstacle.y;
    const overlapsX =
      nextX < obstacle.x + obstacle.width && nextX + player.width > obstacle.x;
    if (!overlapsX || !overlapsY) continue;
    const movementDirection = Math.sign(nextX - player.x);
    if (movementDirection > 0) {
      nextX = obstacle.x - player.width;
      player.velocityX = 0;
    }
    if (movementDirection < 0) {
      nextX = obstacle.x + obstacle.width;
      player.velocityX = 0;
    }
  }
  if (boss && state.bossArenaCameraX !== null) {
    nextX = Math.max(
      state.bossArenaCameraX,
      Math.min(nextX, state.bossArenaCameraX + VIEW_WIDTH - player.width),
    );
  }
  player.x = nextX;
  player.velocityY +=
    (GRAVITY * (1 - submersion) + WATER_GRAVITY * submersion) * delta;
  player.y += player.velocityY * delta;
  player.grounded = false;

  if (
    player.velocityY < 0 &&
    level.jumpCeilingY !== null &&
    previousBottom - player.height >= level.jumpCeilingY &&
    player.y <= level.jumpCeilingY
  ) {
    player.y = level.jumpCeilingY;
    player.velocityY = 0;
  }

  if (player.velocityY >= 0) {
    const landedOnCloud = [
      ...level.bounceClouds.filter(
        (cloud) => cloud.id !== state.disruptedCloudId,
      ),
      ...state.stormClouds,
    ].find((cloud) => {
      const overlapsX =
        player.x < cloud.x + cloud.width && player.x + player.width > cloud.x;
      return (
        overlapsX &&
        previousBottom <= cloud.y &&
        player.y + player.height >= cloud.y
      );
    });
    if (landedOnCloud) {
      player.y = landedOnCloud.y - player.height;
      player.velocityY =
        state.jumpBufferSeconds > 0 ? -JUMP_SPEED * 1.38 : -590;
      player.grounded = false;
      player.jumpsUsed = 0;
      state.jumpBufferSeconds = 0;
      state.cloudBounceWindowSeconds = 0.24;
      state.brickRowHitY = null;
    }
    const intactBricks = level.bricks.filter(
      (brick) =>
        brick.x + brick.width <= flagX &&
        !state.brokenBricks.includes(brick.id),
    );
    let landedOnHardSurface = false;
    for (const platform of landedOnCloud
      ? []
      : [
          ...level.platforms,
          ...level.solidObstacles,
          ...state.movingPlatforms,
          ...intactBricks,
        ]) {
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
        state.brickRowHitY = null;
        landedOnHardSurface = true;
        break;
      }
    }
    if (
      landedOnHardSurface &&
      !wasGroundedBeforeMovement &&
      level.palette === "mountains"
    ) {
      player.velocityX =
        state.mountainJumpDirection * MOUNTAIN_LANDING_SLIDE_SPEED;
    }
  }

  if (player.velocityY < 0) {
    for (const obstacle of level.solidObstacles) {
      const overlapsX =
        player.x < obstacle.x + obstacle.width &&
        player.x + player.width > obstacle.x;
      const crossesBottom =
        previousBottom - player.height >= obstacle.y + obstacle.height &&
        player.y <= obstacle.y + obstacle.height;
      if (overlapsX && crossesBottom) {
        player.y = obstacle.y + obstacle.height;
        player.velocityY = 0;
        break;
      }
    }
  }

  const previousTop = previousBottom - player.height;
  const overlappingBrick = level.bricks.find(
    (brick: Brick) =>
      brick.x + brick.width <= flagX &&
      !state.brokenBricks.includes(brick.id) &&
      player.x < brick.x + brick.width &&
      player.x + player.width > brick.x &&
      player.x + player.width / 2 > brick.x &&
      player.x + player.width / 2 < brick.x + brick.width &&
      previousTop >= brick.y + brick.height &&
      player.y < brick.y + brick.height &&
      player.velocityY < 0,
  );
  if (overlappingBrick) {
    if (player.size !== "small") {
      if (
        state.brickRowHitY === null ||
        state.brickRowHitY === overlappingBrick.y
      ) {
        breakBrick(state, overlappingBrick);
        state.brickRowHitY = overlappingBrick.y;
      } else {
        state.brickBumps += 1;
        player.y = overlappingBrick.y + overlappingBrick.height;
        player.velocityY = 0;
      }
    } else {
      state.brickBumps += 1;
      player.y = overlappingBrick.y + overlappingBrick.height;
      player.velocityY = 0;
    }
  }

  for (const pickup of level.growthPickups) {
    if (
      state.collectedGrowth.includes(pickup.id) ||
      player.x + player.width <= pickup.x - 6 ||
      player.x >= pickup.x + 42 ||
      player.y + player.height <= pickup.y - 4 ||
      player.y >= pickup.y + 40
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
      player.x + player.width <= flower.x ||
      player.x >= flower.x + 34 ||
      player.y + player.height <= flower.y ||
      player.y >= flower.y + 34
    )
      continue;
    state.collectedFlowers.push(flower.id);
    if (player.size === "small") {
      const feet = player.y + player.height;
      player.size = "large";
      player.height = PLAYER_LARGE_HEIGHT;
      player.y = feet - player.height;
    } else {
      player.size = "fire";
    }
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

  if (!state.inSecretRoom && player.y > level.groundY + 115) {
    losePlayerLife(state);
    return;
  }

  if (updateEnemies(state, worldDelta, previousBottom)) return;

  const secretPipe = state.secretPipeId
    ? level.pipes.find((pipe) => pipe.id === state.secretPipeId)
    : undefined;
  const secretPipeFlower =
    secretPipe?.kind === "flower"
      ? state.enemies.find((enemy) => enemy.id === `${secretPipe.id}-flower`)
      : undefined;
  if (
    controls.crouch &&
    !state.secretRoomUsed &&
    player.grounded &&
    level.secretRoom &&
    secretPipe &&
    Math.abs(player.y + player.height - secretPipe.y) < 2 &&
    player.x + player.width > secretPipe.x &&
    player.x < secretPipe.x + secretPipe.width &&
    (secretPipe.kind !== "flower" || !secretPipeFlower?.visible)
  ) {
    startSecretRoom(state, level.secretRoom);
    return;
  }

  state.enemyProjectiles = state.enemyProjectiles.filter((projectile) => {
    const halfWidth =
      projectile.kind === "stalactite" || projectile.kind === "cannonball"
        ? 10
        : PROJECTILE_HALF_WIDTH;
    const halfHeight =
      projectile.kind === "stalactite"
        ? 20
        : projectile.kind === "cannonball"
          ? 10
          : PROJECTILE_HALF_HEIGHT;
    const previousProjectileBottom = projectile.y + halfHeight;
    projectile.x += projectile.velocityX * worldDelta;
    projectile.velocityY +=
      (projectile.kind === "stalactite"
        ? GRAVITY
        : projectile.kind === "bubble"
          ? -40
          : projectile.kind === "electric" ||
              projectile.kind === "cannonball" ||
              (projectile.kind === "fire" && projectile.velocityY === 0)
            ? 0
            : PROJECTILE_GRAVITY * 0.55) * delta;
    projectile.y += projectile.velocityY * delta;
    if (projectile.kind === "stalactite") {
      const platform = [
        ...level.platforms,
        ...level.solidObstacles,
        ...state.movingPlatforms,
      ].find(
        (surface) =>
          surface.y > 0 &&
          projectile.x >= surface.x &&
          projectile.x <= surface.x + surface.width &&
          previousProjectileBottom <= surface.y &&
          projectile.y + halfHeight >= surface.y,
      );
      if (platform) {
        const impactY = platform.y;
        for (let shard = 0; shard < 3; shard += 1) {
          state.particles.push({
            x: projectile.x + (shard - 1) * 7,
            y: impactY - 5,
            velocityX: (shard - 1) * 70,
            velocityY: -100 - shard * 18,
            remainingSeconds: 0.2,
          });
        }
        return false;
      }
    }
    if (
      projectile.kind === "bubble" &&
      level.palette === "water" &&
      level.waterSurfaceY !== null &&
      projectile.y - PROJECTILE_HALF_HEIGHT <= level.waterSurfaceY
    ) {
      return false;
    }
    const stompedCannonball =
      projectile.kind === "cannonball" &&
      player.velocityY > 0 &&
      previousBottom <= projectile.y - halfHeight + 8 &&
      player.x + player.width > projectile.x - halfWidth &&
      player.x < projectile.x + halfWidth &&
      player.y + player.height >= projectile.y - halfHeight;
    if (stompedCannonball) {
      player.velocityY = -JUMP_SPEED * 0.55;
      player.grounded = false;
      player.jumpsUsed = 1;
      state.stompProtectionSeconds = 0.22;
      return false;
    }
    const hitPlayer =
      projectile.x + halfWidth > player.x &&
      projectile.x - halfWidth < player.x + player.width &&
      projectile.y + halfHeight > player.y &&
      projectile.y - halfHeight < player.y + player.height;
    if (hitPlayer) {
      damagePlayer(state, projectile.x);
      return false;
    }
    return (
      projectile.x >= state.cameraX - 100 &&
      projectile.x <= state.cameraX + VIEW_WIDTH + 100 &&
      projectile.y < level.groundY + 160 &&
      projectile.y > (projectile.kind === "stalactite" ? -80 : 0)
    );
  });
  if (state.ending !== "none" || state.campaign.status !== "playing") return;

  state.fireCooldown = Math.max(0, state.fireCooldown - delta);
  if (controls.shoot && player.size === "fire" && state.fireCooldown === 0) {
    state.projectiles.push({
      x: player.x + (player.facing === 1 ? player.width : 0),
      y: player.y + player.height * 0.55,
      velocityX: player.facing * PROJECTILE_SPEED * speedScale,
      velocityY: PROJECTILE_LAUNCH_DOWN_SPEED,
    });
    state.shotsFired += 1;
    state.fireCooldown = FIRE_INTERVAL / speedScale;
  }

  for (const projectile of state.projectiles) {
    const previousBottom = projectile.y + PROJECTILE_HALF_HEIGHT;
    projectile.x += projectile.velocityX * delta;
    projectile.velocityY += PROJECTILE_GRAVITY * delta;
    projectile.y += projectile.velocityY * delta;

    const hitEnemy = state.enemies.find(
      (enemy) =>
        enemy.visible &&
        projectile.x + PROJECTILE_HALF_WIDTH > enemy.x &&
        projectile.x - PROJECTILE_HALF_WIDTH < enemy.x + enemy.width &&
        projectile.y + PROJECTILE_HALF_HEIGHT > enemy.y &&
        projectile.y - PROJECTILE_HALF_HEIGHT < enemy.y + enemy.height,
    );
    if (hitEnemy) {
      damageEnemy(state, hitEnemy, projectile.velocityX < 0 ? -1 : 1);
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
  const goal = levelGoalLayout(level, state.campaign.levelIndex);
  if (player.x + player.width >= goal.flagX) {
    if (!state.enemies.some((enemy) => enemy.kind === "boss")) {
      state.campaign.remainingSeconds = Math.ceil(
        state.campaign.remainingSeconds,
      );
      beginLevelEnding(state);
    }
  }
  state.cameraX =
    boss !== undefined && boss.health > 0 && state.bossArenaCameraX !== null
      ? state.bossArenaCameraX
      : Math.min(
          Math.max(player.x - VIEW_WIDTH * 0.36, 0),
          level.worldWidth - VIEW_WIDTH,
        );
  state.cameraY = 0;
}

export { LEVELS };
