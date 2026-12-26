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
    sign: i ? 1 : -1,
  }));
  let yaw = 0.38,
    pitch = -0.12;
  return {
    look(x: number, y: number) {
      yaw = 0.38 + MathUtils.clamp(x, -1, 1) * 0.65;
      pitch = -0.12 + MathUtils.clamp(y, -1, 1) * 0.38;
    },
    pose(
      time: number,
      t = time,
      age = Infinity,
      dancing = false,
      busy = false,
      dodge = 0,
      plucked = 0,
    ) {
      for (const bone of mesh.skeleton.bones) bone.rotation.z = 0;
      // Smoothly fold the neck and lower the breast until the nose meets the grid.
      const peck = MathUtils.smoothstep(Math.abs((time % 5) - 3.5), 0, 0.52);
      const bend = 1 - peck;
      body.position.y = 1.24 - 0.16 * bend + 0.026 * Math.sin(time * 3) * peck;
      body.rotation.x = 1.288 * bend;
      head.rotation.set(0.282 * bend + pitch * peck, yaw * peck, 0);
      tail.rotation.x = 0.09 * Math.sin(time * 4);
      const guard = MathUtils.clamp(1 - age / 0.55, 0, 1);
      const shake =
        age > 0.65 && age < 1.45
          ? Math.sin(((age - 0.65) * Math.PI) / 0.8) * Math.sin(age * 39)
          : 0;
      const beat = Math.sin(t * (dancing ? 12 : 19));
      const flap = dancing || busy ? 1 : guard;
      head.rotation.y += shake * 0.43;
      head.rotation.x += guard * 0.38;
      body.rotation.y = shake * 0.18 + (dancing ? 0.22 * beat : 0);
      body.rotation.z = guard * 0.23 + dodge * 0.2;
      head.rotation.z = dodge * 0.18;
      tail.rotation.y = shake * 0.64;
      tail.scale.setScalar(1 - 0.24 * guard - 0.57 * plucked);
      for (const { wing, leg, sign } of limbs) {
        wing.scale.setScalar(1 - 0.24 * plucked);
        wing.rotation.x = guard * 1.6 + flap * 0.45 * beat;
        wing.rotation.y = -sign * guard * 1.15;
        wing.rotation.z =
          sign *
          (0.08 * Math.sin(t * 3) + flap * (0.68 + 0.57 * beat) + shake * 0.32);
        leg.rotation.x = sign * flap * beat * 0.7;
        leg.rotation.z = sign * flap * 0.18;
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
