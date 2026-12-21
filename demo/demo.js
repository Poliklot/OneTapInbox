import { messages } from "./messages.js";
import { samples } from "./samples.js";
import { count, setupSite } from "./site.js?v=domain1";
import "../src/element.js";
import { domainOf, getInbox } from "../src/index.js";
import { providerName } from "../src/providers.js";
import { providerLogo } from "../src/logos.js";
import { setupBuilder } from "./builder.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#email");
const preview = $("#preview");
const directory = $("#directory");
let language;
let chooseService;

const builder = setupBuilder(copy, openDirectory);
$("#get").onclick = () => {
  const domain = domainOf(input.value);
  builder.open(
    samples.some((p) => p.domains.includes(domain)) ? domain : "gmail.com",
  );
  const url = new URL(location.href);
  count("builder");
  url.hash = "builder";
  history.replaceState(null, "", url);
};
$("#builder").onclose = () => {
  if (location.hash === "#builder") {
    const url = new URL(location.href);
    url.hash = "";
    history.replaceState(null, "", url);
  }
};
const buttons = samples.map((provider, i) => {
  const list = $("#providers");
  const button = list.children[i] || document.createElement("button");
  if (!button.parentElement) {
    button.hidden = true;
    button.type = "button";
    button.append(providerLogo(provider.id));
    list.append(button);
  }
  button.onclick = () => select(provider.domains[0]);
  return button;
});
function filterServices() {
  const query = $("#find").value.toLowerCase().trim().split("@").pop();
  const results = $("#results");
  results.replaceChildren();
  results.scrollTop = 0;
  for (const provider of samples) {
    const name = providerName(provider, language);
    const domain =
      provider.domains.find((d) => d === query) ??
      provider.domains.find((d) => d.includes(query));
    if (
      !domain &&
      ![provider.name, provider.nameRu].some((label) =>
        label?.toLowerCase().includes(query),
      )
    )
      continue;
    const sample = domain || provider.domains[0];
    const button = document.createElement("button");
    const label = document.createElement("span");
    const alias = document.createElement("small");
    label.textContent = name;
    alias.textContent = sample;
    label.append(alias);
    button.append(providerLogo(provider.id), label);
    button.onclick = () => {
      chooseService(sample);
      directory.close();
    };
    results.append(button);
  }
  $("#missing").hidden = !!results.childElementCount;
}
function openDirectory(onSelect) {
  chooseService = onSelect;
  $("#other").hidden = !$("#builder").open;
  $("#find").value = "";
  filterServices();
  directory.showModal();
  $("#find").focus();
}
$("#browse").onclick = () => openDirectory(select);
$("#other").onclick = () => {
  chooseService("example.org");
  directory.close();
};
$("#find").oninput = filterServices;
$("#find").onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    $("#results button")?.click();
  }
};
$("#directory .dismiss").onclick = () => directory.close();
let index = 0;
function render() {
  const email = input.value;
  $("#measure").textContent = email || input.placeholder;
  preview.setAttribute("email", email);
  const current = getInbox({ email })?.id;
  index = samples.findIndex((p) => p.id === current);
  $("#hint").textContent = messages[language][current ? "hint" : "unknown"];
  // Keep the five examples still while the selected service is visible.
  const selected = buttons[index];
  if (!selected || selected.hidden || buttons.every((b) => !b.hidden)) {
    const start = Math.min(Math.max(0, index - 2), samples.length - 5);
    buttons.forEach((b, i) => (b.hidden = i < start || i >= start + 5));
  }
  buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
}
function select(domain) {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    preview.shadowRoot
      .querySelector(".post")
      .animate(
        [
          { transform: "none" },
          { transform: "translate(4px,-6px) rotate(7deg)" },
          { transform: "none" },
        ],
        { duration: 380, easing: "ease-out" },
      );
  }
  input.value = "hello@" + domain;
  render();
}
function step(n) {
  const start = index < 0 && n < 0 ? 0 : index;
  select(samples[(start + n + samples.length) % samples.length].domains[0]);
}
function translate() {
  const text = messages[language];
  preview.lang = language;
  $("#scheme").setAttribute("aria-label", text.theme);
  $("#locale").setAttribute("aria-label", text.locale);
  buttons.forEach((button, i) => {
    const name = providerName(samples[i], language);
    button.title = name;
    button.setAttribute("aria-label", name);
  });
  $("#browse span").textContent = text.browse + " (" + samples.length + ")";
  $("#find").placeholder = text.search;
  $("#find").setAttribute("aria-label", text.search);
  for (const button of document.querySelectorAll(".dismiss"))
    button.setAttribute("aria-label", text.close);
  for (const id of ["prev", "next", "install"])
    $("#" + id).setAttribute("aria-label", text[id]);
  input.setAttribute("aria-label", text.address);
}

$("#prev").onclick = () => step(-1);
$("#next").onclick = () => step(1);
document.addEventListener("keydown", (event) => {
  if (
    $("dialog[open]") ||
    event.target === input ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  if (event.key === "ArrowLeft") step(-1);
  if (event.key === "ArrowRight") step(1);
});
input.oninput = render;
input.onkeydown = (event) => {
  if (event.key === "Enter" && !event.isComposing)
    preview.shadowRoot.querySelector("a")?.click();
};
function integrationTip() {
  const text = messages[language];
  const example = $("#example");
  if (
    example.hasAttribute("compact") ||
    example.getAttribute("address") === "hidden"
  )
    return text.hiddenTip;
  return example.getAttribute("address") === "masked"
    ? text.maskedTip
    : text.tip;
}
function showCode() {
  $("#instructions").textContent =
    messages[language].instructions + " " + integrationTip();
  $("#code").showModal();
}
$("#show-code").onclick = showCode;
$("#code .dismiss").onclick = () => $("#code").close();
let timer;
let lastNote;
async function copy(code) {
  if (lastNote) lastNote.textContent = "";
  const text = messages[language];
  let message;
  try {
    await navigator.clipboard.writeText(code.textContent);
    count(code.id === "snippet" ? "copy/widget" : "copy/command");
    message =
      code.id === "snippet"
        ? text.copied + " " + integrationTip()
        : text.copied;
  } catch {
    if (code.id === "snippet" && !$("#code").open) showCode();
    window.getSelection().selectAllChildren(code);
    message = text.manual;
  }
  const note =
    $("#code[open] .note") || $("#builder[open] .note") || $("body > .note");
  note.textContent = message;
  lastNote = note;
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      note.textContent = "";
    },
    code.id === "snippet" ? 3500 : 1900,
  );
}
$("#install").onclick = () => copy($("#install code"));

setupSite(messages, (lang, theme) => {
  language = lang;
  preview.setAttribute("theme", theme);
  translate();
  render();
  builder.sync();
  if (directory.open) filterServices();
});

if (location.hash === "#builder") $("#get").click();
