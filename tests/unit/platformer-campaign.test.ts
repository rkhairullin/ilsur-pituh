import { expect, test } from "vitest";
import {
  BOSS_ARENA_SECONDS,
  ENCORE_TIME_PENALTY_SECONDS,
  ENCORE_SPEED_CAP,
  ENCORE_SPEED_INCREMENT,
  INITIAL_LIVES,
  LEVELS,
  NORMAL_LEVEL_SECONDS,
  activateCheckpoint,
  advanceCampaignTime,
  advanceLevel,
  castleDesignForLevel,
  createCampaignState,
  createLevel,
  currentLevel,
  encoreSpeedMultiplier,
  levelGoalLayout,
  loseLife,
  levelDurationSeconds,
  setPaused,
} from "../../client/games/ilsur-platformer/campaign.js";
import {
  MAX_JUMP_HEIGHT,
  MOVE_SPEED,
  createGameState,
} from "../../client/games/ilsur-platformer/game.js";
import { BOSS_DESIGNS } from "../../client/games/ilsur-platformer/bosses.js";

test("defines six themed campaign chapters with long normal routes", () => {
  const worldLevels = LEVELS.filter((level) => !level.bossArena);
  const landLevels = worldLevels.filter((level) => level.palette !== "water");
  const normalLandLevels = landLevels.filter((level) => !level.bossArena);
  expect(LEVELS).toHaveLength(6);
  expect(LEVELS.map((level) => level.location)).toEqual([
    "Луга",
    "Подземелье",
    "Вода",
    "Горы",
    "Небо",
    "Логово босса",
  ]);
  expect(LEVELS.slice(0, 5).every((level) => !level.bossArena)).toBe(true);
  expect(
    normalLandLevels.every(
      (level) => level.durationSeconds === NORMAL_LEVEL_SECONDS,
    ),
  ).toBe(true);
  expect(LEVELS[2]?.durationSeconds).toBe(360);
  expect(LEVELS.slice(0, 5).map((level) => level.bossType)).toEqual([
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "sky",
  ]);
  expect(
    LEVELS.slice(0, 5).every((level) =>
      level.enemies.some((enemy) => enemy.kind === "boss"),
    ),
  ).toBe(true);
  expect(LEVELS[5]?.bossArena).toBe(true);
  expect(LEVELS[5]?.durationSeconds).toBe(BOSS_ARENA_SECONDS);
  expect(LEVELS.every((level) => level.checkpoints.length >= 2)).toBe(true);
  expect(LEVELS[5]?.checkpoints[2]?.spawnX).toBe(8960);
  for (const level of LEVELS) {
    for (const checkpoint of level.checkpoints) {
      expect(
        level.pits.some(
          (pit) =>
            checkpoint.spawnX + 42 > pit.x &&
            checkpoint.spawnX < pit.x + pit.width,
        ),
      ).toBe(false);
    }
  }
  expect(LEVELS.slice(0, 5).every((level) => level.worldWidth >= 13000)).toBe(
    true,
  );
  for (const level of LEVELS.slice(0, 5)) {
    const secondsAtRunSpeed = level.worldWidth / MOVE_SPEED;
    expect(secondsAtRunSpeed).toBeGreaterThanOrEqual(45);
    expect(secondsAtRunSpeed).toBeLessThanOrEqual(60);
  }
  expect(LEVELS.slice(0, 5).every((level) => level.pits.length >= 6)).toBe(
    true,
  );
  expect(landLevels.map((level) => level.pits.length)).toEqual([8, 8, 8, 14]);
  expect(
    landLevels.slice(0, 3).every((level) => level.solidObstacles.length >= 6),
  ).toBe(true);
  expect(LEVELS[4]!.solidObstacles).toHaveLength(3);
  expect(
    landLevels
      .filter((level) => level.palette !== "sky")
      .every((level) => level.fireHazards.length >= 6),
  ).toBe(true);
  expect(LEVELS[4]!.fireHazards).toHaveLength(0);
  expect(
    landLevels
      .filter((level) => level.palette !== "sky")
      .every((level) => level.enemies.length >= 22),
  ).toBe(true);
  expect(LEVELS[4]!.enemies.length).toBeGreaterThanOrEqual(11);
  const player = createGameState().player;
  for (const level of landLevels) {
    for (const hazard of level.fireHazards) {
      expect(
        Math.min(
          ...level.enemies
            .filter((enemy) => enemy.kind !== "boss")
            .map((enemy) => Math.abs(enemy.x - hazard.x)),
        ),
      ).toBeLessThanOrEqual(600);
    }
    for (const pit of level.pits) {
      const distanceToNearestEdge = Math.min(
        ...level.enemies.map((enemy) =>
          Math.min(
            Math.abs(enemy.x - pit.x),
            Math.abs(enemy.x - (pit.x + pit.width)),
          ),
        ),
      );
      expect(distanceToNearestEdge).toBeLessThanOrEqual(600);
    }
    for (const obstacle of level.solidObstacles) {
      for (const brick of level.bricks) {
        const horizontallyOverlapsReachablePath =
          brick.x + brick.width > obstacle.x - player.width &&
          brick.x < obstacle.x + obstacle.width + player.width;
        const verticallyBlocksReachablePath =
          brick.y < obstacle.y &&
          brick.y + brick.height > obstacle.y - MAX_JUMP_HEIGHT - player.height;
        expect(
          horizontallyOverlapsReachablePath && verticallyBlocksReachablePath,
          `${level.name}: brick ${brick.x} blocks obstacle ${obstacle.x}`,
        ).toBe(false);
      }
    }
  }
  expect(
    landLevels.slice(0, 3).every((level) => level.bricks.length >= 100),
  ).toBe(true);
  expect(LEVELS[4]!.bricks).toHaveLength(34);
  const openingBricks = LEVELS[0]!.bricks.slice(0, 9);
  expect(openingBricks.map((brick) => brick.x - 240)).toEqual([
    0, 72, 144, 144, 216, 288, 288, 360, 432,
  ]);
  expect(openingBricks.map((brick) => brick.y)).toEqual([
    314, 314, 314, 250, 250, 250, 186, 186, 186,
  ]);
  expect(LEVELS.slice(0, 5).every((level) => level.enemies.length >= 20)).toBe(
    true,
  );
  for (const level of LEVELS) {
    for (const checkpoint of level.checkpoints) {
      expect(
        level.enemies.some(
          (enemy) => Math.abs(enemy.x - checkpoint.spawnX) < 180,
        ),
        `${level.name}: checkpoint ${checkpoint.x} overlaps an enemy`,
      ).toBe(false);
    }
  }
  expect(
    LEVELS.slice(0, 5)
      .filter((level) => level.palette !== "sky")
      .every((level) => level.bonusCoins.length >= 50),
  ).toBe(true);
  expect(LEVELS[4]!.bonusCoins.length).toBeGreaterThan(0);
  expect(LEVELS[2]!.movingPlatforms).toEqual([]);
  expect(
    LEVELS.filter((level) => level.palette !== "water").every(
      (level) => level.movingPlatforms.length === 0,
    ),
  ).toBe(true);
  expect(LEVELS[5]!.worldWidth).toBeGreaterThanOrEqual(14000);
  expect(
    LEVELS[5]!.enemies.filter((enemy) => enemy.kind === "boss"),
  ).toHaveLength(1);
  expect(LEVELS[5]!.enemies.length).toBeGreaterThanOrEqual(23);
  expect(new Set(LEVELS.slice(0, 5).map((level) => level.palette)).size).toBe(
    5,
  );
  expect(LEVELS.slice(0, 5).every((level) => level.secretRoom !== null)).toBe(
    true,
  );
  expect(LEVELS.every((level) => level.secretRoom !== null)).toBe(true);
  expect(LEVELS.every((level) => level.pipes.length > 0)).toBe(true);
  expect(LEVELS[4]!.pipes.length).toBeLessThanOrEqual(3);
  expect(LEVELS[5]?.secretRoom?.coins).toHaveLength(64);
  expect(LEVELS[5]?.secretRoom).not.toBe(LEVELS[4]?.secretRoom);
  for (const level of LEVELS.slice(0, 5)) {
    if (level.palette === "sky") {
      expect(level.pipes.length).toBeLessThanOrEqual(3);
      continue;
    }
    expect(level.pipes.length).toBeGreaterThanOrEqual(6);
    expect(new Set(level.pipes.map((pipe) => pipe.x)).size).toBe(
      level.pipes.length,
    );
    expect(level.pipes.some((pipe) => pipe.kind === "plain")).toBe(true);
    expect(level.pipes.some((pipe) => pipe.kind === "flower")).toBe(true);
    expect(level.pipes.some((pipe) => pipe.kind === "firebar")).toBe(true);
    for (const pipe of level.pipes.filter(
      (candidate) => candidate.kind === "flower",
    )) {
      expect(
        level.enemies.some((enemy) => enemy.id === `${pipe.id}-flower`),
      ).toBe(true);
    }
  }
});

test("places a themed, mandatory boss with the two power-ups before each castle", () => {
  const expectedTypes = [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "sky",
    "final",
  ];
  expect(Object.keys(BOSS_DESIGNS)).toEqual(expectedTypes);
  for (const [index, level] of LEVELS.entries()) {
    const boss = level.enemies.find((enemy) => enemy.kind === "boss");
    expect(level.bossType).toBe(expectedTypes[index]);
    expect(boss).toMatchObject({
      bossType: expectedTypes[index],
      x: level.worldWidth - 1510,
      health: index === 5 ? 9 : 6,
    });
    expect(level.growthPickups.some((pickup) => pickup.x < boss!.x)).toBe(true);
    expect(level.fireFlowerPickups.some((pickup) => pickup.x < boss!.x)).toBe(
      true,
    );
    expect(
      level.checkpoints.at(-1)!.spawnX,
      `${level.name}: last checkpoint must precede the boss`,
    ).toBeLessThan(boss!.x - 300);
    for (const pit of level.pits) {
      if (pit.x >= level.checkpoints.at(-1)!.spawnX + 42 && pit.x < boss!.x) {
        expect(
          pit.x - (level.checkpoints.at(-1)!.spawnX + 42),
          `${level.name}: boss checkpoint leaves room to jump the next pit`,
        ).toBeGreaterThanOrEqual(200);
      }
    }
    expect(level.exitX).toBeGreaterThan(boss!.x);
  }
  expect(LEVELS[0]!.durationSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(LEVELS[2]!.durationSeconds).toBe(NORMAL_LEVEL_SECONDS + 60);
  expect(LEVELS[5]!.durationSeconds).toBe(BOSS_ARENA_SECONDS);
  expect(LEVELS[5]!.bossShelters).toHaveLength(2);
});

test("keeps the flagged spawn when every boss-side checkpoint position is blocked", () => {
  const level = createLevel({
    name: "Закрытый проход к боссу",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 60,
    bossType: "meadow",
    pits: [[12000, 128]],
    solidObstacles: [{ x: 10200, y: 0, width: 2100, height: 450 }],
  });
  expect(level.checkpoints.at(-1)?.spawnX).toBe(12328);
});

test("reuses a nearby solid pipe for a requested flower enemy", () => {
  const level = createLevel({
    name: "Цветок у трубы",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 60,
    solidObstacles: [{ x: 1000, y: 366, width: 72, height: 84 }],
    enemyXs: [1190],
    enemyKinds: ["pipe-flower"],
  });
  expect(level.pipes).toHaveLength(1);
  expect(level.pipes[0]).toMatchObject({
    id: "meadow-pipe-1",
    kind: "flower",
  });
});

test("caps pits at the movement that can reach them", () => {
  expect(
    LEVELS.filter(
      (level) => level.palette !== "water" && level.palette !== "sky",
    )
      .flatMap((level) => level.pits.map(({ width }) => width))
      .every((width) => width <= 128),
  ).toBe(true);
  expect(
    LEVELS.filter((level) => level.palette === "water")
      .flatMap((level) => level.pits.map(({ width }) => width))
      .every((width) => width <= 128),
  ).toBe(true);
  expect(LEVELS[4]!.pits.every((pit) => pit.width <= 615)).toBe(true);
  expect(LEVELS[4]!.pits.some((pit) => pit.width > 128)).toBe(true);
  expect(
    LEVELS[0]!.pits
      .filter(({ width }) => width < 430)
      .map(({ width }) => width),
  ).toEqual([128, 128, 128, 128, 128, 128, 128, 128]);
});

test("lifts brick clusters while preserving clearance above the meadow pit", () => {
  const meadow = LEVELS[0]!;
  const pitEdgeCluster = meadow.bricks.find((brick) => brick.x === 8900);
  const liftedCluster = meadow.bricks.find((brick) => brick.x === 9800);

  expect(pitEdgeCluster?.y).toBe(meadow.groundY - 120);
  expect(liftedCluster?.y).toBe(meadow.groundY - 136);
});

test("castle tiers grow through the campaign and follow each level palette", () => {
  const designs = LEVELS.map((level, index) =>
    castleDesignForLevel(index, level.palette),
  );

  expect(designs.map((design) => design.tiers)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(designs[0]!.height).toBeGreaterThan(88);
  for (let index = 1; index < designs.length; index += 1) {
    expect(designs[index]!.width).toBeGreaterThan(designs[index - 1]!.width);
    expect(designs[index]!.height).toBeGreaterThan(designs[index - 1]!.height);
  }
  expect(designs[1]!.wall).not.toBe(designs[0]!.wall);
  expect(designs[2]!.trim).not.toBe(designs[1]!.trim);
  expect(designs.at(-1)!.width).toBeGreaterThan(
    designs.slice(0, -1).at(-1)!.width,
  );
  expect(designs.at(-1)!.height).toBeGreaterThan(
    designs.slice(0, -1).at(-1)!.height,
  );

  for (const [index, level] of LEVELS.entries()) {
    const goal = levelGoalLayout(level, index);
    expect(goal.flagX).toBeLessThan(goal.castleLeft);
    expect(goal.doorX).toBeGreaterThan(goal.castleLeft);
    expect(goal.doorEntryX).toBeLessThan(level.exitX);
  }
});

test("builds empty, sorted, edge-touching, and boss layouts safely", () => {
  const empty = createLevel({
    name: "Проверка",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 30,
  });
  expect(empty.worldWidth).toBe(13000);
  expect(empty.pits).toEqual([]);
  expect(empty.platforms).toEqual([{ x: 0, y: 450, width: 13000, height: 90 }]);
  expect(empty.bricks).toEqual([]);
  expect(empty.growthPickups).toEqual([]);
  expect(empty.fireFlowerPickups).toEqual([]);
  expect(empty.movingPlatforms).toEqual([]);
  expect(empty.enemies).toEqual([]);
  expect(empty.secretRoom).toBeNull();
  expect(empty.bossArena).toBe(false);

  const edgePits = createLevel({
    name: "Край",
    location: "Тест",
    palette: "dungeon",
    durationSeconds: 30,
    pits: [
      [3180, 20],
      [100, 100],
      [0, 100],
      [100, 100],
    ],
    bricks: [{ x: 300, y: 200 }],
    coinArcs: [{ x: 200, y: 230, count: 1, rise: 0 }],
    secretRoom: null,
    bossArena: true,
  });
  expect(edgePits.worldWidth).toBe(14000);
  expect(edgePits.pits[0]).toEqual({ x: 0, width: 100 });
  expect(edgePits.platforms[0]).toEqual({
    x: 200,
    y: 450,
    width: 2980,
    height: 90,
  });
  expect(edgePits.bricks[0]).toMatchObject({ id: "dungeon-brick-1", x: 300 });
  expect(edgePits.bonusCoins).toEqual([
    { id: "dungeon-free-coin-1-1", x: 200, y: 230 },
  ]);
  expect(edgePits.secretRoom).toBeNull();
  expect(edgePits.checkpoints).toHaveLength(4);

  const pitToWorldEdge = createLevel({
    name: "Без платформы после ямы",
    location: "Тест",
    palette: "boss",
    durationSeconds: 30,
    bossArena: true,
    pits: [[13980, 20]],
  });
  expect(pitToWorldEdge.platforms).toContainEqual({
    x: 0,
    y: 450,
    width: 13980,
    height: 90,
  });

  const fallbackEnemy = createLevel({
    name: "Враг по умолчанию",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 30,
    enemyXs: [3000],
  });
  expect(fallbackEnemy.enemies.find((enemy) => enemy.x === 3000)?.kind).toBe(
    "walker",
  );

  const enclosedEnemy = createLevel({
    name: "Враг без безопасного места",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 30,
    pits: [
      [3000, 216],
      [3320, 216],
      [2680, 216],
      [3640, 216],
      [2360, 216],
      [3960, 216],
      [2040, 216],
      [4280, 216],
      [1720, 216],
    ],
    enemyXs: [3000],
  });
  expect(enclosedEnemy.enemies.some((enemy) => enemy.x === 3000)).toBe(true);

  const noSpecialEnemies = createLevel({
    name: "Без уникальных врагов",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 30,
  });
  expect(noSpecialEnemies.enemies).toEqual([]);

  const distantFirebar = createLevel({
    name: "Карусель вдали от огня",
    location: "Тест",
    palette: "meadow",
    durationSeconds: 30,
    solidObstacles: [{ x: 7000, y: 366, width: 72, height: 84 }],
    firebarPipeIndexes: [0],
    fireHazardXs: [1000],
  });
  expect(distantFirebar.pipes[0]?.kind).toBe("firebar");
  expect(distantFirebar.fireHazards[0]?.x).toBe(1000);
});

test("keeps common enemies across chapters and adds local enemies and stair rewards", () => {
  for (const level of LEVELS.filter(
    (item) => !item.bossArena && item.palette !== "water",
  )) {
    expect(level.enemies.some((enemy) => enemy.kind === "walker")).toBe(true);
    const commonEnemies = level.enemies.filter((enemy) =>
      enemy.id.includes("-common-"),
    );
    const commonKinds = new Set(commonEnemies.map((enemy) => enemy.kind));
    expect(commonKinds.size).toBeGreaterThanOrEqual(
      level.palette === "sky" ? 1 : 5,
    );
    if (level.palette === "sky") {
      expect(
        ["gust", "cloud-ray", "storm-orb"].every((kind) =>
          level.enemies.some((enemy) => enemy.kind === kind),
        ),
      ).toBe(true);
    }
    if (level.palette !== "sky") {
      expect(
        commonEnemies.every(
          (enemy, index) =>
            index === 0 || enemy.kind !== commonEnemies[index - 1]?.kind,
        ),
      ).toBe(true);
    }
  }
  for (const level of LEVELS.slice(0, 5)) {
    expect(level.bonusCoins.length).toBeGreaterThan(0);
    if (level.palette !== "sky") {
      expect(level.fireHazards.length).toBeGreaterThan(0);
    }
  }
  expect(LEVELS[0]!.enemies.some((enemy) => enemy.kind === "flyer")).toBe(true);
  expect(LEVELS[1]!.enemies.some((enemy) => enemy.kind === "burrower")).toBe(
    true,
  );
  expect(LEVELS[2]!.enemies.some((enemy) => enemy.kind === "fish")).toBe(true);
  expect(LEVELS[2]!.enemies.some((enemy) => enemy.kind === "jellyfish")).toBe(
    true,
  );
  expect(LEVELS[2]!.enemies.some((enemy) => enemy.kind === "walker")).toBe(
    false,
  );
  expect(LEVELS[3]!.enemies.some((enemy) => enemy.kind === "armored")).toBe(
    true,
  );
  expect(
    LEVELS[5]!.enemies.find((enemy) => enemy.kind === "boss")?.health,
  ).toBe(9);
  expect(LEVELS[5]!.enemies.some((enemy) => enemy.kind === "armored")).toBe(
    true,
  );
  expect(LEVELS[5]!.enemies.some((enemy) => enemy.kind === "thrower")).toBe(
    true,
  );
  const water = LEVELS[2]!;
  expect(water.waterSurfaceY).toBe(210);
  expect(water.solidObstacles).toHaveLength(7);
  expect(water.fireHazards).toHaveLength(6);
  expect(water.enemies.length).toBeGreaterThanOrEqual(60);
  expect(
    water.enemies.every((enemy) =>
      ["fish", "jellyfish", "pipe-flower", "boss"].includes(enemy.kind),
    ),
  ).toBe(true);
  for (const hazard of water.fireHazards) {
    expect(
      water.enemies.filter((enemy) => Math.abs(enemy.x - hazard.x) <= 250)
        .length,
    ).toBeGreaterThanOrEqual(1);
  }
});

test("starts with three lives and advances checkpoints in order", () => {
  const campaign = createCampaignState();
  expect(campaign.lives).toBe(INITIAL_LIVES);
  expect(campaign.levelIndex).toBe(0);
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(activateCheckpoint(campaign, -1)).toBe(false);
  expect(activateCheckpoint(campaign, 4479)).toBe(false);
  expect(activateCheckpoint(campaign, 4480)).toBe(true);
  expect(campaign.checkpointIndex).toBe(1);
  expect(activateCheckpoint(campaign, 8959)).toBe(false);
  expect(activateCheckpoint(campaign, 8960)).toBe(true);
  expect(campaign.checkpointIndex).toBe(2);
  expect(activateCheckpoint(campaign, 8960)).toBe(false);
});

test("adds solid ceilings over the dungeon and boss arena", () => {
  const dungeon = LEVELS.find((level) => level.palette === "dungeon")!;
  const boss = LEVELS.find((level) => level.palette === "boss")!;

  expect(
    dungeon.solidObstacles.some(
      (obstacle) =>
        obstacle.x === 0 &&
        obstacle.y === 0 &&
        obstacle.width === dungeon.worldWidth &&
        obstacle.height === 108,
    ),
  ).toBe(true);
  expect(
    boss.solidObstacles.some(
      (obstacle) =>
        obstacle.x === 0 &&
        obstacle.y === 0 &&
        obstacle.width === boss.worldWidth &&
        obstacle.height === 62,
    ),
  ).toBe(true);
});

test("keeps growth and fire pickups clear of checkpoint respawn positions", () => {
  for (const level of LEVELS) {
    for (const checkpoint of level.checkpoints) {
      for (const pickup of [
        ...level.growthPickups,
        ...level.fireFlowerPickups,
      ]) {
        expect(
          checkpoint.spawnX < pickup.x + 42 &&
            checkpoint.spawnX + 42 > pickup.x - 6,
        ).toBe(false);
      }
    }
  }
});

test("encore runs have less time while retries keep the current difficulty", () => {
  const campaign = createCampaignState(1);
  expect(campaign.encoreLevel).toBe(1);
  expect(ENCORE_TIME_PENALTY_SECONDS).toBe(20);
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 20);
  expect(levelDurationSeconds(LEVELS[5]!, 1)).toBe(BOSS_ARENA_SECONDS - 20);
  expect(levelDurationSeconds(LEVELS[0]!, 4)).toBe(NORMAL_LEVEL_SECONDS - 80);
  expect(levelDurationSeconds(LEVELS[5]!, 4)).toBe(BOSS_ARENA_SECONDS - 80);

  expect(advanceLevel(campaign)).toBe(true);
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 20);
  campaign.remainingSeconds = 1;
  expect(advanceCampaignTime(campaign, 1)).toBe("life-lost");
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 20);
  expect(campaign.encoreLevel).toBe(1);
});

test("encore world speed rises predictably and stops at its configured cap", () => {
  expect(ENCORE_SPEED_INCREMENT).toBe(0.1);
  expect(ENCORE_SPEED_CAP).toBe(2);
  expect([0, 1, 2, 5, 10, 11, 50].map(encoreSpeedMultiplier)).toEqual([
    1, 1.1, 1.2, 1.5, 2, 2, 2,
  ]);
  expect(encoreSpeedMultiplier(-3)).toBe(1);
  expect(encoreSpeedMultiplier(Number.NaN)).toBe(1);
  expect(encoreSpeedMultiplier(2.8)).toBe(1.2);
});

test("timer expiry loses a life, restores time, and ends after the last life", () => {
  const campaign = createCampaignState();
  expect(advanceCampaignTime(campaign, 0)).toBe("none");
  expect(advanceCampaignTime(campaign, -5)).toBe("none");
  expect(advanceCampaignTime(campaign, Number.NaN)).toBe("none");
  expect(advanceCampaignTime(campaign, 30)).toBe("none");
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS - 30);
  campaign.remainingSeconds = 1;
  expect(advanceCampaignTime(campaign, 1)).toBe("life-lost");
  expect(campaign.lives).toBe(2);
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(campaign.checkpointIndex).toBe(0);

  campaign.lives = 1;
  campaign.remainingSeconds = 0.25;
  expect(advanceCampaignTime(campaign, 1)).toBe("game-over");
  expect(campaign.lives).toBe(0);
  expect(campaign.status).toBe("game-over");
  expect(advanceCampaignTime(campaign, 5)).toBe("none");
  expect(loseLife(campaign)).toBe(false);
});

test("losing a life from pause resumes play and preserves remaining time", () => {
  const campaign = createCampaignState();
  campaign.remainingSeconds = 3;
  expect(setPaused(campaign, true)).toBe(true);
  expect(advanceCampaignTime(campaign, 10)).toBe("none");
  expect(campaign.remainingSeconds).toBe(3);
  expect(loseLife(campaign)).toBe(true);
  expect(campaign.lives).toBe(2);
  expect(campaign.status).toBe("playing");
  expect(campaign.remainingSeconds).toBe(3);
});

test("level exits reset timer and checkpoint, then finish after the boss arena", () => {
  const campaign = createCampaignState();
  expect(advanceLevel(campaign)).toBe(true);
  expect(campaign.levelIndex).toBe(1);
  expect(campaign.remainingSeconds).toBe(NORMAL_LEVEL_SECONDS);
  campaign.checkpointIndex = 2;
  expect(advanceLevel(campaign)).toBe(true);
  expect(campaign.levelIndex).toBe(2);
  expect(campaign.checkpointIndex).toBe(0);
  expect(advanceLevel(campaign)).toBe(true);
  expect(advanceLevel(campaign)).toBe(true);
  expect(campaign.levelIndex).toBe(4);
  expect(advanceLevel(campaign)).toBe(true);
  expect(currentLevel(campaign).bossArena).toBe(true);
  expect(campaign.remainingSeconds).toBe(BOSS_ARENA_SECONDS);
  expect(advanceLevel(campaign)).toBe(false);
  expect(campaign.status).toBe("complete");
  expect(advanceLevel(campaign)).toBe(false);
  expect(loseLife(campaign)).toBe(false);
});

test("pausing is reversible only while a campaign is active", () => {
  const campaign = createCampaignState();
  expect(setPaused(campaign, false)).toBe(false);
  expect(setPaused(campaign, true)).toBe(true);
  expect(campaign.status).toBe("paused");
  expect(setPaused(campaign, true)).toBe(false);
  expect(setPaused(campaign, false)).toBe(true);
  expect(setPaused(campaign, false)).toBe(false);
  campaign.status = "complete";
  expect(setPaused(campaign, true)).toBe(false);
  expect(setPaused(campaign, false)).toBe(false);
});
