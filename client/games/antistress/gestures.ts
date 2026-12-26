import type { Item } from "./items.js";
import {
  MathUtils,
  Raycaster,
  Vector2,
  Vector3,
  type PerspectiveCamera,
  type SkinnedMesh,
} from "three";

const clamp = MathUtils.clamp;
const right = new Vector3(6.3, 0, -3.8).normalize();
const axis = new Vector3(-right.z, 0, right.x);
const pivot = new Vector3(0, 1.24, 0);
type Sample = { x: number; y: number; t: number };

export function gestures(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  hero: SkinnedMesh,
  signal: AbortSignal,
) {
  const ray = new Raycaster();
  const offset = new Vector3();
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
  function fire(now: number) {
    const tool = selected!;
    count++;
    if (["storm", "disco", "bolt", "love"].includes(tool.id)) direction *= -1;
    vx = tool.push * direction;
    vy = tool.lift;
    tilt = -direction * tool.tilt;
    rest = 0;
    kick = 1;
    next = now + tool.interval;
    until = now + (tool.id === "ice" ? 1500 : tool.interval);
    state(tool.id);
    canvas.dataset.uses = String(count);
  }
  function stop() {
    if (heldId !== undefined && canvas.hasPointerCapture(heldId))
      canvas.releasePointerCapture(heldId);
    heldId = undefined;
  }
  function down(e: PointerEvent) {
    if (press || heldId !== undefined || e.button !== 0) return;
    hero.updateMatrixWorld(true);
    hero.computeBoundingSphere();
    ray.setFromCamera(
      new Vector2(
        (2 * e.clientX) / canvas.clientWidth - 1,
        1 - (2 * e.clientY) / canvas.clientHeight,
      ),
      camera,
    );
    const hit = ray.intersectObject(hero, false)[0];
    if (!hit?.face) return;
    const index = hero.geometry.attributes.skinIndex!.getX(hit.face.a);
    part = hero.skeleton.bones[index]!.name.replace(/^Eye[LR]$/, "Head");
    if (selected) {
      heldId = e.pointerId;
      canvas.setPointerCapture(heldId);
      direction = x > 0 ? -1 : 1;
      fire(performance.now());
      return;
    }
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
    if (press.held) {
      x = clamp(press.initialX + (p.x - start.x) * scale, -2, 2);
      y = clamp(press.initialY + (start.y - p.y) * scale, 0, 2.6);
      state("grab");
    }
  }
  function up(e: PointerEvent) {
    if (e.pointerId === heldId) return stop();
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
  window.addEventListener("resize", cancel, options);
  return {
    select(tool?: Item) {
      cancel(new Event("cancel"));
      lastTap = undefined;
      selected = tool;
      until = count = 0;
      canvas.dataset.uses = "0";
      if (canvas.dataset.motion === "ice") state("recover");
    },
    reset() {
      this.select();
      press = lastTap = undefined;
      x = y = vx = vy = angle = tilt = rest = kick = 0;
      part = "Body";
      state("idle");
    },
    get frozen() {
      return !!press || canvas.dataset.motion === "ice";
    },
    get busy() {
      return !!(tilt || angle || y || press);
    },
    update(seconds: number, now: number) {
      const dt = Math.min(seconds, 0.05);
      if (heldId !== undefined && now >= next) fire(now);
      const active = now < until;
      if (active && selected?.id === "ice")
        return { x, height: y, right, angle };
      if (!active && canvas.dataset.motion === "ice") state("recover");
      if (active && selected?.id === "gravity") vx = -x * 3;
      if (active && selected?.id === "storm")
        tilt = 1.52 * Math.sin(now * 0.016);
      if (press) {
        if (!press.swiping && !press.held && now - press.start.t >= 220) {
          press.held = true;
          state("grab");
        }
      } else {
        x += vx * dt;
        vy -= 15 * dt;
        y += vy * dt;
        if (y > 2.6) {
          y = 2.6;
          vy = -vy * 0.35;
        }
        if (y <= 0) {
          y = vy = 0;
          vx *= Math.exp(-10 * dt);
          rest += dt;
          if (rest > (Math.abs(tilt) > 1 ? 0.48 : 0.06)) tilt = 0;
        }
        angle = MathUtils.damp(angle, tilt, tilt ? 12 : 7, dt);
        if (!tilt && Math.abs(angle) < 0.004 && y === 0) {
          angle = vx = 0;
          if (!active && canvas.dataset.motion !== "idle") state("idle");
        }
        kick = Math.max(0, kick - dt * 3.5);
        const joint = hero.skeleton.getBoneByName(part)!;
        joint.rotation.z = -Math.sign(tilt) * kick * 0.42;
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
