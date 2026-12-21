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

test("the demo and install guide share a video and a large social image before scripts run", async () => {
  const { parseHTML } = await import("linkedom");
  const base = "https://onetapinbox.poliklot.ru/";
  for (const dir of ["", "install/"]) {
    const html = await readFile(
      new URL(`../${dir}index.html`, import.meta.url),
      "utf8",
    );
    const { document } = parseHTML(html);
    const og = (key) =>
      document.head.querySelector(`meta[property="og:${key}"]`).content;
    const twitter = (key) =>
      document.head.querySelector(`meta[name="twitter:${key}"]`).content;
    const canonical = document.head.querySelector('link[rel="canonical"]');
    assert.equal(canonical.href, base + dir);
    assert.equal(og("url"), base + dir);
    assert.equal(og("title"), document.title);
    assert.equal(twitter("card"), "summary_large_image");
    assert.equal(twitter("image"), og("image"));
    assert.ok(og("image").startsWith(base));
    assert.equal(og("image:width"), "1200");
    assert.equal(og("image:height"), "630");
    const jpg = await readFile(
      new URL("../" + og("image").slice(base.length), import.meta.url),
    );
    assert.equal(jpg.readUInt16BE(), 0xffd8);
    assert.equal(og("video"), base + "demo/onetapinbox-preview-v3.mp4");
    assert.equal(og("video:type"), "video/mp4");
    assert.equal(og("video:width"), og("image:width"));
    assert.equal(og("video:height"), og("image:height"));
    const mp4 = await readFile(
      new URL("../" + og("video").slice(base.length), import.meta.url),
    );
    assert.equal(mp4.toString("ascii", 4, 8), "ftyp");
    assert.ok(
      mp4.indexOf("moov") > 0 && mp4.indexOf("moov") < mp4.indexOf("mdat"),
    );
    // Keep silent AAC so Telegram uses a full-width video instead of a narrow GIF.
    const header = mp4.subarray(0, mp4.indexOf("mdat"));
    assert.ok(header.includes("avc1") && header.includes("mp4a"));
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

test("old Pages links keep the language, theme, stack and anchor", async () => {
  const { runInNewContext } = await import("node:vm");
  const { parseHTML } = await import("linkedom");
  for (const [dir, params] of [
    ["", "?lang=ru&theme=dark#builder"],
    ["install/", "?lang=en&stack=php"],
    ["install/", "?lang=ru#local"],
  ]) {
    const { document } = parseHTML(
      await readFile(new URL(`../${dir}index.html`, import.meta.url), "utf8"),
    );
    const redirects = [];
    runInNewContext(document.querySelector("script").textContent, {
      document,
      URL,
      location: {
        href: "https://poliklot.github.io/OneTapInbox/" + dir + params,
        replace: (target) => redirects.push(target),
      },
      history: { replaceState() {} },
      matchMedia: () => ({ matches: false }),
    });
    assert.deepEqual(redirects, [
      "https://onetapinbox.poliklot.ru/" + dir + params,
    ]);
  }
});
