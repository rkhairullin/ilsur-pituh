import { expect, test, vi } from "vitest";
test("four turns, collisions, double input, exact and overshot start", async () => {
  vi.useFakeTimers();
  const els: Record<string, any> = { main: { getAttribute: () => "1" } };
  vi.stubGlobal("document", {
    querySelector: (key: string) => (els[key] ??= {}),
  });
  const random = vi.spyOn(Math, "random").mockReturnValue(0.999);
  try {
    await import("../../client/games/pituhopoly/main.js");
    const btn = els["#roll"];
    els.dialog.showModal = () => els.dialog.onclose();
    async function roll() {
      const done = btn.onclick();
      await btn.onclick();
      await vi.runAllTimersAsync();
      await done;
    }
    await roll();
    expect(els.header.innerHTML).toContain("Раунд 2");
    expect(els.header.innerHTML).toContain("1700");
    await roll();
    expect(els.header.innerHTML).toContain("1900");
    expect(els.nav.innerHTML.match(/1900/g)).toHaveLength(3);
    random.mockReturnValue(0);
    await roll();
    expect(els.article.textContent).toContain("Общественный туалет");
    random.mockReturnValue(0.99);
    await roll();
    await roll();
    expect(els.article.textContent).toContain("+200");
    expect(els.header.innerHTML).toContain("2092");
  } finally {
    random.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
test.each(["quick", "classic"])(
  "transactions, turn order and end of %s",
  async (mode) => {
    vi.resetModules();
    vi.useFakeTimers();
    const els: Record<string, any> = {
      main: { getAttribute: () => "1" },
      select: { value: mode },
    };
    vi.stubGlobal("document", {
      querySelector: (key: string) => (els[key] ??= {}),
    });
    const reload = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
    vi.stubGlobal("location", { reload });
    const rng = vi.spyOn(Math, "random").mockReturnValue(0.99);
    try {
      const { players, board, specialEvents, promptEvent } =
        await import("../../client/games/pituhopoly/main.js");
      const [hero, felix, arthur, ed] = players as [
        (typeof players)[number],
        (typeof players)[number],
        (typeof players)[number],
        (typeof players)[number],
      ];
      const speak = vi.fn();
      vi.stubGlobal("window", { speechSynthesis: { cancel: vi.fn(), speak } });
      vi.stubGlobal("SpeechSynthesisUtterance", class {});
      const doc = document as any;
      const speed = els["#speed"],
        sound = els["#sound"];
      speed.setAttribute = sound.setAttribute = vi.fn();
      for (const key of ["#music", "#dice", "#coin"]) {
        els[key].play = vi.fn().mockResolvedValue(undefined);
        els[key].pause = vi.fn();
      }
      els["#music"].play.mockRejectedValueOnce(new Error("blocked"));
      speed.onclick();
      sound.onclick();
      await Promise.resolve();
      expect(sound.title).toBe("Звук недоступен");
      doc.hidden = true;
      doc.onvisibilitychange();
      expect(els["#music"].pause).toHaveBeenCalled();
      doc.hidden = false;
      doc.onvisibilitychange();
      expect(els["#music"].play).toHaveBeenCalledTimes(2);
      const btn = els["#roll"],
        dialog = els.dialog;
      dialog.close = (value: string) => {
        dialog.returnValue = value;
        dialog.onclose();
      };
      dialog.showModal = () => {
        dialog.onclick({ target: {} });
        dialog.onclick({
          target: {
            value: /Купить|Крутить/.test(dialog.innerHTML) ? "0" : "-1",
          },
        });
      };
      async function roll() {
        const done = btn.onclick();
        await vi.runAllTimersAsync();
        await done;
      }
      await els["#manage"].onclick();
      expect(dialog.innerHTML).toContain("Пока нет");
      if (mode === "quick") {
        vi.stubGlobal("window", {});
        for (let i = 0; i < 20; i++) await roll();
        expect(els.article.textContent).toContain("Ничья");
      } else {
        expect(await promptEvent("Выбор", ["Пас"])).toBe(-1);
        hero.position = 21;
        await roll();
        expect(els.article.className).toBe("spin");
        specialEvents.skip.add(hero);
        specialEvents.skip.add(ed);
        await roll();
        expect(els.article.textContent).toContain("Пропуск");
        for (const p of players) {
          p.money = 1500;
          p.position = 0;
        }
        rng.mockReturnValue(0);
        await roll();
        expect(board[1]!.owner).toBe(hero);
        expect(hero.money).toBe(1444);
        board[1]!.pledged = true;
        await els["#manage"].onclick();
        expect(dialog.innerHTML).toContain("Залог");
        board[0]!.owner = arthur;
        board[1]!.owner = arthur;
        board[1]!.pledged = false;
        hero.money = 0;
        ed.money = 0;
        felix.money = 100;
        await roll();
        expect(board[0]!.level).toBe(1);
        hero.position = 0;
        ed.position = 0;
        felix.position = 5;
        await roll();
        expect(hero.out).toBe(true);
        expect(ed.out).toBe(true);
        expect(btn.textContent).toBe("ДАЛЬШЕ");
        felix.position = 0;
        felix.money = 0;
        await roll();
        expect(els.article.textContent).toContain("Победа · Артур");
      }
      expect(btn.textContent).toBe("Новая игра");
      btn.onclick();
      expect(reload).toHaveBeenCalledOnce();
      expect(speak.mock.calls.length > 0).toBe(mode === "classic");
      sound.onclick();
      speed.onclick();
      expect(speed.textContent).toBe("×1");
    } finally {
      rng.mockRestore();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  },
);
