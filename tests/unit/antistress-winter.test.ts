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
test("all twelve seasonal tools have a shop price, flight, solid model, cue, hint and response", () => {
  const library = models();
  const tools = items.filter((i) => i.category === "winter");
  expect(tools).toHaveLength(12);
  expect(new Set(tools.map((t) => sounds[t.id])).size).toBe(12);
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
  expect(Object.keys(winter)).toHaveLength(12);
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
test("garland pulses, reacts to champagne and stops in the washer", () => {
  const w = new WinterState();
  w.hit("fairyLights", "winter", 0);
  expect(w.tick(1099).zap).toBe(false);
  expect(w.tick(1100).zap).toBe(true);
  expect(w.tick(1101).zap).toBe(false);
  expect(w.hit("cork", "winter", 1200)).toBe("charge");
  expect(w.tick(1200).zap).toBe(true);
  w.hit("sparklers", "winter", 1300);
  w.hit("washer", "fun", 1400);
  expect(w).toEqual(new WinterState());
});
test("sparklers heat gradually and respond to food, snow and water", () => {
  const w = new WinterState();
  w.hit("mandarin", "winter", 0);
  expect(w.hit("sparklers", "winter", 1)).toBe("caramel");
  for (const t of [850, 851, 852, 2001, 3151]) w.tick(t);
  expect(w.heat).toBe(3);
  expect(w.hit("snowfall", "winter", 3200)).toBe("quench");
  expect(w.hit("sparklers", "winter", 3300)).toBe("steam");
  expect(w.tick(4600).singe).toBe(false);
  w.hit("fir", "winter", 4700);
  expect(w.hit("sparklers", "winter", 4800)).toBe("finale");
  expect(w.hit("shower", "fun", 4900)).toBe("quench");
  expect(w.tick(6000).singe).toBe(false);
});
