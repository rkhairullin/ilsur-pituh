import { afterEach, expect, test, vi } from "vitest";
import { EffectsAudio, sounds } from "../../client/games/antistress/sounds.js";
afterEach(() => vi.unstubAllGlobals());
function setup() {
  const controller = new AbortController();
  const start = vi.fn(),
    stop = vi.fn();
  const output = {} as AudioNode;
  const source = {
    connect: () => ({ connect: vi.fn() }),
    start,
    stop,
    playbackRate: { value: 1 },
    onended: () => {},
  };
  const audio = {
    decodeAudioData: async () => ({}),
    createBufferSource: () => source,
    createGain: () => ({ gain: { setTargetAtTime: vi.fn() } }),
  };
  const request = vi.fn(async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(1),
  }));
  vi.stubGlobal("fetch", request);
  return {
    fx: new EffectsAudio(audio as unknown as AudioContext, controller.signal),
    controller,
    output,
    source,
    request,
  };
}
test("continuous effects have independent loop assets", () => {
  const ids =
    "storm vortex pee shower spa ice bolt disco party mic gravity grenade love dream pole wand prism bananas".split(
      " ",
    );
  for (const id of ids) expect(sounds[id + "-loop"], id).toContain(".wav");
});
test("pending shots coalesce, decoded shots repeat and ended voices are released", async () => {
  const { fx, source, output, request } = setup();
  fx.prepare("grenade");
  expect(request).toHaveBeenCalledTimes(3);
  await Promise.all([fx.play("blast", output), fx.play("blast", output)]);
  expect(source.start).toHaveBeenCalledOnce();
  source.onended();
  await fx.play("blast", output);
  expect(source.start).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenCalledTimes(3);
  source.onended();
  fx.stop();
  expect(source.stop).not.toHaveBeenCalled();
});
test("mute, release and abort cancel late starts", async () => {
  const { fx, controller, source, output } = setup();
  const pending = fx.play("egg", output);
  fx.stop();
  await pending;
  fx.sync(["storm"], output, 1);
  fx.sync([], output, 1);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const last = fx.play("ice", output);
  controller.abort();
  await last;
  expect(source.start).not.toHaveBeenCalled();
});
test("a missing file doesn't silence other tools and can be loaded again", async () => {
  const { fx, source, output, request } = setup();
  request.mockResolvedValueOnce({ ok: false, arrayBuffer: vi.fn() });
  await fx.play("ice", output);
  expect(source.start).not.toHaveBeenCalled();
  await fx.play("hand", output);
  await fx.play("ice", output);
  expect(source.start).toHaveBeenCalledTimes(2);
});

test("preload limits concurrency, prioritizes selection and shares downloads", async () => {
  const { fx, request } = setup();
  const loaded = fx.preload();
  expect(request).toHaveBeenCalledTimes(6);
  fx.prepare("storm");
  expect(request).toHaveBeenCalledTimes(8);
  await loaded;
  expect(request).toHaveBeenCalledTimes(Object.keys(sounds).length);
  fx.prepare("storm");
  expect(request).toHaveBeenCalledTimes(Object.keys(sounds).length);
});
test("aborting a scene cancels the remaining queue", async () => {
  const { fx, controller, request } = setup();
  const loaded = fx.preload();
  controller.abort();
  await loaded;
  expect(request).toHaveBeenCalledTimes(6);
});
test.each([
  ["alien", 0.82],
  ["clown", 1.16],
  ["party", 1],
  ["mic", 1],
  ["pole", 1],
] as const)("%s sustains one voice through slow motion", async (id, pitch) => {
  const { fx, source, output } = setup();
  fx.sync([id], output, 1);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(source.playbackRate.value).toBe(pitch);
  fx.sync([id], output, 0.5);
  expect(source.playbackRate.value).toBe(pitch * 0.5);
  expect(source.start).toHaveBeenCalledTimes(1);
  fx.sync([], output, 1);
  expect(source.stop).toHaveBeenCalledOnce();
});
