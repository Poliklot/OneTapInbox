import { readFile, writeFile } from "node:fs/promises";
import { format } from "prettier";
import { codeToHtml } from "shiki";
import { examples } from "./examples.js";

// Commit the rendered examples so Pages needs no build or client-side tokenizer.
const page = new URL("index.html", import.meta.url);
const parsers = {
  js: "babel",
  jsx: "babel",
  tsx: "typescript",
  vue: "vue",
  html: "html",
};
export async function renderExamples() {
  const sections = [];
  for (const [id, [name, ...files]] of Object.entries(examples)) {
    const blocks = [];
    for (const [file, lang, source, step] of files) {
      const parser = parsers[lang];
      const code = parser
        ? (
            await format(source, {
              parser,
              printWidth: 64,
              htmlWhitespaceSensitivity: "ignore",
            })
          ).trimEnd()
        : source;
      const html = await codeToHtml(code, {
        lang,
        theme: "github-dark",
        tabindex: 0,
      });
      if (step) blocks.push(`<p data-t="${step}"></p>`);
      blocks.push(
        `<div class="codebox"><div class="filename"><span${lang === "bash" ? ' data-t="terminal"' : ""}>${file}</span><button type="button" data-t="copy">Copy</button></div>${html}</div>`,
      );
    }
    sections.push(
      `<section id="${id}"><h2><a href="#${id}">${name}</a></h2><p data-t="${id}"></p>${blocks.join("\n")}</section>`,
    );
  }
  return sections.join("\n");
}
if (import.meta.main) {
  const html = await readFile(page, "utf8");
  const rendered = await renderExamples();
  await writeFile(
    page,
    html.replace(
      /<!-- examples -->[^]*?<!-- end examples -->/,
      () => `<!-- examples -->\n${rendered}\n<!-- end examples -->`,
    ),
  );
}
