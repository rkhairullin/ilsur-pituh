import { test, expect } from "vitest";
import {
  unlocked,
  goal,
  chapters,
} from "../../client/games/pituhopoly/career.js";
import { player, estate } from "../../client/games/pituhopoly/economy.js";
test("seven chapters, distinct rewards and bounded progress", () => {
  expect(chapters[1]!.city).toBe("Голубой Оренбург");
  expect(new Set(chapters.map((x) => x.reward)).size).toBe(7);
  for (const v of ["-1", "8", "1.5", null]) expect(unlocked(v)).toBe(0);
  expect(unlocked("7")).toBe(7);
});
test("each chapter has a reachable objective and excludes bankrupt players", () => {
  const h = player("Ильсур"),
    boss = player("Боря");
  const board = [estate(60, 1), estate(80, 2), estate(100, 4)];
  const check = (i: number, r = 1, w = false) => goal(i, h, boss, board, r, w);
  chapters.forEach((_, i) => expect(check(i)).toBe(false));
  board.forEach((e) => (e.owner = h));
  board[0]!.level = 1;
  h.money = 1800;
  chapters.forEach((_, i) => expect(check(i, 5, true)).toBe(true));
  h.out = true;
  expect(check(0)).toBe(false);
});
import { vi } from "vitest";
test.each([0, 1, 2, 3, 4, 5, 6, 7])(
  "career %i has a separate save and unlocks the next outfit",
  async (cleared) => {
    vi.resetModules();
    vi.useFakeTimers();
    const rng = vi.spyOn(Math, "random").mockReturnValue(0.99);
    const reload = vi.fn();
    const els: Record<string, any> = {
      main: { getAttribute: () => "1" },
      select: { value: "quick" },
    };
    const data = new Map([["pituhopoly.v1.1.career", String(cleared)]]);
    vi.stubGlobal("location", { search: "?career", reload });
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k),
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    });
    vi.stubGlobal("document", {
      querySelector: (k: string) => (els[k] ??= {}),
    });
    els.dialog = {
      showModal() {
        this.returnValue = "2";
        this.onclose();
      },
    };
    try {
      const { players, board } =
        await import("../../client/games/pituhopoly/main.js");
      const hero = players[0]!;
      expect(players[1]!.name).toBe(chapters[Math.min(6, cleared)]!.boss);
      for (const e of board.slice(0, 3)) e.owner = hero;
      board[0]!.level = 1;
      hero.money = 3000;
      if (cleared >= 6) players.slice(1).forEach((p) => (p.out = true));
      for (let i = 0; i < (cleared === 4 ? 5 : 1); i++) {
        const done = els["#roll"].onclick();
        await vi.runAllTimersAsync();
        await done;
      }
      expect(reload).toHaveBeenCalledOnce();
      els.dialog.showModal = function () {
        this.returnValue = "0";
        this.onclose();
      };
      els["#roll"].disabled = false;
      players.slice(1).forEach((p) => (p.out = true));
      await els["#roll"].onclick();
      expect(els.dialog.innerHTML).toContain("Ещё раз");
      hero.out = true;
      els["#roll"].disabled = false;
      players[1]!.out = false;
      players[2]!.out = true;
      players[3]!.out = true;
      await els["#roll"].onclick();
      expect(els.dialog.innerHTML).toContain("Ещё раз");
      expect(data.get("pituhopoly.v1.1.career")).toBe(
        String(Math.min(7, cleared + 1)),
      );
      expect(data.has("pituhopoly.v1.1")).toBe(false);
    } finally {
      rng.mockRestore();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  },
);
