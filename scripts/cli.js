#!/usr/bin/env node
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { button, stylesheet } from "../src/server.js";

const [, , command, value, lang] = process.argv;
if (command === "assets") {
  const dest = join(value || "public", "onetapinbox");
  mkdirSync(dest, { recursive: true });
  for (const path of ["widget.css", "icons"]) {
    cpSync(new URL("../src/" + path, import.meta.url), join(dest, path), {
      recursive: true,
    });
  }
} else if (command === "html" && value && !value.includes("@")) {
  console.log(
    `<link rel="stylesheet" href="${stylesheet}">\n${button("x@" + value, lang)}`,
  );
} else {
  console.error(
    "Usage: onetapinbox assets [publicDir] | onetapinbox html <domain> [lang]",
  );
  process.exitCode = 1;
}
