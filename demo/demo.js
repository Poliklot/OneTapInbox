import { post } from "../src/post.js";
import "../src/element.js";
import { domainOf, getInbox } from "../src/index.js";
import { providers, providerName } from "../src/providers.js";
import { providerLogo } from "../src/logos.js";
import { setupBuilder } from "./builder.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#email");
const preview = $("#preview");
const directory = $("#directory");
const order = ["gmail", "outlook", "yandex", "icloud", "proton", "mailru"];
const samples = [...providers].sort(
  (a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99),
);
const sky = $(".sky");
function moveClouds() {
  const offset = Math.min(140, Math.max(0, window.scrollY) * 0.5);
  sky.style.setProperty("--drift", offset + "px");
}
window.addEventListener("scroll", moveClouds, { passive: true });
moveClouds();

const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let language;
let chooseService;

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
    design: "Style",
    layout: "Layout",
    plain: "Simple card",
    logo: "Show service logo on the button",
    addressLabel: "Email",
    showFull: "Full",
    showMasked: "Masked",
    showNone: "Hidden",
    theme: "Theme",
    locale: "Widget language",
    auto: "Auto",
    system: "System",
    dark: "Dark",
    light: "Light",
    other: "Other domain",
    styles: "Presets",
    customize: "Fine-tune",
    colorsAndShape: "Colors & shape",
    paletteTip:
      "Edit light and dark colors separately. Choose Auto to use both.",
    classic: "Airmail",
    graphite: "Graphite",
    mint: "Mint",
    peach: "Peach",
    iris: "Iris",
    midnight: "Midnight",
    texts: "Text",
    code: "Code & files",
    language: "Language",
    installTitle: "Install widget",
    hosting:
      "The script loads from GitHub Pages. To self-host, unpack the source ZIP and change the script URL to ./src/element.js.",
    surface: "Card color",
    ink: "Text color",
    accent: "Button color",
    text: "Button text color",
    radius: "Card radius",
    "button-radius": "Button radius",
    contrast: "Low contrast. Adjust the text and background colors.",
    heading: "Heading",
    message: "Message",
    buttonText: "Button label",
    variable: "{provider} inserts the name of the mail service.",
    app: "App button (when available)",
    fallback: "Unknown provider message",
    preview: "Preview",
    tip: "Replace the sample address with the recipient’s email.",
    maskedTip: "Pass a masked address like a••••@gmail.com from your server.",
    hiddenTip:
      "Keep ***@ and replace the sample domain with the recipient’s domain.",
    source: "Source ZIP ↓",
    directory: "Mail services",
    browse: "All mail services",
    search: "Search by service or domain",
    missing: "No matches. Try a different name or domain.",
    card: "Illustrated card",
    button: "Button only",
    instructions: "Paste this HTML on the confirmation page.",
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
    design: "Стиль",
    layout: "Макет",
    plain: "Простая карточка",
    logo: "Логотип сервиса на кнопке",
    addressLabel: "Адрес",
    showFull: "Целиком",
    showMasked: "Частично",
    showNone: "Скрыть",
    theme: "Тема",
    locale: "Язык виджета",
    auto: "Авто",
    system: "Системная",
    dark: "Тёмная",
    light: "Светлая",
    other: "Другой домен",
    styles: "Готовые стили",
    customize: "Настроить вручную",
    colorsAndShape: "Цвета и форма",
    paletteTip:
      "У каждой темы свои цвета. Выберите «Авто», чтобы сохранить обе палитры.",
    classic: "Авиапочта",
    graphite: "Графит",
    mint: "Мята",
    peach: "Персик",
    iris: "Ирис",
    midnight: "Полночь",
    texts: "Тексты",
    code: "Код и файлы",
    language: "Язык",
    installTitle: "Установка виджета",
    hosting:
      "Скрипт загружается с GitHub Pages. Для своего хостинга распакуйте ZIP и замените путь к скрипту на ./src/element.js.",
    surface: "Фон карточки",
    ink: "Цвет текста",
    accent: "Фон кнопки",
    text: "Текст кнопки",
    radius: "Скругление карточки",
    "button-radius": "Скругление кнопки",
    contrast: "Слабый контраст. Измените цвет текста или фона.",
    heading: "Заголовок",
    message: "Сообщение",
    buttonText: "Надпись на кнопке",
    variable: "{provider} подставит название почтового сервиса.",
    app: "Кнопка приложения (если доступно)",
    fallback: "Если сервис неизвестен",
    preview: "Пример",
    tip: "Замените адрес из примера на почту получателя.",
    maskedTip:
      "Передайте с сервера уже скрытый адрес, например a••••@gmail.com.",
    hiddenTip: "Оставьте ***@ и подставьте домен почты получателя.",
    source: "Исходники ZIP ↓",
    directory: "Почтовые сервисы",
    browse: "Все почтовые сервисы",
    search: "Поиск по названию или домену",
    missing: "Ничего не найдено. Попробуйте другое название или домен.",
    card: "С рисунком",
    button: "Только кнопка",
    instructions: "Вставьте HTML на страницу подтверждения.",
    close: "Закрыть",
    copy: "Скопировать HTML",
    download: "Скачать HTML ↓",
    copied: "Скопировано!",
    manual: "Скопируйте выделенный текст",
  },
};

const builder = setupBuilder(copy, openDirectory);
for (const el of document.querySelectorAll(".brand, .mini.art"))
  el.insertAdjacentHTML("afterbegin", post);
$("#get").onclick = () => {
  const domain = domainOf(input.value);
  builder.open(
    samples.some((p) => p.domains.includes(domain)) ? domain : "gmail.com",
  );
  const url = new URL(location.href);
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
const buttons = samples.map((provider) => {
  const button = document.createElement("button");
  button.type = "button";
  button.append(providerLogo(provider.id));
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
  document.documentElement.lang = language;
  preview.lang = language;
  $("#scheme").setAttribute("aria-label", text.theme);
  $("#locale").setAttribute("aria-label", text.locale);
  const mode = $("#themes [aria-pressed=true]").dataset.mode;
  const title = text.theme + " · " + text[mode === "auto" ? "system" : mode];
  $("#theme").setAttribute("aria-label", title);
  $("#theme").title = title;
  $(".by").href =
    language === "ru" ? "https://poliklot.ru/" : "https://poliklot.ru/en/";
  $(".by").hreflang = language;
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
  const toggle = $("#language");
  toggle.lang = language === "ru" ? "en" : "ru";
  toggle.textContent = toggle.lang.toUpperCase();
  toggle.setAttribute(
    "aria-label",
    language === "ru" ? "Switch to English" : "Переключить на русский",
  );
  for (const el of document.querySelectorAll("[data-t]"))
    el.textContent = text[el.dataset.t];
  for (const id of ["prev", "next", "install"])
    $("#" + id).setAttribute("aria-label", text[id]);
  input.setAttribute("aria-label", text.address);
}

function applyPreferences() {
  const params = new URLSearchParams(location.search);
  const lang = params.get("lang");
  language =
    lang === "ru" || lang === "en"
      ? lang
      : /^ru(-|$)/i.test(navigator.language)
        ? "ru"
        : "en";
  const theme = params.get("theme");
  const mode = theme === "light" || theme === "dark" ? theme : "auto";
  const resolved =
    mode === "auto" ? (systemTheme.matches ? "dark" : "light") : mode;
  document.documentElement.dataset.theme = resolved;
  $('meta[name="theme-color"]').content =
    resolved === "dark" ? "#101b36" : "#dceeff";
  preview.setAttribute("theme", resolved);
  for (const icon of document.querySelectorAll("#theme [data-mode]"))
    icon.toggleAttribute("hidden", icon.dataset.mode !== resolved);
  for (const button of document.querySelectorAll("#themes button"))
    button.setAttribute("aria-pressed", button.dataset.mode === mode);
  translate();
  render();
  builder.sync();
  if (directory.open) filterServices();
}
function setPreference(key, value) {
  const url = new URL(location.href);
  if (value === "auto") url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  history.pushState(null, "", url);
  applyPreferences();
}
$("#language").onclick = () =>
  setPreference("lang", language === "en" ? "ru" : "en");
for (const button of document.querySelectorAll("#themes button"))
  button.onclick = () => {
    $("#themes").hidePopover();
    setPreference("theme", button.dataset.mode);
  };
window.addEventListener("popstate", applyPreferences);
window.addEventListener("languagechange", applyPreferences);
systemTheme.addEventListener("change", applyPreferences);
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

applyPreferences();

if (location.hash === "#builder") $("#get").click();
