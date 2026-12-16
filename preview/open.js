import { domainOf, getInbox } from "../src/index.js";
import { post } from "../src/post.js";
const $ = (selector) => document.querySelector(selector);
// The fragment stays in the browser. Authenticate the entire preview before
// rendering any markup or making the attached file available for download.
async function openPreview(fragment) {
  // Existing one-part links still refer to the original preview.
  const partner = /^([a-f0-9]{32})\.([\w-]{43})$/.exec(fragment);
  if (partner) fragment = partner[2];
  if (!/^[\w-]{43}$/.test(fragment)) {
    $("#status").textContent =
      "Для просмотра откройте полную ссылку из сообщения.";
    return;
  }
  const bytes = Uint8Array.from(
    atob(fragment.replaceAll("-", "+").replaceAll("_", "/") + "="),
    (c) => c.charCodeAt(0),
  );
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "decrypt",
  ]);
  const response = await fetch(
    partner ? "./p/" + partner[1] + ".bin" : "./preview.bin?v=4",
  );
  if (!response.ok) throw new Error("Missing preview");
  const data = new Uint8Array(await response.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(0, 12) },
    key,
    data.subarray(12),
  );
  const payload = JSON.parse(new TextDecoder().decode(plain));
  if (partner) {
    const { showPartner } = await import("./partner.js");
    showPartner(payload);
    return;
  }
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
openPreview(location.hash.slice(1)).catch(() => {
  document.body.textContent =
    "Не удалось открыть пример. Проверьте, что ссылка скопирована целиком, и обновите страницу.";
});
