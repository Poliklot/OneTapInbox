import test from "node:test";
import assert from "node:assert/strict";
import { getInbox, domainOf, maskEmail, widgetText } from "../src/index.js";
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

test("all provider names are localized independently of the address", () => {
  for (const [domain, en, ru] of [
    ["rambler.ru", "Rambler Mail", "Рамблер Почта"],
    ["ya.ru", "Yandex Mail", "Яндекс Почта"],
    ["vk.com", "VK Mail", "VK Почта"],
    ["xmail.ru", "Mail.ru", "Mail.ru Почта"],
  ]) {
    const email = "hi@" + domain;
    const base = getInbox({ email });
    assert.equal(base.name, en);
    assert.equal(getInbox({ email, lang: "en-US" }).name, en);
    assert.deepEqual(getInbox({ email, lang: "ru-RU" }), { ...base, name: ru });
  }
  assert.equal(
    getInbox({ email: "hi@example.org", providerId: "rambler", lang: "en" })
      .name,
    "Rambler Mail",
  );
  for (const p of providers)
    assert.doesNotMatch(p.name, /\p{Script=Cyrillic}/u);
});

test("domains with shared or regional mailboxes use the correct destination", () => {
  for (const [domain, host] of [
    ["fastmail.fm", "app.fastmail.com"],
    ["email.com", "www.mail.com"],
    ["protonmail.ch", "mail.proton.me"],
    ["tutanota.com", "app.tuta.com"],
    ["gmx.de", "www.gmx.net"],
    ["gmx.com", "www.gmx.com"],
    ["126.com", "mail.126.com"],
    ["yeah.net", "mail.yeah.net"],
    ["yahoo.co.jp", "mail.yahoo.co.jp"],
    ["naver.com", "mail.naver.com"],
  ]) {
    assert.equal(
      new URL(getInbox({ email: "demo@" + domain }).webUrl).hostname,
      host,
    );
    assert.equal(getInbox({ email: "demo@sub." + domain }), null);
  }
});

test("catalog IDs and web aliases are unambiguous", () => {
  assert.equal(new Set(providers.map((p) => p.id)).size, providers.length);
  for (const p of providers) {
    for (const domain of Object.keys(p.webByDomain ?? {}))
      assert.ok(p.domains.includes(domain));
    for (const domain of p.domains) {
      const info = getInbox({ email: "demo@" + domain, target: "web" });
      assert.equal(info.appUrl, null);
      assert(!info.webUrl.includes("demo@"));
    }
  }
});

test("masked addresses preserve routing without exposing the local part", () => {
  for (const [email, expected] of [
    ["  alice+tag@GMAIL.com ", "a••••@gmail.com"],
    ["x@ya.ru", "••••@ya.ru"],
    ["***@mail.ru", "••••@mail.ru"],
    ["Юля@libero.it", "Ю••••@libero.it"],
    ["no-at", ""],
    ["a@b@c.com", ""],
    [null, ""],
  ]) {
    assert.equal(maskEmail(email), expected);
    assert.equal(maskEmail(expected), expected);
  }
  for (const provider of providers) {
    for (const domain of provider.domains) {
      const email = "sample@" + domain;
      const full = getInbox({ email });
      for (const redacted of [maskEmail(email), "***@" + domain])
        assert.deepEqual(getInbox({ email: redacted }), full);
    }
  }
});

test("hidden address copy is a complete sentence in each language", () => {
  for (const lang of ["ru", "en"]) {
    assert.deepEqual(widgetText(lang, "masked"), widgetText(lang));
    assert.deepEqual(widgetText(lang, "hidden"), {
      ...widgetText(lang),
      message:
        lang === "ru" ? "Мы отправили вам письмо." : "We sent you an email.",
    });
  }
});
