import { parsePreviewLink } from "./link.js";
const $ = (selector) => document.querySelector(selector);
// The fragment stays in the browser. Authenticate the entire preview before
// rendering any markup or making the attached file available for download.
async function openPreview({ id, key: fragment }) {
  const renderer = id
    ? import("./partner.js")
    : Promise.all([import("../src/index.js"), import("../src/post.js")]);
  const [payload, modules] = await Promise.all([
    decryptPreview(id, fragment),
    renderer,
  ]);
  if (id) modules.showPartner(payload);
  else {
    const [{ domainOf, getInbox }, { post }] = modules;
    showOriginal(payload, domainOf, getInbox, post);
  }
  const link = document.createElement("a");
  link.href = "../install/?lang=ru#local";
  link.className = "local-guide";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Как сделать кнопку без стороннего кода ↗";
  $("#install-php > div")?.append(link);
}

async function decryptPreview(id, fragment) {
  const bytes = Uint8Array.from(
    atob(fragment.replace(/-/g, "+").replace(/_/g, "/") + "="),
    (c) => c.charCodeAt(0),
  );
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "decrypt",
  ]);
  const response = await fetch(id ? "./p/" + id + ".bin" : "./preview.bin?v=4");
  if (!response.ok) throw new Error("Missing preview");
  const data = new Uint8Array(await response.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(0, 12) },
    key,
    data.subarray(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

function showOriginal(payload, domainOf, getInbox, post) {
  const { title, html, pages, php } = payload;
  document.title = title;
  document.body.innerHTML = html;
  const file = URL.createObjectURL(
    new Blob([php], { type: "application/octet-stream" }),
  );
  $("#download").href = file;
  $(".brand").insertAdjacentHTML("afterbegin", post);
  const email = $("#recipient");
  const hint = $("#mail-hint");
  const intro = $("#notice").textContent;
  function detect() {
    email.removeAttribute("aria-invalid");
    const inbox = getInbox({ email: email.value, lang: "ru" });
    hint.textContent = inbox
      ? "Почта игрока — " + inbox.name
      : domainOf(email.value)
        ? "Сервис неизвестен. Покажем сообщение без кнопки."
        : "Введите адрес электронной почты.";
    return inbox;
  }
  function showResult(show) {
    const signup = !$("#fields").hidden;
    const inbox = detect();
    if (show && (!email.validity.valid || !domainOf(email.value))) {
      email.setAttribute("aria-invalid", "true");
      hint.textContent = "Проверьте адрес, например player@mail.ru";
      email.focus();
      return;
    }
    const button = inbox && pages[inbox.webUrl];
    $("#start").hidden = show;
    $("#result").hidden = !show;
    $("#notice").textContent = show
      ? button
        ? "Письмо не отправлялось. Кнопка откроет настоящую почту в новой вкладке."
        : "Для неизвестного домена останется обычное сообщение без кнопки."
      : intro;
    // Only the pre-rendered PHP button is markup. The typed address is plain text.
    $("article").innerHTML = show && button ? button : "";
    $("#message").textContent = !show
      ? ""
      : signup
        ? "На адрес " +
          email.value.trim() +
          " отправлено письмо со ссылкой для активации аккаунта."
        : "Если адрес привязан к аккаунту, на почту придёт ссылка для восстановления пароля.";
    if (show) $("#result h2").focus({ preventScroll: true });
    else {
      email.focus({ preventScroll: true });
      email.select();
    }
  }
  detect();
  email.addEventListener("focus", () => email.select(), { once: true });
  email.oninput = detect;
  email.onkeydown = (event) => {
    if (event.key === "Enter" && !event.isComposing) showResult(true);
  };
  $("#done").onclick = () => showResult(true);
  $("#back").onclick = () => showResult(false);
  $("#change").onclick = () => {
    const signup = $("#fields").hidden;
    $("#fields").hidden = !signup;
    $("#intro").hidden = !signup;
    $("#start h2").textContent = signup
      ? "Регистрация"
      : "Восстановление пароля";
    $("#change").textContent = signup ? "Восстановление пароля" : "Регистрация";
    showResult(false);
    $(".stage").scrollIntoView({ block: "nearest" });
  };
  $("#copy").onclick = async () => {
    const code = $("pre");
    try {
      await navigator.clipboard.writeText(code.textContent);
      $("#copy").textContent = "Скопировано";
    } catch {
      getSelection().selectAllChildren(code);
      $("#copy").textContent = "Скопируйте выделенный код";
    }
  };
}
window.addEventListener("hashchange", () => location.reload());
const loading = $("#loading");
function recover(message, paste) {
  document.body.replaceChildren(loading);
  $("#slow-load").hidden = true;
  $("#status").textContent = message;
  $("#recovery").hidden = !paste;
  $("#retry").hidden = paste;
}
$("#retry").onclick = () => location.reload();
$("#open").onclick = () => {
  const link = parsePreviewLink($("#link").value);
  if (!link) {
    $("#status").textContent =
      "Скопируйте ссылку целиком, включая часть после #.";
    $("#link").focus();
    return;
  }
  const hash = "#" + (link.id ? link.id + "." : "") + link.key;
  if (hash === location.hash) location.reload();
  else location.replace(hash);
};
$("#link").onkeydown = (event) => {
  if (event.key === "Enter") $("#open").click();
};

const link = parsePreviewLink(location.hash);
if (location.hostname === "poliklot.github.io") {
  // Preserve the key as a fragment only. Never send it in a query or a request.
  location.replace(
    "https://onetapinbox.poliklot.ru/preview/" +
      location.search +
      location.hash,
  );
} else if (!link) {
  recover(
    "Для просмотра откройте полную ссылку из сообщения. Если она обрезалась, вставьте её ниже.",
    true,
  );
} else if (!window.crypto?.subtle) {
  recover(
    "Браузер не поддерживает расшифровку. Откройте полную ссылку в Chrome, Safari или Firefox по HTTPS.",
    false,
  );
} else {
  openPreview(link).catch((error) => {
    if (error.name === "OperationError" || error.name === "DataError") {
      recover(
        "Не удалось расшифровать пример. Проверьте ссылку из сообщения.",
        true,
      );
    } else {
      recover(
        "Не удалось загрузить пример. Проверьте соединение или откройте ссылку во внешнем браузере.",
        false,
      );
    }
  });
}
