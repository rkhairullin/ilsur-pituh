import { expect, test, vi } from "vitest";
import {
  addCampaignResults,
  createCampaignResultSaver,
  sendCampaignRound,
} from "../../client/games/ilsur-platformer/results.js";

const result = {
  score: 1500,
  caught: 4,
  elapsedMs: 73_000,
  encoreLevel: 0,
};

test("retries registration and saving with the same campaign key", async () => {
  const send = vi
    .fn<(key: string, body: object) => Promise<boolean>>()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const saver = createCampaignResultSaver(send, () => "first-key");

  expect(await saver.save(result)).toBe(false);
  expect(await saver.save(result)).toBe(true);
  expect(send.mock.calls).toEqual([
    ["first-key", { encoreLevel: 0 }],
    ["first-key", result],
    ["first-key", result],
  ]);
});

test("retries a failed round registration before saving its result", async () => {
  const send = vi
    .fn<(key: string, body: object) => Promise<boolean>>()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true);
  const saver = createCampaignResultSaver(send, () => "retry-key");

  expect(await saver.save(result)).toBe(true);
  expect(send.mock.calls).toEqual([
    ["retry-key", { encoreLevel: 0 }],
    ["retry-key", { encoreLevel: 0 }],
    ["retry-key", result],
  ]);
});

test("continues an encore on the same idempotency key", async () => {
  const send = vi.fn<(key: string, body: object) => Promise<boolean>>(
    async () => true,
  );
  const saver = createCampaignResultSaver(send, () => "series-key");

  expect(await saver.save(result)).toBe(true);
  saver.continue(1);
  expect(await saver.save({ ...result, score: 2400, encoreLevel: 1 })).toBe(
    true,
  );
  expect(send.mock.calls.map(([key]) => key)).toEqual([
    "series-key",
    "series-key",
    "series-key",
    "series-key",
  ]);
  expect(send.mock.calls[2]?.[1]).toEqual({ encoreLevel: 1 });
});

test("starts a new key after a regular game over", async () => {
  const send = vi.fn<(key: string, body: object) => Promise<boolean>>(
    async () => true,
  );
  const keys = ["first-key", "second-key"];
  const saver = createCampaignResultSaver(send, () => keys.shift()!);

  expect(await saver.save(result)).toBe(true);
  saver.startNew(0);
  expect(await saver.save(result)).toBe(true);
  expect(send.mock.calls.map(([key]) => key)).toEqual([
    "first-key",
    "first-key",
    "second-key",
    "second-key",
  ]);
});

test("sums result metrics and remembers the deepest encore level", () => {
  expect(
    addCampaignResults(
      { score: 2000, caught: 8, elapsedMs: 120_000, encoreLevel: 0 },
      { score: 550, caught: 3, elapsedMs: 30_000, encoreLevel: 2 },
    ),
  ).toEqual({
    score: 2550,
    caught: 11,
    elapsedMs: 150_000,
    encoreLevel: 2,
  });
});

test("turns a failed or rejected network request into a retryable result", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({ ok: false })
    .mockRejectedValueOnce(new Error("offline"));
  vi.stubGlobal("fetch", fetch);
  expect(await sendCampaignRound("valid-key", {})).toBe(false);
  expect(await sendCampaignRound("valid-key", {})).toBe(false);
  vi.unstubAllGlobals();
});
