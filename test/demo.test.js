import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { providers } from "../src/providers.js";
import { makeSheet } from "../demo/icons.js";

test("the shared logo sheet matches every provider in catalog order", async () => {
  const sheet = await readFile(
    new URL("../src/logos.svg", import.meta.url),
    "utf8",
  );
  // Individual square views avoid percentage cropping errors at small sizes.
  const views = [
    ...sheet.matchAll(/<view id="([a-z0-9]+)" viewBox="(\d+) 0 64 64"/g),
  ];
  assert.deepEqual(
    views.map(([, id, x]) => [id, Number(x)]),
    providers.map(({ id }, index) => [id, 64 * index]),
  );
  assert.equal(
    sheet,
    await makeSheet(),
    "Run npm run icons to update the logo sheet",
  );
});
