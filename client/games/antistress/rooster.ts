import { MathUtils, type SkinnedMesh } from "three";

export function animateRooster(mesh: SkinnedMesh) {
  const joint = (name: string) => mesh.skeleton.getBoneByName(name)!;
  const body = joint("Body"),
    head = joint("Head"),
    tail = joint("Tail");
  const eyes = [joint("EyeL"), joint("EyeR")];
  let yaw = 0.38,
    pitch = -0.12;
  return {
    look(x: number, y: number) {
      yaw = 0.38 + MathUtils.clamp(x, -1, 1) * 0.65;
      pitch = -0.12 + MathUtils.clamp(y, -1, 1) * 0.38;
    },
    pose(time: number) {
      for (const bone of mesh.skeleton.bones) bone.rotation.z = 0;
      // Smoothly fold the neck and lower the breast until the nose meets the grid.
      const peck = MathUtils.smoothstep(Math.abs((time % 5) - 3.5), 0, 0.52);
      const bend = 1 - peck;
      body.position.y = 1.24 - 0.16 * bend + 0.026 * Math.sin(time * 3) * peck;
      body.rotation.x = 1.288 * bend;
      head.rotation.set(0.282 * bend + pitch * peck, yaw * peck, 0);
      tail.rotation.x = 0.09 * Math.sin(time * 4);
      const open = MathUtils.smoothstep(
        Math.abs((time % 2.35) - 1.4),
        0,
        0.115,
      );
      for (const eye of eyes) eye.scale.y = 0.062 + open * 0.938;
    },
  };
}
