import { items, type Item } from "./items.js";

export function hud(
  signal: AbortSignal,
  panel: HTMLElement,
  buttons: HTMLButtonElement[],
  select: (item: Item) => void,
) {
  const bar = document.createElement("div");
  const score = document.createElement("span");
  let coins = 0,
    combo = 0,
    last = -Infinity,
    angle = 0,
    slow = false;
  const stars = new Set<string>();
  const key = "antistress.catalog.v1";
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (Number.isSafeInteger(saved.coins) && saved.coins > 0)
      coins = saved.coins;
    for (const item of items)
      if (Array.isArray(saved.stars) && saved.stars.includes(item.id))
        stars.add(item.id);
  } catch {
    /* Storage can be disabled in private browsing. */
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ coins, stars: [...stars] }));
    } catch {
      /* Keep session progress. */
    }
  }
  function display() {
    score.textContent = "🪙 " + coins + "  ×" + combo;
  }
  display();
  bar.append(score);
  function action(name: string, label: string, run: () => void) {
    const button = document.createElement("button");
    button.title = name;
    button.setAttribute("aria-label", name);
    button.textContent = label;
    button.addEventListener("click", run, { signal });
    bar.append(button);
    return button;
  }
  function pressed(button: HTMLButtonElement, value: boolean) {
    button.setAttribute("aria-pressed", String(value));
  }
  function rotate(step: number) {
    angle = Math.max(-25, Math.min(25, angle + step));
    left.disabled = angle === -25;
    right.disabled = angle === 25;
  }
  const left = action("Камера влево", "↶", () => rotate(-5));
  const right = action("Камера вправо", "↷", () => rotate(5));
  const speed = action("Замедление", "½×", () =>
    pressed(speed, (slow = !slow)),
  );
  let audio: AudioContext | undefined,
    enabled = false;
  const sound = action("Звук", "🔇", () => {
    if (!enabled) {
      audio ??= new AudioContext();
      void audio.resume();
    }
    enabled = !enabled;
    sound.textContent = enabled ? "🔊" : "🔇";
    pressed(sound, enabled);
  });
  sound.disabled = !window.AudioContext;
  signal.addEventListener("abort", () => {
    void audio?.close();
    bar.remove();
    panel.hidden = false;
  });
  function thump() {
    if (!enabled || !audio) return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    osc.frequency
      .setValueAtTime(170, t)
      .exponentialRampToValueAtTime(45, t + 0.09);
    gain.gain
      .setValueAtTime(0.18, t)
      .exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }
  let current: Item | undefined,
    filtered = false;
  const star = action("В избранное", "☆", () => {
    if (!current) return;
    if (!stars.delete(current.id)) stars.add(current.id);
    save();
    if (filtered && !stars.size) filtered = false;
    if (filtered) select(items.find((i) => stars.has(i.id))!);
    else refresh();
  });
  const filter = action("Только избранное", "☰", () => {
    filtered = !filtered;
    if (filtered && (!current || !stars.has(current.id)))
      select(items.find((i) => stars.has(i.id))!);
    else refresh();
  });
  function refresh() {
    star.disabled = !current;
    const favorite = !!current && stars.has(current.id);
    star.textContent = favorite ? "★" : "☆";
    pressed(star, favorite);
    filter.disabled = !stars.size;
    pressed(filter, filtered);
    items.forEach((item, i) => {
      const b = buttons[i + 1]!;
      b.hidden = filtered && !stars.has(item.id);
      b.classList.toggle("favorite", stars.has(item.id));
    });
  }
  const toggle = action("Скрыть панель", "⌄", () => {
    panel.hidden = !panel.hidden;
    toggle.textContent = panel.hidden ? "⌃" : "⌄";
    toggle.title = panel.hidden ? "Показать панель" : "Скрыть панель";
    toggle.setAttribute("aria-label", toggle.title);
  });
  pressed(speed, false);
  pressed(sound, false);
  document
    .querySelector("nav")!
    .insertBefore(bar, document.querySelector("button"));
  return {
    choose(item?: Item) {
      current = item;
      refresh();
    },
    get angle() {
      return (angle * Math.PI) / 180;
    },
    get rate() {
      return slow ? 0.5 : 1;
    },
    hit(now: number) {
      combo = now - last < 1500 ? combo + 1 : 1;
      last = now;
      coins += combo;
      display();
      save();
      thump();
    },
    update(now: number) {
      if (combo && now - last >= 1500) {
        combo = 0;
        display();
      }
    },
    reset() {
      angle = combo = 0;
      last = -Infinity;
      rotate(0);
      slow = filtered = panel.hidden = false;
      pressed(speed, false);
      toggle.textContent = "⌄";
      toggle.title = "Скрыть панель";
      toggle.setAttribute("aria-label", toggle.title);
      display();
    },
  };
}
