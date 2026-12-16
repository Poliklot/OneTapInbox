import test from "node:test";
import assert from "node:assert/strict";
import { getInbox, domainOf } from "../src/index.js";
import { providers } from "../src/providers.js";
import { lookupProvider } from "../src/mx.js";

test("every alias resolves uniquely in browser and server without DNS", async () => {
  const seen = new Set();
  for (const p of providers)
    for (const domain of p.domains) {
      assert.ok(!seen.has(domain));
      seen.add(domain);
      const info = getInbox({
        email: " Example+test@" + domain.toUpperCase() + " ",
      });
      assert.equal(info.id, p.id);
      assert.equal(new URL(info.webUrl).protocol, "https:");
      assert.equal(await lookupProvider(domain, () => assert.fail()), p.id);
    }
});
test("unknowns and malformed addresses never compose a message", () => {
  for (const email of [
    "",
    null,
    "no-at",
    "a@@gmail.com",
    "a@gmail.com/",
    "a@localhost",
    "a@unknown.example",
    "a@-test.com",
    "a@a..com",
  ])
    assert.equal(getInbox({ email }), null);
  assert.equal(domainOf("a@Example.ORG"), "example.org");
});
test("Gmail search and account selection are opt-in", () => {
  const email = "person+test@gmail.com";
  assert.equal(
    getInbox({ email }).webUrl,
    "https://mail.google.com/mail/#inbox",
  );
  const url = new URL(
    getInbox({ email, selectAccount: true, sender: "hi@example.org" }).webUrl,
  );
  assert.equal(url.searchParams.get("authuser"), email);
  assert.equal(decodeURIComponent(url.hash), "#search/from:hi@example.org");
});
test("apps and corporate provider hints", () => {
  assert.equal(
    getInbox({ email: "a@gmail.com", target: "ios" }).appUrl,
    "googlegmail://",
  );
  assert.equal(
    getInbox({ email: "a@corp.example", providerId: "outlook" }).webUrl,
    "https://outlook.office.com/mail/",
  );
  assert.equal(
    getInbox({
      email: "a@gmail.com",
      providerId: "evil",
      target: "constructor",
    }).appUrl,
    null,
  );
});
test("MX priority, boundary matching, null and error handling", async () => {
  const resolve = async (domain) => {
    assert.equal(domain, "corp.example.");
    return [
      { priority: 10, exchange: "mx.yandex.net" },
      { priority: 1, exchange: "ASPMX.L.GOOGLE.COM." },
    ];
  };
  assert.equal(await lookupProvider("corp.example", resolve), "gmail");
  assert.equal(
    await lookupProvider("corp.example", async () => [
      { exchange: "notmx.yandex.net" },
    ]),
    null,
  );
  await assert.rejects(lookupProvider("a@corp.example", resolve), TypeError);
  await assert.rejects(
    lookupProvider("corp.example", async () => {
      throw Error("timeout");
    }),
    /timeout/,
  );
});
