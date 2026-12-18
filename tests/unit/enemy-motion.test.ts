import { expect, test, vi } from "vitest";
import {
  createGameState,
  SHOT_RECOVERY,
  type Enemy,
} from "../../client/games/ilsur-platformer/game.js";
import {
  drawMovingSprite,
  swing,
} from "../../client/games/ilsur-platformer/enemy-motion.js";
import { LEVELS } from "../../client/games/ilsur-platformer/campaign.js";

const actors = new Map(
  LEVELS.flatMap((_, levelIndex) =>
    createGameState(0, { levelIndex, checkpointIndex: 0 }).enemies.map(
      (enemy) => [enemy.bossType ?? enemy.kind, enemy] as const,
    ),
  ),
);
function frame(enemy: Enemy) {
  const drawImage = vi.fn();
  drawMovingSprite(
    { drawImage } as unknown as CanvasRenderingContext2D,
    { naturalWidth: 720, naturalHeight: 540 } as HTMLImageElement,
    0,
    0,
    72,
    54,
    enemy,
  );
  const parts = drawImage.mock.calls.map(([, ...coords]) => coords);
  for (const part of parts) {
    expect(part.every(Number.isFinite)).toBe(true);
    expect(Math.min(part[2], part[3], part[6], part[7])).toBeGreaterThan(0);
  }
  return parts;
}
for (const [name, enemy] of actors) {
  if (name === "snowman" || name === "snowball") continue;
  test(name + " changes shape within its sprite and is deterministic", () => {
    const a = { ...enemy, age: 0.1 };
    const b = { ...enemy, age: 0.31, x: enemy.x + 13 };
    expect(frame(a)).not.toEqual(frame(b));
    expect(frame(a)).toEqual(frame({ ...a }));
  });
}
test("both wings beat together while the face stays centred", () => {
  for (const name of ["flyer", "bat"] as const) {
    const e = actors.get(name)!;
    const up = frame({ ...e, age: 0.25 }),
      down = frame({ ...e, age: 0.075 });
    for (const i of [0, 35]) expect(up[i]![5]).toBeLessThan(down[i]![5]);
    expect(up[18]).toEqual(down[18]);
  }
});
test("the walker alternates supporting feet as it covers half a stride", () => {
  const e = actors.get("walker")!;
  const ground = (dx: number) =>
    frame({ ...e, x: e.homeX + dx })
      .filter((a) => a[5] + a[7] > 53.99)
      .map((a) => a[0]);
  expect(ground(18)).toEqual([360]);
  expect(ground(54)).toEqual([0]);
});
test("a throw passes through windup, release and recovery", () => {
  const e = actors.get("thrower")!;
  const ready = { ...e, windupSeconds: 0.084 };
  const shot = { ...e, shotRecovery: SHOT_RECOVERY };
  expect(swing({ ...e, windupSeconds: 0.42 })).toBe(0);
  expect(swing({ ...e, windupSeconds: 0.001 })).toBeCloseTo(-1, 1);
  expect(frame(ready)[0]![4]).toBeGreaterThan(0);
  expect(frame(shot)[0]![4]).toBeLessThan(0);
  expect(frame({ ...shot, shotRecovery: 0 })).toEqual(frame(e));
});
test("special attacks lift the golem's fists, compress on landing and tilt airborne bosses", () => {
  const g = actors.get("golem")!;
  expect(frame({ ...g, specialAttackSeconds: 0.21 })[0]![5]).toBeLessThan(0);
  expect(frame({ ...g, slamImpactSeconds: 0.24 })[0]![7]).toBeLessThan(54);
  const boss = actors.get("final")!;
  for (const bossAttackMode of ["jump", "dive"] as const) {
    expect(
      frame({ ...boss, bossAttackMode, specialAttackSeconds: 0.2 })[0]![5],
    ).toBeLessThan(0);
  }
  expect(
    swing({ ...boss, bossAttackMode: "lightning", windupSeconds: 0.22 }),
  ).toBeCloseTo(1);
  expect(swing({ ...boss, windupSeconds: 0.16 })).toBeCloseTo(1);
  expect(frame({ ...boss, bossType: undefined })).toEqual(frame(boss));
  const rat = actors.get("rat")!;
  expect(frame({ ...rat, grounded: false })).not.toEqual(frame(rat));
});

test("applies the boss colour filter once per frame and reuses the layer", () => {
  const layer = {
    canvas: { width: 1, height: 1 },
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    imageSmoothingEnabled: true,
  };
  const createElement = vi.fn(() => ({ getContext: () => layer }));
  const ctx = {
    filter: "sepia(1)",
    canvas: { ownerDocument: { createElement } },
    drawImage: vi.fn(),
  };
  const boss = actors.get("meadow")!;
  for (const age of [0.1, 0.2]) {
    drawMovingSprite(
      ctx as unknown as CanvasRenderingContext2D,
      { naturalWidth: 1255, naturalHeight: 979 } as HTMLImageElement,
      200,
      100,
      160,
      120,
      { ...boss, age },
    );
  }
  expect(createElement).toHaveBeenCalledTimes(1);
  expect(layer.clearRect).toHaveBeenCalledTimes(2);
  expect(layer.drawImage.mock.calls.length).toBeGreaterThan(2);
  expect(ctx.drawImage).toHaveBeenCalledTimes(2);
  expect(ctx.drawImage).toHaveBeenCalledWith(
    layer.canvas,
    0,
    0,
    320,
    240,
    120,
    40,
    320,
    240,
  );
});
