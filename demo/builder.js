import { count } from "./site.js?v=domain1";
import { getInbox, maskEmail, widgetText } from "../src/index.js";
import { messages } from "./messages.js";
import { providerLogo } from "../src/logos.js";

const $ = (selector) => document.querySelector(selector);
const dialog = $("#builder");
const example = $("#example");
const snippet = $("#snippet");

// Only fixed attribute/property names, native colors and bounded numeric values
// are written to the embed. Text is serialized by the browser as an attribute.
const presets = {
  classic: {
    light: {
      surface: "#ffffff",
      ink: "#132448",
      accent: "#2555eb",
      text: "#ffffff",
    },
    dark: {
      surface: "#1b2b49",
      ink: "#edf3ff",
      accent: "#a4c4ff",
      text: "#101c38",
    },
    radius: 26,
    "button-radius": 14,
  },
  graphite: {
    light: {
      surface: "#f6f7f8",
      ink: "#191c22",
      accent: "#191c22",
      text: "#ffffff",
    },
    dark: {
      surface: "#242527",
      ink: "#fafafa",
      accent: "#fafafa",
      text: "#17191e",
    },
    radius: 4,
    "button-radius": 0,
  },
  mint: {
    light: {
      surface: "#dcfaed",
      ink: "#103d35",
      accent: "#056651",
      text: "#ffffff",
    },
    dark: {
      surface: "#103d35",
      ink: "#dcfaed",
      accent: "#79e5ba",
      text: "#082e23",
    },
    radius: 38,
    "button-radius": 48,
  },
  peach: {
    light: {
      surface: "#fff1df",
      ink: "#55251e",
      accent: "#c33b1d",
      text: "#ffffff",
    },
    dark: {
      surface: "#472720",
      ink: "#fff1df",
      accent: "#ffac7e",
      text: "#48211c",
    },
    radius: 22,
    "button-radius": 9,
  },
  iris: {
    light: {
      surface: "#f1ebff",
      ink: "#342355",
      accent: "#6937cf",
      text: "#ffffff",
    },
    dark: {
      surface: "#302247",
      ink: "#f1ebff",
      accent: "#cdacff",
      text: "#291747",
    },
    radius: 16,
    "button-radius": 48,
  },
  midnight: {
    light: {
      surface: "#161d36",
      ink: "#f5f7ff",
      accent: "#bfc7ff",
      text: "#151935",
    },
    dark: {
      surface: "#0e1020",
      ink: "#f5f7ff",
      accent: "#bfc7ff",
      text: "#151935",
    },
    radius: 26,
    "button-radius": 12,
  },
};
const colors = Object.keys(presets.classic.light);
const radii = ["radius", "button-radius"];
let palette;
let scheme = "auto";
let locale = "auto";
let layout = "full";
let address = "full";
function currentScheme() {
  return scheme === "auto" ? document.documentElement.dataset.theme : scheme;
}
const labels = {
  heading: "heading",
  message: "message",
  button: "button-label",
  app: "app-label",
  unknown: "fallback",
};
const cardOnly = new Set(["surface", "radius", "heading", "message"]);

function field(key, container) {
  const el = document.createElement("div");
  el.className = cardOnly.has(key) ? "field card-only" : "field";
  const title = document.createElement("label");
  title.htmlFor = key;
  title.dataset.t =
    key === "button" ? "buttonText" : key === "unknown" ? "fallback" : key;
  el.append(title);
  $(container).append(el);
  return el;
}

function contrastRatio(a, b) {
  const luminance = (hex) => {
    const linear = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

function refresh() {
  const compact = layout === "compact";
  dialog.classList.toggle("compact", compact);
  for (const button of $("#formats").children)
    button.setAttribute("aria-pressed", button.id === layout);
  example.toggleAttribute("compact", compact);
  example.toggleAttribute("plain", layout === "plain");
  example.toggleAttribute("no-logo", !$("#logo").checked);
  for (const button of $("#address-mode").children)
    button.setAttribute("aria-pressed", button.dataset.address === address);
  if (address === "full" || compact) example.removeAttribute("address");
  else example.setAttribute("address", address);
  example.setAttribute("theme", currentScheme());
  for (const key of [...colors, ...radii]) {
    const property = "--oti-" + key;
    const initial = presets.classic;
    const numeric = radii.includes(key);
    let value;
    let unchanged;
    if (numeric) {
      value = $("#" + key).value + "px";
      unchanged = value === initial[key] + "px";
    } else if (scheme === "auto") {
      const light = palette.light[key];
      const dark = palette.dark[key];
      value = light === dark ? light : `light-dark(${light}, ${dark})`;
      unchanged = light === initial.light[key] && dark === initial.dark[key];
    } else {
      value = palette[scheme][key];
      unchanged = value === initial[scheme][key];
    }
    if ((compact && cardOnly.has(key)) || unchanged)
      example.style.removeProperty(property);
    else example.style.setProperty(property, value);
  }
  for (const mini of document.querySelectorAll("#formats .mini")) {
    for (const key of colors)
      mini.style.setProperty("--" + key, palette[currentScheme()][key]);
    for (const key of radii)
      mini.style.setProperty("--" + key, $("#" + key).value + "px");
  }
  for (const button of $("#presets").children) {
    const preset = presets[button.dataset.preset];
    const matches =
      radii.every((key) => preset[key] === Number($("#" + key).value)) &&
      ["light", "dark"].every((mode) =>
        colors.every((key) => palette[mode][key] === preset[mode][key]),
      );
    button.setAttribute("aria-pressed", matches);
  }
  if (!example.style.length) example.removeAttribute("style");
  const defaults = widgetText(example.lang, address);
  for (const [key, attribute] of Object.entries(labels)) {
    const value = $("#" + key).value.trim();
    if (!value || value === defaults[key] || (compact && cardOnly.has(key)))
      example.removeAttribute(attribute);
    else example.setAttribute(attribute, value);
  }
  const { accent, text, surface, ink } = palette[currentScheme()];
  $("#contrast").hidden =
    contrastRatio(accent, text) >= 4.5 &&
    (compact || contrastRatio(surface, ink) >= 4.5);

  const copy = example.cloneNode(false);
  copy.removeAttribute("id");
  // In private modes the snippet itself should contain only the displayed information.
  const sample = example.getAttribute("email");
  if (compact || address === "hidden")
    copy.setAttribute("email", "***@" + sample.split("@")[1]);
  else if (address === "masked") copy.setAttribute("email", maskEmail(sample));

  // Automatic settings resolve on the recipient's page, not the author's.
  if (scheme === "auto") copy.removeAttribute("theme");
  if (locale === "auto") copy.removeAttribute("lang");
  if (copy.style.length) {
    const declarations = copy.style.cssText.split("; ").join(";\n    ");
    copy.setAttribute("style", "\n    " + declarations + "\n  ");
  }
  // The preview uses public samples, never a visitor's typed address.
  const local = $("#self-host").checked;
  const source = local
    ? "./src/element.js"
    : "https://onetapinbox.poliklot.ru/src/element.js";
  const tip = $("#host-tip");
  tip.dataset.t = local ? "localHosting" : "hosting";
  tip.textContent = messages[document.documentElement.lang][tip.dataset.t];
  snippet.textContent =
    `<script type="module" referrerpolicy="no-referrer"\n  src="${source}"></script>\n` +
    copy.outerHTML;
}

function showPanel(id) {
  for (const panel of dialog.querySelectorAll(".panel"))
    panel.hidden = panel.id !== id;
  for (const tab of dialog.querySelectorAll("[role=tab]")) {
    const active = tab.dataset.panel === id;
    tab.setAttribute("aria-selected", active);
    tab.tabIndex = active ? 0 : -1;
  }
}

function updateService(domain) {
  if (domain) example.setAttribute("email", "hello@" + domain);
  const info = getInbox({
    email: example.getAttribute("email"),
    lang: document.documentElement.lang,
  });
  const button = $("#service");
  button.querySelector("img")?.remove();
  if (info) button.prepend(providerLogo(info.id));
  button.querySelector("span").textContent =
    info?.name || $("#other").textContent;
  refresh();
}

function sync() {
  const previous = widgetText(example.lang, address);
  example.lang = locale === "auto" ? document.documentElement.lang : locale;
  const defaults = widgetText(example.lang, address);
  for (const key of Object.keys(labels)) {
    const input = $("#" + key);
    if (input.value === previous[key]) input.value = defaults[key];
    input.placeholder = defaults[key];
  }
  for (const b of $("#locale").children)
    b.setAttribute("aria-pressed", b.dataset.locale === locale);
  for (const b of $("#scheme").children)
    b.setAttribute("aria-pressed", b.dataset.scheme === scheme);
  const mode = currentScheme();
  for (const key of colors) {
    const value = palette[mode][key];
    $("#pick-" + key).value = value;
    $("#" + key).value = value.toUpperCase();
    $("#" + key).removeAttribute("aria-invalid");
  }
  for (const button of $("#presets").children) {
    const preset = presets[button.dataset.preset];
    for (const key of colors)
      button.firstChild.style.setProperty("--" + key, preset[mode][key]);
  }
  updateService();
}

function applyPreset(preset) {
  palette = structuredClone(preset);
  for (const key of radii) {
    $("#" + key).value = preset[key];
    $("#" + key + "-value").textContent = preset[key] + " px";
  }
  sync();
}

function showCustom(open) {
  $("#presets").hidden = open;
  $("#custom").hidden = !open;
  $("#customize").setAttribute("aria-expanded", open);
}

function reset() {
  showCustom(false);
  scheme = "auto";
  locale = "auto";
  layout = "full";
  address = "full";
  $("#logo").checked = true;
  $("#self-host").checked = false;
  const defaults = widgetText(example.lang, address);
  for (const key of Object.keys(labels)) $("#" + key).value = defaults[key];
  applyPreset(presets.classic);
}

export function setupBuilder(copyCode, openDirectory) {
  for (const [name, preset] of Object.entries(presets)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.preset = name;
    const swatch = document.createElement("span");
    swatch.className = "mini";
    swatch.setAttribute("aria-hidden", "true");
    for (const key of radii)
      swatch.style.setProperty("--" + key, preset[key] + "px");
    const label = document.createElement("span");
    label.dataset.t = name;
    button.append(swatch, label);
    button.onclick = () => applyPreset(preset);
    $("#presets").append(button);
  }
  $("#customize").onclick = () => showCustom($("#custom").hidden);
  for (const key of colors) {
    const container = field(key, "#colors");
    const row = document.createElement("div");
    row.className = "color-control";
    const swatch = document.createElement("input");
    swatch.type = "color";
    swatch.id = "pick-" + key;
    const label = container.querySelector("label");
    label.id = "label-" + key;
    swatch.setAttribute("aria-labelledby", label.id);
    const hex = document.createElement("input");
    hex.id = key;
    hex.type = "text";
    hex.maxLength = 7;
    hex.autocomplete = "off";
    hex.spellcheck = false;
    swatch.oninput = () => {
      palette[currentScheme()][key] = swatch.value;
      hex.value = swatch.value.toUpperCase();
      hex.removeAttribute("aria-invalid");
      refresh();
    };
    hex.oninput = () => {
      const value = hex.value.trim().replace(/^#/, "");
      if (!/^[a-f0-9]{6}$/i.test(value)) {
        hex.setAttribute("aria-invalid", "true");
        return;
      }
      hex.removeAttribute("aria-invalid");
      swatch.value = "#" + value;
      palette[currentScheme()][key] = swatch.value;
      refresh();
    };
    hex.onblur = () => swatch.oninput();
    row.append(swatch, hex);
    container.append(row);
  }
  for (const key of radii) {
    const container = field(key, "#corners");
    const range = document.createElement("input");
    range.type = "range";
    range.id = key;
    range.max = "48";
    const value = document.createElement("output");
    value.id = key + "-value";
    value.htmlFor.add(key);
    range.oninput = () => {
      value.textContent = range.value + " px";
      refresh();
    };
    container.append(value, range);
  }
  for (const key of Object.keys(labels)) {
    const container = field(key, "#texts");
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = key === "message" || key === "unknown" ? 140 : 70;
    input.id = key;
    input.oninput = refresh;
    container.append(input);
    if (key === "button") {
      const hint = document.createElement("small");
      hint.dataset.t = "variable";
      container.append(hint);
    }
  }
  const tabs = [...dialog.querySelectorAll("[role=tab]")];
  for (const tab of tabs) tab.onclick = () => showPanel(tab.dataset.panel);
  $(".tabs").onkeydown = (event) => {
    const current = tabs.indexOf(event.target);
    const next = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    showPanel(tab.dataset.panel);
    tab.focus();
  };
  $("#reset").onclick = reset;
  $("#logo").onchange = refresh;
  $("#service").onclick = () => openDirectory(updateService);
  $("#close").onclick = () => dialog.close();
  for (const button of $("#formats").children)
    button.onclick = () => {
      layout = button.id;
      refresh();
    };
  for (const button of $("#address-mode").children)
    button.onclick = () => {
      const input = $("#message");
      const wasDefault =
        input.value === widgetText(example.lang, address).message;
      address = button.dataset.address;
      input.placeholder = widgetText(example.lang, address).message;
      if (wasDefault) input.value = input.placeholder;
      refresh();
    };
  for (const button of $("#scheme").children)
    button.onclick = () => {
      scheme = button.dataset.scheme;
      sync();
    };
  for (const button of $("#locale").children)
    button.onclick = () => {
      locale = button.dataset.locale;
      sync();
    };
  $("#self-host").onchange = refresh;
  $("#copy").onclick = $("#copy-snippet").onclick = () => copyCode(snippet);
  $("#download").onclick = () => {
    const file = new Blob(
      [
        "<!doctype html>\n<html" +
          (locale === "auto" ? "" : ' lang="' + locale + '"') +
          '>\n<meta charset="utf-8"><meta name="color-scheme" content="light dark">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>OneTapInbox</title>\n<body>\n',
        snippet.textContent,
        "\n</body></html>",
      ],
      { type: "text/html" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "onetapinbox.html";
    link.click();
    count("download/html");
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  reset();
  return {
    sync,
    open(domain) {
      updateService(domain);
      showPanel("appearance");
      dialog.showModal();
      dialog.scrollTop = 0;
    },
  };
}
