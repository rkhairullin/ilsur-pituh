import { test, expect, vi } from "vitest";
import { room, seat } from "../../server/pituhopoly/room.js";
test("room controls, privacy, ownership, stale state and reconnect", async () => {
  vi.useFakeTimers();
  const el: Record<string, any> = { main: { dataset: { profile: "1" } } };
  const fetch = vi.fn(),
    copy = vi.fn(),
    assign = vi.fn();
  const href = "https://example.org/pituhopoly/friends?room=123";
  vi.stubGlobal("location", { search: "", href, assign });
  vi.stubGlobal("history", { replaceState: vi.fn() });
  vi.stubGlobal("document", { querySelector: (k: string) => (el[k] ??= {}) });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
  vi.stubGlobal("navigator", { clipboard: { writeText: copy } });
  vi.stubGlobal(
    "confirm",
    vi.fn().mockReturnValueOnce(false).mockReturnValue(true),
  );
  vi.stubGlobal("fetch", fetch);
  try {
    const { send, display } =
      await import("../../client/games/pituhopoly/friends.js");
    await vi.advanceTimersByTimeAsync(1500);
    expect(fetch).not.toHaveBeenCalled();
    const game = room("<b>", false, 0);
    const view = {
      game,
      who: 0,
      id: "123",
      online: [true, false],
      canTimeout: false,
    };
    fetch.mockResolvedValue({ ok: true, json: async () => view });
    el.section.onclick({ target: { dataset: {} } });
    el.section.onclick({ target: { dataset: { command: "classic" } } });
    await send("classic");
    await vi.advanceTimersByTimeAsync(1500);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(el.section.innerHTML).toContain("&lt;b>");
    game.players.push(seat("Гость"));
    game.players.forEach((p) => (p.ready = true));
    expect(display(view)).toContain("Начать партию");
    expect(display({ ...view, who: 1 })).not.toContain("Начать партию");
    await Promise.all([send("poll"), send("copy")]);
    expect(copy).toHaveBeenCalledWith(href);
    copy.mockRejectedValueOnce(Error());
    await send("copy");
    expect(el.output.textContent).toContain("поля");
    game.quick = true;
    game.phase = "roll";
    game.assets[1]!.owner = 0;
    game.assets[1]!.pledged = true;
    game.players[1]!.position = 1;
    expect(display(view)).toContain("Выкупить");
    game.phase = "manage";
    game.assets[1]!.pledged = false;
    expect(display(view)).toContain("Передать ход");
    expect(display({ ...view, who: 1, canTimeout: true })).toContain("Вывести");
    expect(display({ ...view, who: 1 })).not.toContain("Вывести");
    game.players[1]!.out = true;
    expect(display({ ...view, who: 1, canTimeout: true })).toContain("Выбыл");
    game.phase = "done";
    game.victors = ["<b>"];
    expect(display(view)).toContain("Победа · &lt;b>");
    for (const code of [409, 404]) {
      fetch.mockResolvedValueOnce({ ok: false, status: code });
      await send("poll");
      expect(el.output.textContent).toContain("Комната");
    }
    await send("leave");
    expect(assign).not.toHaveBeenCalled();
    await send("leave");
    expect(assign).toHaveBeenCalled();
    vi.resetModules();
    vi.stubGlobal("location", { search: "?room=123", href });
    fetch.mockRejectedValueOnce(Error());
    await import("../../client/games/pituhopoly/friends.js");
    expect(el.output.textContent).toContain("Связь");
    await vi.advanceTimersByTimeAsync(1500);
    expect(el.output.textContent).toBe("В сети");
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
