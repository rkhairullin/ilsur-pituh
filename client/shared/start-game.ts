const start = document.querySelector<HTMLAnchorElement>("[data-start-game]")!;
const loading = document.querySelector<HTMLElement>(".game-loading")!;

start.addEventListener("click", (event) => {
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  loading.hidden = false;
});

window.addEventListener("pageshow", () => {
  loading.hidden = true;
});
