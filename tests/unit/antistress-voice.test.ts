import { afterEach, expect, test, vi } from "vitest";
import { RoosterVoice } from "../../client/games/antistress/voice.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("crow only on eligible hits, with a longer lower call for combos and a shared cooldown", async () => {
  const voice = new RoosterVoice();
  const output = {} as AudioNode;
  const gain = {
    connect: vi.fn(),
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
  };
  const source = {
    playbackRate: { value: 0 },
    start: vi.fn(),
    stop: vi.fn(),
    connect: () => gain,
  };
  const ctx = {
    currentTime: 0,
    createBufferSource: () => source,
    createGain: () => gain,
    decodeAudioData: async () => ({}),
  };
  const audio = ctx as unknown as AudioContext;
  const request = vi
    .fn()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(1),
    });
  vi.stubGlobal("fetch", request);
  const signal = new AbortController().signal;
  const roll = vi.spyOn(Math, "random").mockReturnValue(0.2);
  await voice.load(audio, signal);
  voice.hit(audio, output, 3);
  expect(roll).not.toHaveBeenCalled();
  await voice.load(audio, signal);
  await voice.load(audio, signal);
  await voice.load(audio, signal);
  expect(request).toHaveBeenCalledTimes(3);
  voice.hit(audio, output, 2);
  expect(source.start).not.toHaveBeenCalled();
  voice.hit(audio, output, 3);
  expect(gain.connect).toHaveBeenCalledWith(output);
  expect(source.playbackRate.value).toBeLessThan(1);
  expect(source.start).toHaveBeenCalledWith(0.1);
  expect(source.stop.mock.calls[0]![0]).toBeCloseTo(1.45);
  roll.mockReturnValue(0);
  ctx.currentTime = 6.59;
  voice.hit(audio, output, 10);
  expect(source.start).toHaveBeenCalledTimes(1);
  ctx.currentTime = 6.6;
  voice.hit(audio, output, 1);
  expect(source.start).toHaveBeenCalledTimes(2);
  expect(source.playbackRate.value).toBeGreaterThan(1);
  expect(source.stop.mock.calls[1]![0]).toBeCloseTo(7.5);
});
