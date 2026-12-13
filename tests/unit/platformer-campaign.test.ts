import { expect, test } from "vitest";
import {
  BOSS_ARENA_LEFT_OFFSET,
  BOSS_ARENA_RIGHT_OFFSET,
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
  clearFinishZone,
  createCampaignState,
  createLevel,
  createThemeEnemySpawns,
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
  VIEW_WIDTH,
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
  expect(LEVELS[2]?.durationSeconds).toBe(NORMAL_LEVEL_SECONDS);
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
  for (const level of LEVELS) {
    const boss = level.enemies.find((enemy) => enemy.kind === "boss")!;
    const arenaStart = boss.x - BOSS_ARENA_LEFT_OFFSET;
    const arenaEnd = boss.x + BOSS_ARENA_RIGHT_OFFSET;
    expect(
      level.enemies.filter(
        (enemy) =>
          enemy.kind !== "boss" &&
          enemy.x - enemy.patrolDistance / 2 < arenaEnd &&
          enemy.x + enemy.width + enemy.patrolDistance / 2 > arenaStart,
      ),
    ).toEqual([]);
    expect(
      level.bricks.some(
        (brick) => brick.x < arenaEnd && brick.x + brick.width > arenaStart,
      ),
    ).toBe(false);
    expect(
      level.pipes.some(
        (pipe) => pipe.x < arenaEnd && pipe.x + pipe.width > arenaStart,
      ),
    ).toBe(false);
  }
  const finalBoss = LEVELS.at(-1)!.enemies.find(
    (enemy) => enemy.kind === "boss",
  )!;
  expect(
    LEVELS.at(-1)?.growthPickups.filter(
      (pickup) =>
        pickup.x < finalBoss.x + BOSS_ARENA_RIGHT_OFFSET &&
        pickup.x + 42 > finalBoss.x - BOSS_ARENA_LEFT_OFFSET,
    ),
  ).toHaveLength(0);
  expect(
    LEVELS.at(-1)?.fireFlowerPickups.filter(
      (pickup) =>
        pickup.x < finalBoss.x + BOSS_ARENA_RIGHT_OFFSET &&
        pickup.x + 46 > finalBoss.x - BOSS_ARENA_LEFT_OFFSET,
    ),
  ).toHaveLength(2);
  expect(LEVELS.at(-1)?.bossShelters).toHaveLength(2);
  const finalLevel = LEVELS.at(-1)!;
  const finalArenaElevatedPlatforms = finalLevel.platforms.filter(
    (platform) =>
      platform.y < finalLevel.groundY &&
      platform.x < finalBoss.x + BOSS_ARENA_RIGHT_OFFSET &&
      platform.x + platform.width > finalBoss.x - BOSS_ARENA_LEFT_OFFSET,
  );
  expect(finalArenaElevatedPlatforms).toEqual(finalLevel.bossShelters);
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
  expect(
    [LEVELS[0]!, LEVELS[1]!, LEVELS[3]!].every(
      (level) => level.pits.length >= 6,
    ),
  ).toBe(true);
  expect(LEVELS[2]!.pits.length).toBeGreaterThanOrEqual(5);
  expect(LEVELS[4]!.pits.length).toBeGreaterThanOrEqual(5);
  expect(landLevels.map((level) => level.pits.length)).toEqual([7, 7, 7, 12]);
  expect(
    landLevels.slice(0, 3).every((level) => level.solidObstacles.length >= 5),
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
  expect(LEVELS[4]!.bricks).toHaveLength(17);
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
  expect(LEVELS[0]!.movingPlatforms).toHaveLength(3);
  expect(LEVELS[1]!.movingPlatforms).toHaveLength(3);
  expect(LEVELS[3]!.movingPlatforms).toHaveLength(3);
  expect(
    LEVELS.slice(2, 3).every((level) => level.movingPlatforms.length === 0),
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
    expect(level.pipes.length).toBeGreaterThanOrEqual(5);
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

test("places the requested themed enemies on their campaign levels", () => {
  const expected = [
    [1, "rat", 3],
    [1, "golem", 2],
    [3, "snowball", 3],
    [4, "cannon", 3],
    [5, "spider", 5],
    [5, "bat", 5],
    [5, "dragon", 2],
  ] as const;
  for (const [levelIndex, kind, count] of expected) {
    expect(
      LEVELS[levelIndex]!.enemies.filter((enemy) => enemy.kind === kind),
    ).toHaveLength(count);
  }

  const dungeon = LEVELS[1]!;
  const rats = dungeon.enemies.filter((enemy) => enemy.kind === "rat");
  expect(rats.every((enemy) => enemy.width < 42)).toBe(true);
  const firstDungeonCheckpoint = dungeon.checkpoints[1]!;
  const secondDungeonCheckpoint = dungeon.checkpoints[2]!;
  const dungeonPowerupsAfterFirstCheckpoint = [
    ...dungeon.growthPickups.map((pickup) => ({ ...pickup, kind: "mushroom" })),
    ...dungeon.fireFlowerPickups.map((pickup) => ({
      ...pickup,
      kind: "flower",
    })),
  ].filter(
    (pickup) =>
      pickup.x > firstDungeonCheckpoint.x &&
      pickup.x < firstDungeonCheckpoint.x + 500 &&
      pickup.x < secondDungeonCheckpoint.x,
  );
  expect(dungeonPowerupsAfterFirstCheckpoint).toEqual([
    expect.objectContaining({ x: 4750, kind: "mushroom" }),
    expect.objectContaining({ x: 4870, kind: "flower" }),
  ]);
  const snowballs = LEVELS[3]!.enemies.filter(
    (enemy) => enemy.kind === "snowball",
  );
  expect(
    snowballs.every((enemy) => enemy.width === 60 && enemy.height === 60),
  ).toBe(true);
  expect(
    dungeon.enemies
      .filter((enemy) => enemy.kind === "golem")
      .map((enemy) => enemy.health),
  ).toEqual([3, 3]);

  for (const [levelIndex, kind] of [
    [1, "rat"],
    [1, "golem"],
    [3, "snowball"],
    [4, "cannon"],
    [5, "dragon"],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    for (const enemy of level.enemies.filter(
      (candidate) => candidate.kind === kind,
    )) {
      expect(
        level.platforms.some(
          (surface) =>
            Math.abs(enemy.y + enemy.height - surface.y) < 0.01 &&
            enemy.x >= surface.x &&
            enemy.x + enemy.width <= surface.x + surface.width,
        ),
      ).toBe(true);
    }
  }
});

test("skips themed spawns without a valid hard surface or inside a boss arena", () => {
  expect(createThemeEnemySpawns("dungeon", [], [], () => false)).toEqual([]);
  expect(createThemeEnemySpawns("mountains", [], [], () => false)).toEqual([]);
  expect(createThemeEnemySpawns("sky", [], [], () => false)).toEqual([]);
  expect(createThemeEnemySpawns("boss", [], [], () => false)).toHaveLength(10);
  expect(createThemeEnemySpawns("boss", [], [], () => true)).toEqual([]);
  expect(createThemeEnemySpawns("dungeon", [], [], () => true)).toEqual([]);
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
  expect(LEVELS[2]!.durationSeconds).toBe(NORMAL_LEVEL_SECONDS);
  expect(LEVELS[5]!.durationSeconds).toBe(BOSS_ARENA_SECONDS);
  expect(LEVELS[5]!.bossShelters).toHaveLength(2);
});

test("keeps sky pickups and walking enemies attached to playable surfaces", () => {
  const sky = LEVELS[4]!;
  const walkableKinds = new Set(["walker", "thrower", "burrower", "armored"]);

  for (const pickup of sky.growthPickups) {
    expect(
      [...sky.platforms, ...sky.bounceClouds].some(
        (surface) =>
          pickup.x >= surface.x &&
          pickup.x + 42 <= surface.x + surface.width &&
          Math.abs(pickup.y + 44 - surface.y) <= 1,
      ),
      `${pickup.id} must rest on a solid surface or cloud`,
    ).toBe(true);
  }
  for (const pickup of sky.fireFlowerPickups) {
    expect(
      [...sky.platforms, ...sky.bounceClouds].some(
        (surface) =>
          pickup.x >= surface.x &&
          pickup.x + 46 <= surface.x + surface.width &&
          Math.abs(pickup.y + 42 - surface.y) <= 1,
      ),
      `${pickup.id} must rest on a solid surface or cloud`,
    ).toBe(true);
  }
  for (const enemy of sky.enemies.filter((item) =>
    walkableKinds.has(item.kind),
  )) {
    expect(
      sky.platforms.some(
        (surface) =>
          enemy.x >= surface.x &&
          enemy.x + enemy.width <= surface.x + surface.width &&
          Math.abs(enemy.y + enemy.height - surface.y) <= 1,
      ),
      `${enemy.id} must walk on a hard platform`,
    ).toBe(true);
    expect(enemy.patrolDistance).toBeLessThanOrEqual(
      sky.platforms.find(
        (surface) =>
          enemy.x >= surface.x &&
          enemy.x + enemy.width <= surface.x + surface.width &&
          Math.abs(enemy.y + enemy.height - surface.y) <= 1,
      )!.width - enemy.width,
    );
  }
});

test("keeps sky pipes accessible and reduces ranged enemies with cloud rays", () => {
  const sky = LEVELS[4]!;
  expect(sky.groundY).toBe(450);
  for (const checkpoint of sky.checkpoints.slice(1)) {
    expect(checkpoint.x).toBe(checkpoint.spawnX);
    expect(
      [...sky.platforms, ...sky.bounceClouds].some(
        (surface) =>
          checkpoint.x >= surface.x &&
          checkpoint.x <= surface.x + surface.width &&
          surface.y === sky.groundY,
      ),
      `checkpoint ${checkpoint.x} must have a solid surface under its flag`,
    ).toBe(true);
  }
  for (const cloud of sky.bounceClouds) {
    if (cloud.id === "sky-boss-arena-cloud") continue;
    expect(cloud.y + cloud.height).toBeLessThan(sky.groundY);
  }
  for (const surface of sky.platforms.filter(
    (platform) => platform.y < sky.groundY,
  )) {
    for (const cloud of sky.bounceClouds) {
      expect(
        surface.y,
        `hard surface ${surface.x} must be above every bouncing cloud ${cloud.id}`,
      ).toBeLessThan(cloud.y);
    }
  }
  expect(sky.bricks.every((brick) => brick.y + brick.height < 300)).toBe(true);
  for (const pipe of sky.pipes) {
    expect(
      sky.platforms.some(
        (surface) =>
          pipe.x >= surface.x &&
          pipe.x + pipe.width <= surface.x + surface.width &&
          Math.abs(pipe.y + pipe.height - surface.y) <= 1,
      ),
      `${pipe.id} must stand on a hard platform`,
    ).toBe(true);
    expect(
      sky.bounceClouds.some(
        (cloud) =>
          cloud.x < pipe.x + pipe.width &&
          cloud.x + cloud.width > pipe.x &&
          cloud.y < pipe.y + 16,
      ),
      `${pipe.id} must have a clear entrance`,
    ).toBe(false);
  }
  const commonCount = sky.enemies.filter((enemy) =>
    enemy.id.includes("-common-"),
  ).length;
  const shooters = sky.enemies.filter(
    (enemy) => enemy.kind === "storm-orb",
  ).length;
  expect(shooters).toBeLessThanOrEqual(Math.ceil(commonCount / 2) + 2);
  expect(sky.enemies.some((enemy) => enemy.kind === "cloud-ray")).toBe(true);
  const arenaCloud = sky.bounceClouds.find(
    (cloud) => cloud.id === "sky-boss-arena-cloud",
  );
  const finalCheckpoint = sky.checkpoints.at(-1)!;
  const bossArenaLeft = finalCheckpoint.x + 41;
  const bossArenaRight = bossArenaLeft + VIEW_WIDTH;
  const bossMushroom = sky.growthPickups.find(
    (pickup) => pickup.id === "sky-boss-mushroom",
  )!;
  const bossFlower = sky.fireFlowerPickups.find(
    (pickup) => pickup.id === "sky-boss-flower",
  )!;
  const boss = sky.enemies.find((enemy) => enemy.kind === "boss")!;
  expect(arenaCloud).toMatchObject({ protectedDuringBossFight: true });
  expect(arenaCloud!.x).toBeLessThanOrEqual(finalCheckpoint.x);
  expect(arenaCloud!.x).toBeLessThanOrEqual(boss.x);
  expect(arenaCloud!.x + arenaCloud!.width).toBe(sky.worldWidth);
  expect(arenaCloud!.width).toBeGreaterThan(1500);
  expect(arenaCloud!.y).toBe(sky.groundY);
  const lastApproachCloud = sky.bounceClouds
    .filter((cloud) => cloud.id !== "sky-boss-arena-cloud")
    .at(-1)!;
  expect(arenaCloud!.x - (lastApproachCloud.x + lastApproachCloud.width)).toBe(
    32,
  );
  expect(bossMushroom.x).toBeGreaterThan(finalCheckpoint.x);
  expect(bossFlower.x).toBeGreaterThan(finalCheckpoint.x);
  expect(bossMushroom.x).toBeGreaterThanOrEqual(bossArenaLeft);
  expect(bossMushroom.x + 42).toBeLessThanOrEqual(bossArenaRight);
  expect(bossFlower.x).toBeGreaterThanOrEqual(bossArenaLeft);
  expect(bossFlower.x + 46).toBeLessThanOrEqual(bossArenaRight);
  expect(
    sky.platforms.some((surface) => surface.x + surface.width > arenaCloud!.x),
  ).toBe(false);

  const arenaEdge = createLevel({
    name: "Край облачной арены",
    location: "Тест",
    palette: "sky",
    durationSeconds: 30,
    bossType: "sky",
    platforms: [{ x: 12300, y: 250, width: 100, height: 18 }],
  });
  expect(arenaEdge.platforms.some((surface) => surface.x === 12300)).toBe(
    false,
  );

  for (const [gap, x] of [
    [32, 11290 - 32 - 164],
    [164, 11290 - 164 - 164],
  ] as const) {
    const boundaryCloud = createLevel({
      name: `Граница разрыва ${gap}`,
      location: "Тест",
      palette: "sky",
      durationSeconds: 30,
      bossType: "sky",
      bounceClouds: [{ x, y: 390, width: 164, height: 30 }],
    });
    const lastCloud = boundaryCloud.bounceClouds.at(-2)!;
    const boundaryArena = boundaryCloud.bounceClouds.at(-1)!;
    expect(boundaryArena.x - (lastCloud.x + lastCloud.width)).toBe(gap);
    expect(lastCloud.width).toBe(164);
  }
});

test("separates mountain growth mushrooms from fire flowers", () => {
  const mountains = LEVELS[3]!;
  for (const mushroom of mountains.growthPickups) {
    for (const flower of mountains.fireFlowerPickups) {
      expect(
        Math.abs(mushroom.x - flower.x),
        `${mushroom.id} and ${flower.id} should read as separate pickups`,
      ).toBeGreaterThanOrEqual(140);
    }
  }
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
      .flatMap((level) =>
        level.pits.map((pit) => ({
          pit,
          hasBoatRoute: level.movingPlatforms.some(
            (boat) =>
              boat.x >= pit.x && boat.x + boat.width <= pit.x + pit.width,
          ),
        })),
      )
      .every(({ pit, hasBoatRoute }) => pit.width <= 128 || hasBoatRoute),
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
  ).toEqual([128, 128, 128, 128, 128, 128]);
});

test("restores themed boat routes with clear gaps across the campaign", () => {
  for (const [levelIndex, theme, pitX] of [
    [0, "meadow", 10100],
    [1, "dungeon", 7550],
    [3, "mountains", 5850],
    [5, "boss", 10600],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    const pit = level.pits.find((item) => item.x === pitX)!;
    const boats = level.movingPlatforms
      .filter((boat) => boat.id.startsWith(`${theme}-pit-${pitX}-`))
      .sort((left, right) => left.x - right.x);

    expect(pit.width).toBeGreaterThanOrEqual(600);
    expect(boats).toHaveLength(3);
    expect(boats.every((boat) => boat.theme === theme)).toBe(true);
    expect(
      boats.every(
        (boat, index) =>
          boat.speed > 0 &&
          boat.initialDirection === (index % 2 === 0 ? 1 : -1) &&
          boat.fromX < boat.x &&
          boat.x < boat.toX &&
          boat.fromX >= pit.x &&
          boat.toX + boat.width <= pit.x + pit.width,
      ),
    ).toBe(true);
    expect(
      boats.every(
        (boat) => boat.x >= pit.x && boat.x + boat.width <= pit.x + pit.width,
      ),
    ).toBe(true);
    expect(boats.every((boat) => boat.y === level.groundY - 48)).toBe(true);
    expect(
      boats.slice(1).every((boat, index) => {
        const gap = boat.x - (boats[index]!.x + boats[index]!.width);
        return gap >= 60 && gap <= 90;
      }),
    ).toBe(true);
    expect(
      level.bricks.some(
        (brick) => brick.x < pit.x + pit.width && brick.x + brick.width > pit.x,
      ),
    ).toBe(false);
    expect(
      level.platforms.some(
        (platform) =>
          Math.abs(platform.y - level.groundY) <= 2 &&
          platform.x < pit.x + pit.width &&
          platform.x + platform.width > pit.x,
      ),
    ).toBe(false);
  }
});

test("removes the old brick cluster from the restored meadow boat pit", () => {
  const meadow = LEVELS[0]!;
  const pitEdgeCluster = meadow.bricks.find((brick) => brick.x === 8900);

  expect(pitEdgeCluster?.y).toBe(meadow.groundY - 120);
  expect(meadow.bricks.find((brick) => brick.x === 9800)).toBeUndefined();
});

test("removes every brick from the meadow boss arena", () => {
  const meadow = LEVELS[0]!;
  const boss = meadow.enemies.find((enemy) => enemy.kind === "boss")!;
  const arenaLeft = boss.x - 500;
  const arenaRight = boss.x + 900;

  expect(
    meadow.bricks.some(
      (brick) => brick.x < arenaRight && brick.x + brick.width > arenaLeft,
    ),
  ).toBe(false);
  expect(
    meadow.pipes.some(
      (pipe) => pipe.x < arenaRight && pipe.x + pipe.width > arenaLeft,
    ),
  ).toBe(false);
  expect(
    meadow.enemies.some(
      (enemy) =>
        enemy.kind !== "boss" &&
        enemy.x < arenaRight &&
        enemy.x + enemy.width > arenaLeft,
    ),
  ).toBe(false);
  expect(
    meadow.growthPickups.some((pickup) => pickup.id === "meadow-boss-mushroom"),
  ).toBe(true);
  expect(
    meadow.fireFlowerPickups.some(
      (pickup) => pickup.id === "meadow-boss-flower",
    ),
  ).toBe(true);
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

test("keeps a brick-width approach to every finish flag clear", () => {
  for (const [index, level] of LEVELS.entries()) {
    const { flagX } = levelGoalLayout(level, index);
    const clearLine = flagX - 44;
    const beforeFlag = (item: { x: number; width: number }) =>
      item.x + item.width <= clearLine;
    const nearFlag = (item: { x: number }) => item.x < clearLine;

    expect(level.pipes.every(beforeFlag), `${level.name}: pipes`).toBe(true);
    expect(
      level.solidObstacles.every(
        (obstacle) =>
          beforeFlag(obstacle) ||
          obstacle.y + obstacle.height < level.groundY - 100,
      ),
      `${level.name}: obstacles`,
    ).toBe(true);
    expect(level.bricks.every(beforeFlag), `${level.name}: bricks`).toBe(true);
    expect(
      level.platforms.every(
        (platform) =>
          Math.abs(platform.y - level.groundY) <= 2 || beforeFlag(platform),
      ),
      `${level.name}: platforms`,
    ).toBe(true);
    expect(
      level.enemies.every(
        (enemy) =>
          enemy.x + enemy.width + enemy.patrolDistance / 2 <= clearLine,
      ),
      `${level.name}: enemies`,
    ).toBe(true);
    expect(
      level.growthPickups.every(nearFlag),
      `${level.name}: growth pickups`,
    ).toBe(true);
    expect(
      level.fireFlowerPickups.every(nearFlag),
      `${level.name}: flower pickups`,
    ).toBe(true);
    expect(level.bonusCoins.every(nearFlag), `${level.name}: coins`).toBe(true);
    expect(
      level.fireHazards.every(
        (hazard) => hazard.x + hazard.length <= clearLine,
      ),
      `${level.name}: fire hazards`,
    ).toBe(true);
    expect(
      level.movingPlatforms.every(
        (platform) =>
          Math.max(platform.x, platform.fromX, platform.toX) + platform.width <=
          clearLine,
      ),
      `${level.name}: moving platforms`,
    ).toBe(true);
    expect(
      level.bounceClouds.every(
        (cloud) => cloud.protectedDuringBossFight || beforeFlag(cloud),
      ),
      `${level.name}: bounce clouds`,
    ).toBe(true);
    expect(
      level.bossShelters.every(beforeFlag),
      `${level.name}: boss shelters`,
    ).toBe(true);
    expect(
      level.checkpoints.every(nearFlag),
      `${level.name}: checkpoints`,
    ).toBe(true);
    expect(
      level.pits.every((pit) => pit.x + pit.width <= clearLine),
      `${level.name}: pits`,
    ).toBe(true);
    expect(
      level.secretRoom === null ||
        (level.secretRoom.entryPipeX < clearLine &&
          level.secretRoom.exitPipeX < clearLine),
      `${level.name}: secret room`,
    ).toBe(true);
  }
});

test("keeps a clear entry column above every pipe", () => {
  for (const level of LEVELS) {
    for (const pipe of level.pipes) {
      expect(
        level.bricks.some(
          (brick) =>
            brick.x < pipe.x + pipe.width &&
            brick.x + brick.width > pipe.x &&
            brick.y < pipe.y + pipe.height &&
            brick.y + brick.height > pipe.y - 88,
        ),
        `${level.name}: pipe ${pipe.id} must not be hidden by bricks`,
      ).toBe(false);
    }
  }
});

test("clears moving platforms whose route reaches the finish zone", () => {
  const level = LEVELS[2]!;
  const flagX = levelGoalLayout(level, 2).flagX;
  const sanitized = clearFinishZone(
    {
      ...level,
      secretRoom: null,
      movingPlatforms: [
        {
          id: "safe-moving-platform",
          x: flagX - 300,
          fromX: flagX - 300,
          toX: flagX - 150,
          y: 240,
          width: 64,
          speed: 100,
        },
        {
          id: "finish-zone-moving-platform",
          x: flagX - 300,
          fromX: flagX - 300,
          toX: flagX - 20,
          y: 240,
          width: 64,
          speed: 100,
        },
      ],
    },
    flagX,
  );

  expect(sanitized.movingPlatforms.map((platform) => platform.id)).toEqual([
    "safe-moving-platform",
  ]);
  expect(sanitized.secretRoom).toBeNull();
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

  const narrowSkySurfaces = createLevel({
    name: "Узкие острова",
    location: "Тест",
    palette: "sky",
    durationSeconds: 30,
    pits: Array.from(
      { length: 130 },
      (_, index) => [40 + index * 100, 60] as [number, number],
    ),
    pickupX: 1000,
    fireFlowerXs: [1100],
    enemyXs: [3000],
    enemyKinds: ["walker"],
  });
  expect(narrowSkySurfaces.platforms.every(({ width }) => width < 42)).toBe(
    true,
  );
  expect(
    narrowSkySurfaces.enemies.find((enemy) => enemy.kind === "walker"),
  ).toMatchObject({ x: 3000, y: 408 });
  expect(narrowSkySurfaces.growthPickups[0]?.y).toBe(406);
  expect(narrowSkySurfaces.fireFlowerPickups[0]?.y).toBe(408);
  expect(narrowSkySurfaces.growthPickups.at(-1)?.x).toBeGreaterThan(
    narrowSkySurfaces.worldWidth - 2000,
  );

  const skyFinalBoss = createLevel({
    name: "Финальный босс в небе",
    location: "Тест",
    palette: "sky",
    durationSeconds: 30,
    bossType: "final",
  });
  expect(skyFinalBoss.growthPickups).toHaveLength(0);
  expect(skyFinalBoss.fireFlowerPickups).toHaveLength(2);
  expect(skyFinalBoss.fireFlowerPickups.map((pickup) => pickup.x)).toEqual(
    skyFinalBoss.bossShelters.map((platform) => platform.x + 47),
  );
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

test("separates mountain boss power-up placements", () => {
  const mountains = createLevel({
    name: "Высокое небо",
    location: "Тест",
    palette: "sky",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    bossType: "mountains",
  });
  const mushroom = mountains.growthPickups.find((pickup) =>
    pickup.id.endsWith("-boss-mushroom"),
  )!;
  const flower = mountains.fireFlowerPickups.find((pickup) =>
    pickup.id.endsWith("-boss-flower"),
  )!;

  expect(mushroom.x).toBe(12_100);
  expect(flower.x).toBe(12_350);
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
