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
