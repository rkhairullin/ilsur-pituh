import { expect, test, vi } from "vitest";
import {
  player,
  estate,
  lineup,
  actions,
  wealth,
  rent,
  pay,
  wants,
  winners,
} from "../../client/games/pituhopoly/economy.js";
test("pair rent, four levels, secured debt, sale and trade", () => {
  const p = player("Ильсур"),
    q = player("Боря"),
    a = estate(100, 4),
    b = estate(120, 5),
    board = [a, b];
  const use = (e: typeof a, label: string) =>
    actions(p, e, board)
      .find((o) => o.label === label)!
      .apply();
  expect(rent(a, board)).toBe(0);
  use(a, "Купить");
  expect(rent(a, board)).toBe(10);
  use(b, "Купить");
  expect(rent(a, board)).toBe(20);
  for (const target of [30, 70, 150, 300]) {
    use(a, "Улучшить");
    expect(rent(a, board)).toBe(target);
  }
  expect(actions(p, a, board)).toHaveLength(2);
  use(a, "Заложить");
  expect(wealth(p, board)).toBe(1500);
  expect(wealth(q, board)).toBe(1500);
  expect(rent(a, board)).toBe(0);
  expect(rent(b, board)).toBe(12);
  use(a, "Выкупить");
  actions(q, a, board)[0]!.apply();
  expect(p.money).toBe(1880);
  expect(q.money).toBe(500);
  use(b, "Продать");
  expect(p.money).toBe(1940);
  expect(actions(q, a, board)[0]!.cost).toBe(-250);
});
test("mortgage before liquidation, actual payment, bankruptcy and turn eligibility", () => {
  const p = player("Ильсур"),
    q = player("Эдик"),
    a = estate(100, 4),
    b = estate(120, 5),
    board = [b, a];
  a.owner = b.owner = p;
  p.money = 0;
  expect(actions(p, estate(400, 23), board)).toEqual([]);
  expect(pay(p, 40, board)).toBe(40);
  expect(a.pledged).toBe(true);
  expect(actions(p, a, board)).toHaveLength(1);
  b.level = 2;
  expect(pay(p, 200, board, q)).toBe(170);
  expect(p.out).toBe(true);
  expect(q.money).toBe(1670);
  expect(board.every((e) => !e.owner)).toBe(true);
  expect(actions(p, a, board)).toEqual([]);
  expect(winners([p, q], board, 1, false)).toEqual([q]);
});
test("classic continues, quick ends after full round 20 and allows ties", () => {
  const p = player("Ильсур"),
    q = player("Павлик"),
    all = [p, q];
  expect(winners(all, [], 19, true)).toEqual([]);
  expect(winners(all, [], 20, false)).toEqual([]);
  expect(winners(all, [], 20, true)).toEqual(all);
  q.money++;
  expect(winners(all, [], 20, true)).toEqual([q]);
});
test("unique rivals and strategy preferences", () => {
  const rng = vi.spyOn(Math, "random").mockReturnValue(0.9);
  try {
    expect(new Set(lineup()).size).toBe(4);
    const a = estate(60, 1),
      b = estate(80, 2),
      board = [a, b];
    for (const name of ["Павлик", "Артур", "Феликс"]) {
      const p = player(name);
      p.money = 100;
      expect(wants(p, a, board)).toBe(false);
      b.owner = p;
      expect(wants(p, a, board)).toBe(true);
    }
    expect(wants(player("Боря"), a, board)).toBe(true);
    expect(wants(player("Эдик"), a, board)).toBe(false);
  } finally {
    rng.mockRestore();
  }
});
