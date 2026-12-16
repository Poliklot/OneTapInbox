// The demo already needs every logo for its directory. Keep lookups local
// while visitors try addresses by switching views in the same image.
export function logoUrl(id) {
  return new URL(`../src/logos.svg?v=2#${id}`, import.meta.url).href;
}
