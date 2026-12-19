import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { back, face, joker, ranks, suits } from "../../client/shared/cards.js";
import { file, pack } from "../../client/games/durak/engine.js";

test("shared deck has 52 distinct faces, a joker and a back", () => {
  const urls = suits.flatMap((s) => ranks.map((r) => face(s, r)));
  expect(urls).toHaveLength(52);
  expect(pack.map(file)).toEqual(
    urls.filter((url) => !/-[2345]\.webp$/.test(url)),
  );
  const images = [...urls, back, joker].map((url) =>
    readFileSync("client/public" + url),
  );
  expect(new Set(images.map((img) => img.toString("base64"))).size).toBe(54);
  for (const img of images) {
    expect(img.toString("ascii", 8, 12)).toBe("WEBP");
    expect(img.readUInt32LE(4) + 8).toBe(img.length);
  }
});
