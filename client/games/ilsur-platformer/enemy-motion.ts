import type { Enemy } from "./game.js";
import {
  GOLEM_SLAM_SECONDS,
  GOLEM_SLAM_IMPACT_SECONDS,
  SHOT_RECOVERY,
  windupDuration,
} from "./game.js";

// Positive while drawing back, negative on release. The last part of the
// windup swings through the neutral pose so release coincides with the shot.
export function swing(enemy: Enemy) {
  if (enemy.windupSeconds > 0) {
    const duration = windupDuration(enemy);
    const t = Math.max(0, 1 - enemy.windupSeconds / duration);
    return t < 0.8 ? Math.sin((t * Math.PI) / 1.6) : 1 - 10 * (t - 0.8);
  }
  return -(enemy.shotRecovery ?? 0) / SHOT_RECOVERY;
}

// Applying a canvas filter per strip forces Chromium to process the entire
// source repeatedly. Composite the moving parts first and filter once.
let layer: CanvasRenderingContext2D | undefined;

export function drawMovingSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  e: Enemy,
) {
  if (ctx.filter && ctx.filter !== "none" && ctx.canvas) {
    layer ??= ctx.canvas.ownerDocument
      .createElement("canvas")
      .getContext("2d")!;
    const width = Math.ceil(w * 2),
      height = Math.ceil(h * 2);
    if (layer.canvas.width < width) layer.canvas.width = width;
    if (layer.canvas.height < height) layer.canvas.height = height;
    layer.clearRect(0, 0, width, height);
    layer.imageSmoothingEnabled = false;
    const left = Math.floor(w / 2),
      top = Math.floor(h / 2);
    drawParts(layer, sprite, left, top, w, h, e);
    ctx.drawImage(
      layer.canvas,
      0,
      0,
      width,
      height,
      x - left,
      y - top,
      width,
      height,
    );
  } else drawParts(ctx, sprite, x, y, w, h, e);
}

// Coordinates are fractions of the fitted artwork, before facing is applied.
// Adjacent strips share boundaries. Only move parallel to the cut so the
// silhouette stays connected, including on fractional camera positions.
function drawParts(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  e: Enemy,
) {
  const t = e.age;
  const kind = e.kind === "boss" ? (e.bossType ?? "final") : e.kind;
  const strike = swing(e);
  const pulse = Math.sin(t * 5);
  const sw = sprite.naturalWidth,
    sh = sprite.naturalHeight;
  function part(
    l: number,
    top: number,
    r: number,
    b: number,
    dx = 0,
    dy = 0,
    scaleY = 1,
    scaleX = 1,
  ) {
    ctx.drawImage(
      sprite,
      l * sw,
      top * sh,
      (r - l) * sw,
      (b - top) * sh,
      x + (l + dx) * w,
      y + (top + dy) * h,
      (r - l) * w * scaleX,
      (b - top) * h * scaleY,
    );
  }
  function columns(offset: (u: number) => number) {
    const count = Math.ceil(w / 2);
    for (let i = 0; i < count; i++)
      part(i / count, 0, (i + 1) / count, 1, 0, offset((i + 0.5) / count));
  }
  function rows(offset: (v: number) => number, top = 0, bottom = 1) {
    const n = Math.ceil(((bottom - top) * h) / 2);
    const step = (bottom - top) / n;
    for (let i = 0; i < n; i++)
      part(
        0,
        top + i * step,
        1,
        top + (i + 1) * step,
        offset(top + (i + 0.5) * step),
      );
  }
  // Lift the returning foot and keep the supporting foot on the ground.
  function feet(hip: number, cuts: number[], phase: number, stride: number) {
    for (let i = 1; i < cuts.length; i++) {
      const sign = i % 2 === 1 ? 1 : -1;
      const lift = Math.max(0, -sign * Math.sin(phase));
      const travel = sign * Math.cos(phase) * stride;
      // On closely spaced feet, pin the inner edges to avoid tearing the belly.
      const joined =
        kind === "meadow" ||
        kind === "burrower" ||
        kind === "armored" ||
        kind === "rat";
      const left = cuts[i - 1]!,
        right = cuts[i]!;
      for (let j = 0; j < 6; j++) {
        const step = (1 - hip) / 6;
        const scale = 1 - 0.32 * lift;
        const dx = travel * Math.min(1, j / 4);
        const start = joined && left > 0 ? 0 : dx;
        const end = joined && right < 1 ? 0 : dx;
        part(
          left,
          hip + j * step,
          right,
          hip + (j + 1) * step,
          start,
          j * step * (scale - 1),
          scale,
          1 + (end - start) / (right - left),
        );
      }
    }
  }
  const phase =
    (((e.x - e.homeX) * Math.PI * 2) / w) *
    (e.kind === "boss" || kind === "rat" ? 1 : -1);
  const flap = Math.sin(t * (kind === "bat" ? 24 : 17));
  switch (kind) {
    case "flyer":
    case "bat":
    case "cloud-ray":
    case "water": {
      const beat =
        kind === "water"
          ? Math.sin(t * 7)
          : kind === "cloud-ray"
            ? Math.sin(t * 9)
            : flap;
      columns((u) => {
        const root = kind === "bat" ? 0.56 : 0.5;
        const span = Math.abs(u - root) / (u < root ? root : 1 - root);
        return (
          Math.max(0, (span - 0.35) / 0.65) *
          (0.12 + 0.31 * beat + (kind === "water" ? 0.1 * strike : 0))
        );
      });
      break;
    }
    case "fish":
      columns(
        (u) => Math.max(0, 1 - u / 0.32) * 0.21 * Math.sin(t * 16 - u * 4),
      );
      break;
    case "jellyfish":
      part(0, 0, 1, 0.45, 0, 0, 1 + 0.12 * strike + 0.06 * pulse);
      y += h * 0.45 * (0.12 * strike + 0.06 * pulse);
      rows((v) => (0.07 * Math.sin(t * 7 - v * 10) * (v - 0.45)) / 0.55, 0.45);
      break;
    case "pipe-flower":
      rows((v) => Math.max(0, 0.72 - v) * 0.14 * pulse);
      break;
    case "gust":
      rows((v) => 0.085 * Math.sin(t * 10 - v * 8) * (1 - v));
      break;
    case "storm-orb":
      columns(
        (u) =>
          (0.035 * Math.sin(t * 12) + 0.045 * strike) *
          Math.cos(u * Math.PI * 2),
      );
      break;
    case "spider":
      columns(
        (u) =>
          Math.max(0, Math.abs(u - 0.5) - 0.21) *
          0.38 *
          Math.sin(t * 14 + u * 19),
      );
      break;
    case "cannon":
      // Telescope the barrel into its housing on recoil.
      part(0, 0, 0.53, 1);
      part(
        0.53,
        0,
        1,
        1,
        0,
        -0.04 * pulse - 0.07 * strike,
        1,
        1 + 0.24 * strike,
      );
      break;
    case "dragon":
      columns(
        (u) =>
          Math.max(0, 0.45 - u) * 0.24 * Math.sin(t * 7 - u * 6) +
          Math.max(0, u - 0.58) * (-0.22 * strike + 0.06 * pulse),
      );
      break;
    case "golem": {
      const raised =
        e.specialAttackSeconds > 0
          ? Math.sin((Math.PI * e.specialAttackSeconds) / GOLEM_SLAM_SECONDS)
          : Math.max(0, strike);
      const impact = e.slamImpactSeconds / GOLEM_SLAM_IMPACT_SECONDS;
      const squash = 0.12 * impact + 0.05 * Math.max(0, strike);
      y += h * squash;
      h *= 1 - squash;
      columns(
        (u) =>
          Math.max(0, Math.abs(u - 0.5) - 0.22) *
          (-0.6 * raised + 0.09 * pulse),
      );
      break;
    }
    case "sky":
      columns((u) => Math.max(0, u - 0.65) * (0.2 * pulse - 0.48 * strike));
      break;
    case "thrower": {
      // The stone and raised hand occupy the upper left of the source.
      const arm = 0.32;
      for (let i = 0; i < 16; i++) {
        const v = i * 0.04;
        const pull =
          (0.115 * strike + 0.018 * pulse) *
          Math.min(1, Math.max(0, (0.58 - v) / 0.34));
        part(
          0,
          v,
          arm,
          v + 0.04,
          pull,
          0,
          1,
          v < 0.24 && pull < 0 ? 1 : 1 - pull / arm,
        );
      }
      part(arm, 0, 1, 0.64);
      part(0, 0.64, 1, 0.78);
      feet(0.78, [0, 0.5, 1], phase, 0.055);
      break;
    }
    case "walker":
    case "armored":
    case "burrower":
    case "rat": {
      const hip =
        kind === "rat"
          ? 0.82
          : kind === "armored"
            ? 0.76
            : kind === "walker"
              ? 0.72
              : 0.66;
      if (kind === "rat") {
        for (let i = 0; i < 10; i++)
          part(
            i * 0.026,
            0,
            (i + 1) * 0.026,
            hip,
            0,
            0.065 * pulse * (1 - i / 10),
          );
        part(0.26, 0, 1, hip);
      } else part(0, 0, 1, hip);
      const step =
        kind === "burrower"
          ? t * 15
          : kind === "rat"
            ? e.grounded
              ? phase * 2
              : Math.PI / 2
            : phase;
      feet(
        hip,
        kind === "armored"
          ? [0, 0.31, 0.66, 1]
          : kind === "rat"
            ? [0, 0.33, 0.59, 0.78, 1]
            : [0, 0.5, 1],
        step,
        kind === "walker" ? 0.095 : 0.05,
      );
      break;
    }
    case "meadow":
    case "mountains":
    case "final":
    case "dungeon": {
      const airborne =
        e.specialAttackSeconds > 0 &&
        (e.bossAttackMode === "jump" || e.bossAttackMode === "dive");
      const hip = kind === "meadow" ? 0.79 : 0.8;
      const lean = 0.018 * pulse - 0.105 * strike;
      if (airborne) {
        columns((u) => (u - 0.5) * 0.2 * Math.cos(t * 8));
      } else {
        rows((v) => lean * (1 - v / hip), 0, hip);
        feet(
          hip,
          kind === "meadow" ? [0, 0.22, 0.49, 0.75, 1] : [0, 0.57, 1],
          phase,
          0.054,
        );
      }
      break;
    }
  }
}
