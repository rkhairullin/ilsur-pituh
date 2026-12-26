import { Group, Vector3, MathUtils } from "three";
import type { Profile } from "./kit.js";

type Animate = (
  id: string,
  at: Vector3,
  start: number,
  life: number,
  step: (model: Group, t: number) => void,
) => void;
type Beam = (from: Vector3, to: Vector3, now: number, life: number) => void;

export function perform(
  id: string,
  [mode]: Profile,
  end: Vector3,
  dir: number,
  start: number,
  duration: number,
  animate: Animate,
  beam: Beam,
) {
  const contact = start + duration;
  const from = end.clone();
  from.z = Math.max(0.97, end.z);
  const overhead = mode === "shower" || mode === "drop";
  const ranged = mode === "gun" || mode === "ray";
  const strike = mode === "jab" || mode === "rise" || mode === "swing";
  const spin = mode === "twirl" || mode === "orbit";
  const distance = mode === "rise" ? 1.15 : strike ? 2.6 : 4.2;
  const reach = id === "cannon" ? 1.35 : mode === "gun" ? 1.55 : 1;
  if (ranged) {
    from.set(-dir * (mode === "gun" ? 2.36 : 2.68), 1.75, 1.48);
    const muzzle = from.clone();
    muzzle.x += dir * reach;
    if (id === "cannon") muzzle.y += 0.22;
    const spread = ["shotgun", "sawn", "doublebarrel"].includes(id) ? 2 : 0;
    for (let i = -spread; i <= spread; i++) {
      const target = end.clone();
      target.y += i * 0.19;
      if (id === "cannon") {
        animate("cannonball", muzzle, start, duration, (ball, t) =>
          ball.position.lerpVectors(muzzle, target, t),
        );
      } else beam(muzzle, target, start, 115);
    }
    if (
      mode === "ray" &&
      ["arc", "taser", "tesla", "socket", "plasma"].includes(id)
    ) {
      for (let i = 0; i < 4; i++) {
        const p = muzzle.clone().lerp(end, i / 4),
          q = muzzle.clone().lerp(end, (i + 1) / 4);
        p.y += [0, 0.36, -0.28, 0.39][i]!;
        q.y += [0.36, -0.28, 0.39, 0][i]!;
        beam(p, q, start + 42, 144);
      }
    }
  }
  const count = mode === "shower" ? 5 : id === "flock" ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const offset = i - (count - 1) / 2;
    const life =
      mode === "orbit"
        ? 920
        : mode === "wave"
          ? 610
          : mode === "pull"
            ? 540
            : ranged
              ? 315
              : strike
                ? 245
                : mode === "blast"
                  ? 166
                  : 390;
    const target = end.clone();
    target.x += offset * 0.81;
    if (id === "flock") target.y += Math.abs(offset) * 0.64;
    animate(
      id,
      from,
      start + Math.abs(offset) * 34,
      duration + life,
      (g, t) => {
        const elapsed = t * (duration + life);
        const u = Math.min(1, elapsed / duration),
          v = Math.max(0, (elapsed - duration) / life);
        const fade = 1 - MathUtils.smoothstep(v, 0.52, 1);
        const a = 1 - u,
          arc = Math.sin(Math.PI * u);
        const scale = (count > 1 ? 0.62 : 1) * fade;
        g.scale.setScalar(scale);
        g.position.copy(target);
        g.position.z = Math.max(1.04, end.z) + 0.26 * arc;
        if (ranged) {
          g.position.copy(from);
          const recoil = Math.sin(Math.PI * Math.min(1, v * 2));
          g.position.x -= dir * recoil * 0.28;
          g.rotation.order = "ZXY";
          g.rotation.y = dir < 0 ? Math.PI : 0;
          g.rotation.z =
            dir *
            (Math.atan2(end.y - from.y, Math.abs(end.x - from.x)) +
              0.17 * recoil);
        } else if (overhead) {
          g.position.y += (5 - target.y) * (1 - u * u) - v * v * 2.3;
          if (id === "mine") g.position.y = Math.max(0.32, g.position.y - 1.13);
          g.rotation.z = dir * (a * 0.32 - v * 0.41);
        } else if (id === "geyser" || id === "quake" || id === "vine") {
          g.position.y = id === "vine" ? 1.38 : 0.26;
          g.scale.y *= u * (1 + 0.11 * Math.sin(v * 13));
          g.rotation.z = 0.09 * Math.sin(t * 10);
        } else if (strike) {
          const rise = mode === "rise",
            swing = mode === "swing";
          const pull = a * a + v * v * 0.85;
          g.position.x -= dir * (pull * distance + (rise ? 0.14 : 0.29));
          g.position.y += rise
            ? -2 * pull + v * 1.4
            : swing
              ? 1.48 * a - 0.35 - 0.52 * v
              : arc * 0.27;
          g.rotation.z =
            dir *
            (swing
              ? 1.29 * a - 0.77 - 0.76 * v
              : rise
                ? -0.39 * a
                : 0.31 * a - 0.18 * v);
          if (!swing && dir < 0) g.rotation.y = Math.PI;
          if (id === "glove") g.scale.x *= 0.66 + 0.57 * u;
        } else if (mode === "orbit") {
          const phase = v * 6.28;
          g.position.x -= dir * (a * distance + Math.sin(phase) * 1.17);
          g.position.z += Math.cos(phase) * 0.67;
          g.rotation.z = t * 4.8;
        } else {
          const retreat = mode === "pull" ? v * v : 0;
          g.position.x -= dir * (a * distance + retreat * 3.4);
          g.position.y +=
            mode === "wave"
              ? 0
              : mode === "flap"
                ? Math.sin(t * 10) * 0.35
                : mode === "blast" || mode === "throw"
                  ? 1.44 * arc - v * v * 1.8
                  : 0.57 * arc;
          if (mode === "wave") g.position.y = id === "rink" ? 1.44 : 1.31;
          if (mode === "flap" || mode === "wave")
            g.rotation.y = dir < 0 ? Math.PI : 0;
          if (mode === "flap") g.position.x += v * dir * 3.6;
          if (mode === "throw" || spin || id === "boomerang")
            g.rotation.z = dir * ((spin ? 5.8 : 1.29) * a - 3 * v);
          else g.rotation.z = 0.15 * Math.sin(t * 7);
          if (mode === "wave") g.position.x += v * dir * 3.2;
          if (mode === "arc") g.position.y += 0.41 * Math.sin(v * Math.PI);
          if (id === "balloon" || id === "jetpack") g.position.y += 1.46 * v;
          if (id === "boomerang") g.position.y += 1.17 * Math.sin(Math.PI * v);
          if (id === "torpedo" || id === "missile")
            g.rotation.y = dir < 0 ? Math.PI : 0;

          if (id === "magnet" || id === "vacuum")
            g.rotation.y = dir < 0 ? Math.PI : 0;
          if (id === "pizza") g.rotation.x = 0.34 * Math.sin(t * 7);
          if (id === "dice") g.rotation.x = 4.7 * t;
        }
        for (const mesh of g.children) {
          if (mesh.name === "rotor") mesh.rotation.z = t * 19;
          if (mesh.name === "wing") mesh.rotation.x = Math.sin(t * 26) * 0.95;
          if (mesh.name === "pulse") mesh.visible = Math.sin(t * 30) > -0.42;
        }
      },
    );
  }
  if (
    mode === "blast" ||
    mode === "ray" ||
    mode === "twirl" ||
    mode === "gun"
  ) {
    animate("aura-" + id, end, contact, mode === "gun" ? 158 : 372, (g, t) => {
      g.position.z = end.z + 0.57;
      g.scale.setScalar((mode === "blast" ? 3.15 : 1.6) * Math.sqrt(t));
      g.scale.z = 1 - t;
      g.rotation.z = t * 2;
    });
  }
}
