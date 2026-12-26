import { expect, test } from "vitest";
import { items } from "../../client/games/antistress/items.js";
import { sounds } from "../../client/games/antistress/sounds.js";
import { dialogue } from "../../client/games/antistress/reactions.js";
test("each tool has a distinct cue including the hand and explosion", () => {
  const cues = ["hand", "blast", ...items.map((item) => item.id)].map(
    (id) => sounds[id],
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
  hero.bind(new Skeleton([body, head]));
  const remove = vi.fn();
  vi.stubGlobal("document", {
    body: { append: vi.fn() },
    createElement: () => ({
      remove,
      getContext: () => ({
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
    expect(head.children).toHaveLength(0);
    expect(fx.plucked(15004)).toBe(0);
    fx.hit("blast", 16000);
    controller.abort();
    expect(body.children).toHaveLength(0);
    expect(remove).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
