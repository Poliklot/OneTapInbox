import { getInbox, domainOf } from "../src/index.js";
import { post } from "../src/post.js";
import { logoUrl } from "../demo/logo-url.js";

const $ = (selector) => document.querySelector(selector);
const label = (name) =>
  ({
    "Яндекс Почта": "Яндекс Почту",
    "Mail.ru Почта": "Почту Mail.ru",
    "VK Почта": "VK Почту",
    "Рамблер Почта": "Рамблер Почту",
  })[name] || name;

export function showPartner(data) {
  // Only authenticated, prebuilt content from this site goes into the page.
  document.title = "OneTapInbox × " + data.title;
  document.body.className = "partner-demo";
  document.body.innerHTML = data.html;
  $(".brand").insertAdjacentHTML("afterbegin", post);
  const bytes = Uint8Array.from(atob(data.zip), (c) => c.charCodeAt(0));
  const file = URL.createObjectURL(
    new Blob([bytes], { type: "application/zip" }),
  );
  $("#download").href = file;
  const input = $("#recipient"),
    hint = $("#mail-hint"),
    action = $("#mail-action");
  // The shared sprite has a single URL on the wire, independent of the address.
  const logo = new Image(22, 22);
  logo.alt = "";
  logo.src = logoUrl("gmail");
  function inspect() {
    const value = input.value.trim();
    const username = data.alias && value.length > 0 && !value.includes("@");
    const valid = username || (domainOf(value) && !input.validity.typeMismatch);
    const inbox =
      valid && !username
        ? getInbox({ email: value, lang: "ru", target: "web" })
        : null;
    input.removeAttribute("aria-invalid");
    hint.textContent = !valid
      ? data.alias
        ? "Введите логин или e-mail"
        : "Введите e-mail"
      : username
        ? "По логину почта не определяется"
        : inbox
          ? "Почтовый сервис — " + inbox.name
          : "Нет знакомого сервиса. Останется обычный текст.";
    return { valid, inbox };
  }
  function submit() {
    const { valid, inbox } = inspect();
    if (!valid) {
      input.setAttribute("aria-invalid", "true");
      hint.textContent = data.alias
        ? "Укажите логин или полный адрес почты."
        : "Проверьте адрес. Например, player@mail.ru";
      input.focus();
      return;
    }
    action.replaceChildren();
    if (inbox) {
      const link = document.createElement("a");
      link.href = inbox.webUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      logo.src = logoUrl(inbox.id);
      link.append(logo, "Открыть " + label(inbox.name) + " ↗");
      action.append(link);
    }
    $("#notice").textContent = inbox
      ? "Письмо не отправлялось. Кнопка откроет вашу почту в новой вкладке."
      : "Письмо не отправлялось. Без известного домена останется обычное сообщение.";
    $("#start").hidden = true;
    $("#result").hidden = false;
    $("#result h2").focus({ preventScroll: true });
  }
  const intro = $("#notice").textContent;
  $("#back").onclick = () => {
    action.replaceChildren();
    $("#result").hidden = true;
    $("#start").hidden = false;
    $("#notice").textContent = intro;
    input.focus({ preventScroll: true });
    input.select();
  };
  $("#done").onclick = submit;
  input.oninput = inspect;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  };
  input.addEventListener("focus", () => input.select(), { once: true });
  for (const button of document.querySelectorAll("[data-example]")) {
    button.onclick = () => {
      input.value = button.dataset.example;
      inspect();
      input.focus({ preventScroll: true });
    };
  }
  inspect();
  let timer;
  $("#copy").onclick = async () => {
    const code = $(".codebox code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      $("#copy").textContent = "Скопировано";
    } catch {
      getSelection().selectAllChildren(code);
      $("#copy").textContent = "Скопируйте выделенный код";
    }
    clearTimeout(timer);
    timer = setTimeout(() => ($("#copy").textContent = "Скопировать"), 2400);
  };
}
