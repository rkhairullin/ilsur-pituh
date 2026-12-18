import { afterEach, expect, test, vi } from "vitest";
import {
  PLATFORMER_SOUND_CUES,
  PlatformerSound,
} from "../../client/games/ilsur-platformer/sound.js";

function setup(
  options: {
    stored?: string | null;
    state?: AudioContextState;
    rejectResume?: boolean;
    factoryThrows?: boolean;
    deferResume?: boolean;
    staySuspended?: boolean;
  } = {},
) {
  const attributes = new Map<string, string>();
  const button = Object.assign(new EventTarget(), {
    dataset: {} as DOMStringMap,
    title: "",
    setAttribute: vi.fn((key: string, value: string) =>
      attributes.set(key, value),
    ),
  }) as unknown as HTMLButtonElement;
  const tones: Array<{
    frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
    type: OscillatorType;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
    onended: (() => void) | null;
  }> = [];
  const gains: Array<{
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
  }> = [];
  let audio: AudioContext;
  const storage = {
    getItem: vi.fn(() => options.stored ?? null),
    setItem: vi.fn(),
  };
  const createContext = vi.fn(() => {
    if (options.factoryThrows) throw new Error("unavailable");
    const context = {
      state: options.state ?? "running",
      currentTime: 2,
      destination: {},
      createOscillator: vi.fn(() => {
        const oscillator = {
          frequency: { setValueAtTime: vi.fn() },
          type: "square" as OscillatorType,
          start: vi.fn(),
          stop: vi.fn(),
          connect: vi.fn(),
          onended: null as (() => void) | null,
        };
        tones.push(oscillator);
        return oscillator;
      }),
      createGain: vi.fn(() => {
        const gain = {
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
        gains.push(gain);
        return gain;
      }),
      resume: vi.fn(() => {
        if (options.rejectResume) return Promise.reject(new Error("blocked"));
        const setRunning = () => {
          if (!options.staySuspended)
            (context as unknown as { state: AudioContextState }).state =
              "running";
        };
        if (options.deferResume) return Promise.resolve().then(setRunning);
        setRunning();
        return Promise.resolve();
      }),
    } as unknown as AudioContext;
    audio = context;
    return context;
  });
  const sound = new PlatformerSound(button, createContext, storage);
  return {
    attributes,
    button,
    createContext,
    gains,
    sound,
    storage,
    tones,
    context: () => audio,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("reads the shared sound setting and updates the accessible control", () => {
  const muted = setup({ stored: "off" });
  expect(muted.sound.isEnabled).toBe(false);
  expect(muted.attributes.get("aria-pressed")).toBe("false");
  expect(muted.attributes.get("aria-label")).toBe("Включить звук");
  expect(muted.button.dataset.muted).toBe("true");
  muted.sound.activate();
  muted.sound.play("jump");
  muted.button.dispatchEvent(new Event("click"));
  expect(muted.sound.isEnabled).toBe(true);
  expect(muted.storage.setItem).toHaveBeenLastCalledWith(
    "ilsur-arcade-sound",
    "on",
  );
  expect(muted.createContext).toHaveBeenCalledOnce();
});

test("synthesizes every distinct chiptune effect and silences on demand", () => {
  const setupResult = setup();
  setupResult.sound.activate();
  const context = setupResult.context();
  for (const cue of PLATFORMER_SOUND_CUES) setupResult.sound.play(cue);
  expect(setupResult.tones.length).toBeGreaterThan(
    PLATFORMER_SOUND_CUES.length,
  );
  expect(setupResult.tones[0]!.type).toBe("square");
  expect(setupResult.gains[1]!.gain.linearRampToValueAtTime).toHaveBeenCalled();
  expect(setupResult.gains[0]!.connect).toHaveBeenCalledWith(
    context.destination,
  );
  setupResult.button.dispatchEvent(new Event("click"));
  expect(setupResult.gains[0]!.gain.setValueAtTime).toHaveBeenLastCalledWith(
    0,
    context.currentTime,
  );
  const beforeMutedPlay = setupResult.tones.length;
  setupResult.sound.play("coin");
  expect(setupResult.tones).toHaveLength(beforeMutedPlay);
  setupResult.button.dispatchEvent(new Event("click"));
  expect(setupResult.gains[0]!.gain.setValueAtTime).toHaveBeenLastCalledWith(
    1,
    context.currentTime,
  );
  setupResult.sound.play("coin");
  expect(setupResult.tones.length).toBeGreaterThan(beforeMutedPlay);
});

test("plays the score countdown as a descending cascade of coin tones", () => {
  const setupResult = setup();
  setupResult.sound.activate();
  const firstTone = setupResult.tones.length;

  setupResult.sound.play("time-score");

  const frequencies = setupResult.tones
    .slice(firstTone)
    .map((tone) => tone.frequency.setValueAtTime.mock.calls[0]![0]);
  expect(frequencies).toHaveLength(6);
  expect(
    frequencies.every(
      (frequency, index) => index === 0 || frequency < frequencies[index - 1]!,
    ),
  ).toBe(true);
});

test("plays a long descending minor melody when the game is over", () => {
  const setupResult = setup();
  setupResult.sound.activate();
  const firstTone = setupResult.tones.length;

  setupResult.sound.play("game-over");

  const melody = setupResult.tones.slice(firstTone);
  const frequencies = melody.map(
    (tone) => tone.frequency.setValueAtTime.mock.calls[0]![0],
  );
  expect(frequencies).toHaveLength(8);
  expect(
    frequencies.every(
      (frequency, index) => index === 0 || frequency < frequencies[index - 1]!,
    ),
  ).toBe(true);
  expect(melody.every((tone) => tone.type === "triangle")).toBe(true);
});

test("queues cues until the browser resumes audio after an input gesture", async () => {
  const pending = setup({ state: "suspended", deferResume: true });
  pending.sound.play("jump");
  pending.sound.activate();
  expect(pending.tones).toHaveLength(0);
  await Promise.resolve();
  await Promise.resolve();
  expect(pending.context().resume).toHaveBeenCalledOnce();
  expect(pending.tones).toHaveLength(2);
});

test("caps queued cues and skips playback if audio is still suspended", async () => {
  const capped = setup({ state: "suspended", deferResume: true });
  for (let index = 0; index < 9; index += 1) capped.sound.play("jump");
  await Promise.resolve();
  await Promise.resolve();
  expect(capped.tones).toHaveLength(16);

  const stillSuspended = setup({ state: "suspended", staySuspended: true });
  stillSuspended.sound.play("jump");
  await Promise.resolve();
  expect(stillSuspended.tones).toHaveLength(0);
});

test("drops queued cues when playback is rejected and tolerates unavailable audio", async () => {
  const rejected = setup({ state: "suspended", rejectResume: true });
  rejected.sound.play("jump");
  await Promise.resolve();
  await Promise.resolve();
  expect(rejected.context().resume).toHaveBeenCalledOnce();
  expect(rejected.tones).toHaveLength(0);

  const unavailable = setup({ factoryThrows: true });
  expect(() => unavailable.sound.activate()).not.toThrow();
  expect(() => unavailable.sound.play("jump")).not.toThrow();
  expect(unavailable.createContext).toHaveBeenCalledOnce();

  const mutedWhileSuspended = setup({ state: "suspended" });
  mutedWhileSuspended.sound.play("jump");
  mutedWhileSuspended.button.dispatchEvent(new Event("click"));
  await Promise.resolve();
  expect(mutedWhileSuspended.tones).toHaveLength(0);
});

test("handles blocked storage, browser defaults, and stopping active sounds", () => {
  const blockedStorage = {
    getItem: vi.fn(() => {
      throw new Error("blocked");
    }),
    setItem: vi.fn(() => {
      throw new Error("blocked");
    }),
  };
  const blockedButton = setup().button;
  const blocked = new PlatformerSound(
    blockedButton,
    () => {
      throw new Error("unavailable");
    },
    blockedStorage,
  );
  expect(blocked.isEnabled).toBe(true);
  blockedButton.dispatchEvent(new Event("click"));
  blocked.activate();
  blocked.play("flag");
  expect(() => blocked.stop()).not.toThrow();

  const active = setup();
  active.sound.activate();
  active.sound.play("victory");
  expect(active.tones[1]!.stop).toHaveBeenCalledOnce();
  active.tones[1]!.onended?.();
  expect(active.tones[1]!.stop).toHaveBeenCalledOnce();
  active.tones[0]!.stop.mockImplementationOnce(() => {
    throw new Error("already ended");
  });
  expect(() => active.sound.stop()).not.toThrow();
  expect(active.tones[1]!.stop).toHaveBeenCalledOnce();

  vi.stubGlobal("localStorage", undefined);
  const browserDefaults = setup().button;
  const browserAudio = setup();
  browserAudio.createContext();
  vi.stubGlobal("AudioContext", function AudioContextStub() {
    return browserAudio.context();
  });
  const defaults = new PlatformerSound(browserDefaults);
  expect(defaults.isEnabled).toBe(true);
  defaults.activate();
  expect(browserAudio.tones).toHaveLength(0);

  const globalStorage = {
    getItem: vi.fn(() => "off"),
    setItem: vi.fn(),
  };
  vi.stubGlobal("localStorage", globalStorage);
  const storageButton = setup().button;
  const defaultStorage = new PlatformerSound(storageButton);
  expect(defaultStorage.isEnabled).toBe(false);
  storageButton.dispatchEvent(new Event("click"));
  expect(globalStorage.setItem).toHaveBeenCalledWith(
    "ilsur-arcade-sound",
    "on",
  );

  const uninitialized = new PlatformerSound(setup().button, () => {
    throw new Error("not initialized");
  });
  expect(() =>
    (uninitialized as unknown as { schedule: (cue: "jump") => void }).schedule(
      "jump",
    ),
  ).not.toThrow();
});

test("a touch release can unlock effects while an earlier resume is pending", async () => {
  const p = setup({ state: "suspended", staySuspended: true });
  p.sound.play("jump");
  vi.mocked(p.context().resume).mockImplementationOnce(async () => {
    Object.assign(p.context(), { state: "running" });
  });
  p.sound.activate(true);
  await Promise.resolve();
  expect(p.tones).toHaveLength(2);
});
