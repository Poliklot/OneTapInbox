import "../src/element.js";
import { getInbox } from "../src/index.js";
import { providers } from "../src/providers.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#email");
const preview = $("#preview");
const modal = $("dialog");
const example = $("#example");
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
    get: "Get the widget",
    hint: "Pick a service or edit the address. No mail is sent.",
    unknown:
      "We couldn’t identify your mail provider. Try one of the examples.",
    privacy: "Your address stays in your browser",
    free: "Free & open source",
    prev: "Previous provider",
    next: "Next provider",
    address: "Try an email address",
    install: "Copy install command",
    modal: "Add to your site",
    card: "Full widget",
    button: "Button only",
    instructions:
      "Paste this HTML on your confirmation page. Replace hello@gmail.com with the recipient’s address. The widget doesn’t send mail.",
    close: "Close",
    copy: "Copy HTML",
    docs: "Documentation ↗",
    copied: "Copied!",
    manual: "Copy the selected text",
  },
  ru: {
    author: "Проект Игоря Майорова",
    first: "В почту",
    second: "в один тап.",
    intro:
      "После регистрации или сброса пароля покажите кнопку, которая откроет почту пользователя.",
    get: "Забрать виджет",
    hint: "Смените адрес или выберите сервис. Демо не отправляет письма.",
    unknown: "Не узнали почтовый сервис. Попробуйте один из примеров.",
    privacy: "Адрес остаётся в браузере",
    free: "Бесплатно, с открытым кодом",
    prev: "Предыдущая почта",
    next: "Следующая почта",
    address: "Введите адрес почты",
    install: "Скопировать команду установки",
    modal: "Добавить на сайт",
    card: "Вся карточка",
    button: "Только кнопка",
    instructions:
      "Вставьте HTML на страницу подтверждения. Замените hello@gmail.com на адрес получателя. Письмо отправляет ваш сервис.",
    close: "Закрыть",
    copy: "Скопировать HTML",
    docs: "Документация ↗",
    copied: "Скопировано!",
    manual: "Скопируйте выделенный текст",
  },
};

// Always request the same icons, regardless of the address.
const buttons = samples.map(({ id, name, domains }) => {
  const button = document.createElement("button");
  button.type = "button";
  button.title = name;
  button.setAttribute("aria-label", name);
  const logo = new Image();
  logo.alt = "";
  logo.src = new URL("./icons/" + id + ".svg", import.meta.url);
  button.append(logo);
  button.onclick = () => select(domains[0]);
  $("#providers").append(button);
  return button;
});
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
  preview.lang = example.lang = language;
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
  $("#docs").href =
    "https://github.com/Poliklot/OneTapInbox/" +
    (language === "ru" ? "blob/main/README.ru.md" : "#readme");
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
    modal.open ||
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
function showCode(compact) {
  example.toggleAttribute("compact", compact);
  $("#full").setAttribute("aria-pressed", !compact);
  $("#compact").setAttribute("aria-pressed", compact);
  $("#snippet").textContent =
    `<script type="module" referrerpolicy="no-referrer"
src="https://poliklot.github.io/OneTapInbox/src/element.js"></script>
<one-tap-inbox email="hello@gmail.com" lang="${language}"${compact ? " compact" : ""}></one-tap-inbox>`;
}
$("#get").onclick = () => {
  showCode(false);
  modal.showModal();
};
$("#close").onclick = () => modal.close();
$("#compact").onclick = () => showCode(true);
$("#full").onclick = () => showCode(false);

let timer;
let lastNote;
async function copy(code) {
  if (lastNote) lastNote.textContent = "";
  const note = $(modal.open ? "dialog .note" : "body > .note");
  lastNote = note;
  const text = messages[language];
  try {
    await navigator.clipboard.writeText(code.textContent);
    note.textContent = text.copied;
  } catch {
    window.getSelection().selectAllChildren(code);
    note.textContent = text.manual;
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    note.textContent = "";
  }, 1900);
}
$("#install").onclick = () => copy($("#install code"));
$("#copy").onclick = () => copy($("#snippet"));
translate();
render();
