import { expect, it, vi } from "vitest";
import { Absurdity } from "../../client/games/antistress/absurdity.js";
import { items } from "../../client/games/antistress/items.js";

it.each([
  "ice hammer",
  "shower bolt",
  "storm egg",
  "spring gravity",
  "clone grenade",
  "mini vacuum",
  "oil heels",
  "aubergine giant",
  "muscle love",
  "closet party",
  "dream ring",
  "clone match",
  "apocalypse blackhole",
  "rain taser",
  "wave tesla",
  "clone tnt",
  "wand vacuum",
  "closet disco",
  "aubergine pump",
  "snowball hammer",
])("combines %s once in either order", (pair) => {
  const [a, b] = pair.split(" ") as [string, string];
  for (const id of [a, b])
    expect(items.some((tool) => tool.id === id)).toBe(true);
  for (const [first, second] of [
    [a, b],
    [b, a],
  ] as const) {
    const m = new Absurdity();
    expect(m.hit(first, 0)).toBe(false);
    expect(m.hit(second, 8000)).toBe(true);
    expect(m.value).toBe(30);
    expect(m.label(9999)).toContain("!");
    expect(m.label(10000)).toBe("Абсурд · 30%");
    expect(m.hit(first, 10000)).toBe(false);
  }
});
it("expires or replaces unused items", () => {
  const m = new Absurdity();
  m.hit("ice", 0);
  expect(m.hit("hammer", 8001)).toBe(false);
  m.hit("hand", 8002);
  expect(m.hit("ice", 8003)).toBe(false);
});
it.each([
  [0, 5, 0],
  [0.5, 30, 0],
  [0.999, 15, 7],
])("restores physics after roll %f", (roll, g, r) => {
  const m = new Absurdity();
  const random = vi.spyOn(Math, "random").mockReturnValue(roll);
  try {
    for (let i = 0; i < 15; i++) m.hit("hand", 0);
    m.hit("ice", 1);
    m.hit("hammer", 2);
    expect(m.value).toBe(100);
    expect(m.gravity).toBe(g);
    expect(m.rebound).toBe(r);
    m.hit("clone", 15001);
    expect(m.label(15001)).toContain("1 с");
    expect(random).toHaveBeenCalledTimes(1);
    m.update(15002);
    expect(m.label(15002)).toBe("Абсурд · 0%");
    expect(m.gravity).toBe(15);
    expect(m.rebound).toBe(0);
    expect(m.hit("blast", 15003)).toBe(false);
  } finally {
    random.mockRestore();
  }
});
