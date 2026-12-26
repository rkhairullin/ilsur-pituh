import { expect, test } from "vitest";
import { Box3, Mesh, Vector3 } from "three";
import { models } from "../../client/games/antistress/models.js";
import { driveModel, rotors } from "../../client/games/antistress/heavy.js";
import { items } from "../../client/games/antistress/items.js";
const ids = items
  .filter((t) => t.category === "cars")
  .map((t) => t.id)
  .concat("anvil", "iceberg", "rock", "robot", "piano");
test.each(ids)("%s has solid full-size geometry and no icon planes", (id) => {
  const library = models();
  const object = library.get(id);
  expect(object.children.every((c) => c instanceof Mesh)).toBe(true);
  const size = new Box3().setFromObject(object).getSize(new Vector3());
  expect(size.x).toBeGreaterThan(2);
  expect(size.z).toBeGreaterThan(0.54);
  const solids = object.children.filter(
    (c) => c instanceof Mesh && !c.material.transparent,
  );
  expect(solids.length).toBeGreaterThanOrEqual(3);
  library.dispose();
});
test("wheels, running tracks, lights and propellers move independently of cached models", () => {
  const library = models();
  const tank = library.get("tank"),
    track = tank.getObjectByName("track")!;
  const start = track.position.x;
  driveModel(tank, -1, -2, 1, 0);
  expect(track.position.x).not.toBe(start);
  expect(tank.rotation.y).toBeGreaterThan(Math.PI);
  expect(tank.getObjectByName("wheel")!.rotation.z).toBeLessThan(0);
  expect(library.get("tank").getObjectByName("wheel")!.rotation.z).toBeCloseTo(
    0,
  );
  const med = library.get("ambulance");
  const visible = () =>
    med.children
      .filter((c) => c.name === "beacon" && c.visible)
      .map((c) => c.position.z);
  driveModel(med, 1, 0, 1, 0);
  const initial = visible();
  expect(initial).toHaveLength(1);
  driveModel(med, 1, 1, 2, 95);
  expect(visible()).not.toEqual(initial);
  const helicopter = library.get("chopper");
  rotors(helicopter, 100);
  expect(helicopter.getObjectByName("rotor")!.rotation.y).toBeGreaterThan(3);
  expect(helicopter.getObjectByName("tailRotor")!.rotation.z).toBeGreaterThan(
    6,
  );
  library.dispose();
});
