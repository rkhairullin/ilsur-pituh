import { recovery } from "./reactions.js";
import { MathUtils, type SkinnedMesh } from "three";

export function animateRooster(mesh: SkinnedMesh) {
  const joint = (name: string) => mesh.skeleton.getBoneByName(name)!;
  const body = joint("Body"),
    head = joint("Head"),
    tail = joint("Tail");
  const eyes = [joint("EyeL"), joint("EyeR")];
  const limbs = ["L", "R"].map((side, i) => ({
    wing: joint("Wing" + side),
    leg: joint("Leg" + side),
    shoulder: joint("Wing" + side).position.clone(),
    rest: joint("Leg" + side).position.clone(),
    sign: i ? 1 : -1,
  }));
  const neck = head.position.clone();
  const colors = mesh.geometry.getAttribute("color"),
    joints = mesh.geometry.getAttribute("skinIndex");
  const feathers: {
    body: boolean;
    i: number;
    r: number;
    g: number;
    b: number;
  }[] = [];
  let previous = 0,
    lastBurn = 0;
  function pluck(amount: number, burn: number) {
    if (previous === amount && burn === lastBurn) return;
    lastBurn = burn;
    previous = amount;
    if (!feathers.length)
      for (let i = 0; i < colors.count; i++) {
        const name = mesh.skeleton.bones[joints.getX(i)]!.name;
        if (name.startsWith("Wing") || name === "Tail" || name === "Body")
          feathers.push({
            body: name === "Body",
            i,
            r: colors.getX(i),
            g: colors.getY(i),
            b: colors.getZ(i),
          });
      }
    for (const { body, i, r, g, b } of feathers) {
      if (body) {
        const heat = burn * (0.88 + 0.08 * g);
        colors.setXYZ(
          i,
          r * (1 - heat) + 0.055 * burn,
          g * (1 - heat) + 0.015 * burn,
          b * (1 - heat) + 0.02 * burn,
        );
        continue;
      }
      const light = (0.63 + 0.34 * r) * (1 - 0.92 * burn);
      colors.setXYZ(
        i,
        MathUtils.lerp(r, light, amount),
        MathUtils.lerp(g, 0.32 * light, amount),
        MathUtils.lerp(b, 0.21 * light, amount),
      );
    }
    colors.needsUpdate = true;
  }
  let yaw = 0.38,
    pitch = -0.12;
  return {
    outfitChanged() {
      // The wardrobe has just written the new undamaged palette.
      feathers.length = 0;
      previous = lastBurn = 0;
    },
    look(x: number, y: number) {
      yaw = 0.38 + MathUtils.clamp(x, -1, 1) * 0.65;
      pitch = -0.12 + MathUtils.clamp(y, -1, 1) * 0.38;
    },
    pose(
      time: number,
      t = time,
      age = Infinity,
      dancing: boolean | number = false,
      busy = false,
      dodge = 0,
      plucked = 0,
      injuries = {
        cutL: 0,
        cutR: 0,
        burn: 0,
        flat: 0,
        wingR: 0,
        wingL: 0,
        leg: 0,
        head: 0,
        side: 1,
      },
    ) {
      const now = t * 1000;
      const flat = MathUtils.smoothstep(injuries.flat - now, 0, 3000);
      body.scale.set(1 + 0.23 * flat, 1 - 0.37 * flat, 1 + 0.12 * flat);
      for (const bone of mesh.skeleton.bones) bone.rotation.z = 0;
      // Smoothly fold the neck and lower the breast until the nose meets the grid.
      const peck = MathUtils.smoothstep(Math.abs((time % 5) - 3.5), 0, 0.52);
      const bend = 1 - peck;
      body.position.y =
        1.24 - 0.31 * flat - 0.16 * bend + 0.026 * Math.sin(time * 3) * peck;
      body.rotation.x = 1.288 * bend;
      head.rotation.set(0.282 * bend + pitch * peck, yaw * peck, 0);
      tail.rotation.x = 0.09 * Math.sin(time * 4);
      const guard = MathUtils.clamp(1 - age / 0.55, 0, 1);
      const shake =
        age > 0.65 && age < 1.45
          ? Math.sin(((age - 0.65) * Math.PI) / 0.8) * Math.sin(age * 39)
          : 0;
      const weight = Number(dancing);
      const beat = MathUtils.lerp(Math.sin(t * 19), Math.sin(t * 12), weight);
      const flap = MathUtils.lerp(busy ? 1 : guard, 1, weight);
      head.rotation.y += shake * 0.43;
      head.rotation.x += guard * 0.38;
      body.rotation.y = shake * 0.18 + 0.22 * beat * weight;
      body.rotation.z = guard * 0.23 + dodge * 0.2;
      head.rotation.z = dodge * 0.18;
      tail.rotation.y = shake * 0.64;
      tail.scale.setScalar(1 - 0.24 * guard - 0.57 * plucked);
      pluck(plucked, MathUtils.smoothstep(injuries.burn - now, 0, 1600));
      const lift = MathUtils.smoothstep(injuries.head - t * 1000, 0, 1200);
      head.position.copy(neck);
      if (lift) {
        const flight = Math.min(1, (recovery - injuries.head + t * 1000) / 850);
        head.position.y +=
          lift *
          (0.83 + 0.09 * Math.sin(5 * t) + 0.68 * Math.sin(Math.PI * flight));
        head.rotation.z += flight * Math.PI * 2;
      }
      for (const { wing, leg, sign, rest, shoulder } of limbs) {
        leg.position.copy(rest);
        leg.scale.setScalar(1);
        wing.scale.setScalar(1 - 0.46 * plucked);
        wing.rotation.x = guard * 1.6 + flap * 0.45 * beat;
        wing.rotation.y = -sign * guard * 1.15;
        wing.rotation.z =
          sign *
          (0.08 * Math.sin(t * 3) + flap * (0.68 + 0.57 * beat) + shake * 0.32);
        const broken = MathUtils.smoothstep(
          (sign > 0 ? injuries.wingR : injuries.wingL) - t * 1000,
          0,
          1200,
        );
        wing.rotation.z = MathUtils.lerp(wing.rotation.z, -sign * 0.35, broken);
        wing.rotation.x *= 1 - broken;
        wing.scale.y *= 1 + 0.48 * broken;
        wing.position.copy(shoulder);
        const cut = (sign > 0 ? injuries.cutR : injuries.cutL) - now;
        if (cut > 0) {
          const flight = MathUtils.clamp((recovery - cut) / 760, 0, 1);
          if (flight < 1) {
            wing.position.x += sign * flight * 1.9;
            wing.position.y += Math.sin(Math.PI * flight) * 0.9 - flight * 0.6;
            wing.rotation.z += sign * flight * Math.PI * 2;
          }
          wing.scale.multiplyScalar(
            Math.max(
              0.001,
              1 - MathUtils.smoothstep(flight, 0.55, 1),
              1 - MathUtils.smoothstep(cut, 0, 1500),
            ),
          );
        }
        leg.rotation.x = sign * flap * beat * 0.7;
        leg.rotation.z = sign * flap * 0.18;
        const remaining = injuries.leg - t * 1000;
        if (sign === injuries.side && remaining > 0) {
          const flight = Math.min(1, (recovery - remaining) / 800);
          leg.position.x += sign * flight * 1.75;
          leg.position.y += Math.sin(Math.PI * flight) * 1.3;
          leg.rotation.z += sign * flight * Math.PI * 3;
          leg.scale.setScalar(
            Math.max(0.001, 1 - MathUtils.smoothstep(flight, 0.6, 1)),
          );
          if (flight === 1) {
            leg.position.copy(rest);
            leg.rotation.z = 0;
            leg.scale.setScalar(
              Math.max(0.001, 1 - MathUtils.smoothstep(remaining, 0, 1100)),
            );
          }
        }
      }
      const open = MathUtils.smoothstep(
        Math.abs((time % 2.35) - 1.4),
        0,
        0.115,
      );
      for (const eye of eyes) eye.scale.y = 0.062 + open * 0.938;
    },
  };
}
