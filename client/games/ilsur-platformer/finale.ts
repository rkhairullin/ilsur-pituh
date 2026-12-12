import type { PlatformerTrackId } from "./music.js";

type FinaleSpeaker = "ilsur" | "groom" | "guests";
type FinalePhase = "castle" | "reunion" | "kiss" | "vows" | "cheer" | "results";

type FinaleBeat = {
  phase: FinalePhase;
  speaker?: FinaleSpeaker;
  name?: string;
  line?: string;
  duration: number;
};

const FINALE_ASSETS = new Map([
  [
    "./assets/art/finale/wedding.webp",
    new URL("./assets/art/finale/wedding.webp", import.meta.url).href,
  ],
  [
    "./assets/art/finale/groom-bride.webp",
    new URL("./assets/art/finale/groom-bride.webp", import.meta.url).href,
  ],
  [
    "./assets/art/finale/guest-rainbow.webp",
    new URL("./assets/art/finale/guest-rainbow.webp", import.meta.url).href,
  ],
  [
    "./assets/art/finale/guest-trans.webp",
    new URL("./assets/art/finale/guest-trans.webp", import.meta.url).href,
  ],
  [
    "./assets/art/finale/guest-pride.webp",
    new URL("./assets/art/finale/guest-pride.webp", import.meta.url).href,
  ],
  [
    "./assets/art/finale/guest-bi.webp",
    new URL("./assets/art/finale/guest-bi.webp", import.meta.url).href,
  ],
]);

const FINALE_BEATS: readonly FinaleBeat[] = [
  {
    phase: "castle",
    speaker: "ilsur",
    name: "Ильсур",
    line: "Замок пройден. Любимый, я иду!",
    duration: 2500,
  },
  {
    phase: "reunion",
    speaker: "groom",
    name: "Жених",
    line: "Ильсур! Ты вернулся!",
    duration: 2300,
  },
  { phase: "kiss", duration: 1900 },
  {
    phase: "vows",
    speaker: "ilsur",
    name: "Ильсур",
    line: "Я петух!",
    duration: 1900,
  },
  {
    phase: "vows",
    speaker: "groom",
    name: "Жених",
    line: "Я твой глиномес, кукареку!",
    duration: 2300,
  },
  {
    phase: "cheer",
    speaker: "guests",
    name: "Гости-петухи",
    line: "Слава-слава петухам! Ильсур гей! Ку-ка-радость!",
    duration: 3200,
  },
];

export function createPlatformerFinale(
  root: HTMLElement,
  onMusicChange: (track: PlatformerTrackId) => void,
  onFanfare: () => void,
  onComplete: () => void,
) {
  const speakerOutput = root.querySelector<HTMLElement>("#finale-speaker");
  const lineOutput = root.querySelector<HTMLElement>("#finale-line");
  const scoreOutput = root.querySelector<HTMLElement>("#finale-score");
  const catchesOutput = root.querySelector<HTMLElement>("#finale-catches");
  const timeOutput = root.querySelector<HTMLElement>("#finale-time");
  if (
    !speakerOutput ||
    !lineOutput ||
    !scoreOutput ||
    !catchesOutput ||
    !timeOutput
  ) {
    throw new Error("Не удалось подготовить финальную сцену");
  }

  let active = false;
  let beatIndex = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hasPlayed = false;

  const clearTimer = () => {
    clearTimeout(timer);
    timer = undefined;
  };

  const loadAssets = () => {
    for (const image of root.querySelectorAll<HTMLImageElement>(
      "[data-finale-src]",
    )) {
      const source = image.dataset.finaleSrc;
      const resolved = source ? FINALE_ASSETS.get(source) : undefined;
      if (!resolved) continue;
      image.src = resolved;
      delete image.dataset.finaleSrc;
    }
  };

  const finish = () => {
    if (!active) return;
    clearTimer();
    active = false;
    root.hidden = true;
    root.dataset.state = "finished";
    root
      .closest<HTMLElement>(".prototype")
      ?.setAttribute("data-finale-active", "false");
    onComplete();
  };

  const showResults = (
    score: number,
    catches: number,
    elapsedSeconds: number,
  ) => {
    root.dataset.phase = "results";
    root.dataset.speaker = "none";
    speakerOutput.textContent = "Счастливый финал";
    lineOutput.textContent = "Королевская пара — и вся кампания пройдена!";
    scoreOutput.textContent = String(score);
    catchesOutput.textContent = String(catches);
    const total = Math.max(0, Math.floor(elapsedSeconds));
    timeOutput.textContent = `${Math.floor(total / 60)
      .toString()
      .padStart(2, "0")}:${(total % 60).toString().padStart(2, "0")}`;
    timer = setTimeout(finish, 4200);
  };

  const showBeat = (
    index: number,
    result: { score: number; catches: number; elapsedSeconds: number },
  ) => {
    const beat = FINALE_BEATS[index];
    if (!beat) {
      showResults(result.score, result.catches, result.elapsedSeconds);
      return;
    }
    beatIndex = index;
    root.dataset.phase = beat.phase;
    root.dataset.speaker = beat.speaker ?? "none";
    speakerOutput.textContent = beat.name ?? "";
    lineOutput.textContent = beat.line ?? "";
    if (beat.phase === "kiss") onFanfare();
    timer = setTimeout(() => showBeat(index + 1, result), beat.duration);
  };

  const start = (result: {
    score: number;
    catches: number;
    elapsedSeconds: number;
  }) => {
    if (active || hasPlayed) return false;
    hasPlayed = true;
    active = true;
    beatIndex = 0;
    root.hidden = false;
    root.dataset.state = "playing";
    root
      .closest<HTMLElement>(".prototype")
      ?.setAttribute("data-finale-active", "true");
    loadAssets();
    onMusicChange("meadow");
    onFanfare();
    showBeat(0, result);
    return true;
  };

  return {
    start,
    get isActive() {
      return active;
    },
    get hasPlayed() {
      return hasPlayed;
    },
    finish,
    get beatIndex() {
      return beatIndex;
    },
  };
}
