import { expect, test } from "vitest";
import {
  FIRE_INTERVAL,
  GROUND_Y,
  GRAVITY,
  JUMP_SPEED,
  MAX_JUMP_HEIGHT,
  MOVE_SPEED,
  PLATFORMS,
  PROJECTILE_BOUNCE,
  PROJECTILE_GRAVITY,
  PROJECTILE_LAUNCH_DOWN_SPEED,
  PROJECTILE_MIN_BOUNCE_SPEED,
  SCORE_VALUES,
  TIME_BONUS_SECONDS_PER_SECOND,
  WORLD_WIDTH,
  createGameState,
  losePlayerLife,
  pauseGame,
  restartGame,
  resumeGame,
  startHarderEncore,
  stepGame,
} from "../../client/games/ilsur-platformer/game.js";
import {
  LEVELS,
  NORMAL_LEVEL_SECONDS,
} from "../../client/games/ilsur-platformer/campaign.js";
import type { GameControls } from "../../client/games/ilsur-platformer/input.js";

const neutral: GameControls = {
  left: false,
  right: false,
  jump: false,
  crouch: false,
  shoot: false,
};

test("moves in both directions, limits the world edges, and follows the player", () => {
  const state = createGameState();
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(93);
  expect(state.player.facing).toBe(1);

  stepGame(state, { ...neutral, left: true }, 0.05);
  expect(state.player.x).toBe(80);
  expect(state.player.facing).toBe(-1);

  state.player.x = 0;
  stepGame(state, { ...neutral, left: true }, 0.05);
  expect(state.player.x).toBe(0);
  state.player.x = WORLD_WIDTH - 120;
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(WORLD_WIDTH - 107);
  expect(state.cameraX).toBeGreaterThan(0);

  state.player.x = 80;
  stepGame(state, neutral, -1);
  expect(state.player.x).toBe(80);
  expect(state.cameraX).toBe(0);
});

test("crouches, moves slower, preserves the feet, and stands back up", () => {
  const state = createGameState();
  const feet = state.player.y + state.player.height;
  stepGame(state, { ...neutral, crouch: true, right: true }, 0.05);
  expect(state.player.crouched).toBe(true);
  expect(state.player.x).toBe(87.5);
  expect(state.player.height).toBeLessThan(72);
  expect(state.player.y + state.player.height).toBe(feet);

  stepGame(state, neutral, 0.05);
  expect(state.player.crouched).toBe(false);
  expect(state.player.height).toBe(56);
  expect(state.player.y + state.player.height).toBe(feet);
});

test("jumps once per press, lands on platforms, and ignores jump while crouching", () => {
  const state = createGameState();
  stepGame(state, { ...neutral, jump: true }, 1 / 60);
  expect(state.player.grounded).toBe(false);
  expect(state.player.velocityY).toBeLessThan(0);
  const firstJumpY = state.player.y;
  stepGame(state, { ...neutral, jump: true }, 1 / 60);
  expect(state.player.y).toBeLessThan(firstJumpY);

  for (let index = 0; index < 40; index += 1) stepGame(state, neutral, 0.05);
  expect(state.player.grounded).toBe(true);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);

  stepGame(state, { ...neutral, crouch: true }, 0);
  stepGame(state, { ...neutral, crouch: true, jump: true }, 0.016);
  expect(state.player.grounded).toBe(true);
  expect(state.player.crouched).toBe(true);
  expect(state.player.velocityY).toBe(0);
});

test("allows one extra jump in midair and resets jump count after landing", () => {
  const state = createGameState();
  stepGame(state, { ...neutral, jump: true }, 0.016);
  expect(state.player.jumpsUsed).toBe(1);

  stepGame(state, neutral, 0.016);
  stepGame(state, { ...neutral, jump: true }, 0.016);
  expect(state.player.jumpsUsed).toBe(2);
  const secondJumpVelocity = state.player.velocityY;
  expect(secondJumpVelocity).toBeLessThan(0);

  stepGame(state, neutral, 0.016);
  stepGame(state, { ...neutral, jump: true }, 0.016);
  expect(state.player.jumpsUsed).toBe(2);
  expect(state.player.velocityY).toBeCloseTo(
    secondJumpVelocity + 2 * GRAVITY * 0.016,
  );

  for (let index = 0; index < 40; index += 1) stepGame(state, neutral, 0.05);
  expect(state.player.grounded).toBe(true);
  expect(state.player.jumpsUsed).toBe(0);
});

test("lands on a raised platform and falls past a platform without horizontal overlap", () => {
  const raised = createGameState();
  const platform = LEVELS[0]!.platforms.find(
    (item) => item.x === 5100 && item.y < GROUND_Y,
  )!;
  raised.player.x = platform.x + 20;
  raised.player.y = platform.y - 80;
  raised.player.grounded = false;
  raised.player.velocityY = 500;
  stepGame(raised, neutral, 0.05);
  expect(raised.player.grounded).toBe(true);
  expect(raised.player.y + raised.player.height).toBe(platform.y);

  const miss = createGameState();
  miss.player.x = platform.x + platform.width + 100;
  miss.player.y = platform.y - 160;
  miss.player.grounded = false;
  miss.player.velocityY = 500;
  stepGame(miss, neutral, 0.05);
  expect(miss.player.grounded).toBe(false);
  expect(miss.player.y).toBeGreaterThan(platform.y - 160);
});

test("route pits require a jump but fit within the double-jump range", () => {
  const fallDistance = 115;
  const noInputFallDistance =
    MOVE_SPEED * Math.sqrt((2 * fallDistance) / GRAVITY) + 42;
  const doubleJumpDistance =
    MOVE_SPEED * ((2 * JUMP_SPEED * 1.7) / GRAVITY) + 42;

  for (const level of LEVELS.slice(0, 4)) {
    expect(level.pits.length).toBeGreaterThanOrEqual(6);
    for (const pit of level.pits) {
      expect(pit.width).toBeGreaterThan(noInputFallDistance);
      expect(
        level.bricks.some(
          (brick) =>
            brick.x < pit.x + pit.width && brick.x + brick.width > pit.x,
        ),
      ).toBe(false);
      expect(
        level.enemies.some(
          (enemy) =>
            enemy.x + enemy.width + enemy.patrolDistance / 2 > pit.x &&
            enemy.x - enemy.patrolDistance / 2 < pit.x + pit.width,
        ),
      ).toBe(false);
      if (pit.width < 430) {
        expect(pit.width).toBeLessThan(doubleJumpDistance);
      } else {
        expect(pit.width).toBeGreaterThan(doubleJumpDistance);
        expect(level.movingPlatforms.some((boat) => boat.fromX === pit.x)).toBe(
          true,
        );
      }
    }
  }
  for (const level of LEVELS) {
    for (const pit of level.pits) {
      expect(
        level.bricks.some(
          (brick) =>
            brick.x < pit.x + pit.width && brick.x + brick.width > pit.x,
        ),
      ).toBe(false);
    }
  }
  expect(MAX_JUMP_HEIGHT).toBeGreaterThan(100);
});

test("a timed double jump clears a narrow dungeon pit without losing a life", () => {
  const state = createGameState();
  const level = LEVELS[1]!;
  const pit = level.pits[1]!;
  state.campaign.levelIndex = 1;
  state.movingPlatforms = level.movingPlatforms.map((platform) => ({
    ...platform,
    direction: platform.x === platform.fromX ? 1 : -1,
  }));
  state.enemies = [];
  state.player.x = pit.x - 55;

  for (
    let frame = 0;
    frame < 140 &&
    (state.player.x < pit.x + pit.width || !state.player.grounded);
    frame += 1
  ) {
    const jump = frame < 5 || (frame >= 15 && frame < 20);
    stepGame(state, { ...neutral, right: true, jump }, 1 / 60);
  }

  expect(state.player.x).toBeGreaterThanOrEqual(pit.x + pit.width);
  expect(state.campaign.lives).toBe(3);
  expect(state.player.grounded).toBe(true);
});

test("falling into a normal pit costs a life and returns to the checkpoint", () => {
  const state = createGameState();
  state.player.x = LEVELS[0]!.pits[0]!.x - state.player.width - 2;

  for (let index = 0; index < 80 && state.campaign.lives === 3; index += 1) {
    stepGame(state, { ...neutral, right: true }, 0.05);
  }

  expect(state.campaign.lives).toBe(2);
  expect(state.player.x).toBe(80);
  expect(state.player.grounded).toBe(true);
});

test("pit falls shrink the player and restore powerups beyond the checkpoint", () => {
  const state = createGameState();
  const level = LEVELS[4]!;
  state.campaign.levelIndex = 4;
  state.campaign.checkpointIndex = 2;
  state.campaign.remainingSeconds = 123;
  state.player.size = "fire";
  state.player.height = 88;
  state.collectedGrowth = [
    level.growthPickups[0]!.id,
    level.growthPickups.at(-1)!.id,
  ];
  state.collectedFlowers = [level.fireFlowerPickups[0]!.id];

  losePlayerLife(state);

  expect(state.campaign.lives).toBe(2);
  expect(state.campaign.remainingSeconds).toBe(123);
  expect(state.player.size).toBe("small");
  expect(state.player.x).toBe(level.checkpoints[2]!.spawnX);
  expect(state.collectedGrowth).toEqual([level.growthPickups[0]!.id]);
  expect(state.collectedFlowers).toEqual([]);
  const enemy = state.enemies[0]!;
  enemy.x = state.player.x + 10;
  enemy.y = level.groundY - enemy.height;
  stepGame(state, neutral, 0.01);
  expect(state.campaign.lives).toBe(2);
});

test("secret pit drops into a bonus tunnel, awards points, and returns to the route", () => {
  const state = createGameState();
  const room = LEVELS[0]!.secretRoom!;
  state.player.x = room.entryX - state.player.width - 2;

  for (let index = 0; index < 80 && state.score === 0; index += 1) {
    stepGame(state, { ...neutral, right: true }, 0.05);
  }

  expect(state.score).toBe(room.points);
  expect(state.inSecretRoom).toBe(true);
  expect(state.campaign.lives).toBe(3);
  expect(state.cameraY).toBeGreaterThan(0);

  for (let index = 0; index < 80 && state.inSecretRoom; index += 1) {
    stepGame(state, { ...neutral, right: true }, 0.05);
  }
  expect(state.inSecretRoom).toBe(false);
  expect(state.player.x).toBeGreaterThanOrEqual(room.exitX);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);
});

test("small characters cannot break bricks; a growth pickup enables breaking", () => {
  const state = createGameState();
  const level = LEVELS[0]!;
  const brick = level.bricks[0]!;
  state.player.x = brick.x;
  state.player.y = brick.y + brick.height + 1;
  state.player.grounded = false;
  stepGame(state, { ...neutral, jump: true }, 0.05);
  expect(state.player.size).toBe("small");
  expect(state.brokenBricks).toEqual([]);
  expect(state.score).toBe(0);

  const grown = createGameState();
  const pickup = level.growthPickups[0]!;
  grown.player.x = pickup.x;
  stepGame(grown, neutral, 0.01);
  expect(grown.player.size).toBe("large");
  expect(grown.score).toBe(0);
  grown.player.x = brick.x;
  grown.player.y = brick.y + brick.height + 1;
  grown.player.height = 88;
  grown.player.grounded = false;
  grown.jumpHeld = false;
  stepGame(grown, { ...neutral, jump: true }, 0.05);
  expect(grown.brokenBricks).toContain(brick.id);
  expect(grown.score).toBe(0);
  expect(grown.coinPickups).toHaveLength(1);
});

test("a large player can collect a later growth pickup without changing size", () => {
  const state = createGameState();
  state.campaign.levelIndex = 1;
  const pickup = LEVELS[1]!.growthPickups[0]!;
  state.player.size = "large";
  state.player.height = 88;
  state.player.y = LEVELS[1]!.groundY - state.player.height;
  state.player.x = pickup.x;

  stepGame(state, neutral, 0.01);

  expect(state.player.size).toBe("large");
  expect(state.player.height).toBe(88);
  expect(state.score).toBe(0);
});

test("a mushroom makes the player large and a fire flower enables shooting", () => {
  const state = createGameState();
  stepGame(state, { ...neutral, shoot: true }, 0.01);
  expect(state.shotsFired).toBe(0);

  const mushroom = LEVELS[0]!.growthPickups[0]!;
  state.player.x = mushroom.x;
  stepGame(state, neutral, 0.01);
  expect(state.player.size).toBe("large");

  const flower = LEVELS[0]!.fireFlowerPickups[0]!;
  state.player.x = flower.x;
  stepGame(state, neutral, 0.01);
  expect(state.player.size).toBe("fire");
  stepGame(state, { ...neutral, shoot: true }, 0.01);
  expect(state.shotsFired).toBe(1);
});

test("damage downgrades fire to large and large to small; small damage costs a life", () => {
  const hit = (size: "small" | "large" | "fire") => {
    const state = createGameState();
    const enemy = state.enemies[0]!;
    state.player.size = size;
    state.player.height = size === "small" ? 56 : 88;
    state.player.y = GROUND_Y - state.player.height;
    state.player.grounded = true;
    enemy.x = state.player.x + 10;
    enemy.y = GROUND_Y - 42;
    state.campaign.remainingSeconds = 123;
    stepGame(state, neutral, 0.01);
    return state;
  };

  const fireHit = hit("fire");
  expect(fireHit.player.size).toBe("large");
  expect(fireHit.campaign.lives).toBe(3);
  const largeHit = hit("large");
  expect(largeHit.player.size).toBe("small");
  expect(largeHit.campaign.lives).toBe(3);
  const smallHit = hit("small");
  expect(smallHit.player.size).toBe("small");
  expect(smallHit.campaign.lives).toBe(2);
  expect(smallHit.campaign.remainingSeconds).toBeCloseTo(123 - 0.01);

  const cooldownHit = createGameState();
  const cooldownEnemy = cooldownHit.enemies[0]!;
  cooldownHit.player.size = "large";
  cooldownHit.player.height = 88;
  cooldownHit.player.y = GROUND_Y - 88;
  cooldownEnemy.x = cooldownHit.player.x + 10;
  cooldownEnemy.y = GROUND_Y - cooldownEnemy.height;
  stepGame(cooldownHit, neutral, 0.01);
  stepGame(cooldownHit, neutral, 0.01);
  expect(cooldownHit.campaign.lives).toBe(3);
});

test("a walker reverses when it reaches the far end of its patrol", () => {
  const state = createGameState();
  const enemy = state.enemies[0]!;
  enemy.x = enemy.homeX + enemy.patrolDistance / 2 + 1;
  enemy.direction = 1;

  stepGame(state, neutral, 0.01);

  expect(enemy.direction).toBe(-1);
});

test("stomping removes a walker and damages the boss without taking a hit", () => {
  const walkerState = createGameState();
  const walker = walkerState.enemies[0]!;
  walkerState.player.x = walker.x;
  walkerState.player.y = walker.y - walkerState.player.height - 1;
  walkerState.player.grounded = false;
  walkerState.player.velocityY = 100;
  stepGame(walkerState, neutral, 0.05);
  expect(walkerState.enemies).not.toContain(walker);
  expect(walkerState.campaign.lives).toBe(3);
  expect(walkerState.player.velocityY).toBeLessThan(0);

  const bossState = createGameState();
  bossState.campaign.levelIndex = 4;
  bossState.enemies = LEVELS[4]!.enemies.map((enemy) => ({
    ...enemy,
    homeX: enemy.x,
    direction: -1 as const,
  }));
  const boss = bossState.enemies[0]!;
  bossState.player.x = boss.x;
  bossState.player.y = boss.y - bossState.player.height - 1;
  bossState.player.grounded = false;
  bossState.player.velocityY = 100;
  stepGame(bossState, neutral, 0.05);
  expect(boss.health).toBe(5);
  expect(bossState.campaign.lives).toBe(3);
});

test("ignores defeated bosses, blocks entry into a living boss, and ends after a fatal hit", () => {
  const defeated = createGameState();
  defeated.campaign.levelIndex = 4;
  defeated.enemies = LEVELS[4]!.enemies.map((enemy) => ({
    ...enemy,
    health: 0,
    homeX: enemy.x,
    direction: -1 as const,
  }));
  stepGame(defeated, neutral, 0.01);
  expect(defeated.enemies).toHaveLength(1);

  const blocked = createGameState();
  blocked.campaign.levelIndex = 4;
  blocked.enemies = LEVELS[4]!.enemies.map((enemy) => ({
    ...enemy,
    homeX: enemy.x,
    direction: -1 as const,
  }));
  const boss = blocked.enemies[0]!;
  blocked.player.size = "fire";
  blocked.player.height = 88;
  blocked.player.y = GROUND_Y - 88;
  blocked.player.x = boss.x - blocked.player.width - 1;
  stepGame(blocked, { ...neutral, right: true }, 0.05);
  expect(blocked.player.x).toBe(boss.homeX - blocked.player.width);

  const fatal = createGameState();
  fatal.campaign.lives = 1;
  const enemy = fatal.enemies[0]!;
  enemy.x = fatal.player.x + 10;
  enemy.y = GROUND_Y - enemy.height;
  stepGame(fatal, neutral, 0.01);
  expect(fatal.campaign.status).toBe("game-over");
});

test("smashing a brick reveals separate coins without awarding points", () => {
  const level = LEVELS[0]!;
  for (const hasCoins of [false, true]) {
    const state = createGameState();
    const brick = level.bricks.find((item) => item.coins > 0 === hasCoins)!;
    state.player.size = "large";
    state.player.height = 88;
    state.player.x = brick.x;
    state.player.y = brick.y + brick.height + 1;
    state.player.grounded = false;

    stepGame(state, { ...neutral, jump: true }, 0.05);

    expect(state.brokenBricks).toContain(brick.id);
    expect(state.score).toBe(0);
    expect(state.coinPickups).toHaveLength(brick.coins);
    expect(state.particles).toHaveLength(4);
    const particleX = state.particles[0]!.x;
    stepGame(state, neutral, 0.05);
    expect(state.particles[0]!.x).not.toBe(particleX);
    expect(state.particles[0]!.remainingSeconds).toBeLessThan(0.7);
  }
});

test("collecting a revealed coin awards points once", () => {
  const state = createGameState();
  const brick = LEVELS[0]!.bricks.find((item) => item.coins > 0)!;
  state.player.size = "large";
  state.player.height = 88;
  state.player.x = brick.x;
  state.player.y = brick.y + brick.height + 1;
  state.player.grounded = false;
  stepGame(state, { ...neutral, jump: true }, 0.05);

  const coin = state.coinPickups[0]!;
  state.player.x = coin.x;
  state.player.y = coin.y;
  stepGame(state, neutral, 0);

  expect(state.score).toBe(SCORE_VALUES.coin);
  expect(state.coinPickups).toEqual([]);
  stepGame(state, neutral, 0);
  expect(state.score).toBe(SCORE_VALUES.coin);
});

test("enemy points are awarded only when an enemy is defeated", () => {
  const state = createGameState();
  const enemy = state.enemies[0]!;
  enemy.health = 2;
  enemy.x = 500;
  state.projectiles = [
    { x: enemy.x + 10, y: enemy.y + 10, velocityX: 0, velocityY: 0 },
  ];

  stepGame(state, neutral, 0);
  expect(enemy.health).toBe(1);
  expect(state.score).toBe(0);

  state.projectiles = [
    { x: enemy.x + 10, y: enemy.y + 10, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(state.enemies).not.toContain(enemy);
  expect(state.score).toBe(SCORE_VALUES.enemy);
  expect(state.enemyDefeats).toBe(1);
});

test("level completion animates the remaining seconds into points", () => {
  const state = createGameState();
  state.enemies = [];
  state.player.x = LEVELS[0]!.exitX;
  state.campaign.remainingSeconds = 12.2;

  stepGame(state, neutral, 0);

  expect(state.timeBonusActive).toBe(true);
  expect(state.score).toBe(0);
  expect(state.campaign.levelIndex).toBe(0);
  expect(state.campaign.remainingSeconds).toBe(13);

  const playerX = state.player.x;
  stepGame(
    state,
    { ...neutral, right: true, jump: true },
    1 / TIME_BONUS_SECONDS_PER_SECOND,
  );

  expect(state.score).toBe(SCORE_VALUES.remainingSecond);
  expect(state.timeBonusPoints).toBe(SCORE_VALUES.remainingSecond);
  expect(state.campaign.remainingSeconds).toBe(12);
  expect(state.player.x).toBe(playerX);

  stepGame(state, neutral, 12 / TIME_BONUS_SECONDS_PER_SECOND);

  expect(state.timeBonusActive).toBe(false);
  expect(state.score).toBe(13 * SCORE_VALUES.remainingSecond);
  expect(state.timeBonusPoints).toBe(13 * SCORE_VALUES.remainingSecond);
  expect(state.campaign.levelIndex).toBe(1);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
});

test("pausing a time bonus pauses the countdown and score animation", () => {
  const state = createGameState();
  state.campaign.status = "paused";
  state.timeBonusActive = true;
  state.campaign.remainingSeconds = 4;

  stepGame(state, neutral, 1);

  expect(state.campaign.remainingSeconds).toBe(4);
  expect(state.score).toBe(0);
});

test("time bonus ignores invalid and nonpositive frame durations", () => {
  const state = createGameState();
  state.timeBonusActive = true;
  state.campaign.remainingSeconds = 4;

  stepGame(state, neutral, 0);
  stepGame(state, neutral, Number.NaN);

  expect(state.campaign.remainingSeconds).toBe(4);
  expect(state.score).toBe(0);
});

test("moving boats travel back and forth and carry a player standing on them", () => {
  const state = createGameState();
  const boat = state.movingPlatforms[0]!;
  state.player.x = boat.x + 20;
  state.player.y = boat.y - state.player.height;
  state.player.grounded = true;
  const startX = state.player.x;

  stepGame(state, neutral, 0.05);

  expect(boat.x).toBeGreaterThan(boat.fromX);
  expect(state.player.x).toBeGreaterThan(startX);
});

test("player form survives chapter transitions while chapter pickups reset", () => {
  const state = createGameState();
  state.player.size = "fire";
  state.player.height = 88;
  state.player.y = LEVELS[0]!.groundY - 88;
  state.score = 700;
  state.collectedGrowth.push(LEVELS[0]!.growthPickups[0]!.id);
  state.campaign.remainingSeconds = 0;
  state.player.x = LEVELS[0]!.exitX;

  stepGame(state, neutral, 0);

  expect(state.campaign.levelIndex).toBe(1);
  expect(state.player.size).toBe("fire");
  expect(state.player.height).toBe(88);
  expect(state.score).toBe(700);
  expect(state.collectedGrowth).toEqual([]);
  expect(state.enemies).toHaveLength(LEVELS[1]!.enemies.length);
});

test("boss arena cannot finish before the boss is defeated", () => {
  const state = createGameState();
  state.campaign.levelIndex = 4;
  state.enemies = LEVELS[4]!.enemies.map((enemy) => ({
    ...enemy,
    homeX: enemy.x,
    direction: -1 as const,
  }));
  const boss = state.enemies[0]!;
  state.player.size = "fire";
  state.player.height = 88;
  state.player.x = boss.x - 120;
  state.player.y = GROUND_Y - 88;
  state.player.grounded = true;
  state.projectiles.push({
    x: boss.x + 10,
    y: boss.y + 20,
    velocityX: 0,
    velocityY: 0,
  });
  state.player.x = LEVELS[4]!.exitX;
  stepGame(state, neutral, 0);
  expect(state.campaign.status).toBe("playing");

  state.player.x = boss.x - 120;
  for (let hit = 0; hit < 6; hit += 1) {
    state.projectiles.push({
      x: boss.x + 10,
      y: boss.y + 20,
      velocityX: 0,
      velocityY: 0,
    });
    stepGame(state, neutral, 0.001);
  }
  expect(state.enemies.some((enemy) => enemy.kind === "boss")).toBe(false);
  state.campaign.remainingSeconds = 0;
  state.player.x = LEVELS[4]!.exitX;
  stepGame(state, neutral, 0);
  expect(state.campaign.status).toBe("complete");
});

test("falling always costs a life, drops the player to small, and keeps time", () => {
  const state = createGameState();
  state.player.size = "fire";
  state.player.height = 88;
  state.player.y = LEVELS[0]!.groundY + 116;
  state.player.grounded = false;
  state.campaign.remainingSeconds = 117;

  stepGame(state, neutral, 0.01);

  expect(state.campaign.lives).toBe(2);
  expect(state.player.size).toBe("small");
  expect(state.player.height).toBe(56);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);
  expect(state.campaign.remainingSeconds).toBeCloseTo(117 - 0.01);
});

test("fires in the facing direction on a repeat interval and removes offscreen shots", () => {
  const state = createGameState();
  stepGame(state, { ...neutral, shoot: true }, 0);
  expect(state.shotsFired).toBe(0);
  state.player.size = "fire";
  state.player.height = 88;
  stepGame(state, { ...neutral, shoot: true }, 0);
  expect(state.shotsFired).toBe(1);
  expect(state.projectiles[0]?.velocityX).toBeGreaterThan(0);
  expect(state.projectiles[0]?.velocityY).toBe(PROJECTILE_LAUNCH_DOWN_SPEED);
  stepGame(state, { ...neutral, shoot: true }, FIRE_INTERVAL / 2);
  expect(state.shotsFired).toBe(1);
  for (let index = 0; index < 4; index += 1) {
    stepGame(state, { ...neutral, shoot: true }, FIRE_INTERVAL);
  }
  expect(state.shotsFired).toBe(2);

  state.player.facing = -1;
  state.fireCooldown = 0;
  stepGame(state, { ...neutral, shoot: true }, 0);
  expect(state.projectiles.at(-1)?.velocityX).toBeLessThan(0);

  state.projectiles.push(
    { x: -1, y: 20, velocityX: -1, velocityY: 0 },
    { x: WORLD_WIDTH + 1, y: 20, velocityX: 1, velocityY: 0 },
  );
  stepGame(state, neutral, 0);
  expect(state.projectiles.every((projectile) => projectile.x >= 0)).toBe(true);
  expect(
    state.projectiles.every((projectile) => projectile.x <= WORLD_WIDTH),
  ).toBe(true);
});

test("fireballs curve downward and bounce from the first platform they reach", () => {
  const state = createGameState();
  const incomingVelocity = 2200;
  state.projectiles.push({
    x: 300,
    y: 370,
    velocityX: 200,
    velocityY: incomingVelocity,
  });

  stepGame(state, neutral, 0.05);

  const projectile = state.projectiles[0]!;
  const impactVelocity = incomingVelocity + PROJECTILE_GRAVITY * 0.05;
  expect(projectile.x).toBe(310);
  expect(projectile.velocityX).toBe(200);
  expect(projectile.velocityY).toBeCloseTo(-impactVelocity * PROJECTILE_BOUNCE);
  expect(projectile.y).toBe(PLATFORMS[1]!.y - 4);
  expect(state.projectileBounces).toBe(1);
});

test("fireballs do not bounce when a pit leaves no platform under them", () => {
  const state = createGameState();
  state.projectiles.push({
    x: LEVELS[0]!.pits[0]!.x + LEVELS[0]!.pits[0]!.width / 2,
    y: GROUND_Y - 8,
    velocityX: 0,
    velocityY: 300,
  });

  stepGame(state, neutral, 0.05);

  expect(state.projectileBounces).toBe(0);
  expect(state.projectiles[0]!.velocityY).toBeGreaterThan(0);
});

test("overlapping platform seams select one fireball landing", () => {
  const state = createGameState();
  const ground = LEVELS[0]!.platforms[0]!;
  LEVELS[0]!.platforms.push({ ...ground });
  state.projectiles.push({
    x: 100,
    y: GROUND_Y - 10,
    velocityX: 0,
    velocityY: 100,
  });

  stepGame(state, neutral, 0.05);

  LEVELS[0]!.platforms.pop();
  expect(state.projectileBounces).toBe(1);
  expect(state.projectiles[0]!.y).toBe(GROUND_Y - 4);
});

test("keeps a small bounce so fireballs continue along a visible wave", () => {
  const state = createGameState();
  state.projectiles.push({
    x: 300,
    y: GROUND_Y - 10,
    velocityX: 200,
    velocityY: 100,
  });

  stepGame(state, neutral, 0.05);

  expect(state.projectiles[0]?.velocityY).toBe(-PROJECTILE_MIN_BOUNCE_SPEED);
  expect(state.projectileBounces).toBe(1);
});

test("timer expiry respawns at the active checkpoint with fresh time", () => {
  const state = createGameState();
  state.player.x = 4160;
  stepGame(state, neutral, 0);
  expect(state.campaign.checkpointIndex).toBe(1);
  state.player.y = 120;
  state.player.height = 42;
  state.player.crouched = true;
  state.projectiles.push({ x: 300, y: 300, velocityX: 1, velocityY: 1 });
  state.fireCooldown = 1;

  stepGame(state, neutral, NORMAL_LEVEL_SECONDS + 1);

  expect(state.campaign.lives).toBe(2);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(state.campaign.status).toBe("playing");
  expect(state.player.x).toBe(4160);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);
  expect(state.player.height).toBe(56);
  expect(state.player.grounded).toBe(true);
  expect(state.projectiles).toEqual([]);
  expect(state.fireCooldown).toBe(0);
});

test("timer expiry with the final life enters game over without advancing physics", () => {
  const state = createGameState();
  state.campaign.lives = 1;
  state.player.x = 400;

  stepGame(state, { ...neutral, right: true }, NORMAL_LEVEL_SECONDS + 1);

  expect(state.campaign.status).toBe("game-over");
  expect(state.campaign.lives).toBe(0);
  expect(state.player.x).toBe(400);
});

test("losing a life respawns at the checkpoint and the last loss ends the game", () => {
  const state = createGameState();
  state.player.x = 4160;
  stepGame(state, neutral, 0);
  state.player.x = 4300;
  expect(losePlayerLife(state)).toBe(true);
  expect(state.campaign.lives).toBe(2);
  expect(state.player.x).toBe(4160);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);

  state.campaign.lives = 1;
  expect(losePlayerLife(state)).toBe(true);
  expect(state.campaign.lives).toBe(0);
  expect(state.campaign.status).toBe("game-over");
  expect(losePlayerLife(state)).toBe(false);
});

test("exits move through all levels and complete the final arena", () => {
  const state = createGameState();
  for (let index = 1; index < LEVELS.length; index += 1) {
    const previousLevel = LEVELS[index - 1]!;
    state.campaign.remainingSeconds = 0;
    state.player.x = previousLevel.exitX;
    stepGame(state, neutral, 0);
    expect(state.campaign.levelIndex).toBe(index);
    expect(state.player.x).toBe(80);
    expect(state.campaign.checkpointIndex).toBe(0);
    expect(state.campaign.remainingSeconds).toBe(
      LEVELS[index]!.durationSeconds,
    );
  }

  state.enemies = [];
  state.campaign.remainingSeconds = 0;
  state.player.x = LEVELS.at(-1)!.exitX;
  stepGame(state, neutral, 0);
  expect(state.campaign.status).toBe("complete");
  expect(state.campaign.levelIndex).toBe(LEVELS.length - 1);
});

test("level two keeps the player on the ground after its transition", () => {
  const state = createGameState();
  state.campaign.levelIndex = 1;
  const level = LEVELS[1]!;
  state.player.y = level.groundY - state.player.height;
  state.player.grounded = true;

  stepGame(state, neutral, 1 / 60);

  expect(level.platforms[0]?.y).toBe(level.groundY);
  expect(state.player.grounded).toBe(true);
  expect(state.player.y + state.player.height).toBe(level.groundY);
});

test("starting an encore raises difficulty only after campaign completion", () => {
  const state = createGameState();
  expect(startHarderEncore(state)).toBe(false);
  state.campaign.levelIndex = LEVELS.length - 1;
  state.campaign.status = "complete";

  expect(startHarderEncore(state)).toBe(true);
  expect(state.campaign.status).toBe("playing");
  expect(state.campaign.levelIndex).toBe(0);
  expect(state.campaign.encoreLevel).toBe(1);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 20);
  expect(state.player.x).toBe(80);
  expect(startHarderEncore(state)).toBe(false);

  const maximumEncore = createGameState(15);
  maximumEncore.campaign.levelIndex = LEVELS.length - 1;
  maximumEncore.campaign.status = "complete";
  expect(startHarderEncore(maximumEncore)).toBe(false);
  expect(maximumEncore.campaign.status).toBe("complete");
});

test("a retry after game over keeps the current encore difficulty", () => {
  const state = createGameState(1);
  state.campaign.status = "game-over";
  state.player.x = 500;

  restartGame(state);

  expect(state.campaign.status).toBe("playing");
  expect(state.campaign.encoreLevel).toBe(1);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 20);
  expect(state.player.x).toBe(80);
});

test("pause stops time and movement; resume and restart restore campaign play", () => {
  const state = createGameState();
  expect(pauseGame(state)).toBe(true);
  stepGame(state, { ...neutral, right: true }, 10);
  expect(state.player.x).toBe(80);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(resumeGame(state)).toBe(true);
  stepGame(state, { ...neutral, right: true }, 1);
  expect(state.player.x).toBeGreaterThan(80);
  expect(state.campaign.remainingSeconds).toBeLessThan(NORMAL_LEVEL_SECONDS);
  state.campaign.lives = 1;
  restartGame(state);
  expect(state.player.x).toBe(80);
  expect(state.campaign.lives).toBe(3);
  expect(state.campaign.status).toBe("playing");
});
