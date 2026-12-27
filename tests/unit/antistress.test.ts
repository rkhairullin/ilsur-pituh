import { test, expect } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "../../client/games/antistress/physics.js";

test("gravity, rebound, rest, reset and bounded catch-up", async () => {
  await RAPIER.init();
  const physics = createPhysics();
  expect(physics.advance(0)).toBe(3);
  const first = physics.advance(0.1);
  expect(first).toBeLessThan(3);
  const heights = Array.from({ length: 60 }, () => physics.advance(0.1));
  expect(Math.min(...heights)).toBeGreaterThan(0.48);
  expect(heights[9]).toBeGreaterThan(1);
  expect(heights.at(-1)).toBeCloseTo(0.55, 1);
  physics.reset();
  expect(physics.advance(0)).toBe(3);
  expect(physics.advance(80)).toBe(first);
  physics.dispose();
});

import { createCoop } from "../../client/games/antistress/coop.js";
test("coop impacts break only nearby objects, reset removes every shard", async () => {
  await RAPIER.init();
  const physics = createPhysics();
  const room = createCoop(physics.world);
  const initial = room.root.children.length;
  const hit = (x: number, angle = 0, height = 0) =>
    room.update({ x, angle, height });
  const broken = () =>
    room.root.children.filter((o) => !o.visible).map((o) => o.name);
  hit(0);
  expect(broken()).toEqual([]);
  hit(1);
  expect(broken()).toEqual(["egg"]);
  hit(1.2, -1.48);
  expect(broken()).toEqual(expect.arrayContaining(["wall", "crate", "egg"]));
  const count = room.broken;
  physics.advance(0.1);
  hit(1.2, -1.48);
  expect(room.broken).toBe(count);
  hit(-1);
  expect(broken()).toContain("hay");
  expect(broken().filter((k) => k === "egg")).toHaveLength(3);
  expect(physics.world.bodies.len()).toBeGreaterThan(1);
  room.reset();
  room.reset();
  expect(room.root.children).toHaveLength(initial);
  expect(physics.world.bodies.len()).toBe(1);
  expect(broken()).toEqual([]);
  hit(-1.2, 1.48, 2.6);
  expect(broken()).toContain("wall");
  room.dispose();
  physics.dispose();
});

test("all ten new rooms animate, restore geometry and isolate coop damage", async () => {
  await RAPIER.init();
  const physics = createPhysics(),
    coop = createCoop(physics.world);
  const crate = coop.root.getObjectByName("crate")!;
  coop.strike(crate.position, 1);
  expect(coop.broken).toBeGreaterThan(0);
  for (let i = 1; i <= 10; i++) {
    coop.select(i);
    expect(crate.visible).toBe(false);
    coop.strike(crate.position, 10);
    expect(coop.broken).toBe(0);
    const room = coop.root.children.at(-1)!;
    const state = () => {
      room.updateMatrixWorld();
      const meshes: number[][] = [];
      room.traverseVisible((o) => meshes.push([...o.matrixWorld.elements]));
      return meshes;
    };
    const initial = state();
    coop.activate();
    const standing = { x: 0, height: 0 };
    expect(coop.tick(0.61, standing), String(i)).toBeDefined();
    expect(coop.tick(0, standing)).toBeUndefined();
    const changed = state();
    expect(changed).not.toEqual(initial);
    expect(coop.tick(0.38, standing)).toBeUndefined();
    coop.activate();
    expect(coop.tick(0.61, standing)).toBeDefined();
    expect(state()).toEqual(changed);
    coop.activate();
    expect(coop.tick(2, { x: 0, height: 6 })).toBeUndefined();
    expect(state()).toEqual(initial);
    coop.activate();
    coop.reset();
    expect(coop.tick(1, standing)).toBeUndefined();
    expect(state()).toEqual(initial);
  }
  coop.select(0);
  expect(crate.visible).toBe(true);
  coop.strike(crate.position, 1);
  expect(coop.broken).toBeGreaterThan(0);
  coop.dispose();
  physics.dispose();
});
