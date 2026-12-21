import { readFile, writeFile } from "node:fs/promises";
import { parseHTML } from "linkedom";
import { post } from "../src/post.js";
import { getInbox, widgetText } from "../src/index.js";
import { providerLogo } from "../src/logos.js";
import { samples } from "./samples.js";
import { messages as home } from "./messages.js";
import { messages as guide } from "../install/messages.js";
import { renderExamples } from "../install/build.js";

const path = (file) => new URL(file, import.meta.url);
const read = (file) => readFile(path(file), "utf8");
const header = await read("header.html.in");
const packages = await read("packages.html.in");
const initial = await read("initial.js");
const examples = await renderExamples();

// Run the actual custom element in a build-only document. Keep public pages inert.
const { document, customElements, HTMLElement } = parseHTML(
  "<html lang='en'><body></body></html>",
);
Object.assign(globalThis, { document, customElements, HTMLElement });
await import("../src/element.js");

function localized(en, ru) {
  const copy = document.createElement("span");
  for (const [lang, text] of Object.entries({ en, ru })) {
    const span = document.createElement("span");
    span.setAttribute("data-copy", lang);
    text.split("`").forEach((value, i) => {
      if (i % 2 === 0) span.append(value);
      else {
        const code = document.createElement("code");
        code.textContent = value;
        span.append(code);
      }
    });
    copy.append(span);
  }
  return copy.innerHTML;
}
function previewMarkup(host, docs) {
  const email = host.getAttribute("email");
  const inbox = getInbox({ email, target: "web" });
  const widget = document.createElement("one-tap-inbox");
  widget.setAttribute("email", email);
  if (host.hasAttribute("address"))
    widget.setAttribute("address", host.getAttribute("address"));
  document.body.append(widget);
  const root = widget.shadowRoot;
  const en = widgetText("en"),
    ru = widgetText("ru");
  root.querySelector("h2").innerHTML = localized(en.heading, ru.heading);
  root.querySelector("p").innerHTML = localized(en.message, ru.message);
  const button = root.querySelector("a");
  const img = button.querySelector("img");
  img.src = docs
    ? "../src/icons/" +
      new URL(img.src).pathname.split("/").pop() +
      "?no-inline"
    : "./src/logos.svg?v=2#" + inbox.id;
  button.innerHTML =
    img.outerHTML +
    localized(
      en.button.replace("{provider}", inbox.name),
      ru.button.replace("{provider}", inbox.name),
    );
  root.querySelector("style").textContent +=
    "\n:host(:lang(ru)) [data-copy=en],:host(:not(:lang(ru))) [data-copy=ru]{display:none}";
  const app = localized(en.app, ru.app);
  widget.remove();
  return `<template shadowrootmode="open">${root.innerHTML}</template>
 <script>
 {
 const host=document.currentScript.parentElement;
 host.setAttribute("theme", document.documentElement.dataset.theme);
 const ua=navigator.userAgent;
 const href=/Android/i.test(ua)?${JSON.stringify(getInbox({ email, target: "android" }).appUrl)}:/iPhone|iPad|iPod|Macintosh.*Mobile/i.test(ua)?${JSON.stringify(getInbox({ email, target: "ios" }).appUrl)}:null;
 if(href && host.shadowRoot){
 const link=document.createElement("a");
 link.href=href;
 link.rel="noopener noreferrer";
 link.innerHTML=${JSON.stringify(app)};
 host.shadowRoot.querySelector(".oti").append(link);
 }
 }
 </script>`;
}
// Crawlers read the prerendered head without running the language switcher.
function socialPreview(page, docs) {
  const root = "https://onetapinbox.poliklot.ru/";
  const url = docs ? root + "install/" : root;
  const canonical = page.createElement("link");
  canonical.rel = "canonical";
  canonical.href = url;
  page.querySelector('link[rel="icon"]').before(canonical, "\n    ");
  const image = root + "demo/onetapinbox-social-v1.jpg";
  const alt = "OneTapInbox shows an Open Gmail button for a Gmail address.";
  const title = page.title;
  const description = page.querySelector('meta[name="description"]').content;
  const tags = {
    "og:type": "website",
    "og:site_name": "OneTapInbox",
    "og:url": url,
    "og:title": title,
    "og:description": description,
    "og:image": image,
    "og:image:type": "image/jpeg",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "og:video": root + "demo/onetapinbox-preview-v3.mp4",
    "og:video:type": "video/mp4",
    "og:video:width": "1200",
    "og:video:height": "630",
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": alt,
  };
  const icon = page.querySelector('link[rel="icon"]');
  for (const [key, value] of Object.entries(tags)) {
    const meta = page.createElement("meta");
    meta.setAttribute("content", value);
    meta.setAttribute(key.startsWith("og:") ? "property" : "name", key);
    icon.before(meta, "\n    ");
  }
}

async function render(docs) {
  const messages = docs ? guide : home;
  const prefix = docs ? "../" : "./";
  const source = (await read(docs ? "../install/page.html.in" : "page.html.in"))
    .replace("<!-- packages -->", () => packages.replaceAll('="./', '="' + prefix))
    .replace("<!-- header -->", () => header.replaceAll('="./', '="' + prefix))
    .replace(
      "<!-- initial preferences -->",
      () => `<script>\n${initial}</script>`,
    )
    .replace("<!-- examples -->", () => examples);
  const page = parseHTML(source).document;
  socialPreview(page, docs);
  const $ = (s) => page.querySelector(s);
  $(".brand").insertAdjacentHTML("afterbegin", post);
  $("#language").innerHTML = localized("RU", "EN");
  for (const el of page.querySelectorAll("[data-t]")) {
    if (el.closest("dialog")) continue;
    const key = el.dataset.t;
    const suffix = key === "browse" ? " (" + samples.length + ")" : "";
    if (!messages.en[key] || !messages.ru[key]) throw Error(key);
    el.innerHTML = localized(
      messages.en[key] + suffix,
      messages.ru[key] + suffix,
    );
  }
  if (docs) {
    for (const section of page.querySelectorAll("article section")) {
      const link = page.createElement("a");
      link.href = "#" + section.id;
      link.innerHTML = section.querySelector("h2 a").innerHTML;
      $("#stacks").append(link);
    }
  } else {
    for (const provider of samples.slice(0, 5)) {
      const button = page.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", provider.name);
      button.setAttribute("aria-pressed", provider.id === "gmail");
      const img = providerLogo(provider.id);
      img.src = "./src/logos.svg?v=2#" + provider.id;
      button.append(img);
      $("#providers").append(button);
    }
  }
  const host = $("one-tap-inbox");
  const markup = previewMarkup(host, docs);
  host.prepend(page.createComment("preview"));
  return page.toString().replace("<!--preview-->", () => markup);
}
// A pending stylesheet can suppress the entire first paint in WKWebView.
// Keep the encrypted content separate and let the preview shell paint on its own.
const previewStyles = [
  (await read("font-face.css")).replaceAll("./fonts/", "../demo/fonts/"),
  await read("style.css"),
  await read("../preview/sample.css"),
  await read("../preview/partner.css"),
].join("\n");
const preview = (await read("../preview/page.html.in")).replace(
  "/* preview styles */",
  () => previewStyles,
);

// Both alphabets arrive in one cacheable stylesheet before text layout.
// The encrypted preview keeps the file-based faces required by its CSP.
let fonts = await read("font-face.css");
for (const [, file] of fonts.matchAll(/url\("(.+?\.woff2)"\)/g)) {
  const data = await readFile(path(file), "base64");
  fonts = fonts.replace(file, "data:font/woff2;base64," + data);
}
for (const [file, html] of [
  ["fonts.css", fonts],
  ["../preview/index.html", preview],
  ["../index.html", await render(false)],
  ["../install/index.html", await render(true)],
]) {
  if (html.includes("file:///")) throw Error("Local URL in output");
  if (process.argv.includes("--check")) {
    if (html !== (await read(file)))
      throw Error("Run npm run guide to regenerate " + file);
  } else await writeFile(path(file), html);
}
