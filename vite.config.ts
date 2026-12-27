import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { defineConfig } from "vite";

export default defineConfig({
  root: "client",
  plugins: [
    {
      name: "compress-large-assets",
      apply: "build",
      async writeBundle({ dir }, bundle) {
        if (!dir) return;
        for (const file of Object.values(bundle)) {
          if (!/\.(js|glb)$/.test(file.fileName)) continue;
          const source = file.type === "chunk" ? file.code : file.source;
          if (source.length < 150_000) continue;
          await writeFile(join(dir, file.fileName + ".gz"), gzipSync(source));
        }
      },
    },
  ],
  build: {
    outDir: "../dist/client",
    emptyOutDir: true,
    rollupOptions: {
      input: [
        "antistress/index.html",
        "antistress/instructions.html",
        "durak/index.html",
        "durak/instructions.html",
        "pride/index.html",
        "pituhopoly/index.html",
        "pituhopoly/instructions.html",
        "pituhopoly/friends.html",
        "pride/instructions.html",
        "ilsur-lovit-chleny/index.html",
        "ilsur-lovit-chleny/instructions.html",
        "packman/index.html",
        "packman/instructions.html",
        "ilsur-platformer/index.html",
        "ilsur-platformer/instructions.html",
        "ilsur-platformer/boss-preview.html",
      ].map((page) =>
        fileURLToPath(new URL(`./client/games/${page}`, import.meta.url)),
      ),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:3000" },
  },
});
