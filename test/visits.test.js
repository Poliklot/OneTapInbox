import assert from "node:assert/strict";
import test from "node:test";
import { startVisits } from "../demo/visits.js";

test("the public counter only sends fixed page and action names", (t) => {
  const hits = [];
  const storage = new Map();
  const window = new EventTarget();
  window.top = window;
  const document = Object.assign(new EventTarget(), {
    documentElement: { lang: "en" },
    visibilityState: "hidden",
    referrer: "https://example.org/a/private/path?token=secret",
  });
  const location = new URL(
    "https://onetapinbox.poliklot.ru/?email=private#secret",
  );
  for (const [key, value] of Object.entries({
    window,
    document,
    location,
    screen: { width: 800 },
    localStorage: { getItem: (key) => storage.get(key) },
    fetch: async (target, options) => hits.push({ target, options }),
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
  }

  const count = startVisits(location.hash);
  assert.equal(hits.length, 0);
  document.visibilityState = "visible";
  document.dispatchEvent(new Event("visibilitychange"));
  document.dispatchEvent(new Event("visibilitychange"));
  count("private@example.org");
  count("copy/php");
  storage.set("skipgc", "t");
  count("builder");
  storage.clear();

  for (const url of [
    "https://onetapinbox.poliklot.ru/preview/#secret",
    "https://example.org/",
  ]) {
    location.href = url;
    assert.equal(startVisits(location.hash), undefined);
  }
  assert.equal(hits.length, 2);
  const [page, action] = hits.map(({ target, options }) => {
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.method, "POST");
    assert.doesNotMatch(target, /secret|private|email|token/);
    const url = new URL(target, "https://onetapinbox.poliklot.ru");
    assert.equal(
      url.origin + url.pathname,
      "https://onetapinbox.poliklot.ru/analytics/count",
    );
    return url.searchParams;
  });
  assert.equal(page.get("p"), "/onetapinbox/");
  assert.equal(page.get("r"), "https://example.org");
  assert.equal(action.get("p"), "onetapinbox/copy/php");
  assert.equal(action.get("e"), "true");
  assert.equal(action.has("r"), false);
});
