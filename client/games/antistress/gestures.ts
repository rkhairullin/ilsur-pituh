import { bathEffect, type BathEffect } from "./bath.js";
import { profile } from "./studio/index.js";
import { crushes, drops } from "./heavy.js";
import { Absurdity } from "./absurdity.js";
import { attacks } from "./arsenal.js";
import { palm, items, type Item } from "./items.js";
import {
  Box3,
  MathUtils,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  type PerspectiveCamera,
  type SkinnedMesh,
} from "three";

import {
  winterNames,
  WinterState,
  winterItem,
  type WinterCombo,
} from "./winter.js";
const clamp = MathUtils.clamp;
const right = new Vector3(6.3, 0, -3.8).normalize();
const axis = new Vector3(-right.z, 0, right.x);
const pivot = new Vector3(0, 1.24, 0);
type Sample = { x: number; y: number; t: number };

const ground = new Plane(new Vector3(0, 1, 0), 0);
const origin = new Vector3(-0.45, 0, 0);
export type Charge = { point: Vector3; deadline: number; velocity?: Vector3 };
export type Spot = { part: string; point: Vector3 };
export type MachineRun = {
  heldMixer?: boolean;
  mixerRelease?: number;
  id: string;
  start: number;
  end: number;
  reaction?: { kind: BathEffect; id: string; at: number; end: number };
  flinch?: { at: number; dir: number };
};
export type Shot = {
  tapped?: boolean;
  combo?: WinterCombo;
  glass?: boolean;
  bathX?: number;
  spot?: Spot;
  tool: Item;
  target: Vector3;
  hero: boolean;
  dir: number;
  at: number;
};
const times: Record<string, number> = {
  pee: 0,
  penis: 335,
  dildo: 390,
  poop: 320,
  slipper: 240,
  egg: 220,
  melon: 380,
  love: 280,
  bat: 115,
  pan: 95,
};
export function flight(id: string) {
  const holiday = winterItem(id);
  if (holiday) return holiday[1];
  if (drops.has(id)) return 485;
  if (id === "skate" || id === "chopper") return 440;
  const a = attacks.get(id);
  if (a)
    return Math.min(
      a.interval * 0.65,
      a.action === "drive"
        ? 520
        : a.action === "rain"
          ? 410
          : a.category === "hands" || a.category === "guns"
            ? 85
            : 255,
    );
  return times[id] ?? (items.find((i) => i.id === id)?.hint ? 210 : 0);
}
export function gestures(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  hero: SkinnedMesh,
  signal: AbortSignal,
  clock = () => performance.now(),
  reward: (id: string) => void = () => {},
  react: (id: string, spot?: Spot, combo?: WinterCombo) => void = () => {},
  cue: (id: string) => void = () => {},
  onFull?: () => void,
) {
  const winter = new WinterState();
  let volleys = 0;
  let crushedAt = -Infinity,
    wideStart = -Infinity,
    wideEnd = -Infinity;
  let meter = new Absurdity(onFull);
  function register(id: string, now: number, combo?: WinterCombo) {
    if (!meter.hit(id, now, combo && winterNames[combo]) || combo) return;
    frozenUntil = 0;
    vy = 11;
    tilt = 1.55;
    rest = 0;
    cue("spring");
  }
  const ray = new Raycaster();
  const offset = new Vector3();
  let millThrow: { after: number; speed: number } | undefined;
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    angle = 0,
    tilt = 0,
    rest = 0,
    kick = 0;
  let part = "Body",
    lastTap: Sample | undefined;
  let press:
    | {
        id: number;
        start: Sample;
        samples: Sample[];
        swiping: boolean;
        held: boolean;
        initialX: number;
        initialY: number;
        scale: number;
      }
    | undefined;
  const sample = (e: PointerEvent) => ({
    x: e.clientX,
    y: e.clientY,
    t: e.timeStamp,
  });
  const state = (name: string) => {
    canvas.dataset.motion = name;
    canvas.dataset.part = part;
  };
  let selected: Item | undefined,
    heldId: number | undefined,
    next = 0,
    until = 0,
    direction = 1,
    count = 0;
  const charges: Charge[] = [];
  const blasts: Vector3[] = [];
  const placement = new Vector3();
  const contact = new Vector3();
  const shots: Shot[] = [];
  const hits: Shot[] = [];
  const pending: Shot[] = [];
  // A late impact must not restart a dance after release or a second press.
  let heldShot: Shot | undefined;
  let pressedAt = 0,
    danceEnd = 0;
  const holdingDance = () =>
    heldId !== undefined && (selected?.id === "disco" || !!heldShot);

  const danceTool = (id: string) =>
    attacks.get(id)?.action === "dance" ||
    ["mic", "party", "pole"].includes(id);
  const aim = new Vector3();
  let onHero = false,
    startX = 0,
    startY = 0,
    drag = 0,
    pull = false;
  let spring: Vector3 | undefined;
  let storm: Vector3 | undefined;
  let pose = "",
    poseEnd = 0;
  const rainEnds = new Map<string, number>();
  let windSound = "storm",
    danceSound = "disco",
    loveSound = "love";
  let dance = false,
    charm = 0,
    stun = 0,
    wind = 0,
    bounce = 0,
    frozenUntil = 0;
  const puddles: Vector3[] = [];
  function spot() {
    const bone = hero.skeleton.getBoneByName(part)!;
    return {
      part,
      point: bone.worldToLocal(
        hero
          .localToWorld(contact.clone())
          .addScaledVector(ray.ray.direction, -0.095),
      ),
    };
  }
  const bathBox = new Box3(),
    bathCenter = new Vector3(),
    bathSize = new Vector3(3.25, 1.84, 1.8);
  let dirty = false,
    brokenBathX: number | undefined;
  function holdMachinePose() {
    hero.position.copy(origin).addScaledVector(right, x);
    hero.rotation.set(0, 0.09, 0);
    return { x, height: 0, right, angle: 0 };
  }
  function bathBounds() {
    bathCenter.copy(origin).addScaledVector(right, x);
    bathCenter.y = 0.92;
    bathCenter.z += 0.29;
    return bathBox.setFromCenterAndSize(bathCenter, bathSize);
  }
  function clearBathEffects() {
    spring = storm = undefined;
    pose = "";
    dance = false;
    frozenUntil = poseEnd = charm = stun = wind = bounce = 0;
  }
  function destroyBath(keepPointer = false) {
    clearBathEffects();
    machine = undefined;
    brokenBathX = x;
    cue("glass");
    dirty = true;
    if (!keepPointer) stop();
    y = vx = vy = tilt = angle = rest = kick = until = 0;
  }
  function breakBath(id: string, now: number) {
    destroyBath();
    reward(id);
    register(id, now);
    state("idle");
  }
  function bathReaction(
    run: MachineRun,
    shot: Shot,
    kind: BathEffect,
    now: number,
  ) {
    const id = shot.tool.id;
    clearBathEffects();
    register(id, now);
    reward(id);
    react(id, shot.spot);
    const end =
      now + (kind === "dance" ? 4500 : kind === "splash" ? 650 : 2100);
    pose = id;
    poseEnd = end;
    run.reaction = { kind, id, at: now, end };
    run.flinch = undefined;
    if (kind === "freeze" || kind === "pause" || kind === "bind")
      frozenUntil = end;
    else {
      shot.bathX = x;
      cue("splash");
      run.flinch = { at: now, dir: shot.dir };
    }
    if (kind === "warp") x = x >= 0 ? -1.25 : 1.25;
    if (kind === "dizzy") stun = end;
    if (kind === "dance") {
      danceEnd = end;
      dance = true;
      danceSound = ["party", "mic", "clown", "alien"].includes(id)
        ? id
        : "disco";
    }
    if (kind === "hearts") {
      charm = end;
      loveSound = id === "dream" ? id : "love";
    }
    if (kind === "bob") spring = new Vector3(x, 0, 0);
    if (id === "storm" || id === "vortex") {
      storm = new Vector3(x, 0, 0);
      wind = end;
      windSound = id;
    }
    state(id);
  }
  function impact(shot: Shot, now: number) {
    hits.push(shot);
    if (flight(shot.tool.id) && shot.tool.id !== "cork") cue(shot.tool.id);
    if (["shower", "bananas"].includes(shot.tool.id))
      rainEnds.set(shot.tool.id, now + 1535);
    const { tool, target, dir } = shot;
    const id = tool.id;
    const a = attacks.get(id),
      action = a?.action;
    if (machine?.id === "mudBath") {
      const kind = bathEffect(id);
      if (
        kind === "dance" &&
        id !== "disco" &&
        shot !== heldShot &&
        !shot.tapped
      )
        return;
      const world = origin
        .clone()
        .addScaledVector(right, target.x)
        .addScaledVector(axis, target.z);
      world.y = target.y;
      const distance = bathBounds().distanceToPoint(world);
      const contact = shot.glass || shot.hero || distance < 0.05;
      if (
        kind === "collapse" ||
        (kind === "blast" && (contact || distance <= 1.35)) ||
        (kind === "break" &&
          (contact ||
            ((drops.has(id) || action === "drive") &&
              Math.abs(target.x - x) < 1.65)))
      )
        breakBath(id, now);
      else if (
        kind !== "break" &&
        kind !== "blast" &&
        (contact || id === "disco")
      ) {
        // A hit on the tank also reaches its occupant through the liquid.
        shot.hero = true;
        bathReaction(machine, shot, kind, now);
        return;
      }
      shot.hero = false;
      return;
    }
    if (
      a &&
      (a.category === "bombs" ||
        action === "blast" ||
        action === "spread" ||
        action === "rain" ||
        action === "drive")
    ) {
      const radius =
        action === "drive"
          ? 1.1
          : action === "spread"
            ? 0.85
            : 0.85 + Math.abs(a.push) * 0.13;
      if (
        Math.hypot(x - target.x, Math.max(0, Math.abs(y + 1 - target.y) - 1)) <
        radius
      )
        shot.hero = true;
    }
    if (
      action === "slip" ||
      id === "oil" ||
      id === "bananas" ||
      tool.id === "egg"
    ) {
      puddles.push(target);
      if (puddles.length > 5) puddles.shift();
    }
    if (
      id === "apocalypse" ||
      (id === "peach" && Math.hypot(target.x - x, target.y - y - 1) < 2)
    )
      shot.hero = true;
    if (!shot.hero && !(tool.id === "bolt" && Math.abs(x - target.x) < 0.95))
      return;
    if (danceTool(id) && shot !== heldShot && !shot.tapped) return;
    if (press) cancel(new Event("cancel"));
    reward(id);
    shot.combo = winter.hit(id, tool.category, now);
    react(id, shot.spot, shot.combo);
    if (id === "party" || id === "mic") {
      danceSound = id;
      dance = true;
      danceEnd = now + (id === "party" ? 5200 : 1800);
    }
    if (id === "vortex") {
      windSound = id;
      storm = target.clone();
      wind = now + 1900;
    }
    if (id === "ring") stun = now + 1300;
    if (id === "closet") {
      dance = false;
      charm = wind = 0;
      storm = undefined;
      stun = now + 920;
    }
    if (tool.id === "love" || id === "dream") {
      loveSound = id;
      charm = now + 3200;
    }
    if (tool.id === "bolt")
      hero.skeleton.getBoneByName("Tail")!.rotation.z = 0.8;
    if (tool.id === "pan") stun = now + 1200;
    if (id === "cuffs" || id === "nails")
      frozenUntil = now + (id === "cuffs" ? 1700 : 540);
    else if (tool.id === "ice") frozenUntil = now + 1500;
    else frozenUntil = 0;
    if (a) {
      if (action === "freeze") {
        hero.scale.setScalar(1);
        frozenUntil = now + 350 + a.interval;
      }
      if (action === "stun" || action === "squash")
        stun = now + 900 + a.interval * 0.55;
      if (action === "teleport") x = x >= 0 ? -1.65 : 1.65;
      if (action === "dance") {
        dance = true;
        danceSound = id;
        danceEnd = now + 2 * a.interval;
      }
    }
    crushedAt = crushes(id) ? now : -Infinity;
    if (crushes(id)) {
      dance = false;
      charm = wind = 0;
      storm = undefined;
      stun = now + 950;
    }
    pose = id;
    poseEnd = now + 1800;

    volleys = id === "salute" ? 2 : 0;
    vx = tool.push * dir * (winter.salad > now ? 0.42 : 1);
    vy = tool.lift;
    switch (shot.combo) {
      case "caramel":
        vx = dir * 11;
        vy = 10;
        break;
      case "sorbet":
        frozenUntil = now + 2400;
        vx = 0;
        vy = 0;
        break;
      case "quench":
        frozenUntil = 0;
        vy = 6;
        vx = -dir * 3;
        break;
      case "finale":
        vy = 11;
        cue("skyRocket");
        break;
      case "charge":
        vy = 8;
        stun = now + 1650;
        break;
      case "avalanche":
        vx = 12 * dir;
        vy = 6;
        break;
      case "shatter":
        vy = 8;
        cue("snowRoll");
        break;
      case "rinse":
        vy = 5;
        break;
      case "steam":
        vy = 7;
        break;
    }
    tilt = -dir * (action === "drive" || action === "slip" ? 1.54 : tool.tilt);
    rest = 0;
    kick = 1;
    until = now + tool.interval;
    state(tool.id);
    register(id, now, shot.combo);
  }
  let machine: MachineRun | undefined;
  function fire(now: number) {
    const tool = selected!;
    const id = tool.id;
    next = now + tool.interval;
    const inBath = machine?.id === "mudBath";
    const glass = inBath && ray.ray.intersectsBox(bathBounds());
    if (inBath && ["spring", "storm", "disco", "mudBath"].includes(id)) {
      if (id === "spring") cue(id);
      next = Infinity;
      impact(
        {
          tool,
          glass,
          target: aim.clone(),
          hero: onHero,
          dir: direction,
          at: now,
        },
        now,
      );
      canvas.dataset.uses = String(++count);
      return;
    }
    if (
      [
        "mudBath",
        "acidBath",
        "mixer",
        "press",
        "grinder",
        "washer",
        "cryo",
      ].includes(id)
    ) {
      next = Infinity;
      if (!onHero && !glass) return;
      if (inBath) {
        if (bathEffect(id) === "crush") destroyBath(id === "mixer");
        else {
          clearBathEffects();
          dirty = true;
          cue("splash");
        }
        pending.length = charges.length = 0;
      }
      if (id === "washer") {
        dirty = false;
        winter.hit(id, tool.category, now);
        pending.length = charges.length = 0;
      }
      if (id === "cryo") winter.sparkUntil = 0;
      machine = { id, start: now, end: now + tool.interval };
      if (id === "mixer") machine.heldMixer = true;
      releaseCrush();
      dance = false;
      frozenUntil = poseEnd = charm = stun = wind = 0;
      storm = undefined;
      y = vx = vy = angle = tilt = rest = kick = 0;
      reward(id);
      react(id, onHero ? spot() : undefined);
      register(id, now);
      state(id);
    } else if (id === "grenade") {
      if (charges.length >= 6) return;
      charges.push({ point: placement.clone(), deadline: now + 1500 });
    } else if (id === "spring") {
      spring = aim.clone().setY(0).setZ(0);
      next = Infinity;
    } else if (id === "storm") {
      windSound = id;
      storm = aim.clone().setY(0).setZ(0);
      wind = now + 2200;
    } else if (id === "disco") {
      danceSound = id;
      dance = true;
      danceEnd = now + 8000;
      next = Infinity;
    } else {
      const target = aim.clone();
      if (onHero) target.copy(hero.localToWorld(contact.clone()).sub(origin));
      if (onHero) target.set(target.dot(right), target.y, target.dot(axis));
      if (id === "gravity" && !onHero) next = Infinity;

      const shot = {
        glass,
        tool,
        spot: onHero ? spot() : undefined,
        target,
        hero: onHero,
        dir: direction,
        at: now + flight(id),
      };
      if (inBath ? bathEffect(id) === "dance" : danceTool(id)) {
        heldShot = shot;
        next = Infinity;
      }
      if (tool.category === "cars" || drops.has(id)) {
        if (now >= wideEnd) wideStart = now;
        wideEnd = shot.at + (id === "train" || id === "chopper" ? 1700 : 1250);
        cue(id + "-approach");
      }
      if (id === "fireGoat") cue("fireGoat-approach");
      if (id === "cork") cue(id);
      shots.push(shot);
      if (shot.at === now) impact(shot, now);
      else pending.push(shot);
    }
    if (!flight(id) && !["storm", "disco", "pee"].includes(id)) cue(id);
    if (id === "disco" && dance) react(id);
    if (id === "spring" || id === "storm" || (id === "disco" && dance))
      register(id, now);
    canvas.dataset.uses = String(++count);
  }
  const wall = new Plane().setFromNormalAndCoplanarPoint(axis, origin);
  const cursor = new Vector3();
  function aimAt(e: PointerEvent) {
    ray.setFromCamera(
      new Vector2(
        (2 * e.clientX) / canvas.clientWidth - 1,
        1 - (2 * e.clientY) / canvas.clientHeight,
      ),
      camera,
    );
    ray.ray.intersectPlane(wall, cursor);
    cursor.sub(origin);
    aim.set(cursor.dot(right), cursor.y, 0);
  }
  const settleMs = 480;
  function danceWeight(now: number) {
    if (holdingDance()) return 1;
    const end = dance ? danceEnd : pose === "pole" ? poseEnd : 0;
    return MathUtils.smoothstep(end - now, 0, settleMs);
  }
  function stop(mode: "tap" | "release" | "cancel" = "cancel") {
    const tap = mode === "tap";
    const controlled = holdingDance();
    if (tap && heldShot) heldShot.tapped = true;
    if (heldId !== undefined && canvas.hasPointerCapture(heldId))
      canvas.releasePointerCapture(heldId);
    heldId = undefined;
    heldShot = undefined;
    pull = false;
    if (machine?.heldMixer) {
      if (mode !== "cancel") {
        const now = clock();
        // Past the sustained section, rejoin the original motor rundown.
        // A new run switches audio sources, keeping the blade clock continuous.
        if (now - machine.start > 2000) {
          machine = {
            ...machine,
            heldMixer: false,
            mixerRelease: now,
            end: now + 2000,
          };
        } else machine.heldMixer = false;
        return;
      }
      machine = undefined;
      state("idle");
    }
    if (tap || !controlled) return;
    if (mode === "release") {
      const end = clock() + settleMs;
      if (dance) danceEnd = end;
      if (machine?.reaction?.kind === "dance") machine.reaction.end = end;
      if (pose === "pole" && poseEnd > 0) poseEnd = end;
      return;
    }
    if (machine?.reaction?.kind === "dance") {
      machine.reaction = undefined;
      clearBathEffects();
      state("mudBath");
    } else if (dance || (pose === "pole" && poseEnd > 0)) {
      dance = false;
      poseEnd = until = 0;
      state("recover");
    }
  }
  function releaseCrush() {
    millThrow = undefined;
    crushedAt = -Infinity;
    if (pose === "closet") poseEnd = 0;
  }
  function down(e: PointerEvent) {
    if (machine && machine.id !== "mudBath") return;
    if (press || heldId !== undefined || e.button !== 0) return;
    hero.updateMatrixWorld(true);
    hero.computeBoundingSphere();
    aimAt(e);
    pressedAt = e.timeStamp;
    startX = e.clientX;
    startY = e.clientY;
    drag = 0;
    const hit = ray.intersectObject(hero, false)[0];
    if (selected?.id === "grenade") {
      if (hit || (machine && ray.ray.intersectsBox(bathBounds())))
        placement
          .copy(origin)
          .addScaledVector(right, x)
          .addScaledVector(axis, 1.1);
      else {
        if (!ray.ray.intersectPlane(ground, placement)) return;
        const local = placement.clone().sub(origin);
        if (
          Math.abs(local.dot(right)) > 3.35 ||
          Math.abs(local.dot(axis)) > 2.75
        )
          return;
      }
      heldId = e.pointerId;
      canvas.setPointerCapture(heldId);
      fire(clock());
      return;
    }
    if (selected) {
      if (!hit && (Math.abs(aim.x) > 3.65 || aim.y > 5.2 || aim.y < -1.6))
        return;
      onHero = !!hit;
      if (hit) {
        contact.copy(hero.worldToLocal(hit.point.clone()));
        part = hero.skeleton.bones[
          hero.geometry.attributes.skinIndex!.getX(hit.face!.a)
        ]!.name.replace(/^Eye[LR]$/, "Head");
      }
      aim.clamp(new Vector3(-3.3, 0, 0), new Vector3(3.3, 4.4, 0));
      heldId = e.pointerId;
      canvas.setPointerCapture(heldId);
      direction = x > 0 ? -1 : 1;
      pull = !machine && selected.id === "gravity" && onHero;
      if (["love", "melon"].includes(selected.id)) next = Infinity;
      else fire(clock());
      return;
    }
    if (!hit?.face) return;
    contact.copy(hero.worldToLocal(hit.point.clone()));
    const index = hero.geometry.attributes.skinIndex!.getX(hit.face.a);
    part = hero.skeleton.bones[index]!.name.replace(/^Eye[LR]$/, "Head");
    releaseCrush();
    if (!machine) frozenUntil = 0;

    const start = sample(e);
    const depth = -hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const scale =
      (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) /
      canvas.clientHeight;
    press = {
      id: e.pointerId,
      start,
      samples: [start],
      swiping: false,
      held: false,
      initialX: x,
      initialY: y,
      scale,
    };
    canvas.setPointerCapture(e.pointerId);
    state("pressed");
  }
  function move(e: PointerEvent) {
    if (charm > clock() && heldId === undefined) aimAt(e);
    if (heldId === e.pointerId) {
      const id = selected!.id;
      const dx = e.clientX - startX;
      drag = Math.hypot(dx, e.clientY - startY);
      if (drag < 8) return;
      direction = dx < 0 ? -1 : 1;
      if (selected!.category === "hands" || selected!.category === "melee") {
        if (onHero && !machine) {
          vx = direction * selected!.push;
          tilt = -direction * selected!.tilt;
        }
        for (const shot of pending)
          if (shot.tool.id === id) shot.dir = direction;
        return;
      }
      aimAt(e);
      aim.clamp(new Vector3(-3.3, 0, 0), new Vector3(3.3, 4.5, 0));
      if (id === "storm" && storm) storm.x = aim.x;
      if (
        attacks.has(id) ||
        ["egg", "melon", "love", "pistol", "ice", "bolt", "pee"].includes(id)
      ) {
        hero.updateMatrixWorld(true);
        hero.computeBoundingSphere();
        const hit = ray.intersectObject(hero, false)[0];
        onHero = !!hit;
        if (hit?.face) {
          contact.copy(hero.worldToLocal(hit.point.clone()));
          part = hero.skeleton.bones[
            hero.geometry.attributes.skinIndex!.getX(hit.face.a)
          ]!.name.replace(/^Eye[LR]$/, "Head");
        }
      }
      return;
    }
    if (!press || press.id !== e.pointerId) return;
    const p = sample(e),
      { start, samples, scale } = press;
    if (!press.swiping && p.t - start.t >= 220) press.held = true;
    if (!press.held && Math.hypot(p.x - start.x, p.y - start.y) >= 10)
      press.swiping = true;
    // A flick after a stationary hold can arrive as a single move.
    const previous = samples.at(-1)!;
    if (p.t - previous.t > 110) samples.push({ ...previous, t: p.t - 110 });
    samples.push(p);
    while (samples.length > 1 && samples[0]!.t < p.t - 110) samples.shift();
    if (press.held && !machine) {
      x = clamp(press.initialX + (p.x - start.x) * scale, -2, 2);
      y = clamp(press.initialY + (start.y - p.y) * scale, 0, 2.6);
      state("grab");
    }
  }
  function up(e: PointerEvent) {
    if (e.pointerId === heldId) {
      move(e);
      const id = selected!.id;
      if (["love", "melon"].includes(id)) fire(clock());
      if (drag >= 8 && id === "grenade" && count > 0) {
        const bomb = charges.at(-1);
        if (bomb)
          bomb.velocity = right
            .clone()
            .multiplyScalar(
              clamp(((e.clientX - startX) * 14) / canvas.clientHeight, -8, 8),
            )
            .setY(4);
      }
      if (pull) {
        vx = direction * 5;
        vy = 3;
        tilt = -direction * 1.3;
      }
      stop(e.timeStamp - pressedAt < 300 ? "tap" : "release");
      return;
    }
    if (!press || press.id !== e.pointerId) return;
    move(e);
    const { start, samples, scale, held, swiping } = press;
    press = undefined;
    const end = sample(e),
      from = held ? samples[0]! : start;
    const dx = end.x - from.x,
      dy = from.y - end.y;
    const speed = (scale * 1000) / Math.max(32, end.t - from.t);
    const dir =
      (swiping || held) && dx
        ? Math.sign(dx)
        : end.x < canvas.clientWidth / 2
          ? 1
          : -1;
    if (machine?.id === "mudBath") {
      const target = hero.localToWorld(contact.clone()).sub(origin);
      target.set(target.dot(right), target.y, target.dot(axis));
      const shot = {
        tool: palm,
        target,
        hero: true,
        dir,
        at: clock(),
        spot: spot(),
      };
      shots.push(shot);
      cue("hand");
      impact(shot, shot.at);
      return;
    }
    const double =
      lastTap &&
      end.t - lastTap.t < 320 &&
      Math.hypot(end.x - lastTap.x, end.y - lastTap.y) < 45;
    lastTap = undefined;
    if (held) {
      vx = clamp(dx * speed, -8, 8);
      vy = clamp(dy * speed, -9, 9);
      tilt = -dir * 1.48;
      state("throw");
    } else if (swiping) {
      vx = clamp(dx * speed, -7, 7);
      vy = clamp(2 + dy * speed, -6, 8);
      tilt = -dir * 1.42;
      state("swipe");
    } else {
      if (!double) lastTap = end;
      vx = dir * (double ? 3 : 0.85);
      vy = double ? 4 : 1.35;
      tilt = -dir * (double ? 1.5 : 0.24);
      state(double ? "double" : "tap");
    }
    if (!held) {
      const target = hero.localToWorld(contact.clone()).sub(origin);
      target.set(target.dot(right), target.y, target.dot(axis));
      shots.push({ tool: palm, target, hero: true, dir, at: clock() });
    }
    cue("hand");
    react("hand", spot());
    reward("hand");
    register("hand", clock());
    kick = 1;
    rest = 0;
  }
  function cancel(e: Event) {
    if (!("pointerId" in e) || e.pointerId === heldId) stop();
    if (!press || ("pointerId" in e && e.pointerId !== press.id)) return;
    if (canvas.hasPointerCapture(press.id))
      canvas.releasePointerCapture(press.id);
    press = undefined;
    lastTap = undefined;
    vx = vy = tilt = rest = 0;
    state("recover");
  }
  const options = { signal };
  canvas.addEventListener("pointerdown", down, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerup", up, options);
  canvas.addEventListener("pointercancel", cancel, options);
  canvas.addEventListener("lostpointercapture", cancel, options);
  window.addEventListener("visibilitychange", cancel, {
    signal,
    capture: true,
  });
  window.addEventListener("blur", cancel, options);
  window.addEventListener("resize", cancel);
  signal.addEventListener(
    "abort",
    () => window.removeEventListener("resize", cancel),
    { once: true },
  );
  return {
    charges,
    blasts,
    shots,
    hits,
    aim,
    winter,
    puddles,
    activeSounds(now: number) {
      const ids: string[] = [];
      for (const [id, end] of rainEnds) if (now < end) ids.push(id);
      if (storm) ids.push(windSound);
      if (dance) ids.push(danceSound);
      if (charm) ids.push(loveSound);
      if (charges.length) ids.push("grenade");
      if (this.icy) ids.push("ice");
      if (
        heldId !== undefined &&
        selected &&
        ["gravity", "bolt", "prism"].includes(selected.id)
      )
        ids.push(selected.id);
      if (
        (now < poseEnd && ["spa", "wand"].includes(pose)) ||
        (pose === "pole" && poseEnd > 0 && (now < poseEnd || holdingDance()))
      )
        ids.push(pose);
      return ids;
    },
    get dodge() {
      return (
        pending.find(
          (s) =>
            s.hero &&
            (attacks.has(s.tool.id) ||
              ["melon", "egg", "bat", "pan", "slipper"].includes(s.tool.id)),
        )?.dir ?? 0
      );
    },
    get spring() {
      return spring;
    },
    get storm() {
      return storm;
    },
    danceWeight,
    get danceProp() {
      if (dance && danceSound === "mic") return "mic";
      if (pose === "pole" && poseEnd > 0) return "pole";
      return undefined;
    },
    get dancing() {
      return dance;
    },
    get charmed() {
      return charm > 0;
    },
    get stunned() {
      return stun > 0;
    },
    knock(
      speed: number,
      hit?: { vy: number; reaction?: string; head?: boolean; mill?: boolean },
    ) {
      if (machine) return;
      releaseCrush();

      if (hit?.mill) millThrow = { after: 0.18, speed };
      vx = hit?.mill ? 0 : speed;
      vy = hit?.vy ?? 4;
      tilt = -Math.sign(speed) * 1.4;
      rest = 0;
      reward("impact");
      cue("hand");
      register("impact", clock());
      if (hit?.head)
        react("impact", { part: "Head", point: new Vector3(0.24, 0.21, 0.45) });
      else react(hit?.reaction ?? "impact");
      state("impact");
    },
    get grabbingObject() {
      return heldId !== undefined && selected!.id === "gravity" && !onHero;
    },
    get timeStopped() {
      return frozenUntil > 0 && pose === "time";
    },
    get icy() {
      return (
        frozenUntil > 0 &&
        pose !== "time" &&
        (machine?.reaction?.kind === "freeze" ||
          pose === "ice" ||
          attacks.get(pose)?.action === "freeze")
      );
    },
    get compression() {
      return bounce;
    },
    get aiming() {
      return (
        heldId !== undefined &&
        (selected!.id === "love" || selected!.id === "melon")
      );
    },
    select(tool?: Item) {
      cancel(new Event("cancel"));
      lastTap = undefined;

      selected = tool;
      until = count = 0;
      canvas.dataset.uses = "0";
      if (canvas.dataset.motion === "ice") state("recover");
    },
    get meter() {
      return meter;
    },
    get dirty() {
      return dirty;
    },
    takeBrokenBath() {
      const at = brokenBathX;
      brokenBathX = undefined;
      return at;
    },
    get machine() {
      return machine;
    },
    reset() {
      Object.assign(winter, new WinterState());
      volleys = 0;
      dirty = false;
      brokenBathX = undefined;
      machine = undefined;
      millThrow = undefined;
      meter = new Absurdity(onFull);
      this.select();
      charges.length =
        blasts.length =
        shots.length =
        hits.length =
        pending.length =
        puddles.length =
          0;
      rainEnds.clear();
      spring = storm = undefined;
      wideStart = wideEnd = crushedAt = -Infinity;
      poseEnd = 0;
      dance = false;
      charm = stun = wind = bounce = frozenUntil = 0;
      hero.scale.setScalar(1);
      press = lastTap = undefined;
      x = y = vx = vy = angle = tilt = rest = kick = 0;
      part = "Body";
      state("idle");
    },
    get frozen() {
      return !!press || frozenUntil > 0 || machine?.id === "cryo";
    },
    framing(now: number) {
      return (
        MathUtils.smoothstep(now - wideStart, 0, 275) *
        MathUtils.smoothstep(wideEnd - now, 0, 315)
      );
    },
    get busy() {
      return !!(tilt || angle || y || press);
    },
    update(seconds: number, now: number, realTime = now) {
      if (
        machine &&
        machine.id !== "mudBath" &&
        !machine.heldMixer &&
        now >= machine.end
      ) {
        machine = undefined;
        state("idle");
      }
      meter.update(now);
      if (machine && machine.id !== "mudBath") {
        blasts.length = 0;
        return holdMachinePose();
      }

      const dt = Math.min(seconds, 0.05);
      if (heldId !== undefined && now >= next) fire(now);
      blasts.length = 0;
      for (const shot of pending.filter((s) => s.at <= now)) {
        pending.splice(pending.indexOf(shot), 1);
        impact(shot, now);
      }
      for (const bomb of charges) {
        const v = bomb.velocity;
        if (!v) continue;
        v.y -= 15 * dt;
        bomb.point.addScaledVector(v, dt);
        const side = bomb.point.clone().sub(origin).dot(right);
        if (Math.abs(side) > 3) {
          bomb.point.addScaledVector(right, clamp(side, -3, 3) - side);
          v.addScaledVector(right, -1.64 * v.dot(right));
        }
        if (bomb.point.y < 0) {
          bomb.point.y = 0;
          v.y *= -0.44;
          v.multiplyScalar(0.75);
        }
      }
      while (charges.length && charges[0]!.deadline <= now) {
        const { point } = charges.shift()!;
        cue("blast");
        blasts.push(point);
        if (machine?.id === "mudBath") {
          if (bathBounds().distanceToPoint(point) <= 1.35)
            breakBath("blast", now);
          continue;
        }
        const local = point.clone().sub(origin);
        const dx = x - local.dot(right);
        const strength = 1 - Math.hypot(dx, local.dot(axis), y) / 4;
        if (strength <= 0) continue;
        if (press) cancel(new Event("cancel"));
        releaseCrush();

        until = frozenUntil = 0;
        vx = (dx < 0 ? -1 : 1) * 8 * strength;
        vy = 10 * strength;
        tilt = -Math.sign(vx) * 1.6;
        rest = 0;
        reward("blast");
        register("blast", now);
        react("blast");
        state("blast");
      }
      if (machine) {
        if (
          machine.reaction &&
          (machine.reaction.kind !== "dance" || !holdingDance()) &&
          now >= machine.reaction.end
        ) {
          machine.reaction = undefined;
          clearBathEffects();
          state("mudBath");
        }
        return holdMachinePose();
      }

      if (!holdingDance()) {
        if (now >= danceEnd) dance = false;
        if (pose === "pole" && now >= poseEnd) poseEnd = 0;
      }
      const { zap, singe } = winter.tick(now);
      if (zap) {
        cue("bolt");
        react("bolt", undefined);
        stun = Math.max(stun, now + 500);
        if (!press) {
          vy = Math.max(vy, 3.8);
          kick = 1;
          tilt = 0.42;
          rest = 0;
        }
      }
      if (singe) react(winter.heat >= 3 ? "scorch" : "singe");
      if (now >= stun) stun = 0;
      if (now >= charm) charm = 0;
      if (storm && now >= wind) {
        if (Math.abs(x - storm.x) < 2.6) {
          vx = x < storm.x ? -6 : 6;
          vy = 4;
          tilt = -Math.sign(vx) * 1.45;
          rest = 0;
        }
        storm = undefined;
      }
      if (now >= frozenUntil) frozenUntil = 0;
      bounce = Math.max(0, bounce - dt * 5);
      const active = now < until || dance || !!storm || !!charm || pull;
      if (frozenUntil && !press) return { x, height: y, right, angle };
      if (canvas.dataset.motion === "ice") state("recover");
      const effect = now < poseEnd ? attacks.get(pose) : undefined;
      hero.scale.setScalar(
        effect?.action === "grow"
          ? 1.32
          : effect?.action === "shrink" || (pose === "wand" && now < poseEnd)
            ? 0.55
            : 1,
      );
      if (effect && now < until && !press) {
        const phase = (now + effect.interval - until) / effect.interval;
        if (pose === "salute" && volleys > 0 && phase >= (3 - volleys) * 0.26) {
          vx = volleys === 2 ? -3 : 3;
          vy = volleys === 2 ? 5 : 8;
          tilt = vx * 0.45;
          volleys--;
        }
        if (pose === "mandarin" && phase < 0.51) {
          tilt = 0.42 * Math.sin(phase * 34);
          if (y < 0.035 && vy <= 0) vy = 1.58;
        }
        switch (effect.action) {
          case "hover":
            vy = (1.9 - y) * 5 + Math.sin(phase * 13);
            vx *= 0.94;
            tilt = Math.sin(phase * 7) * 0.32;
            break;
          case "shock":
            tilt = Math.sin(phase * 35) * 0.64;
            break;
          case "spin":
            tilt = Math.sin(phase * Math.PI * 3) * 1.6;
            break;
          case "burn":
            if (y < 0.1) vy = 3;
            tilt = Math.sin(phase * 18) * 0.48;
            break;
          case "peck":
            tilt = Math.sin(phase * 17) * 0.93;
            break;
          case "squash":
            if (!drops.has(pose)) hero.scale.x = 1 + 0.48 * (1 - phase);
            break;
        }
      }
      if (effect && now < until && !press) {
        const style = profile(pose);
        if (style) {
          const progress = 1 - (until - now) / effect.interval;
          const pulse = Math.sin(Math.PI * clamp(progress, 0, 1));
          if (style[0] === "swing" || style[0] === "jab") {
            hero.scale.set(
              1 + 0.16 * pulse,
              1 - 0.16 * pulse,
              1 + 0.06 * pulse,
            );
          } else if (style[0] === "rise") {
            hero.scale.set(1 - 0.12 * pulse, 1 + 0.19 * pulse, 1);
          } else if (style[0] === "pull") {
            hero.scale.x *= 1 + 0.28 * pulse;
            tilt *= 1 - 0.07 * pulse;
          } else if (style[2] === "zap") {
            angle += 0.08 * Math.sin(progress * 39) * pulse;
          } else if (style[0] === "wave" && effect.action === "gust") {
            tilt = Math.sin(progress * 8) * 0.94;
          } else if (style[0] === "flap" && effect.action === "peck") {
            vy = 2.6 * Math.cos(progress * 17);
          }
        }
      }
      if (stun) hero.scale.y = 1 - 0.36 * clamp((stun - now - 850) / 350, 0, 1);
      if (!press) {
        if (canvas.dataset.motion === "bolt" && now < until)
          tilt = Math.sin(now * 0.069) * 0.55;
        if (
          now < poseEnd ||
          (pose === "pole" && poseEnd > 0 && holdingDance())
        ) {
          if (pose === "spa") vy = (0.7 - y) * 4 + Math.sin(now * 0.015) * 1.6;
          if (pose === "pole") {
            vx = Math.cos(now * 0.012) * 4 * danceWeight(now);
            tilt = Math.sin(now * 0.012) * 1.4 * danceWeight(now);
          }
        }
        if (dance) {
          tilt = 0.34 * Math.sin(now * 0.012) * danceWeight(now);
          vy = 2.4 * Math.cos(now * 0.012) * danceWeight(now);
          state("disco");
        }
        if (charm) {
          vx = clamp((aim.x - x) * 4, -4, 4);
          tilt = -vx * 0.12;
          state("love");
        }
        if (storm && Math.abs(x - storm.x) < 2.6) {
          vx = (storm.x - x) * 5 + Math.sin(now * 0.009) * 4;
          vy = (1.65 - y) * 4 + Math.cos(now * 0.012) * 2;
          tilt = 1.52 * Math.sin(now * 0.016);
          if (canvas.dataset.motion !== "storm") react("storm");
          state("storm");
        }
        if (pull) {
          vx = (aim.x - x) * 9;
          vy = (Math.max(0.65, aim.y - 1) - y) * 9;
          tilt = 0.35;
          state("gravity");
        }
        if (spring && y < 0.24 && vy <= 0 && Math.abs(x - spring.x) < 1) {
          vy = 8.5;
          bounce = 1;
          tilt = 0.15;
          rest = 0;
          cue("spring");
          react("spring");
          state("spring");
        }
      }
      if (press) {
        if (!press.swiping && !press.held && realTime - press.start.t >= 220) {
          press.held = true;
          state("grab");
        }
      } else {
        if (millThrow && (millThrow.after -= dt) <= 0) {
          vx = millThrow.speed;
          millThrow = undefined;
        }
        x += vx * dt;
        vy -= meter.gravity * dt;
        y += vy * dt;
        if (y > 2.6) {
          y = 2.6;
          vy = -vy * 0.35;
        }
        if (y <= 0) {
          y = 0;
          vy = meter.rebound;
          if (
            (winter.snow > now ||
              winter.citrus > now ||
              puddles.some((p) => Math.abs(p.x - x) < 0.75)) &&
            Math.abs(vx) > 0.15
          ) {
            vx *= Math.exp(-dt);
            tilt = -Math.sign(vx) * 1.42;
          } else vx *= Math.exp(-10 * dt);
          rest += dt;
          if (rest > (Math.abs(tilt) > 1 ? 0.48 : 0.06)) tilt = 0;
        }
        angle = MathUtils.damp(angle, tilt, tilt ? 12 : 7, dt);
        if (!tilt && Math.abs(angle) < 0.004 && y === 0) {
          angle = 0;
          if (!active) vx = 0;
          if (!active && canvas.dataset.motion !== "idle") state("idle");
        }
        kick = Math.max(0, kick - dt * 3.5);
        const joint = hero.skeleton.getBoneByName(part)!;
        if (kick) joint.rotation.z = -Math.sign(tilt) * kick * 0.42;
      }
      const age = now - crushedAt;
      if (age < 1150 && !press) {
        // Compress against the floor, hold the silhouette, then overshoot.
        const amount =
          MathUtils.smoothstep(age, 0, 135) *
          (1 - MathUtils.smoothstep(age, 660, 980));
        const springBack =
          Math.sin(Math.PI * clamp((age - 900) / 250, 0, 1)) * 0.19;
        hero.scale.set(
          1 + 0.75 * amount - springBack * 0.38,
          1 - 0.89 * amount + springBack,
          1 + 0.32 * amount,
        );
        y = vy = vx = angle = tilt = 0;
      }
      // A wardrobe pins the feet first and springs back after the doors disappear.
      if (pose === "closet" && now < poseEnd && !press) {
        const since = now - (poseEnd - 1800);
        if (since < 1150) {
          const squash =
            MathUtils.smoothstep(since, 0, 135) *
            (1 - MathUtils.smoothstep(since, 660, 980));
          const rebound =
            0.19 * Math.sin(Math.PI * clamp((since - 900) / 250, 0, 1));
          hero.scale.set(
            1 + 0.75 * squash - rebound * 0.38,
            1 - 0.89 * squash + rebound,
            1 + 0.32 * squash,
          );
          x = clamp(x, -1.95, 1.95);
          y = vy = vx = angle = tilt = 0;
        }
      }
      // Leave space for the head as the bird turns onto its side.
      const limit = 2 - 0.8 * Math.abs(Math.sin(angle));
      if (Math.abs(x) > limit) {
        x = clamp(x, -limit, limit);
        if (x * vx > 0) vx *= -0.42;
      }
      // Rotate about the breast, lowering the centre as the bird lands on its side.
      hero.quaternion.setFromAxisAngle(axis, angle);
      hero.rotateY(0.09);
      hero.position.copy(right).multiplyScalar(x);
      hero.position.x -= 0.45;
      hero.position.y = y + 1.24 - 0.32 * Math.sin(angle) ** 2;
      hero.position.sub(offset.copy(pivot).applyQuaternion(hero.quaternion));
      return { x, height: y, right, angle };
    },
  };
}
