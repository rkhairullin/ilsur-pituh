import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { FastifyInstance, FastifyRequest } from "fastify";

export const previewPath = "/preview/game/";
const defaultHash =
  "7bd992e8b06a26a84efcb95acec1a6ea65a49ff9235c78561d343ad9e65a46ab";
export function registerPreview(
  app: FastifyInstance,
  loggedIn: (request: FastifyRequest) => boolean,
  secure: boolean,
) {
  const expected = process.env.ANTISTRESS_PREVIEW_SHA256 ?? defaultHash;
  const valid = (key: string) =>
    /^[a-f0-9]{64}$/.test(key) &&
    createHash("sha256").update(key).digest("hex") === expected;
  app.get("/preview/", async (_, reply) =>
    reply.header("Cache-Control", "no-store").type("text/html")
      .send(`<!doctype html><html lang="ru"><meta charset="utf-8"><title>Предпросмотр</title>
<form method="post" action="/preview/"><input type="hidden" name="key"></form>
<script>
const form = document.forms[0];
form.elements.key.value = location.hash.slice(1);
history.replaceState(null, "", location.pathname);
form.submit();
</script></html>`),
  );
  app.post("/preview/", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const key =
      request.body instanceof URLSearchParams ? request.body.get("key") : null;
    if (!key || !valid(key)) return reply.callNotFound();
    return reply
      .header(
        "Set-Cookie",
        "preview=" +
          key +
          "; Path=/preview/game/; Max-Age=3600; HttpOnly; SameSite=Strict" +
          (secure ? "; Secure" : ""),
      )
      .redirect(previewPath, 303);
  });
  app.get(previewPath, async (request, reply) => {
    reply.header("Cache-Control", "no-store").header("X-Robots-Tag", "noindex");
    const key = request.headers.cookie?.match(
      /(?:^|;\s*)preview=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (!key || !valid(key)) return reply.callNotFound();
    if (!loggedIn(request))
      return reply.redirect(
        "/login?returnTo=" + encodeURIComponent(previewPath),
      );
    return reply
      .type("text/html")
      .send(
        await readFile(
          new URL("../client/games/antistress/index.html", import.meta.url),
          "utf8",
        ),
      );
  });
}
