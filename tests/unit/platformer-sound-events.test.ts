import { expect, test } from "vitest";
import { createGameState } from "../../client/games/ilsur-platformer/game.js";
import {
  createPlatformerSoundEventTracker,
  platformerMusicTransition,
  platformerSoundFrame,
  type PlatformerSoundFrame,
} from "../../client/games/ilsur-platformer/sound-events.js";

function frame(
  overrides: Partial<PlatformerSoundFrame> = {},
): PlatformerSoundFrame {
  return {
    status: "playing",
    level: 0,
    ending: "none",
    lives: 3,
    checkpoint: 0,
    timeBonusActive: false,
    timeBonusPoints: 0,
    inBonusRoom: false,
    playerGrounded: true,
    playerJumpsUsed: 0,
    playerHurtCooldown: 0,
    shotsFired: 0,
    golemSlamImpacts: 0,
    stalactitesBroken: 0,
    dragonFireballsFired: 0,
    cannonShotsFired: 0,
    skyEnemyShotsFired: 0,
    enemyDefeats: 0,
    remainingPickups: 0,
    mushrooms: 0,
    flowers: 0,
    brokenBricks: 0,
    brickBumps: 0,
    cloudBounceWindow: 0,
    bossIntroSeconds: 0,
    bossHealth: null,
    bossAttack: null,
    bossSpecialAttackSeconds: 0,
    ...overrides,
  };
}

const controls = (shoot = false) => ({ shoot });

test("captures boss, defeated boss, and bonus room state from the game", () => {
  const game = createGameState();
  const initial = platformerSoundFrame(game);
  expect(initial.status).toBe("playing");
  expect(initial.bossHealth).toBe(6);
  expect(initial.bossAttack).toBe("none");
  expect(initial.bossSpecialAttackSeconds).toBe(0);
  expect(initial.golemSlamImpacts).toBe(0);
  expect(initial.stalactitesBroken).toBe(0);
  expect(initial.dragonFireballsFired).toBe(0);
  expect(initial.cannonShotsFired).toBe(0);
  expect(initial.skyEnemyShotsFired).toBe(0);
  expect(initial.remainingPickups).toBe(game.coinPickups.length);

  const boss = game.enemies.find(({ kind }) => kind === "boss")!;
  boss.health = 4;
  boss.specialAttackSeconds = 0.6;
  game.coinPickups.push({ id: "extra", x: 1, y: 2 });
  game.pipeSecretRoom = {
    phase: "playing",
    phaseSeconds: 0,
    roomWidth: 960,
    floorY: 500,
    entryPipeX: 40,
    exitPipeX: 800,
    entryPipeWidth: 84,
    entryPipeHeight: 88,
    platforms: [],
    coins: [{ id: "secret", x: 10, y: 20 }],
    returnX: 0,
    returnY: 0,
    returnCameraX: 0,
    exitArmed: false,
  };
  const active = platformerSoundFrame(game);
  expect(active.bossHealth).toBe(4);
  expect(active.bossAttack).toBe("none");
  expect(active.bossSpecialAttackSeconds).toBe(0.6);
  expect(active.remainingPickups).toBe(game.coinPickups.length + 1);

  game.enemies = game.enemies.filter(({ kind }) => kind !== "boss");
  game.defeatedEnemies.push({
    ...boss,
    defeatTimeRemaining: 0.4,
    defeatVelocityX: 0,
    defeatVelocityY: 0,
  });
  expect(platformerSoundFrame(game).bossHealth).toBe(0);
});

test("stops and resumes background music at game state transitions", () => {
  const base = frame();
  expect(platformerMusicTransition(base, frame({ ending: "death" }))).toBe(
    "stop",
  );
  expect(platformerMusicTransition(base, frame({ ending: "flag" }))).toBe(
    "stop",
  );
  expect(platformerMusicTransition(base, frame({ status: "game-over" }))).toBe(
    "stop",
  );
  expect(platformerMusicTransition(base, frame({ status: "complete" }))).toBe(
    "stop",
  );
  expect(
    platformerMusicTransition(
      frame({ ending: "death" }),
      frame({ ending: "none", lives: 2 }),
    ),
  ).toBe("resume");
  expect(
    platformerMusicTransition(
      frame({ ending: "death" }),
      frame({ ending: "none", lives: 0, status: "game-over" }),
    ),
  ).toBe("stop");
  expect(platformerMusicTransition(base, frame({ level: 1 }))).toBe("resume");
  expect(platformerMusicTransition(base, frame({ status: "paused" }))).toBe(
    null,
  );
});

test("plays movement, shooting, damage, death, flag, and bonus-room cues", () => {
  const tracker = createPlatformerSoundEventTracker();
  let state = frame();
  expect(tracker.update(state, controls())).toEqual([]);

  state = frame({ playerJumpsUsed: 1, playerGrounded: false });
  expect(tracker.update(state, controls())).toEqual(["jump"]);
  state = { ...state, shotsFired: 1 };
  expect(tracker.update(state, controls(true))).toEqual(["shot"]);
  state = { ...state, shotsFired: 4 };
  expect(tracker.update(state, controls(true))).toEqual([]);
  state = { ...state, shotsFired: 4 };
  expect(tracker.update(state, controls())).toEqual([]);
  state = { ...state, shotsFired: 5 };
  expect(tracker.update(state, controls(true))).toEqual(["shot"]);

  state = frame({ playerGrounded: true });
  expect(tracker.update(state, controls())).toEqual(["landing"]);
  state = frame({ playerHurtCooldown: 4.5 });
  expect(tracker.update(state, controls())).toEqual(["hero-hurt"]);
  state = frame({ ending: "death" });
  expect(tracker.update(state, controls())).toEqual(["hero-defeat"]);
  state = frame({ ending: "flag" });
  expect(tracker.update(state, controls())).toEqual(["flag"]);
  state = frame({ timeBonusActive: true });
  expect(tracker.update(state, controls())).toEqual(["flag-fanfare"]);
  state = frame({ inBonusRoom: true });
  expect(tracker.update(state, controls())).toEqual(["bonus-room"]);
});

test("plays pickup, power-up, enemy, stage, and victory cues", () => {
  const tracker = createPlatformerSoundEventTracker();
  let state = frame({ remainingPickups: 2 });
  tracker.update(state, controls());
  state = { ...state, remainingPickups: 1 };
  expect(tracker.update(state, controls())).toEqual(["coin"]);
  state = { ...state, mushrooms: 1 };
  expect(tracker.update(state, controls())).toEqual(["mushroom"]);
  state = { ...state, flowers: 1 };
  expect(tracker.update(state, controls())).toEqual(["flower"]);
  state = { ...state, enemyDefeats: 1 };
  expect(tracker.update(state, controls())).toEqual(["enemy-defeat"]);
  state = { ...state, level: 1 };
  expect(tracker.update(state, controls())).toEqual(["stage"]);
  state = { ...state, status: "complete" };
  expect(tracker.update(state, controls())).toEqual(["victory"]);
});

test("distinguishes boss attacks, hits, defeat, and time-count ticks", () => {
  const tracker = createPlatformerSoundEventTracker();
  let state = frame({ bossHealth: 5, bossAttack: "none" });
  tracker.update(state, controls());

  state = frame({ bossHealth: 4, bossAttack: "none" });
  expect(tracker.update(state, controls())).toEqual(["boss-hurt"]);
  state = frame({ bossHealth: 4, bossSpecialAttackSeconds: 0.8 });
  expect(tracker.update(state, controls())).toEqual(["boss-superattack"]);
  state = frame({ bossHealth: 4, bossSpecialAttackSeconds: 0.4 });
  expect(tracker.update(state, controls())).toEqual([]);
  const attacks = [
    "charge",
    "dive",
    "jump",
    "lightning",
    "fire",
    "snow",
    "electric",
  ] as const;
  for (const attack of attacks) {
    state = frame({ bossHealth: 4, bossAttack: attack });
    expect(tracker.update(state, controls())).toEqual([
      `boss-attack-${attack}`,
    ]);
    state = frame({ bossHealth: 4, bossAttack: "none" });
    expect(tracker.update(state, controls())).toEqual([]);
  }

  state = frame({
    bossHealth: 1,
    bossSpecialAttackSeconds: 0,
    enemyDefeats: 1,
  });
  tracker.update(state, controls());
  state = frame({ bossHealth: 0, enemyDefeats: 2 });
  expect(tracker.update(state, controls())).toEqual(["boss-defeat"]);

  state = frame({ timeBonusActive: true, timeBonusPoints: 210 });
  expect(tracker.update(state, controls())).toEqual([
    "flag-fanfare",
    "time-score",
    "time-score",
  ]);
  state = frame({ timeBonusActive: false, timeBonusPoints: 220 });
  expect(tracker.update(state, controls())).toEqual([]);
  state = frame({ timeBonusActive: true, timeBonusPoints: 80 });
  expect(tracker.update(state, controls())).toEqual(["flag-fanfare"]);
});

test("avoids false cues when player is hurt during defeat or boss health rises", () => {
  const tracker = createPlatformerSoundEventTracker();
  tracker.update(frame({ ending: "none", bossHealth: 3 }), controls());
  expect(
    tracker.update(
      frame({ ending: "death", playerHurtCooldown: 4.5, bossHealth: 4 }),
      controls(),
    ),
  ).toEqual(["hero-defeat"]);
  expect(tracker.update(frame({ bossAttack: "none" }), controls())).toEqual([]);
});

test("covers brick hits, checkpoints, lives, boss arrival, bonus exits, and UI states", () => {
  const tracker = createPlatformerSoundEventTracker();
  let state = frame();
  tracker.update(state, controls());

  state = frame({ brokenBricks: 1 });
  expect(tracker.update(state, controls())).toEqual(["brick-break"]);
  state = frame({ brokenBricks: 1, brickBumps: 1 });
  expect(tracker.update(state, controls())).toEqual(["brick-bump"]);
  state = frame({ checkpoint: 1, lives: 4, bossIntroSeconds: 1.9 });
  expect(tracker.update(state, controls())).toEqual([
    "checkpoint",
    "extra-life",
    "boss-intro",
  ]);
  state = frame({ cloudBounceWindow: 0.24 });
  expect(tracker.update(state, controls())).toEqual(["cloud-bounce"]);
  state = frame({ inBonusRoom: true });
  expect(tracker.update(state, controls())).toEqual(["bonus-room"]);
  state = frame({ inBonusRoom: false });
  expect(tracker.update(state, controls())).toEqual(["bonus-exit"]);
  state = frame({ status: "paused" });
  expect(tracker.update(state, controls())).toEqual(["pause"]);
  state = frame({ status: "playing" });
  expect(tracker.update(state, controls())).toEqual(["resume"]);
  state = frame({ status: "game-over", ending: "death" });
  expect(tracker.update(state, controls())).toEqual([
    "hero-defeat",
    "game-over",
  ]);
});

test("plays distinct dungeon, dragon, cannon, sky enemy, and extra-life cues", () => {
  const tracker = createPlatformerSoundEventTracker();
  tracker.update(frame(), controls());

  expect(tracker.update(frame({ golemSlamImpacts: 1 }), controls())).toEqual([
    "golem-slam",
  ]);
  expect(tracker.update(frame({ stalactitesBroken: 2 }), controls())).toEqual([
    "stalactite-break",
  ]);
  expect(
    tracker.update(frame({ dragonFireballsFired: 1 }), controls()),
  ).toEqual(["dragon-fireball"]);
  expect(tracker.update(frame({ cannonShotsFired: 1 }), controls())).toEqual([
    "cannon-fire",
  ]);
  expect(tracker.update(frame({ skyEnemyShotsFired: 1 }), controls())).toEqual([
    "sky-enemy-fire",
  ]);

  const thresholdLife = frame({ lives: 4 });
  expect(tracker.update(thresholdLife, controls())).toEqual(["extra-life"]);
  expect(tracker.update(thresholdLife, controls())).toEqual([]);
});
