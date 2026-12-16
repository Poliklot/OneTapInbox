import { readFile, writeFile } from "node:fs/promises";
import { providers } from "../src/providers.js";

export async function makeSheet() {
  const images = await Promise.all(
    providers.map(async ({ id }, i) => {
      let mime = "image/svg+xml";
      let data;
      try {
        data = await readFile(
          new URL("./icons/" + id + ".svg", import.meta.url),
        );
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        mime = "image/png";
        data = await readFile(
          new URL("./icons/" + id + ".png", import.meta.url),
        );
      }
      // A small gutter prevents adjacent marks bleeding into fractional pixels.
      return `  <image id="${id}" x="${64 * i + 2}" y="2" width="60" height="60" href="data:${mime};base64,${data.toString("base64")}"/>`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${images.length * 64}" height="64" viewBox="0 0 ${images.length * 64} 64">\n${images.join("\n")}\n</svg>\n`;
}

if (import.meta.main)
  await writeFile(
    new URL("../src/logos.svg", import.meta.url),
    await makeSheet(),
  );
