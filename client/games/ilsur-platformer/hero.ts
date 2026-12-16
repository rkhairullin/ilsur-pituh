import type { Player } from "./game.js";

// Tight bounds in the two source sheets, ordered small, large, fire.
export const heroSheets = {
  player: {
    cellWidth: 800,
    cellHeight: 900,
    bounds: [
      [0, 0, 293, 563],
      [0, 0, 235, 402],
      [0, 0, 760, 849],
    ],
  },
  "player-walk": {
    cellWidth: 432,
    cellHeight: 432,
    bounds: [
      [0, 0, 247, 285],
      [0, 0, 314, 378],
      [0, 0, 336, 330],
      [0, 0, 221, 291],
      [0, 0, 232, 391],
      [0, 0, 321, 330],
      [0, 0, 188, 224],
      [0, 0, 238, 322],
      [0, 0, 325, 281],
      [0, 0, 174, 255],
      [0, 0, 235, 329],
      [0, 0, 326, 301],
      [0, 0, 248, 378],
      [0, 0, 276, 402],
      [0, 0, 373, 417],
      [0, 0, 255, 375],
      [0, 0, 231, 400],
      [0, 0, 369, 404],
      [0, 0, 235, 362],
      [0, 0, 228, 366],
      [0, 0, 398, 387],
    ],
  },
} as const;

// Vertical centre of the muzzle measured from the top of each trimmed pose.
const muzzleY = [
  281 / 849,
  139 / 330,
  132 / 330,
  129 / 281,
  122 / 301,
  152 / 417,
  147 / 404,
  150 / 387,
] as const;
export const HERO_TOP_OVERHANG = 12;
// Crown centre in the right-facing jump cells, relative to the sprite centre.
export function jumpCrownOffset(player: Player) {
  if (player.size === "small") return 0;
  const [, , width, height] =
    heroSheets["player-walk"].bounds[player.size === "large" ? 10 : 11];
  const crown = player.size === "large" ? 155 : 136;
  return (
    (player.facing *
      (crown - width / 2) *
      (player.height + HERO_TOP_OVERHANG)) /
    height
  );
}

export function heroFrame(
  player: Pick<
    Player,
    | "size"
    | "x"
    | "y"
    | "width"
    | "height"
    | "facing"
    | "grounded"
    | "velocityX"
    | "crouched"
    | "crouchSeconds"
  >,
  time: number,
  reducedMotion: boolean,
) {
  const column = player.size === "small" ? 0 : player.size === "large" ? 1 : 2;
  const pose = player.crouched
    ? !reducedMotion && (player.crouchSeconds ?? 1) < 0.07
      ? 7
      : 3
    : !player.grounded
      ? 4
      : !reducedMotion && Math.abs(player.velocityX) > 10
        ? [1, 5, 2, 6][Math.floor((time * 28) / Math.PI) % 4]!
        : 0;
  const sheet = pose === 0 ? "player" : "player-walk";
  const row = Math.max(0, pose - 1);
  const [, , sw, sh] = heroSheets[sheet].bounds[row * 3 + column]!;
  const height =
    pose === 7
      ? column === 0
        ? 54
        : 68
      : player.crouched
        ? 44
        : player.height + HERO_TOP_OVERHANG;
  const width = (height * sw) / sh;
  const center = player.x + player.width / 2;
  const y = player.y + player.height - height;
  return {
    sheet,
    column,
    row,
    rows: pose === 0 ? 1 : 7,
    x: center - width / 2,
    y,
    width,
    height,
    muzzle: {
      x: center + (player.facing * width) / 2,
      y: y + height * muzzleY[pose]!,
    },
  } as const;
}
