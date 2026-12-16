const vectors = new Set([
  "abv",
  "fastmail",
  "gmail",
  "icloud",
  "mailbox",
  "mailcom",
  "mailru",
  "outlook",
  "proton",
  "tuta",
  "vk",
  "yandex",
]);

export function iconFile(id) {
  return id + (vectors.has(id) ? ".svg" : ".png");
}
