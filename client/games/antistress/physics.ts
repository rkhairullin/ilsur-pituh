import RAPIER from "@dimforge/rapier3d-compat";

export function createPhysics() {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(3, 0.15, 3).setTranslation(0, -0.15, 0),
  );
  const ball = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 3, 0),
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(0.55)
      .setRestitution(0.68)
      .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
    ball,
  );
  let elapsed = 0;
  return {
    reset() {
      ball.setTranslation({ x: 0, y: 3, z: 0 }, true);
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
