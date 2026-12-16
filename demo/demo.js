import "../src/element.js";
import { domainOf, getInbox } from "../src/index.js";
import { providers, providerName } from "../src/providers.js";
import { setupBuilder } from "./builder.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#email");
const preview = $("#preview");
const directory = $("#directory");
const order = ["gmail", "outlook", "yandex", "icloud", "proton", "mailru"];
const samples = [...providers].sort(
  (a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99),
);
let language = navigator.language.startsWith("ru") ? "ru" : "en";

const messages = {
  en: {
    author: "by Igor Mayorov",
    first: "One tap to",
    second: "your inbox.",
    intro:
      "After sign-up or a password reset, give people a button that opens the right inbox.",
    get: "Customize widget",
    hint: "Pick a service or edit the address. No mail is sent.",
    unknown:
      "We couldn’t identify your mail provider. Try one of the examples.",
    privacy: "Your address stays in your browser",
    free: "Free & open source",
    prev: "Previous provider",
    next: "Next provider",
    address: "Try an email address",
    install: "Copy install command",
    modal: "Widget builder",
    reset: "Reset",
    design: "Design",
    texts: "Text",
    code: "HTML",
    surface: "Card color",
    ink: "Text color",
    accent: "Button color",
    text: "Button text color",
    radius: "Card radius",
    "button-radius": "Button radius",
    art: "Show envelope and stripes",
    contrast: "Low contrast. Adjust the text and background colors.",
    heading: "Heading",
    message: "Message",
    buttonText: "Button label",
    variable: "{provider} inserts the name of the mail service.",
    app: "App button (when available)",
    fallback: "Unknown provider message",
    preview: "Preview",
    tip: "Replace the sample address with the recipient’s email.",
    source: "Source ZIP ↓",
    directory: "Mail services",
    browse: "All mail services",
    search: "Search by service or domain",
    missing: "No matches. Try a different name or domain.",
    card: "Full widget",
    button: "Button only",
    instructions:
      "Paste this HTML on the confirmation page. The script loads from GitHub Pages. To self-host, use the source ZIP and change the script URL to ./src/element.js.",
    close: "Close",
    copy: "Copy HTML",
    download: "Save HTML ↓",
    copied: "Copied!",
    manual: "Copy the selected text",
  },
  ru: {
    author: "Проект Игоря Майорова",
    first: "В почту",
    second: "в один тап.",
    intro:
      "После регистрации или сброса пароля покажите кнопку, которая откроет почту пользователя.",
    get: "Настроить виджет",
    hint: "Смените адрес или выберите сервис. Демо не отправляет письма.",
    unknown: "Не узнали почтовый сервис. Попробуйте один из примеров.",
    privacy: "Адрес остаётся в браузере",
    free: "Бесплатно, с открытым кодом",
    prev: "Предыдущая почта",
    next: "Следующая почта",
    address: "Введите адрес почты",
    install: "Скопировать команду установки",
    modal: "Конструктор виджета",
    reset: "Сбросить",
    design: "Дизайн",
    texts: "Тексты",
    code: "HTML",
    surface: "Фон карточки",
    ink: "Цвет текста",
    accent: "Фон кнопки",
    text: "Текст кнопки",
    radius: "Скругление карточки",
    "button-radius": "Скругление кнопки",
    art: "Конверт и почтовая полоска",
    contrast: "Слабый контраст. Измените цвет текста или фона.",
    heading: "Заголовок",
    message: "Сообщение",
    buttonText: "Надпись на кнопке",
    variable: "{provider} подставит название почтового сервиса.",
    app: "Кнопка приложения (если доступно)",
    fallback: "Если сервис неизвестен",
    preview: "Пример",
    tip: "Замените адрес из примера на почту получателя.",
    source: "Исходники ZIP ↓",
    directory: "Почтовые сервисы",
    browse: "Все почтовые сервисы",
    search: "Поиск по названию или домену",
    missing: "Ничего не найдено. Попробуйте другое название или домен.",
    card: "Вся карточка",
    button: "Только кнопка",
    instructions:
      "Вставьте HTML на страницу подтверждения. Скрипт загружается с GitHub Pages. Для своего хостинга скачайте исходники и укажите в коде путь ./src/element.js.",
    close: "Закрыть",
    copy: "Скопировать HTML",
    download: "Скачать HTML ↓",
    copied: "Скопировано!",
    manual: "Скопируйте выделенный текст",
  },
};

const openBuilder = setupBuilder(samples, copy);
$("#get").onclick = () => openBuilder(language, domainOf(input.value));
const illustrated = new Set([
  "yandex",
  "gmail",
  "mailru",
  "vk",
  "outlook",
  "icloud",
  "proton",
  "zoho",
  "rambler",
  "yahoo",
  "aol",
]);
function icon({ id, name }) {
  if (illustrated.has(id)) {
    const logo = new Image();
    logo.alt = "";
    logo.src = new URL("./icons/" + id + ".svg", import.meta.url);
    return logo;
  }
  const mark = document.createElement("span");
  mark.className = "initials";
  mark.setAttribute("aria-hidden", "true");
  const initials = {
    mailcom: "@",
    mailbox: "mb",
    mailfence: "MF",
    mailbg: "BG",
    fastmail: "FM",
    startmail: "SM",
    yahoojp: "Y!",
    netease: "NE",
  };
  mark.textContent = initials[id] || name.slice(0, 2).toUpperCase();
  mark.style.setProperty(
    "--hue",
    String((id.charCodeAt(0) * 31 + id.length * 37) % 360),
  );
  return mark;
}
const buttons = samples.map((provider) => {
  const button = document.createElement("button");
  button.type = "button";
  button.append(icon(provider));
  button.onclick = () => select(provider.domains[0]);
  $("#providers").append(button);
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
    button.append(icon(provider), label);
    button.onclick = () => {
      select(sample);
      directory.close();
    };
    results.append(button);
  }
  $("#missing").hidden = !!results.childElementCount;
}
$("#browse").onclick = () => {
  $("#find").value = "";
  filterServices();
  directory.showModal();
};
$("#find").oninput = filterServices;
$("#find").onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) $("#results button")?.click();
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
      .querySelector("img")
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
  document.documentElement.lang = language;
  preview.lang = language;
  buttons.forEach((button, i) => {
    const name = providerName(samples[i], language);
    button.title = name;
    button.setAttribute("aria-label", name);
  });
  $("#browse span").textContent = text.browse + " (" + samples.length + ")";
  $("#find").placeholder = text.search;
  $("#find").setAttribute("aria-label", text.search);
  $("#directory .dismiss").setAttribute("aria-label", text.close);
  const toggle = $("#language");
  toggle.lang = language === "ru" ? "en" : "ru";
  toggle.textContent = toggle.lang.toUpperCase();
  toggle.setAttribute(
    "aria-label",
    language === "ru" ? "Switch to English" : "Переключить на русский",
  );
  for (const el of document.querySelectorAll("[data-t]"))
    el.textContent = text[el.dataset.t];
  for (const id of ["prev", "next", "install", "close"])
    $("#" + id).setAttribute("aria-label", text[id]);
  input.setAttribute("aria-label", text.address);
}

$("#language").onclick = () => {
  language = language === "en" ? "ru" : "en";
  translate();
  render();
};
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
let timer;
let lastNote;
async function copy(code) {
  if (lastNote) lastNote.textContent = "";
  const note = $("#builder").open ? $("#builder .note") : $("body > .note");
  lastNote = note;
  const text = messages[language];
  try {
    await navigator.clipboard.writeText(code.textContent);
    note.textContent = text.copied;
  } catch {
    if (code.id === "snippet") $('[data-panel="code"]').click();
    window.getSelection().selectAllChildren(code);
    note.textContent = text.manual;
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    note.textContent = "";
  }, 1900);
}
$("#install").onclick = () => copy($("#install code"));

translate();
render();

if (location.hash === "#builder") $("#get").click();
