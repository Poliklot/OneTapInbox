import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { iconFile } from "../demo/icons.js";
import { providers } from "../src/providers.js";

test("every mail service has a local logo in the demo", async () => {
  for (const { id } of providers) {
    const file = iconFile(id);
    const data = await readFile(
      new URL("../demo/icons/" + file, import.meta.url),
    );
    if (file.endsWith(".svg")) {
      assert.match(data.toString(), /<svg\b/, file);
    } else {
      assert.equal(data.toString("hex", 0, 8), "89504e470d0a1a0a", file);
    }
  }
});
