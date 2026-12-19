import { expect, test } from "vitest";
import {
  deal,
  shuffle,
  play,
  moves,
  pass,
  turn,
  bot,
  pack,
  file,
  name,
  suit,
  rank,
} from "../../client/games/durak/engine.js";
function rng() {
  let seed = 178;
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
test("trumps, attack cap, taking extras, refill and discard", () => {
  const s = deal(pack);
  expect(s.trump).toBe(3);
  expect(s.attack).toBe(0);
  expect(s.hands[0]).toHaveLength(6);
  expect(() => play(s, pass)).toThrow();
  s.hands = [
    [3, 12, 21, 30],
    [2, 4, 29],
  ];
  s.limit = 3;
  play(s, 3);
  expect(moves(s)).toEqual([4, 29, pass]);
  play(s, 4);
  play(s, 12);
  play(s, pass);
  play(s, 21);
  expect(moves(s)).toEqual([pass]);
  play(s, pass);
  expect(s.hands[1]).toEqual([2, 29, 3, 4, 12, 21]);
  expect(s.attack).toBe(0);
  expect(s.hands[0]).toEqual([30, 12, 13, 14, 15, 16]);
  play(s, 12);
  play(s, 29);
  play(s, pass);
  expect(s.out).toEqual([12, 29]);
  expect(s.attack).toBe(1);
});
test("last paired cards draw, results close the table", () => {
  const s = deal();
  s.deck = [];
  s.hands = [[1], [2]];
  s.attack = 0;
  play(s, 1);
  play(s, 2);
  play(s, pass);
  expect(s.result).toBe("draw");
  expect(moves(s)).toEqual([]);
  expect(file(35)).toBe("/cards/ilsur-v2/spades-A.webp");
  expect(name(4)).toBe("10♥");
});
test(
  "seeded matches conserve every card and finish against a low-card player",
  { timeout: 30000 },
  () => {
    const random = rng();
    let wins = 0;
    for (let i = 0; i < 100; i++) {
      const s = deal(shuffle(random));
      const lowest = Math.min(
        ...s.hands.flat().filter((c) => suit(c) === s.trump),
      );
      expect(s.attack).toBe(s.hands[1].includes(lowest) ? 1 : 0);
      for (let j = 0; j < 500 && s.result === null; j++) {
        const value = (c: number) =>
          c < 0 ? 50 : rank(c) + (suit(c) === s.trump ? 10 : 0);
        const c = turn(s)
          ? bot(s)
          : moves(s).sort((a, b) => value(a) - value(b))[0]!;
        play(s, c);
        if (
          new Set([...s.deck, ...s.out, ...s.table, ...s.hands.flat()]).size !==
          36
        )
          throw Error("lost card");
      }
      expect(s.result).not.toBeNull();
      if (s.result === 1) wins++;
    }
    console.log("Bot wins", wins);
    expect(wins).toBeGreaterThan(60);
  },
);
