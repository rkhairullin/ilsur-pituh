import type { Platform } from "./game.js";

export const INITIAL_LIVES = 3;
export const NORMAL_LEVEL_SECONDS = 180;
export const BOSS_ARENA_SECONDS = 360;
export const ENCORE_TIME_PENALTY_SECONDS = 20;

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

export interface MovingPlatformDefinition {
  id: string;
  x: number;
  fromX: number;
  toX: number;
  y: number;
  width: number;
  speed: number;
}

export interface EnemySpawn {
  id: string;
  kind: "walker" | "boss";
  x: number;
  y: number;
  width: number;
  height: number;
  patrolDistance: number;
  speed: number;
  health: number;
}

export interface Pit {
  x: number;
  width: number;
}

export interface SecretRoom {
  entryX: number;
  entryWidth: number;
  floorY: number;
  exitX: number;
  points: number;
}

export interface LevelDefinition {
  name: string;
  location: string;
  palette: "meadow" | "dungeon" | "water" | "mountains" | "boss";
  worldWidth: number;
  groundY: number;
  platforms: Platform[];
  pits: Pit[];
  bricks: Brick[];
  growthPickups: GrowthPickup[];
  fireFlowerPickups: FireFlowerPickup[];
  movingPlatforms: MovingPlatformDefinition[];
  enemies: EnemySpawn[];
  secretRoom: SecretRoom | null;
  checkpoints: Checkpoint[];
  exitX: number;
  durationSeconds: number;
  bossArena: boolean;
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
const standardWorldWidth = 13000;
const bossWorldWidth = 14000;

function buildGround(worldWidth: number, pits: Array<[number, number]>) {
  const sortedPits = [...pits].sort(([left], [right]) => left - right);
  const platforms: Platform[] = [];
  let start = 0;
  for (const [x, width] of sortedPits) {
    if (x > start)
      platforms.push({ x: start, y: groundY, width: x - start, height: 90 });
    start = x + width;
  }
  if (start < worldWidth) {
    platforms.push({
      x: start,
      y: groundY,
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

function brickClusters(starts: number[]) {
  return starts.flatMap((start, clusterIndex) =>
    Array.from({ length: 5 }, (_, index) => ({
      x: start + index * 44,
      y: groundY - 120 - (index % 2) * 32,
      coins: (index + clusterIndex) % 4 === 0 ? 1 : 0,
    })),
  );
}

export function createLevel(options: {
  name: string;
  location: string;
  palette: LevelDefinition["palette"];
  durationSeconds: number;
  pits?: Array<[number, number]>;
  platforms?: Platform[];
  bricks?: Array<{ x: number; y: number; coins?: number }>;
  pickupX?: number;
  pickupXs?: number[];
  fireFlowerXs?: number[];
  enemyXs?: number[];
  secretRoom?: SecretRoom | null;
  bossArena?: boolean;
}): LevelDefinition {
  const worldWidth = options.bossArena ? bossWorldWidth : standardWorldWidth;
  const pits = [...(options.pits ?? [])].sort(
    ([left], [right]) => left - right,
  );
  const bricks = (options.bricks ?? []).map(({ x, y, coins = 0 }, index) => ({
    id: `${options.palette}-brick-${index + 1}`,
    x,
    y,
    width: 44,
    height: 32,
    coins,
  }));
  const movingPlatforms: MovingPlatformDefinition[] = pits.flatMap(
    ([x, width], pitIndex) => {
      if (width < 430) return [];
      const boatWidth = 150;
      const count = Math.max(3, Math.ceil(width / 220));
      const segmentWidth = width / count;
      return Array.from({ length: count }, (_, boatIndex) => {
        const fromX = x + segmentWidth * boatIndex;
        const toX = Math.min(
          x + width - boatWidth,
          fromX + segmentWidth - boatWidth,
        );
        const startsAtEnd = boatIndex % 2 === 1;
        return {
          id: `${options.palette}-boat-${pitIndex + 1}-${boatIndex + 1}`,
          x: startsAtEnd ? toX : fromX,
          fromX,
          toX,
          y: groundY + 4,
          width: boatWidth,
          speed: 76 + boatIndex * 8,
        };
      });
    },
  );

  return {
    name: options.name,
    location: options.location,
    palette: options.palette,
    worldWidth,
    groundY,
    platforms: [
      ...buildGround(worldWidth, pits),
      ...(options.platforms ?? []),
      ...(options.secretRoom
        ? [
            {
              x: options.secretRoom.entryX,
              y: options.secretRoom.floorY,
              width: options.secretRoom.exitX - options.secretRoom.entryX,
              height: 24,
            },
          ]
        : []),
    ],
    pits: pits.map(([x, width]) => ({ x, width })),
    bricks,
    growthPickups: [...new Set([options.pickupX, ...(options.pickupXs ?? [])])]
      .filter((x): x is number => x !== undefined)
      .map((x, index) => ({
        id: `${options.palette}-mushroom-${index + 1}`,
        x,
        y: groundY - 45,
      })),
    fireFlowerPickups: (options.fireFlowerXs ?? []).map((x, index) => ({
      id: `${options.palette}-flower-${index + 1}`,
      x,
      y: groundY - 48,
    })),
    movingPlatforms,
    enemies: options.bossArena
      ? [
          {
            id: "final-boss",
            kind: "boss",
            x: 11600,
            y: groundY - 104,
            width: 92,
            height: 104,
            patrolDistance: 220,
            speed: 80,
            health: 6,
          },
        ]
      : (options.enemyXs ?? []).map((x, index) => ({
          id: `${options.palette}-walker-${index + 1}`,
          kind: "walker",
          x,
          y: groundY - 42,
          width: 42,
          height: 42,
          patrolDistance: 100 + (index % 3) * 28,
          speed: 55 + (index % 2) * 12,
          health: 1,
        })),
    secretRoom: options.secretRoom ?? null,
    checkpoints: [0, worldWidth * 0.32, worldWidth * 0.64, worldWidth * 0.86]
      .filter((x) => x < worldWidth)
      .map((x, index) => {
        let spawnX = index === 0 ? 80 : x;
        for (const pit of pits) {
          if (spawnX + 42 > pit[0] && spawnX < pit[0] + pit[1]) {
            spawnX = pit[0] + pit[1] + 80;
          }
        }
        return { x, spawnX: Math.min(spawnX, worldWidth - 80) };
      }),
    exitX: worldWidth - 42,
    durationSeconds: options.durationSeconds,
    bossArena: options.bossArena ?? false,
  };
}

export const LEVELS: LevelDefinition[] = [
  createLevel({
    name: "Луга",
    location: "Луга",
    palette: "meadow",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [1700, 152],
      [3650, 184],
      [5800, 216],
      [7900, 160],
      [10100, 560],
      [11900, 152],
    ],
    platforms: [
      ...createStairs(900, groundY, 4, 76, 28),
      ...createStairs(2600, groundY, 5, 88, 34),
      ...createStairs(8250, groundY, 4, 82, 30),
      { x: 5100, y: 330, width: 230, height: 22 },
      { x: 7100, y: 350, width: 280, height: 22 },
      { x: 9400, y: 315, width: 240, height: 22 },
    ],
    bricks: brickClusters([
      240, 650, 1020, 2200, 3000, 4300, 5200, 6800, 8900, 10900, 12300, 13350,
    ]),
    pickupX: 2850,
    pickupXs: [6900, 9650],
    fireFlowerXs: [3250, 9300],
    enemyXs: [4050, 4750, 6600, 7100, 8600, 9800, 11300, 12350],
    secretRoom: {
      entryX: 5800,
      entryWidth: 216,
      floorY: 590,
      exitX: 6160,
      points: 500,
    },
  }),
  createLevel({
    name: "Подземелье",
    location: "Подземелье",
    palette: "dungeon",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [1500, 160],
      [3450, 208],
      [5520, 152],
      [7550, 520],
      [9800, 176],
      [11700, 200],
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
      240, 700, 2400, 3100, 4650, 6400, 8600, 10800, 12300, 13400,
    ]),
    pickupX: 1000,
    pickupXs: [6450, 9100],
    fireFlowerXs: [4050, 9200],
    enemyXs: [1180, 2600, 5000, 6100, 8600, 10100, 11300],
    secretRoom: {
      entryX: 7550,
      entryWidth: 224,
      floorY: 610,
      exitX: 7920,
      points: 800,
    },
  }),
  createLevel({
    name: "Вода",
    location: "Вода",
    palette: "water",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [1850, 160],
      [3900, 520],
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
      { x: 7200, y: 320, width: 220, height: 22 },
      ...createStairs(8500, groundY, 5, 90, 36),
      { x: 9400, y: 350, width: 280, height: 22 },
    ],
    bricks: brickClusters([
      250, 650, 1100, 2450, 3150, 4850, 6900, 8750, 9550, 10700, 13000,
    ]),
    pickupX: 980,
    pickupXs: [4700, 9000],
    fireFlowerXs: [2800, 9300],
    enemyXs: [1050, 2300, 4550, 5400, 7350, 9550, 11200],
    secretRoom: {
      entryX: 6000,
      entryWidth: 232,
      floorY: 600,
      exitX: 6380,
      points: 1000,
    },
  }),
  createLevel({
    name: "Горы",
    location: "Горы",
    palette: "mountains",
    durationSeconds: NORMAL_LEVEL_SECONDS,
    pits: [
      [1600, 184],
      [3750, 152],
      [5850, 560],
      [8050, 168],
      [10250, 232],
      [12000, 160],
    ],
    platforms: [
      ...createStairs(700, groundY, 7, 92, 38),
      ...createStairs(4300, groundY, 5, 104, 46),
      ...createStairs(8700, groundY, 6, 96, 40),
      ...createStairs(11300, groundY, 4, 86, 32),
      { x: 6500, y: 280, width: 280, height: 22 },
      { x: 11000, y: 300, width: 240, height: 22 },
    ],
    bricks: brickClusters([
      300, 950, 2400, 3150, 4800, 7000, 9150, 10900, 12600, 13500,
    ]),
    pickupX: 1800,
    pickupXs: [4900, 9250],
    fireFlowerXs: [3450, 9350],
    enemyXs: [1350, 2900, 4500, 7600, 9700, 11400],
    secretRoom: {
      entryX: 8050,
      entryWidth: 168,
      floorY: 590,
      exitX: 8360,
      points: 1200,
    },
  }),
  createLevel({
    name: "Логово босса",
    location: "Логово босса",
    palette: "boss",
    durationSeconds: BOSS_ARENA_SECONDS,
    pits: [
      [1250, 176],
      [3450, 520],
      [6300, 480],
      [8800, 560],
      [10600, 520],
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
      { x: 12300, y: 310, width: 280, height: 22 },
    ],
    bricks: brickClusters([
      250, 700, 1950, 2450, 2900, 4050, 4550, 5500, 7200, 8250, 9600, 11600,
      12400, 13400,
    ]),
    pickupX: 650,
    pickupXs: [5000, 7600, 9800],
    fireFlowerXs: [10400],
    secretRoom: null,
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
