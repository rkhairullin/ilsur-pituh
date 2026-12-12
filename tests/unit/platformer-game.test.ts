import { expect, test, vi } from "vitest";
import {
  FIRE_INTERVAL,
  FLAGPOLE_HEIGHT,
  GROUND_Y,
  GRAVITY,
  JUMP_SPEED,
  MAX_JUMP_HEIGHT,
  MOVE_SPEED,
  BOSS_VULNERABLE_SECONDS,
  BOSS_AIR_MINION_ATTACK_SECONDS,
  PLATFORMS,
  PROJECTILE_BOUNCE,
  PROJECTILE_GRAVITY,
  PROJECTILE_LAUNCH_DOWN_SPEED,
  PROJECTILE_MIN_BOUNCE_SPEED,
  SCORE_VALUES,
  TIME_BONUS_SECONDS_PER_SECOND,
  VIEW_WIDTH,
  WORLD_WIDTH,
  chooseSecretPipe,
  createGameState,
  flagBonusForHeight,
  getSubmersion,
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
  BOSS_ARENA_SECONDS,
  createLevel,
  levelGoalLayout,
} from "../../client/games/ilsur-platformer/campaign.js";
import type { Enemy } from "../../client/games/ilsur-platformer/game.js";
import type { GameControls } from "../../client/games/ilsur-platformer/input.js";
import { touchSpeedScale } from "../../client/games/ilsur-platformer/input.js";

const neutral: GameControls = {
  left: false,
  right: false,
  jump: false,
  crouch: false,
  shoot: false,
};
const SKY_LEVEL_INDEX = 4;
const FINAL_LEVEL_INDEX = LEVELS.length - 1;

test("creates moving platforms from level definitions", () => {
  const level = LEVELS[0]!;
  const originalPlatforms = [...level.movingPlatforms];
  level.movingPlatforms.push({
    id: "test-boat",
    x: 300,
    fromX: 300,
    toX: 380,
    y: 428,
    width: 90,
    speed: 76,
  });

  try {
    const state = createGameState();
    expect(state.movingPlatforms.at(-1)).toEqual({
      ...level.movingPlatforms.at(-1)!,
      direction: 1,
    });
  } finally {
    level.movingPlatforms.splice(
      0,
      level.movingPlatforms.length,
      ...originalPlatforms,
    );
  }
});

test("creates a game state at a selected boss checkpoint", () => {
  const level = LEVELS[1]!;
  const checkpointIndex = level.checkpoints.length - 1;
  const state = createGameState(0, { levelIndex: 1, checkpointIndex });
  expect(state.campaign.levelIndex).toBe(1);
  expect(state.campaign.checkpointIndex).toBe(checkpointIndex);
  expect(state.campaign.remainingSeconds).toBe(level.durationSeconds);
  expect(state.player.x).toBe(level.checkpoints[checkpointIndex]!.spawnX);
  expect(state.enemies.find((enemy) => enemy.kind === "boss")?.bossType).toBe(
    "dungeon",
  );
});

test("uses seven minutes for regular levels and nine for boss arenas", () => {
  expect(NORMAL_LEVEL_SECONDS).toBe(420);
  expect(BOSS_ARENA_SECONDS).toBe(540);
  expect(
    LEVELS.filter((level) => !level.bossArena).every(
      (level) => level.durationSeconds === NORMAL_LEVEL_SECONDS,
    ),
  ).toBe(true);
  expect(
    LEVELS.filter((level) => level.bossArena).every(
      (level) => level.durationSeconds === BOSS_ARENA_SECONDS,
    ),
  ).toBe(true);
});

test("encore speeds up the world while preserving player movement and timer pace", () => {
  const normal = createGameState(0);
  const encore = createGameState(1);
  const normalEnemy = normal.enemies.find((enemy) => enemy.speed > 0)!;
  const encoreEnemy = encore.enemies.find(
    (enemy) => enemy.id === normalEnemy.id,
  )!;
  const normalEnemyStart = normalEnemy.x;
  const encoreEnemyStart = encoreEnemy.x;
  const controls = { ...neutral, right: true };

  stepGame(normal, controls, 0.05, 0.8);
  stepGame(encore, controls, 0.05, 0.8);

  expect(encore.worldTime).toBeCloseTo(normal.worldTime * 1.1);
  expect(encoreEnemy.x - encoreEnemyStart).toBeCloseTo(
    (normalEnemy.x - normalEnemyStart) * 1.1,
  );
  expect(encore.player.x).toBe(normal.player.x);
  expect(encore.elapsedSeconds).toBe(normal.elapsedSeconds);
  expect(NORMAL_LEVEL_SECONDS - normal.campaign.remainingSeconds).toBeCloseTo(
    NORMAL_LEVEL_SECONDS - 20 - encore.campaign.remainingSeconds,
  );
});

test("holding shoot while running speeds up every hero size", () => {
  const touchSpeed = touchSpeedScale(true);

  for (const size of ["small", "large", "fire"] as const) {
    const state = createGameState();
    state.player.size = size;

    stepGame(state, { ...neutral, right: true }, 0.05, touchSpeed);
    const walkingSpeed = state.player.velocityX;
    stepGame(state, { ...neutral, right: true, shoot: true }, 0.05, touchSpeed);

    expect(state.player.velocityX, size).toBeCloseTo(walkingSpeed * 1.35);
    if (size !== "fire") expect(state.projectiles).toHaveLength(0);

    stepGame(state, { ...neutral, left: true, shoot: true }, 0.05, touchSpeed);
    expect(state.player.velocityX, size).toBeLessThan(0);
  }
});

function finishDeathAnimation(state: ReturnType<typeof createGameState>) {
  for (let frame = 0; frame < 30 && state.ending !== "none"; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
}

function finishLevelAnimation(state: ReturnType<typeof createGameState>) {
  const startingLevel = state.campaign.levelIndex;
  for (
    let frame = 0;
    frame < 80 && state.campaign.levelIndex === startingLevel;
    frame += 1
  ) {
    stepGame(state, neutral, 0.05);
  }
}

test("swimming slows movement, adds drag, softens falls, and allows repeat strokes", () => {
  const state = createGameState();
  const water = LEVELS[2]!;
  state.campaign.levelIndex = 2;
  state.enemies = [];
  state.player.x = 1500;
  state.player.y = 300;
  state.player.grounded = false;
  state.player.velocityY = 0;
  expect(getSubmersion(state.player, water)).toBe(1);

  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(1506.5);
  stepGame(state, neutral, 0.05);
  expect(state.player.velocityX).toBeLessThan(130);

  state.player.velocityY = 0;
  state.player.y = 300;
  for (let frame = 0; frame < 10; frame += 1) stepGame(state, neutral, 0.05);
  expect(state.player.y).toBeLessThan(390);

  stepGame(state, { ...neutral, jump: true }, 0.05);
  expect(state.player.velocityY).toBeLessThan(-350);
  const firstStrokeY = state.player.y;
  stepGame(state, neutral, 0.05);
  stepGame(state, { ...neutral, jump: true }, 0.05);
  expect(state.player.jumpsUsed).toBe(2);
  expect(state.player.y).toBeLessThan(firstStrokeY);

  const crouching = createGameState();
  crouching.campaign.levelIndex = 2;
  stepGame(crouching, { ...neutral, crouch: true, right: true }, 0.05);
  expect(crouching.player.x).toBe(83.75);
});

test("submersion fades at the surface and aquatic walls stop horizontal movement", () => {
  const water = LEVELS[2]!;
  const player = { ...createGameState().player, y: 154 };
  expect(getSubmersion(player, water)).toBe(0);
  player.y = 126;
  expect(getSubmersion(player, water)).toBe(0);
  player.y = 182;
  expect(getSubmersion(player, water)).toBe(0.5);
  player.y = 210;
  expect(getSubmersion(player, water)).toBe(1);
  expect(getSubmersion(player, LEVELS[0]!)).toBe(0);

  const state = createGameState();
  state.campaign.levelIndex = 2;
  state.enemies = [];
  state.player.x = 1400;
  state.player.y = 330;
  state.player.grounded = false;
  state.player.velocityY = 0;
  stepGame(state, { ...neutral, right: true }, 0.05);
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(1408);

  const leftward = createGameState();
  leftward.campaign.levelIndex = 2;
  leftward.enemies = [];
  leftward.player.x = 1510;
  leftward.player.y = 330;
  leftward.player.grounded = false;
  stepGame(leftward, { ...neutral, left: true }, 0.05);
  expect(leftward.player.x).toBe(1504);

  const upward = createGameState();
  upward.campaign.levelIndex = 2;
  upward.enemies = [];
  upward.player.x = 1460;
  upward.player.y = 500;
  upward.player.grounded = false;
  upward.player.velocityY = -1200;
  stepGame(upward, neutral, 0.05);
  expect(upward.player.y).toBe(450);
  expect(upward.player.velocityY).toBe(0);

  const surface = createGameState();
  surface.campaign.levelIndex = 2;
  surface.enemies = [];
  surface.player.x = 6000;
  surface.player.y = 80;
  surface.player.grounded = false;
  stepGame(surface, { ...neutral, right: true }, 0.05);
  expect(surface.player.x).toBe(6013);
});

test("a single dungeon jump matches the normal jump height", () => {
  const peakY = (levelIndex: number) => {
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    state.enemies = [];
    let highestPoint = state.player.y;
    stepGame(state, { ...neutral, jump: true }, 0.05);
    for (let frame = 0; frame < 20; frame += 1) {
      stepGame(state, neutral, 0.05);
      highestPoint = Math.min(highestPoint, state.player.y);
    }
    return highestPoint;
  };

  expect(peakY(1)).toBe(peakY(0));
});

test("mountain jumps slide on landing and keep momentum through a turn", () => {
  const level = LEVELS[3]!;
  const platform = level.platforms.find(
    (item) => item.x === 6500 && item.y < level.groundY,
  )!;
  const landAfterJump = (direction: -1 | 0 | 1) => {
    const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
    state.enemies = [];
    state.secretPipeId = null;
    state.player.x = platform.x + 10;
    state.player.y = platform.y - state.player.height;
    state.player.grounded = true;
    stepGame(
      state,
      {
        ...neutral,
        jump: true,
        left: direction < 0,
        right: direction > 0,
      },
      0.05,
    );
    stepGame(state, neutral, 0.05);
    for (let frame = 0; frame < 60 && !state.player.grounded; frame += 1) {
      stepGame(state, neutral, 0.05);
    }
    return state;
  };

  const verticalJump = landAfterJump(0);
  expect(verticalJump.player.grounded).toBe(true);
  expect(verticalJump.player.velocityX).toBe(0);
  const landingX = verticalJump.player.x;
  for (let frame = 0; frame < 10; frame += 1)
    stepGame(verticalJump, neutral, 0.05);
  expect(verticalJump.player.x).toBe(landingX);

  const leftJump = landAfterJump(-1);
  expect(leftJump.player.velocityX).toBe(-120);

  const rightJump = landAfterJump(1);
  expect(rightJump.player.velocityX).toBe(120);
  const rightLandingX = rightJump.player.x;
  for (let frame = 0; frame < 10; frame += 1)
    stepGame(rightJump, neutral, 0.05);
  expect(rightJump.player.x - rightLandingX).toBeGreaterThan(35);
  expect(rightJump.player.x - rightLandingX).toBeLessThan(60);

  const turning = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  turning.enemies = [];
  turning.player.grounded = true;
  for (let frame = 0; frame < 6; frame += 1)
    stepGame(turning, { ...neutral, right: true }, 0.05);
  const beforeTurnX = turning.player.x;
  stepGame(turning, { ...neutral, left: true }, 0.05);
  expect(turning.player.velocityX).toBeGreaterThan(0);
  expect(turning.player.x).toBeGreaterThan(beforeTurnX);
  for (let frame = 0; frame < 20 && turning.player.velocityX >= 0; frame += 1)
    stepGame(turning, { ...neutral, left: true }, 0.05);
  expect(turning.player.velocityX).toBeLessThan(0);
});

test("the dungeon boss can be stomped without jumping into the ceiling", () => {
  const level = LEVELS[1]!;
  const boss = level.enemies.find((enemy) => enemy.kind === "boss")!;
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  state.player.x = boss.x - 100;
  state.player.y = level.groundY - state.player.height;
  state.player.grounded = true;
  state.bossIntroSeconds = 0;
  state.enemies.find((enemy) => enemy.kind === "boss")!.introPlayed = true;
  const startY = state.player.y;

  stepGame(state, { ...neutral, jump: true }, 0.016);

  expect(state.player.y).toBeLessThan(startY);
  expect(state.player.velocityY).toBeCloseTo(-JUMP_SPEED + GRAVITY * 0.016);
});

function runtimeEnemy(
  enemy: (typeof LEVELS)[number]["enemies"][number],
): Enemy {
  return {
    ...enemy,
    direction: -1,
    homeX: enemy.x,
    homeY: enemy.y,
    age: 0,
    velocityY: 0,
    grounded: true,
    attackCooldown: enemy.kind === "boss" ? 1.2 : 1.5,
    windupSeconds: 0,
    vulnerableSeconds: 0,
    damagedDuringRecovery: false,
    flashSeconds: 0,
    visible: true,
    maxHealth: enemy.health,
    bossAttackCount: 0,
    bossAttackMode: "none",
    attackTargetX: enemy.x,
    attackTargetY: enemy.y,
    attackStartX: enemy.x,
    slamImpactSeconds: 0,
    specialAttackSeconds: 0,
    attackHit: false,
    introPlayed: true,
  };
}

test("moves in both directions, limits the world edges, and follows the player", () => {
  const state = createGameState();
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "boss");
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(93);
  expect(state.player.facing).toBe(1);

  stepGame(state, { ...neutral, left: true }, 0.05);
  expect(state.player.x).toBe(80);
  expect(state.player.facing).toBe(-1);

  state.player.x = 0;
  stepGame(state, { ...neutral, left: true }, 0.05);
  expect(state.player.x).toBe(0);
  const goal = levelGoalLayout(LEVELS[0]!, 0);
  state.player.x = goal.flagX - state.player.width - 120;
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(goal.flagX - state.player.width - 107);
  expect(state.cameraX).toBeGreaterThan(0);

  state.player.x = 80;
  stepGame(state, neutral, -1);
  expect(state.player.x).toBe(80);
  expect(state.cameraX).toBe(0);
});

test("mountain ground preserves momentum after releasing movement", () => {
  const mountains = createGameState();
  mountains.campaign.levelIndex = 3;
  mountains.enemies = [];
  mountains.player.x = 500;
  mountains.player.y = LEVELS[3]!.groundY - mountains.player.height;
  mountains.player.grounded = true;
  stepGame(mountains, { ...neutral, right: true }, 0.05);
  const releaseX = mountains.player.x;

  stepGame(mountains, neutral, 0.05);

  expect(mountains.player.velocityX).toBeGreaterThan(0);
  expect(mountains.player.velocityX).toBeLessThan(MOVE_SPEED);
  expect(mountains.player.x).toBeGreaterThan(releaseX);
  for (let frame = 0; frame < 12; frame += 1)
    stepGame(mountains, neutral, 0.05);
  expect(mountains.player.velocityX).toBeGreaterThan(0);
  expect(mountains.player.velocityX).toBeLessThan(20);

  const meadow = createGameState();
  meadow.enemies = [];
  meadow.player.velocityX = MOVE_SPEED;
  meadow.player.grounded = true;
  const meadowX = meadow.player.x;
  stepGame(meadow, neutral, 0.05);
  expect(meadow.player.velocityX).toBe(0);
  expect(meadow.player.x).toBe(meadowX);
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

test("the dungeon ceiling stops an upward jump at the stalactite line", () => {
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  state.enemies = [];
  const ceilingY = LEVELS[1]!.jumpCeilingY!;
  expect(ceilingY).toBe(80);
  state.player.y = ceilingY + 1;
  state.player.grounded = false;
  state.player.velocityY = -JUMP_SPEED;

  stepGame(state, neutral, 0.05);

  expect(state.player.y).toBe(ceilingY);
  expect(state.player.velocityY).toBeGreaterThanOrEqual(0);
  expect(state.player.grounded).toBe(false);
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
  miss.brokenBricks = LEVELS[0]!.bricks.map((brick) => brick.id);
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
    MOVE_SPEED *
      touchSpeedScale(true) *
      Math.sqrt((2 * fallDistance) / GRAVITY) +
    42;
  const doubleJumpDistance =
    MOVE_SPEED * ((2 * JUMP_SPEED * 1.7) / GRAVITY) + 42;
  const touchDoubleJumpDistance =
    MOVE_SPEED *
      touchSpeedScale(true) *
      1.35 *
      ((2 * JUMP_SPEED * 1.5) / GRAVITY) +
    42;

  for (const level of LEVELS) {
    expect(level.pits.length).toBeGreaterThanOrEqual(
      level.palette === "sky" || level.palette === "water" ? 5 : 6,
    );
    for (const pit of level.pits) {
      expect(pit.width).toBeGreaterThan(noInputFallDistance);
      expect(
        level.bricks.some(
          (brick) =>
            brick.x < pit.x + pit.width && brick.x + brick.width > pit.x,
        ),
      ).toBe(false);
      const enemyCrossesPit = level.enemies.some(
        (enemy) =>
          enemy.kind !== "snowball" &&
          enemy.kind !== "bat" &&
          enemy.x + enemy.width + enemy.patrolDistance / 2 > pit.x &&
          enemy.x - enemy.patrolDistance / 2 < pit.x + pit.width,
      );
      if (level.palette !== "water" && level.palette !== "sky") {
        expect(enemyCrossesPit).toBe(false);
      }
      if (level.palette === "sky") {
        expect(pit.width).toBeLessThanOrEqual(615);
        expect(pit.width).toBeGreaterThan(128);
        continue;
      }
      const pitBoats = level.movingPlatforms
        .filter(
          (boat) => boat.x >= pit.x && boat.x + boat.width <= pit.x + pit.width,
        )
        .sort((left, right) => left.x - right.x);
      if (pitBoats.length > 0) {
        expect(pit.width).toBeGreaterThan(128);
        expect(pit.width).toBeLessThanOrEqual(615);
        expect(pitBoats).toHaveLength(3);
        const maximumTouchReach =
          MOVE_SPEED *
            touchSpeedScale(true) *
            1.35 *
            ((2 * JUMP_SPEED * 1.5) / GRAVITY) +
          42;
        for (let index = 1; index < pitBoats.length; index += 1) {
          const gap =
            pitBoats[index]!.x -
            (pitBoats[index - 1]!.x + pitBoats[index - 1]!.width);
          expect(gap).toBeGreaterThan(0);
          expect(gap + 42).toBeLessThan(maximumTouchReach);
        }
        continue;
      }
      expect(pit.width).toBeLessThan(doubleJumpDistance);
      if (level.palette === "water") {
        expect(pit.width).toBeLessThanOrEqual(128);
      } else {
        expect(pit.width).toBeLessThanOrEqual(128);
        expect(pit.width).toBeLessThan(touchDoubleJumpDistance - 30);
      }
    }
    if (level.palette === "water") {
      expect(level.enemies.some((enemy) => enemy.kind === "fish")).toBe(true);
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

test("the player can land on each restored pit boat", () => {
  for (const [levelIndex, pitX] of [
    [0, 10100],
    [1, 7550],
    [3, 5850],
    [5, 10600],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    const boat = level.movingPlatforms.find((platform) => platform.x >= pitX)!;
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    state.player.x = boat.x + 24;
    state.player.y = boat.y - state.player.height - 20;
    state.player.grounded = false;
    state.player.velocityY = 500;

    stepGame(state, neutral, 0.05);

    expect(state.player.grounded, level.name).toBe(true);
    expect(state.player.y + state.player.height, level.name).toBe(boat.y);
  }
});

test("the restored pit boats move independently without closing their gaps", () => {
  for (const [levelIndex, pitX] of [
    [0, 10100],
    [1, 7550],
    [3, 5850],
    [5, 10600],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    const pit = level.pits.find((item) => item.x === pitX)!;
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    state.enemies = [];
    const boats = state.movingPlatforms.filter((boat) =>
      boat.id.startsWith(`${level.palette}-pit-${pitX}-`),
    );
    expect(boats.map((boat) => boat.direction)).toEqual([1, -1, 1]);
    const initialXs = boats.map((boat) => boat.x);
    const minXs = [...initialXs];
    const maxXs = [...initialXs];
    let narrowestGap = Number.POSITIVE_INFINITY;

    for (let frame = 0; frame < 360; frame += 1) {
      stepGame(state, neutral, 1 / 30);
      boats.forEach((boat, index) => {
        minXs[index] = Math.min(minXs[index]!, boat.x);
        maxXs[index] = Math.max(maxXs[index]!, boat.x);
        expect(boat.x).toBeGreaterThanOrEqual(pit.x);
        expect(boat.x + boat.width).toBeLessThanOrEqual(pit.x + pit.width);
      });
      for (let index = 1; index < boats.length; index += 1) {
        const gap =
          boats[index]!.x - (boats[index - 1]!.x + boats[index - 1]!.width);
        narrowestGap = Math.min(narrowestGap, gap);
      }
    }

    expect(boats).toHaveLength(3);
    expect(maxXs.every((x, index) => x - minXs[index]! >= 30)).toBe(true);
    expect(narrowestGap).toBeGreaterThanOrEqual(30);
    expect(narrowestGap).toBeLessThanOrEqual(45);
  }
});

test("keyboard and touch movement can jump between the separated boats", () => {
  for (const [levelIndex, pitX] of [
    [0, 10100],
    [1, 7550],
    [3, 5850],
    [5, 10600],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    const boats = level.movingPlatforms
      .filter((platform) => platform.x >= pitX)
      .sort((left, right) => left.x - right.x);
    const surfaces = [
      { x: pitX - 180, y: level.groundY, width: 180 },
      ...boats,
      {
        x: pitX + level.pits.find((pit) => pit.x === pitX)!.width,
        y: level.groundY,
        width: 180,
      },
    ];

    for (const speedScale of [1, touchSpeedScale(true)]) {
      const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
      state.enemies = [];
      for (let index = 0; index < surfaces.length - 1; index += 1) {
        const from = surfaces[index]!;
        const to = surfaces[index + 1]!;
        state.player.x = from.x + from.width - state.player.width;
        state.player.y = from.y - state.player.height;
        state.player.velocityY = 0;
        state.player.grounded = true;
        stepGame(
          state,
          { ...neutral, right: true, jump: true },
          0.05,
          speedScale,
        );
        stepGame(state, { ...neutral, right: true }, 0.05, speedScale);
        for (let frame = 0; frame < 38 && !state.player.grounded; frame += 1) {
          stepGame(state, { ...neutral, right: true }, 0.05, speedScale);
        }

        expect(
          state.player.grounded,
          `${level.name}, input speed ${speedScale}`,
        ).toBe(true);
        expect(state.player.y + state.player.height).toBe(to.y);
        expect(state.player.x + state.player.width).toBeGreaterThan(to.x);
        expect(state.player.x).toBeLessThan(to.x + to.width);
      }
    }
  }
});

test("a timed double jump clears every pit at phone movement speed", () => {
  for (const [levelIndex, level] of LEVELS.entries()) {
    if (level.palette === "water" || level.palette === "sky") continue;
    for (const pit of level.pits) {
      if (
        level.movingPlatforms.some(
          (platform) =>
            platform.x >= pit.x &&
            platform.x + platform.width <= pit.x + pit.width,
        )
      )
        continue;
      const state = createGameState();
      state.campaign.levelIndex = levelIndex;
      state.enemies = [];
      state.brokenBricks = level.bricks.map(({ id }) => id);
      state.player.x = pit.x - state.player.width - 10;
      state.player.y = level.groundY - state.player.height;
      state.player.grounded = true;
      let secondJumpStarted = false;
      let crossedPit = false;

      for (let frame = 0; frame < 120; frame += 1) {
        const jump = frame === 0 || (!secondJumpStarted && frame >= 20);
        if (jump && frame > 0) secondJumpStarted = true;
        stepGame(
          state,
          { ...neutral, right: true, jump, shoot: true },
          1 / 60,
          touchSpeedScale(true),
        );

        crossedPit =
          state.player.x + state.player.width > pit.x + pit.width &&
          state.player.grounded;
        if (crossedPit) break;
      }

      expect(crossedPit, `${level.name}: pit at ${pit.x}`).toBe(true);
      expect(state.campaign.status).toBe("playing");
    }
  }
});

test("sky clouds bounce the player and a timely jump makes the bounce stronger", () => {
  const cloud = LEVELS[SKY_LEVEL_INDEX]!.bounceClouds[0]!;
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  state.enemies = [];
  state.player.x = cloud.x + 50;
  state.player.y = cloud.y - state.player.height - 1;
  state.player.velocityY = 80;
  state.player.grounded = false;

  stepGame(state, neutral, 0.05);

  expect(state.player.y).toBe(cloud.y - state.player.height);
  expect(state.player.velocityY).toBe(-590);
  expect(state.cloudBounceWindowSeconds).toBeCloseTo(0.24);

  stepGame(state, { ...neutral, jump: true }, 0.01);

  expect(state.player.velocityY).toBeLessThan(-JUMP_SPEED);
  expect(state.cloudBounceWindowSeconds).toBe(0);
});

test("sky players can start a normal jump from solid ground", () => {
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  state.enemies = [];
  state.player.y = LEVELS[SKY_LEVEL_INDEX]!.groundY - state.player.height;
  state.player.grounded = true;

  stepGame(state, { ...neutral, jump: true }, 0.01);

  expect(state.player.grounded).toBe(false);
  expect(state.player.velocityY).toBeLessThan(0);
  expect(state.player.jumpsUsed).toBe(1);
  expect(state.jumpBufferSeconds).toBe(0);
});

test("sky clouds accept buffered jump input and their gaps fit the boosted bounce", () => {
  const level = LEVELS[SKY_LEVEL_INDEX]!;
  const cloud = level.bounceClouds[0]!;
  const buffered = createGameState();
  buffered.campaign.levelIndex = SKY_LEVEL_INDEX;
  buffered.enemies = [];
  buffered.player.x = cloud.x + 50;
  buffered.player.y = cloud.y - buffered.player.height - 1;
  buffered.player.velocityY = 80;
  buffered.player.grounded = false;

  stepGame(buffered, { ...neutral, jump: true }, 0.05);

  expect(buffered.player.velocityY).toBe(-JUMP_SPEED * 1.38);
  expect(buffered.jumpBufferSeconds).toBe(0);

  const maxBoostedTravel =
    MOVE_SPEED * ((2 * JUMP_SPEED * 1.38) / GRAVITY) + buffered.player.width;
  const route = [...level.bounceClouds].sort((a, b) => a.x - b.x);
  const gaps = route.slice(1).map((next, index) => {
    const previous = route[index]!;
    return next.x - previous.x - previous.width;
  });
  expect(Math.max(...gaps)).toBeGreaterThan(100);
  expect(Math.max(...gaps)).toBeLessThan(maxBoostedTravel);
});

test("storm orbs fire level electric projectiles", () => {
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  const orb = runtimeEnemy(
    LEVELS[SKY_LEVEL_INDEX]!.enemies.find(
      (enemy) => enemy.kind === "storm-orb",
    )!,
  );
  orb.x = 600;
  orb.homeX = orb.x;
  orb.windupSeconds = 0.01;
  state.enemies = [orb];
  state.player.x = 80;

  stepGame(state, neutral, 0.02);

  expect(state.enemyProjectiles).toContainEqual(
    expect.objectContaining({ kind: "electric", velocityY: 0 }),
  );
});

test("sky boss lightning cannot remove the safe arena cloud", () => {
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  const arenaCloud = LEVELS[SKY_LEVEL_INDEX]!.bounceClouds.find(
    (cloud) => cloud.protectedDuringBossFight,
  )!;
  const boss = runtimeEnemy(
    LEVELS[SKY_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.bossAttackMode = "lightning";
  boss.specialAttackSeconds = 0.2;
  boss.attackTargetX = arenaCloud.x + 100;
  boss.attackHit = false;
  state.enemies = [boss];

  stepGame(state, neutral, 0.05);

  expect(state.disruptedCloudId).not.toBe(arenaCloud.id);
  expect(state.stormClouds).toHaveLength(1);
});

test("solid vertical obstacles block both sides and support landing and head hits", () => {
  const obstacle = LEVELS[0]!.solidObstacles[0]!;
  const rightState = createGameState();
  rightState.enemies = [];
  rightState.player.x = obstacle.x - rightState.player.width - 1;
  rightState.player.y = obstacle.y + 10;
  rightState.player.grounded = false;
  stepGame(rightState, { ...neutral, right: true }, 0.1);
  expect(rightState.player.x).toBe(obstacle.x - rightState.player.width);
  expect(rightState.player.velocityX).toBe(0);

  const leftState = createGameState();
  leftState.enemies = [];
  leftState.player.x = obstacle.x + obstacle.width + 1;
  leftState.player.y = obstacle.y + 10;
  leftState.player.grounded = false;
  stepGame(leftState, { ...neutral, left: true }, 0.1);
  expect(leftState.player.x).toBe(obstacle.x + obstacle.width);
  expect(leftState.player.velocityX).toBe(0);

  const landingState = createGameState();
  landingState.enemies = [];
  landingState.player.x = obstacle.x + 10;
  landingState.player.y = obstacle.y - landingState.player.height - 10;
  landingState.player.velocityY = 200;
  landingState.player.grounded = false;
  stepGame(landingState, neutral, 0.05);
  expect(landingState.player.y).toBe(obstacle.y - landingState.player.height);
  expect(landingState.player.grounded).toBe(true);

  const headHitState = createGameState();
  headHitState.enemies = [];
  headHitState.player.x = obstacle.x + 10;
  headHitState.player.y = obstacle.y + obstacle.height + 2;
  headHitState.player.velocityY = -200;
  headHitState.player.grounded = false;
  stepGame(headHitState, neutral, 0.05);
  expect(headHitState.player.y).toBe(obstacle.y + obstacle.height);
  expect(headHitState.player.velocityY).toBe(0);
});

test("a timed double jump clears a narrow dungeon pit without losing a life", () => {
  const state = createGameState();
  const level = LEVELS[1]!;
  const pit = level.pits[0]!;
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
  finishDeathAnimation(state);
  expect(state.player.x).toBe(80);
  expect(state.player.grounded).toBe(true);
});

test("losing a life resets size and powerups at the checkpoint", () => {
  const state = createGameState();
  const level = LEVELS[0]!;
  state.campaign.checkpointIndex = 1;
  state.campaign.remainingSeconds = 123;
  state.player.size = "fire";
  state.player.height = 88;
  state.collectedGrowth = [
    level.growthPickups[0]!.id,
    level.growthPickups.at(-1)!.id,
  ];
  state.collectedFlowers = [
    level.fireFlowerPickups[0]!.id,
    level.fireFlowerPickups.at(-1)!.id,
  ];

  losePlayerLife(state);

  expect(state.campaign.lives).toBe(2);
  expect(state.campaign.remainingSeconds).toBe(123);
  expect(state.ending).toBe("death");
  for (let frame = 0; frame < 30 && state.ending !== "none"; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
  expect(state.player.size).toBe("small");
  expect(state.player.height).toBe(56);
  expect(state.player.x).toBe(level.checkpoints[1]!.spawnX);
  expect(state.collectedGrowth).toEqual([]);
  expect(state.collectedFlowers).toEqual([]);
  const enemy = state.enemies[0]!;
  enemy.x = state.player.x + 10;
  enemy.y = level.groundY - enemy.height;
  stepGame(state, neutral, 0.01);
  expect(state.campaign.lives).toBe(2);

  const growthState = createGameState();
  growthState.campaign.checkpointIndex = 1;
  growthState.collectedGrowth = [level.growthPickups[0]!.id];
  losePlayerLife(growthState);
  for (let frame = 0; frame < 30 && growthState.ending !== "none"; frame += 1) {
    stepGame(growthState, neutral, 0.05);
  }
  expect(growthState.player.size).toBe("small");
  expect(growthState.player.height).toBe(56);
  expect(growthState.collectedGrowth).toEqual([]);
});

test.each([2, 4])(
  "respawns small at level %i checkpoints without instantly collecting a mushroom",
  (levelIndex) => {
    const state = createGameState();
    const level = LEVELS[levelIndex]!;
    const checkpointIndex = level.checkpoints.reduce(
      (closestIndex, checkpoint, index) =>
        Math.min(
          ...level.growthPickups.map((pickup) =>
            Math.abs(pickup.x - checkpoint.spawnX),
          ),
        ) <
        Math.min(
          ...level.growthPickups.map((pickup) =>
            Math.abs(pickup.x - level.checkpoints[closestIndex]!.spawnX),
          ),
        )
          ? index
          : closestIndex,
      0,
    );
    state.campaign.levelIndex = levelIndex;
    state.campaign.checkpointIndex = checkpointIndex;
    state.player.size = "fire";
    state.player.height = 88;
    state.enemies = [];

    losePlayerLife(state);
    finishDeathAnimation(state);

    expect(state.player.size).toBe("small");
    expect(state.player.x).toBe(level.checkpoints[checkpointIndex]!.spawnX);
    stepGame(state, neutral, 0.01);
    expect(state.player.size).toBe("small");
  },
);

test("respawning in the boss level restores the full-health boss", () => {
  const level = LEVELS[FINAL_LEVEL_INDEX]!;
  const bossDefinition = level.enemies.find((enemy) => enemy.kind === "boss")!;
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  state.enemies = level.enemies.map(runtimeEnemy);
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.health -= 2;
  boss.x += 300;

  state.player.x = level.pits[0]!.x;
  state.player.y = level.groundY + 116;
  state.player.grounded = false;
  stepGame(state, neutral, 0.016);
  expect(state.ending).toBe("death");
  finishDeathAnimation(state);

  const respawnedBoss = state.enemies.find((enemy) => enemy.kind === "boss");
  expect(respawnedBoss).toBeDefined();
  expect(respawnedBoss!.health).toBe(bossDefinition.health);
  expect(respawnedBoss!.x).toBe(bossDefinition.x);
  expect(respawnedBoss!.visible).toBe(false);
});

test("a final boss retry clears surviving helpers and summons a new one", () => {
  const level = LEVELS[FINAL_LEVEL_INDEX]!;
  const checkpointIndex = level.checkpoints.length - 1;
  const bossDefinition = level.enemies.find((enemy) => enemy.kind === "boss")!;
  const state = createGameState(0, {
    levelIndex: FINAL_LEVEL_INDEX,
    checkpointIndex,
  });
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.visible = true;
  boss.introPlayed = true;
  boss.health -= 2;
  state.bossArenaCameraX = boss.x - VIEW_WIDTH / 2;
  state.bossMinionSerial = 4;
  state.bossMinionSpawnSeconds = 0.3;
  const staleHelper = {
    ...runtimeEnemy(level.enemies.find((enemy) => enemy.kind !== "boss")!),
    id: "stale-final-helper",
    kind: "boss-ground-minion" as const,
    health: 2,
    maxHealth: 2,
  };
  state.enemies.push(staleHelper);
  state.defeatedEnemies.push({
    ...staleHelper,
    defeatTimeRemaining: 5,
    defeatVelocityX: 0,
    defeatVelocityY: 0,
  });

  state.player.x = level.pits[0]!.x;
  state.player.y = level.groundY + 116;
  state.player.grounded = false;
  stepGame(state, neutral, 0.016);
  expect(state.ending).toBe("death");
  finishDeathAnimation(state);

  let respawnedBoss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  expect(respawnedBoss.health).toBe(bossDefinition.health);
  expect(respawnedBoss.visible).toBe(false);
  expect(
    state.enemies.some(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ),
  ).toBe(false);
  expect(
    state.defeatedEnemies.some(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ),
  ).toBe(false);
  expect(state.bossMinionSerial).toBe(0);

  state.enemies = [respawnedBoss];
  state.player.x = level.checkpoints[checkpointIndex]!.spawnX;
  state.cameraX = level.checkpoints[checkpointIndex]!.x + 41;
  state.campaign.lives = 100;
  state.hurtCooldown = 100;
  stepGame(state, neutral, 0.01);
  expect(state.bossMinionSpawnSeconds).toBe(1.5);
  stepGame(state, neutral, 1.9);
  for (let frame = 0; frame < 32; frame += 1) stepGame(state, neutral, 0.05);

  respawnedBoss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  const newHelper = state.enemies.find(
    (enemy) =>
      enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
  );
  expect(respawnedBoss.introPlayed).toBe(true);
  expect(newHelper).toMatchObject({ id: "final-helper-1", health: 2 });
});

test("respawning in a chapter without a boss leaves its enemy list intact", () => {
  const originalEnemies = LEVELS[0]!.enemies;
  LEVELS[0]!.enemies = originalEnemies.filter((enemy) => enemy.kind !== "boss");
  try {
    const state = createGameState();
    state.player.x = 500;
    const startingEnemies = state.enemies.length;
    expect(losePlayerLife(state)).toBe(true);
    finishDeathAnimation(state);
    expect(state.enemies).toHaveLength(startingEnemies);
    expect(state.enemies.some((enemy) => enemy.kind === "boss")).toBe(false);
  } finally {
    LEVELS[0]!.enemies = originalEnemies;
  }
});

test("dying to a boss attack respawns the boss with all lives", () => {
  const level = LEVELS[4]!;
  const bossDefinition = level.enemies.find((enemy) => enemy.kind === "boss")!;
  const state = createGameState();
  state.campaign.levelIndex = 4;
  state.enemies = level.enemies.map(runtimeEnemy);
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.health -= 1;
  state.player.size = "small";
  state.enemyProjectiles = [
    {
      x: state.player.x + 10,
      y: state.player.y + 20,
      velocityX: 0,
      velocityY: 0,
      kind: "fire",
    },
  ];

  stepGame(state, neutral, 0.016);
  expect(state.ending).toBe("death");
  finishDeathAnimation(state);

  const respawnedBoss = state.enemies.find((enemy) => enemy.kind === "boss");
  expect(respawnedBoss).toBeDefined();
  expect(respawnedBoss!.health).toBe(bossDefinition.health);
});

test("a boss defeated before the player respawns is restored with full health", () => {
  const level = LEVELS[FINAL_LEVEL_INDEX]!;
  const bossDefinition = level.enemies.find((enemy) => enemy.kind === "boss")!;
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  state.enemies = level.enemies.map(runtimeEnemy);
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.health = 1;
  boss.vulnerableSeconds = 1;
  state.player.x = boss.x - state.player.width - 5;
  state.player.size = "large";
  state.player.height = 72;
  state.player.y = boss.y - state.player.height - 1;
  state.player.grounded = false;
  state.player.velocityY = 100;

  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.enemies.some((enemy) => enemy.kind === "boss")).toBe(false);
  losePlayerLife(state);
  finishDeathAnimation(state);

  const respawnedBoss = state.enemies.find((enemy) => enemy.kind === "boss");
  expect(respawnedBoss).toBeDefined();
  expect(respawnedBoss!.health).toBe(bossDefinition.health);
});

test("all five world levels have large secret rooms with many coins", () => {
  const worldLevels = LEVELS.slice(0, 5);
  expect(worldLevels.every((level) => level.secretRoom !== null)).toBe(true);
  for (const level of worldLevels) {
    expect(level.secretRoom!.width).toBeGreaterThanOrEqual(2800);
    expect(level.secretRoom!.coins.length).toBeGreaterThanOrEqual(56);
  }
});

test("a pit no longer drops the player into a secret room", () => {
  const state = createGameState();
  const level = LEVELS[2]!;
  const pit = level.pits.find((candidate) => candidate.x === 6000)!;
  state.campaign.levelIndex = 2;
  state.player.x = pit.x + pit.width / 2 - state.player.width / 2;
  state.player.y = level.groundY - state.player.height;
  state.player.grounded = true;

  for (let index = 0; index < 80 && state.campaign.lives === 3; index += 1) {
    stepGame(state, neutral, 0.05);
  }

  expect(state.campaign.lives).toBe(2);
  expect(state.inSecretRoom).toBe(false);
  expect(state.score).toBe(0);
  expect(state.cameraY).toBe(0);
  finishDeathAnimation(state);
  expect(state.player.x).toBe(
    level.checkpoints[state.campaign.checkpointIndex]!.spawnX,
  );
});

test("small characters cannot break bricks; a growth pickup enables breaking", () => {
  const state = createGameState();
  state.enemies = [];
  const level = LEVELS[0]!;
  const brick = level.bricks[0]!;
  state.player.x = brick.x;
  state.player.y = brick.y + brick.height + 1;
  state.player.grounded = false;
  stepGame(state, { ...neutral, jump: true }, 0.05);
  expect(state.player.size).toBe("small");
  expect(state.brokenBricks).toEqual([]);
  expect(state.brickBumps).toBe(1);
  expect(state.score).toBe(0);

  const grown = createGameState();
  grown.enemies = [];
  const pickup = level.growthPickups[0]!;
  grown.player.x = pickup.x;
  stepGame(grown, neutral, 0.01);
  expect(grown.player.size).toBe("large");
  expect(grown.score).toBe(0);
  grown.player.x = brick.x;
  grown.player.y = brick.y + brick.height + 1;
  grown.player.height = 88;
  grown.player.grounded = false;
  const jumpStartY = grown.player.y;
  grown.jumpHeld = false;
  stepGame(grown, { ...neutral, jump: true }, 0.05);
  expect(grown.brokenBricks).toContain(brick.id);
  expect(grown.brickBumps).toBe(0);
  expect(grown.player.velocityY).toBeLessThan(0);
  expect(grown.player.y).toBeLessThan(jumpStartY);
  expect(grown.score).toBe(0);
  expect(
    grown.coinPickups.filter((coin) => coin.id.startsWith(`${brick.id}-coin`)),
  ).toHaveLength(brick.coins);
});

test("ignores a stale brick that overlaps the final run to the castle", () => {
  const state = createGameState();
  state.enemies = [];
  state.player.size = "large";
  state.player.height = 88;
  const levelIndex = state.campaign.levelIndex;
  const level = LEVELS[levelIndex]!;
  const goal = levelGoalLayout(level, levelIndex);
  const brick = {
    id: "stale-finish-brick",
    x: goal.flagX - 30,
    y: 250,
    width: 64,
    height: 32,
    coins: 1,
  };
  const originalLength = level.bricks.length;
  level.bricks.push(brick);

  try {
    state.player.x = goal.flagX - state.player.width - 2;
    state.player.y = brick.y + brick.height + 1;
    state.player.velocityY = -200;
    state.player.grounded = false;
    stepGame(state, neutral, 0.05);

    expect(state.brokenBricks).not.toContain(brick.id);
    expect(state.player.y).toBeLessThan(brick.y + brick.height + 1);
  } finally {
    level.bricks.splice(originalLength);
  }
});

test("one jump breaks a single brick row and stops at the next row", () => {
  const state = createGameState();
  state.enemies = [];
  const level = LEVELS[0]!;
  const lowerRowBrick = level.bricks.find(
    (brick) => brick.x === 384 && brick.y === level.groundY - 136,
  )!;
  const upperRowBrick = level.bricks.find(
    (brick) => brick.x === 384 && brick.y === lowerRowBrick.y - 64,
  )!;
  state.player.size = "large";
  state.player.height = 88;
  state.player.x = lowerRowBrick.x;
  state.player.y = lowerRowBrick.y + lowerRowBrick.height + 1;
  state.player.grounded = false;

  stepGame(state, { ...neutral, jump: true }, 0.05);
  expect(state.brokenBricks).toContain(lowerRowBrick.id);
  expect(state.player.velocityY).toBeLessThan(0);

  for (let frame = 0; frame < 10 && state.player.velocityY < 0; frame += 1) {
    stepGame(state, neutral, 0.05);
  }

  expect(state.brokenBricks).not.toContain(upperRowBrick.id);
  expect(state.player.velocityY).toBe(0);
  expect(state.player.y).toBe(upperRowBrick.y + upperRowBrick.height);
});

test("a large player does not break a brick from a side overlap", () => {
  const state = createGameState();
  state.enemies = [];
  const brick = LEVELS[0]!.bricks.find(
    (item) => item.x === 384 && item.y === LEVELS[0]!.groundY - 136,
  )!;
  state.player.size = "large";
  state.player.height = 88;
  state.player.x = brick.x - state.player.width + 1;
  state.player.y = brick.y + 10;
  state.player.velocityY = -100;
  state.player.grounded = false;

  stepGame(state, neutral, 0.01);

  expect(state.brokenBricks).toEqual([]);
});

test("removes the inaccessible boss mushroom and leaves a small-player route around the water pipe", () => {
  const bossLevel = LEVELS[FINAL_LEVEL_INDEX]!;
  expect(bossLevel.growthPickups.some((pickup) => pickup.x === 650)).toBe(
    false,
  );
  expect(bossLevel.growthPickups.length).toBeGreaterThan(0);

  const waterLevel = LEVELS[2]!;
  const route = waterLevel.platforms
    .filter((platform) => platform.x >= 4300 && platform.x <= 4650)
    .sort((left, right) => left.y - right.y);
  expect(route).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ x: 4330, y: 370 }),
      expect.objectContaining({ x: 4480, y: 286 }),
    ]),
  );
  expect(waterLevel.bricks.some((brick) => brick.x === 4550)).toBe(true);
  expect(waterLevel.bricks.find((brick) => brick.x === 4850)!.y).toBe(
    waterLevel.groundY - 136,
  );
});

test("a small player can swim over the water pipe without breaking bricks", () => {
  const state = createGameState();
  state.campaign.levelIndex = 2;
  state.campaign.remainingSeconds = 999;
  state.enemies = [];
  state.enemyProjectiles = [];
  state.player.x = 4200;
  state.player.y = LEVELS[2]!.groundY - state.player.height;
  state.player.grounded = true;

  for (let frame = 0; frame < 900 && state.player.x < 4660; frame += 1) {
    stepGame(
      state,
      { ...neutral, right: true, jump: frame % 12 === 0 },
      1 / 60,
    );
  }

  expect(state.player.x).toBeGreaterThanOrEqual(4660);
  expect(state.player.size).toBe("small");
  expect(state.brokenBricks).toEqual([]);
});

test("a large player can collect a later growth pickup without changing size", () => {
  const state = createGameState();
  state.campaign.levelIndex = 1;
  state.enemies = [];
  state.enemyProjectiles = [];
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

test("collects the boss lair mushroom when the player reaches its visible edge", () => {
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  state.enemies = [];
  state.enemyProjectiles = [];
  const bossMushroom = LEVELS[FINAL_LEVEL_INDEX]!.growthPickups.find((pickup) =>
    pickup.id.includes("boss-mushroom"),
  )!;
  state.player.x = bossMushroom.x - state.player.width - 1;
  state.player.y = LEVELS[FINAL_LEVEL_INDEX]!.groundY - state.player.height;

  stepGame(state, neutral, 0.01);

  expect(state.collectedGrowth).toContain(bossMushroom.id);
  expect(state.player.size).toBe("large");
});

test("a fire flower grows a small player without enabling fire shots", () => {
  const state = createGameState();
  state.enemies = [];
  const flower = LEVELS[0]!.fireFlowerPickups[0]!;
  state.player.x = flower.x;
  state.player.y = LEVELS[0]!.groundY - state.player.height;

  stepGame(state, { ...neutral, shoot: true }, 0.01);

  expect(state.player.size).toBe("large");
  expect(state.player.height).toBe(88);
  expect(state.player.y + state.player.height).toBe(LEVELS[0]!.groundY);
  expect(state.collectedFlowers).toContain(flower.id);
  expect(state.shotsFired).toBe(0);
});

test("pipe flowers cycle from hidden to open and back to a safe hidden state", () => {
  const state = createGameState();
  const flower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  const pipe = LEVELS[0]!.pipes.find(
    (candidate) => candidate.kind === "flower",
  )!;
  state.enemies = [flower];
  flower.age = 0.1;

  stepGame(state, neutral, 0.01);
  expect(flower.visible).toBe(false);
  expect(flower.y).toBe(pipe.y);

  flower.age = 1.5;
  stepGame(state, neutral, 0.01);
  expect(flower.visible).toBe(true);
  expect(flower.y).toBe(flower.homeY);

  flower.age = 3.675;
  stepGame(state, neutral, 0.01);
  expect(flower.visible).toBe(true);
  expect(flower.y).toBeGreaterThan(flower.homeY);
  expect(flower.y).toBeLessThan(LEVELS[0]!.groundY);

  flower.age = 4.1;
  stepGame(state, neutral, 0.01);
  expect(flower.visible).toBe(false);
  expect(flower.y).toBe(pipe.y);
});

test("one pipe is selected randomly for a hidden level on each new run", () => {
  const pipes = LEVELS[0]!.pipes;
  const orderedPipes = [...pipes].sort((left, right) => left.x - right.x);
  expect(chooseSecretPipe([])).toBeNull();

  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    expect(chooseSecretPipe(pipes)).toBe(orderedPipes[0]!.id);
    random.mockReturnValue(0.9999);
    expect(chooseSecretPipe(pipes)).toBe(orderedPipes.at(-1)!.id);
  } finally {
    random.mockRestore();
  }
});

test("a flower pipe accepts secret entry only while its flower is hidden", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0.75);
  try {
    const state = createGameState();
    const level = LEVELS[0]!;
    const pipe = level.pipes.find((candidate) => candidate.kind === "flower")!;
    state.secretPipeId = pipe.id;
    expect(pipe.kind).toBe("flower");
    const flower = state.enemies.find(
      (enemy) => enemy.id === `${pipe.id}-flower`,
    )!;
    state.hurtCooldown = 1;
    state.player.x = pipe.x + (pipe.width - state.player.width) / 2;
    state.player.y = pipe.y - state.player.height;
    state.player.grounded = true;
    flower.age = 1.5;

    stepGame(state, { ...neutral, crouch: true }, 0.01);
    expect(state.inSecretRoom).toBe(false);
    expect(flower.visible).toBe(true);

    flower.age = 4.1;
    stepGame(state, { ...neutral, crouch: true }, 0.01);
    expect(flower.visible).toBe(false);
    expect(state.inSecretRoom).toBe(true);
  } finally {
    random.mockRestore();
  }
});

test("applies the touch movement scale inside a secret room", () => {
  const state = createGameState();
  state.pipeSecretRoom = {
    phase: "playing",
    phaseSeconds: 0,
    roomWidth: 1000,
    floorY: 720,
    entryPipeX: 220,
    exitPipeX: 820,
    entryPipeWidth: 84,
    entryPipeHeight: 88,
    platforms: [],
    coins: [],
    returnX: 80,
    returnY: 394,
    returnCameraX: 0,
    exitArmed: false,
  };
  state.inSecretRoom = true;
  state.player.x = 50;
  state.player.y = 720 - state.player.height;
  state.player.grounded = true;

  stepGame(state, { ...neutral, right: true }, 0.05, 0.5625);

  expect(state.player.velocityX).toBe(MOVE_SPEED * 0.5625);
  expect(state.player.x).toBeCloseTo(50 + MOVE_SPEED * 0.5625 * 0.05);
});

test("down on a selected hidden pipe opens a playable room and returns through it", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    const state = createGameState();
    const level = LEVELS[0]!;
    const pipe = level.pipes.find(
      (candidate) => candidate.id === state.secretPipeId,
    )!;
    state.enemies = [];
    state.player.x = pipe.x + (pipe.width - state.player.width) / 2;
    state.player.height = 42;
    state.player.crouched = true;
    state.player.y = pipe.y - state.player.height;
    state.player.grounded = true;
    const returnX = state.player.x;
    const scoreBeforeEntry = state.score;

    stepGame(state, { ...neutral, crouch: true }, 0.01);

    expect(state.inSecretRoom).toBe(true);
    expect(state.pipeSecretRoom).not.toBeNull();
    expect(state.score - scoreBeforeEntry).toBeLessThanOrEqual(
      SCORE_VALUES.coin,
    );
    const scoreAfterEntry = state.score;
    expect(state.pipeSecretRoom!.phase).toBe("entering");
    expect(state.player.height).toBe(56);
    expect(state.player.crouched).toBe(false);
    expect(state.elapsedSeconds).toBe(0.01);

    for (let index = 0; index < 13; index += 1) stepGame(state, neutral, 0.05);
    expect(state.pipeSecretRoom!.phase).toBe("playing");
    expect(state.elapsedSeconds).toBeCloseTo(0.66);
    stepGame(state, neutral, Number.NaN);
    const roomStartX = state.player.x;
    expect(state.elapsedSeconds).toBeCloseTo(0.66);

    const coin = state.pipeSecretRoom!.coins[0]!;
    for (
      let index = 0;
      index < 8 && state.score === scoreAfterEntry;
      index += 1
    )
      stepGame(state, { ...neutral, right: true }, 0.05);
    expect(state.score).toBe(scoreAfterEntry + SCORE_VALUES.coin);
    expect(state.pipeSecretRoom!.coins).not.toContain(coin);
    expect(state.player.x).toBeGreaterThan(roomStartX);

    state.player.x = roomStartX;
    state.player.y = state.pipeSecretRoom!.floorY - state.player.height - 1;
    state.player.grounded = true;
    stepGame(state, { ...neutral, jump: true }, 0.05);
    expect(state.player.grounded).toBe(false);
    expect(state.player.jumpsUsed).toBe(1);

    const platform = state.pipeSecretRoom!.platforms[0]!;
    state.player.x = platform.x - state.player.width - 1;
    state.player.y = platform.y - 10;
    state.player.velocityY = 0;
    stepGame(state, { ...neutral, right: true }, 0.05);
    expect(state.player.x).toBe(platform.x - state.player.width);
    expect(state.player.velocityX).toBe(0);

    state.player.x = platform.x + platform.width + 1;
    state.player.y = platform.y - 10;
    stepGame(state, { ...neutral, left: true }, 0.05);
    expect(state.player.x).toBe(platform.x + platform.width);

    state.pipeSecretRoom!.platforms.push({
      x: platform.x,
      y: platform.y + 20,
      width: platform.width,
      height: platform.height,
    });
    state.player.x = platform.x + 10;
    state.player.y = platform.y - state.player.height - 2;
    state.player.velocityY = 600;
    state.player.grounded = false;
    stepGame(state, neutral, 0.05);
    expect(state.player.grounded).toBe(true);
    expect(state.player.y + state.player.height).toBe(platform.y);

    state.player.x = 10;
    state.player.y = state.pipeSecretRoom!.floorY - state.player.height - 1;
    state.player.velocityY = 100;
    state.player.grounded = false;
    state.player.jumpsUsed = 1;
    stepGame(state, neutral, 0.05);
    expect(state.player.grounded).toBe(true);
    expect(state.player.jumpsUsed).toBe(0);

    state.player.x =
      state.pipeSecretRoom!.exitPipeX +
      (state.pipeSecretRoom!.entryPipeWidth - state.player.width) / 2;
    state.player.y =
      state.pipeSecretRoom!.floorY -
      state.pipeSecretRoom!.entryPipeHeight -
      state.player.height;
    state.player.grounded = true;
    stepGame(state, neutral, 0.05);
    stepGame(state, { ...neutral, crouch: true }, 0.05);
    expect(state.pipeSecretRoom!.phase).toBe("exiting");
    state.pipeSecretRoom!.transitionStartY = undefined;
    state.pipeSecretRoom!.phaseSeconds = 0;
    stepGame(state, neutral, 0.05);
    expect(state.pipeSecretRoom!.phase).toBe("exiting");
    for (let index = 0; index < 13; index += 1) stepGame(state, neutral, 0.05);

    expect(state.inSecretRoom).toBe(false);
    expect(state.pipeSecretRoom).toBeNull();
    expect(state.player.x).toBe(returnX);
    expect(state.player.y).toBe(pipe.y - state.player.height);
    expect(state.secretRoomUsed).toBe(true);
    expect(state.collectedSecretCoins).toContain(coin.id);

    state.coinPickups = [];
    const scoreAfterExit = state.score;
    stepGame(state, { ...neutral, crouch: true }, 0.05);
    expect(state.inSecretRoom).toBe(false);
    expect(state.pipeSecretRoom).toBeNull();
    expect(state.score).toBe(scoreAfterExit);
  } finally {
    random.mockRestore();
  }
});

test("water swimming emits rising air bubbles and clears them at the surface", () => {
  const state = createGameState();
  state.campaign.levelIndex = 2;
  state.player.y = 300;
  state.player.grounded = false;

  stepGame(state, neutral, 0.05);
  expect(state.airBubbles).toHaveLength(1);
  const bubbleY = state.airBubbles[0]!.y;
  stepGame(state, neutral, 0.05);
  expect(state.airBubbles[0]!.y).toBeLessThan(bubbleY);

  state.airBubbles = [{ x: 100, y: 211, size: 6, remainingSeconds: 1 }];
  stepGame(state, neutral, 0.05);
  expect(state.airBubbles).toHaveLength(0);

  state.airBubbles = [{ x: 100, y: 300, size: 6, remainingSeconds: 0.01 }];
  stepGame(state, neutral, 0.05);
  expect(state.airBubbles).toHaveLength(0);

  state.player.y = 100;
  state.airBubbles = [{ x: 100, y: 150, size: 6, remainingSeconds: 1 }];
  stepGame(state, neutral, 0.05);
  expect(state.airBubbles).toHaveLength(0);
});

test("a run without a selected secret pipe keeps crouching in the main level", () => {
  const state = createGameState();
  const pipe = LEVELS[0]!.pipes[0]!;
  state.secretPipeId = null;
  state.player.x = pipe.x + (pipe.width - state.player.width) / 2;
  state.player.y = pipe.y - state.player.height;
  state.player.grounded = true;

  stepGame(state, { ...neutral, crouch: true }, 0.05);

  expect(state.inSecretRoom).toBe(false);
  expect(state.pipeSecretRoom).toBeNull();
});

test("secret pipe entry restores a crouched large player to full height", () => {
  const state = createGameState();
  const pipe = LEVELS[0]!.pipes.find(
    (candidate) => candidate.kind === "plain",
  )!;
  state.secretPipeId = pipe.id;
  state.enemies = [];
  state.player.size = "large";
  state.player.height = 42;
  state.player.crouched = true;
  state.player.x = pipe.x + (pipe.width - state.player.width) / 2;
  state.player.y = pipe.y - state.player.height;
  state.player.grounded = true;

  stepGame(state, { ...neutral, crouch: true }, 0.05);

  expect(state.inSecretRoom).toBe(true);
  expect(state.player.height).toBe(88);
  expect(state.player.crouched).toBe(false);
});

test("pipe flowers cannot be killed by a stomp or ordinary contact", () => {
  const stompState = createGameState();
  const stompFlower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  stompState.enemies = [stompFlower];
  stompFlower.age = 1.5;
  stompState.player.x = stompFlower.x;
  stompState.player.y = stompFlower.y - stompState.player.height - 1;
  stompState.player.grounded = false;
  stompState.player.velocityY = 100;

  stepGame(stompState, neutral, 0.02);

  expect(stompFlower.health).toBe(1);
  expect(stompState.enemies).toContain(stompFlower);
  expect(stompState.player.velocityY).toBeLessThan(0);

  const contactState = createGameState();
  const contactFlower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  contactState.enemies = [contactFlower];
  contactFlower.age = 1.5;
  contactState.player.size = "large";
  contactState.player.height = 88;
  contactState.player.y = LEVELS[0]!.groundY - 88;
  contactState.player.x = contactFlower.x;

  stepGame(contactState, neutral, 0.01);

  expect(contactFlower.health).toBe(1);
  expect(contactState.enemies).toContain(contactFlower);
  expect(contactState.player.size).toBe("small");
});

test("a pipe is a standing surface and its flower only hurts while exposed", () => {
  const pipe = LEVELS[0]!.pipes[0]!;
  const state = createGameState();
  const initialLives = state.campaign.lives;
  state.enemies = [];
  state.coinPickups = [];
  state.player.x = pipe.x + (pipe.width - state.player.width) / 2;
  state.player.y = pipe.y - state.player.height - 1;
  state.player.velocityY = 100;
  state.player.grounded = false;

  stepGame(state, neutral, 0.05);

  expect(state.player.grounded).toBe(true);
  expect(state.player.y + state.player.height).toBe(pipe.y);
  expect(state.campaign.lives).toBe(initialLives);
  expect(pipe.kind).toBe("plain");
});

test("only fireballs can defeat a visible pipe flower", () => {
  const hiddenState = createGameState();
  const hiddenFlower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  hiddenState.enemies = [hiddenFlower];
  hiddenFlower.age = 4.1;
  hiddenState.projectiles = [
    {
      x: hiddenFlower.x + 20,
      y: LEVELS[0]!.groundY - 20,
      velocityX: 0,
      velocityY: 0,
    },
  ];

  stepGame(hiddenState, neutral, 0.01);

  expect(hiddenFlower.health).toBe(1);
  expect(hiddenState.enemies).toContain(hiddenFlower);
  expect(hiddenState.projectiles).toHaveLength(1);

  const fireState = createGameState();
  const fireFlower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  fireState.enemies = [fireFlower];
  fireFlower.age = 1.5;
  fireState.projectiles = [
    {
      x: fireFlower.x + 20,
      y: fireFlower.y + 20,
      velocityX: 0,
      velocityY: 0,
    },
  ];

  stepGame(fireState, neutral, 0.01);

  expect(fireState.enemies).not.toContain(fireFlower);
  expect(fireState.enemyDefeats).toBe(1);
  expect(fireState.defeatedEnemies).toHaveLength(1);
  expect(fireState.defeatedEnemies[0]).toMatchObject({
    kind: "pipe-flower",
    defeatTimeRemaining: 0.72,
    defeatVelocityX: 190,
  });
  for (let frame = 0; frame < 15; frame += 1)
    stepGame(fireState, neutral, 0.05);
  expect(fireState.defeatedEnemies).toHaveLength(0);
  expect(fireState.enemyDefeats).toBe(1);
});

test("damage downgrades fire to large and large to small; small damage costs a life", () => {
  const hit = (size: "small" | "large" | "fire") => {
    const state = createGameState();
    const enemy = state.enemies[0]!;
    state.enemies = [enemy];
    state.player.size = size;
    state.player.height = size === "small" ? 56 : 88;
    state.player.y = GROUND_Y - state.player.height;
    state.player.grounded = true;
    enemy.x = state.player.x + 10;
    enemy.homeX = enemy.x;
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
  cooldownHit.enemies = [cooldownEnemy];
  cooldownHit.player.size = "large";
  cooldownHit.player.height = 88;
  cooldownHit.player.y = GROUND_Y - 88;
  cooldownEnemy.x = cooldownHit.player.x + 10;
  cooldownEnemy.homeX = cooldownEnemy.x;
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

test("throwers warn before throwing and armored enemies need three stomps", () => {
  const state = createGameState();
  const thrower = state.enemies.find((enemy) => enemy.kind === "thrower")!;
  state.enemies = [thrower];
  state.player.x = 80;
  thrower.x = 600;
  thrower.homeX = 600;
  thrower.attackCooldown = 0;

  stepGame(state, neutral, 0.05);
  expect(thrower.windupSeconds).toBeGreaterThan(0);
  for (let frame = 0; frame < 10; frame += 1) stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles[0]?.kind).toBe("paper");

  const armoredState = createGameState();
  const armored = armoredState.enemies.find(
    (enemy) => enemy.kind === "armored",
  )!;
  armoredState.enemies = [armored];
  armoredState.player.x = armored.x;
  armoredState.player.y = armored.y - armoredState.player.height - 1;
  armoredState.player.grounded = false;
  armoredState.player.velocityY = 100;
  for (let hit = 0; hit < 2; hit += 1) {
    stepGame(armoredState, neutral, 0.02);
    expect(armored.health).toBe(2 - hit);
    if (hit === 0) {
      armoredState.player.y = armored.y - armoredState.player.height / 2;
      armoredState.player.velocityY = -180;
      stepGame(armoredState, neutral, 0.01);
      expect(armored.health).toBe(2);
      expect(armoredState.campaign.lives).toBe(3);
    }
    armoredState.player.x = armored.x;
    armoredState.player.y = armored.y - armoredState.player.height - 1;
    armoredState.player.velocityY = 100;
    armoredState.player.grounded = false;
  }
  stepGame(armoredState, neutral, 0.02);
  expect(armoredState.enemies).not.toContain(armored);
});

test("mountain snowmen stand on solid surfaces and throw arcing snowballs toward the hero", () => {
  const mountainLevel = LEVELS[3]!;
  const snowmen = mountainLevel.enemies.filter(
    (enemy) => enemy.kind === "snowman",
  );
  expect(snowmen).toHaveLength(4);
  for (const snowman of snowmen) {
    expect(snowman.width).toBe(58);
    expect(snowman.height).toBe(68);
    expect(snowman.patrolDistance).toBe(0);
    expect(
      mountainLevel.platforms.some(
        (surface) =>
          Math.abs(snowman.y + snowman.height - surface.y) < 0.01 &&
          snowman.x >= surface.x &&
          snowman.x + snowman.width <= surface.x + surface.width,
      ),
    ).toBe(true);
  }
  expect(
    snowmen.some(
      (snowman) => snowman.y + snowman.height < mountainLevel.groundY,
    ),
  ).toBe(true);

  const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  const snowman = runtimeEnemy(snowmen[0]!);
  state.enemies = [snowman];
  state.player.x = snowman.x + snowman.width + 250;
  state.player.y = mountainLevel.groundY - state.player.height;
  state.cameraX = state.player.x - 350;
  snowman.attackCooldown = 0;
  snowman.windupSeconds = 0.01;

  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toHaveLength(1);
  const snowball = state.enemyProjectiles[0]!;
  expect(snowball.kind).toBe("snow");
  expect(snowball.velocityX).toBeGreaterThan(0);
  expect(snowball.velocityY).toBeLessThan(0);
  const launchVelocityY = snowball.velocityY;

  stepGame(state, neutral, 0.1);

  expect(snowball.velocityY).toBeGreaterThan(launchVelocityY);
  expect(snowball.x).toBeGreaterThan(snowman.x + snowman.width / 2);

  snowman.attackCooldown = 0;
  snowman.windupSeconds = 0.01;
  state.player.x = snowman.x - state.player.width - 250;
  stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles).toHaveLength(2);
  expect(state.enemyProjectiles[1]!.velocityX).toBeLessThan(0);
});

test("rats chase toward the hero and keep running past after being jumped over", () => {
  const level = LEVELS[1]!;
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  const rat = runtimeEnemy(
    level.enemies.find((enemy) => enemy.kind === "rat")!,
  );
  state.enemies = [rat];
  state.player.x = 80;
  const startX = rat.x;

  stepGame(state, neutral, 0.05);
  expect(rat.direction).toBe(-1);
  expect(rat.x).toBeLessThan(startX);
  const passedX = rat.x;
  state.player.x = rat.x + 200;
  stepGame(state, neutral, 0.05);
  expect(rat.direction).toBe(-1);
  expect(rat.x).toBeLessThan(passedX);
});

test("rats fall into dungeon pits and disappear below the ground", () => {
  const level = LEVELS[1]!;
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  const rat = runtimeEnemy(
    level.enemies.find((enemy) => enemy.kind === "rat")!,
  );
  state.enemies = [rat];
  state.player.x = 300;
  rat.x = 1500;
  rat.speed = 0;
  rat.grounded = true;
  rat.y = level.groundY - rat.height;

  stepGame(state, neutral, 0.12);

  expect(rat.grounded).toBe(false);
  expect(rat.velocityY).toBeGreaterThan(0);
  expect(rat.y).toBeGreaterThan(level.groundY - rat.height);
  for (let frame = 0; frame < 12; frame += 1) stepGame(state, neutral, 0.1);
  expect(rat.visible).toBe(false);
});

test("golems call three deterministic falling stalactites with player gravity", () => {
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  const golem = runtimeEnemy(
    LEVELS[1]!.enemies.find((enemy) => enemy.kind === "golem")!,
  );
  state.enemies = [golem];
  state.player.x = 4500;
  state.cameraX = state.player.x - VIEW_WIDTH * 0.36;
  golem.attackCooldown = 0;
  golem.windupSeconds = 0.01;

  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toHaveLength(0);
  expect(golem.specialAttackSeconds).toBeGreaterThan(0);
  for (let frame = 0; frame < 8; frame += 1) stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles).toHaveLength(0);
  expect(golem.specialAttackSeconds).toBeGreaterThan(0);
  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toHaveLength(3);
  expect(state.enemyProjectiles.map(({ kind }) => kind)).toEqual([
    "stalactite",
    "stalactite",
    "stalactite",
  ]);
  expect(
    state.enemyProjectiles.every(
      (spike) =>
        spike.x >= state.cameraX && spike.x < state.cameraX + VIEW_WIDTH,
    ),
  ).toBe(true);
  expect(golem.specialAttackSeconds).toBe(0);
  expect(golem.slamImpactSeconds).toBeGreaterThan(0);
  expect(state.enemyProjectiles[0]!.velocityY).toBeCloseTo(GRAVITY * 0.05);

  state.enemyProjectiles = [
    {
      x: 200,
      y: LEVELS[1]!.groundY - 22,
      velocityX: 0,
      velocityY: 1000,
      kind: "stalactite",
    },
  ];
  state.player.x = 700;
  stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles).toHaveLength(0);
  expect(state.particles).toHaveLength(3);
});

test("an off-screen golem cannot drop stalactites into another screen", () => {
  const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
  const golem = runtimeEnemy(
    LEVELS[1]!.enemies.find((enemy) => enemy.kind === "golem")!,
  );
  state.enemies = [golem];
  state.cameraX = 0;
  state.player.x = 200;
  golem.x = 4200;
  golem.attackCooldown = 0;
  golem.windupSeconds = 0.01;

  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toHaveLength(0);
  expect(golem.specialAttackSeconds).toBeGreaterThan(0);
  for (let frame = 0; frame < 9; frame += 1) stepGame(state, neutral, 0.05);
  expect(golem.specialAttackSeconds).toBe(0);
  expect(state.enemyProjectiles).toHaveLength(0);
});

test("snowballs roll toward the hero and fall when they roll into a pit", () => {
  const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  const snowball = runtimeEnemy(
    LEVELS[3]!.enemies.find((enemy) => enemy.kind === "snowball")!,
  );
  state.enemies = [snowball];
  state.player.x = snowball.x + 400;
  snowball.x = 1580;
  snowball.direction = 1;
  snowball.homeX = snowball.x;
  snowball.patrolDistance = 0;
  const initialX = snowball.x;
  const initialY = snowball.y;

  stepGame(state, neutral, 0.05);

  expect(snowball.x).toBeGreaterThan(initialX);
  expect(snowball.grounded).toBe(false);
  expect(snowball.y).toBeGreaterThan(initialY);

  snowball.x = 5000;
  snowball.y = LEVELS[3]!.groundY - snowball.height - 1;
  snowball.velocityY = 40;
  snowball.grounded = false;
  state.player.x = 800;
  stepGame(state, neutral, 0.05);
  expect(snowball.grounded).toBe(true);
  expect(snowball.y + snowball.height).toBe(LEVELS[3]!.groundY);
});

test("the large mountain snowball can still be defeated with a stomp", () => {
  const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  const snowball = runtimeEnemy(
    LEVELS[3]!.enemies.find((enemy) => enemy.kind === "snowball")!,
  );
  state.enemies = [snowball];
  state.player.x = snowball.x + snowball.width / 2 - state.player.width / 2;
  state.player.y = snowball.y - state.player.height - 3;
  state.player.velocityY = 60;
  state.player.grounded = false;

  stepGame(state, neutral, 0.05);

  expect(
    state.defeatedEnemies.some((defeated) => defeated.id === snowball.id),
  ).toBe(true);
  expect(state.player.velocityY).toBeLessThan(0);
});

test("a falling cannonball can be stomped without touching a nearby enemy", () => {
  const state = createGameState(0, { levelIndex: 4, checkpointIndex: 0 });
  const cannonball = {
    x: 400,
    y: 300,
    velocityX: 0,
    velocityY: 0,
    kind: "cannonball" as const,
  };
  state.enemies = [];
  state.enemyProjectiles = [cannonball];
  state.player.x = cannonball.x - state.player.width / 2;
  state.player.y = cannonball.y - 10 - state.player.height - 1;
  state.player.velocityY = 100;
  state.player.grounded = false;

  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toEqual([]);
  expect(state.player.velocityY).toBeLessThan(0);
  expect(state.player.jumpsUsed).toBe(1);
  expect(state.stompProtectionSeconds).toBeGreaterThan(0);
});

test("cannons fire slow stompable cannonballs while dragon fire remains dangerous", () => {
  const sky = createGameState(0, { levelIndex: 4, checkpointIndex: 0 });
  const cannon = runtimeEnemy(
    LEVELS[4]!.enemies.find((enemy) => enemy.kind === "cannon")!,
  );
  sky.enemies = [cannon];
  sky.player.x = cannon.x + 320;
  sky.cameraX = sky.player.x - VIEW_WIDTH * 0.36;
  cannon.attackCooldown = 0;
  cannon.windupSeconds = 0.01;
  stepGame(sky, neutral, 0.05);
  expect(sky.enemyProjectiles[0]).toMatchObject({
    kind: "cannonball",
    velocityY: 0,
  });
  expect(Math.abs(sky.enemyProjectiles[0]!.velocityX)).toBeLessThanOrEqual(170);

  const cannonball = sky.enemyProjectiles[0]!;
  sky.player.x = cannonball.x - sky.player.width / 2;
  sky.player.y = cannonball.y - 10 - sky.player.height - 2;
  sky.player.velocityY = 100;
  sky.player.grounded = false;
  stepGame(sky, neutral, 0.05);
  expect(sky.enemyProjectiles).toHaveLength(0);
  expect(sky.player.velocityY).toBeLessThan(0);

  const lair = createGameState(0, { levelIndex: 5, checkpointIndex: 0 });
  const dragon = runtimeEnemy(
    LEVELS[5]!.enemies.find((enemy) => enemy.kind === "dragon")!,
  );
  lair.enemies = [dragon];
  lair.player.x = dragon.x + 300;
  lair.cameraX = lair.player.x - VIEW_WIDTH * 0.36;
  dragon.attackCooldown = 0;
  dragon.windupSeconds = 0.01;
  stepGame(lair, neutral, 0.05);
  expect(dragon.health).toBe(3);
  expect(lair.enemyProjectiles[0]).toMatchObject({
    kind: "fire",
    velocityY: 0,
  });
  const fire = lair.enemyProjectiles[0]!;
  lair.player.x = fire.x - lair.player.width / 2;
  lair.player.y = fire.y - 20;
  lair.player.grounded = false;
  lair.hurtCooldown = 0;
  stepGame(lair, neutral, 0.01);
  expect(lair.enemyProjectiles).toHaveLength(0);
  expect(lair.hurtCooldown).toBeGreaterThan(0);
  lair.enemyProjectiles = [];
  lair.player.x = 80;
  lair.player.y = LEVELS[5]!.groundY - lair.player.height;
  lair.player.velocityX = 0;
  lair.player.velocityY = 0;
  lair.hurtCooldown = 2;
  lair.ending = "none";
  lair.endingSeconds = 0;
  lair.campaign.status = "playing";
  for (let hit = 0; hit < 3; hit += 1) {
    lair.projectiles = [
      {
        x: dragon.x + dragon.width / 2,
        y: dragon.y + dragon.height / 2,
        velocityX: 0,
        velocityY: 0,
      },
    ];
    stepGame(lair, neutral, 0.01);
  }
  expect(lair.enemies.some((enemy) => enemy.kind === "dragon")).toBe(false);
  expect(lair.defeatedEnemies.at(-1)?.kind).toBe("dragon");
});

test("spiders descend vertically and bats fly a repeatable ceiling-to-ceiling arc", () => {
  const state = createGameState(0, { levelIndex: 5, checkpointIndex: 0 });
  const spider = runtimeEnemy(
    LEVELS[5]!.enemies.find((enemy) => enemy.kind === "spider")!,
  );
  const bat = runtimeEnemy(
    LEVELS[5]!.enemies.find((enemy) => enemy.kind === "bat")!,
  );
  state.enemies = [spider, bat];
  spider.age = 1;
  bat.age = 1;
  const spiderHomeY = spider.homeY;
  const batStartX = bat.x;

  stepGame(state, neutral, 0.05);

  expect(spider.y).toBeGreaterThan(spiderHomeY);
  expect(bat.x).not.toBe(batStartX);
  expect(bat.y).toBeGreaterThan(bat.homeY);
  expect(bat.patrolDistance).toBeGreaterThan(0);
});

test("keeps a snowman spawn unchanged when a mountainous level has no usable platform", () => {
  const level = createLevel({
    name: "Уровень без площадок",
    location: "Горы",
    palette: "mountains",
    durationSeconds: 60,
    pits: Array.from(
      { length: 102 },
      (_, index) => [index * 128, 128] as [number, number],
    ),
    enemyXs: [500],
    enemyKinds: ["snowman"],
  });
  expect(
    level.platforms.filter((platform) => platform.width >= 58),
  ).toHaveLength(0);
  expect(level.enemies.find((enemy) => enemy.kind === "snowman")).toMatchObject(
    {
      x: 500,
      y: level.groundY - 68,
      width: 58,
      height: 68,
    },
  );
});

test("snowballs and snowman contact damage the player", () => {
  const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  const snowmanDefinition = LEVELS[3]!.enemies.find(
    (enemy) => enemy.kind === "snowman",
  )!;
  const snowman = runtimeEnemy(snowmanDefinition);
  state.enemies = [snowman];
  state.player.size = "large";
  state.player.height = 88;
  state.player.x = snowman.x + snowman.width - 20;
  state.player.y = snowman.y + 5;
  state.player.grounded = false;
  state.hurtCooldown = 0;

  stepGame(state, neutral, 0.01);
  expect(state.knockbackSeconds).toBeGreaterThan(0);
  expect(state.hurtCooldown).toBeGreaterThan(0);

  state.enemies = [];
  state.hurtCooldown = 0;
  state.knockbackSeconds = 0;
  state.player.size = "large";
  state.player.height = 88;
  state.enemyProjectiles = [
    {
      x: state.player.x + 8,
      y: state.player.y + 12,
      velocityX: 0,
      velocityY: 0,
      kind: "snow",
    },
  ];
  stepGame(state, neutral, 0.01);
  expect(state.enemyProjectiles).toHaveLength(0);
  expect(state.knockbackSeconds).toBeGreaterThan(0);
});

test("burrowers surface on a warning cycle; fish and flyers bob while moving", () => {
  const state = createGameState();
  const burrower = state.enemies.find((enemy) => enemy.kind === "burrower")!;
  state.enemies = [burrower];
  burrower.age = 0;
  stepGame(state, neutral, 0.05);
  expect(burrower.visible).toBe(false);
  for (let frame = 0; frame < 24; frame += 1) stepGame(state, neutral, 0.05);
  expect(burrower.visible).toBe(true);

  const fishState = createGameState();
  fishState.campaign.levelIndex = 2;
  const fish = runtimeEnemy(
    LEVELS[2]!.enemies.find((enemy) => enemy.kind === "fish")!,
  );
  fishState.enemies = [fish];
  const originalFishY = fish.y;
  fish.age = 0.5;
  const originalFishX = fish.x;
  stepGame(fishState, neutral, 0.05);
  expect(fish.y).not.toBe(originalFishY);
  expect(fish.x).not.toBe(originalFishX);
  expect(fish.speed).toBe(90);
  fish.age = 2.2;
  stepGame(fishState, neutral, 0.05);
  expect(fish.speed).toBe(170);
});

test("jellyfish bubbles and hostile projectiles damage the player with knockback", () => {
  const state = createGameState();
  state.campaign.levelIndex = 2;
  const jellyfish = runtimeEnemy(
    LEVELS[2]!.enemies.find((enemy) => enemy.kind === "jellyfish")!,
  );
  state.enemies = [jellyfish];
  state.player.x = 80;
  jellyfish.x = 600;
  jellyfish.homeX = 600;
  jellyfish.attackCooldown = 0;
  stepGame(state, neutral, 0.05);
  for (let frame = 0; frame < 9; frame += 1) stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles[0]?.kind).toBe("bubble");

  state.player.size = "large";
  state.player.height = 88;
  state.player.y = LEVELS[2]!.groundY - 88;
  state.player.x = 200;
  state.hurtCooldown = 0;
  state.enemyProjectiles = [
    {
      x: state.player.x + 20,
      y: state.player.y + 20,
      velocityX: 0,
      velocityY: 0,
      kind: "fire",
    },
  ];
  stepGame(state, neutral, 0.016);
  expect(state.player.size).toBe("small");
  expect(state.knockbackSeconds).toBeGreaterThan(0);
  expect(state.enemyProjectiles).toHaveLength(0);
});

test("jellyfish bubbles disappear when they reach the water surface", () => {
  const state = createGameState();
  state.campaign.levelIndex = 2;
  state.player.x = 80;
  state.player.y = 400;
  state.enemyProjectiles = [
    {
      x: 600,
      y: 211,
      velocityX: 0,
      velocityY: -120,
      kind: "bubble",
    },
  ];

  stepGame(state, neutral, 0.05);

  expect(state.enemyProjectiles).toHaveLength(0);
});

test("enemy collisions do not interrupt a player during hit invulnerability", () => {
  const state = createGameState();
  const walker = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "walker")!,
  );
  walker.x = state.player.x + 12;
  walker.homeX = walker.x;
  walker.y = LEVELS[0]!.groundY - 50;
  state.enemies = [walker];
  state.hurtCooldown = 1;
  state.enemyProjectiles = [
    {
      x: state.player.x + 20,
      y: state.player.y + 20,
      velocityX: 0,
      velocityY: 0,
      kind: "paper",
    },
    { x: 500, y: 100, velocityX: 100, velocityY: 0, kind: "paper" },
  ];

  stepGame(state, neutral, 0.05);

  expect(state.player.size).toBe("small");
  expect(state.enemyProjectiles[0]?.x).toBe(505);
  expect(state.enemyProjectiles).toHaveLength(1);
  expect(state.campaign.lives).toBe(3);
});

test("ranged attacks aim in either direction and a fatal hostile projectile ends the step", () => {
  const state = createGameState();
  const thrower = state.enemies.find((enemy) => enemy.kind === "thrower")!;
  state.enemies = [thrower];
  thrower.x = 400;
  thrower.homeX = 400;
  thrower.attackCooldown = 0;
  state.player.x = 600;
  for (let frame = 0; frame < 10; frame += 1) stepGame(state, neutral, 0.05);
  expect(state.enemyProjectiles[0]?.velocityX).toBeGreaterThan(0);

  const fatal = createGameState();
  fatal.enemies = [];
  fatal.player.size = "small";
  fatal.campaign.lives = 1;
  fatal.enemyProjectiles = [
    {
      x: fatal.player.x + 10,
      y: fatal.player.y + 20,
      velocityX: 0,
      velocityY: 0,
      kind: "paper",
    },
  ];
  stepGame(fatal, neutral, 0.016);
  expect(fatal.ending).toBe("death");
  finishDeathAnimation(fatal);
  expect(fatal.campaign.status).toBe("game-over");
  expect(fatal.shotsFired).toBe(0);
});

test("rotating firebars hurt only while lit and stair coins award points", () => {
  const state = createGameState();
  const firebar = LEVELS[0]!.fireHazards[0]!;
  state.worldTime = 0;
  state.player.x = firebar.x - state.player.width / 2;
  state.player.y = firebar.y - state.player.height / 2;
  state.player.size = "large";
  state.player.height = 88;
  state.player.y = firebar.y - 44;
  state.hurtCooldown = 0;
  stepGame(state, neutral, 0.016);
  expect(state.player.size).toBe("small");

  const safe = createGameState();
  safe.worldTime = 1.6;
  safe.player.x = firebar.x - safe.player.width / 2;
  safe.player.y = firebar.y - safe.player.height / 2;
  stepGame(safe, neutral, 0.016);
  expect(safe.player.size).toBe("small");
  expect(safe.campaign.lives).toBe(3);

  const pointHazard = createGameState();
  const originalActiveSeconds = firebar.activeSeconds;
  firebar.activeSeconds = 0;
  const fixedAnchor = { ...firebar, length: 0, activeSeconds: 1.45 };
  LEVELS[0]!.fireHazards.push(fixedAnchor);
  pointHazard.player.x = fixedAnchor.x - pointHazard.player.width / 2;
  pointHazard.player.size = "large";
  pointHazard.player.height = 88;
  pointHazard.player.y = fixedAnchor.y - pointHazard.player.height / 2;
  pointHazard.hurtCooldown = 0;
  stepGame(pointHazard, neutral, 0.016);
  LEVELS[0]!.fireHazards.pop();
  firebar.activeSeconds = originalActiveSeconds;
  expect(pointHazard.player.size).toBe("small");

  const reward = createGameState();
  reward.enemies = [];
  const coin = reward.coinPickups[0]!;
  reward.player.x = coin.x;
  reward.player.y = coin.y;
  stepGame(reward, neutral, 0.016);
  expect(reward.score).toBeGreaterThanOrEqual(SCORE_VALUES.coin);
});

test("final boss fire leaves it invulnerable until a lightning recovery", () => {
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  const boss = runtimeEnemy(
    LEVELS[FINAL_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  state.enemies = [boss];
  boss.x = 600;
  boss.homeX = 600;
  boss.attackCooldown = 0;
  state.player.x = 80;
  stepGame(state, neutral, 0.05);
  expect(boss.windupSeconds).toBeGreaterThan(0);
  for (let frame = 0; frame < 18; frame += 1) stepGame(state, neutral, 0.05);
  expect(
    state.enemyProjectiles.some((projectile) => projectile.kind === "fire"),
  ).toBe(true);
  expect(boss.vulnerableSeconds).toBe(0);

  state.enemyProjectiles = [];
  const health = boss.health;
  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  boss.vulnerableSeconds = 0;
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(health);
  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  boss.vulnerableSeconds = 1;
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(health - 1);
  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(health - 1);
});

test.each(LEVELS.map((level, levelIndex) => [level.name, levelIndex] as const))(
  "%s boss arena lets the hero cross the full locked viewport",
  (_name, levelIndex) => {
    const level = LEVELS[levelIndex]!;
    const state = createGameState(0, {
      levelIndex,
      checkpointIndex: level.checkpoints.length - 1,
    });
    const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
    const arenaLeft = Math.min(
      level.checkpoints.at(-1)!.x + 41,
      level.worldWidth - VIEW_WIDTH,
    );
    state.enemies = [boss];
    boss.x = arenaLeft + VIEW_WIDTH - boss.width - 24;
    boss.homeX = arenaLeft + (VIEW_WIDTH - boss.width) / 2;
    boss.patrolDistance = VIEW_WIDTH - boss.width;
    boss.health = 2;
    boss.visible = false;
    boss.introPlayed = true;
    state.cameraX = arenaLeft;
    state.bossArenaCameraX = arenaLeft;
    state.player.x = arenaLeft + 2;
    state.player.y = level.groundY - state.player.height;
    state.player.grounded = true;

    for (let frame = 0; frame < 180; frame += 1)
      stepGame(state, { ...neutral, right: true }, 0.05);
    expect(state.player.x).toBe(arenaLeft + VIEW_WIDTH - state.player.width);

    for (let frame = 0; frame < 180; frame += 1)
      stepGame(state, { ...neutral, left: true }, 0.05);
    expect(state.player.x).toBe(arenaLeft);
    expect(state.cameraX).toBe(arenaLeft);

    state.enemies = [];
    state.knockbackSeconds = 0;
    stepGame(state, { ...neutral, left: true }, 0.05);
    expect(state.player.x).toBeLessThan(arenaLeft);
  },
);

test.each(LEVELS.map((level, levelIndex) => [level.name, levelIndex] as const))(
  "%s boss starts an attack when the hero is at the opposite edge",
  (_name, levelIndex) => {
    const level = LEVELS[levelIndex]!;
    const state = createGameState(0, {
      levelIndex,
      checkpointIndex: level.checkpoints.length - 1,
    });
    const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
    const arenaLeft = 1000;
    state.enemies = [boss];
    boss.x = arenaLeft + VIEW_WIDTH - boss.width - 24;
    boss.homeX = arenaLeft + (VIEW_WIDTH - boss.width) / 2;
    boss.patrolDistance = VIEW_WIDTH - boss.width;
    boss.visible = true;
    boss.introPlayed = true;
    boss.attackCooldown = 0;
    state.cameraX = arenaLeft;
    state.bossArenaCameraX = arenaLeft;
    state.player.x = arenaLeft + 2;
    state.player.y = level.groundY - state.player.height;
    state.player.grounded = true;

    stepGame(state, neutral, 0.05);

    expect(boss.bossAttackCount).toBe(1);
    expect(boss.bossAttackMode).not.toBe("none");
    expect(boss.windupSeconds).toBeGreaterThan(0);
  },
);

test.each([
  [1, "fire"],
  [2, "electric"],
  [3, "snow"],
  [4, "electric"],
  [5, "fire"],
] as const)(
  "level %i boss aims its projectile across the full arena",
  (levelIndex, mode) => {
    const level = LEVELS[levelIndex]!;
    const state = createGameState(0, {
      levelIndex,
      checkpointIndex: level.checkpoints.length - 1,
    });
    const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
    const arenaLeft = 1000;
    state.enemies = [boss];
    boss.x = arenaLeft + VIEW_WIDTH - boss.width - 24;
    boss.homeX = arenaLeft + (VIEW_WIDTH - boss.width) / 2;
    boss.patrolDistance = VIEW_WIDTH - boss.width;
    boss.visible = true;
    boss.introPlayed = true;
    boss.bossAttackMode = mode;
    boss.windupSeconds = 0.05;
    boss.attackCooldown = 2;
    state.cameraX = arenaLeft;
    state.bossArenaCameraX = arenaLeft;
    state.player.x = arenaLeft + 8;
    state.player.y = level.groundY - state.player.height;
    state.player.grounded = true;
    state.hurtCooldown = 60;
    const targetX = state.player.x + state.player.width / 2;
    const targetY = state.player.y + state.player.height / 2;
    boss.attackTargetX = targetX;
    boss.attackTargetY = targetY;

    stepGame(state, neutral, 0.05);

    const projectile = state.enemyProjectiles[0];
    expect(projectile).toBeDefined();
    const flightSeconds = (targetX - projectile!.x) / projectile!.velocityX;
    expect(flightSeconds).toBeGreaterThan(0);
    expect(flightSeconds).toBeLessThanOrEqual(1.8);
    const projectileGravity = projectile!.kind === "electric" ? 0 : 660;
    const targetYAtImpact =
      projectile!.y +
      projectile!.velocityY * flightSeconds +
      (projectileGravity * flightSeconds ** 2) / 2;
    expect(Math.abs(targetYAtImpact - targetY)).toBeLessThan(30);
  },
);

test("defeating the meadow boss releases the locked camera", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  state.bossArenaCameraX = boss.x - 480;
  state.cameraX = state.bossArenaCameraX;
  boss.visible = true;
  boss.introPlayed = true;
  boss.health = 1;
  boss.vulnerableSeconds = 1;
  state.player.x = boss.x - state.player.width - 5;
  state.player.y = boss.y - state.player.height - 1;
  state.player.grounded = false;
  state.player.velocityY = 100;

  stepGame(state, { ...neutral, right: true }, 0.05);

  expect(state.bossArenaCameraX).toBeNull();
  expect(state.score).toBe(SCORE_VALUES.boss + SCORE_VALUES.enemy);
  expect(state.defeatedEnemies.some((enemy) => enemy.id === boss.id)).toBe(
    true,
  );
});

test("boss entrances pause the hero and the level clock for the taunt", () => {
  const level = LEVELS[1]!;
  const lastCheckpoint = level.checkpoints.at(-1)!;
  const state = createGameState(0, {
    levelIndex: 1,
    checkpointIndex: level.checkpoints.length - 1,
  });
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  state.player.x = lastCheckpoint.x + 250;
  state.cameraX = lastCheckpoint.x + 39;
  const startX = state.player.x;

  stepGame(state, neutral, 0.01);
  expect(state.bossIntroSeconds).toBe(0);
  expect(boss.visible).toBe(false);
  state.cameraX = lastCheckpoint.x + 41;
  const startTime = state.campaign.remainingSeconds;
  stepGame(state, neutral, 0.01);

  expect(state.bossIntroSeconds).toBe(1.9);
  expect(state.bossIntroText).toContain("Приготовься");
  expect(boss.introPlayed).toBe(true);
  expect(state.player.x).toBe(startX);
  expect(state.campaign.remainingSeconds).toBe(startTime);

  stepGame(state, { ...neutral, right: true }, 1.9);
  expect(state.bossIntroSeconds).toBe(0);
  expect(state.player.x).toBe(startX);
  expect(state.campaign.remainingSeconds).toBe(startTime);
});

test.each(LEVELS.map((level, levelIndex) => [level.name, levelIndex] as const))(
  "%s boss appears at the right edge after its flag leaves the screen",
  (_name, levelIndex) => {
    const level = LEVELS[levelIndex]!;
    const state = createGameState(0, {
      levelIndex,
      checkpointIndex: level.checkpoints.length - 1,
    });
    const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
    const lastCheckpoint = level.checkpoints.at(-1)!;
    const arenaIntruder = runtimeEnemy(
      level.enemies.find((enemy) => enemy.kind !== "boss")!,
    );
    arenaIntruder.x = lastCheckpoint.x + 300;
    arenaIntruder.homeX = arenaIntruder.x;
    state.enemies.push(arenaIntruder);
    state.enemyProjectiles.push({
      x: lastCheckpoint.x + 400,
      y: 200,
      velocityX: -100,
      velocityY: 0,
      kind: "fire",
    });

    expect(boss.visible).toBe(false);
    state.player.x = lastCheckpoint.x + 280;
    state.cameraX = lastCheckpoint.x + 39;
    stepGame(state, neutral, 0.01);
    expect(state.bossIntroSeconds).toBe(0);
    expect(boss.visible).toBe(false);

    state.cameraX = lastCheckpoint.x + 41;
    stepGame(state, neutral, 0.01);
    expect(state.bossIntroSeconds).toBe(1.9);
    expect(boss.visible).toBe(true);
    expect(state.bossArenaCameraX).toBe(state.cameraX);
    expect(state.enemies).not.toContain(arenaIntruder);
    expect(state.enemyProjectiles).toHaveLength(0);
    expect(boss.x + boss.width).toBe(state.cameraX + VIEW_WIDTH - 24);
    expect(boss.direction).toBe(-1);
    const lockedCameraX = state.cameraX;
    if (levelIndex === 0) {
      state.bossIntroSeconds = 0;
      state.player.x = lockedCameraX + 1;
      for (let frame = 0; frame < 30; frame += 1)
        stepGame(state, { ...neutral, left: true }, 0.05);
      expect(state.player.x).toBe(lockedCameraX);
      expect(state.cameraX).toBe(lockedCameraX);

      const screenRight = lockedCameraX + 960 - state.player.width;
      state.player.x = screenRight + 30;
      state.player.y = 100;
      stepGame(state, neutral, 0.01);
      expect(state.player.x).toBe(screenRight);
      expect(state.cameraX).toBe(lockedCameraX);
    }
  },
);

test("the meadow boss can be jumped over while the player is above its body", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.x = boss.homeX = 600;
  boss.visible = true;
  boss.introPlayed = true;
  state.bossArenaCameraX = 0;
  state.player.x = boss.x - state.player.width - 2;
  state.player.y = boss.y - state.player.height - 90;
  state.player.velocityY = -220;

  for (let frame = 0; frame < 15; frame += 1) {
    stepGame(state, { ...neutral, right: true }, 0.05);
  }

  expect(state.player.x).toBeGreaterThan(boss.x + boss.width);
  expect(boss.health).toBe(boss.maxHealth);
});

test("the meadow boss stays inside the locked viewport during a charge", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  state.cameraX = 1000;
  state.bossArenaCameraX = 1000;
  state.player.x = 1700;
  boss.visible = true;
  boss.introPlayed = true;
  boss.x = 1950;
  boss.bossAttackMode = "charge";
  boss.specialAttackSeconds = 0.5;
  boss.direction = 1;

  stepGame(state, neutral, 0.05);

  expect(boss.x).toBeLessThanOrEqual(1000 + 960 - boss.width);
});

test("boss attacks stay dormant until the hero enters the arena", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  state.enemies = [boss];
  boss.visible = true;
  boss.introPlayed = false;
  boss.attackCooldown = 0;

  stepGame(state, neutral, 0.5);

  expect(boss.bossAttackMode).toBe("none");
  expect(boss.windupSeconds).toBe(0);
  expect(state.enemyProjectiles).toEqual([]);

  state.player.x = boss.homeX - 700;
  state.bossArenaCameraX = 0;
  state.cameraX = 0;
  boss.x = VIEW_WIDTH - boss.width - 24;
  boss.homeX = (VIEW_WIDTH - boss.width) / 2;
  boss.patrolDistance = VIEW_WIDTH - boss.width;
  boss.introPlayed = true;
  boss.attackCooldown = 0;
  stepGame(state, neutral, 0.05);

  expect(boss.bossAttackMode).toBe("charge");
  expect(boss.windupSeconds).toBe(0.8);
});

test("legacy bosses default to the final pattern and the mountain boss alternates to a charge", () => {
  const finalState = createGameState();
  finalState.campaign.levelIndex = FINAL_LEVEL_INDEX;
  const legacyBoss = runtimeEnemy(
    LEVELS[FINAL_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  legacyBoss.bossType = undefined;
  legacyBoss.x = 600;
  legacyBoss.homeX = 600;
  legacyBoss.attackCooldown = 0;
  finalState.enemies = [legacyBoss];
  finalState.player.x = 80;
  stepGame(finalState, neutral, 0.01);
  expect(legacyBoss.bossAttackMode).toBe("fire");

  const mountainState = createGameState();
  mountainState.campaign.levelIndex = 3;
  const mountainBoss = runtimeEnemy(
    LEVELS[3]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  mountainBoss.x = 600;
  mountainBoss.homeX = 600;
  mountainBoss.bossAttackCount = 1;
  mountainBoss.attackCooldown = 0;
  mountainState.enemies = [mountainBoss];
  mountainState.player.x = 80;
  stepGame(mountainState, neutral, 0.01);
  expect(mountainBoss.bossAttackMode).toBe("charge");
});

test("an uncovered lightning strike weakens the hero without ending the run", () => {
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  const boss = runtimeEnemy(
    LEVELS[SKY_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = 10_000;
  boss.homeX = boss.x;
  boss.bossAttackCount = 2;
  boss.attackCooldown = 0;
  state.enemies = [boss];
  state.player.x = boss.x - 500;
  state.player.size = "large";
  state.player.height = 72;
  state.player.y = LEVELS[SKY_LEVEL_INDEX]!.groundY - state.player.height;
  state.player.grounded = true;

  stepGame(state, neutral, 0.01);
  for (let frame = 0; frame < 111; frame += 1) {
    stepGame(state, neutral, 0.01);
  }
  stepGame(state, neutral, 0.01);

  expect(state.player.size).toBe("small");
  expect(state.ending).toBe("none");
  expect(state.campaign.lives).toBe(3);
});

test.each([
  [0, "charge"],
  [1, "fire"],
  [2, "electric"],
  [2, "dive", 1],
  [3, "snow"],
  [SKY_LEVEL_INDEX, "lightning", 0],
  [SKY_LEVEL_INDEX, "electric", 1],
  [FINAL_LEVEL_INDEX, "fire"],
  [FINAL_LEVEL_INDEX, "jump", 1],
] as const)(
  "chapter %i schedules its signature boss attack",
  (levelIndex, attack, attackCount = 0) => {
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    const definition = LEVELS[levelIndex]!.enemies.find(
      (enemy) => enemy.kind === "boss",
    )!;
    const boss = runtimeEnemy(definition);
    boss.x = 600;
    boss.homeX = 600;
    boss.visible = true;
    boss.introPlayed = true;
    boss.bossAttackCount = attackCount;
    boss.attackCooldown = 0;
    state.enemies = [boss];
    state.player.x = 80;

    stepGame(state, neutral, 0.01);

    expect(boss.bossAttackMode).toBe(attack);
    expect(boss.windupSeconds).toBeGreaterThan(0);
  },
);

test("meadow boss stays still and takes one hit per recovery phase", () => {
  const state = createGameState();
  const boss = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = boss.homeX = 1100;
  boss.visible = true;
  boss.introPlayed = true;
  boss.attackCooldown = 1.2;
  boss.vulnerableSeconds = 1;
  boss.damagedDuringRecovery = false;
  state.enemies = [boss];
  state.player.x = 1400;
  state.player.y = 100;

  stepGame(state, neutral, 0.05);
  expect(boss.x).toBe(1100);

  const initialHealth = boss.health;
  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(initialHealth - 1);
  expect(boss.damagedDuringRecovery).toBe(true);

  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(initialHealth - 1);

  boss.vulnerableSeconds = 0;
  boss.bossAttackMode = "charge";
  boss.specialAttackSeconds = 0.01;
  state.projectiles = [];
  stepGame(state, neutral, 0.05);
  expect(boss.bossAttackMode).toBe("none");
  expect(boss.damagedDuringRecovery).toBe(false);
  expect(boss.vulnerableSeconds).toBeGreaterThan(0);

  state.projectiles = [
    { x: boss.x + 10, y: boss.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(boss.health).toBe(initialHealth - 2);
});

test.each(LEVELS.map((_, index) => index))(
  "boss on level %i stays still throughout its recovery window",
  (levelIndex) => {
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = boss.homeX = 410;
    boss.y = 188;
    boss.homeY = 188;
    boss.direction = 1;
    boss.speed = 190;
    boss.visible = true;
    boss.introPlayed = true;
    boss.attackCooldown = 3;
    boss.vulnerableSeconds = 1;
    boss.specialAttackSeconds = 0;
    boss.bossAttackMode = "none";
    state.enemies = [boss];
    state.player.x = 80;
    state.bossArenaCameraX = 0;
    state.bossMinionSpawnSeconds = 100;

    stepGame(state, neutral, 0.1);

    expect(boss.x).toBe(410);
    expect(boss.y).toBe(188);
    expect(boss.vulnerableSeconds).toBeCloseTo(0.95);
  },
);

test("charge and dive attacks end in a punishable recovery", () => {
  const chargeState = createGameState();
  const charge = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  charge.x = 600;
  charge.homeX = (VIEW_WIDTH - charge.width) / 2;
  charge.patrolDistance = VIEW_WIDTH - charge.width;
  charge.introPlayed = true;
  charge.attackCooldown = 0;
  chargeState.enemies = [charge];
  chargeState.bossArenaCameraX = 0;
  chargeState.cameraX = 0;
  chargeState.player.x = 80;
  chargeState.player.y = -1000;
  chargeState.hurtCooldown = 100;
  stepGame(chargeState, neutral, 0.01);
  for (let frame = 0; frame < 16; frame += 1) {
    stepGame(chargeState, neutral, 0.05);
  }
  expect(charge.specialAttackSeconds).toBeGreaterThan(0);
  for (let frame = 0; frame < 30; frame += 1) {
    stepGame(chargeState, neutral, 0.05);
  }
  expect(charge.bossAttackMode).toBe("none");
  expect(charge.vulnerableSeconds).toBeGreaterThan(0);
  expect(charge.x).toBeLessThanOrEqual(VIEW_WIDTH - charge.width);

  const diveState = createGameState();
  diveState.campaign.levelIndex = 1;
  const dive = runtimeEnemy(
    LEVELS[1]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  dive.x = 600;
  dive.homeX = (VIEW_WIDTH - dive.width) / 2;
  dive.patrolDistance = VIEW_WIDTH - dive.width;
  dive.introPlayed = true;
  dive.bossAttackCount = 1;
  dive.attackCooldown = 0;
  diveState.enemies = [dive];
  diveState.bossArenaCameraX = 0;
  diveState.cameraX = 0;
  diveState.player.x = 1200;
  stepGame(diveState, neutral, 0.01);
  expect(dive.bossAttackMode).toBe("dive");
  for (let frame = 0; frame < 17; frame += 1) {
    stepGame(diveState, neutral, 0.05);
  }
  expect(dive.specialAttackSeconds).toBeGreaterThan(0);
  dive.attackStartX = dive.x;
  dive.attackTargetX = 900;
  dive.specialAttackSeconds = 0.05;
  stepGame(diveState, neutral, 0.1);
  expect(dive.x).toBe(VIEW_WIDTH - dive.width);
  expect(dive.y).toBe(dive.homeY);
  expect(dive.bossAttackMode).toBe("none");
  expect(dive.vulnerableSeconds).toBeGreaterThan(0);

  const mountainState = createGameState();
  mountainState.campaign.levelIndex = 3;
  const mountain = runtimeEnemy(
    LEVELS[3]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  mountain.x = mountain.homeX = 600;
  mountain.bossAttackMode = "charge";
  mountain.specialAttackSeconds = 0.01;
  mountainState.enemies = [mountain];
  mountainState.player.x = 1000;
  stepGame(mountainState, neutral, 0.05);
  expect(mountain.bossAttackMode).toBe("none");
  expect(mountain.vulnerableSeconds).toBeGreaterThan(0);
});

test.each([
  [0, "charge"],
  [1, "dive"],
  [2, "dive"],
  [3, "charge"],
  [4, "lightning"],
  [FINAL_LEVEL_INDEX, "lightning"],
] as const)(
  "boss chapter %i opens one recovery after %s",
  (levelIndex, mode) => {
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = 600;
    boss.homeX = 600;
    boss.bossAttackMode = mode;
    boss.specialAttackSeconds = 0.01;
    boss.attackTargetX = 10_000;
    state.enemies = [boss];

    stepGame(state, neutral, 0.05);

    expect(boss.bossAttackMode).toBe("none");
    expect(boss.vulnerableSeconds).toBe(BOSS_VULNERABLE_SECONDS);
    expect(boss.damagedDuringRecovery).toBe(false);
  },
);

test.each([
  [1, "charge"],
  [0, "dive"],
  [1, "lightning"],
] as const)(
  "a %s boss does not recover from another chapter's %s attack",
  (levelIndex, mode) => {
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = boss.homeX = 600;
    boss.bossAttackMode = mode;
    boss.specialAttackSeconds = 0.01;
    state.enemies = [boss];

    stepGame(state, neutral, 0.05);

    expect(boss.bossAttackMode).toBe("none");
    expect(boss.vulnerableSeconds).toBe(0);
  },
);

test.each([
  [2, "electric", false],
  [4, "electric", false],
  [3, "snow", false],
  [FINAL_LEVEL_INDEX, "fire", false],
] as const)(
  "chapter %i opens recovery after its configured %s attack: %s",
  (levelIndex, mode, shouldRecover) => {
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = boss.homeX = 600;
    boss.bossAttackMode = mode;
    boss.windupSeconds = 0.01;
    boss.attackCooldown = 2;
    boss.attackTargetX = state.player.x + state.player.width / 2;
    boss.attackTargetY = state.player.y + state.player.height / 2;
    state.enemies = [boss];

    stepGame(state, neutral, 0.05);

    expect(boss.vulnerableSeconds).toBe(
      shouldRecover ? BOSS_VULNERABLE_SECONDS : 0,
    );
    if (shouldRecover) {
      expect(boss.attackCooldown).toBe(BOSS_VULNERABLE_SECONDS + 0.5);
    }
  },
);

test.each([
  [1, "dive", null, 0.95],
  [1, "dive", 600, 0.95],
  [FINAL_LEVEL_INDEX, "jump", null, 1.05],
  [FINAL_LEVEL_INDEX, "jump", 600, 1.05],
] as const)(
  "boss chapter %i launches its %s attack inside the selected arena",
  (levelIndex, mode, arenaLeft, duration) => {
    const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = boss.homeX = 600;
    boss.bossAttackMode = mode;
    boss.windupSeconds = 0.01;
    state.bossArenaCameraX = arenaLeft;
    state.enemies = [boss];
    state.player.x = 100;

    stepGame(state, neutral, 0.05);

    expect(boss.specialAttackSeconds).toBe(duration);
    expect(boss.attackTargetX).toBeGreaterThanOrEqual(arenaLeft ?? 0);
    expect(boss.attackTargetX + boss.width).toBeLessThanOrEqual(
      (arenaLeft ?? 0) + VIEW_WIDTH,
    );
  },
);

test("a boss charge can target the player before the arena camera locks", () => {
  const state = createGameState();
  const boss = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = boss.homeX = 600;
  boss.bossAttackMode = "charge";
  boss.windupSeconds = 0.01;
  state.enemies = [boss];
  state.player.x = 100;

  stepGame(state, neutral, 0.05);

  expect(boss.specialAttackSeconds).toBeGreaterThan(0);
  expect(boss.attackTargetX).toBeGreaterThanOrEqual(0);
});

test.each([
  [2, "electric", 0],
  [3, "snow", 0],
  [4, "electric", 1],
  [FINAL_LEVEL_INDEX, "fire", 0],
] as const)(
  "boss chapter %i fires a correctly moving %s projectile",
  (levelIndex, kind, attackCount) => {
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = 600;
    boss.homeX = 600;
    boss.bossAttackCount = attackCount;
    boss.attackCooldown = 0;
    state.enemies = [boss];
    state.player.x = 80;

    stepGame(state, neutral, 0.01);
    const telegraphedX = boss.attackTargetX;
    const telegraphedY = boss.attackTargetY;
    state.player.x = 380;
    state.player.y -= 100;
    state.player.grounded = false;
    for (let frame = 0; frame < 17; frame += 1) {
      stepGame(state, neutral, 0.05);
    }

    const projectile = state.enemyProjectiles.find(
      (shot) => shot.kind === kind,
    );
    expect(projectile).toBeDefined();
    if (kind === "electric") {
      expect(projectile!.velocityY).toBe(0);
      const flightSeconds = Math.max(
        0.35,
        Math.min(1.8, Math.abs(telegraphedX - projectile!.x) / 360),
      );
      expect(projectile!.x + projectile!.velocityX * flightSeconds).toBeCloseTo(
        telegraphedX,
        5,
      );
      expect(projectile!.y).toBeCloseTo(telegraphedY, 5);
      const startX = projectile!.x;
      stepGame(state, neutral, 0.01);
      expect(projectile!.x).toBeLessThan(startX);
      expect(projectile!.velocityY).toBe(0);
    } else {
      expect(projectile!.velocityY).toBeLessThan(0);
      const flightSeconds = Math.max(
        0.35,
        Math.min(1.8, Math.abs(telegraphedX - projectile!.x) / 360),
      );
      expect(projectile!.x + projectile!.velocityX * flightSeconds).toBeCloseTo(
        telegraphedX,
        5,
      );
      expect(
        Math.abs(
          projectile!.y +
            projectile!.velocityY * flightSeconds +
            (PROJECTILE_GRAVITY * 0.55 * flightSeconds ** 2) / 2 -
            telegraphedY,
        ),
      ).toBeLessThan(3);
    }
  },
);

test("final boss lightning lets a hero shelter on a corner platform", () => {
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  const boss = runtimeEnemy(
    LEVELS[FINAL_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  const shelter = LEVELS[FINAL_LEVEL_INDEX]!.bossShelters[0]!;
  boss.x = shelter.x + 350;
  boss.homeX = boss.x;
  boss.bossAttackCount = 2;
  boss.attackCooldown = 0;
  state.enemies = [boss];
  state.player.x = shelter.x + shelter.width / 2 - state.player.width / 2;
  state.player.size = "large";
  state.player.height = 72;
  state.player.y = shelter.y - state.player.height;
  state.player.grounded = true;

  stepGame(state, neutral, 0.01);
  expect(boss.bossAttackMode).toBe("lightning");
  expect(boss.windupSeconds).toBeGreaterThan(0);
  expect(boss.attackTargetX).toBeCloseTo(
    state.player.x + state.player.width / 2,
  );
  for (let frame = 0; frame < 111; frame += 1) {
    stepGame(state, neutral, 0.01);
  }
  stepGame(state, neutral, 0.01);

  expect(boss.attackHit).toBe(true);
  expect(boss.vulnerableSeconds).toBe(0);
  expect(state.campaign.lives).toBe(3);
  expect(state.player.size).toBe("fire");
  boss.specialAttackSeconds = 0.01;
  boss.attackHit = true;
  stepGame(state, neutral, 0.02);
  expect(boss.bossAttackMode).toBe("none");
  expect(boss.attackCooldown).toBe(BOSS_VULNERABLE_SECONDS + 0.48);
  expect(boss.vulnerableSeconds).toBe(BOSS_VULNERABLE_SECONDS);
});

test("a final boss leap crosses the arena and turns toward its target", () => {
  const state = createGameState(0, {
    levelIndex: FINAL_LEVEL_INDEX,
    checkpointIndex: 0,
  });
  const boss = runtimeEnemy(
    LEVELS[FINAL_LEVEL_INDEX]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = VIEW_WIDTH - boss.width - 24;
  boss.homeX = (VIEW_WIDTH - boss.width) / 2;
  boss.patrolDistance = VIEW_WIDTH - boss.width;
  boss.bossAttackCount = 1;
  boss.attackCooldown = 0;
  state.enemies = [boss];
  state.bossArenaCameraX = 0;
  state.cameraX = 0;
  state.player.x = 100;

  stepGame(state, neutral, 0.01);
  for (let frame = 0; frame < 17; frame += 1) stepGame(state, neutral, 0.05);
  expect(boss.bossAttackMode).toBe("jump");
  expect(boss.specialAttackSeconds).toBeGreaterThan(0);
  expect(boss.direction).toBe(-1);
  const startX = boss.x;
  stepGame(state, neutral, 0.05);
  expect(boss.x).toBeLessThan(startX);
  for (let frame = 0; frame < 22; frame += 1) stepGame(state, neutral, 0.05);
  expect(boss.bossAttackMode).toBe("none");
  expect(boss.y).toBe(boss.homeY);
});

test("a lethal lightning strike starts the ordinary checkpoint death flow", () => {
  const state = createGameState();
  state.campaign.levelIndex = 4;
  state.campaign.lives = 1;
  const boss = runtimeEnemy(
    LEVELS[4]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = 10_000;
  boss.homeX = boss.x;
  boss.bossAttackCount = 2;
  boss.attackCooldown = 0;
  state.enemies = [boss];
  state.player.x = boss.x - 500;
  state.player.size = "small";
  state.player.height = 42;
  state.player.y = LEVELS[SKY_LEVEL_INDEX]!.groundY - 42;
  state.player.grounded = true;

  stepGame(state, neutral, 0.01);
  for (let frame = 0; frame < 111; frame += 1) {
    stepGame(state, neutral, 0.01);
  }
  stepGame(state, neutral, 0.01);

  expect(state.ending).toBe("death");
  expect(state.campaign.status).toBe("playing");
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
  expect(walkerState.defeatedEnemies).toHaveLength(1);
  expect(walkerState.defeatedEnemies[0]!.defeatTimeRemaining).toBe(0.48);
  expect(walkerState.enemyDefeats).toBe(1);
  expect(walkerState.score).toBe(SCORE_VALUES.enemy);
  expect(walkerState.campaign.lives).toBe(3);
  expect(walkerState.player.velocityY).toBeLessThan(0);
  const knockedBack = walkerState.defeatedEnemies[0]!;
  const defeatedStartX = knockedBack.x;
  const defeatedStartY = knockedBack.y;
  stepGame(walkerState, neutral, 0.05);
  expect(knockedBack.x).not.toBe(defeatedStartX);
  expect(knockedBack.y).toBeLessThan(defeatedStartY);
  for (let frame = 0; frame < 10; frame += 1) {
    stepGame(walkerState, neutral, 0.05);
  }
  expect(walkerState.defeatedEnemies).toHaveLength(0);
  expect(walkerState.enemyDefeats).toBe(1);

  const bossState = createGameState();
  bossState.campaign.levelIndex = FINAL_LEVEL_INDEX;
  bossState.enemies = LEVELS[FINAL_LEVEL_INDEX]!.enemies.map(runtimeEnemy);
  const boss = bossState.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.vulnerableSeconds = 1;
  bossState.player.x = boss.x - bossState.player.width - 5;
  bossState.player.y = boss.y - bossState.player.height - 1;
  bossState.player.grounded = false;
  bossState.player.velocityY = 100;
  stepGame(bossState, { ...neutral, right: true }, 0.05);
  expect(boss.health).toBe(boss.maxHealth - 1);
  expect(boss.flashSeconds).toBe(0.55);
  expect(bossState.campaign.lives).toBe(3);
});

test("stomping a walker from its right side removes it safely", () => {
  const state = createGameState();
  const walker = state.enemies[0]!;
  walker.x = 600;
  walker.homeX = walker.x;
  state.enemies = [walker];
  state.player.x = walker.x + walker.width - 20;
  state.player.y = walker.y - state.player.height - 1;
  state.player.grounded = false;
  state.player.velocityY = 100;

  stepGame(state, neutral, 0.05);

  expect(state.enemies).not.toContain(walker);
  expect(state.campaign.lives).toBe(3);
  expect(state.player.velocityY).toBeLessThan(0);
});

test("stomping a walker from its left side removes it safely", () => {
  const state = createGameState();
  const walker = state.enemies[0]!;
  walker.x = 600;
  walker.homeX = walker.x;
  state.enemies = [walker];
  state.player.x = walker.x - state.player.width + 20;
  state.player.y = walker.y - state.player.height - 1;
  state.player.grounded = false;
  state.player.velocityY = 100;

  stepGame(state, neutral, 0.05);

  expect(state.enemies).not.toContain(walker);
  expect(state.campaign.lives).toBe(3);
  expect(state.player.velocityY).toBeLessThan(0);
});

test("stomping the stationary meadow boss during its windup damages it", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.x = boss.homeX = 600;
  boss.visible = true;
  boss.introPlayed = true;
  boss.bossAttackCount = 1;
  boss.bossAttackMode = "charge";
  boss.windupSeconds = 0.8;
  boss.vulnerableSeconds = 0.8;
  boss.attackCooldown = 1.8;
  state.player.x = boss.x - state.player.width - 5;
  state.player.y = boss.y - state.player.height - 1;
  state.player.grounded = false;
  state.player.velocityY = 100;

  stepGame(state, { ...neutral, right: true }, 0.05);

  expect(boss.health).toBe(boss.maxHealth - 1);
  expect(boss.damagedDuringRecovery).toBe(true);
  expect(state.player.velocityY).toBeLessThan(0);
});

test("a meadow boss charge hurts the player instead of only pushing them", () => {
  const state = createGameState();
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.x = 1100;
  boss.homeX = 1100;
  boss.visible = true;
  boss.introPlayed = true;
  boss.bossAttackMode = "charge";
  boss.specialAttackSeconds = 0.5;
  boss.direction = 1;
  state.player.x = 1150;
  state.player.y = boss.y + boss.height - state.player.height - 1;
  state.player.grounded = true;
  const livesBefore = state.campaign.lives;

  stepGame(state, neutral, 0.05);

  expect(state.campaign.lives).toBe(livesBefore - 1);
  expect(state.hurtCooldown).toBeGreaterThan(0);
  expect(state.player.velocityY).toBeLessThan(0);
});

test.each(LEVELS.map((level, levelIndex) => [level.name, levelIndex] as const))(
  "stomping an invulnerable %s boss is safe and turns it toward the hero",
  (_name, levelIndex) => {
    const level = LEVELS[levelIndex]!;
    const state = createGameState(0, {
      levelIndex,
      checkpointIndex: level.checkpoints.length - 1,
    });
    const boss = runtimeEnemy(
      level.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.x = 600;
    boss.homeX = 600;
    boss.direction = -1;
    boss.attackCooldown = 100;
    state.enemies = [boss];
    state.bossArenaCameraX = 0;
    state.player.size = "large";
    state.player.height = 72;
    state.player.x = boss.x + boss.width / 2;
    state.player.y = boss.y - state.player.height - 1;
    state.player.grounded = false;
    state.player.velocityY = 100;
    const lives = state.campaign.lives;

    stepGame(state, neutral, 0.05);

    expect(state.campaign.lives).toBe(lives);
    expect(state.player.size).toBe("large");
    expect(boss.health).toBe(boss.maxHealth);
    expect(boss.direction).toBe(1);
    expect(state.player.velocityY).toBeLessThan(0);
  },
);

test("projectile knockback sends a defeated enemy away from the shot", () => {
  const state = createGameState();
  const walker = state.enemies[0]!;
  walker.health = 1;
  state.player.x = 700;
  state.projectiles = [
    {
      x: walker.x + walker.width / 2,
      y: walker.y + walker.height / 2,
      velocityX: -560,
      velocityY: 0,
    },
  ];

  stepGame(state, neutral, 0);

  expect(state.enemies).not.toContain(walker);
  expect(state.defeatedEnemies[0]!.defeatVelocityX).toBe(-220);
});

test("ignores defeated bosses, damages side contact, and ends after a fatal hit", () => {
  const defeated = createGameState();
  defeated.campaign.levelIndex = FINAL_LEVEL_INDEX;
  defeated.enemies = [
    {
      ...runtimeEnemy(
        LEVELS[FINAL_LEVEL_INDEX]!.enemies.find(
          (enemy) => enemy.kind === "boss",
        )!,
      ),
      health: 0,
    },
  ];
  stepGame(defeated, neutral, 0.01);
  expect(defeated.enemies).toHaveLength(1);
  expect(defeated.enemies.some((enemy) => enemy.kind === "boss")).toBe(true);

  const blocked = createGameState();
  blocked.campaign.levelIndex = FINAL_LEVEL_INDEX;
  blocked.enemies = [
    runtimeEnemy(
      LEVELS[FINAL_LEVEL_INDEX]!.enemies.find(
        (enemy) => enemy.kind === "boss",
      )!,
    ),
  ];
  const boss = blocked.enemies[0]!;
  boss.x = 600;
  boss.homeX = 600;
  boss.visible = true;
  boss.introPlayed = true;
  boss.attackCooldown = 100;
  blocked.bossArenaCameraX = 0;
  blocked.player.size = "small";
  blocked.player.height = 42;
  blocked.player.y = GROUND_Y - 42;
  blocked.player.x = boss.x - blocked.player.width - 1;
  const livesBeforeBossTouch = blocked.campaign.lives;
  stepGame(blocked, { ...neutral, right: true }, 0.05);
  expect(blocked.campaign.lives).toBe(livesBeforeBossTouch - 1);

  const fatal = createGameState();
  fatal.campaign.lives = 1;
  const enemy = fatal.enemies[0]!;
  enemy.x = fatal.player.x + 10;
  enemy.homeX = enemy.x;
  enemy.y = GROUND_Y - enemy.height;
  stepGame(fatal, neutral, 0.01);
  expect(fatal.ending).toBe("death");
  finishDeathAnimation(fatal);
  expect(fatal.campaign.status).toBe("game-over");
});

test("smashing a brick reveals separate coins without awarding points", () => {
  const level = LEVELS[0]!;
  for (const hasCoins of [false, true]) {
    const state = createGameState();
    state.enemies = [];
    const brick = level.bricks.find((item) => item.coins > 0 === hasCoins)!;
    state.player.size = "large";
    state.player.height = 88;
    state.player.x = brick.x;
    state.player.y = brick.y + brick.height + 1;
    state.player.grounded = false;

    stepGame(state, { ...neutral, jump: true }, 0.05);

    expect(state.brokenBricks).toContain(brick.id);
    expect(state.score).toBe(0);
    expect(
      state.coinPickups.filter((coin) =>
        coin.id.startsWith(`${brick.id}-coin`),
      ),
    ).toHaveLength(brick.coins);
    expect(state.particles).toHaveLength(4);
    const particleX = state.particles[0]!.x;
    stepGame(state, neutral, 0.05);
    expect(state.particles[0]!.x).not.toBe(particleX);
    expect(state.particles[0]!.remainingSeconds).toBeLessThan(0.7);
  }
});

test("collecting a revealed coin awards points once", () => {
  const state = createGameState();
  state.enemies = [];
  const brick = LEVELS[0]!.bricks.find((item) => item.coins > 0)!;
  state.player.size = "large";
  state.player.height = 88;
  state.player.x = brick.x;
  state.player.y = brick.y + brick.height + 1;
  state.player.grounded = false;
  stepGame(state, { ...neutral, jump: true }, 0.05);

  const coin = state.coinPickups.find((pickup) =>
    pickup.id.startsWith(`${brick.id}-coin`),
  )!;
  state.coinPickups = [coin];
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
  state.enemyDefeats = 2;
  const enemy = state.enemies[0]!;
  state.enemies = [enemy];
  enemy.health = 2;
  enemy.x = 500;
  enemy.homeX = enemy.x;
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
  expect(state.enemyDefeats).toBe(3);
  expect(state.campaign.lives).toBe(4);
});

test("enemy extra lives stop at the campaign life cap", () => {
  const state = createGameState();
  const enemy = state.enemies[0]!;
  state.enemies = [enemy];
  state.enemyDefeats = 2;
  state.campaign.lives = 6;
  enemy.x = 500;
  enemy.homeX = enemy.x;
  state.projectiles = [
    { x: enemy.x + 10, y: enemy.y + 10, velocityX: 0, velocityY: 0 },
  ];

  stepGame(state, neutral, 0);

  expect(state.enemyDefeats).toBe(3);
  expect(state.campaign.lives).toBe(6);
});

test("flag height sets a bounded classic-style score bonus", () => {
  expect(flagBonusForHeight(0)).toBe(100);
  expect(flagBonusForHeight(FLAGPOLE_HEIGHT * 0.2)).toBe(400);
  expect(flagBonusForHeight(FLAGPOLE_HEIGHT * 0.4)).toBe(800);
  expect(flagBonusForHeight(FLAGPOLE_HEIGHT * 0.6)).toBe(2000);
  expect(flagBonusForHeight(FLAGPOLE_HEIGHT * 0.8)).toBe(5000);
  expect(flagBonusForHeight(FLAGPOLE_HEIGHT * 2)).toBe(5000);
  expect(flagBonusForHeight(Number.NaN)).toBe(100);
});

test("flag, castle entry, and then time tally complete a level", () => {
  const state = createGameState();
  state.reducedMotion = true;
  state.enemies = [];
  state.player.x = LEVELS[0]!.exitX;
  state.player.y = LEVELS[0]!.groundY - state.player.height - FLAGPOLE_HEIGHT;
  state.campaign.remainingSeconds = 12.2;

  stepGame(state, neutral, 0);

  expect(state.ending).toBe("flag");
  expect(state.timeBonusActive).toBe(false);
  expect(state.flagBonusPoints).toBe(5000);
  expect(state.score).toBe(5000);
  expect(state.campaign.levelIndex).toBe(0);
  expect(state.campaign.remainingSeconds).toBe(13);

  stepGame(state, neutral, 0.05);
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("slide");
  stepGame(state, neutral, 0.05);
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("castle");
  expect(state.timeBonusActive).toBe(false);
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("timeBonus");
  expect(state.timeBonusActive).toBe(true);
  expect(state.score).toBe(5000);
  expect(state.campaign.levelIndex).toBe(0);
  const playerX = state.player.x;

  stepGame(state, neutral, 1 / TIME_BONUS_SECONDS_PER_SECOND);
  expect(state.score).toBe(5000 + SCORE_VALUES.remainingSecond);
  expect(state.timeBonusPoints).toBe(SCORE_VALUES.remainingSecond);
  expect(state.campaign.remainingSeconds).toBe(12);
  expect(state.player.x).toBe(playerX);

  const elapsedBeforeFinalTally = state.elapsedSeconds;
  stepGame(state, neutral, 12 / TIME_BONUS_SECONDS_PER_SECOND);

  expect(state.timeBonusActive).toBe(false);
  expect(state.elapsedSeconds).toBeCloseTo(
    elapsedBeforeFinalTally + 12 / TIME_BONUS_SECONDS_PER_SECOND,
  );
  expect(state.score).toBe(5000 + 13 * SCORE_VALUES.remainingSecond);
  expect(state.timeBonusPoints).toBe(13 * SCORE_VALUES.remainingSecond);
  expect(state.campaign.levelIndex).toBe(1);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
});

test("entering the final chapter keeps its boss hidden until the flag is passed", () => {
  const state = createGameState();
  state.campaign.levelIndex = SKY_LEVEL_INDEX;
  state.campaign.lives = 1;
  state.campaign.remainingSeconds = 0;
  state.player.x = LEVELS[SKY_LEVEL_INDEX]!.exitX;
  state.enemies = [];

  stepGame(state, neutral, 0);
  finishLevelAnimation(state);

  expect(state.campaign.levelIndex).toBe(FINAL_LEVEL_INDEX);
  expect(state.campaign.lives).toBe(3);
  expect(state.enemies.length).toBeGreaterThanOrEqual(22);
  expect(
    state.enemies.some((enemy) => enemy.visible && enemy.kind !== "burrower"),
  ).toBe(true);
  expect(state.enemies.find((enemy) => enemy.kind === "boss")).toMatchObject({
    health: 9,
    visible: false,
  });
  const level = LEVELS[FINAL_LEVEL_INDEX]!;
  state.campaign.checkpointIndex = level.checkpoints.length - 1;
  state.cameraX = level.checkpoints.at(-1)!.x + 41;
  const arenaCameraX = state.cameraX;
  stepGame(state, neutral, 0.01);
  const revealedBoss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  expect(revealedBoss.visible).toBe(true);
  expect(state.bossArenaCameraX).toBe(arenaCameraX);
  expect(state.cameraX).toBe(arenaCameraX);
});

test("sky boss entrance clears enemies just outside the arena that can wander in", () => {
  const level = LEVELS[SKY_LEVEL_INDEX]!;
  const state = createGameState(0, {
    levelIndex: SKY_LEVEL_INDEX,
    checkpointIndex: level.checkpoints.length - 1,
  });
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  const lastCheckpoint = level.checkpoints.at(-1)!;
  const arenaLeft = lastCheckpoint.x + 41;
  const arenaIntruder = runtimeEnemy(
    level.enemies.find((enemy) => enemy.kind !== "boss")!,
  );
  arenaIntruder.x = arenaLeft + VIEW_WIDTH + 8;
  arenaIntruder.homeX = arenaIntruder.x;
  arenaIntruder.patrolDistance = 80;
  state.enemies.push(arenaIntruder);
  state.player.x = lastCheckpoint.x + 280;
  state.cameraX = arenaLeft;

  stepGame(state, neutral, 0.01);

  expect(boss.visible).toBe(true);
  expect(state.bossArenaCameraX).toBe(arenaLeft);
  expect(state.enemies).not.toContain(arenaIntruder);
  expect(
    state.enemies.some(
      (enemy) =>
        enemy.kind !== "boss" &&
        enemy.kind !== "boss-air-minion" &&
        enemy.kind !== "boss-ground-minion" &&
        enemy.x < arenaLeft + VIEW_WIDTH &&
        enemy.x + enemy.width > arenaLeft,
    ),
  ).toBe(false);
});

test("final boss keeps one alternating two-hit helper and respawns it", () => {
  const level = LEVELS[FINAL_LEVEL_INDEX]!;
  const state = createGameState(0, {
    levelIndex: FINAL_LEVEL_INDEX,
    checkpointIndex: level.checkpoints.length - 1,
  });
  const boss = state.enemies.find((enemy) => enemy.kind === "boss")!;
  boss.visible = true;
  boss.introPlayed = true;
  state.bossArenaCameraX = boss.x - VIEW_WIDTH / 2;
  state.cameraX = state.bossArenaCameraX;
  state.player.x = state.cameraX + 800;
  state.player.size = "fire";
  state.player.height = 88;
  state.player.y = level.groundY - state.player.height;
  state.player.grounded = true;
  state.campaign.lives = 100;
  const advance = (seconds: number) => {
    for (let frame = 0; frame < Math.ceil(seconds / 0.05); frame += 1)
      stepGame(state, neutral, 0.05);
  };

  state.bossMinionSpawnSeconds = 1.5;
  advance(1.6);
  const air = state.enemies.find((enemy) => enemy.kind === "boss-air-minion")!;
  expect(air).toMatchObject({ health: 2, maxHealth: 2 });
  expect(air.x - state.bossArenaCameraX!).toBeLessThan(10);
  expect(air.direction).toBe(1);
  expect(air.attackCooldown).toBeGreaterThanOrEqual(3);
  air.x = air.homeX - air.patrolDistance / 2 - 1;
  air.attackCooldown = 0;
  stepGame(state, neutral, 0.01);
  expect(air.direction).toBe(1);
  expect(air.specialAttackSeconds).toBeGreaterThan(0);
  advance(0.73);
  expect(air.specialAttackSeconds).toBeGreaterThan(0);
  expect(BOSS_AIR_MINION_ATTACK_SECONDS).toBeGreaterThan(0.72);
  advance(0.5);
  expect(air.specialAttackSeconds).toBe(0);
  expect(air.attackCooldown).toBeCloseTo(2.35);
  air.x = air.homeX + air.patrolDistance / 2 + 1;
  air.attackCooldown = 10;
  stepGame(state, neutral, 0.01);
  expect(air.direction).toBe(-1);

  state.projectiles = [];
  state.player.y = -1000;
  state.player.grounded = false;
  advance(4);
  expect(
    state.enemies.filter(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ),
  ).toHaveLength(1);
  state.enemies = state.enemies.filter((enemy) => enemy !== air);
  advance(2.5);
  const ground = state.enemies.find(
    (enemy) => enemy.kind === "boss-ground-minion",
  )!;
  expect(ground).toMatchObject({ health: 2, maxHealth: 2 });
  expect(ground.x - state.bossArenaCameraX!).toBeLessThan(10);
  expect(ground.direction).toBe(1);
  expect(ground.attackCooldown).toBeGreaterThanOrEqual(3);
  ground.x = ground.homeX - ground.patrolDistance / 2 - 20;
  ground.attackCooldown = 10;
  stepGame(state, neutral, 0.01);
  expect(ground.direction).toBe(1);
  ground.x = ground.homeX + ground.patrolDistance / 2 + 200;
  ground.attackCooldown = 10;
  stepGame(state, neutral, 0.01);
  expect(ground.direction).toBe(-1);
  ground.attackCooldown = 0;
  state.player.x = ground.x - 100;
  stepGame(state, neutral, 0.01);
  expect(ground.direction).toBe(-1);
  expect(ground.specialAttackSeconds).toBeGreaterThan(0);
  ground.specialAttackSeconds = 0;
  ground.attackCooldown = 0;
  state.player.x = ground.x + 100;
  stepGame(state, neutral, 0.01);
  expect(ground.direction).toBe(1);
  expect(ground.specialAttackSeconds).toBeGreaterThan(0);
  advance(0.63);
  expect(ground.attackCooldown).toBe(2.4);
  ground.x = ground.homeX = state.cameraX + 80;

  state.projectiles = [
    { x: ground.x + 10, y: ground.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(ground.health).toBe(1);
  state.projectiles = [
    { x: ground.x + 10, y: ground.y + 20, velocityX: 0, velocityY: 0 },
  ];
  stepGame(state, neutral, 0);
  expect(state.enemies).not.toContain(ground);

  advance(4);
  expect(
    state.enemies.filter(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ),
  ).toHaveLength(1);
  expect(
    state.enemies.filter((enemy) => enemy.kind === "boss-air-minion"),
  ).toHaveLength(1);
  state.enemies = state.enemies.filter((enemy) => enemy !== ground);
  advance(2.5);
  expect(
    state.enemies.filter(
      (enemy) =>
        enemy.kind === "boss-air-minion" || enemy.kind === "boss-ground-minion",
    ),
  ).toHaveLength(1);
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

test("a timer reaching zero outside the finish tally does not advance the campaign", () => {
  const state = createGameState();
  state.timeBonusActive = true;
  state.campaign.remainingSeconds = 1;

  stepGame(state, neutral, 1 / TIME_BONUS_SECONDS_PER_SECOND);

  expect(state.timeBonusActive).toBe(false);
  expect(state.ending).toBe("none");
  expect(state.campaign.levelIndex).toBe(0);
});

test("moving boats travel back and forth and carry a player standing on them", () => {
  const state = createGameState();
  state.movingPlatforms = [
    {
      id: "test-boat",
      x: 100,
      fromX: 100,
      toX: 110,
      y: 400,
      width: 120,
      speed: 80,
      direction: 1,
    },
  ];
  const boat = state.movingPlatforms[0]!;
  state.player.x = boat.x + 20;
  state.player.y = boat.y - state.player.height;
  state.player.grounded = true;
  const startX = state.player.x;

  stepGame(state, neutral, 0.05);

  expect(boat.x).toBeGreaterThan(boat.fromX);
  expect(state.player.x).toBeGreaterThan(startX);

  for (let frame = 0; frame < 10 && boat.direction === 1; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
  expect(boat.x).toBe(boat.toX);
  expect(boat.direction).toBe(-1);
  for (let frame = 0; frame < 10 && boat.direction === -1; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
  expect(boat.x).toBe(boat.fromX);
  expect(boat.direction).toBe(1);
});

test("player form survives chapter transitions while chapter pickups reset", () => {
  const state = createGameState();
  state.player.size = "fire";
  state.player.height = 88;
  state.player.y = LEVELS[0]!.groundY - 88;
  state.score = 700;
  state.collectedGrowth.push(LEVELS[0]!.growthPickups[0]!.id);
  state.campaign.remainingSeconds = 0;
  state.enemies = [];
  state.player.x = LEVELS[0]!.exitX;

  stepGame(state, neutral, 0);
  finishLevelAnimation(state);

  expect(state.campaign.levelIndex).toBe(1);
  expect(state.player.size).toBe("fire");
  expect(state.player.height).toBe(88);
  expect(state.score).toBe(700 + flagBonusForHeight(0));
  expect(state.collectedGrowth).toEqual([]);
  expect(state.enemies).toHaveLength(LEVELS[1]!.enemies.length);

  state.campaign.remainingSeconds = 0;
  state.enemies = [];
  state.player.x = LEVELS[1]!.exitX;
  stepGame(state, neutral, 0);
  finishLevelAnimation(state);
  expect(state.campaign.levelIndex).toBe(2);
  expect(state.player.size).toBe("fire");
  expect(state.player.height).toBe(88);
  expect(
    state.enemies.every((enemy) =>
      ["fish", "jellyfish", "pipe-flower", "boss"].includes(enemy.kind),
    ),
  ).toBe(true);
});

test("boss arena cannot finish before the boss is defeated", () => {
  const state = createGameState();
  state.campaign.levelIndex = FINAL_LEVEL_INDEX;
  state.enemies = [
    runtimeEnemy(
      LEVELS[FINAL_LEVEL_INDEX]!.enemies.find(
        (enemy) => enemy.kind === "boss",
      )!,
    ),
  ];
  const boss = state.enemies[0]!;
  boss.homeX = LEVELS[4]!.exitX - 500;
  boss.x = boss.homeX;
  boss.visible = false;
  boss.introPlayed = true;
  boss.vulnerableSeconds = 2;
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
  state.player.x = LEVELS[FINAL_LEVEL_INDEX]!.exitX;
  stepGame(state, neutral, 0);
  expect(state.campaign.status).toBe("playing");

  boss.visible = true;
  state.player.x = boss.x - 120;
  for (let hit = 0; hit < boss.maxHealth; hit += 1) {
    if (hit > 0) {
      boss.vulnerableSeconds = 2;
      boss.damagedDuringRecovery = false;
    }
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
  state.player.x = LEVELS[FINAL_LEVEL_INDEX]!.exitX;
  stepGame(state, neutral, 0);
  for (
    let frame = 0;
    frame < 80 && state.campaign.status !== "complete";
    frame += 1
  ) {
    stepGame(state, neutral, 0.05);
  }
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
  expect(state.ending).toBe("death");
  finishDeathAnimation(state);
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
  expect(state.projectiles[0]?.y).toBe(
    state.player.y + state.player.height * 0.55,
  );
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

test("scales player and projectile speed and stretches the fire interval", () => {
  const state = createGameState();
  state.player.size = "fire";
  state.player.height = 88;
  stepGame(state, { ...neutral, right: true, shoot: true }, 0.01, 0.75);
  expect(state.player.velocityX).toBe(MOVE_SPEED * 1.35 * 0.75);
  expect(state.projectiles[0]?.velocityX).toBe(560 * 0.75);
  expect(state.fireCooldown).toBeCloseTo(FIRE_INTERVAL / 0.75);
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

test("timer expiry respawns at the start of the level with fresh time", () => {
  const state = createGameState();
  state.player.x = 4480;
  stepGame(state, neutral, 0);
  expect(state.campaign.checkpointIndex).toBe(1);
  state.player.y = 120;
  state.player.height = 42;
  state.player.crouched = true;
  state.projectiles.push({ x: 300, y: 300, velocityX: 1, velocityY: 1 });
  state.fireCooldown = 1;

  stepGame(state, neutral, NORMAL_LEVEL_SECONDS + 1);
  finishDeathAnimation(state);

  expect(state.campaign.lives).toBe(2);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(state.campaign.status).toBe("playing");
  expect(state.campaign.checkpointIndex).toBe(0);
  expect(state.player.x).toBe(LEVELS[0]!.checkpoints[0]!.spawnX);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);
  expect(state.player.height).toBe(56);
  expect(state.player.grounded).toBe(true);
  expect(state.projectiles).toEqual([]);
  expect(state.fireCooldown).toBe(0);
});

test("timer expiry with the final life plays defeat before game over", () => {
  const state = createGameState();
  state.campaign.lives = 1;
  state.player.x = 400;

  stepGame(state, { ...neutral, right: true }, NORMAL_LEVEL_SECONDS + 1);

  expect(state.campaign.status).toBe("playing");
  expect(state.ending).toBe("death");
  expect(state.campaign.lives).toBe(0);
  expect(state.player.x).toBe(400);
  const score = state.score;
  stepGame(state, { ...neutral, right: true }, 0.05);
  expect(state.score).toBe(score);
  finishDeathAnimation(state);
  expect(state.campaign.status).toBe("game-over");
});

test("losing a life plays a short death scene before checkpoint respawn", () => {
  const state = createGameState();
  state.player.x = 4480;
  stepGame(state, neutral, 0);
  state.player.x = 4300;
  expect(losePlayerLife(state)).toBe(true);
  expect(state.campaign.lives).toBe(2);
  expect(state.ending).toBe("death");
  expect(state.player.x).toBe(4300);
  expect(state.campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  const score = state.score;
  for (let frame = 0; frame < 30 && state.ending !== "none"; frame += 1) {
    stepGame(state, { ...neutral, right: true, jump: true }, 0.05);
  }
  expect(state.ending).toBe("none");
  expect(state.player.x).toBe(4480);
  expect(state.player.y + state.player.height).toBe(GROUND_Y);
  expect(state.score).toBe(score);

  state.campaign.lives = 1;
  expect(losePlayerLife(state)).toBe(true);
  expect(state.campaign.lives).toBe(0);
  expect(state.campaign.status).toBe("playing");
  expect(state.ending).toBe("death");
  expect(losePlayerLife(state)).toBe(false);
  for (let frame = 0; frame < 30 && state.ending !== "none"; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
  expect(state.campaign.status).toBe("game-over");
});

test("death animation pauses and resumes without losing its phase", () => {
  const state = createGameState();
  expect(losePlayerLife(state)).toBe(true);
  stepGame(state, neutral, 0.2);
  const playerY = state.player.y;
  expect(pauseGame(state)).toBe(true);
  expect(state.pausedEnding).toBe("death");
  stepGame(state, { ...neutral, right: true }, 1);
  expect(state.player.y).toBe(playerY);
  expect(resumeGame(state)).toBe(true);
  expect(state.ending).toBe("death");
  finishDeathAnimation(state);
  expect(state.campaign.lives).toBe(2);
  expect(state.ending).toBe("none");
});

test("reduced motion shortens the death animation", () => {
  const state = createGameState();
  state.reducedMotion = true;
  expect(losePlayerLife(state)).toBe(true);
  for (let frame = 0; frame < 8 && state.ending !== "none"; frame += 1) {
    stepGame(state, neutral, 0.05);
  }
  expect(state.ending).toBe("none");
  expect(state.campaign.lives).toBe(2);
});

test("reads reduced-motion preference when matchMedia is available", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  try {
    expect(createGameState().reducedMotion).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("cannot lose a life after the campaign has completed", () => {
  const state = createGameState();
  state.campaign.status = "complete";
  expect(losePlayerLife(state)).toBe(false);
  expect(state.campaign.lives).toBe(3);
  expect(state.ending).toBe("none");
});

test("castle transition advances the player with reduced and full motion", () => {
  const state = createGameState();
  state.ending = "castle";
  state.enemies = [];
  const goal = levelGoalLayout(LEVELS[0]!, 0);
  state.player.x = goal.doorEntryX - 100;
  stepGame(state, neutral, 0.05);
  expect(state.player.x).toBeCloseTo(goal.doorEntryX - 90.5);
  state.reducedMotion = true;
  stepGame(state, neutral, 0.05);
  expect(state.player.x).toBeCloseTo(goal.doorEntryX);
  expect(state.ending).toBe("timeBonus");
  expect(state.timeBonusActive).toBe(true);
  expect(state.campaign.levelIndex).toBe(0);
});

test("level exit awards the flag, enters the castle, then advances", () => {
  const state = createGameState();
  state.reducedMotion = true;
  state.enemies = [];
  state.campaign.remainingSeconds = 0;
  state.player.x = LEVELS[0]!.exitX;
  state.player.y = LEVELS[0]!.groundY - state.player.height - FLAGPOLE_HEIGHT;
  stepGame(state, neutral, 0);
  expect(state.ending).toBe("flag");
  expect(state.flagBonusPoints).toBe(5000);
  stepGame(state, neutral, 0.05);
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("slide");
  stepGame(state, neutral, 0.05);
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("castle");
  stepGame(state, neutral, 0.05);
  expect(state.ending).toBe("timeBonus");
  expect(state.campaign.levelIndex).toBe(0);
  stepGame(state, neutral, 0.05);
  expect(state.campaign.levelIndex).toBe(1);
  expect(state.ending).toBe("none");
});

test("exits move through all levels and complete the final arena", () => {
  const state = createGameState();
  for (let index = 1; index < LEVELS.length; index += 1) {
    const previousLevel = LEVELS[index - 1]!;
    state.campaign.remainingSeconds = 0;
    state.enemies = [];
    state.player.x = previousLevel.exitX;
    stepGame(state, neutral, 0);
    for (
      let frame = 0;
      frame < 80 && state.campaign.levelIndex === index - 1;
      frame += 1
    ) {
      stepGame(state, neutral, 0.05);
    }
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
  for (
    let frame = 0;
    frame < 80 && state.campaign.status !== "complete";
    frame += 1
  ) {
    stepGame(state, neutral, 0.05);
  }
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

  const maximumEncore = createGameState(24);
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
  expect(state.elapsedSeconds).toBe(0);
  expect(resumeGame(state)).toBe(true);
  stepGame(state, { ...neutral, right: true }, 1);
  expect(state.player.x).toBeGreaterThan(80);
  expect(state.campaign.remainingSeconds).toBeLessThan(NORMAL_LEVEL_SECONDS);
  expect(state.elapsedSeconds).toBe(1);
  state.campaign.lives = 1;
  restartGame(state);
  expect(state.player.x).toBe(80);
  expect(state.campaign.lives).toBe(3);
  expect(state.campaign.status).toBe("playing");
});
