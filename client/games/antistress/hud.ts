import { MachineAudio } from "./machine-audio.js";
import type { MachineRun } from "./gestures.js";
import { RoosterVoice } from "./voice.js";
import { Progress } from "./progress.js";
import { groups } from "./arsenal.js";
import { EffectsAudio } from "./sounds.js";
import { items, type Item } from "./items.js";

export function hud(
  signal: AbortSignal,
  panel: HTMLElement,
  buttons: HTMLButtonElement[],
  select: (item?: Item) => void,
  player?: number,
  progress = new Progress(player),
) {
  const bar = document.createElement("div");
  const score = document.createElement("span");
  const coins = document.createElement("span");
  coins.className = "coin-counter";
  coins.setAttribute("role", "img");
  const formatCoins = new Intl.NumberFormat("ru-RU");

  const { stars } = progress;
  let combo = 0,
    last = -Infinity,
    angle = 0,
    slow = false;
  function display() {
    const balance = formatCoins.format(progress.coins);
    coins.textContent = balance;
    coins.setAttribute("aria-label", "Монеты · " + balance);
    score.textContent = progress.free
      ? "∞ Свободная"
      : "🪙 " + progress.coins + "  ×" + combo;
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
  let master: GainNode | undefined, audio: AudioContext | undefined;
  let machines: MachineAudio | undefined;
  const voice = new RoosterVoice();
  let enabled = !!window.AudioContext;
  let effects: EffectsAudio | undefined;
  let check: ReturnType<typeof setTimeout> | undefined;
  let hadPlayback = false;
  let replaceOnInput = false;
  function replaceOutput(old: AudioContext) {
    let next: AudioContext;
    try {
      next = new AudioContext();
    } catch {
      // Retry inside a user gesture if background creation is blocked.
      replaceOnInput = true;
      return;
    }
    master?.disconnect();
    master = undefined;
    effects?.reconnect(next);
    machines?.reconnect(next);
    voice.resetClock();
    audio = next;
    replaceOnInput = false;
    if (old.state !== "closed") void old.close().catch(() => {});
  }
  function initialize(preloading = false) {
    if (!enabled) return;
    try {
      audio ??= new AudioContext();
    } catch {
      // Some browsers require a gesture even to create the context.
      if (preloading) return;
      enabled = false;
      sound.disabled = true;
      pressed(sound, false);
      sound.textContent = "🔇";
      return;
    }
    if (audio.state === "closed" || replaceOnInput) {
      replaceOutput(audio);
      if (audio.state === "closed") return;
    }
    if (!master) {
      master = audio.createGain();
      master.connect(audio.destination);
      void voice.load(audio, signal);
      if (!machines) {
        effects = new EffectsAudio(audio, signal);
        effects.prepare("hand");
        machines = new MachineAudio(audio);
        void machines.load(signal);
        void effects.preload();
      }
    }
  }
  function unlock() {
    if (document.hidden || signal.aborted) return;
    initialize();
    if (
      enabled &&
      audio &&
      audio.state !== "running" &&
      audio.state !== "closed"
    )
      void audio.resume().catch(() => {});
  }
  function visibility() {
    if (!audio || signal.aborted) return;
    if (document.hidden) {
      hadPlayback ||= audio.state === "running";
      silence();
      if (audio.state === "running") void audio.suspend().catch(() => {});
      return;
    }
    if (!enabled) return;
    unlock();
    // A resumed output can report "running" while its clock stays frozen.
    // Probe once per return, never on initial page load or while muted.
    if (check !== undefined || (!hadPlayback && audio.state !== "running"))
      return;

    const current = audio,
      start = current.currentTime;
    check = setTimeout(() => {
      check = undefined;
      if (
        signal.aborted ||
        document.hidden ||
        !enabled ||
        audio !== current ||
        current.currentTime !== start
      )
        return;
      replaceOutput(current);
      if (audio !== current) unlock();
    }, 750);
  }
  function sync(ids: string[], run?: MachineRun, now = 0, danceWeight = 1) {
    if (!master || !audio) return;
    hadPlayback ||= audio.state === "running";
    machines!.sync(run, now, master, slow ? 0.5 : 1);
    effects!.sync(ids, master, slow ? 0.5 : 1, danceWeight);
  }
  function silence() {
    clearTimeout(check);
    check = undefined;
    effects?.stop();
    machines?.stop();
    master?.disconnect();
    master = undefined;
  }
  const sound = action("Звук", enabled ? "🔊" : "🔇", () => {
    enabled = !enabled;
    if (enabled) unlock();
    else silence();
    sound.textContent = enabled ? "🔊" : "🔇";
    pressed(sound, enabled);
  });
  sound.disabled = !window.AudioContext;
  signal.addEventListener("abort", () => {
    silence();
    if (audio && audio.state !== "closed") void audio.close();
    bar.remove();
    panel.hidden = false;
  });
  function cue(id: string) {
    if (!audio || !master) return;
    if (id === "splash" || id === "glass")
      machines!.impact(id, master, slow ? 0.5 : 1);
    else void effects!.play(id, master);
  }
  let current: Item | undefined;
  const sections = {
    ...groups,
    favorites: ["Избранное", "⭐"],
    purchased: ["Купленные", "🛍️"],
  } as const;
  type Section = keyof typeof sections;
  let category: Section | undefined,
    page = 0;
  const shopButton = document.createElement("button");
  shopButton.title = "Магазин";
  shopButton.setAttribute("aria-label", shopButton.title);
  shopButton.textContent = "🏪";
  const empty = document.createElement("small");
  empty.className = "empty";

  function selectFavorite() {
    select(
      items.find(
        (i) => stars.has(i.id) && (progress.free || progress.unlocked(i.id)),
      ),
    );
  }
  const star = action("В избранное", "☆", () => {
    if (!current) return;
    if (!stars.delete(current.id)) stars.add(current.id);
    progress.save();
    if (category === "favorites" && !stars.size) category = undefined;
    if (category === "favorites") selectFavorite();
    else refresh(true);
  });
  const filter = action("Только избранное", "☰", () => {
    category = category === "favorites" ? current?.category : "favorites";
    page = 0;

    if (category === "favorites" && (!current || !stars.has(current.id)))
      selectFavorite();
    else refresh(true);
  });

  // Reserve the last three slots for the shortcuts and the page button.
  const packKeys = Object.keys(groups);
  const packSize = packKeys.length > 14 ? 13 : 14;
  const packPages = Math.ceil(packKeys.length / packSize);
  let catalogPage = 0;
  const more = document.createElement("button");
  more.title = "Следующая страница";
  more.setAttribute("aria-label", more.title);
  more.addEventListener(
    "click",
    () => {
      if (category) page++;
      else catalogPage = (catalogPage + 1) % packPages;
      refresh();
    },
    { signal },
  );
  const folder = document.createElement("button");
  folder.addEventListener(
    "click",
    () => {
      const last = category;
      if (last && last !== "favorites" && last !== "purchased")
        catalogPage = Math.floor(packKeys.indexOf(last) / packSize);
      category = undefined;
      page = 0;
      select();
      categories.find((b) => last && b.title === sections[last][0])?.focus();
    },
    { signal },
  );
  folder.title = "Каталог";
  folder.setAttribute("aria-label", folder.title);
  folder.textContent = "↩";
  const categories = (Object.keys(sections) as Section[]).map((key) => {
    const [name, icon] = sections[key];
    const button = document.createElement("button");
    button.className = "category";
    button.title = name;
    button.setAttribute("aria-label", name);
    button.textContent = icon;
    const label = document.createElement("small");
    label.textContent =
      (
        {
          guns: "Стрельба",
          electric: "Разряды",
          hands: "Удары",
          melee: "Ближний бой",
          bombs: "Взрывы",
        } as Partial<Record<Section, string>>
      )[key] ?? name;
    const count = items.filter((item) => item.category === key).length;
    button.setAttribute("data-count", String(count));
    button.append(label);
    button.addEventListener(
      "click",
      () => {
        category = key;
        page = 0;
        select();
        folder.focus();
      },
      { signal },
    );
    return button;
  });
  const favorites = categories.find((b) => b.title === sections.favorites[0])!;
  const purchases = categories.find((b) => b.title === sections.purchased[0])!;
  function refresh(follow = false) {
    const filtered = category === "favorites";
    const purchased = category === "purchased";
    if (follow && !filtered && !purchased && current)
      category = current.category;
    const root = !category;
    buttons[0]!.hidden = root;
    shopButton.hidden = !purchased;
    const owned = items.filter((i) => progress.owned.has(i.id));
    favorites.setAttribute("data-count", String(stars.size));
    purchases.setAttribute("data-count", String(owned.length));
    folder.hidden = root;
    categories.forEach((button, index) => {
      const shortcut = button === favorites || button === purchases;
      button.hidden =
        !root || (!shortcut && Math.floor(index / packSize) !== catalogPage);
    });
    panel.classList.toggle("catalog", root);
    star.disabled = !current;
    const favorite = !!current && stars.has(current.id);
    star.textContent = favorite ? "★" : "☆";
    pressed(star, favorite);
    filter.disabled = !stars.size;
    pressed(filter, filtered);
    const group = purchased
      ? owned
      : items.filter((i) =>
          filtered ? stars.has(i.id) : i.category === category,
        );
    empty.hidden = !(filtered || purchased) || group.length > 0;
    empty.textContent = purchased
      ? "Покупок пока нет"
      : "Выбери приём и нажми ☆ в меню";
    const size = 12;
    const pages =
      group.length > (purchased ? 13 : 14) ? Math.ceil(group.length / size) : 1;
    if (follow && current)
      page = Math.floor(Math.max(0, group.indexOf(current)) / size);
    page %= pages;
    const total = root ? packPages : pages;
    more.hidden = total === 1;
    more.textContent = (root ? catalogPage : page) + 1 + "/" + total + " ›";
    const visible = new Set(
      pages === 1 ? group : group.slice(page * size, (page + 1) * size),
    );
    items.forEach((item, i) => {
      const b = buttons[i + 1]!;
      b.classList.toggle(
        "locked",
        !progress.free && !progress.unlocked(item.id),
      );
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
  pressed(sound, enabled);
  document
    .querySelector("nav")!
    .insertBefore(bar, document.querySelector("button"));
  return {
    categories,
    shopButton,
    empty,
    progress,
    score,
    coins,
    display,
    refresh,
    folder,
    more,
    choose(item?: Item) {
      effects?.prepare(item?.id ?? "hand");
      current = item;
      refresh(true);
    },
    get combo() {
      return combo;
    },
    get angle() {
      return (angle * Math.PI) / 180;
    },
    get rate() {
      return slow ? 0.5 : 1;
    },
    preload: () => initialize(true),
    unlock,
    visibility,
    sync,
    cue,
    hit(now: number, audible = true, id = "hand") {
      combo = now - last < 1500 ? combo + 1 : 1;
      last = now;
      const bonus = progress.hit(combo, id);
      display();
      if (audible) cue("hand");
      if (audio && master) voice.hit(audio, master, combo);
      return bonus;
    },
    update(now: number) {
      if (combo && now - last >= 1500) {
        combo = 0;
        display();
      }
    },
    reset() {
      silence();
      angle = combo = 0;
      last = -Infinity;
      rotate(0);
      catalogPage = 0;
      page = 0;
      category = undefined;
      slow = panel.hidden = false;
      pressed(speed, false);
      toggle.textContent = "⌄";
      toggle.title = "Скрыть панель";
      toggle.setAttribute("aria-label", toggle.title);
      display();
    },
  };
}
