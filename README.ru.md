# OneTapInbox

[![npm](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/npm.svg)](https://www.npmjs.com/package/onetapinbox)
[![PyPI](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/pypi.svg)](https://pypi.org/project/onetapinbox/)
[![Packagist](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/packagist.svg)](https://packagist.org/packages/poliklot/onetapinbox)
[![Go Modules](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/go.svg)](https://pkg.go.dev/github.com/Poliklot/OneTapInbox)

После регистрации покажите человеку кнопку **«Открыть Gmail»**, если он указал адрес на gmail.com. Для других адресов OneTapInbox подберёт нужную почту. Так можно сразу перейти во входящие за ссылкой для входа или сброса пароля.

[Попробовать](https://onetapinbox.poliklot.ru/?lang=ru) · [Настроить виджет](https://onetapinbox.poliklot.ru/?lang=ru#builder) · [Как установить](https://onetapinbox.poliklot.ru/install/?lang=ru) · [English](https://github.com/Poliklot/OneTapInbox#readme)

[![Сайт отправляет письмо на Gmail. Человек нажимает «Открыть Gmail» и переходит во входящие.](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/flow-ru.png)](https://onetapinbox.poliklot.ru/?lang=ru)

OneTapInbox находит почтовый сервис в локальном справочнике из 366 доменов. Кнопка ведёт прямо в почту. Она не читает письма и не отслеживает клики.

**Для страницы восстановления пароля** можно оставить форму без изменений. После отправки письма покажите готовую ссылку с вашего сервера. При локальном размещении стилей и логотипов запросов к OneTapInbox нет. Можно взять [только справочник ссылок](https://onetapinbox.poliklot.ru/install/?lang=ru#local) и обойтись без библиотеки.

Проект [Игоря Майорова / Poliklot](https://poliklot.ru/).

[PHP и Laravel без JavaScript](https://github.com/Poliklot/OneTapInbox/blob/main/php/README.md) · Готовая кнопка в первом HTML-ответе. Адрес остаётся на сервере.

[![npm](https://img.shields.io/npm/v/onetapinbox)](https://www.npmjs.com/package/onetapinbox) [![ISC](https://img.shields.io/npm/l/onetapinbox)](https://github.com/Poliklot/OneTapInbox/blob/main/LICENSE) [![Zero dependencies](https://img.shields.io/badge/dependencies-0-168158)](https://github.com/Poliklot/OneTapInbox/blob/main/package.json) [![41 providers](https://img.shields.io/badge/providers-41-2555eb)](https://github.com/Poliklot/OneTapInbox/blob/main/src/providers.js)

## Быстрый старт

Добавьте виджет на страницу, которую человек видит после отправки письма. Пример загружает файлы с onetapinbox.poliklot.ru. Для кнопки достаточно передать домен в виде `***@gmail.com`.

```html
<script type="module" referrerpolicy="no-referrer"
  src="https://onetapinbox.poliklot.ru/src/element.js"></script>
<one-tap-inbox email="***@gmail.com" address="hidden" lang="ru"></one-tap-inbox>
```

С npm установите пакет и импортируйте компонент в клиентском коде. Оставьте тот же тег `<one-tap-inbox>` без внешнего скрипта.

```sh
npm install onetapinbox
```

```js
import 'onetapinbox/element'
```

**Примеры с готовым кодом для вашего проекта**

[HTML](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=html) · [PHP](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=php) · [Go](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=go) · [Next.js](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=next) · [JavaScript](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=npm) · [React](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=react) · [Vue 3](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=vue) · [Django](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=django) · [Laravel](https://onetapinbox.poliklot.ru/install/?lang=ru&stack=laravel)

## Серверный рендеринг и статический HTML

Для Node.js 22.12+, Next.js, React и Vue 3 выполните в корне проекта

```sh
npm install onetapinbox && npx onetapinbox assets
```

```js
import { button, stylesheet } from "onetapinbox/server";

export function renderSent(email) {
  return `<link rel="stylesheet" href="${stylesheet}">${button(email, "en")}`;
}
```

Для статического сайта выполните `npx onetapinbox html gmail.com ru`. В React и Next.js импортируйте `InboxButton` из `onetapinbox/react`, в Vue — из `onetapinbox/vue`. Подключите `onetapinbox/widget.css` один раз. В Next.js используйте серверный компонент. Сборка выбирает готовые кнопки из общего каталога. Не передавайте полный адрес в клиентские props. Для статики указывайте версию в ключе кэша, а персональную страницу оставляйте приватной.

## Настроить под свой сайт

В [конструкторе](https://onetapinbox.poliklot.ru/?lang=ru#builder) выберите карточку или только кнопки и примените один из шести готовых стилей. Цвета, скругления и надписи можно изменить вручную. Проверьте результат на примере разных сервисов. Кнопка «Скопировать HTML» доступна в любой вкладке. В разделе «Код и файлы» можно проверить код, скачать страницу или забрать исходники. В ZIP лежат исходники без персональных настроек. Чтобы сохранить оформление на своём хостинге, используйте HTML из конструктора и укажите в нём локальный путь к скрипту.

Демо учитывает язык браузера и системную тему. Для ссылки на конкретный вариант используйте `?lang=ru` или `?lang=en` и `theme=light` или `theme=dark`. Например, [русская версия в тёмной теме](https://onetapinbox.poliklot.ru/?lang=ru&theme=dark#builder).

- В разделе **«Стиль»** у каждого варианта есть светлая и тёмная палитры. Настройте их по отдельности и вернитесь в «Авто», чтобы сохранить обе в HTML. Для цветов используется CSS-функция `light-dark()`.
- В разделе **«Макет»** выберите карточку с иллюстрацией, простую карточку или только кнопки. Конверт на карточке машет крыльями, если в системе разрешена анимация. Логотип почтового сервиса можно скрыть атрибутом `no-logo` или параметром `logo: false` в `createInboxWidget`.
- В разделе **«Тексты»** можно закрепить язык. По умолчанию виджет учитывает ближайший атрибут `lang` на странице, затем язык браузера. Для языков, кроме русского и английского, используется английский. Свои надписи сохраняются без перевода.
- Виджет следует системной теме. Зафиксировать её можно через `theme="light"` или `theme="dark"`. Параметры URL относятся к демо. В режиме «Авто» соответствующий атрибут не попадает в скопированный HTML.
- `heading` и `message` задают заголовок и текст карточки. Атрибут `plain` отключает конверт и почтовую полоску.
- `button-label` задаёт полную надпись на кнопке. Например, в `Перейти в {provider}` название сервиса меняется вместе с адресом. Атрибут `app-label` задаёт надпись для приложения, а `fallback` — подсказку для неизвестного домена.
- `--oti-radius` и `--oti-button-radius` задают радиусы карточки и кнопок в единицах CSS.
- В JavaScript передайте `lang: 'ru'` или `lang: 'en'` в getInbox или createInboxWidget. Для кнопки можно передать `labels.button` с подстановкой сервиса или использовать прежний префикс `labels.open`.

Сервис определяется по точному совпадению домена. Иногда сначала открывается страница входа или портал провайдера. Списки дополнительных доменов публикуют [Fastmail](https://www.fastmail.help/hc/en-us/articles/6239365719055-What-domains-can-I-use-with-Fastmail), [mail.com](https://www.mail.com/mail/domains/) и [Tuta](https://tuta.com/support/general).

## Параметры виджета

Атрибут `compact` оставит только кнопки. Язык задаётся через `lang="ru"` или `lang="en"`. Для корпоративных адресов результат определения по MX можно передать в `provider-id`. Меняйте адрес через `element.setAttribute('email', recipient)`, чтобы не вставлять пользовательский ввод в HTML. Цвета задаются на элементе через `--oti-accent`, `--oti-ink`, `--oti-surface` и `--oti-text`.

### Отображение адреса

В разделе **«Макет → Адрес»** выберите «Целиком» (по умолчанию), «Частично» или «Скрыть». Чтобы кнопка открывала нужную почту, сохраните домен. Для скрытого адреса и режима «Только кнопка» перед знаком @ достаточно звёздочек.

```html
<one-tap-inbox email="a••••@gmail.com" address="masked"></one-tap-inbox>
<one-tap-inbox email="***@gmail.com" address="hidden"></one-tap-inbox>
```

Настройка меняет отображение. Если передать полный адрес в HTML, он останется доступен в DOM. Чтобы не передавать его в браузер, вызовите `maskEmail(recipient)` из `onetapinbox` на сервере или передайте только `***@` и домен. При использовании маски в JavaScript оставьте `selectAccount` выключенным.

### Загрузка логотипов

Встроенный виджет запрашивает только [логотип выбранного сервиса](https://github.com/Poliklot/OneTapInbox/tree/main/demo/icons) с хостинга скрипта. В примере это onetapinbox.poliklot.ru. В пути к изображению виден сервис, адрес в запрос не попадает. Для неизвестного домена или при `no-logo` запросов за картинками нет. Общий файл используется только на демо. Знаки принадлежат их владельцам.

Для автономной установки скопируйте папку src вместе с `icons/` на свой сервер и укажите путь к element.js. Файл демо `logos.svg` можно пропустить.

На публичном демо и в инструкции собственный счётчик GoatCounter учитывает просмотры и действия, например копирование примера. Он не получает адреса почты, код, параметры URL и фрагменты ссылок. В виджете и закрытых демо счётчика нет. [Исключить этот браузер](https://onetapinbox.poliklot.ru/?lang=ru#analytics-off) · [Вернуть учёт](https://onetapinbox.poliklot.ru/?lang=ru#analytics-on).

## Попробовать

Понадобится Node.js 22 или новее.

```sh
git clone https://github.com/Poliklot/OneTapInbox.git
cd OneTapInbox
npm test
npm start
```

Откройте http://127.0.0.1:3000/ и поменяйте адрес. Демо не отправляет письма.

## Добавить кнопки через JavaScript

Установите [библиотеку из npm](https://www.npmjs.com/package/onetapinbox) командой `npm install onetapinbox`. Добавьте на страницу `<div id="inbox"></div>`. Если сборщик поддерживает импорт CSS, подключите виджет после отправки письма.

```js
import { createInboxWidget } from 'onetapinbox'
import 'onetapinbox/widget.css'

const widget = createInboxWidget({
  target: document.querySelector('#inbox'),
  email: 'demo@gmail.com',
  lang: 'ru',
  labels: {
    open: 'Открыть',
    app: 'В приложении',
    unknown: 'Проверьте входящие и папку «Спам».'
  }
})
```

Без сборщика скопируйте папку src на сайт и подключите src/widget.css через link и импортируйте createInboxWidget из ./src/index.js в модульном скрипте. При смене адреса вызовите `widget.updateEmail(email)`, при удалении виджета — `widget.destroy()`.

Для собственной кнопки используйте `getInbox({ email })`. Функция вернёт объект с полями id, name, webUrl, appUrl либо null. Ссылки на приложения зависят от устройства и установленных программ. Всегда оставляйте ссылку на веб-почту.

В Gmail можно включить поиск по отправителю через sender. Параметр selectAccount передаёт адрес получателя в URL Gmail, который может сохраниться в истории браузера. По умолчанию обе опции выключены. Виджет не читает письма и не проверяет доставку.

## Корпоративная почта

На своём сервере вызовите `lookupProvider(domain)` из `onetapinbox/mx` или используйте локальный маршрут `GET /v1/provider?domain=example.org`. Передавайте только домен. Его увидит DNS-резолвер. Полученный providerId можно передать виджету вместе с адресом. Почтовый шлюз иногда скрывает реального провайдера.

[Документация API, Docker и правила участия](README.md) · [Архив прототипа 2025 года](https://github.com/Poliklot/OneTapInbox/tree/prototype-2025) · [Лицензия ISC](LICENSE)
