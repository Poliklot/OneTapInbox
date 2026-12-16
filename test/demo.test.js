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

test("standalone embeds load separate files and the demo shares one sheet", async () => {
  const { logoUrl } = await import("../src/logo-url.js");
  const { logoUrl: demoUrl } = await import("../demo/logo-url.js");
  const files = new Set();
  for (const { id } of providers) {
    const url = new URL(logoUrl(id));
    const file = url.pathname.split("/").pop();
    assert.match(file, new RegExp(`^${id}\\.(svg|png)$`));
    assert.equal(
      url.pathname,
      new URL("../src/icons/" + file, import.meta.url).pathname,
    );
    assert.ok((await readFile(url)).length);
    files.add(file);
    const demo = new URL(demoUrl(id));
    assert.equal(demo.hash, "#" + id);
    assert.equal(
      demo.pathname,
      new URL("../src/logos.svg", import.meta.url).pathname,
    );
  }
  assert.equal(files.size, providers.length);
});
