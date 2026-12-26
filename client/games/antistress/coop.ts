import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";

type Kind = "wall" | "hay" | "egg" | "crate";
export function createCoop(world: RAPIER.World) {
  const root = new T.Group();
  const cube = new T.BoxGeometry(),
    oval = new T.SphereGeometry(0.5, 16, 12);
  const materials = new Map<number, T.MeshStandardMaterial>();
  function piece(
    parent: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape: T.BufferGeometry = cube,
  ) {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(shape, materials.get(color)!);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const targets: {
    group: T.Group;
    kind: Kind;
    bounds: T.Box2;
    color: number;
  }[] = [];
  function target(
    kind: Kind,
    color: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const group = new T.Group();
    group.name = kind;
    group.position.set(x, y, 0);
    root.add(group);
    targets.push({
      group,
      kind,
      color,
      bounds: new T.Box2(
        new T.Vector2(x - w / 2, y - h / 2),
        new T.Vector2(x + w / 2, y + h / 2),
      ),
    });
    return group;
  }
  const timber = 0x713920,
    trim = 0xb56837;
  for (let i = 0; i < 13; i++)
    piece(
      root,
      i % 2 ? 0xb2784a : 0xc68c56,
      0,
      -0.11,
      (i - 6) * 0.46,
      7.2,
      0.22,
      0.45,
    );
  // Rear planks and a small crossbar window looking out over the pasture.
  for (let i = 0; i < 16; i++)
    piece(
      root,
      i % 3 ? 0x965331 : 0xa96039,
      (i - 7.5) * 0.45,
      3,
      -2.85,
      0.44,
      6,
      0.18,
    );
  for (const x of [-3.35, 0, 3.35])
    piece(root, timber, x, 3, -2.66, 0.22, 6, 0.25);
  for (const y of [0.2, 3.95]) piece(root, timber, 0, y, -2.57, 7, 0.26, 0.25);
  piece(root, 0x83d8ed, -1.73, 2.55, -2.56, 2, 1.65, 0.1);
  piece(root, 0xffe59b, -2.25, 2.94, -2.48, 0.4, 0.4, 0.06, oval);
  for (const x of [-2.73, -1.73, -0.73])
    piece(root, 0x542917, x, 2.55, -2.4, 0.1, 1.8, 0.15);
  for (const y of [1.7, 2.55, 3.4])
    piece(root, 0x542917, -1.73, y, -2.4, 2.15, 0.1, 0.16);
  piece(root, trim, -1.73, 1.62, -2.32, 2.36, 0.14, 0.46);
  for (const side of [-1, 1]) {
    piece(root, 0x492519, side * 3.53, 3, -1, 0.12, 6, 4);
    for (let i = 0; i < 11; i++) {
      const color = i % 2 ? trim : 0x9a502b;
      const plank = target(
        "wall",
        color,
        side * 3.32,
        i * 0.55 + 0.275,
        0.24,
        0.55,
      );
      piece(plank, color, 0, 0, -0.9, 0.24, 0.53, 3.6);
      piece(plank, 0x492519, 0, 0, 0.91, 0.08, 0.08, 0.04, oval);
    }
  }
  const bale = target("hay", 0xf9bc36, -2.36, 0.55, 1.42, 1.1);
  for (let i = 0; i < 9; i++)
    piece(
      bale,
      i % 2 ? 0xe79b21 : 0xffc640,
      0,
      (i - 4) * 0.12,
      0,
      1.42 + 0.06 * Math.sin(i),
      0.125,
      1.03,
    );
  for (const x of [-0.45, 0.45])
    piece(bale, 0x916124, x, 0, 0, 0.078, 1.12, 1.08);
  const crate = target("crate", trim, 2.48, 0.64, 1.22, 1.28);
  piece(crate, timber, 0, 0, 0, 1.2, 1.24, 1);
  for (const side of [-1, 1]) {
    piece(crate, trim, side * 0.53, 0, 0.53, 0.15, 1.24, 0.11);
    piece(crate, trim, 0, side * 0.54, 0.53, 1.2, 0.15, 0.11);
  }
  piece(crate, 0xd48b4b, 0, 0, 0.55, 0.14, 1.34, 0.12).rotation.z = -0.78;
  for (const x of [-2.62, -2.07, 1.47]) {
    const egg = target("egg", 0xffefd0, x, x < 0 ? 1.39 : 0.29, 0.45, 0.58);
    piece(egg, 0xffefd0, 0, 0, 0, 0.45, 0.58, 0.45, oval);
  }
  const debris: { mesh: T.Mesh; body: RAPIER.RigidBody }[] = [];
  function shatter({ group, kind, color }: (typeof targets)[number]) {
    group.visible = false;
    const { x, y } = group.position;
    for (let i = 0; i < 8; i++) {
      const w = kind === "egg" ? 0.12 : kind === "hay" ? 0.42 : 0.55;
      const h = kind === "hay" ? 0.035 : w * 0.32;
      const mesh = piece(
        root,
        kind === "egg" && i < 2 ? 0xffa600 : color,
        T.MathUtils.clamp(x + ((i % 4) - 1.5) * w, -3, 3),
        y + (i < 4 ? 0 : h * 2),
        0.2 + Math.floor(i / 4) * 0.35,
        w,
        h,
        h,
      );
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(mesh.position.x, mesh.position.y, mesh.position.z)
          .setLinvel(
            -Math.sign(x) * (1 + (i % 4)),
            2 + (i % 3),
            Math.sin(i) * 2,
          )
          .setAngvel({ x: i, y: 2, z: i - 4 }),
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2, h / 2).setCollisionGroups(
          0x00020001,
        ),
        body,
      );
      debris.push({ mesh, body });
    }
  }
  function reset() {
    for (const { body, mesh } of debris) {
      world.removeRigidBody(body);
      root.remove(mesh);
    }
    debris.length = 0;
    for (const { group } of targets) group.visible = true;
  }
  return {
    root,
    reset,
    get broken() {
      return debris.length / 8;
    },
    update({ x, height, angle }: { x: number; height: number; angle: number }) {
      // Sample the body from feet to crest in the same plane as the gestures.
      const centre = height + 1.24 - 0.32 * Math.sin(angle) ** 2;
      const point = new T.Vector2();
      for (const t of targets) {
        if (!t.group.visible) continue;
        if (t.kind === "egg" && t.group.position.y > 1 && !bale.visible) {
          shatter(t);
          continue;
        }
        for (const along of [-0.65, 0, 0.65, 1.5]) {
          point.set(
            x - along * Math.sin(angle),
            centre + along * Math.cos(angle),
          );
          if (t.bounds.distanceToPoint(point) < (along === 0 ? 0.84 : 0.61)) {
            shatter(t);
            break;
          }
        }
      }
      for (const { mesh, body } of debris) {
        mesh.position.copy(body.translation());
        mesh.quaternion.copy(body.rotation());
      }
    },
    dispose() {
      reset();
      cube.dispose();
      oval.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}
