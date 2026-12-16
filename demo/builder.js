import { widgetText } from "../src/index.js";
import { providerName } from "../src/providers.js";

const $ = (selector) => document.querySelector(selector);
const dialog = $("#builder");
const example = $("#example");
const snippet = $("#snippet");

// Only fixed attribute/property names, native colors and bounded numeric values
// are written to the embed. Text is serialized by the browser as an attribute.
const colors = {
  surface: "#ffffff",
  ink: "#132448",
  accent: "#2555eb",
  text: "#ffffff",
};
const radii = { radius: 26, "button-radius": 14 };
const presets = {
  classic: { ...colors, ...radii, art: true },
  graphite: {
    surface: "#f6f7f8",
    ink: "#191c22",
    accent: "#191c22",
    text: "#ffffff",
    radius: 4,
    "button-radius": 0,
    art: false,
  },
  mint: {
    surface: "#dcfaed",
    ink: "#103d35",
    accent: "#056651",
    text: "#ffffff",
    radius: 38,
    "button-radius": 48,
    art: false,
  },
  peach: {
    surface: "#fff1df",
    ink: "#55251e",
    accent: "#c33b1d",
    text: "#ffffff",
    radius: 22,
    "button-radius": 9,
    art: true,
  },
  iris: {
    surface: "#f1ebff",
    ink: "#342355",
    accent: "#6937cf",
    text: "#ffffff",
    radius: 16,
    "button-radius": 48,
    art: false,
  },
  midnight: {
    surface: "#161d36",
    ink: "#f5f7ff",
    accent: "#bfc7ff",
    text: "#151935",
    radius: 26,
    "button-radius": 12,
    art: false,
  },
};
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
  const compact = example.hasAttribute("compact");
  dialog.classList.toggle("compact", compact);
  $("#full").setAttribute("aria-pressed", !compact);
  $("#compact").setAttribute("aria-pressed", compact);
  const appearance = { art: $("#art").checked };
  example.toggleAttribute("plain", !compact && !appearance.art);
  for (const [key, initial] of Object.entries({ ...colors, ...radii })) {
    const numeric = key in radii;
    const input = $(numeric ? "#" + key : "#pick-" + key);
    const value = input.value;
    appearance[key] = numeric ? Number(value) : value;
    const property = "--oti-" + key;
    if ((compact && cardOnly.has(key)) || String(initial) === value)
      example.style.removeProperty(property);
    else example.style.setProperty(property, numeric ? value + "px" : value);
  }
  for (const button of $("#presets").children) {
    const preset = presets[button.dataset.preset];
    const matches = Object.keys(preset).every(
      (key) => preset[key] === appearance[key],
    );
    button.setAttribute("aria-pressed", matches);
  }
  if (!example.style.length) example.removeAttribute("style");
  const defaults = widgetText(example.lang);
  for (const [key, attribute] of Object.entries(labels)) {
    const value = $("#" + key).value.trim();
    if (!value || value === defaults[key] || (compact && cardOnly.has(key)))
      example.removeAttribute(attribute);
    else example.setAttribute(attribute, value);
  }
  const ratio = (a, b) =>
    contrastRatio($("#pick-" + a).value, $("#pick-" + b).value);
  $("#contrast").hidden =
    ratio("accent", "text") >= 4.5 &&
    (compact || ratio("surface", "ink") >= 4.5);

  const copy = example.cloneNode(false);
  copy.removeAttribute("id");
  // The preview uses public samples, never a visitor's typed address.
  snippet.textContent =
    '<script type="module" referrerpolicy="no-referrer"\nsrc="https://poliklot.github.io/OneTapInbox/src/element.js"></script>\n' +
    copy.outerHTML;
}

function showPanel(id) {
  for (const panel of dialog.querySelectorAll(".panel"))
    panel.hidden = panel.id !== id;
  for (const button of dialog.querySelectorAll("[data-panel]"))
    button.setAttribute("aria-pressed", button.dataset.panel === id);
}

function applyPreset(preset) {
  $("#art").checked = preset.art;
  for (const key of Object.keys(colors)) {
    $("#pick-" + key).value = preset[key];
    $("#" + key).value = preset[key].toUpperCase();
    $("#" + key).removeAttribute("aria-invalid");
  }
  for (const key of Object.keys(radii)) {
    $("#" + key).value = preset[key];
    $("#" + key + "-value").textContent = preset[key] + " px";
  }
  refresh();
}

function showCustom(open) {
  $("#presets").hidden = open;
  $("#custom").hidden = !open;
  $("#customize").setAttribute("aria-expanded", open);
}

function reset() {
  showCustom(false);
  example.removeAttribute("compact");
  const defaults = widgetText(example.lang);
  for (const key of Object.keys(labels)) $("#" + key).value = defaults[key];
  applyPreset(presets.classic);
}

export function setupBuilder(samples, copyCode) {
  for (const [name, preset] of Object.entries(presets)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.preset = name;
    const swatch = document.createElement("span");
    swatch.className = preset.art ? "mini art" : "mini";
    swatch.setAttribute("aria-hidden", "true");
    for (const key of Object.keys(colors))
      swatch.style.setProperty("--" + key, preset[key]);
    for (const key of Object.keys(radii))
      swatch.style.setProperty("--" + key, preset[key] + "px");
    const label = document.createElement("span");
    label.dataset.t = name;
    button.append(swatch, label);
    button.onclick = () => applyPreset(preset);
    $("#presets").append(button);
  }
  $("#customize").onclick = () => showCustom($("#custom").hidden);
  for (const key of Object.keys(colors)) {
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
      refresh();
    };
    hex.onblur = () => swatch.oninput();
    row.append(swatch, hex);
    container.append(row);
  }
  for (const key of Object.keys(radii)) {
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
  for (const button of dialog.querySelectorAll("[data-panel]"))
    button.onclick = () => showPanel(button.dataset.panel);
  $("#reset").onclick = reset;
  $("#art").onchange = refresh;
  $("#service").onchange = () => {
    example.setAttribute("email", "hello@" + $("#service").value);
    refresh();
  };
  $("#close").onclick = () => dialog.close();
  for (const id of ["full", "compact"])
    $("#" + id).onclick = () => {
      example.toggleAttribute("compact", id === "compact");
      refresh();
    };
  $("#copy").onclick = () => copyCode(snippet);
  $("#download").onclick = () => {
    const file = new Blob(
      [
        '<!doctype html>\n<html lang="' +
          example.lang +
          '">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>OneTapInbox</title>\n<body>\n',
        snippet.textContent,
        "\n</body></html>",
      ],
      { type: "text/html" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "onetapinbox.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  reset();
  return (lang, domain) => {
    const previous = widgetText(example.lang);
    example.lang = lang;
    const defaults = widgetText(lang);
    for (const key of Object.keys(labels)) {
      const input = $("#" + key);
      if (input.value === previous[key]) input.value = defaults[key];
      input.placeholder = defaults[key];
    }
    const options = samples.map(
      (p) =>
        new Option(
          providerName(p, lang),
          p.domains.includes(domain) ? domain : p.domains[0],
        ),
    );
    options.push(
      new Option(
        lang === "ru" ? "Другой домен" : "Other domain",
        "example.org",
      ),
    );
    $("#service").replaceChildren(...options);
    $("#service").value = options.some((o) => o.value === domain)
      ? domain
      : "gmail.com";
    $("#service").onchange();
    showPanel("appearance");
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
