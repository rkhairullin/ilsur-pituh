import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  root: "client",
  build: {
    outDir: "../dist/client",
    emptyOutDir: true,
    rollupOptions: {
      input: [
        ...(process.env.ANTISTRESS_DEV === "1"
          ? ["antistress/index.html"]
          : []),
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
