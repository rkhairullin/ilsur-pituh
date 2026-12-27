import { decorate, impacts } from "./locations.js";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";

type Kind = "wall" | "hay" | "egg" | "crate";
export function createCoop(world: RAPIER.World) {
  const root = new T.Group();
  const cube = new T.BoxGeometry(),
    oval = new T.SphereGeometry(0.5, 16, 12);
  const shapes = {
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    cone: new T.ConeGeometry(0.5, 1, 24),
    ring: new T.TorusGeometry(0.45, 0.05, 8, 36),
  };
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
  // The painted wall sits behind the sill and the breakable side boards.
  piece(root, trim, -1.76, 1.42, -2.1, 3.18, 0.13, 0.42);
  for (const x of [-3.18, -0.39]) {
    piece(root, timber, x, 1.28, -2.11, 0.14, 0.3, 0.28);
    piece(root, 0xf3b24f, x, 1.3, -1.95, 0.065, 0.065, 0.04, oval);
  }
  for (const x of [-2.92, -2.57, -2.22]) {
    piece(root, 0x9d3927, x, 1.62, -2, 0.26, 0.28, 0.26);
    for (const side of [-1, 1])
      piece(
        root,
        0x539836,
        x + side * 0.06,
        1.83,
        -2,
        0.14,
        0.3,
        0.12,
        oval,
      ).rotation.z = -side * 0.52;
    piece(root, 0xffc23d, x, 1.98, -2, 0.19, 0.19, 0.18, oval);
  }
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
  for (const [i, color] of [
    0xe93351, 0xff9529, 0xffd638, 0x25b769, 0x2699ed, 0x903acf,
  ].entries()) {
    piece(crate, color, 0.33, 0.36 - i * 0.051, 0.615, 0.29, 0.052, 0.018);
  }
  const original = [...root.children];
  let setting: ReturnType<typeof decorate> | undefined;
  let time = 0,
    roomId = 0,
    scored = false;
  function activate() {
    scored = false;
    time = 0.001;
    setting?.animate(time);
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
  let held: (typeof targets)[number] | undefined;
  let fragment: (typeof debris)[number] | undefined;
  const airborne: {
    object: (typeof targets)[number];
    vx: number;
    vy: number;
  }[] = [];
  const homes = targets.map((t) => t.group.position.clone());
  function available(t: (typeof targets)[number]) {
    return (
      !setting &&
      t.group.visible &&
      t !== held &&
      !airborne.some((f) => f.object === t)
    );
  }
  function reset() {
    held = fragment = undefined;
    airborne.length = 0;
    targets.forEach((t, i) => t.group.position.copy(homes[i]!));
    for (const { body, mesh } of debris) {
      world.removeRigidBody(body);
      root.remove(mesh);
    }
    debris.length = 0;
    for (const child of original) child.visible = !setting;
    time = 0;
    setting?.animate(0);
  }
  return {
    root,
    reset,
    select(id: number) {
      if (setting) root.remove(setting.room);
      roomId = id;
      setting = id ? decorate(id, piece, oval, shapes) : undefined;
      if (setting) root.add(setting.room);
      reset();
    },
    activate,
    tick(delta: number, motion?: { x: number; height: number }) {
      if (!setting || !time) return;
      const end = Math.min(2, time + delta);
      let hit;
      // Sample fast swings even when a frame spans the entire contact.
      while (!scored && motion && time < Math.min(end, 1)) {
        time = Math.min(time + 1 / 60, end, 1);
        setting.animate(time);
        if (setting.touches(motion.x, motion.height)) {
          scored = true;
          hit = impacts[roomId];
        }
      }
      time = end === 2 ? 0 : end;
      setting.animate(time);
      return hit;
    },
    strike(p: T.Vector3, radius: number) {
      const touch = new T.Vector2(p.x, p.y);
      for (const t of targets)
        if (available(t) && t.bounds.distanceToPoint(touch) < radius)
          shatter(t);
    },
    lift(p: T.Vector3) {
      const touch = new T.Vector2(p.x, p.y);
      held = targets.find(
        (t) =>
          available(t) &&
          t.kind !== "wall" &&
          t.bounds.distanceToPoint(touch) < 0.23,
      );
      if (!held)
        fragment = debris.find(
          (d) =>
            Math.hypot(d.mesh.position.x - p.x, d.mesh.position.y - p.y) < 0.55,
        );
    },
    advanceThrows(dt: number, heroX: number, height: number, pad?: T.Vector3) {
      let hit = 0;
      for (const flight of [...airborne]) {
        const g = flight.object.group;
        const p = g.position;
        flight.vy -= 15 * dt;
        p.x += flight.vx * dt;
        p.y += flight.vy * dt;
        const strike =
          Math.abs(p.x - heroX) < 0.87 && Math.abs(p.y - height - 1.3) < 1.26;
        if (strike) hit = flight.vx;
        if (pad && Math.abs(p.x - pad.x) < 0.95 && p.y < 0.54 && flight.vy < 0)
          flight.vy = 8;
        else if (strike || p.y < 0.24 || Math.abs(p.x) > 3.08) {
          shatter(flight.object);
          airborne.splice(airborne.indexOf(flight), 1);
        }
      }
      return hit;
    },
    field(
      aim: T.Vector3,
      dragging: boolean,
      storm: T.Vector3 | undefined,
      pad: T.Vector3 | undefined,
    ) {
      if (held) {
        if (dragging) held.group.position.set(aim.x, aim.y, 0.55);
        else {
          const p = held.group.position;
          airborne.push({ object: held, vx: p.x > 0 ? -5 : 5, vy: 3 });
          held = undefined;
        }
      }
      if (fragment) {
        if (dragging) {
          fragment.body.setTranslation(aim, true);
          fragment.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        } else {
          fragment.body.setLinvel({ x: -aim.x * 2, y: 4, z: 0 }, true);
          fragment = undefined;
        }
      }
      for (const { mesh, body } of debris) {
        const p = mesh.position;
        if (storm && Math.abs(storm.x - p.x) < 2.3)
          body.setLinvel(
            {
              x: (storm.x - p.x) * 4 - p.z * 6,
              y: 4 - p.y,
              z: (p.x - storm.x) * 6 - p.z * 3,
            },
            true,
          );
        else if (
          pad &&
          Math.abs(p.x - pad.x) < 0.95 &&
          Math.abs(p.z) < 0.9 &&
          p.y < 0.36
        )
          body.setLinvel({ x: 1, y: 6, z: 0 }, true);
      }
    },
    explode(point: T.Vector3) {
      const local = root.worldToLocal(point.clone());
      const centre = new T.Vector2(local.x, 0);
      for (const t of targets) {
        if (
          available(t) &&
          Math.hypot(t.bounds.distanceToPoint(centre), local.z) < 2.25
        )
          shatter(t);
      }
    },
    get broken() {
      return debris.length / 8;
    },
    update({ x, height, angle }: { x: number; height: number; angle: number }) {
      // Sample the body from feet to crest in the same plane as the gestures.
      const centre = height + 1.24 - 0.32 * Math.sin(angle) ** 2;
      const point = new T.Vector2();
      for (const t of targets) {
        if (!available(t)) continue;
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
      for (const shape of Object.values(shapes)) shape.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}
