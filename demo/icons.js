import { readFile, writeFile } from "node:fs/promises";
import { logoFile } from "../src/logo-url.js";
import { providers } from "../src/providers.js";

export async function makeSheet() {
  const images = await Promise.all(
    providers.map(async ({ id }, i) => {
      const file = logoFile(id);
      const mime = file.endsWith(".svg") ? "image/svg+xml" : "image/png";
      const data = await readFile(
        new URL("../src/icons/" + file, import.meta.url),
      );
      const x = 64 * i;
      return `  <view id="${id}" viewBox="${x} 0 64 64"/>\n  <image x="${x}" width="64" height="64" href="data:${mime};base64,${data.toString("base64")}"/>`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">\n${images.join("\n")}\n</svg>\n`;
}

if (import.meta.main)
  await writeFile(
    new URL("../src/logos.svg", import.meta.url),
    await makeSheet(),
  );
