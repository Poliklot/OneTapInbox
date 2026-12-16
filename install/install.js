import "../src/element.js";
import { setupSite, siteText } from "../demo/site.js";
import { examples } from "./examples.js";

const messages = {
  ru: {
    ...siteText.ru,
    title: "Установка виджета",
    intro:
      "Выберите язык или фреймворк. Вставьте код на страницу, которую человек увидит после отправки письма.",
    stacks: "Язык или среда",
    zip: "Скачать ZIP · 0.5.1",
    copy: "Скопировать",
    builder: "Настроить виджет",
    home: "← На главную",
    docs: "Документация на GitHub ↗",
    npm: "Выполните в папке проекта. Импортируйте компонент только в браузере.",
    local:
      "Скачайте архив и поместите папку onetapinbox целиком в корень сайта. Проверьте, что /onetapinbox/src/element.js открывается в браузере.",
    public:
      "Распакуйте архив в public вашего проекта. Должен получиться файл public/onetapinbox/src/element.js с папкой icons рядом.",
    static:
      "Поместите папку onetapinbox из архива в static вашего приложения. Сохраните структуру файлов внутри src.",
    privacy: "Как скрыть адрес?",
    safety:
      'Маска в примере меняет только видимый текст. Чтобы адрес не попал в HTML, передайте с сервера только домен с заглушкой, например ***@gmail.com, и задайте address="hidden". Если человек ввёл только логин, не раскрывайте его домен.',
    test: "Как проверить подключение?",
    check:
      "Попробуйте hello@gmail.com и hello@example.org. Для первого адреса появится кнопка Gmail, для второго — подсказка. Если виджет не появился, проверьте загрузку модуля и файлов из src. Сам виджет писем не отправляет.",
    other: "Моего стека нет в списке",
    generic:
      "Выберите HTML для любого серверного шаблона. Экранируйте email для HTML-атрибута средствами шаблонизатора. Если кнопка нужна внутри клиентского приложения, начните с JavaScript.",
  },
  en: {
    ...siteText.en,
    title: "Install OneTapInbox",
    intro:
      "Choose your stack. Add the widget to the page people see after your app sends an email.",
    stacks: "Language or environment",
    zip: "Download ZIP · 0.5.1",
    copy: "Copy",
    builder: "Customize widget",
    home: "← Back to demo",
    docs: "Read the docs on GitHub ↗",
    npm: "Run this in your project directory. Import the component only in the browser.",
    local:
      "Download the ZIP and put the entire onetapinbox folder in your web root. Check that /onetapinbox/src/element.js opens in a browser.",
    public:
      "Extract the ZIP into your project’s public directory. You should have public/onetapinbox/src/element.js with the icons folder alongside it.",
    static:
      "Put the onetapinbox folder from the ZIP into your app’s static directory. Preserve the file structure inside src.",
    privacy: "How can I hide the address?",
    safety:
      'Masking changes only the visible text. To keep the address out of HTML, send a placeholder plus the domain from your server, such as ***@gmail.com, and set address="hidden". If someone typed only a username, keep their domain private.',
    test: "How can I test it?",
    check:
      "Try hello@gmail.com and hello@example.org. Expect a Gmail button for the first and a hint for the second. If nothing appears, check that the module and its files load from src. The widget itself sends no email.",
    other: "My stack isn’t listed",
    generic:
      "Use HTML for any server template. Escape the recipient using your template engine’s HTML attribute escaping. For a client app, start with JavaScript.",
  },
};
const $ = (s) => document.querySelector(s);
const preview = $("one-tap-inbox");
for (const [id, example] of Object.entries(examples)) {
  const link = document.createElement("a");
  link.textContent = example.name;
  link.id = id;
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (link.hasAttribute("aria-current")) return;
    history.pushState(null, "", link.href);
    render();
  };
  $("#stacks").append(link);
}
function render() {
  const lang = document.documentElement.lang;
  const t = messages[lang];
  const stack = new URLSearchParams(location.search).get("stack");
  const id = Object.hasOwn(examples, stack) ? stack : "html";
  const ex = examples[id];
  document.title =
    ex.name + " · " + t.title + (lang === "ru" ? " · OneTapInbox" : "");
  $("#stacks").setAttribute("aria-label", t.stacks);
  for (const link of $("#stacks").children) {
    const url = new URL(location.href);
    url.searchParams.set("stack", link.id);
    url.searchParams.set("lang", lang);
    link.href = url;
    if (link.id === id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  $("#platform").textContent = ex.name;
  $("#setup").textContent = ex.npm
    ? t.npm
    : id === "django"
      ? t.static
      : ["next", "laravel"].includes(id)
        ? t.public
        : t.local;
  $(".download").hidden = !!ex.npm;
  $("#command").hidden = !ex.npm;
  $("#instructions").textContent = ex[lang];
  $(".filename span").textContent = ex.file;
  $("#snippet").textContent = ex.code;
  $("#docs").href =
    "https://github.com/Poliklot/OneTapInbox" +
    (lang === "ru" ? "/blob/main/README.ru.md" : "#readme");
}
setupSite(messages, (lang, theme) => {
  preview.lang = lang;
  preview.setAttribute("theme", theme);
  render();
});
let timer;
for (const button of document.querySelectorAll(".codebox button")) {
  button.onclick = async () => {
    const code = button.closest(".codebox").querySelector("code");
    const text = messages[document.documentElement.lang];
    try {
      await navigator.clipboard.writeText(code.textContent);
      $(".note").textContent = text.copied;
    } catch {
      window.getSelection().selectAllChildren(code);
      $(".note").textContent = text.manual;
    }
    clearTimeout(timer);
    timer = setTimeout(() => ($(".note").textContent = ""), 2300);
  };
}
