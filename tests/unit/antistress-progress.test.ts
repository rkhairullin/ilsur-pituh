import { afterEach, beforeEach, vi, expect, test } from "vitest";
import {
  Progress,
  outfits,
  prices,
} from "../../client/games/antistress/progress.js";
import { items } from "../../client/games/antistress/items.js";
const key = "antistress.catalog.v1";
const db = new Map<string, string>();
beforeEach(() => {
  db.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => db.get(k),
    setItem: (k: string, v: string) => db.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());
test("old balance and favorites survive, invalid unlocks do not", () => {
  db.set(
    key,
    JSON.stringify({
      coins: 15,
      stars: ["pan", "oops"],
      owned: ["fake"],
      wearing: "tux",
      free: "true",
      earned: ["invalid"],
      tried: ["dice"],
    }),
  );
  const p = new Progress();
  expect([...p.stars]).toEqual(["pan"]);
  expect([
    p.wearing,
    p.free,
    p.owned.size,
    p.earned.size,
    p.tried.size,
  ]).toEqual(["", false, 0, 0, 0]);
  p.use("bell");
  expect(p.coins).toBe(15);
  p.use("dice");
  p.use("dice");
  expect(p.coins).toBe(0);
  expect(new Progress().unlocked("dice")).toBe(true);
  expect([...db.keys()]).toEqual([key]);
});
test("combo, experiments and secret date pay once across reloads", () => {
  const p = new Progress();
  p.hit(1, "hand");
  p.hit(1, "dice");
  expect(p.tried.size).toBe(0);
  p.hit(1, "love");
  p.hit(1, "love");
  expect(p.hit(8, "kiss")).toContain("свидание");
  expect(p.coins).toBe(71);
  const next = new Progress();
  expect(next.hit(8, "kiss")).toBe("");
  for (const item of items.slice(0, 8)) next.hit(1, item.id);
  expect(next.coins).toBe(142);
  expect(new Progress().earned.size).toBe(4);
});
test("whole wardrobe, toggling and free mode isolation", () => {
  const p = new Progress();
  expect(outfits.length).toBe(9);
  p.coins = 1000;
  for (const [id] of outfits) p.use(id);
  expect(p.earned.has("closet")).toBe(true);
  const balance = p.coins;
  const next = new Progress();
  expect(next.wearing).toBe("pride");
  next.free = true;
  next.use("pride");
  next.use("dice");
  next.hit(10, "fist");
  expect(next.wearing).toBe("");
  expect(next.coins).toBe(balance);
  expect(next.unlocked("dice")).toBe(false);
  expect(new Progress().free).toBe(true);
  expect(items.filter((i) => prices.has(i.id))).toHaveLength(13);
});
test("saturation and unavailable storage", () => {
  const p = new Progress();
  p.coins = Number.MAX_SAFE_INTEGER;
  p.hit(5, "fist");
  expect(new Progress().coins).toBe(Number.MAX_SAFE_INTEGER);
  vi.stubGlobal("localStorage", undefined);
  const local = new Progress();
  local.hit(1, "hand");
  expect(local.temporary).toBe(true);
  expect(local.coins).toBe(1);
});

test("a null save starts fresh and can be replaced", () => {
  db.set(key, "null");
  const p = new Progress();
  expect(p.temporary).toBe(false);
  p.hit(1, "hand");
  expect(new Progress().coins).toBe(1);
});
test.each([
  ["acidBath", 300],
  ["mudBath", 350],
  ["mixer", 450],
  ["press", 500],
  ["washer", 400],
  ["grinder", 600],
  ["cryo", 550],
] as const)("%s needs the full price and persists", (id, price) => {
  const p = new Progress();
  p.coins = price - 1;
  p.use(id);
  expect(p.unlocked(id)).toBe(false);
  p.coins++;
  p.use(id);
  expect(p.coins).toBe(0);
  expect(new Progress().unlocked(id)).toBe(true);
});
