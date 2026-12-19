// Shared artwork only. Each game selects its ranks and defines its own rules.
const base = "/cards/ilsur-v2/";
export const suits = ["hearts", "clubs", "diamonds", "spades"] as const;
export const ranks = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
] as const;
export const back = base + "back.webp";
export const joker = base + "joker.webp";
export const face = (
  suit: (typeof suits)[number],
  rank: (typeof ranks)[number],
) => base + suit + "-" + rank + ".webp";
