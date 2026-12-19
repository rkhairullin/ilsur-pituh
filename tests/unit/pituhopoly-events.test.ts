import { test, expect, vi, afterEach } from "vitest";
import {
  events,
  pride,
  trouble,
} from "../../client/games/pituhopoly/events.js";
import { estate, player } from "../../client/games/pituhopoly/economy.js";
afterEach(() => {
  vi.restoreAllMocks();
});
const yes = async () => 0,
  no = async () => -1;
test("40 unique cards, payouts, rivals, repairs, skips and insolvency", async () => {
  expect(new Set([...pride, ...trouble]).size).toBe(40);
  const random = vi.spyOn(Math, "random");
  for (let i = 0; i < 20; i++) {
    random.mockReturnValue((i + 0.5) / 20);
    const p = player("Ильсур"),
      q = player("Боря"),
      r = player("Эдик");
    r.out = true;
    const a = estate(60, 1);
    a.owner = p;
    const game = events([p, q, r], [a]);
    p.position = 3;
    expect(await game.land(p, yes)).toContain(pride[i]);
    expect(p.money).toBe(i < 16 ? 1550 + i * 10 : 1530);
    expect(r.money).toBe(1500);
    p.position = 15;
    expect(await game.land(p, yes)).toContain(trouble[i]);
    expect(game.skip.has(p)).toBe(i >= 17);
    game.skip.delete(p);
    p.position = 21;
    expect(await game.land(p, yes)).toContain(
      "+" + (i < 14 ? 40 + i * 10 : i < 17 ? 50 : 0),
    );
    expect(await game.land(p, yes)).toContain("+0");
  }
  const p = player("Ильсур");
  p.position = 15;
  p.money = 10;
  random.mockReturnValue(0);
  expect(await events([p], []).land(p, yes)).toContain("банкрот");
});
test("disco resolves follow-up card, start, jail and casino once", async () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  const p = player("Ильсур"),
    game = events([p], []);
  p.position = 12;
  random.mockReturnValueOnce(0.2);
  expect(await game.land(p, yes)).toContain("-40");
  p.position = 12;
  random.mockReturnValueOnce(0.999);
  expect(await game.land(p, yes)).toContain("+200");
  p.position = 6;
  expect(await game.land(p, yes)).toContain("-50");
  expect(await game.land(p, no)).toContain("пропуск");
  game.skip.clear();
  p.position = 9;
  expect(await game.land(p, no)).toContain("+0");
  expect(await game.land(p, yes)).toContain("+180");
  random.mockReturnValueOnce(0.5);
  expect(await game.land(p, yes)).toContain("+10");
  random.mockReturnValueOnce(0.5).mockReturnValueOnce(0.8);
  expect(await game.land(p, yes)).toContain("-20");
  p.money = 0;
  expect(await game.land(p, yes)).toContain("+0");
  p.position = 6;
  expect(await game.land(p, yes)).toContain("пропуск");
});
test("safe choices are distinct, cancellation and loss cost nothing", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const p = player("Ильсур"),
    q = player("Боря");
  const game = events([p, q], []);
  p.position = 18;
  for (const pair of [[-1], [0, -1], [0, 2], [0, 0]])
    await game.land(p, async () => pair.shift()!);
  expect([p.money, q.money]).toEqual([1600, 1400]);
});
