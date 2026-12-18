import { expect, test, vi, afterEach } from "vitest";
import { Game } from "../../client/games/pride/game.js";
test.each([100, 300, 500, 800])(
  "clears rows and adds %i points at level one",
  (score) => {
    const game = new Game();
    const count = [100, 300, 500, 800].indexOf(score) + 1;
    game.next = 0;
    game.spawn();
    game.rotate();
    for (const row of game.board.slice(-count)) {
      row.fill(1);
      row[5] = -1;
    }
    game.y = game.landing();
    game.lock();
    expect(game.lines).toBe(count);
    expect(game.score).toBe(score);
    expect(game.board.length).toBe(20);
  },
);
test("bag, walls, floor rotation and blocked spawn", () => {
  const game = new Game();
  const seen = new Set<number>();
  for (let i = 0; i < 7; i++) {
    seen.add(game.cells[0]!.tile);
    game.spawn();
  }
  expect(seen.size).toBe(7);
  game.next = 5;
  game.spawn();
  game.rotate();
  expect(game.move(-5, 0)).toBe(false);
  expect(game.move(5, 0)).toBe(false);
  game.next = 0;
  game.spawn();
  game.y = game.landing();
  game.rotate();
  expect(game.y).toBe(16);
  game.spawn();
  game.next = 0;
  game.spawn();
  game.rotate();
  game.lock();
  expect(game.over).toBe(true);
  expect(game.move(1, 0)).toBe(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
test("touch, keys, music, line bonus, pause, saving and retry", async () => {
  vi.useFakeTimers();
  const listeners: Record<string, Function> = {};
  const elements: Record<string, any> = {};
  const el = (id: string) =>
    (elements[id] ??= {
      getContext: () => ({ fillRect() {}, drawImage() {}, clearRect() {} }),
      setPointerCapture() {},
      dataset: { key: id },
    });
  const controls = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].map(el);
  const doc = {
    getElementById: el,
    querySelector: el,
    querySelectorAll: () => controls,
    createElement: el,
    hidden: false,
    addEventListener: (name: string, fn: Function) => (listeners[name] = fn),
  };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", { ...doc, setTimeout });
  vi.stubGlobal(
    "Image",
    class {
      constructor() {
        elements.img = this;
      }
    },
  );
  vi.stubGlobal(
    "Audio",
    class {
      addEventListener() {}
      removeEventListener() {}
      async play() {}
      pause() {}
      load() {}
    },
  );
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: true })
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ ok: false });
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(Math, "random").mockReturnValue(0);
  await import("../../client/games/pride/main.js");
  const key = (code: string, repeat = false) =>
    listeners.keydown!({ key: code, code, repeat, preventDefault() {} });
  const click = () => el(".play").onclick();
  const event = { pointerId: 1, preventDefault() {} };
  const down = el("ArrowDown"),
    left = el("ArrowLeft");
  el("pause").onclick();
  left.onpointerdown(event);
  left.onclick({ detail: 0 });
  const loading = el("img").onload();
  expect(el("stage").textContent).toContain("музыку");
  await vi.advanceTimersByTimeAsync(2000);
  await loading;
  expect(el(".game-loading").hidden).toBe(true);
  key("Space");
  click();
  key("KeyQ");
  key("Space", true);
  el("audio").onclick();
  el("audio").onclick();
  el("ArrowUp").onpointerdown(event);
  left.onpointerdown(event);
  await vi.advanceTimersByTimeAsync(300);
  left.onpointerup(event);
  down.onpointerdown(event);
  await vi.advanceTimersByTimeAsync(250);
  key("Escape");
  el("audio").onclick();
  click();
  listeners.visibilitychange!();
  doc.hidden = true;
  listeners.visibilitychange!();
  click();
  left.onclick({ detail: 1 });
  left.onclick({ detail: 0 });
  key("ArrowRight");
  key("ArrowDown");
  await vi.advanceTimersByTimeAsync(18000);
  const original = Game.prototype.lock;
  vi.spyOn(Game.prototype, "lock").mockImplementationOnce(function (
    this: Game,
  ) {
    this.board[19]!.fill(1);
    original.call(this);
  });
  key("Space");
  await vi.advanceTimersByTimeAsync(850);
  expect(el("score").textContent).toBe("100");
  down.onpointerdown(event);
  await vi.advanceTimersByTimeAsync(30000);
  expect(el("retry").hidden).toBe(false);
  el("retry").onclick();
  await vi.advanceTimersByTimeAsync(0);
  expect(el("status").textContent).toContain("рейтинге");
  click();
  await vi.advanceTimersByTimeAsync(200000);
  expect(el("status").textContent).toContain("рейтинге");
  click();
  for (let i = 0; i < 20; i++) key("Space");
  click();
  await vi.advanceTimersByTimeAsync(0);
  el("img").onerror();
  vi.stubGlobal("location", { reload: vi.fn() });
  click();
  expect(location.reload).toHaveBeenCalled();
});
