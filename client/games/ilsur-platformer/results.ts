export type CampaignResult = {
  score: number;
  caught: number;
  elapsedMs: number;
  encoreLevel: number;
};

export const EMPTY_CAMPAIGN_RESULT: CampaignResult = {
  score: 0,
  caught: 0,
  elapsedMs: 0,
  encoreLevel: 0,
};

export function addCampaignResults(
  total: CampaignResult,
  run: CampaignResult,
): CampaignResult {
  return {
    score: total.score + run.score,
    caught: total.caught + run.caught,
    elapsedMs: total.elapsedMs + run.elapsedMs,
    encoreLevel: Math.max(total.encoreLevel, run.encoreLevel),
  };
}

type SendRound = (key: string, result: object) => Promise<boolean>;

function createRoundKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createCampaignResultSaver(
  send: SendRound,
  makeKey = createRoundKey,
  encoreLevel = 0,
) {
  let key = makeKey();
  let started = send(key, { encoreLevel });

  return {
    async save(result: CampaignResult) {
      const currentKey = key;
      const registered =
        (await started) || (await send(currentKey, { encoreLevel }));
      return registered && send(currentKey, result);
    },
    continue(nextEncoreLevel: number) {
      encoreLevel = nextEncoreLevel;
      started = send(key, { encoreLevel });
    },
    startNew(nextEncoreLevel: number) {
      key = makeKey();
      encoreLevel = nextEncoreLevel;
      started = send(key, { encoreLevel });
    },
  };
}

export async function sendCampaignRound(key: string, body: object) {
  try {
    const response = await fetch(`/api/games/ilsur-platformer/rounds/${key}`, {
      method: "POST",
      keepalive: true,
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return response.ok;
  } catch {
    return false;
  }
}
