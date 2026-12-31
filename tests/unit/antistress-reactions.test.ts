import { expect, test } from "vitest";
import { items } from "../../client/games/antistress/items.js";
import { sounds } from "../../client/games/antistress/sounds.js";
import { dialogue } from "../../client/games/antistress/reactions.js";
test("each tool has a distinct cue including the hand and explosion", () => {
  const machines = import.meta.glob(
    "../../client/games/antistress/audio/*.mp3",
  );
  const cues = ["hand", "blast", ...items.map((item) => item.id)].map(
    (id) =>
      sounds[id] ??
      Object.keys(machines).find((path) => path.endsWith("/" + id + ".mp3")),
  );
  expect(cues).not.toContain(undefined);
  expect(new Set(cues.map((c) => JSON.stringify(c))).size).toBe(cues.length);
});
test("a burst can't interrupt a line or consume the next joke", () => {
  const speak = dialogue();
  expect(speak("egg", 0)).toContain("Мам");
  expect(speak("egg", 2099)).toBeUndefined();
  expect(speak("egg", 2100)).toContain("всмятку");
  expect(speak("dream", 4200)).toContain("симпатичный");
  expect(speak("blast", 6300)).toContain("танк");
});

import { vi } from "vitest";
import { Bone, SkinnedMesh, Skeleton, PerspectiveCamera, Vector3 } from "three";
import { reactions } from "../../client/games/antistress/reactions.js";
test("stains follow the hit bone, wash off, expire and stay bounded", () => {
  const body = new Bone(),
    head = new Bone(),
    hero = new SkinnedMesh();
  body.name = "Body";
  head.name = "Head";
  const wing = new Bone();
  wing.name = "WingL";
  hero.bind(new Skeleton([body, head, wing]));
  const remove = vi.fn();
  vi.stubGlobal("document", {
    body: { append: vi.fn() },
    createElement: () => ({
      remove,
      getContext: () => ({
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        scale: vi.fn(),
        rotate: vi.fn(),
        fill: vi.fn(),
        beginPath: vi.fn(),
        ellipse: vi.fn(),
      }),
    }),
  });
  vi.stubGlobal("Path2D", class {});
  try {
    const controller = new AbortController();
    const fx = reactions(hero, controller.signal);
    const spot = { part: "Head", point: new Vector3(1, 2, 3) };
    for (const id of ["kiss", "egg", "melon", "fist", "penis"])
      fx.hit(id, 0, spot);
    expect(head.children).toHaveLength(5);
    expect(head.children[0]?.position).toEqual(spot.point);
    fx.hit("rock", 0, { part: "Body", point: new Vector3(0, 0, 1) });
    fx.hit("singe", 0);
    fx.hit("washer", 1);
    expect(body.children.map((c) => c.name)).toEqual([
      expect.stringMatching(/^bruise/),
    ]);
    expect(head.children).toHaveLength(0);
    fx.hit("shower", 1);
    expect(head.children).toHaveLength(0);
    fx.hit("blast", 2);
    expect(body.children).toHaveLength(2);
    expect(fx.plucked(2)).toBe(1);
    fx.hit("spa", 3);
    expect(body.children).toHaveLength(0);
    for (let i = 0; i < 12; i++) fx.hit("kiss", 4, spot);
    expect(head.children).toHaveLength(10);
    fx.update(15004, new PerspectiveCamera());
    expect(head.children).toHaveLength(10);
    fx.update(30004, new PerspectiveCamera());
    expect(head.children).toHaveLength(0);
    expect(fx.plucked(15004)).toBe(0);
    fx.hit("blast", 31000);
    fx.hit("blast", 32000);
    expect(fx.injuries.head).toBe(62000);
    expect(fx.plucked(61000)).toBe(1);
    expect(fx.plucked(62000)).toBe(0);
    fx.hit("hand", 33000, { part: "Head", point: new Vector3(0.24, 0, 0.6) });
    fx.hit("hand", 34000, { part: "Head", point: new Vector3(0.24, 0, 0.6) });
    expect(fx.injuries.right).toBe(64000);
    fx.hit("hand", 35000, { part: "Head", point: new Vector3(0, -0.2, 0.7) });
    expect(fx.injuries.nose).toBe(65000);
    fx.hit("hand", 36000, { part: "Head", point: new Vector3(-0.55, 0, 0.3) });
    expect(head.children.some((s) => s.name === "earHead-1")).toBe(true);
    fx.hit("hand", 37000, {
      part: "Head",
      point: new Vector3(0.23, 0.03, 0.6),
    });
    expect(head.children.filter((s) => s.name === "eyeHead1")).toHaveLength(1);
    fx.reset();
    expect(fx.injuries.right).toBe(0);
    fx.hit("ice", 41000);
    expect(fx.injuries.frost).toBe(71000);
    fx.hit("pan", 42000);
    expect(fx.takeShatter()).toBe(true);
    expect(fx.takeShatter()).toBe(false);
    expect(fx.injuries.cutR).toBe(72000);
    fx.hit("chainsaw", 43000);
    expect(fx.injuries.cutL).toBe(73000);
    fx.hit("train", 44000);
    fx.hit("flamer", 45000);
    fx.hit("shotgun", 46000);
    fx.hit("bolt", 47000);
    expect(fx.injuries).toMatchObject({
      flat: 74000,
      burn: 75000,
      cutL: 73000,
      cutR: 72000,
    });
    const has = (kind: string) =>
      body.children.some((s) => s.name.startsWith(kind));
    for (const kind of ["pellets", "burn", "tire", "ribs"])
      expect(has(kind), kind).toBe(true);
    fx.update(49000, new PerspectiveCamera());
    expect(has("ribs")).toBe(false);
    expect(has("pellets")).toBe(true);
    fx.hit("shower", 49100);
    expect(fx.injuries).toMatchObject({ flat: 0, burn: 0, cutL: 0, cutR: 0 });
    fx.hit("ice", 50000);
    fx.hit("hand", 80000);
    expect(fx.takeShatter()).toBe(false);
    fx.hit("vacuum", 81000);
    expect(fx.plucked(82000)).toBe(1);
    fx.hit("whip", 83000);
    fx.hit("hand", 84000, { part: "WingL", point: new Vector3() });
    expect(wing.children[0]?.name).toBe("boneWingL-1");
    expect(fx.injuries.wingL).toBe(114000);
    fx.hit("ice", 85000);
    fx.hit("nitrogen", 86000, { part: "Body", point: new Vector3(-0.5, 0, 0) });
    expect(fx.injuries.cutL).toBe(116000);
    expect(has("cut")).toBe(true);
    fx.hit("axe", 87000, { part: "WingL", point: new Vector3() });
    expect(fx.injuries.cutL).toBe(116000);
    fx.hit("ice", 88000);
    fx.hit("shotgun", 89000);
    expect(fx.injuries.cutR).toBe(119000);
    expect(has("pellets")).toBe(true);
    fx.hit("axe", 90000, { part: "LegL", point: new Vector3() });
    fx.hit("hand", 91000, { part: "LegL", point: new Vector3() });
    expect(fx.injuries).toMatchObject({ leg: 120000, side: -1, head: 0 });
    controller.abort();
    expect(body.children).toHaveLength(0);
    expect(remove).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
