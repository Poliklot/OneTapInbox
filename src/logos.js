import { logoUrl } from "./logo-url.js";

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

export function providerLogo(id) {
  const logo = document.createElement("img");
  logo.alt = "";
  logo.className = "oti-logo";
  if (tiles.has(id)) logo.classList.add("oti-tile");
  if (circles.has(id)) logo.classList.add("oti-round");
  logo.width = logo.height = 20;
  logo.referrerPolicy = "no-referrer";
  logo.onerror = () => logo.remove();
  logo.src = logoUrl(id);
  return logo;
}
