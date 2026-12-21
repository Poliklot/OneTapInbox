import { siteText } from "../demo/site.js?v=domain1";
export const messages = {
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
      "Выберите свой стек ниже. Серверный компонент вернёт готовую кнопку с логотипом без JavaScript. Для статической страницы есть генератор HTML. Для формы, где адрес меняется прямо в браузере, подойдёт веб-компонент.",
    other: "Моего фреймворка нет в списке",
    generic:
      "Если шаблонизатор может вставлять HTML, передайте ему результат серверной функции. Если доступен только браузер, используйте второй пример для HTML.",
    privacy: "Как скрыть адрес?",
    safety:
      "Сервер выбирает готовую разметку по домену и языку. Адрес в неё не попадает. Не сериализуйте email в клиентские props при гидратации. Для веб-компонента передавайте заглушку, например `***@gmail.com`. Маскировка полного адреса на экране оставляет его в DOM.",
    test: "Как проверить подключение?",
    check:
      "Проверьте `hello@gmail.com` и `hello@example.org`. В первом случае появится кнопка Gmail, во втором — подсказка. В серверном варианте отключите JavaScript и проверьте ссылку.",
    local: "На своём сайте",
    independent:
      "Форму входа можно оставить как есть. После отправки письма ваш сервер выбирает ссылку по домену из локального справочника. Разместите стили и логотипы у себя. Готовой кнопке не нужны JavaScript и связь с OneTapInbox. В почту человек переходит напрямую по нажатию.",
    nativeTitle: "Можно взять только ссылки?",
    native:
      'Да. Скачайте JSON, проверьте его и храните копию в проекте. В объекте `domains` найдите точное совпадение с доменом в нижнем регистре и используйте готовый URL в своей ссылке с `rel="noopener noreferrer"`. При неизвестном домене оставьте обычное сообщение. При сбросе пароля выбирайте ссылку по введённому адресу независимо от наличия аккаунта. Если человек ввёл только логин, не показывайте его почтовый сервис.',
    catalog: "Скачать справочник ссылок · JSON ↓",
    networkTitle: "Что видно при загрузке?",
    network:
      "Виджет не читает письма и не отслеживает клики. В примере с внешним скриптом onetapinbox.poliklot.ru видит запросы файлов, включая название сервиса в пути логотипа. Сам адрес в эти запросы не входит. Дополнительная проверка MX раскрывает домен DNS-серверу. В ссылку Gmail можно явно добавить адрес получателя (`selectAccount`) или отправителя для поиска (`sender`). По умолчанию эти параметры и проверка MX отключены.",
    assetsTitle: "Кэш и статика",
    hosting:
      "Кэшируйте стили и иконки с учётом версии в URL. После обновления пакета повторите публикацию статики. Браузер запросит логотип только выбранной почты. Персональные страницы оставляйте приватными (`Cache-Control: private, no-store`). В примерах с public/ эта папка соответствует корню сайта.",
    html: "Для заранее известного домена создайте public/inbox.html при сборке с Node.js 22.12+. Замените gmail.com и ru нужными значениями. Команда перезапишет файл.",
    dynamic:
      "Если адрес определяется на странице, подключите веб-компонент один раз. В этом варианте нужен JavaScript, а модуль и логотип загружаются с onetapinbox.poliklot.ru.",
    php: "PHP 8.1+. В корне приложения выполните команду Composer. Подключите стили один раз и передайте в кнопку адрес из обработчика отправки. Для кэширования каталога включите OPcache.",
    go: "Выполните команду в каталоге модуля Go 1.20+. Один раз вызовите `registerAssets(mux)` для своего ServeMux. После отправки письма вызовите `renderInbox(w, email)` и обработайте ошибку. Иконки и CSS встроены в бинарник.",
    next: "App Router, серверный компонент. После отправки письма передайте адрес в `<Sent email={email} />` на сервере. Оставьте компонент серверным, чтобы адрес не попал в клиентский код.",
    npm: "Для Node.js 22.12+ вызовите `renderSent(email)` в обработчике отправки. Верните результат в HTML и раздавайте public/ из корня сайта.",
    react:
      "React 18+. Вставьте `<Sent email={email} />` в дерево для SSR или в клиентское приложение. Подключите стили один раз. В браузере используйте адрес с заглушкой.",
    vue: 'Vue 3. Импортируйте Sent.vue и передайте `<Sent :email="email" />`. Компонент поддерживает SSR. Для гидратации достаточно адреса с заглушкой.',
    django:
      "Добавьте приложение после списка INSTALLED_APPS. Нужен django.contrib.staticfiles. Передайте email в шаблон. По умолчанию используется текущий язык Django. Для продакшена настройте STATIC_ROOT и соберите статику.",
    laravel:
      "Запустите Composer в корне приложения. Вынесите стили в основной макет Blade. Методы возвращают готовый HTML из каталога, не добавляйте пользовательские строки в блоки без экранирования.",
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
      "Choose your stack below. Server components return a working button with one logo and no JavaScript. For static sites, generate HTML at build time. For an address that changes in the browser, use the web component.",
    other: "What if my framework isn’t listed?",
    generic:
      "If your template engine accepts HTML, pass it the result of a server helper. For a browser-only integration use the second HTML example.",
    privacy: "How can I hide the address?",
    safety:
      "Server helpers select static markup by domain and language. They omit the address. Keep the email out of serialized client props during hydration. For the web component, pass a placeholder such as `***@gmail.com`. Visual masking leaves the original value in the DOM.",
    test: "How can I test it?",
    check:
      "Try `hello@gmail.com` for Gmail and `hello@example.org` for a fallback hint. Disable JavaScript to check the server-rendered link.",
    local: "Self-hosting",
    independent:
      "Keep your sign-in form as it is. After sending the email, your server looks up a link in the local domain list. Serve the styles and icons yourself and the button needs no remote scripts, API or requests to OneTapInbox. A click takes the user straight to their mail provider.",
    nativeTitle: "Can I use just the links?",
    native:
      'Download the JSON, review it and keep a copy in your project. Match the lowercase domain exactly in `domains` and use the listed URL in your own link with `rel="noopener noreferrer"`. For unknown domains keep the usual message. For password resets, use the submitted address whether or not an account exists. If the visitor entered only a username, omit the button.',
    catalog: "Download inbox links · JSON ↓",
    networkTitle: "What leaves the page?",
    network:
      "The widget never reads mail or tracks clicks. In the hosted example, onetapinbox.poliklot.ru sees file requests, including the provider in the logo path. These requests omit the email address. Optional MX lookup sends the domain to a DNS resolver. Gmail links can include a recipient address (`selectAccount`) or a sender search (`sender`). These options and MX lookup are off by default.",
    assetsTitle: "Caching and assets",
    hosting:
      "Cache CSS and icons using the version in the URL. Republish assets on upgrades. Only the matching logo loads. Keep personalized pages private (`Cache-Control: private, no-store`). Examples using public/ assume it maps to the site root.",
    html: "For a known domain, generate public/inbox.html at build time using Node.js 22.12+. Replace gmail.com and ru with your domain and language. The command overwrites this file.",
    dynamic:
      "For dynamic addresses, load the web component once per page. This option requires JavaScript and loads the module and icon from onetapinbox.poliklot.ru.",
    php: "PHP 8.1+. Run Composer in your project root. Add the stylesheet once and supply the email from your send handler. Enable OPcache to reuse the compiled catalog.",
    go: "Go 1.20+. Run in your module directory. Call `registerAssets(mux)` once on your ServeMux. After sending, call `renderInbox(w, email)` and handle the error. The binary includes the icons and CSS.",
    next: "Use this App Router Server Component after sending email. Render `<Sent email={email} />` on the server to keep the address out of client code.",
    npm: "Node.js 22.12+. Call `renderSent(email)` from the send handler. Return the HTML and serve public/ at your site root.",
    react:
      "React 18+. Render `<Sent email={email} />` with SSR or in a client app. Import styles once. Pass a placeholder address in the browser.",
    vue: 'Vue 3. Import Sent.vue and render `<Sent :email="email" />`. SSR is supported. A placeholder address is enough for hydration.',
    django:
      "Append the app after defining INSTALLED_APPS. Enable django.contrib.staticfiles. Pass email to the template. The tag uses Django’s active language. Configure STATIC_ROOT and collect assets for production.",
    laravel:
      "Run Composer from the app root. Put the stylesheet in your Blade layout. Only output the trusted helper results unescaped. Keep user strings outside these blocks.",
    copy: "Copy",
    terminal: "Terminal",
    builder: "Customize widget",
    home: "← Back to demo",
    docs: "Read the docs on GitHub ↗",
  },
};
