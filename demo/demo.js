import { domainOf, getInbox } from "../src/index.js";
import { providers } from "../src/providers.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#email");
const letter = $(".letter");
const web = $("#open");
const app = $("#app");
const order = ["gmail", "outlook", "yandex", "icloud", "proton", "mailru"];
const samples = [...providers].sort(
  (a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99),
);
const logos = new Map();
// Load the same assets for every visitor, independent of the address.
for (const { id } of samples) {
  const logo = new Image();
  logo.alt = "";
  logo.hidden = true;
  logo.src = new URL("./icons/" + id + ".svg", import.meta.url);
  letter.append(logo);
  logos.set(id, logo);
}
let language = navigator.language.startsWith("ru") ? "ru" : "en";
const messages = {
  en: {
    prev: "Previous provider",
    next: "Next provider",
    address: "Try an email address",
    hint: "Edit the address or use the arrows to try another.",
    privacy: "No email is sent. Your address stays here.",
    open: "Open",
    app: "Open app",
    unknown: "We don’t recognize this provider. Try another domain.",
    invalid: "Enter a complete email address.",
    copy: "Copy install command",
    copied: "Copied",
    manual: "Select and copy the command",
  },
  ru: {
    prev: "Предыдущая почта",
    next: "Следующая почта",
    address: "Введите адрес почты",
    hint: "Измените адрес или листайте примеры стрелками.",
    privacy: "Адрес остаётся в браузере. Писем не отправляем.",
    open: "Открыть",
    app: "В приложении",
    unknown: "Не узнали почтовый сервис. Попробуйте другой домен.",
    invalid: "Введите адрес почты целиком.",
    copy: "Скопировать команду установки",
    copied: "Скопировано",
    manual: "Выделите и скопируйте команду",
  },
};

let current;
function render() {
  const text = messages[language];
  const email = input.value;
  $("#measure").textContent = email || input.placeholder;
  const info = getInbox({ email });
  if (current !== info?.id) {
    if (current) logos.get(current).hidden = true;
    current = info?.id;
    $("#unknown").hidden = !!current;
    if (current) {
      logos.get(current).hidden = false;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        letter.animate(
          [
            { transform: "translateY(12%) rotate(2deg)" },
            { transform: "translateY(-3%) rotate(-6deg)", offset: 0.65 },
            { transform: "rotate(-5deg)" },
          ],
          { duration: 340, easing: "ease-out" },
        );
      }
    }
  }
  web.hidden = !info;
  app.hidden = !info?.appUrl;
  $("#status").textContent = info
    ? ""
    : domainOf(email)
      ? text.unknown
      : text.invalid;
  if (info) {
    web.href = info.webUrl;
    web.querySelector("span").textContent = text.open + " " + info.name;
  } else web.removeAttribute("href");
  if (info?.appUrl) app.href = info.appUrl;
  else app.removeAttribute("href");
}

function changeExample(direction) {
  const index = samples.findIndex((p) => p.id === current);
  const start = index < 0 && direction < 0 ? 0 : index;
  const next = (start + direction + samples.length) % samples.length;
  input.value = "hello@" + samples[next].domains[0];
  render();
}
function translate() {
  const text = messages[language];
  document.documentElement.lang = language;
  const toggle = $("#language");
  toggle.lang = language === "ru" ? "en" : "ru";
  toggle.textContent = toggle.lang.toUpperCase();
  toggle.setAttribute(
    "aria-label",
    language === "ru" ? "Switch to English" : "Переключить на русский",
  );
  $("#prev").setAttribute("aria-label", text.prev);
  $("#next").setAttribute("aria-label", text.next);
  $("#install").setAttribute("aria-label", text.copy);
  input.setAttribute("aria-label", text.address);
  $("#hint").textContent = text.hint;
  $("#privacy").textContent = text.privacy;
  app.textContent = text.app;
  render();
}
$("#language").onclick = () => {
  language = language === "en" ? "ru" : "en";
  translate();
};
$("#prev").onclick = () => changeExample(-1);
$("#next").onclick = () => changeExample(1);
document.addEventListener("keydown", (event) => {
  if (
    event.target === input ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  if (event.key === "ArrowLeft") changeExample(-1);
  if (event.key === "ArrowRight") changeExample(1);
});
input.oninput = render;
input.onkeydown = (event) => {
  if (event.key === "Enter" && !event.isComposing && !web.hidden) web.click();
};
let copiedTimer;
$("#install").onclick = async () => {
  const text = messages[language];
  const copied = $("#copied");
  try {
    await navigator.clipboard.writeText($("code").textContent);
    copied.textContent = text.copied;
  } catch {
    window.getSelection().selectAllChildren($("code"));
    copied.textContent = text.manual;
  }
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    copied.textContent = "";
  }, 2000);
};
translate();
