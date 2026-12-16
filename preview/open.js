import { post } from "../src/post.js";
const $ = (selector) => document.querySelector(selector);
// The fragment stays in the browser. Authenticate the entire preview before
// rendering any markup or making the attached file available for download.
async function openPreview(fragment) {
  if (!/^[\w-]{43}$/.test(fragment)) return;
  const bytes = Uint8Array.from(
    atob(fragment.replaceAll("-", "+").replaceAll("_", "/") + "="),
    (c) => c.charCodeAt(0),
  );
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "decrypt",
  ]);
  const response = await fetch("./preview.bin?v=2");
  if (!response.ok) throw new Error("Missing preview");
  const data = new Uint8Array(await response.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(0, 12) },
    key,
    data.subarray(12),
  );
  const { title, html, pages, php } = JSON.parse(
    new TextDecoder().decode(plain),
  );
  document.title = title;
  document.body.innerHTML = html;
  const file = URL.createObjectURL(
    new Blob([php], { type: "application/octet-stream" }),
  );
  $("#download").href = $("#file").href = file;
  $("#how").onclick = () => $("#code").showModal();
  $(".dismiss").onclick = () => $("#code").close();
  $(".brand").insertAdjacentHTML("afterbegin", post);
  $("#result").insertAdjacentHTML("afterbegin", post);
  const domain = $("#domain");
  for (const name of Object.keys(pages))
    domain.add(new Option("@" + name, name));
  const intro = $(".pitch p").textContent;
  const registration = () => !$("#fields").hidden;
  function showResult(show) {
    $("#start").hidden = show;
    $("#result").hidden = !show;
    const signup = registration();
    $("#notice").textContent = show
      ? pages[domain.value]
        ? "Кнопка откроет настоящую почту в новой вкладке."
        : "Неизвестный домен. Кнопка не показывается."
      : "Это демо. Аккаунт не создаётся, письмо не отправляется.";
    $(".pitch p").textContent = show
      ? pages[domain.value]
        ? "Игрок может сразу открыть входящие и найти письмо."
        : "Если сервис неизвестен, игрок увидит обычную подсказку без кнопки."
      : signup
        ? intro
        : "Попробуйте восстановить пароль. Выберите почту игрока и нажмите «Готово».";
    if (show) {
      $("#message").textContent = signup
        ? "Письмо со ссылкой для активации отправлено на адрес"
        : "Если аккаунт существует, ссылка для восстановления придёт на адрес";
      $("#email-sample").textContent = "gonshik@" + domain.value;
      $("article").innerHTML = pages[domain.value];
      $("#result h2").focus({ preventScroll: true });
    } else domain.focus({ preventScroll: true });
  }
  $("#done").onclick = () => showResult(true);
  $("#back").onclick = () => showResult(false);
  $("#change").onclick = () => {
    $("#fields").hidden = registration();
    $("#start h2").textContent = registration()
      ? "Регистрация"
      : "Восстановление пароля";
    $("#change").textContent = registration()
      ? "Восстановление пароля"
      : "Регистрация";
    showResult(false);
  };
  const system = matchMedia("(prefers-color-scheme: dark)");
  let mode = "auto";
  function theme() {
    const resolved =
      mode === "auto" ? (system.matches ? "dark" : "light") : mode;
    document.documentElement.dataset.theme = resolved;
    for (const icon of document.querySelectorAll("#theme [data-mode]"))
      icon.toggleAttribute("hidden", icon.dataset.mode !== resolved);
    for (const option of $("#themes").children)
      option.setAttribute("aria-pressed", option.dataset.mode === mode);
  }
  for (const option of $("#themes").children)
    option.onclick = () => {
      mode = option.dataset.mode;
      theme();
      $("#themes").hidePopover();
    };
  system.onchange = theme;
  theme();
  window.addEventListener(
    "scroll",
    () =>
      $(".sky").style.setProperty(
        "--drift",
        Math.min(140, scrollY * 0.5) + "px",
      ),
    { passive: true },
  );
}
window.addEventListener("hashchange", () => location.reload());
openPreview(location.hash.slice(1)).catch(() => {
  document.getElementById("status").textContent =
    "Не удалось открыть пример. Проверьте, что ссылка скопирована целиком, и обновите страницу.";
});
