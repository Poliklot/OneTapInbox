import catalog from "./catalog.json" with { type: "json" };

// Only trusted, prebuilt strings cross the HTML boundary. Never cache user input.
export const stylesheet = catalog.css;
export function button(email, lang = "en") {
  const locale = /^ru(?:-|$)/i.test(lang) ? 1 : 0;
  const domain =
    typeof email === "string" && /^[^@\s]+@([^@\s]+)$/.exec(email.trim())?.[1];
  const index = domain && catalog.domains[domain.toLowerCase()];
  return Number.isInteger(index)
    ? catalog.buttons[index][locale]
    : catalog.unknown[locale];
}
