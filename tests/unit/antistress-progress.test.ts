import { afterEach, beforeEach, vi, expect, test } from "vitest";
import {
  Progress,
  badges,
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
      coins: 1500,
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
  expect(p.coins).toBe(1500);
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
  expect(p.coins).toBe(1511);
  const next = new Progress();
  expect(next.hit(8, "kiss")).toBe("");
  for (const item of items.slice(0, 8)) next.hit(1, item.id);
  expect(next.coins).toBe(3027);
  expect(new Progress().earned.size).toBe(4);
});
test("whole wardrobe, toggling and free mode isolation", () => {
  const p = new Progress();
  expect(outfits.length).toBe(10);
  p.coins = outfits.reduce((sum, [, , price]) => sum + price, 0);
  for (const [id] of outfits) p.use(id);
  expect(p.earned.has("closet")).toBe(true);
  expect(p.coins).toBe(5000);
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
  expect(items.filter((i) => prices.has(i.id))).toHaveLength(25);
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
test.each([...prices])("%s needs the full price and persists", (id, price) => {
  const p = new Progress();
  p.coins = price - 1;
  p.use(id);
  expect(p.unlocked(id)).toBe(false);
  p.coins++;
  p.use(id);
  expect(p.coins).toBe(0);
  expect(new Progress().unlocked(id)).toBe(true);
});

test("legacy ownership survives repricing without back charges", () => {
  const owned = ["dice", "tux", "grinder", "cork", "santa"];
  db.set(
    key,
    JSON.stringify({ coins: 17, owned, wearing: "tux", earned: ["closet"] }),
  );
  const p = new Progress();
  expect(p.wearing).toBe("tux");
  for (const id of owned) {
    expect(p.unlocked(id)).toBe(true);
    p.use(id);
  }
  p.use("fireGoat");
  const restored = new Progress();
  expect(restored.coins).toBe(17);
  expect(restored.owned).toEqual(new Set(owned));
  expect(restored.wearing).toBe("santa");
  expect(restored.earned.has("closet")).toBe(true);
});

test("long streak and variety pay at the threshold only", () => {
  const p = new Progress();
  const choices = items.filter((i) => !prices.has(i.id)).slice(0, 50);
  for (const i of choices.slice(0, 49)) p.hit(1, i.id);
  p.hit(24, choices[0]!.id);
  expect(p.earned.has("variety")).toBe(false);
  expect(p.earned.has("encore")).toBe(false);
  const before = p.coins;
  expect(p.hit(25, choices[49]!.id)).toBe("На бис +1500 · Удиви меня +2000");
  expect(p.coins).toBe(before + 3525);
  expect(new Progress().hit(26, choices[49]!.id)).toBe("");
});
test.each([
  ["feast", "mandarin", "cork", "shuba", 2500],
  ["snow", "snowfall", "snowRoll", "snowman", 3000],
] as const)("winter set %s counts past hits once", (badge, a, b, c, reward) => {
  db.set(
    key,
    JSON.stringify({ owned: [a, b, c], tried: [b, a], earned: ["mix"] }),
  );
  const p = new Progress();
  p.hit(1, b);
  expect(p.earned.has(badge)).toBe(false);
  p.hit(1, c);
  expect(p.coins).toBe(2 + reward);
  expect(new Progress().earned.has(badge)).toBe(true);
  expect(new Progress().hit(1, c)).toBe("");
});
test("midnight requires a new salute while dressed outside free mode", () => {
  const p = new Progress();
  p.owned = new Set(["santa", "salute"]);
  p.hit(1, "salute");
  p.use("santa");
  p.free = true;
  p.hit(1, "salute");
  expect(p.earned.size).toBe(0);
  p.free = false;
  expect(p.hit(1, "salute")).toBe("Пробило полночь +3500");
  expect(new Progress().hit(1, "salute")).toBe("");
});

test("every achievement pays at least 500 and old awards stay claimed", () => {
  for (const [, , , bonus] of badges) expect(bonus).toBeGreaterThanOrEqual(500);
  db.set(key, JSON.stringify({ coins: 25, earned: ["combo"] }));
  const p = new Progress();
  expect(p.hit(8, "hand")).toBe("");
  expect(p.coins).toBe(33);
});

test("sale charges exactly 100 for all 35 items and keeps unlocks at regular prices", () => {
  const before = [...prices];
  expect(before).toHaveLength(35);
  for (const [id, regular] of before) {
    db.clear();
    const sale = new Progress(undefined, undefined, true);
    expect(sale.catalog.get(id)).toBe(100);
    expect(sale.unlocked("pan")).toBe(true);
    sale.coins = 99;
    sale.use(id);
    expect(sale.unlocked(id)).toBe(false);
    sale.coins++;
    sale.use(id);
    expect(sale.coins).toBe(0);
    const after = new Progress(undefined, undefined, false);
    expect(after.catalog.get(id)).toBe(regular);
    expect(after.unlocked(id)).toBe(true);
    after.use(id);
    expect(after.coins).toBe(0);
  }
  expect([...prices]).toEqual(before);
});
