// Enclosed marks already have their own background. Keep a slim keyline
// for contrast on tinted buttons instead of framing them a second time.
const tiles = new Set([
  "abv",
  "aol",
  "freenet",
  "gmx",
  "hey",
  "icloud",
  "kakao",
  "laposte",
  "mailbox",
  "meta",
  "rambler",
  "sfr",
  "tuta",
  "vk",
  "webde",
  "yahoo",
]);
const circles = new Set(["fastmail", "libero", "onet", "qq"]);

// One sheet for every inbox. Changing the email never requests a provider URL.
export function providerLogo(id) {
  const logo = document.createElement("img");
  logo.alt = "";
  logo.className = "oti-logo";
  if (tiles.has(id)) logo.classList.add("oti-tile");
  if (circles.has(id)) logo.classList.add("oti-round");
  logo.width = logo.height = 20;
  logo.referrerPolicy = "no-referrer";
  // Keep the new square views separate from cached copies of the old strip.
  const url = new URL("./logos.svg?v=2", import.meta.url);
  url.hash = id;
  logo.src = url.href;
  return logo;
}
