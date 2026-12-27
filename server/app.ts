import { statSync } from "node:fs";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { fileURLToPath } from "node:url";

import { registerLogin, type LoginOptions } from "./login.js";

export function createApp(options: LoginOptions) {
  const app = Fastify({ logger: true });
  app.get("/api/health", async () => ({ status: "ok" }));
  app.register(fastifyStatic, {
    root: fileURLToPath(new URL("../client/", import.meta.url)),
    index: false,
    preCompressed: true,
    setHeaders(reply, path) {
      // Three.js counts decoded bytes, while Content-Length covers the gzip stream.
      if (path.endsWith(".glb.gz"))
        reply.header("X-File-Size", statSync(path.slice(0, -3)).size);
      if (
        /[/\\]assets[/\\]/.test(path) &&
        /-[\w-]{8}\.(js|glb)(\.gz)?$/.test(path)
      )
        reply.header("Cache-Control", "public, max-age=31536000, immutable");
    },
    allowedPath: (path) => !path.endsWith(".html"),
  });
  registerLogin(app, options);
  return app;
}
