import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { makeSheet } from "../demo/icons.js";

test("the shared logo sheet matches every provider in catalog order", async () => {
  const sheet = await readFile(
    new URL("../src/logos.svg", import.meta.url),
    "utf8",
  );
  assert.equal(
    sheet,
    await makeSheet(),
    "Run npm run icons to update the logo sheet",
  );
});
