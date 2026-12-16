# OneTapInbox

[Конструктор виджета](https://poliklot.github.io/OneTapInbox/#builder) · [Попробовать в браузере](https://poliklot.github.io/OneTapInbox/)

После регистрации, сброса пароля или отправки ссылки для входа покажите человеку кнопку «Открыть почту». Виджет знает 366 доменов 41 почтового сервиса. Определение работает в браузере без запросов к серверу. Нет регистрации, тарифов, аналитики и внешних зависимостей.

Проект [Игоря Майорова / Poliklot](https://poliklot.ru/).

## Настроить под свой сайт

В [конструкторе](https://poliklot.github.io/OneTapInbox/#builder) выберите карточку или только кнопки и примените один из шести готовых стилей. Цвета, скругления и надписи можно изменить вручную. Проверьте результат на примере разных сервисов. Скопируйте HTML или скачайте готовую страницу и замените тестовый адрес на адрес получателя. В ZIP лежат исходники без персональных настроек. Чтобы сохранить оформление на своём хостинге, используйте HTML из конструктора и укажите в нём локальный путь к скрипту.

- `heading` и `message` задают заголовок и текст карточки. Атрибут `plain` отключает конверт и почтовую полоску.
- `button-label` задаёт полную надпись на кнопке. Например, в `Перейти в {provider}` название сервиса меняется вместе с адресом. Атрибут `app-label` задаёт надпись для приложения, а `fallback` — подсказку для неизвестного домена.
- `--oti-radius` и `--oti-button-radius` задают радиусы карточки и кнопок в единицах CSS.
- В JavaScript передайте `lang: 'ru'` или `lang: 'en'` в getInbox или createInboxWidget. Для кнопки можно передать `labels.button` с подстановкой сервиса или использовать прежний префикс `labels.open`.

Сервис определяется по точному совпадению домена. Иногда сначала открывается страница входа или портал провайдера. Списки дополнительных доменов публикуют [Fastmail](https://www.fastmail.help/hc/en-us/articles/6239365719055-What-domains-can-I-use-with-Fastmail), [mail.com](https://www.mail.com/mail/domains/) и [Tuta](https://tuta.com/support/general).

## Готовый виджет для сайта

Вставьте этот HTML на страницу подтверждения **после отправки письма вашим сервисом**. Подставьте адрес получателя вместо примера. Виджет открывает почту, сам он писем не отправляет.

```html
<script type="module" referrerpolicy="no-referrer"
  src="https://poliklot.github.io/OneTapInbox/src/element.js"></script>
<one-tap-inbox email="hello@gmail.com" lang="ru"></one-tap-inbox>
```

Атрибут `compact` оставит только кнопки. Язык задаётся через `lang="ru"` или `lang="en"`. Для корпоративных адресов результат определения по MX можно передать в `provider-id`. Меняйте адрес через `element.setAttribute('email', recipient)`, чтобы не вставлять пользовательский ввод в HTML. Цвета задаются на элементе через `--oti-accent`, `--oti-ink`, `--oti-surface` и `--oti-text`.

В примере скрипт и иллюстрация загружаются с GitHub Pages. Для автономной установки скопируйте папку src на свой сервер и укажите путь к element.js. При использовании сборщика установите `onetapinbox` и подключите `import 'onetapinbox/element'` в браузере вместо тега script.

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
