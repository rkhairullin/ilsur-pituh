import { afterEach, expect, test, vi } from "vitest";
import {
  PLATFORMER_TRACKS,
  PlatformerMusic,
  platformerTrackForLevel,
} from "../../client/games/ilsur-platformer/music.js";

function setup(
  options: {
    stored?: string | null;
    storage?: {
      getItem: (key: string) => string | null;
      setItem: (key: string, value: string) => void;
    };
    state?: AudioContextState;
    resumeReject?: boolean;
    resumeKeepsSuspended?: boolean;
    factoryThrows?: boolean;
  } = {},
) {
  const attrs = new Map<string, string>();
  const button = Object.assign(new EventTarget(), {
    dataset: {} as DOMStringMap,
    title: "",
    setAttribute: vi.fn((name: string, value: string) =>
      attrs.set(name, value),
    ),
    getAttribute: (name: string) => attrs.get(name) ?? null,
  }) as unknown as HTMLButtonElement;
  const oscillators: Array<{
    type: OscillatorType;
    frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: (() => void) | null;
  }> = [];
  const gainNodes: Array<{
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
  }> = [];
  let context: AudioContext;
  const createContext = vi.fn(() => {
    if (options.factoryThrows) throw new Error("audio unavailable");
    const audio = {
      state: options.state ?? "suspended",
      currentTime: 2,
      destination: {},
      createOscillator: vi.fn(() => {
        const oscillator = {
          type: "square" as OscillatorType,
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(() => gain),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null as (() => void) | null,
        };
        oscillators.push(oscillator);
        return oscillator;
      }),
      createGain: vi.fn(() => {
        const gain = {
          gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
        gainNodes.push(gain);
        return gain;
      }),
      resume: vi.fn(() => {
        if (options.resumeReject) return Promise.reject(new Error("blocked"));
        if (!options.resumeKeepsSuspended)
          (context as unknown as { state: AudioContextState }).state =
            "running";
        return Promise.resolve();
      }),
    } as unknown as AudioContext;
    context = audio;
    return audio;
  });
  const gain = { connect: vi.fn() };
  const storage = options.storage ?? {
    getItem: vi.fn(() => options.stored ?? null),
    setItem: vi.fn(),
  };
  const music = new PlatformerMusic(button, createContext, storage);
  return {
    attrs,
    button,
    context: () => context,
    createContext,
    gainNodes,
    music,
    oscillators,
    storage,
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("defines a distinct background and boss theme for all six levels", () => {
  const expected = ["meadow", "dungeon", "water", "mountains", "sky", "lair"];
  for (const [index, id] of expected.entries()) {
    expect(platformerTrackForLevel(index, false)).toBe(id);
    expect(platformerTrackForLevel(index, true)).toBe(`boss-${id}`);
  }
  expect(platformerTrackForLevel(-1, false)).toBe("meadow");
  expect(platformerTrackForLevel(99, true)).toBe("boss-lair");
  expect(platformerTrackForLevel(Number.NaN, false)).toBe("meadow");
  expect(PLATFORMER_TRACKS).toHaveLength(12);
  expect(new Set(PLATFORMER_TRACKS.map(({ id }) => id)).size).toBe(12);
  for (const track of PLATFORMER_TRACKS) {
    expect(track.phraseA).toHaveLength(32);
    expect(track.phraseB).toHaveLength(32);
    expect(new Set(track.chords).size).toBeGreaterThan(3);
    expect(
      new Set([...track.phraseA, ...track.phraseB].filter(Number.isFinite))
        .size,
    ).toBeGreaterThan(6);
  }
});

test("reads the shared music preference and updates its accessible toggle", () => {
  const off = setup({ stored: "off" });
  expect(off.music.isEnabled).toBe(false);
  expect(off.attrs.get("aria-pressed")).toBe("false");
  expect(off.attrs.get("aria-label")).toBe("Включить музыку");
  expect(off.button.title).toBe("Включить музыку");
  expect(off.button.dataset.muted).toBe("true");

  off.button.dispatchEvent(new Event("click"));
  expect(off.music.isEnabled).toBe(true);
  expect(off.storage.setItem).toHaveBeenLastCalledWith(
    "ilsur-arcade-music",
    "on",
  );
  expect(off.createContext).toHaveBeenCalledOnce();

  off.button.dispatchEvent(new Event("click"));
  expect(off.music.isEnabled).toBe(false);
  expect(off.storage.setItem).toHaveBeenLastCalledWith(
    "ilsur-arcade-music",
    "off",
  );
});

test("uses browser defaults when local storage is unavailable", async () => {
  vi.stubGlobal("localStorage", undefined);
  const { button, createContext } = setup();
  const audioConstructor = vi.fn(function AudioContextStub() {
    return createContext();
  });
  vi.stubGlobal("AudioContext", audioConstructor);
  const music = new PlatformerMusic(button);
  expect(music.isEnabled).toBe(true);
  music.startMusic();
  await Promise.resolve();
  expect(audioConstructor).toHaveBeenCalled();
});

test("uses the browser storage and AudioContext defaults when available", async () => {
  const { button, createContext } = setup();
  const storage = { getItem: vi.fn(() => null), setItem: vi.fn() };
  const audioConstructor = vi.fn(function AudioContextStub() {
    return createContext();
  });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("AudioContext", audioConstructor);
  const music = new PlatformerMusic(button);

  music.activate();
  await Promise.resolve();
  music.activate();

  expect(audioConstructor).toHaveBeenCalled();
});

test("synthesizes, switches, pauses, resumes, and stops square-wave music", async () => {
  vi.useFakeTimers();
  const { button, context, music, oscillators, gainNodes } = setup();
  music.startMusic();
  await Promise.resolve();
  expect(context().resume).toHaveBeenCalledOnce();
  const firstLoopCount = oscillators.length;
  expect(firstLoopCount).toBeGreaterThan(200);
  expect(oscillators[0]!.type).toBe("square");
  expect(oscillators[1]!.type).toBe("triangle");
  expect(gainNodes[0]!.gain.linearRampToValueAtTime).toHaveBeenCalled();

  music.setTrack("boss-meadow");
  expect(music.currentTrackId).toBe("boss-meadow");
  expect(oscillators[0]!.stop).toHaveBeenCalled();
  const bossLoopCount = oscillators.length;
  expect(bossLoopCount).toBeGreaterThan(firstLoopCount);
  music.setTrack("boss-meadow");
  expect(oscillators).toHaveLength(bossLoopCount);

  music.pauseMusic();
  expect(oscillators[firstLoopCount]!.stop).toHaveBeenCalled();
  music.resumeMusic();
  const resumedLoopCount = oscillators.length;
  expect(resumedLoopCount).toBeGreaterThan(bossLoopCount);
  music.stopMusic();
  expect(oscillators[bossLoopCount]!.stop).toHaveBeenCalled();

  button.dispatchEvent(new Event("click"));
  expect(music.isEnabled).toBe(false);
  vi.runOnlyPendingTimers();
});

test("handles storage and browser audio failures without interrupting the game", async () => {
  const throwingStorage = {
    getItem: vi.fn(() => {
      throw new Error("blocked");
    }),
    setItem: vi.fn(() => {
      throw new Error("blocked");
    }),
  };
  const unavailable = setup({ storage: throwingStorage, factoryThrows: true });
  expect(unavailable.music.isEnabled).toBe(true);
  expect(() => unavailable.music.startMusic()).not.toThrow();
  unavailable.button.dispatchEvent(new Event("click"));
  expect(() =>
    unavailable.button.dispatchEvent(new Event("click")),
  ).not.toThrow();

  const rejected = setup({ resumeReject: true });
  rejected.music.startMusic();
  await Promise.resolve();
  await Promise.resolve();
  expect(rejected.context().resume).toHaveBeenCalledOnce();
  expect(rejected.oscillators).toHaveLength(0);

  const muted = setup({ stored: "off" });
  muted.music.activate();
  expect(muted.createContext).not.toHaveBeenCalled();

  const inactive = setup();
  inactive.music.resumeMusic();
  expect(inactive.createContext).not.toHaveBeenCalled();

  const pending = setup({ resumeKeepsSuspended: true });
  pending.music.startMusic();
  await Promise.resolve();
  expect(pending.oscillators).toHaveLength(0);
});

test("repeats each chiptune phrase until playback is paused", async () => {
  vi.useFakeTimers();
  const { music, oscillators } = setup();
  music.startMusic();
  await Promise.resolve();
  const firstLoopCount = oscillators.length;
  expect(firstLoopCount).toBeGreaterThan(200);
  vi.advanceTimersByTime(4200);
  expect(oscillators).toHaveLength(firstLoopCount);
  vi.advanceTimersByTime(30_000);
  expect(oscillators).toHaveLength(firstLoopCount * 2);
  music.pauseMusic();
  vi.runOnlyPendingTimers();
  expect(oscillators).toHaveLength(firstLoopCount * 2);
});

test("cancels ended notes safely when a new theme replaces the current one", async () => {
  vi.useFakeTimers();
  const { music, oscillators } = setup();
  music.startMusic();
  await Promise.resolve();
  oscillators[0]!.onended?.();
  oscillators[1]!.stop.mockImplementationOnce(() => {
    throw new Error("already ended");
  });
  expect(() => music.setTrack("dungeon")).not.toThrow();
  expect(music.currentTrackId).toBe("dungeon");
  music.stopMusic();
});

test("a delayed autoplay response cannot restart music unlocked by touch", async () => {
  vi.useFakeTimers();
  const { music, oscillators } = setup();
  music.startMusic();
  music.activate();
  const notes = oscillators.length;
  expect(notes).toBeGreaterThan(0);
  await Promise.resolve();
  expect(oscillators).toHaveLength(notes);
  music.stopMusic();
});
