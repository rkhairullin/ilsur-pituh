import { test, expect, vi } from "vitest";
import { checkpoint, restore } from "../../client/games/pituhopoly/storage.js";
import { estate, player } from "../../client/games/pituhopoly/economy.js";
import { events } from "../../client/games/pituhopoly/events.js";
const players = ["Ильсур", "Эдик", "Боря", "Феликс"].map(player);
const board = [estate(60, 1), estate(80, 2)];
const state = events(players, board);
test("checkpoint restores exact identities, liens, skips and bank", () => {
  board[1]!.owner = players[1]!;
  board[1]!.pledged = true;
  state.skip.add(players[2]!);
  state.pot = 35;
  const raw = JSON.stringify(
    checkpoint(players, board, state, 4, 3, "classic", crypto.randomUUID()),
  );
  board[1]!.owner = null;
  state.skip.clear();
  state.pot = 0;
  expect(restore(raw, players, board, state)).toMatchObject({
    round: 4,
    next: 3,
  });
  expect(state.pot).toBe(35);
  expect(state.skip.has(players[2]!)).toBe(true);
  expect(board[1]!.owner).toBe(players[1]);
  expect(board[1]!.pledged).toBe(true);
  for (const patch of [
    { players: [] },
    { assets: [] },
    { skip: [] },
    { mode: "unknown" },
    { key: "x" },
    { round: 0 },
    { round: -1 },
    { skip: [0, 0, 0, 0] },
  ]) {
    expect(() =>
      restore(
        JSON.stringify({ ...JSON.parse(raw), ...patch }),
        players,
        board,
        state,
      ),
    ).toThrow();
  }
  expect(() =>
    restore(raw.replace("Эдик", "<script>"), players, board, state),
  ).toThrow();
});
test("continue after hero turn without repeating its payment", async () => {
  vi.resetModules();
  vi.useFakeTimers();
  const els: Record<string, any> = { main: { getAttribute: () => "2" } };
  vi.stubGlobal("document", { querySelector: (k: string) => (els[k] ??= {}) });
  const store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k),
    setItem: (k: string, v: string) => store.set(k, v),
  });
  const rng = vi.spyOn(Math, "random").mockReturnValue(0.99);
  try {
    const game = await import("../../client/games/pituhopoly/main.js");
    game.players[0]!.money = 1700;
    store.set(
      "pituhopoly.v1.2",
      JSON.stringify(
        checkpoint(
          game.players,
          game.board,
          game.specialEvents,
          1,
          1,
          "quick",
          crypto.randomUUID(),
        ),
      ),
    );
    vi.resetModules();
    const continued = await import("../../client/games/pituhopoly/main.js");
    expect(els["#roll"].textContent).toBe("Продолжить");
    const done = els["#roll"].onclick();
    await vi.runAllTimersAsync();
    await done;
    expect(continued.players.map((p) => p.money)).toEqual([
      1700, 1700, 1700, 1700,
    ]);
    expect(JSON.parse(store.get("pituhopoly.v1.2"))).toMatchObject({
      round: 2,
      next: 0,
    });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValue({ ok: false }),
    );
    const late = checkpoint(
      continued.players,
      continued.board,
      continued.specialEvents,
      21,
      0,
      "classic",
      crypto.randomUUID(),
    );
    late.players[0]!.money = 0;
    late.players[0]!.position = 12;
    late.players[1]!.money = 0;
    late.players[1]!.position = 9;
    store.set("pituhopoly.v1.2", JSON.stringify(late));
    vi.resetModules();
    const classic = await import("../../client/games/pituhopoly/main.js");
    const lateRoll = els["#roll"].onclick();
    await vi.runAllTimersAsync();
    await lateRoll;
    expect(classic.players[0]!.money).toBe(185);
    expect(classic.players[1]!.out).toBe(true);
    const remainingClassic = classic.players.slice(1);
    remainingClassic.forEach((p) => (p.out = true));
    await els["#roll"].onclick();
    expect(els.article.textContent).toContain("Победа");
    expect(els["#rating"].textContent).toBe("Повторить");
  } finally {
    rng.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
