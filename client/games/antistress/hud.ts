import { play } from "./sounds.js";
import { items, type Item } from "./items.js";

export function hud(
  signal: AbortSignal,
  panel: HTMLElement,
  buttons: HTMLButtonElement[],
  select: (item?: Item) => void,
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
  let master: GainNode | undefined;
  let audio: AudioContext | undefined,
    enabled = false;
  const sound = action("Звук", "🔇", () => {
    if (!enabled) {
      audio ??= new AudioContext();
      master = audio.createGain();
      master.connect(audio.destination);
      void audio.resume();
      lastSound = -Infinity;
    } else {
      master?.disconnect();
      master = undefined;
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
  let lastSound = -Infinity;
  function cue(id: string) {
    if (!enabled || !audio || audio.currentTime - lastSound < 0.065) return;
    lastSound = audio.currentTime;
    play(audio, id, master!);
  }
  let current: Item | undefined,
    filtered = false;
  const star = action("В избранное", "☆", () => {
    if (!current) return;
    if (!stars.delete(current.id)) stars.add(current.id);
    save();
    if (filtered && !stars.size) filtered = false;
    if (filtered) select(items.find((i) => stars.has(i.id))!);
    else refresh(true);
  });
  const filter = action("Только избранное", "☰", () => {
    filtered = !filtered;
    page = 0;

    if (filtered && (!current || !stars.has(current.id)))
      select(items.find((i) => stars.has(i.id))!);
    else refresh(true);
  });
  let rainbow = false,
    page = 0;
  const more = document.createElement("button");
  more.title = "Следующая страница";
  more.setAttribute("aria-label", more.title);
  more.addEventListener(
    "click",
    () => {
      page++;
      refresh();
    },
    { signal },
  );
  const folder = document.createElement("button");
  folder.addEventListener(
    "click",
    () => {
      rainbow = !rainbow;
      page = 0;
      select();
    },
    { signal },
  );
  function refresh(follow = false) {
    if (follow && !filtered && current) rainbow = current.rainbow;
    folder.hidden = filtered;
    folder.title = rainbow ? "Основные" : "Радужные";
    folder.setAttribute("aria-label", folder.title);
    folder.textContent = rainbow ? "↩" : "🌈";
    star.disabled = !current;
    const favorite = !!current && stars.has(current.id);
    star.textContent = favorite ? "★" : "☆";
    pressed(star, favorite);
    filter.disabled = !stars.size;
    pressed(filter, filtered);
    const group = items.filter((i) =>
      filtered ? stars.has(i.id) : i.rainbow === rainbow,
    );
    const size = filtered ? 14 : 13;
    const pages =
      group.length > (filtered ? 15 : 14) ? Math.ceil(group.length / size) : 1;
    if (follow && current)
      page = Math.floor(Math.max(0, group.indexOf(current)) / size);
    page %= pages;
    more.hidden = pages === 1;
    more.textContent = page + 1 + "/" + pages + " ›";
    const visible = new Set(
      pages === 1 ? group : group.slice(page * size, (page + 1) * size),
    );
    items.forEach((item, i) => {
      const b = buttons[i + 1]!;
      b.hidden = !visible.has(item);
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
    folder,
    more,
    choose(item?: Item) {
      current = item;
      refresh(true);
    },
    get angle() {
      return (angle * Math.PI) / 180;
    },
    get rate() {
      return slow ? 0.5 : 1;
    },
    cue,
    hit(now: number, audible = true) {
      combo = now - last < 1500 ? combo + 1 : 1;
      last = now;
      coins += combo;
      display();
      save();
      if (audible) cue("hand");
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
      page = 0;
      rainbow = slow = filtered = panel.hidden = false;
      pressed(speed, false);
      toggle.textContent = "⌄";
      toggle.title = "Скрыть панель";
      toggle.setAttribute("aria-label", toggle.title);
      display();
    },
  };
}
