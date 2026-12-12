import { afterEach, expect, test, vi } from "vitest";
import { createPlatformerFinale } from "../../client/games/ilsur-platformer/finale.js";

function makeElement() {
  return Object.assign(new EventTarget(), {
    dataset: {} as Record<string, string>,
    hidden: true,
    textContent: "",
    src: "",
    setAttribute: vi.fn(),
    querySelector: vi.fn(),
    querySelectorAll: vi.fn(() => []),
    closest: vi.fn(),
  }) as unknown as HTMLElement & {
    dataset: Record<string, string>;
    hidden: boolean;
    textContent: string;
    src: string;
    querySelector: ReturnType<typeof vi.fn>;
    querySelectorAll: ReturnType<typeof vi.fn>;
    closest: ReturnType<typeof vi.fn>;
  };
}

function setupFinale() {
  const root = makeElement();
  const speaker = makeElement();
  const line = makeElement();
  const score = makeElement();
  const catches = makeElement();
  const time = makeElement();
  const shell = makeElement();
  const assets = [
    "wedding.webp",
    "groom-bride.webp",
    "guest-rainbow.webp",
    "guest-trans.webp",
    "guest-pride.webp",
    "guest-bi.webp",
    "not-an-asset.webp",
  ].map((name) =>
    Object.assign(makeElement(), {
      src: "",
      dataset: { finaleSrc: `./assets/art/finale/${name}` },
    }),
  );
  assets.push(
    Object.assign(makeElement(), {
      src: "",
      dataset: {},
    }) as (typeof assets)[number],
  );
  root.querySelectorAll.mockReturnValue(assets);
  const outputs = new Map([
    ["#finale-speaker", speaker],
    ["#finale-line", line],
    ["#finale-score", score],
    ["#finale-catches", catches],
    ["#finale-time", time],
  ]);
  root.querySelector.mockImplementation((selector: string) =>
    outputs.get(selector),
  );
  root.closest.mockReturnValue(shell);
  const tracks: string[] = [];
  const onFanfare = vi.fn();
  const onComplete = vi.fn();
  const finale = createPlatformerFinale(
    root,
    (track) => tracks.push(track),
    onFanfare,
    onComplete,
  );
  return {
    assets,
    catches,
    finale,
    line,
    onComplete,
    onFanfare,
    root,
    score,
    shell,
    speaker,
    time,
    tracks,
  };
}

afterEach(() => vi.useRealTimers());

test("plays the wedding finale, shows results, waits, then releases the encore screen", () => {
  vi.useFakeTimers();
  const view = setupFinale();
  expect(
    view.finale.start({ score: 4567, catches: 12, elapsedSeconds: 83 }),
  ).toBe(true);
  expect(view.finale.isActive).toBe(true);
  expect(view.finale.hasPlayed).toBe(true);
  expect(view.finale.beatIndex).toBe(0);
  expect(view.root.dataset.phase).toBe("castle");
  expect(view.root.dataset.speaker).toBe("ilsur");
  expect(view.line.textContent).toBe("Замок пройден. Любимый, я иду!");
  expect(view.assets.slice(0, 6).every((asset) => asset.src !== "")).toBe(true);
  expect(view.assets[6]!.src).toBe("");
  expect(view.assets[7]!.src).toBe("");
  expect(view.tracks).toEqual(["meadow"]);
  expect(view.onFanfare).toHaveBeenCalledOnce();
  expect(view.finale.start({ score: 0, catches: 0, elapsedSeconds: 0 })).toBe(
    false,
  );

  vi.advanceTimersByTime(2500);
  expect(view.finale.beatIndex).toBe(1);
  expect(view.root.dataset.phase).toBe("reunion");
  expect(view.root.dataset.speaker).toBe("groom");
  expect(view.speaker.textContent).toBe("Жених");
  vi.advanceTimersByTime(2300);
  expect(view.root.dataset.phase).toBe("kiss");
  expect(view.onFanfare).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(1900);
  expect(view.root.dataset.speaker).toBe("ilsur");
  expect(view.line.textContent).toBe("Я петух!");
  vi.advanceTimersByTime(1900);
  expect(view.root.dataset.speaker).toBe("groom");
  expect(view.line.textContent).toBe("Я твой глиномес, кукареку!");
  vi.advanceTimersByTime(2300);
  expect(view.root.dataset.phase).toBe("cheer");
  expect(view.root.dataset.speaker).toBe("guests");
  expect(view.line.textContent).toBe(
    "Слава-слава петухам! Ильсур гей! Ку-ка-радость!",
  );
  vi.advanceTimersByTime(3200);

  expect(view.root.dataset.phase).toBe("results");
  expect(view.score.textContent).toBe("4567");
  expect(view.catches.textContent).toBe("12");
  expect(view.time.textContent).toBe("01:23");
  expect(view.onComplete).not.toHaveBeenCalled();
  vi.advanceTimersByTime(4199);
  expect(view.onComplete).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(view.root.hidden).toBe(true);
  expect(view.root.dataset.state).toBe("finished");
  expect(view.shell.setAttribute).toHaveBeenLastCalledWith(
    "data-finale-active",
    "false",
  );
  expect(view.onComplete).toHaveBeenCalledOnce();
  view.finale.finish();
  expect(view.onComplete).toHaveBeenCalledOnce();
});

test("can finish early and formats negative elapsed time as zero", () => {
  vi.useFakeTimers();
  const view = setupFinale();
  view.finale.start({ score: 1, catches: 0, elapsedSeconds: -4 });
  view.finale.finish();
  expect(view.root.hidden).toBe(true);
  expect(view.onComplete).toHaveBeenCalledOnce();
  expect(view.finale.start({ score: 1, catches: 0, elapsedSeconds: 0 })).toBe(
    false,
  );
});

test("requires all finale result fields", () => {
  const root = makeElement();
  root.querySelector.mockReturnValue(null);
  expect(() => createPlatformerFinale(root, vi.fn(), vi.fn(), vi.fn())).toThrow(
    "Не удалось подготовить финальную сцену",
  );
});

test("supports a scene root without a containing game shell", () => {
  vi.useFakeTimers();
  const view = setupFinale();
  view.root.closest.mockReturnValue(null);
  view.finale.start({ score: 0, catches: 0, elapsedSeconds: 3600 });
  vi.advanceTimersByTime(14100);
  expect(view.time.textContent).toBe("60:00");
  view.finale.finish();
  expect(view.onComplete).toHaveBeenCalledOnce();
});

test("clamps negative result time to zero", () => {
  vi.useFakeTimers();
  const view = setupFinale();
  view.finale.start({ score: 0, catches: 0, elapsedSeconds: -4 });
  vi.advanceTimersByTime(14100);
  expect(view.time.textContent).toBe("00:00");
  view.finale.finish();
});
