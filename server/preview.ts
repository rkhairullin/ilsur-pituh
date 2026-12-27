import { readFile } from "node:fs/promises";
import type { FastifyInstance, FastifyRequest } from "fastify";

export const previewPath = "/preview/game/";
export function registerPreview(
  app: FastifyInstance,
  playerId: (request: FastifyRequest) => number | undefined,
) {
  // An explicit empty fragment prevents browsers from carrying an old key forward.
  app.get("/preview/", async (_, reply) =>
    reply.header("Cache-Control", "no-store").redirect(previewPath + "#"),
  );
  app.get(previewPath, async (request, reply) => {
    reply.header("Cache-Control", "no-store").header("X-Robots-Tag", "noindex");
    const player = playerId(request);
    if (!player)
      return reply.redirect(
        "/login?returnTo=" + encodeURIComponent(previewPath),
      );
    return reply
      .type("text/html")
      .send(
        (
          await readFile(
            new URL("../client/games/antistress/index.html", import.meta.url),
            "utf8",
          )
        ).replace("__PLAYER_ID__", String(player)),
      );
  });
}
