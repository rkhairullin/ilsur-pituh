import { expect, test, vi } from "vitest";
test("four turns, collisions, double input, exact and overshot start", async () => {
  vi.useFakeTimers();
  const els: Record<string, any> = {};
  vi.stubGlobal("document", {
    querySelector: (key: string) => (els[key] ??= {}),
  });
  const random = vi.spyOn(Math, "random").mockReturnValue(0.999);
  try {
    await import("../../client/games/pituhopoly/main.js");
    const btn = els.button;
    async function roll() {
      const done = btn.onclick();
      await btn.onclick();
      await vi.runAllTimersAsync();
      await done;
    }
    await roll();
    expect(els.header.innerHTML).toContain("Раунд 2");
    expect(els.header.innerHTML).toContain("1500");
    await roll();
    expect(els.header.innerHTML).toContain("1700");
    expect(els.nav.innerHTML.match(/1700/g)).toHaveLength(3);
    random.mockReturnValue(0);
    await roll();
    expect(els.article.textContent).toContain("Общественный туалет");
    random.mockReturnValue(0.99);
    await roll();
    await roll();
    expect(els.article.textContent).toContain("+200");
    expect(els.header.innerHTML).toContain("1900");
  } finally {
    random.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
