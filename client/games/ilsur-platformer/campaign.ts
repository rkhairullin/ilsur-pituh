import type { Platform } from "./game.js";

export const INITIAL_LIVES = 3;
export const NORMAL_LEVEL_SECONDS = 420;
export const BOSS_ARENA_SECONDS = 540;
export const ENCORE_TIME_PENALTY_SECONDS = 20;
export const ENCORE_SPEED_INCREMENT = 0.1;
export const ENCORE_SPEED_CAP = 2;
export const BOSS_ARENA_LEFT_OFFSET = 500;
export const BOSS_ARENA_RIGHT_OFFSET = 900;

export function encoreSpeedMultiplier(encoreLevel: number) {
  const level = Number.isFinite(encoreLevel)
    ? Math.max(0, Math.floor(encoreLevel))
    : 0;
  return Math.min(1 + level * ENCORE_SPEED_INCREMENT, ENCORE_SPEED_CAP);
}

export interface Checkpoint {
  x: number;
  spawnX: number;
}

export interface Brick {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  coins: number;
}

export interface GrowthPickup {
  id: string;
  x: number;
  y: number;
}

export interface FireFlowerPickup {
  id: string;
  x: number;
  y: number;
}

export interface LevelBonusCoin {
  id: string;
  x: number;
  y: number;
}

export interface RotatingFireHazard {
  id: string;
  x: number;
  y: number;
  length: number;
  periodSeconds: number;
  activeSeconds: number;
  phaseSeconds: number;
}

export interface MovingPlatformDefinition {
  id: string;
  theme?: "meadow" | "dungeon" | "mountains" | "boss";
  initialDirection?: -1 | 1;
  x: number;
  fromX: number;
  toX: number;
  y: number;
  width: number;
  speed: number;
}

export interface EnemySpawn {
  id: string;
  kind:
    | "walker"
    | "thrower"
    | "snowman"
    | "flyer"
    | "burrower"
    | "armored"
    | "fish"
    | "jellyfish"
    | "gust"
    | "cloud-ray"
    | "storm-orb"
    | "pipe-flower"
    | "rat"
    | "golem"
    | "snowball"
    | "cannon"
    | "spider"
    | "bat"
    | "dragon"
    | "boss";
  x: number;
  y: number;
  width: number;
  height: number;
  patrolDistance: number;
  speed: number;
  health: number;
  bossType?: BossType;
}

export type BossType =
  "meadow" | "dungeon" | "water" | "mountains" | "sky" | "final";

export interface Pit {
  x: number;
  width: number;
}

export interface PipeDefinition extends Platform {
  id: string;
  kind: "plain" | "flower" | "firebar";
}

export interface SecretRoom {
  width: number;
  floorY: number;
  entryPipeX: number;
  exitPipeX: number;
  platforms: Platform[];
  coins: LevelBonusCoin[];
}

export interface BounceCloud extends Platform {
  id: string;
  pulsePhase: number;
  protectedDuringBossFight?: boolean;
}

export interface LevelDefinition {
  name: string;
  location: string;
  palette: "meadow" | "dungeon" | "water" | "mountains" | "sky" | "boss";
  worldWidth: number;
  groundY: number;
  jumpCeilingY: number | null;
  waterSurfaceY: number | null;
  platforms: Platform[];
  pipes: PipeDefinition[];
  solidObstacles: Platform[];
  pits: Pit[];
  bricks: Brick[];
  growthPickups: GrowthPickup[];
  fireFlowerPickups: FireFlowerPickup[];
  bonusCoins: LevelBonusCoin[];
  fireHazards: RotatingFireHazard[];
  movingPlatforms: MovingPlatformDefinition[];
  bounceClouds: BounceCloud[];
  enemies: EnemySpawn[];
  bossShelters: Platform[];
  secretRoom: SecretRoom | null;
  checkpoints: Checkpoint[];
  exitX: number;
  durationSeconds: number;
  bossArena: boolean;
  bossType?: BossType;
}

export interface CampaignState {
  levelIndex: number;
  lives: number;
  encoreLevel: number;
  remainingSeconds: number;
  checkpointIndex: number;
  status: "playing" | "paused" | "game-over" | "complete";
}

const groundY = 450;
const skyBrickBaseY = 260;
const standardWorldWidth = 13000;
const bossWorldWidth = 14000;

export function createSecretRoomDefinition(layout: number): SecretRoom {
  const layouts: Platform[][] = [
    [
      { x: 360, y: 520, width: 250, height: 22 },
      { x: 760, y: 430, width: 220, height: 22 },
      { x: 1120, y: 560, width: 290, height: 22 },
      { x: 1540, y: 440, width: 240, height: 22 },
      { x: 1950, y: 530, width: 300, height: 22 },
      { x: 2390, y: 410, width: 280, height: 22 },
    ],
    [
      { x: 340, y: 450, width: 300, height: 22 },
      { x: 740, y: 550, width: 260, height: 22 },
      { x: 1100, y: 400, width: 250, height: 22 },
      { x: 1480, y: 520, width: 300, height: 22 },
      { x: 1900, y: 390, width: 250, height: 22 },
      { x: 2310, y: 510, width: 320, height: 22 },
    ],
    [
      { x: 350, y: 560, width: 280, height: 22 },
      { x: 720, y: 420, width: 270, height: 22 },
      { x: 1080, y: 510, width: 300, height: 22 },
      { x: 1510, y: 390, width: 280, height: 22 },
      { x: 1910, y: 540, width: 300, height: 22 },
      { x: 2360, y: 430, width: 270, height: 22 },
    ],
    [
      { x: 330, y: 480, width: 270, height: 22 },
      { x: 700, y: 560, width: 280, height: 22 },
      { x: 1080, y: 410, width: 280, height: 22 },
      { x: 1480, y: 520, width: 270, height: 22 },
      { x: 1860, y: 400, width: 300, height: 22 },
      { x: 2300, y: 540, width: 300, height: 22 },
    ],
    [
      { x: 350, y: 520, width: 300, height: 22 },
      { x: 760, y: 390, width: 250, height: 22 },
      { x: 1120, y: 550, width: 280, height: 22 },
      { x: 1510, y: 420, width: 300, height: 22 },
      { x: 1950, y: 500, width: 280, height: 22 },
      { x: 2380, y: 390, width: 300, height: 22 },
    ],
  ];
  const groups: Array<Array<[number, number]>> = [
    [
      [205, 570],
      [320, 470],
      [620, 350],
      [900, 360],
      [1050, 480],
      [1390, 360],
      [1710, 370],
      [1840, 450],
      [2210, 360],
      [2670, 340],
    ],
    [
      [205, 570],
      [300, 390],
      [640, 350],
      [1000, 450],
      [1360, 320],
      [1780, 430],
      [2180, 310],
      [2630, 430],
    ],
    [
      [205, 570],
      [310, 430],
      [640, 330],
      [990, 380],
      [1400, 310],
      [1790, 430],
      [2180, 320],
      [2630, 410],
    ],
    [
      [205, 570],
      [300, 410],
      [630, 350],
      [990, 320],
      [1390, 430],
      [1770, 330],
      [2180, 430],
      [2640, 340],
    ],
    [
      [205, 570],
      [300, 450],
      [640, 330],
      [1000, 420],
      [1380, 320],
      [1770, 440],
      [2180, 330],
      [2640, 420],
    ],
  ];
  const coinGroups =
    groups[((layout % groups.length) + groups.length) % groups.length]!;
  return {
    width: 3000,
    floorY: 720,
    entryPipeX: 110,
    exitPipeX: 2800,
    platforms:
      layouts[((layout % layouts.length) + layouts.length) % layouts.length]!,
    coins: coinGroups.flatMap(([x, y], groupIndex) =>
      Array.from({ length: 8 }, (_, index) => ({
        id: `secret-${layout}-${groupIndex + 1}-${index + 1}`,
        x: x + index * 32,
        y: y - Math.sin((index / 7) * Math.PI) * 72,
      })),
    ),
  };
}

function createSkyCloudRoute(): Platform[] {
  const route: Platform[] = [];
  const heights = [394, 364, 382, 350, 388, 358, 378, 346];
  let x = 320;
  let index = 0;
  while (x < 12700) {
    route.push({
      x,
      y: heights[index % heights.length]!,
      width: 164,
      height: 30,
    });
    x += index % 6 === 4 ? 330 : 248;
    index += 1;
  }
  return route;
}

function buildGround(
  worldWidth: number,
  pits: Array<[number, number]>,
  surfaceY = groundY,
) {
  const sortedPits = [...pits].sort(([left], [right]) => left - right);
  const platforms: Platform[] = [];
  let start = 0;
  for (const [x, width] of sortedPits) {
    if (x > start)
      platforms.push({ x: start, y: surfaceY, width: x - start, height: 90 });
    start = x + width;
  }
  if (start < worldWidth) {
    platforms.push({
      x: start,
      y: surfaceY,
      width: worldWidth - start,
      height: 90,
    });
  }
  return platforms;
}

function createStairs(
  startX: number,
  baseY: number,
  count: number,
  stepWidth: number,
  rise: number,
): Platform[] {
  return Array.from({ length: count }, (_, index) => ({
    x: startX + index * stepWidth,
    y: baseY - (index + 1) * rise,
    width: stepWidth + 24,
    height: 22,
  }));
}

function brickClusters(
  starts: number[],
  keepOriginalHeight: number[] = [],
  baseY = groundY,
) {
  const patterns: Array<Array<[number, number]>> = [
    [
      [0, 0],
      [72, 0],
      [144, 0],
      [144, -64],
      [216, -64],
      [288, -64],
      [288, -128],
      [360, -128],
      [432, -128],
    ],
    [
      [0, 0],
      [44, 0],
      [88, 0],
      [132, 0],
      [176, 0],
      [220, 0],
      [264, 0],
      [0, -48],
      [264, -48],
      [0, -96],
      [264, -96],
      [44, -96],
      [88, -96],
      [132, -96],
      [176, -96],
      [220, -96],
    ],
    [
      [0, 0],
      [44, 0],
      [88, 0],
      [132, 0],
      [176, 0],
      [220, 0],
      [264, 0],
      [308, 0],
      [44, -48],
      [88, -48],
      [132, -48],
      [176, -48],
      [220, -48],
      [264, -48],
      [88, -96],
      [132, -96],
      [176, -96],
      [220, -96],
      [132, -144],
      [176, -144],
    ],
    [
      [0, 0],
      [44, 0],
      [88, 0],
      [176, 0],
      [220, 0],
      [264, 0],
      [0, -48],
      [264, -48],
      [0, -96],
      [264, -96],
      [44, -144],
      [88, -144],
      [132, -144],
      [176, -144],
      [220, -144],
    ],
  ];
  return starts.flatMap((start, clusterIndex) =>
    patterns[clusterIndex % patterns.length]!.map(
      ([offsetX, offsetY], index) => ({
        x: start + offsetX,
        y: baseY - (keepOriginalHeight.includes(start) ? 120 : 136) + offsetY,
        coins:
          (index + clusterIndex) % 6 === 0
            ? 2
            : (index + clusterIndex) % 5 === 0
              ? 1
              : 0,
      }),
    ),
  );
}

export function createThemeEnemySpawns(
  palette: LevelDefinition["palette"],
  surfaces: Platform[],
  pits: Array<[number, number]>,
  overlapsBossArena: (x: number, width?: number) => boolean,
): EnemySpawn[] {
  const spawnOnSurface = (
    id: string,
    kind: EnemySpawn["kind"],
    x: number,
    width: number,
    height: number,
    speed: number,
    health = 1,
    patrolDistance = 0,
  ): EnemySpawn | undefined => {
    if (overlapsBossArena(x, width)) return undefined;
    const center = x + width / 2;
    const surface = surfaces.find(
      (candidate) =>
        candidate.width >= width &&
        center >= candidate.x &&
        center <= candidate.x + candidate.width &&
        (candidate.y < groundY ||
          !pits.some(
            ([pitX, pitWidth]) => center >= pitX && center <= pitX + pitWidth,
          )),
    );
    if (!surface) return undefined;
    const safeX = Math.max(
      surface.x,
      Math.min(x, surface.x + surface.width - width),
    );
    return {
      id,
      kind,
      x: safeX,
      y: surface.y - height,
      width,
      height,
      patrolDistance: Math.min(
        patrolDistance,
        Math.max(0, surface.width - width),
      ),
      speed,
      health,
    };
  };
  const airborne = (
    id: string,
    kind: EnemySpawn["kind"],
    x: number,
    y: number,
    width: number,
    height: number,
    speed: number,
    patrolDistance: number,
    health = 1,
  ): EnemySpawn | undefined =>
    overlapsBossArena(x, width)
      ? undefined
      : {
          id,
          kind,
          x,
          y,
          width,
          height,
          patrolDistance,
          speed,
          health,
        };
  const ground = (
    id: string,
    kind: EnemySpawn["kind"],
    x: number,
    width: number,
    height: number,
    speed: number,
    health = 1,
    patrolDistance = 0,
  ) =>
    spawnOnSurface(id, kind, x, width, height, speed, health, patrolDistance);

  if (palette === "dungeon") {
    return [
      ...[1750, 3900, 8400].flatMap((x, index) => {
        const rat = ground(`dungeon-rat-${index + 1}`, "rat", x, 30, 24, 190);
        return rat ? [rat] : [];
      }),
      ...[5000, 10400].flatMap((x, index) => {
        const golem = ground(
          `dungeon-golem-${index + 1}`,
          "golem",
          x,
          72,
          70,
          0,
          3,
        );
        return golem ? [golem] : [];
      }),
    ];
  }
  if (palette === "mountains") {
    return [
      ...[1900, 7000, 10800].flatMap((x, index) => {
        const snowball = ground(
          `mountains-snowball-${index + 1}`,
          "snowball",
          x,
          60,
          60,
          170,
        );
        return snowball ? [snowball] : [];
      }),
    ];
  }
  if (palette === "sky") {
    return [
      ...[1810, 4510, 9910].flatMap((x, index) => {
        const cannon = ground(
          `sky-cannon-${index + 1}`,
          "cannon",
          x,
          54,
          48,
          0,
        );
        return cannon ? [cannon] : [];
      }),
    ];
  }
  if (palette === "boss") {
    return [
      ...[1650, 3700, 5600, 7600, 9700].flatMap((x, index) => {
        const spider = airborne(
          `boss-spider-${index + 1}`,
          "spider",
          x,
          78,
          42,
          38,
          0,
          0,
        );
        return spider ? [spider] : [];
      }),
      ...[2300, 4300, 6300, 8300, 10100].flatMap((x, index) => {
        const bat = airborne(
          `boss-bat-${index + 1}`,
          "bat",
          x,
          145,
          44,
          32,
          0,
          360,
        );
        return bat ? [bat] : [];
      }),
      ...[2800, 9400].flatMap((x, index) => {
        const dragon = ground(
          `boss-dragon-${index + 1}`,
          "dragon",
          x,
          72,
          56,
          0,
          3,
        );
        return dragon ? [dragon] : [];
      }),
    ];
  }
  return [];
}

export function createLevel(options: {
  name: string;
  location: string;
  palette: LevelDefinition["palette"];
  durationSeconds: number;
  boatPit?: {
    x: number;
    width: number;
    theme: NonNullable<MovingPlatformDefinition["theme"]>;
  };
  pits?: Array<[number, number]>;
  platforms?: Platform[];
  movingPlatforms?: MovingPlatformDefinition[];
  solidObstacles?: Platform[];
  bricks?: Array<{ x: number; y: number; coins?: number }>;
  pickupX?: number;
  pickupXs?: number[];
  fireFlowerXs?: number[];
  enemyXs?: number[];
  enemyKinds?: EnemySpawn["kind"][];
  stairRewards?: Array<{ x: number; y: number }>;
  coinArcs?: Array<{ x: number; y: number; count?: number; rise?: number }>;
  fireHazardXs?: number[];
  flowerPipeIndexes?: number[];
  firebarPipeIndexes?: number[];
  secretRoom?: SecretRoom | null;
  bounceClouds?: Platform[];
  bossArena?: boolean;
  bossType?: BossType;
  jumpCeilingY?: number | null;
}): LevelDefinition {
  const bossType =
    options.bossType ?? (options.bossArena ? "final" : undefined);
  const hasBoss = bossType !== undefined;
  const worldWidth = hasBoss ? bossWorldWidth : standardWorldWidth;
  const levelGroundY = groundY;
  const bossX = hasBoss ? worldWidth - 1510 : null;
  const bossArenaStart = bossX === null ? null : bossX - BOSS_ARENA_LEFT_OFFSET;
  const bossArenaEnd = bossX === null ? null : bossX + BOSS_ARENA_RIGHT_OFFSET;
  const bossTraversalStart = bossX === null ? null : bossX - 1200;
  const overlapsBossArena = (x: number, width = 1) =>
    bossArenaStart !== null &&
    bossArenaEnd !== null &&
    x < bossArenaEnd &&
    x + width > bossArenaStart;
  const finalArenaPlatforms: Platform[] =
    bossType === "final"
      ? [
          { x: bossX! - 339, y: levelGroundY - 60, width: 140, height: 20 },
          { x: bossX! + 200, y: levelGroundY - 60, width: 140, height: 20 },
        ]
      : [];
  const bossShelters = finalArenaPlatforms;
  const skyArenaCloudX = bossType === "sky" ? Math.max(0, bossX! - 1200) : null;
  const maxJumpPitWidth = options.palette === "sky" ? 615 : 128;
  const pitDefinitions = [...(options.pits ?? [])]
    .sort(([left], [right]) => left - right)
    .map(
      ([x, width]) =>
        [
          x,
          Math.min(
            width,
            x === options.boatPit?.x ? options.boatPit.width : maxJumpPitWidth,
          ),
        ] as [number, number],
    );
  const pits = pitDefinitions.filter(
    ([x, width]) =>
      bossTraversalStart === null ||
      bossArenaEnd === null ||
      x + width <= bossTraversalStart ||
      x >= bossArenaEnd,
  );
  const hardPlatforms = [
    ...buildGround(worldWidth, pits, levelGroundY),
    ...(options.platforms ?? []),
    ...finalArenaPlatforms,
  ].flatMap((platform) => {
    if (skyArenaCloudX === null) return [platform];
    if (platform.x >= skyArenaCloudX) return [];
    const width = Math.min(platform.width, skyArenaCloudX - platform.x);
    return width >= 42 ? [{ ...platform, width }] : [];
  });
  let bounceClouds: BounceCloud[] = (options.bounceClouds ?? []).map(
    (cloud, index) => ({
      ...cloud,
      id: `sky-cloud-${index + 1}`,
      pulsePhase: (index % 5) * 0.72,
    }),
  );
  if (bossType === "sky") {
    const arenaCloudX = skyArenaCloudX!;
    const approachClouds = bounceClouds.filter(
      (cloud) => cloud.x + cloud.width <= arenaCloudX,
    );
    const lastApproachCloud = approachClouds.at(-1);
    if (lastApproachCloud) {
      const gap = arenaCloudX - (lastApproachCloud.x + lastApproachCloud.width);
      if (gap > 32 && gap < 164) lastApproachCloud.width += gap - 32;
    }
    bounceClouds = [
      ...approachClouds,
      {
        id: "sky-boss-arena-cloud",
        x: arenaCloudX,
        y: levelGroundY,
        width: worldWidth - arenaCloudX,
        height: 60,
        pulsePhase: 0,
        protectedDuringBossFight: true,
      },
    ];
  }
  const checkpointXs = [
    0,
    worldWidth * 0.32,
    worldWidth * 0.64,
    worldWidth * 0.86,
  ].filter((x) => x < worldWidth);
  const checkpointSpawnXs = checkpointXs.map((x, index) => {
    let spawnX = index === 0 ? 80 : x;
    for (const pit of pitDefinitions) {
      if (spawnX + 42 > pit[0] && spawnX < pit[0] + pit[1]) {
        spawnX = pit[0] + pit[1] + 200;
      }
    }
    return Math.min(spawnX, worldWidth - 80);
  });
  const lastCheckpointIndex = checkpointSpawnXs.length - 1;
  if (
    bossX !== null &&
    checkpointSpawnXs[lastCheckpointIndex]! >= bossX - 300
  ) {
    const beforeBossCheckpoint = [
      360, 380, 400, 420, 440, 460, 480, 500, 520, 540, 560, 580, 600, 620, 640,
      660, 700, 750, 800, 850, 900, 950, 1000, 1100, 1200, 1250, 1300, 1350,
      1400,
    ]
      .map((distance) => bossX - distance)
      .find(
        (candidate) =>
          candidate >= checkpointSpawnXs[lastCheckpointIndex - 1]! + 400 &&
          candidate + 42 < bossX - 300 &&
          !pitDefinitions.some(
            ([pitX, width]) =>
              candidate + 42 > pitX && candidate < pitX + width,
          ) &&
          !pitDefinitions.some(
            ([pitX]) => pitX >= candidate + 42 && pitX - (candidate + 42) < 200,
          ) &&
          !options.solidObstacles?.some(
            (obstacle) =>
              candidate + 42 > obstacle.x &&
              candidate < obstacle.x + obstacle.width,
          ),
      );
    if (beforeBossCheckpoint !== undefined) {
      checkpointSpawnXs[lastCheckpointIndex] = beforeBossCheckpoint;
    }
  }
  const skyBossCheckpointX = checkpointSpawnXs[checkpointSpawnXs.length - 1]!;
  let bricks = (options.bricks ?? [])
    .map(({ x, y, coins = 0 }, index) => ({
      id: `${options.palette}-brick-${index + 1}`,
      x,
      y,
      width: 44,
      height: 32,
      coins,
    }))
    .filter((brick) => brick.x >= 0 && brick.x + brick.width <= worldWidth)
    .filter(
      (brick) =>
        !pits.some(
          ([pitX, width]) =>
            brick.x < pitX + width && brick.x + brick.width > pitX,
        ),
    )
    .filter((brick) => !overlapsBossArena(brick.x, brick.width));
  const movingPlatforms = (
    options.movingPlatforms ??
    (options.boatPit
      ? pitBoatRoute(
          options.boatPit.theme,
          options.boatPit.x,
          options.boatPit.width,
        )
      : [])
  ).filter(
    (platform) =>
      platform.width > 0 &&
      platform.fromX >= 0 &&
      platform.toX + platform.width <= worldWidth &&
      !overlapsBossArena(platform.fromX, platform.width) &&
      pits.some(
        ([pitX, width]) =>
          platform.fromX >= pitX &&
          platform.toX + platform.width <= pitX + width,
      ),
  );
  const obstacles = options.solidObstacles ?? [];
  const flowerPipeIndexes = new Set(options.flowerPipeIndexes ?? []);
  const firebarPipeIndexes = new Set(options.firebarPipeIndexes ?? []);
  const requestedEnemyXs = options.enemyXs ?? [];
  const specialEnemyXs = requestedEnemyXs.map((x, index) => {
    const kind = options.enemyKinds?.[index];
    const patrolDistance = kind === "snowman" ? 0 : 100 + (index % 3) * 28;
    const isPipeFlower = options.enemyKinds?.[index] === "pipe-flower";
    const enemyWidth = kind === "snowman" ? 58 : 42;
    const isSafe = (candidate: number) =>
      candidate >= 100 &&
      candidate < worldWidth - 100 &&
      (!options.bossArena || candidate >= 1400) &&
      checkpointSpawnXs.every(
        (spawnX) =>
          Math.abs(spawnX - candidate) >=
          (options.palette === "sky" ? 180 : 400),
      ) &&
      (!isPipeFlower ||
        !obstacles.some(
          (obstacle) =>
            candidate + enemyWidth + patrolDistance / 2 > obstacle.x &&
            candidate - patrolDistance / 2 < obstacle.x + obstacle.width,
        )) &&
      (!isPipeFlower ||
        !bricks.some(
          (brick) =>
            candidate + 42 + patrolDistance / 2 > brick.x &&
            candidate - patrolDistance / 2 < brick.x + brick.width,
        )) &&
      (options.palette === "water" ||
        options.palette === "sky" ||
        requestedEnemyXs.every(
          (otherX, otherIndex) =>
            otherIndex === index || Math.abs(otherX - candidate) >= 200,
        )) &&
      (options.palette === "water" ||
        options.palette === "sky" ||
        !pits.some(
          ([pitX, width]) =>
            candidate + enemyWidth + patrolDistance / 2 > pitX &&
            candidate - patrolDistance / 2 < pitX + width,
        ));
    if (isSafe(x)) return x;
    const candidates = [320, -320, 640, -640, 960, -960, 1280, -1280].map(
      (offset) => x + offset,
    );
    return candidates.find(isSafe) ?? x;
  });
  const pipes: PipeDefinition[] = obstacles
    .map((obstacle, index) => ({
      ...obstacle,
      y:
        options.palette === "sky" ? levelGroundY - obstacle.height : obstacle.y,
      id: `${options.palette}-pipe-${index + 1}`,
      kind: (flowerPipeIndexes.has(index)
        ? "flower"
        : firebarPipeIndexes.has(index)
          ? "firebar"
          : "plain") as PipeDefinition["kind"],
    }))
    .filter((pipe) => !overlapsBossArena(pipe.x, pipe.width));
  for (const [enemyIndex, x] of specialEnemyXs.entries()) {
    if (options.enemyKinds?.[enemyIndex] !== "pipe-flower") continue;
    const closestPipe = pipes.reduce<PipeDefinition | undefined>(
      (closest, pipe) =>
        !closest ||
        Math.abs(pipe.x + pipe.width / 2 - x) <
          Math.abs(closest.x + closest.width / 2 - x)
          ? pipe
          : closest,
      undefined,
    );
    if (
      closestPipe &&
      Math.abs(closestPipe.x + closestPipe.width / 2 - x) < 160
    ) {
      closestPipe.kind = "flower";
    } else {
      pipes.push({
        id: `${options.palette}-pipe-special-${enemyIndex + 1}`,
        kind: "flower",
        x,
        y: levelGroundY - 84,
        width: 72,
        height: 84,
      });
    }
  }
  const arenaPipes = pipes.filter(
    (pipe) => !overlapsBossArena(pipe.x, pipe.width),
  );
  pipes.splice(0, pipes.length, ...arenaPipes);
  bricks = bricks.filter(
    (brick) =>
      !pipes.some(
        (pipe) =>
          brick.x < pipe.x + pipe.width &&
          brick.x + brick.width > pipe.x &&
          brick.y < pipe.y + pipe.height &&
          brick.y + brick.height > pipe.y - 88,
      ),
  );
  const pickupXs = [
    options.pickupX,
    ...(options.pickupXs ?? []),
    ...(options.fireFlowerXs ?? []),
  ].filter((x): x is number => x !== undefined);
  const commonEnemySpacing =
    options.palette === "sky" ? 520 : options.palette === "water" ? 200 : 150;
  const commonLandEnemyKinds = [
    "walker",
    "thrower",
    "flyer",
    "burrower",
    "armored",
  ] as const;
  const commonEnemyXs = Array.from(
    { length: Math.ceil((worldWidth - 900) / commonEnemySpacing) },
    (_, index) => 900 + index * commonEnemySpacing,
  )
    .filter(
      (x) =>
        x < worldWidth - 450 &&
        (!hasBoss || x < worldWidth - 1700) &&
        !overlapsBossArena(x, 42 + 100) &&
        (!options.bossArena || x >= 1400) &&
        (options.palette === "water" ||
          options.palette === "sky" ||
          !pits.some(
            ([pitX, width]) => x + 42 + 50 > pitX && x - 50 < pitX + width,
          )) &&
        !checkpointSpawnXs.some(
          (spawnX) =>
            Math.abs(spawnX - x) < (options.palette === "water" ? 200 : 400),
        ) &&
        (options.palette === "water" ||
          !specialEnemyXs.some((specialX) => Math.abs(specialX - x) < 180)) &&
        (options.palette === "water" ||
          !pickupXs.some((pickupX) => Math.abs(pickupX - x) < 220)) &&
        (options.palette === "water" ||
          !options.solidObstacles?.some(
            (obstacle) => Math.abs(obstacle.x - x) < 110,
          )) &&
        (options.palette === "water" ||
          !options.fireHazardXs?.some(
            (hazardX) => Math.abs(hazardX - x) < 100,
          )),
    )
    .filter(() => specialEnemyXs.length > 0 || Boolean(options.bossArena));
  const enemySpawns: EnemySpawn[] = [
    ...commonEnemyXs.map((x, index) => {
      const kind: EnemySpawn["kind"] =
        options.palette === "water"
          ? index % 3 === 0
            ? "jellyfish"
            : "fish"
          : options.palette === "sky"
            ? index % 2 === 0
              ? "storm-orb"
              : "cloud-ray"
            : commonLandEnemyKinds[index % commonLandEnemyKinds.length]!;
      const isFlying =
        kind === "flyer" || kind === "cloud-ray" || kind === "storm-orb";
      return {
        id: `${options.palette}-${kind}-common-${index + 1}`,
        kind,
        x,
        y:
          levelGroundY -
          (kind === "storm-orb"
            ? 220
            : kind === "cloud-ray"
              ? 170
              : kind === "jellyfish"
                ? 190
                : kind === "fish"
                  ? 160
                  : isFlying
                    ? 150
                    : 42),
        width: 42,
        height: 42,
        patrolDistance: 100,
        speed: isFlying || kind === "thrower" ? 92 : 58,
        health: kind === "armored" ? 3 : 1,
      };
    }),
    ...createThemeEnemySpawns(
      options.palette,
      hardPlatforms,
      pits,
      overlapsBossArena,
    ),
    ...specialEnemyXs.flatMap((x, index) => {
      const kind = options.enemyKinds?.[index] ?? "walker";
      if (kind === "pipe-flower") return [];
      const health = kind === "armored" ? 3 : 1;
      return [
        {
          id: `${options.palette}-${kind}-${index + 1}`,
          kind,
          x,
          y:
            levelGroundY -
            (kind === "storm-orb"
              ? 230
              : kind === "gust" || kind === "cloud-ray"
                ? 170
                : kind === "flyer"
                  ? 150
                  : kind === "fish"
                    ? 160
                    : kind === "jellyfish"
                      ? 190
                      : kind === "snowman"
                        ? 68
                        : 42),
          width: kind === "snowman" ? 58 : 42,
          height: kind === "snowman" ? 68 : 42,
          patrolDistance: kind === "snowman" ? 0 : 100 + (index % 3) * 28,
          speed:
            kind === "snowman"
              ? 0
              : kind === "fish" || kind === "flyer" || kind === "cloud-ray"
                ? 86 + (index % 2) * 14
                : 55 + (index % 2) * 12,
          health,
        },
      ];
    }),
    ...pipes
      .filter((pipe) => pipe.kind === "flower")
      .map((pipe) => ({
        id: `${pipe.id}-flower`,
        kind: "pipe-flower" as const,
        x: pipe.x + (pipe.width - 42) / 2,
        y: pipe.y - 42,
        width: 42,
        height: 42,
        patrolDistance: 0,
        speed: 0,
        health: 1,
      })),
    ...(bossType
      ? [
          {
            id: `${bossType}-boss`,
            kind: "boss" as const,
            bossType,
            x: bossX!,
            y: levelGroundY - 112,
            width: 112,
            height: 112,
            patrolDistance: 180,
            speed: bossType === "final" ? 94 : 82,
            health: bossType === "final" ? 9 : 6,
          },
        ]
      : []),
  ];
  const fireHazards = (options.fireHazardXs ?? [])
    .map((x, index) => ({
      id: `${options.palette}-firebar-${index + 1}`,
      x,
      y: levelGroundY - 84,
      length: 74,
      periodSeconds: 2.8,
      activeSeconds: 0.75,
      phaseSeconds: index * 1.2,
    }))
    .filter(
      (hazard) =>
        !overlapsBossArena(hazard.x - hazard.length, hazard.length * 2),
    );
  const placedEnemies =
    options.palette === "sky"
      ? enemySpawns.map((enemy) => {
          if (
            !["walker", "thrower", "burrower", "armored"].includes(enemy.kind)
          )
            return enemy;
          const supports = hardPlatforms.filter(
            (surface) => surface.width >= enemy.width,
          );
          const surface = supports.reduce<
            (typeof supports)[number] | undefined
          >((closest, candidate) => {
            const candidateX = Math.max(
              candidate.x,
              Math.min(enemy.x, candidate.x + candidate.width - enemy.width),
            );
            const distance = Math.abs(candidateX - enemy.x);
            const closestX = closest
              ? Math.max(
                  closest.x,
                  Math.min(enemy.x, closest.x + closest.width - enemy.width),
                )
              : Number.POSITIVE_INFINITY;
            return distance < Math.abs(closestX - enemy.x)
              ? candidate
              : closest;
          }, undefined);
          if (!surface) return enemy;
          const x = Math.max(
            surface.x + enemy.patrolDistance / 2,
            Math.min(
              enemy.x,
              surface.x +
                surface.width -
                enemy.width -
                enemy.patrolDistance / 2,
            ),
          );
          return {
            ...enemy,
            x,
            y: surface.y - enemy.height,
            patrolDistance: Math.min(
              enemy.patrolDistance,
              Math.max(0, surface.width - enemy.width),
            ),
          };
        })
      : options.palette === "mountains"
        ? enemySpawns.map((enemy) => {
            if (enemy.kind !== "snowman") return enemy;
            const centerX = enemy.x + enemy.width / 2;
            const surface = hardPlatforms
              .filter(
                (candidate) =>
                  candidate.width >= enemy.width &&
                  centerX >= candidate.x &&
                  centerX <= candidate.x + candidate.width,
              )
              .sort((left, right) => left.y - right.y)[0];
            if (!surface) return enemy;
            const x = Math.max(
              surface.x,
              Math.min(enemy.x, surface.x + surface.width - enemy.width),
            );
            return { ...enemy, x, y: surface.y - enemy.height };
          })
        : enemySpawns;
  const arenaEnemies = placedEnemies.filter(
    (enemy) =>
      enemy.kind === "boss" ||
      !overlapsBossArena(
        enemy.x - enemy.patrolDistance / 2,
        enemy.width + enemy.patrolDistance,
      ),
  );
  for (const pipe of pipes.filter(
    (candidate) => candidate.kind === "firebar",
  )) {
    const attachedHazard = fireHazards.reduce<
      (typeof fireHazards)[number] | undefined
    >(
      (closest, hazard) =>
        !closest ||
        Math.abs(hazard.x - (pipe.x + pipe.width / 2)) <
          Math.abs(closest.x - (pipe.x + pipe.width / 2))
          ? hazard
          : closest,
      undefined,
    );
    if (
      attachedHazard &&
      Math.abs(attachedHazard.x - (pipe.x + pipe.width / 2)) < 220
    ) {
      attachedHazard.x = pipe.x + pipe.width / 2;
      attachedHazard.y = pipe.y - 10;
    }
  }

  const safePickupX = (preferredX: number) => {
    let x = Math.max(0, Math.min(preferredX, worldWidth - 42));
    for (
      let attempt = 0;
      attempt < pipes.length + pits.length + 1;
      attempt += 1
    ) {
      const pipe = pipes.find(
        (candidate) =>
          x < candidate.x + candidate.width + 24 && x + 42 > candidate.x - 24,
      );
      if (pipe) {
        x = Math.min(pipe.x + pipe.width + 30, worldWidth - 42);
        continue;
      }
      const pit = pits.find(
        ([pitX, pitWidth]) => x < pitX + pitWidth + 10 && x + 42 > pitX - 10,
      );
      if (pit) {
        x = Math.min(pit[0] + pit[1] + 12, worldWidth - 42);
        continue;
      }
      const checkpointSpawn = checkpointSpawnXs.find(
        (spawnX) => x < spawnX + 42 && x + 42 > spawnX - 6,
      );
      if (checkpointSpawn !== undefined) {
        x = Math.min(checkpointSpawn + 42 + 24, worldWidth - 42);
        continue;
      }
      break;
    }
    return x;
  };
  const skySurfaceFor = (preferredX: number, width: number) => {
    const surfaces = [...hardPlatforms, ...bounceClouds];
    const surface = surfaces.reduce<(typeof surfaces)[number] | undefined>(
      (closest, candidate) => {
        if (candidate.width < width) return closest;
        const candidateCenter = candidate.x + candidate.width / 2;
        const currentCenter = closest
          ? closest.x + closest.width / 2
          : Number.POSITIVE_INFINITY;
        return Math.abs(candidateCenter - preferredX - width / 2) <
          Math.abs(currentCenter - preferredX - width / 2)
          ? candidate
          : closest;
      },
      undefined,
    );
    if (!surface) return { x: preferredX, y: levelGroundY };
    const x = Math.max(
      surface.x,
      Math.min(preferredX, surface.x + surface.width - width),
    );
    return { x, y: surface.y };
  };
  const placeSkyPickup = (
    preferredX: number,
    width: number,
    height: number,
    verticalOffset: number,
  ) => {
    const candidateX = safePickupX(preferredX);
    const surface = skySurfaceFor(candidateX, width);
    return {
      x: surface.x,
      y: surface.y - height - verticalOffset,
    };
  };
  const placeSkyBossArenaPickup = (
    preferredX: number,
    width: number,
    height: number,
  ) => {
    const arenaCloud = bounceClouds.find(
      (cloud) => cloud.id === "sky-boss-arena-cloud",
    )!;
    return {
      x: Math.max(
        arenaCloud.x,
        Math.min(preferredX, arenaCloud.x + arenaCloud.width - width),
      ),
      y: arenaCloud.y - height,
    };
  };

  return {
    name: options.name,
    location: options.location,
    palette: options.palette,
    worldWidth,
    groundY: levelGroundY,
    jumpCeilingY: options.jumpCeilingY ?? null,
    waterSurfaceY: options.palette === "water" ? 210 : null,
    platforms: hardPlatforms,
    pipes,
    solidObstacles: [
      ...pipes.map(({ id: _id, kind: _kind, ...obstacle }) => obstacle),
      ...(options.palette === "dungeon" || options.palette === "boss"
        ? [
            {
              x: 0,
              y: 0,
              width: worldWidth,
              height: options.palette === "dungeon" ? 108 : 62,
            },
          ]
        : []),
    ],
    pits: pits.map(([x, width]) => ({ x, width })),
    bricks,
    growthPickups: [
      ...[...new Set([options.pickupX, ...(options.pickupXs ?? [])])]
        .filter((x): x is number => x !== undefined)
        .map((x, index) => ({
          id: `${options.palette}-mushroom-${index + 1}`,
          ...(options.palette === "sky"
            ? placeSkyPickup(x, 42, 44, 0)
            : { x: safePickupX(x), y: levelGroundY - 45 }),
        })),
      ...(bossType && bossType !== "final"
        ? [
            {
              id: `${bossType}-boss-mushroom`,
              ...(options.palette === "sky"
                ? bossType === "sky"
                  ? placeSkyBossArenaPickup(skyBossCheckpointX + 140, 42, 44)
                  : placeSkyPickup(worldWidth - 1900, 42, 44, 0)
                : {
                    x: safePickupX(
                      worldWidth - (bossType === "mountains" ? 1900 : 1760),
                    ),
                    y: levelGroundY - 45,
                  }),
            },
          ]
        : []),
    ].filter(
      (pickup) =>
        !overlapsBossArena(pickup.x, 42) ||
        pickup.id === `${bossType}-boss-mushroom`,
    ),
    fireFlowerPickups: [
      ...(options.fireFlowerXs ?? []).map((x, index) => ({
        id: `${options.palette}-flower-${index + 1}`,
        ...(options.palette === "sky"
          ? placeSkyPickup(x, 46, 42, 0)
          : { x: safePickupX(x), y: levelGroundY - 42 }),
      })),
      ...(bossType === "final"
        ? finalArenaPlatforms.map((platform, index) => ({
            id: `final-boss-flower-${index + 1}`,
            x: platform.x + (platform.width - 46) / 2,
            y: platform.y - 42,
          }))
        : bossType
          ? [
              {
                id: `${bossType}-boss-flower`,
                ...(options.palette === "sky"
                  ? bossType === "sky"
                    ? placeSkyBossArenaPickup(skyBossCheckpointX + 620, 46, 42)
                    : placeSkyPickup(worldWidth - 1650, 46, 42, 0)
                  : {
                      x: safePickupX(
                        worldWidth - (bossType === "mountains" ? 1650 : 1700),
                      ),
                      y: levelGroundY - 42,
                    }),
              },
            ]
          : []),
    ].filter(
      (pickup) =>
        !overlapsBossArena(pickup.x, 46) ||
        (bossType === "final"
          ? pickup.id.startsWith("final-boss-flower-")
          : pickup.id.startsWith(`${bossType}-boss-flower`)),
    ),
    bonusCoins: [
      ...(options.stairRewards ?? []).flatMap(({ x, y }, rewardIndex) =>
        Array.from({ length: 4 }, (_, coinIndex) => ({
          id: `${options.palette}-stair-coin-${rewardIndex + 1}-${coinIndex + 1}`,
          x: x + coinIndex * 34,
          y,
        })),
      ),
      ...(options.coinArcs ?? []).flatMap((arc, arcIndex) => {
        const count = arc.count ?? 6;
        return Array.from({ length: count }, (_, coinIndex) => {
          const phase = count > 1 ? coinIndex / (count - 1) : 0.5;
          return {
            id: `${options.palette}-free-coin-${arcIndex + 1}-${coinIndex + 1}`,
            x: arc.x + coinIndex * 32,
            y: arc.y - Math.sin(phase * Math.PI) * (arc.rise ?? 56),
          };
        });
      }),
    ].filter(
      (coin) =>
        coin.x >= 0 &&
        coin.x + 16 <= worldWidth &&
        !overlapsBossArena(coin.x, 16),
    ),
    fireHazards,
    movingPlatforms,
    bounceClouds,
    enemies: arenaEnemies,
    bossShelters,
    secretRoom: options.secretRoom ?? null,
    checkpoints: checkpointXs.map((x, index) => {
      const isBossCheckpoint =
        bossType !== undefined && index === lastCheckpointIndex;
      const spawnX = checkpointSpawnXs[index]!;
      return {
        x: isBossCheckpoint || options.palette === "sky" ? spawnX : x,
        spawnX,
      };
    }),
    exitX: worldWidth - 42,
    durationSeconds: options.durationSeconds,
    bossArena: options.bossArena ?? false,
    bossType,
  };
}

function pitBoatRoute(
  theme: MovingPlatformDefinition["theme"],
  pitX: number,
  pitWidth: number,
): MovingPlatformDefinition[] {
  const boatWidth = 110;
  const gap = 75;
  const travel = 18;
  const count = 3;
  const routeWidth = count * boatWidth + (count - 1) * gap;
  const inset = (pitWidth - routeWidth) / 2;
  return Array.from({ length: count }, (_, index) => {
    const x = pitX + inset + index * (boatWidth + gap);
    return {
      id: `${theme}-pit-${pitX}-boat-${index + 1}`,
      theme,
      initialDirection: index % 2 === 0 ? 1 : -1,
      x,
      fromX: x - travel,
      toX: x + travel,
      y: groundY - 48,
      width: boatWidth,
      speed: 20 + index * 4,
    };
  });
}

const CAMPAIGN_LEVELS: LevelDefinition[] = [
  createLevel({
    name: "Луга",
    location: "Луга",
    palette: "meadow",
    bossType: "meadow",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    boatPit: { x: 10100, width: 600, theme: "meadow" },
    pits: [
      [1700, 152],
      [2700, 176],
      [3650, 184],
      [5800, 216],
      [7900, 160],
      [8700, 176],
      [10100, 600],
      [11900, 152],
    ],
    solidObstacles: [
      { x: 1500, y: 370, width: 58, height: 80 },
      { x: 3400, y: 364, width: 64, height: 86 },
      { x: 4700, y: 372, width: 56, height: 78 },
      { x: 5600, y: 360, width: 70, height: 90 },
      { x: 11600, y: 372, width: 56, height: 78 },
      { x: 13760, y: 364, width: 64, height: 86 },
    ],
    platforms: [
      ...createStairs(900, groundY, 4, 76, 28),
      ...createStairs(2600, groundY, 5, 88, 34),
      ...createStairs(8250, groundY, 4, 82, 30),
      { x: 5100, y: 330, width: 230, height: 22 },
      { x: 7100, y: 350, width: 280, height: 22 },
      { x: 9400, y: 315, width: 240, height: 22 },
    ],
    flowerPipeIndexes: [4, 5],
    firebarPipeIndexes: [1],
    // Keep this cluster at its original height: the lifted bottom row blocks
    // the jump from the adjacent pit before the player can clear its far edge.
    bricks: brickClusters(
      [
        240, 650, 1020, 1700, 2200, 3000, 4300, 5200, 6400, 7600, 8900, 10900,
        11900, 12300, 13350,
      ],
      [8900],
    ),
    pickupX: 420,
    pickupXs: [6900, 9650],
    fireFlowerXs: [650, 3250, 9300],
    enemyXs: [4050, 4750, 6600, 7100, 8600, 9800, 11300],
    enemyKinds: [
      "walker",
      "thrower",
      "flyer",
      "walker",
      "burrower",
      "thrower",
      "walker",
    ],
    stairRewards: [
      { x: 2960, y: 225 },
      { x: 8500, y: 225 },
    ],
    coinArcs: [
      { x: 1380, y: 310 },
      { x: 2370, y: 270, rise: 72 },
      { x: 3500, y: 300 },
      { x: 5680, y: 280, rise: 82 },
      { x: 7550, y: 300 },
      { x: 9880, y: 270, rise: 72 },
      { x: 11800, y: 290 },
      { x: 13000, y: 300 },
    ],
    fireHazardXs: [2200, 3400, 5200, 6800, 9250, 11600],
    secretRoom: createSecretRoomDefinition(0),
  }),
  createLevel({
    name: "Подземелье",
    location: "Подземелье",
    palette: "dungeon",
    bossType: "dungeon",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    boatPit: { x: 7550, width: 600, theme: "dungeon" },
    // Let the hero reach the tips of the shortest stalactites.
    jumpCeilingY: 80,
    pits: [
      [1500, 160],
      [2200, 168],
      [3450, 208],
      [5520, 152],
      [7550, 600],
      [8950, 184],
      [9800, 176],
      [11700, 200],
    ],
    flowerPipeIndexes: [3, 5],
    firebarPipeIndexes: [1],
    solidObstacles: [
      { x: 1900, y: 372, width: 58, height: 78 },
      { x: 2900, y: 366, width: 66, height: 84 },
      { x: 5100, y: 370, width: 62, height: 80 },
      { x: 6000, y: 362, width: 72, height: 88 },
      { x: 7200, y: 372, width: 58, height: 78 },
      { x: 10300, y: 368, width: 64, height: 82 },
      { x: 12100, y: 364, width: 70, height: 86 },
    ],
    platforms: [
      { x: 850, y: 360, width: 180, height: 22 },
      { x: 1120, y: 300, width: 170, height: 22 },
      ...createStairs(2450, groundY, 4, 88, 34),
      ...createStairs(4300, groundY, 4, 98, 42),
      ...createStairs(9100, groundY, 5, 90, 38),
      { x: 6700, y: 320, width: 320, height: 22 },
      { x: 8750, y: 340, width: 210, height: 22 },
      { x: 10700, y: 300, width: 240, height: 22 },
    ],
    bricks: brickClusters([
      240, 700, 1500, 2400, 3100, 4200, 4650, 6400, 8600, 9800, 10800, 12300,
      13400,
    ]),
    pickupX: 500,
    pickupXs: [4750, 6450, 9100],
    fireFlowerXs: [650, 2100, 4050, 4870, 9200],
    enemyXs: [1180, 1380, 2600, 5000, 6100, 8600, 10100, 11300, 11550],
    enemyKinds: [
      "walker",
      "flyer",
      "burrower",
      "armored",
      "pipe-flower",
      "thrower",
      "burrower",
      "armored",
      "flyer",
    ],
    stairRewards: [
      { x: 4570, y: 225 },
      { x: 9190, y: 215 },
    ],
    coinArcs: [
      { x: 1270, y: 300 },
      { x: 2300, y: 270, rise: 72 },
      { x: 3280, y: 300 },
      { x: 5250, y: 270, rise: 82 },
      { x: 7240, y: 280 },
      { x: 9550, y: 260, rise: 76 },
      { x: 11500, y: 285 },
      { x: 13150, y: 300 },
    ],
    fireHazardXs: [1300, 2800, 4800, 6050, 9200, 10650],
    secretRoom: createSecretRoomDefinition(1),
  }),
  createLevel({
    name: "Вода",
    location: "Вода",
    palette: "water",
    bossType: "water",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [1850, 160],
      [3900, 600],
      [6000, 232],
      [8250, 152],
      [10300, 200],
      [12000, 176],
    ],
    platforms: [
      { x: 700, y: 380, width: 250, height: 22 },
      { x: 1080, y: 330, width: 240, height: 22 },
      ...createStairs(2500, groundY, 4, 92, 32),
      { x: 5000, y: 370, width: 210, height: 22 },
      // A two-step route lets the small player climb over the tall pipe
      // beside the brick cluster without breaking any bricks.
      { x: 4330, y: 370, width: 140, height: 22 },
      { x: 4480, y: 286, width: 160, height: 22 },
      { x: 7200, y: 320, width: 220, height: 22 },
      ...createStairs(8500, groundY, 5, 90, 36),
      { x: 9400, y: 350, width: 280, height: 22 },
    ],
    solidObstacles: [
      { x: 1450, y: 300, width: 54, height: 150 },
      { x: 3350, y: 248, width: 58, height: 202 },
      { x: 4480, y: 286, width: 64, height: 164 },
      { x: 6600, y: 224, width: 58, height: 226 },
      { x: 7900, y: 276, width: 64, height: 174 },
      { x: 10050, y: 238, width: 58, height: 212 },
      { x: 11400, y: 292, width: 68, height: 158 },
    ],
    flowerPipeIndexes: [4, 5],
    firebarPipeIndexes: [6],
    bricks: brickClusters([
      250, 650, 1100, 1800, 2450, 3150, 4550, 4850, 5700, 6900, 7800, 8750,
      9550, 10700, 11800, 13000,
    ]),
    pickupX: 500,
    pickupXs: [4700, 9000],
    fireFlowerXs: [650, 2800, 9300],
    enemyXs: [
      1050, 2300, 3850, 4200, 4800, 5400, 5750, 7350, 9550, 9850, 11200, 11600,
    ],
    enemyKinds: [
      "fish",
      "jellyfish",
      "fish",
      "fish",
      "jellyfish",
      "fish",
      "jellyfish",
      "fish",
      "jellyfish",
      "fish",
      "jellyfish",
      "fish",
    ],
    stairRewards: [
      { x: 2760, y: 225 },
      { x: 8840, y: 215 },
    ],
    coinArcs: [
      { x: 1320, y: 300 },
      { x: 2500, y: 270, rise: 70 },
      { x: 3740, y: 290 },
      { x: 4850, y: 280, rise: 76 },
      { x: 5750, y: 260 },
      { x: 7200, y: 280 },
      { x: 8650, y: 270, rise: 72 },
      { x: 10100, y: 290 },
      { x: 11800, y: 275 },
      { x: 13000, y: 300 },
    ],
    fireHazardXs: [2200, 4100, 5200, 7350, 9550, 11400],
    secretRoom: createSecretRoomDefinition(2),
  }),
  createLevel({
    name: "Горы",
    location: "Горы",
    palette: "mountains",
    bossType: "mountains",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    boatPit: { x: 5850, width: 615, theme: "mountains" },
    pits: [
      [1600, 184],
      [2500, 168],
      [3750, 152],
      [5850, 615],
      [8050, 168],
      [9200, 184],
      [10250, 232],
      [12000, 160],
    ],
    solidObstacles: [
      { x: 1400, y: 370, width: 58, height: 80 },
      { x: 2100, y: 362, width: 68, height: 88 },
      { x: 3000, y: 368, width: 64, height: 82 },
      { x: 5300, y: 364, width: 72, height: 86 },
      { x: 7600, y: 370, width: 58, height: 80 },
      { x: 9550, y: 366, width: 66, height: 84 },
      { x: 10700, y: 368, width: 64, height: 82 },
    ],
    flowerPipeIndexes: [4, 6],
    firebarPipeIndexes: [0],
    platforms: [
      ...createStairs(700, groundY, 7, 92, 38),
      ...createStairs(4300, groundY, 5, 104, 46),
      ...createStairs(8700, groundY, 6, 96, 40),
      ...createStairs(11300, groundY, 4, 86, 32),
      { x: 6500, y: 280, width: 280, height: 22 },
      { x: 11000, y: 300, width: 240, height: 22 },
    ],
    bricks: brickClusters([
      300, 950, 1600, 2400, 3150, 4200, 4800, 7000, 7900, 9150, 10000, 10900,
      11900, 12600, 13500,
    ]),
    pickupX: 500,
    pickupXs: [4900, 9250],
    fireFlowerXs: [800, 1200, 3450, 8600],
    enemyXs: [
      1350, 2900, 3600, 4500, 7600, 10100, 11500, 1800, 5000, 7900, 11000,
    ],
    enemyKinds: [
      "walker",
      "flyer",
      "thrower",
      "burrower",
      "armored",
      "thrower",
      "pipe-flower",
      "snowman",
      "snowman",
      "snowman",
      "snowman",
    ],
    stairRewards: [
      { x: 1190, y: 120 },
      { x: 4740, y: 210 },
      { x: 9140, y: 200 },
    ],
    coinArcs: [
      { x: 1260, y: 270, rise: 72 },
      { x: 2300, y: 300 },
      { x: 3600, y: 275 },
      { x: 4740, y: 270, rise: 80 },
      { x: 5600, y: 260 },
      { x: 6900, y: 280 },
      { x: 7850, y: 270, rise: 76 },
      { x: 9100, y: 270 },
      { x: 10000, y: 280 },
      { x: 11700, y: 300 },
      { x: 13100, y: 280 },
    ],
    fireHazardXs: [1250, 2850, 4800, 7350, 9700, 11700],
    secretRoom: createSecretRoomDefinition(3),
  }),
  createLevel({
    name: "Небо",
    location: "Небо",
    palette: "sky",
    bossType: "sky",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [650, 600],
      [1550, 615],
      [2460, 615],
      [3370, 615],
      [4280, 615],
      [5190, 615],
      [6100, 615],
      [7010, 615],
      [7920, 615],
      [8830, 615],
      [9740, 615],
      [10650, 615],
      [11560, 615],
      [12470, 400],
    ],
    platforms: [
      { x: 1800, y: 270, width: 170, height: 18 },
      { x: 4500, y: 266, width: 180, height: 18 },
      { x: 7200, y: 262, width: 170, height: 18 },
      { x: 9900, y: 268, width: 180, height: 18 },
    ],
    bounceClouds: createSkyCloudRoute(),
    solidObstacles: [
      { x: 2305, y: 372, width: 66, height: 78 },
      { x: 4122, y: 368, width: 64, height: 82 },
      { x: 8584, y: 370, width: 62, height: 80 },
    ],
    bricks: brickClusters([240, 4980, 12100], [], skyBrickBaseY),
    pickupX: 500,
    pickupXs: [6030, 10900],
    fireFlowerXs: [900, 5100, 9450, 12450],
    enemyXs: [1150, 2200, 3300, 4400, 5500, 6600, 7700, 8800, 9900, 12260],
    enemyKinds: [
      "gust",
      "walker",
      "cloud-ray",
      "storm-orb",
      "cloud-ray",
      "gust",
      "cloud-ray",
      "cloud-ray",
      "gust",
      "cloud-ray",
    ],
    coinArcs: [
      { x: 1000, y: 260, rise: 56 },
      { x: 2850, y: 270, rise: 64 },
      { x: 4700, y: 254, rise: 52 },
      { x: 6500, y: 264, rise: 58 },
      { x: 8350, y: 250, rise: 62 },
      { x: 10200, y: 260, rise: 56 },
      { x: 11900, y: 250, rise: 62 },
    ],
    secretRoom: createSecretRoomDefinition(4),
  }),
  createLevel({
    name: "Логово босса",
    location: "Логово босса",
    palette: "boss",
    bossType: "final",
    durationSeconds: BOSS_ARENA_SECONDS,
    boatPit: { x: 10600, width: 600, theme: "boss" },
    pits: [
      [1250, 176],
      [2050, 176],
      [3450, 615],
      [6300, 570],
      [7850, 184],
      [8800, 615],
      [10600, 600],
    ],
    solidObstacles: [
      { x: 1800, y: 370, width: 60, height: 80 },
      { x: 5000, y: 362, width: 68, height: 88 },
      { x: 5900, y: 368, width: 64, height: 82 },
      { x: 7600, y: 364, width: 72, height: 86 },
      { x: 11500, y: 370, width: 58, height: 80 },
      { x: 12800, y: 368, width: 64, height: 82 },
      { x: 13200, y: 366, width: 66, height: 84 },
    ],
    platforms: [
      { x: 520, y: 330, width: 210, height: 22 },
      { x: 1450, y: 350, width: 250, height: 22 },
      { x: 2450, y: 310, width: 260, height: 22 },
      { x: 4250, y: 365, width: 310, height: 22 },
      { x: 5500, y: 320, width: 260, height: 22 },
      { x: 7200, y: 340, width: 320, height: 22 },
      { x: 8200, y: 305, width: 280, height: 22 },
      { x: 10100, y: 355, width: 290, height: 22 },
    ],
    bricks: brickClusters([
      250, 700, 1950, 2450, 2900, 4050, 4550, 5500, 6100, 7200, 8250, 8600,
      9600, 10200, 11600, 12400, 13400,
    ]),
    pickupXs: [5000, 7600, 9800],
    fireFlowerXs: [1050, 10400],
    enemyXs: [
      900, 1900, 2650, 4450, 5400, 7230, 8250, 9780, 11800, 12400, 13100,
    ],
    enemyKinds: [
      "walker",
      "thrower",
      "flyer",
      "burrower",
      "armored",
      "thrower",
      "walker",
      "armored",
      "walker",
      "flyer",
      "thrower",
    ],
    coinArcs: [
      { x: 1080, y: 280 },
      { x: 2450, y: 260, rise: 70 },
      { x: 3200, y: 290 },
      { x: 5000, y: 280 },
      { x: 6100, y: 260 },
      { x: 6950, y: 280, rise: 76 },
      { x: 8200, y: 270 },
      { x: 9550, y: 270 },
      { x: 12350, y: 260, rise: 68 },
      { x: 13300, y: 300 },
    ],
    fireHazardXs: [1900, 2700, 5200, 7200, 10000, 12600],
    secretRoom: createSecretRoomDefinition(4),
    bossArena: true,
  }),
];

export function levelDurationSeconds(
  level: LevelDefinition,
  encoreLevel: number,
) {
  const minimumSeconds = level.bossArena ? 60 : 30;
  return Math.max(
    minimumSeconds,
    level.durationSeconds - encoreLevel * ENCORE_TIME_PENALTY_SECONDS,
  );
}

export function createCampaignState(encoreLevel = 0): CampaignState {
  return {
    levelIndex: 0,
    lives: INITIAL_LIVES,
    encoreLevel,
    remainingSeconds: levelDurationSeconds(LEVELS[0]!, encoreLevel),
    checkpointIndex: 0,
    status: "playing",
  };
}

export function currentLevel(campaign: CampaignState): LevelDefinition {
  return LEVELS[campaign.levelIndex]!;
}

export interface CastleDesign {
  tiers: number;
  width: number;
  height: number;
  wall: string;
  shadow: string;
  trim: string;
  window: string;
  flag: string;
  flagMark: string;
}

export interface LevelGoalLayout {
  castle: CastleDesign;
  castleLeft: number;
  flagX: number;
  doorX: number;
  doorEntryX: number;
}

const CASTLE_PALETTES: Record<
  LevelDefinition["palette"],
  Omit<CastleDesign, "tiers" | "width" | "height">
> = {
  meadow: {
    wall: "#a85d49",
    shadow: "#653943",
    trim: "#f4cb62",
    window: "#27162f",
    flag: "#64cf74",
    flagMark: "#fff7fc",
  },
  dungeon: {
    wall: "#51405e",
    shadow: "#2b1b3a",
    trim: "#ff8958",
    window: "#ffd27a",
    flag: "#ff8958",
    flagMark: "#fff1cb",
  },
  water: {
    wall: "#24758a",
    shadow: "#16495f",
    trim: "#8be8ed",
    window: "#e0fff7",
    flag: "#62d9dc",
    flagMark: "#fff7fc",
  },
  mountains: {
    wall: "#78849b",
    shadow: "#46516d",
    trim: "#eff1e6",
    window: "#bcefff",
    flag: "#eff1e6",
    flagMark: "#66718b",
  },
  sky: {
    wall: "#8cc5df",
    shadow: "#4e739c",
    trim: "#f7dd78",
    window: "#effbff",
    flag: "#72bde3",
    flagMark: "#fff7fc",
  },
  boss: {
    wall: "#592b58",
    shadow: "#301932",
    trim: "#ed5c85",
    window: "#ffbd62",
    flag: "#ed5c85",
    flagMark: "#fff7fc",
  },
};

export function castleDesignForLevel(
  levelIndex: number,
  palette: LevelDefinition["palette"],
): CastleDesign {
  const tiers = Math.max(
    1,
    Math.min(CAMPAIGN_LEVELS.length, Math.floor(levelIndex) + 1),
  );
  return {
    tiers,
    width: 190 + tiers * 36,
    height: 132 + tiers * 34,
    ...CASTLE_PALETTES[palette],
  };
}

export function levelGoalLayout(
  level: LevelDefinition,
  levelIndex: number,
): LevelGoalLayout {
  const castle = castleDesignForLevel(levelIndex, level.palette);
  const castleLeft = level.exitX - castle.width;
  const doorX = level.exitX - 48;
  return {
    castle,
    castleLeft,
    flagX: castleLeft - 30,
    doorX,
    doorEntryX: doorX + 8,
  };
}

export function clearFinishZone(
  level: LevelDefinition,
  flagX: number,
): LevelDefinition {
  const clearLine = flagX - 44;
  const endsBeforeFlag = (item: { x: number; width: number }) =>
    item.x + item.width <= clearLine;
  const startsBeforeFlag = (item: { x: number }) => item.x < clearLine;

  return {
    ...level,
    platforms: level.platforms.filter(
      (platform) =>
        Math.abs(platform.y - level.groundY) <= 2 || endsBeforeFlag(platform),
    ),
    pipes: level.pipes.filter(endsBeforeFlag),
    solidObstacles: level.solidObstacles.filter(
      (obstacle) =>
        endsBeforeFlag(obstacle) ||
        obstacle.y + obstacle.height < level.groundY - 100,
    ),
    pits: level.pits.filter((pit) => pit.x + pit.width <= clearLine),
    bricks: level.bricks.filter(endsBeforeFlag),
    growthPickups: level.growthPickups.filter(startsBeforeFlag),
    fireFlowerPickups: level.fireFlowerPickups.filter(startsBeforeFlag),
    bonusCoins: level.bonusCoins.filter(startsBeforeFlag),
    fireHazards: level.fireHazards.filter(
      (hazard) => hazard.x + hazard.length <= clearLine,
    ),
    movingPlatforms: level.movingPlatforms.filter(
      (platform) =>
        Math.max(platform.x, platform.fromX, platform.toX) + platform.width <=
        clearLine,
    ),
    bounceClouds: level.bounceClouds.filter(
      (cloud) => cloud.protectedDuringBossFight || endsBeforeFlag(cloud),
    ),
    enemies: level.enemies.filter(
      (enemy) => enemy.x + enemy.width + enemy.patrolDistance / 2 <= clearLine,
    ),
    bossShelters: level.bossShelters.filter(endsBeforeFlag),
    secretRoom:
      level.secretRoom &&
      level.secretRoom.entryPipeX < clearLine &&
      level.secretRoom.exitPipeX < clearLine
        ? level.secretRoom
        : null,
    checkpoints: level.checkpoints.filter(startsBeforeFlag),
  };
}

export const LEVELS: LevelDefinition[] = CAMPAIGN_LEVELS.map((level, index) =>
  clearFinishZone(level, levelGoalLayout(level, index).flagX),
);

export function activateCheckpoint(
  campaign: CampaignState,
  playerX: number,
): boolean {
  const checkpoints = currentLevel(campaign).checkpoints;
  let activated = false;
  while (
    campaign.checkpointIndex + 1 < checkpoints.length &&
    playerX >= checkpoints[campaign.checkpointIndex + 1]!.x
  ) {
    campaign.checkpointIndex += 1;
    activated = true;
  }
  return activated;
}

export function loseLife(campaign: CampaignState): boolean {
  if (campaign.status !== "playing" && campaign.status !== "paused") {
    return false;
  }
  campaign.lives = Math.max(0, campaign.lives - 1);
  if (campaign.lives === 0) {
    campaign.status = "game-over";
    return true;
  }
  campaign.status = "playing";
  return true;
}

export function advanceCampaignTime(
  campaign: CampaignState,
  elapsedSeconds: number,
): "none" | "life-lost" | "game-over" {
  if (
    campaign.status !== "playing" ||
    !Number.isFinite(elapsedSeconds) ||
    elapsedSeconds <= 0
  ) {
    return "none";
  }
  campaign.remainingSeconds = Math.max(
    0,
    campaign.remainingSeconds - elapsedSeconds,
  );
  if (campaign.remainingSeconds > 0) return "none";
  loseLife(campaign);
  if (campaign.status === "playing") {
    campaign.checkpointIndex = 0;
    campaign.remainingSeconds = levelDurationSeconds(
      currentLevel(campaign),
      campaign.encoreLevel,
    );
  }
  return campaign.lives === 0 ? "game-over" : "life-lost";
}

export function advanceLevel(campaign: CampaignState): boolean {
  if (campaign.status !== "playing") return false;
  if (campaign.levelIndex === LEVELS.length - 1) {
    campaign.status = "complete";
    return false;
  }
  campaign.levelIndex += 1;
  campaign.remainingSeconds = levelDurationSeconds(
    currentLevel(campaign),
    campaign.encoreLevel,
  );
  campaign.checkpointIndex = 0;
  return true;
}

export function setPaused(campaign: CampaignState, paused: boolean): boolean {
  if (paused && campaign.status === "playing") {
    campaign.status = "paused";
    return true;
  }
  if (!paused && campaign.status === "paused") {
    campaign.status = "playing";
    return true;
  }
  return false;
}
