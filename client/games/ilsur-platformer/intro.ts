import type { PlatformerTrackId } from "./music.js";

type IntroScene = "meadow" | "wedding" | "threat" | "storm";
type IntroSpeaker = "ilsur" | "bride" | "pastor" | "friend" | "villain";

type IntroBeat = {
  scene: IntroScene;
  speaker: IntroSpeaker;
  name: string;
  line: string;
  music?: PlatformerTrackId;
};

const WEDDING_ASSET_URLS = new Map([
  [
    "./assets/art/intro/wedding.webp",
    new URL("./assets/art/intro/wedding.webp", import.meta.url).href,
  ],
  [
    "./assets/art/intro/guest-rainbow.webp",
    new URL("./assets/art/intro/guest-rainbow.webp", import.meta.url).href,
  ],
  [
    "./assets/art/intro/guest-trans.webp",
    new URL("./assets/art/intro/guest-trans.webp", import.meta.url).href,
  ],
  [
    "./assets/art/intro/pastor.webp",
    new URL("./assets/art/intro/pastor.webp", import.meta.url).href,
  ],
  [
    "./assets/art/intro/guest-pride.webp",
    new URL("./assets/art/intro/guest-pride.webp", import.meta.url).href,
  ],
  [
    "./assets/art/intro/guest-bi.webp",
    new URL("./assets/art/intro/guest-bi.webp", import.meta.url).href,
  ],
]);

const INTRO_BEATS: readonly IntroBeat[] = [
  {
    scene: "meadow",
    speaker: "ilsur",
    name: "Ильсур",
    line: "Смотри, наша тропинка уходит прямо за радугу!",
  },
  {
    scene: "meadow",
    speaker: "bride",
    name: "Петух-невеста",
    line: "Тогда пойдём вместе. Самые красивые места впереди!",
  },
  {
    scene: "wedding",
    speaker: "pastor",
    name: "Пастор Петропев",
    line: "Пусть ваш дом будет таким же ярким, как эта площадь!",
  },
  {
    scene: "wedding",
    speaker: "friend",
    name: "Друзья",
    line: "За любовь, свободу и счастливую жизнь! Ку-ка-радость!",
  },
  {
    scene: "wedding",
    speaker: "bride",
    name: "Петух-невеста",
    line: "Ильсур, я выбираю тебя — сегодня и каждый день!",
  },
  {
    scene: "wedding",
    speaker: "ilsur",
    name: "Ильсур",
    line: "А я всегда буду рядом. Обещаю!",
  },
  {
    scene: "threat",
    speaker: "villain",
    name: "Громослав",
    line: "Слишком много красок. Сейчас я раскрашу всё грозой!",
    music: "lair",
  },
  {
    scene: "storm",
    speaker: "ilsur",
    name: "Ильсур",
    line: "Любимый! Громослав похитил тебя… Я найду тебя!",
  },
];

export function createPlatformerIntro(
  root: HTMLElement,
  onMusicChange: (track: PlatformerTrackId) => void,
  onComplete: () => void,
) {
  const speakerOutput = root.querySelector<HTMLElement>("#intro-speaker");
  const lineOutput = root.querySelector<HTMLElement>("#intro-line");
  const nextButton = root.querySelector<HTMLButtonElement>("#intro-next");
  const skipButton = root.querySelector<HTMLButtonElement>("#intro-skip");
  if (!speakerOutput || !lineOutput || !nextButton || !skipButton) {
    throw new Error("Не удалось подготовить вступительную историю");
  }

  let beatIndex = 0;
  let typedCharacters = 0;
  let typingTimer: ReturnType<typeof setInterval> | undefined;
  let active = true;

  const clearTyping = () => {
    if (typingTimer !== undefined) clearInterval(typingTimer);
    typingTimer = undefined;
  };

  const loadWeddingAssets = () => {
    for (const image of root.querySelectorAll<HTMLImageElement>(
      "[data-intro-src]",
    )) {
      const source = image.dataset.introSrc;
      if (!source) continue;
      const resolvedSource = WEDDING_ASSET_URLS.get(source);
      if (!resolvedSource) continue;
      image.src = resolvedSource;
      delete image.dataset.introSrc;
    }
  };

  const finish = () => {
    if (!active) return;
    active = false;
    clearTyping();
    root.hidden = true;
    root
      .closest<HTMLElement>(".prototype")
      ?.setAttribute("data-intro-active", "false");
    onComplete();
  };

  const showBeat = (index: number) => {
    const beat = INTRO_BEATS[index];
    if (!beat) {
      finish();
      return;
    }
    beatIndex = index;
    typedCharacters = 0;
    root.dataset.scene = beat.scene;
    if (beat.scene === "wedding") loadWeddingAssets();
    root
      .querySelector<HTMLElement>(".intro-dialogue")
      ?.setAttribute("data-speaker", beat.speaker);
    speakerOutput.textContent = beat.name;
    lineOutput.textContent = "";
    nextButton.textContent = "Дальше →";
    if (beat.music) onMusicChange(beat.music);

    clearTyping();
    typingTimer = setInterval(() => {
      typedCharacters = Math.min(beat.line.length, typedCharacters + 1);
      lineOutput.textContent = beat.line.slice(0, typedCharacters);
      if (typedCharacters === beat.line.length) {
        clearTyping();
        nextButton.textContent =
          beatIndex === INTRO_BEATS.length - 1 ? "В игру →" : "Дальше →";
      }
    }, 30);
  };

  const advance = () => {
    if (!active) return;
    if (typingTimer !== undefined) {
      const beat = INTRO_BEATS[beatIndex]!;
      clearTyping();
      typedCharacters = beat.line.length;
      lineOutput.textContent = beat.line;
      nextButton.textContent =
        beatIndex === INTRO_BEATS.length - 1 ? "В игру →" : "Дальше →";
      return;
    }
    showBeat(beatIndex + 1);
  };

  nextButton.addEventListener("click", advance);
  skipButton.addEventListener("click", finish);
  root
    .closest<HTMLElement>(".prototype")
    ?.setAttribute("data-intro-active", "true");
  showBeat(0);

  return {
    get isActive() {
      return active;
    },
    skip: finish,
  };
}
