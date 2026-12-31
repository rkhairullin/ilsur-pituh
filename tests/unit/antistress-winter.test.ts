import { winterIcon } from "../../client/games/antistress/winter-icons.js";
import { test, expect } from "vitest";
import {
  winter,
  WinterState,
  winterItem,
} from "../../client/games/antistress/winter.js";
import { items } from "../../client/games/antistress/items.js";
import { sounds } from "../../client/games/antistress/sounds.js";
import { models } from "../../client/games/antistress/models.js";
import { prices } from "../../client/games/antistress/progress.js";
import { flight } from "../../client/games/antistress/gestures.js";
import { dialogue } from "../../client/games/antistress/reactions.js";
import { Box3 } from "three";
test("all ten seasonal tools have a shop price, flight, solid model, cue, hint and response", () => {
  const library = models();
  const tools = items.filter((i) => i.category === "winter");
  expect(tools).toHaveLength(10);
  expect(new Set(tools.map((t) => sounds[t.id])).size).toBe(10);
  for (const { id, hint } of tools) {
    const [price, delay, tip] = winterItem(id)!;
    expect(prices.get(id)).toBe(price);
    expect(flight(id)).toBe(delay);
    expect(hint).toBe(tip);
    expect(sounds[id]).toBeTruthy();
    expect(winterIcon(id)).toBeTruthy();
    expect(dialogue()(id, 1)).toBeTruthy();
    const model = library.get(id);
    expect(model.children.length).toBeGreaterThan(3);
    expect(new Box3().setFromObject(model).isEmpty()).toBe(false);
  }
  expect(library.get("santaHat").children.length).toBeGreaterThan(16);
  library.dispose();
  expect(Object.keys(winter)).toHaveLength(10);
});
test.each([
  ["mandarin", "fireGoat", "caramel"],
  ["mandarin", "ice", "sorbet"],
  ["mandarin", "torch", "caramel"],
  ["fireGoat", "shower", "quench"],
  ["fireGoat", "snowfall", "quench"],
  ["snowman", "fireGoat", "steam"],
  ["fir", "fireGoat", "finale"],
  ["snowfall", "snowRoll", "avalanche"],
  ["snowfall", "torch", "steam"],
  ["fir", "salute", "finale"],
  ["fir", "bolt", "finale"],
  ["snowman", "bat", "shatter"],
  ["snowman", "skyRocket", "steam"],
  ["shuba", "cork", "rinse"],
  ["shuba", "shower", "rinse"],
  ["cork", "bolt", "charge"],
])("%s followed by %s triggers %s only while active", (a, b, combo) => {
  const state = new WinterState();
  const hit = (id: string, t: number) =>
    state.hit(id, items.find((i) => i.id === id)!.category, t);
  expect(hit(a, 0)).toBeUndefined();
  expect(hit(b, 2100)).toBe(combo);
  expect(hit(b, 2800)).toBeUndefined();
  hit(a, 10000);
  expect(hit(b, 17300)).toBeUndefined();
});
