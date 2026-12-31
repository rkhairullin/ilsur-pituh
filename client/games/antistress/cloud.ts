import { Progress } from "./progress.js";

const url = "/api/games/antistress/progress";
type Pending = { base: string; version: string; data: string; next?: string };
function version() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

export async function loadProgress(player: number, signal: AbortSignal) {
  if (!player) return new Progress();
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Не удалось загрузить прогресс");
  const remote = await response.json();
  if (remote.player !== player)
    throw new Error("Игрок изменился. Обнови страницу");
  let base: string = remote.version;
  const key = "antistress.pending.v1." + player;
  let pending: Pending | undefined;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      saved &&
      (saved.base === base || saved.version === base) &&
      typeof saved.data === "string"
    ) {
      JSON.parse(saved.data);
      if (saved.next) JSON.parse(saved.next);
      pending = saved;
    }
  } catch {
    /* Browser storage is optional. */
  }
  const progress = new Progress(
    player,
    pending?.next ??
      pending?.data ??
      (remote.data ? JSON.stringify(remote.data) : undefined),
  );
  let busy = false,
    blocked = false,
    timer = 0;
  function cache() {
    try {
      if (pending) localStorage.setItem(key, JSON.stringify(pending));
    } catch {
      /* Still send the save to the server. */
    }
  }
  function schedule(delay: number) {
    clearTimeout(timer);
    timer = window.setTimeout(() => void flush(), delay);
  }
  async function flush() {
    if (!pending || busy || blocked) return;
    clearTimeout(timer);
    timer = 0;
    busy = true;
    const current = pending;
    try {
      const result = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          player,
          base: current.base,
          version: current.version,
          data: JSON.parse(current.data),
        }),
      });
      if (!result.ok) {
        if (result.status >= 500 || result.status === 429) throw new Error();
        blocked = true;
        progress.temporary = true;
        if (!signal.aborted)
          window.alert(
            "Сохранение изменилось или вход устарел. Обнови страницу, чтобы загрузить прогресс с сервера.",
          );
        return;
      }
      base = current.version;
      pending = current.next
        ? { base, version: version(), data: current.next }
        : undefined;
      try {
        if (JSON.parse(localStorage.getItem(key) ?? "null")?.version === base)
          localStorage.removeItem(key);
      } catch {
        /* A repeated write is idempotent. */
      }
      cache();
      progress.temporary = false;
    } catch {
      progress.temporary = true;
      if (!signal.aborted) schedule(3000);
      return;
    } finally {
      busy = false;
    }
    if (pending) void flush();
  }
  progress.onSave = (data, immediate) => {
    if (blocked) return;
    if (!pending) pending = { base, version: version(), data };
    else if (busy || progress.temporary) pending.next = data;
    else pending.data = data;
    cache();
    if (immediate) void flush();
    else if (!timer) schedule(750);
  };
  function finish() {
    clearTimeout(timer);
    void flush();
  }
  window.addEventListener("pagehide", finish, { signal });
  window.addEventListener("online", finish, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) finish();
    },
    { signal },
  );
  signal.addEventListener("abort", finish, { once: true });
  if (pending) void flush();
  else if (!remote.data && progress.hasLocal) progress.save();
  return progress;
}
