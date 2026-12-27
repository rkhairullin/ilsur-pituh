function runId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export class RunStats {
  hits = 0;
  points = 0;
  combo = 0;
  meters = 0;
  hit(series: number) {
    this.hits++;
    this.points += series;
    this.combo = Math.max(this.combo, series);
  }
}

// Each tab owns one queue entry. A delayed response must not erase a newer save.
export function trackRanking(
  player: number,
  earned: Set<string>,
  signal: AbortSignal,
  exit: HTMLAnchorElement,
) {
  const stats = new RunStats();
  const prefix = `antistress.pending.${player}.`;
  const key = prefix + runId();
  const initialBadges = earned.size;
  let acknowledged = "";
  const pending = new Map<string, string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i);
      if (
        name?.startsWith(prefix) &&
        /^[a-f0-9]{32}$/.test(name.slice(prefix.length))
      ) {
        const data = localStorage.getItem(name);
        if (data) pending.set(name, data);
      }
    }
  } catch {
    /* Storage can be disabled. Keep sending from memory. */
  }

  async function send(name: string, body: string) {
    try {
      const result = await fetch(
        "/api/games/antistress/sessions/" + name.slice(prefix.length),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        },
      );
      if (!result.ok) return;
      if (pending.get(name) === body) {
        if (name === key) acknowledged = body;
        pending.delete(name);
      }
      if (localStorage.getItem(name) === body) localStorage.removeItem(name);
    } catch {
      /* Retry the same snapshot after reconnecting. */
    }
  }
  function flush() {
    if (stats.hits || stats.meters || earned.size !== initialBadges) {
      const body = JSON.stringify({ player, ...stats, badges: [...earned] });
      if (body !== acknowledged && pending.get(key) !== body) {
        pending.set(key, body);
        try {
          localStorage.setItem(key, body);
        } catch {
          /* Best effort on private devices. */
        }
      }
    }
    return Promise.all(Array.from(pending, ([name, data]) => send(name, data)));
  }
  void flush();
  const timer = window.setInterval(flush, 30000);
  window.addEventListener("online", flush, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) void flush();
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    void flush();
  });
  exit.addEventListener(
    "click",
    async (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      // Wait briefly for the updated top five, without trapping offline players.
      await Promise.race([
        flush(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
      if (!signal.aborted) location.assign(exit.href);
    },
    { signal },
  );
  return stats;
}
