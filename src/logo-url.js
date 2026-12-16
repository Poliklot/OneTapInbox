// Only catalog IDs reach this resolver. Never use an address or domain as a path.
const vectors = new Set([
  "abv",
  "fastmail",
  "gmail",
  "icloud",
  "libero",
  "mailbox",
  "mailcom",
  "mailru",
  "outlook",
  "proton",
  "tuta",
  "vk",
  "yandex",
]);

export function logoFile(id) {
  return id + (vectors.has(id) ? ".svg" : ".png");
}

export function logoUrl(id) {
  // Keep small icons as separate assets in Vite builds, too.
  const file = logoFile(id);
  return new URL(`./icons/${file}?no-inline`, import.meta.url).href;
}
