import { FileLoader } from "three";
import modelUrl from "./ilsur.glb?url";

const status = document.querySelector("p")!;
let active: AbortController | undefined;
window.addEventListener("pagehide", () => {
  active?.abort();
  status.hidden = true;
  active = undefined;
});
window.addEventListener("pageshow", async () => {
  if (active) return;
  active = new AbortController();
  const { signal } = active;
  try {
    status.hidden = false;
    status.textContent = "Подготовка модели…";
    performance.mark("model-start");
    const loader = new FileLoader().setResponseType("arraybuffer");
    const [game, bytes] = await Promise.all([
      import("./main.js"),
      loader
        .loadAsync(modelUrl, ({ loaded, total }) => {
          if (signal.aborted) return;
          status.textContent =
            total > 0
              ? "Загрузка Ильсура · " +
                Math.min(99, Math.floor((100 * loaded) / total)) +
                "%"
              : "Загрузка Ильсура…";
        })
        .then((data) => {
          if (!signal.aborted) {
            performance.measure("model-download", "model-start");
            status.textContent = "Подготовка физики и сцены…";
          }
          return data;
        }),
    ]);
    if (!signal.aborted && bytes instanceof ArrayBuffer)
      await game.start(signal, bytes);
  } catch (error) {
    if (signal.aborted) return;
    active?.abort();
    status.hidden = false;
    status.textContent =
      error instanceof Error && error.name === "ProgressLoadError"
        ? "Не удалось загрузить прогресс. Проверь соединение и обнови страницу."
        : "Не удалось открыть сцену. Проверьте загрузку модели и поддержку WebGL 2.";
  }
});
