import type { GameControls } from "./input.js";
import type { GameState } from "./game.js";

export type PlatformerSoundCue =
  | "jump"
  | "shot"
  | "golem-slam"
  | "stalactite-break"
  | "dragon-fireball"
  | "cannon-fire"
  | "sky-enemy-fire"
  | "hero-hurt"
  | "hero-defeat"
  | "flag"
  | "flag-fanfare"
  | "time-score"
  | "bonus-room"
  | "coin"
  | "mushroom"
  | "flower"
  | "brick-break"
  | "brick-bump"
  | "landing"
  | "cloud-bounce"
  | "checkpoint"
  | "extra-life"
  | "boss-intro"
  | "bonus-exit"
  | "pause"
  | "resume"
  | "game-over"
  | "enemy-defeat"
  | "stage"
  | "victory"
  | "boss-hurt"
  | "boss-defeat"
  | `boss-attack-${"charge" | "dive" | "jump" | "lightning" | "fire" | "snow" | "electric"}`
  | "boss-superattack";

export interface PlatformerSoundFrame {
  status: GameState["campaign"]["status"];
  level: number;
  ending: GameState["ending"];
  lives: number;
  checkpoint: number;
  timeBonusActive: boolean;
  timeBonusPoints: number;
  inBonusRoom: boolean;
  playerGrounded: boolean;
  playerJumpsUsed: number;
  playerHurtCooldown: number;
  shotsFired: number;
  golemSlamImpacts: number;
  stalactitesBroken: number;
  dragonFireballsFired: number;
  cannonShotsFired: number;
  skyEnemyShotsFired: number;
  enemyDefeats: number;
  remainingPickups: number;
  mushrooms: number;
  flowers: number;
  brokenBricks: number;
  brickBumps: number;
  cloudBounceWindow: number;
  bossIntroSeconds: number;
  bossHealth: number | null;
  bossAttack: GameState["enemies"][number]["bossAttackMode"] | null;
  bossSpecialAttackSeconds: number;
}

export function platformerSoundFrame(state: GameState): PlatformerSoundFrame {
  const boss = state.enemies.find(({ kind }) => kind === "boss");
  const defeatedBoss = state.defeatedEnemies.find(
    ({ kind }) => kind === "boss",
  );
  return {
    status: state.campaign.status,
    level: state.campaign.levelIndex,
    ending: state.ending,
    lives: state.campaign.lives,
    checkpoint: state.campaign.checkpointIndex,
    timeBonusActive: state.timeBonusActive,
    timeBonusPoints: state.timeBonusPoints,
    inBonusRoom: state.inSecretRoom,
    playerGrounded: state.player.grounded,
    playerJumpsUsed: state.player.jumpsUsed,
    playerHurtCooldown: state.hurtCooldown,
    shotsFired: state.shotsFired,
    golemSlamImpacts: state.golemSlamImpacts,
    stalactitesBroken: state.stalactitesBroken,
    dragonFireballsFired: state.dragonFireballsFired,
    cannonShotsFired: state.cannonShotsFired,
    skyEnemyShotsFired: state.skyEnemyShotsFired,
    enemyDefeats: state.enemyDefeats,
    remainingPickups:
      state.coinPickups.length + (state.pipeSecretRoom?.coins.length ?? 0),
    mushrooms: state.collectedGrowth.length,
    flowers: state.collectedFlowers.length,
    brokenBricks: state.brokenBricks.length,
    brickBumps: state.brickBumps,
    cloudBounceWindow: state.cloudBounceWindowSeconds,
    bossIntroSeconds: state.bossIntroSeconds,
    bossHealth: boss?.health ?? (defeatedBoss ? 0 : null),
    bossAttack: boss?.bossAttackMode ?? null,
    bossSpecialAttackSeconds: boss?.specialAttackSeconds ?? 0,
  };
}

export function platformerMusicTransition(
  previous: PlatformerSoundFrame,
  current: PlatformerSoundFrame,
): "stop" | "resume" | null {
  if (current.ending === "death" && previous.ending !== "death") return "stop";
  if (current.ending === "flag" && previous.ending !== "flag") return "stop";
  if (
    (current.status === "complete" || current.status === "game-over") &&
    current.status !== previous.status
  )
    return "stop";
  if (
    previous.ending === "death" &&
    current.ending !== "death" &&
    current.lives > 0 &&
    current.status === "playing"
  )
    return "resume";
  if (current.level !== previous.level && current.status === "playing")
    return "resume";
  return null;
}

const BOSS_ATTACK_CUES: Record<
  Exclude<PlatformerSoundFrame["bossAttack"], null | "none">,
  PlatformerSoundCue
> = {
  charge: "boss-attack-charge",
  dive: "boss-attack-dive",
  jump: "boss-attack-jump",
  lightning: "boss-attack-lightning",
  fire: "boss-attack-fire",
  snow: "boss-attack-snow",
  electric: "boss-attack-electric",
};
export function createPlatformerSoundEventTracker() {
  let previous: PlatformerSoundFrame | undefined;
  let shotSoundedDuringHold = false;

  return {
    update(
      current: PlatformerSoundFrame,
      controls: Pick<GameControls, "shoot">,
    ): PlatformerSoundCue[] {
      const events: PlatformerSoundCue[] = [];
      if (previous) {
        if (current.playerJumpsUsed > previous.playerJumpsUsed)
          events.push("jump");
        if (current.golemSlamImpacts > previous.golemSlamImpacts)
          events.push("golem-slam");
        if (current.stalactitesBroken > previous.stalactitesBroken)
          events.push("stalactite-break");
        if (current.dragonFireballsFired > previous.dragonFireballsFired)
          events.push("dragon-fireball");
        if (current.cannonShotsFired > previous.cannonShotsFired)
          events.push("cannon-fire");
        if (current.skyEnemyShotsFired > previous.skyEnemyShotsFired)
          events.push("sky-enemy-fire");

        if (!controls.shoot) shotSoundedDuringHold = false;
        else if (
          current.shotsFired > previous.shotsFired &&
          !shotSoundedDuringHold
        ) {
          events.push("shot");
          shotSoundedDuringHold = true;
        }

        if (current.ending === "death" && previous.ending !== "death")
          events.push("hero-defeat");
        if (current.ending === "flag" && previous.ending !== "flag")
          events.push("flag");
        if (current.timeBonusActive && !previous.timeBonusActive)
          events.push("flag-fanfare");
        if (current.inBonusRoom && !previous.inBonusRoom)
          events.push("bonus-room");
        if (!current.inBonusRoom && previous.inBonusRoom)
          events.push("bonus-exit");
        if (current.status === "paused" && previous.status !== "paused")
          events.push("pause");
        if (current.status === "playing" && previous.status === "paused")
          events.push("resume");
        if (current.status === "game-over" && previous.status !== "game-over")
          events.push("game-over");
        if (current.playerGrounded && !previous.playerGrounded)
          events.push("landing");
        if (current.cloudBounceWindow > previous.cloudBounceWindow)
          events.push("cloud-bounce");
        if (
          current.playerHurtCooldown > 0 &&
          previous.playerHurtCooldown <= 0 &&
          current.ending !== "death"
        )
          events.push("hero-hurt");
        if (current.mushrooms > previous.mushrooms) events.push("mushroom");
        if (current.flowers > previous.flowers) events.push("flower");
        if (current.brokenBricks > previous.brokenBricks)
          events.push("brick-break");
        if (current.brickBumps > previous.brickBumps) events.push("brick-bump");
        if (current.checkpoint > previous.checkpoint) events.push("checkpoint");
        if (current.lives > previous.lives) events.push("extra-life");
        if (current.bossIntroSeconds > 0 && previous.bossIntroSeconds <= 0)
          events.push("boss-intro");
        if (current.remainingPickups < previous.remainingPickups)
          events.push("coin");
        if (current.enemyDefeats > previous.enemyDefeats) {
          if (previous.bossHealth !== null && current.bossHealth === 0)
            events.push("boss-defeat");
          else events.push("enemy-defeat");
        }
        if (
          previous.bossHealth !== null &&
          current.bossHealth !== null &&
          current.bossHealth < previous.bossHealth
        ) {
          if (current.bossHealth > 0) events.push("boss-hurt");
        }
        if (
          current.bossAttack &&
          current.bossAttack !== "none" &&
          current.bossAttack !== previous.bossAttack
        )
          events.push(BOSS_ATTACK_CUES[current.bossAttack]);
        if (
          current.bossSpecialAttackSeconds > 0 &&
          previous.bossSpecialAttackSeconds <= 0
        )
          events.push("boss-superattack");
        const scoreTicks =
          (current.timeBonusActive || previous.timeBonusActive) &&
          current.timeBonusPoints > previous.timeBonusPoints
            ? Math.floor(current.timeBonusPoints / 100) -
              Math.floor(previous.timeBonusPoints / 100)
            : 0;
        for (let tick = 0; tick < scoreTicks; tick += 1)
          events.push("time-score");
        if (current.level !== previous.level) events.push("stage");
        if (current.status === "complete" && previous.status !== "complete")
          events.push("victory");
      }
      if (!controls.shoot) shotSoundedDuringHold = false;
      previous = current;
      return events;
    },
  };
}
