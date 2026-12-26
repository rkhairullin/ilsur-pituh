import RAPIER from "@dimforge/rapier3d-compat";

export function createPhysics() {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(3.6, 0.15, 3).setTranslation(0, -0.15, 0),
  );
  for (const side of [-1, 1]) {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.1, 4, 3).setTranslation(side * 3.55, 4, 0),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(3.6, 4, 0.1).setTranslation(0, 4, side * 2.85),
    );
  }
  const ball = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(2.2, 3, -1.65),
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(0.55)
      .setCollisionGroups(0x00010001)
      .setRestitution(0.68)
      .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
    ball,
  );
  let elapsed = 0;
  return {
    world,
    reset() {
      ball.setTranslation({ x: 2.2, y: 3, z: -1.65 }, true);
      ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
      elapsed = 0;
    },
    advance(seconds: number) {
      elapsed += Math.min(seconds, 0.1);
      while (elapsed >= world.timestep) {
        elapsed -= world.timestep;
        world.step();
      }
      return ball.translation().y;
    },
    dispose() {
      world.free();
    },
  };
}
