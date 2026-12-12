import { afterEach, expect, test, vi } from "vitest";
import { createPlatformerIntro } from "../../client/games/ilsur-platformer/intro.js";

function makeElement() {
  const attributes = new Map<string, string>();
  const element = Object.assign(new EventTarget(), {
    dataset: {} as Record<string, string>,
    hidden: false,
    textContent: "",
    title: "",
    setAttribute: vi.fn((name: string, value: string) =>
      attributes.set(name, value),
    ),
    getAttribute: (name: string) => attributes.get(name) ?? null,
    querySelector: vi.fn(),
    querySelectorAll: vi.fn(() => []),
    closest: vi.fn(),
  });
  return element as unknown as HTMLElement & {
    dataset: Record<string, string>;
    hidden: boolean;
    textContent: string;
    querySelector: ReturnType<typeof vi.fn>;
    querySelectorAll: ReturnType<typeof vi.fn>;
    closest: ReturnType<typeof vi.fn>;
  };
}

function setupIntro() {
  const root = makeElement();
  const speaker = makeElement();
  const line = makeElement();
  const dialogue = makeElement();
  const next = makeElement();
  const skip = makeElement();
  const shell = makeElement();
  const weddingAssets = [
    Object.assign(makeElement(), {
      src: "",
      dataset: { introSrc: "./assets/art/intro/wedding.webp" },
    }),
    Object.assign(makeElement(), {
      src: "",
      dataset: { introSrc: "./assets/art/intro/guest-rainbow.webp" },
    }),
    Object.assign(makeElement(), { src: "", dataset: {} }),
    Object.assign(makeElement(), {
      src: "",
      dataset: { introSrc: "./assets/missing.webp" },
    }),
  ];
  root.querySelectorAll.mockReturnValue(weddingAssets);
  root.querySelector.mockImplementation((selector: string) => {
    if (selector === "#intro-speaker") return speaker;
    if (selector === "#intro-line") return line;
    if (selector === ".intro-dialogue") return dialogue;
    if (selector === "#intro-next") return next;
    if (selector === "#intro-skip") return skip;
    return null;
  });
  root.closest.mockReturnValue(shell);
  const tracks: string[] = [];
  const onComplete = vi.fn();
  const intro = createPlatformerIntro(
    root,
    (track) => tracks.push(track),
    onComplete,
  );
  return {
    dialogue,
    intro,
    line,
    next,
    onComplete,
    root,
    shell,
    skip,
    speaker,
    tracks,
    weddingAssets,
  };
}

afterEach(() => vi.useRealTimers());

test("types each line, advances through the wedding and switches to ominous music", () => {
  vi.useFakeTimers();
  const view = setupIntro();

  expect(view.root.dataset.scene).toBe("meadow");
  expect(view.weddingAssets.map((asset) => asset.src)).toEqual([
    "",
    "",
    "",
    "",
  ]);
  expect(view.speaker.textContent).toBe("Ильсур");
  vi.advanceTimersByTime(90);
  expect(view.line.textContent).toHaveLength(3);

  view.next.dispatchEvent(new Event("click"));
  expect(view.line.textContent).toBe(
    "Смотри, наша тропинка уходит прямо за радугу!",
  );
  view.next.dispatchEvent(new Event("click"));
  expect(view.speaker.textContent).toBe("Петух-невеста");

  for (let beat = 1; beat < 6; beat += 1) {
    view.next.dispatchEvent(new Event("click"));
    view.next.dispatchEvent(new Event("click"));
  }

  expect(view.root.dataset.scene).toBe("threat");
  expect(view.speaker.textContent).toBe("Громослав");
  expect(view.dialogue.getAttribute("data-speaker")).toBe("villain");
  expect(view.tracks).toEqual(["lair"]);
  expect(view.weddingAssets[0]!.src).toContain(
    "/assets/art/intro/wedding.webp",
  );
  expect(view.weddingAssets[1]!.src).toContain(
    "/assets/art/intro/guest-rainbow.webp",
  );
  expect(view.weddingAssets.slice(2).map((asset) => asset.src)).toEqual([
    "",
    "",
  ]);
});

test("finishes a line from the typewriter timer", () => {
  vi.useFakeTimers();
  const view = setupIntro();
  const openingLine = "Смотри, наша тропинка уходит прямо за радугу!";

  vi.advanceTimersByTime(openingLine.length * 30);

  expect(view.line.textContent).toBe(openingLine);
  expect(view.next.textContent).toBe("Дальше →");
  expect(vi.getTimerCount()).toBe(0);
  view.next.dispatchEvent(new Event("click"));
  expect(view.speaker.textContent).toBe("Петух-невеста");
});

test("plays the lightning aftermath and starts the game after the last typed line", () => {
  vi.useFakeTimers();
  const view = setupIntro();

  for (let beat = 0; beat < 7; beat += 1) {
    view.next.dispatchEvent(new Event("click"));
    view.next.dispatchEvent(new Event("click"));
  }
  expect(view.root.dataset.scene).toBe("storm");
  expect(view.speaker.textContent).toBe("Ильсур");

  vi.advanceTimersByTime(
    "Любимый! Громослав похитил тебя… Я найду тебя!".length * 30,
  );
  expect(view.line.textContent).toContain("Я найду тебя");
  expect(view.next.textContent).toBe("В игру →");
  view.next.dispatchEvent(new Event("click"));
  expect(view.intro.isActive).toBe(false);
  expect(view.root.hidden).toBe(true);
  expect(view.shell.getAttribute("data-intro-active")).toBe("false");
  expect(view.onComplete).toHaveBeenCalledOnce();

  const finishByClick = setupIntro();
  for (let beat = 0; beat < 7; beat += 1) {
    finishByClick.next.dispatchEvent(new Event("click"));
    finishByClick.next.dispatchEvent(new Event("click"));
  }
  finishByClick.next.dispatchEvent(new Event("click"));
  expect(finishByClick.next.textContent).toBe("В игру →");
  finishByClick.next.dispatchEvent(new Event("click"));
  expect(finishByClick.onComplete).toHaveBeenCalledOnce();
});

test("the skip button stops typing and completes only once", () => {
  vi.useFakeTimers();
  const view = setupIntro();

  vi.advanceTimersByTime(60);
  view.skip.dispatchEvent(new Event("click"));
  view.skip.dispatchEvent(new Event("click"));
  view.next.dispatchEvent(new Event("click"));

  expect(view.intro.isActive).toBe(false);
  expect(view.root.hidden).toBe(true);
  expect(view.onComplete).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

test("fails clearly when the story controls are missing", () => {
  const root = makeElement();
  root.querySelector.mockReturnValue(null);

  expect(() => createPlatformerIntro(root, vi.fn(), vi.fn())).toThrow(
    "Не удалось подготовить вступительную историю",
  );
});
