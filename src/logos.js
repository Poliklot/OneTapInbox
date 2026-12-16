import { providers } from "./providers.js";

// One sheet for every inbox. Changing the email never requests a provider URL.
export function providerLogo(id) {
  const logo = document.createElement("img");
  logo.alt = "";
  logo.className = "oti-logo";
  logo.width = logo.height = 20;
  logo.referrerPolicy = "no-referrer";
  logo.style.objectFit = "cover";
  const index = providers.findIndex((p) => p.id === id);
  logo.style.objectPosition =
    (100 * index) / (providers.length - 1) + "% center";
  logo.src = new URL("./logos.svg", import.meta.url).href;
  return logo;
}
