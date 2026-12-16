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
  const response = await fetch("./preview.bin?v=3");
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
  $("#download").href = file;
  $(".brand").insertAdjacentHTML("afterbegin", post);
  const domain = $("#domain");
  for (const name of Object.keys(pages))
    domain.add(new Option("gonshik@" + name, name));
  const signupHint = $("#mail-hint").textContent;
  const intro = $("#notice").textContent;
  function showResult(show) {
    const signup = !$("#fields").hidden;
    $("#start").hidden = show;
    $("#result").hidden = !show;
    $("#notice").textContent = show
      ? pages[domain.value]
        ? "Письмо не отправлялось. Кнопка откроет настоящую почту в новой вкладке."
        : "Для неизвестного домена останется обычное сообщение без кнопки."
      : signup
        ? intro
        : "Выберите почту и нажмите «Готово». Письмо не отправляется.";
    if (show) {
      $("#message").textContent = signup
        ? "На адрес " +
          domain.selectedOptions[0].text +
          " отправлено письмо со ссылкой для активации аккаунта."
        : "Если адрес привязан к аккаунту, на почту придёт ссылка для восстановления пароля.";
      $("article").innerHTML = pages[domain.value];
      $("#result h2").focus({ preventScroll: true });
    } else domain.focus({ preventScroll: true });
  }
  $("#done").onclick = () => showResult(true);
  $("#back").onclick = () => showResult(false);
  $("#change").onclick = () => {
    const signup = $("#fields").hidden;
    $("#fields").hidden = !signup;
    $("#intro").hidden = !signup;
    $("#mail-hint").textContent = signup
      ? signupHint
      : "Введите почту, указанную при регистрации.";
    $("#start h2").textContent = signup
      ? "Регистрация"
      : "Восстановление пароля";
    $("#change").textContent = signup ? "Восстановление пароля" : "Регистрация";
    showResult(false);
    $(".stage").scrollIntoView({ block: "nearest" });
  };
  $("#how").onclick = (event) => {
    event.preventDefault();
    $("#install-php").scrollIntoView({ block: "start" });
    $("#download").focus({ preventScroll: true });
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
  document.getElementById("status").textContent =
    "Не удалось открыть пример. Проверьте, что ссылка скопирована целиком, и обновите страницу.";
});
