import { test, expect } from "vitest";
import { profiles } from "../../client/games/antistress/studio/pack150.js";
import { models } from "../../client/games/antistress/models.js";
import { items } from "../../client/games/antistress/items.js";
import { Box3, Mesh, Vector3 } from "three";
import { perform } from "../../client/games/antistress/studio/motion.js";
import { accent } from "../../client/games/antistress/studio/audio.js";
import { dialogue } from "../../client/games/antistress/reactions.js";
test.each(Object.keys(profiles))(
  "%s uses solid geometry, a distinct line and a shared prototype",
  (id) => {
    const library = models();
    const model = library.get(id);
    expect(items.some((item) => item.id === id)).toBe(true);
    expect(model.children.length).toBeGreaterThan(1);
    model.traverse((m) => {
      if (!m.children.length) expect(m).toBeInstanceOf(Mesh);
    });
    const size = new Box3().setFromObject(model).getSize(new Vector3());
    expect(Math.max(size.x, size.y, size.z)).toBeGreaterThan(0.8);
    const copy = library.get(id);
    expect(copy).not.toBe(model);
    expect((copy.children[0] as Mesh).geometry).toBe(
      (model.children[0] as Mesh).geometry,
    );
    const speak = dialogue();
    if (profiles[id]![4]) expect(speak(id, 0)).toBe(profiles[id]![4]);
    library.dispose();
  },
);

test("every moving item approaches from both sides and releases its transient geometry", () => {
  const library = models();
  for (const [id, spec] of Object.entries(profiles)) {
    if (spec[0] === "classic") continue;
    for (const dir of [-1, 1]) {
      const target = new Vector3(0.1, 1.4, 1);
      let count = 0;
      perform(
        id,
        spec,
        target,
        dir,
        100,
        230,
        (name, point, start, life, step) => {
          count++;
          expect(start).toBeGreaterThanOrEqual(100);
          expect(life).toBeGreaterThan(0);
          const model = library.get(name);
          model.position.copy(point);
          for (const time of [0, 0.34, 0.71, 0.97, 1]) {
            step(model, time);
            expect(model.position.toArray().every(Number.isFinite), id).toBe(
              true,
            );
          }
          if (name === id) expect(model.scale.x).toBeCloseTo(0);
        },
        (from, to) => expect(from.distanceTo(to)).toBeGreaterThan(0),
      );
      expect(count).toBeGreaterThan(0);
    }
  }
  library.dispose();
});
test("individual accents terminate and preserve the original special cues", () => {
  const signatures = new Set<string>();
  for (const id of Object.keys(profiles)) {
    const envelope: number[] = [];
    let voices = 0;
    const param = {
      setValueAtTime(v: number) {
        envelope.push(v);
        return this;
      },
      linearRampToValueAtTime() {
        return this;
      },
      exponentialRampToValueAtTime(v: number) {
        envelope.push(v);
        return this;
      },
    };
    const ctx = {
      currentTime: 1,
      createGain: () => ({ gain: param, connect() {} }),
      createOscillator: () => ({
        frequency: param,
        connect: (node: AudioNode) => node,
        start() {
          voices++;
        },
        stop(t: number) {
          expect(t).toBeGreaterThan(1);
          voices--;
        },
      }),
    };
    accent(ctx as unknown as AudioContext, {} as AudioNode, id);
    expect(voices).toBe(0);
    if (["clone", "crow", "ufo", "egg"].includes(id)) {
      expect(envelope).toEqual([]);
      continue;
    }
    expect(envelope.length).toBeGreaterThan(0);
    const signature = JSON.stringify(envelope);
    expect(signatures.has(signature), id).toBe(false);
    signatures.add(signature);
  }
});
