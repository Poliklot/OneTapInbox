import "../src/element.js";
import { setupSite, siteText } from "../demo/site.js";

const messages = {
  ru: {
    ...siteText.ru,
    title: "Установка виджета",
    intro:
      "Как добавить кнопку «Открыть почту» после регистрации, входа по ссылке или сброса пароля.",
    basics: "Основы",
    stacks: "На этой странице",
    what: "Куда поставить виджет?",
    answer:
      "На страницу, которую человек видит после отправки письма. Ваш сайт отправляет письмо, а виджет определяет сервис по домену и открывает входящие по нажатию. Доступ к ящику ему не нужен.",
    method: "Что установить?",
    choose:
      "OneTapInbox — браузерный компонент. Для проекта со сборкой есть пакет npm. В обычный HTML или серверный шаблон можно вставить тег script. Устанавливать библиотеку на языке бэкенда не нужно.",
    other: "Моего фреймворка нет в списке",
    generic:
      "Начните с HTML. Подставьте адрес через экранирование атрибутов в шаблонизаторе. Если адрес появляется после запроса, используйте пример JavaScript.",
    privacy: "Как скрыть адрес?",
    safety:
      'По умолчанию виден весь адрес. Атрибут `address="masked"` скрывает часть имени на экране, но полный адрес остаётся в HTML. Чтобы не передавать имя в браузер, верните с сервера только домен с заглушкой, например `***@gmail.com`, и задайте `address="hidden"`. Если ввели только логин, не раскрывайте домен.',
    test: "Как проверить подключение?",
    check:
      "Для `hello@gmail.com` появится кнопка Gmail, а для `hello@example.org` — подсказка. Если виджет не появился, проверьте в браузере загрузку модуля и его файлов. Для проверки отправлять письмо не нужно.",
    local: "Без CDN",
    hosting:
      "В примерах для HTML, PHP, Go и Django файлы загружает браузер с jsDelivr. Чтобы все запросы шли на ваш сайт, разместите папку `onetapinbox/src` из архива в каталоге статики вместе с `icons`. Замените URL в `src` на локальный путь к `element.js`. В Django используйте `{% load static %}` и `{% static 'onetapinbox/src/element.js' %}`, затем выполните `python manage.py collectstatic`.",
    zip: "Скачать исходники · ZIP 0.5.1",
    html: "Замените тестовый адрес на адрес получателя. Подключите модуль один раз на странице. Если на сайте уже есть свой текст подтверждения, добавьте атрибут `compact`, чтобы оставить только кнопки.",
    php: "Передайте в шаблон `$email` из обработчика отправки. Функция `htmlspecialchars` безопасно подставит адрес в атрибут.",
    go: "Укажите имя своего пакета. После отправки письма вызовите `renderInbox(w, email)` и обработайте ошибку. Пакет `html/template` экранирует адрес.",
    next: "Установите пакет в корне приложения.",
    nextConfig:
      "Добавьте импорт и вызов `cpSync` в существующий конфиг Next.js, сохранив свои настройки. При запуске и сборке Next.js скопирует модуль и логотипы в `public/onetapinbox`.",
    nextComponent:
      "Перезапустите сервер и покажите `<Inbox email={email} />` в App Router. Если задан `basePath`, добавьте его к пути скрипта.",
    npm: 'Для сборки с Vite добавьте на страницу `<div id="inbox"></div>`. Импортируйте функцию `showInbox` и вызовите `showInbox(email)`, когда сервер подтвердит отправку.',
    react:
      "В клиентском приложении с Vite импортируйте компонент и покажите `<Inbox email={email} />` после отправки. Для Next.js используйте пример выше.",
    vue: 'В клиентском приложении с Vite импортируйте `Inbox.vue` и покажите `<Inbox :email="email" />` после отправки. Функция `h` создаёт тег без настройки компилятора.',
    django:
      "Передайте `email` в контекст шаблона. Оставьте автоматическое экранирование включённым. Этот вариант работает без настройки статики.",
    laravel: "Установите пакет в проекте Laravel с Vite.",
    laravelImport:
      "Добавьте импорт в точку входа Vite. В основном шаблоне подключите её один раз через `@vite('resources/js/app.js')`. ",
    laravelView:
      "Передайте `$email` в представление. Blade экранирует значение атрибута.",
    laravelBuild: "Соберите фронтенд перед публикацией.",
    copy: "Скопировать",
    terminal: "Терминал",
    builder: "Настроить виджет",
    home: "← На главную",
    docs: "Документация на GitHub ↗",
  },
  en: {
    ...siteText.en,
    title: "Install OneTapInbox",
    intro:
      "Add an inbox button after sign-up, a magic link request or a password reset.",
    basics: "Getting started",
    stacks: "On this page",
    what: "Where does the widget go?",
    answer:
      "Place it on the page people see after your app sends an email. The widget detects the provider from the domain and opens the inbox on click. It needs no mailbox access.",
    method: "What should I install?",
    choose:
      "OneTapInbox runs in the browser. Install the npm package if you bundle JavaScript, or add a script tag in HTML or a server template. No backend library is required.",
    other: "What if my framework isn’t listed?",
    generic:
      "Start with HTML. Use your template engine’s attribute escaping for the email. If you get the address after a request, follow the JavaScript example.",
    privacy: "How can I hide the address?",
    safety:
      'The default is the full address. With `address="masked"`, part of the name is hidden on screen but remains in HTML. To keep the name out of the browser, send a placeholder plus the domain from your server, such as `***@gmail.com`, and set `address="hidden"`. If someone entered only a username, keep their domain private.',
    test: "How can I test it?",
    check:
      "Try `hello@gmail.com` for a Gmail button and `hello@example.org` for a fallback hint. If nothing appears, check the module and asset requests in your browser. You can test without sending email.",
    local: "Self-hosting",
    hosting:
      "The HTML, PHP, Go and Django examples load files from jsDelivr in the browser. To serve them yourself, place the ZIP’s `onetapinbox/src` folder, including `icons`, in your static directory. Change the script’s `src` to the local path of `element.js`. In Django use `{% load static %}` and `{% static 'onetapinbox/src/element.js' %}`, then run `python manage.py collectstatic`.",
    zip: "Download source · ZIP 0.5.1",
    html: "Replace the sample address with the recipient. Load the module once per page. If you already have confirmation text, add the `compact` attribute to show just the buttons.",
    php: "Pass `$email` from the handler that sent the message. Keep `htmlspecialchars` to escape the attribute.",
    go: "Match your package name. After sending, call `renderInbox(w, email)` and handle the error. The `html/template` package escapes the address.",
    next: "Install the package in your app root.",
    nextConfig:
      "Add the import and `cpSync` call to your existing Next.js config, keeping your other settings. This copies the module and icons to `public/onetapinbox` on startup and build.",
    nextComponent:
      "Restart the server and render `<Inbox email={email} />` in the App Router. Prefix the script path if you use `basePath`.",
    npm: 'For Vite, add `<div id="inbox"></div>` to your page. Import `showInbox` and call `showInbox(email)` when the server confirms the email was sent.',
    react:
      "In a client app built with Vite, import this component and render `<Inbox email={email} />` after sending. For server rendering, see the Next.js example.",
    vue: 'In a Vite client app, import `Inbox.vue` and render `<Inbox :email="email" />` after sending. The `h` function creates the tag without extra compiler settings.',
    django:
      "Pass `email` in your template context. Leave autoescaping enabled. This version works without static file configuration.",
    laravel: "Install the package in a Laravel project with Vite.",
    laravelImport:
      "Add the import to your Vite entry point. Load it once in the layout using `@vite('resources/js/app.js')`. ",
    laravelView: "Pass `$email` to the view. Blade escapes the attribute.",
    laravelBuild: "Build the frontend for production.",
    copy: "Copy",
    terminal: "Terminal",
    builder: "Customize widget",
    home: "← Back to demo",
    docs: "Read the docs on GitHub ↗",
  },
};
const $ = (s) => document.querySelector(s);
const preview = $("one-tap-inbox");
const sections = [...document.querySelectorAll("article section")];
const links = sections.map((section) => {
  const link = document.createElement("a");
  link.href = "#" + section.id;
  $("#stacks").append(link);
  return link;
});
function highlight() {
  const atEnd =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd
    ? sections.length - 1
    : sections.findLastIndex(
        (section) => section.getBoundingClientRect().top <= 100,
      );
  links.forEach((link, i) => {
    if (i === Math.max(0, current))
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
setupSite(messages, (lang, theme) => {
  const t = messages[lang];
  $(".note").textContent = "";
  preview.lang = lang;
  preview.setAttribute("theme", theme);
  document.title = t.title + (lang === "ru" ? " · OneTapInbox" : "");
  $("#stacks").setAttribute("aria-label", t.stacks);
  links.forEach(
    (link, i) =>
      (link.textContent = sections[i].querySelector("h2").textContent),
  );
  for (const p of document.querySelectorAll("article p[data-t]")) {
    const parts = p.textContent.split("`");
    p.replaceChildren(
      ...parts.map((text, i) => {
        if (i % 2 === 0) return text;
        const code = document.createElement("code");
        code.textContent = text;
        return code;
      }),
    );
  }
  $("#docs").href =
    "https://github.com/Poliklot/OneTapInbox" +
    (lang === "ru" ? "/blob/main/README.ru.md" : "#readme");
  highlight();
});
window.addEventListener("scroll", highlight, { passive: true });
const url = new URL(location.href);
const target = sections.find(
  (section) =>
    section.id === (url.hash.slice(1) || url.searchParams.get("stack")),
);
if (target) {
  url.searchParams.delete("stack");
  url.hash = target.id;
  history.replaceState(null, "", url);
  document.fonts.ready.then(() => target.scrollIntoView());
}
let timer;
for (const button of document.querySelectorAll(".codebox button")) {
  button.onclick = async () => {
    const code = button.closest(".codebox").querySelector("pre code");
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
