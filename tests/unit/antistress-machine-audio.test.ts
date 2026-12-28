import { afterEach, expect, test, vi } from "vitest";
import { MachineAudio } from "../../client/games/antistress/machine-audio.js";

afterEach(() => vi.unstubAllGlobals());
function setup() {
  const make = () => ({
    connect: (node: AudioNode) => node,
    playbackRate: { value: 1 },
    start: vi.fn(),
    stop: vi.fn(),
    loop: false,
    buffer: null,
  });
  const nodes: ReturnType<typeof make>[] = [];
  const ctx = {
    currentTime: 7,
    createGain: () => ({
      gain: { value: 0, setTargetAtTime: vi.fn() },
      connect: vi.fn(),
    }),
    createBufferSource: () => {
      const node = make();
      nodes.push(node);
      return node;
    },
    decodeAudioData: vi.fn(async () => ({ duration: 4 })),
  };
  const fetch = vi.fn(async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(1),
  }));
  vi.stubGlobal("fetch", fetch);
  return {
    nodes,
    fx: new MachineAudio(ctx as unknown as AudioContext),
    output: {} as AudioNode,
    controller: new AbortController(),
    fetch,
    ctx,
  };
}
test("a late sound joins the right phase, changes speed and stops on reset", async () => {
  const { fx, nodes, output, controller } = setup();
  const bath = { id: "mudBath", start: 100, end: 4100 };
  fx.sync(bath, 100, output, 1);
  expect(nodes).toHaveLength(0);
  await fx.load(controller.signal);
  fx.sync(bath, 9600, output, 1);
  expect(nodes[0]!.loop).toBe(true);
  expect(nodes[0]!.start).toHaveBeenCalledWith(0, 1.5);
  fx.sync(bath, 9700, output, 1);
  fx.sync(bath, 9800, output, 0.5);
  expect(nodes).toHaveLength(1);
  expect(nodes[0]!.playbackRate.value).toBe(0.5);
  fx.impact("splash", output, 0.5);
  fx.impact("glass", output, 1);
  expect(nodes.slice(1).every((n) => !n.loop)).toBe(true);
  fx.sync(undefined, 9900, output, 1);
  expect(nodes[0]!.stop).toHaveBeenCalledWith(7.035);
  fx.stop();
  expect(nodes[0]!.stop).toHaveBeenCalledOnce();
  const wash = { ...bath, id: "washer" };
  fx.sync(wash, 4100, output, 1);
  expect(nodes).toHaveLength(3);
  fx.sync(wash, 1100, output, 1);
  expect(nodes[3]!.start).toHaveBeenCalledWith(0, 1);
  fx.sync({ ...wash }, 1200, output, 1);
  expect(nodes[3]!.stop).toHaveBeenCalledOnce();
});
test("missing or undecodable assets do not prevent other sounds from loading", async () => {
  const { fx, fetch, ctx, controller } = setup();
  fetch
    .mockResolvedValueOnce({ ok: false, arrayBuffer: vi.fn() })
    .mockRejectedValueOnce(Error());
  ctx.decodeAudioData.mockRejectedValueOnce(Error());
  await fx.load(controller.signal);
  expect(ctx.decodeAudioData).toHaveBeenCalledTimes(7);
});
test("aborted scene drops late results", async () => {
  const { fx, nodes, output, controller } = setup();
  const loading = fx.load(controller.signal);
  controller.abort();
  await loading;
  fx.impact("glass", output, 1);
  expect(nodes).toHaveLength(0);
});
