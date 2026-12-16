import assert from "node:assert/strict";
import test from "node:test";
import { parsePreviewLink } from "../preview/link.js";

const id = "0123456789abcdef".repeat(2);
const key = "-_" + "Z".repeat(41);
const token = id + "." + key;

test("existing partner and single-key preview links still work", () => {
  assert.deepEqual(parsePreviewLink("#" + key), { id: undefined, key });
  assert.deepEqual(parsePreviewLink("#" + token), { id, key });
});

test("recover a full link pasted from a message without changing the key", () => {
  for (const text of [
    "https://example.org/preview/#" + token + "\\",
    "#" + token + "%5C",
    "#" + id + "%2E" + key + ").",
    "#" + id + ".\u200b" + key + "\n",
    "«https://example.org/preview/#" + token + "»",
  ])
    assert.deepEqual(parsePreviewLink(text), { id, key });
});

test("missing and damaged secrets never resolve to a preview file", () => {
  for (const text of [
    "",
    "#",
    id,
    token.slice(0, -1),
    token + "X",
    "%ZZ",
    "../" + token,
    id + "." + key.replace("_", "/"),
  ])
    assert.equal(parsePreviewLink(text), null);
});
