import test from "node:test";
import assert from "node:assert/strict";
import { button, stylesheet } from "../src/server.js";
import { getInbox, widgetText } from "../src/index.js";
import { providers } from "../src/providers.js";

test("static output follows the browser catalog without recipient data", () => {
  assert.match(stylesheet, /^\/onetapinbox\/widget\.css\?v=[a-f0-9]{16}$/);
  for (const { domains, id } of providers)
    for (const domain of domains) {
      for (const lang of ["en", "ru-RU"]) {
        const email = "private@" + domain;
        const { name, webUrl } = getInbox({ email, lang, target: "web" });
        const html = button(email, lang);
        assert.equal(
          html,
          button(" another@" + domain.toUpperCase() + " ", lang),
        );
        assert.ok(html.includes('href="' + webUrl + '"'));
        assert.ok(
          html.includes(widgetText(lang).button.replace("{provider}", name)),
        );
        assert.ok(html.includes('src="/onetapinbox/icons/' + id + "."));
        assert.equal(html.match(/<img /g)?.length, 1);
        assert.doesNotMatch(html, /private|@|<script|file:\/\//);
      }
    }
});
test("unknown and invalid addresses produce plain hints", () => {
  for (const input of [
    null,
    "<a>",
    "a@constructor",
    "a@__proto__",
    "a@@gmail.com",
    "a b@gmail.com",
    "a@example.org",
  ])
    assert.equal(button(input), widgetText("en").unknown);
});

test("the downloadable list is a standalone map of direct HTTPS destinations", async () => {
  const { readFile } = await import("node:fs/promises");
  const { domains, license } = JSON.parse(
    await readFile(new URL("../docs/inboxes.json", import.meta.url), "utf8"),
  );
  assert.match(license, /ISC License/);
  const aliases = providers.flatMap((p) => p.domains);
  assert.deepEqual(Object.keys(domains).sort(), aliases.sort());
  for (const domain of aliases) {
    const url = new URL(domains[domain]);
    assert.equal(url.protocol, "https:");
    assert.equal(url.username + url.password, "");
    assert.equal(
      url.href,
      getInbox({ email: "private@" + domain, target: "web" }).webUrl,
    );
    assert.doesNotMatch(url.href, /private|authuser|poliklot\.github\.io/);
  }
});
