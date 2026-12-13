import type { BossType } from "./campaign.js";

export const BOSS_DESIGNS: Record<
  BossType,
  {
    name: string;
    taunt: string;
    body: string;
    accent: string;
    highlight: string;
  }
> = {
  meadow: {
    name: "Травокруш",
    taunt: "Ильсур, сейчас я тебя так затопчу, что здесь вырастет новый луг!",
    body: "#76502e",
    accent: "#78b84e",
    highlight: "#f5e5bc",
  },
  dungeon: {
    name: "Жароклык",
    taunt: "Приготовься стать угольком!",
    body: "#50333c",
    accent: "#ef6d3d",
    highlight: "#f4cb62",
  },
  water: {
    name: "Грозокрыл",
    taunt: "Сейчас я поджарю тебя прямо в воде!",
    body: "#146b82",
    accent: "#57e8ed",
    highlight: "#fff7fc",
  },
  mountains: {
    name: "Сугробыч",
    taunt: "Ещё шаг — и ты станешь частью этого сугроба!",
    body: "#cfeafa",
    accent: "#6da5cb",
    highlight: "#fff7fc",
  },
  sky: {
    name: "Громовой пастух",
    taunt: "Пока мои облака здесь — до замка тебе не добраться!",
    body: "#596c96",
    accent: "#f2d46d",
    highlight: "#f3fbff",
  },
  final: {
    name: "Громослав",
    taunt: "Ильсур, я прикончу твой выход!",
    body: "#4e4854",
    accent: "#aaa0b2",
    highlight: "#f4cb62",
  },
};

export const BOSS_INTRO_CHARACTER_SECONDS = 0.03;
export const BOSS_INTRO_HOLD_SECONDS = 0.55;

export function bossIntroDuration(text: string) {
  return text.length * BOSS_INTRO_CHARACTER_SECONDS + BOSS_INTRO_HOLD_SECONDS;
}

export function bossIntroVisibleText(text: string, secondsRemaining: number) {
  if (!text || secondsRemaining <= 0) return "";
  const elapsed = bossIntroDuration(text) - secondsRemaining;
  const visibleCharacters = Math.max(
    0,
    Math.min(
      text.length,
      Math.floor((elapsed + Number.EPSILON) / BOSS_INTRO_CHARACTER_SECONDS),
    ),
  );
  return text.slice(0, visibleCharacters);
}
