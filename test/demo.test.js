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

test("both installation guides link directly to every translated example", async () => {
  const { examples } = await import("../install/examples.js");
  for (const [lang, file] of [
    ["ru", "README.ru.md"],
    ["en", "README.md"],
  ]) {
    const readme = await readFile(
      new URL("../" + file, import.meta.url),
      "utf8",
    );
    const stacks = [
      ...readme.matchAll(/install\/\?lang=(ru|en)&stack=([a-z]+)/g),
    ]
      .filter((match) => match[1] === lang)
      .map((match) => match[2]);
    assert.deepEqual(stacks.sort(), Object.keys(examples).sort());
  }
});

test("the published pages match their prerendered sources", async () => {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["demo/build.js", "--check"], {
    stdio: "inherit",
  });
  for (const file of ["index.html", "install/index.html"]) {
    const html = await readFile(new URL("../" + file, import.meta.url), "utf8");
    assert.match(html, /<template shadowrootmode="open">/);
    assert.match(html, /<button[^>]*id="theme"/);
    assert.match(html, /<span data-copy="ru">Проверьте почту/);
    if (file.startsWith("install")) {
      assert.match(html, /<a href="#next">Next.js/);
      assert.doesNotMatch(html, /<details/);
    }
  }
});

test("site and READMEs share all four registry links and local badges", async () => {
  const read = (file) =>
    readFile(new URL("../" + file, import.meta.url), "utf8");
  const { parseHTML } = await import("linkedom");
  const readmes = await Promise.all(["README.md", "README.ru.md"].map(read));
  for (const file of ["index.html", "install/index.html"]) {
    const { document } = parseHTML(await read(file));
    const links = [...document.querySelectorAll(".packages a")];
    assert.deepEqual(
      links.map((a) => new URL(a.href).hostname),
      ["www.npmjs.com", "pypi.org", "packagist.org", "pkg.go.dev"],
    );
    for (const a of links) {
      const img = a.querySelector("img");
      const path = new URL(img.src, "https://example.org/" + file).pathname;
      assert.match(path, /^\/docs\/packages\/\w+\.svg$/);
      assert.match(await read(path.slice(1)), /^<svg /);
      for (const doc of readmes)
        assert.ok(
          doc.includes(
            `[![${img.alt}](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main${path})](${a.href})`,
          ),
        );
    }
  }
});
