# OneTapInbox

[Попробовать в браузере](https://poliklot.github.io/OneTapInbox/)

После регистрации, сброса пароля или отправки ссылки для входа покажите человеку кнопку «Открыть почту». Виджет знает 42 домена 11 почтовых сервисов. Определение работает в браузере без запросов к серверу. Нет регистрации, тарифов, аналитики и внешних зависимостей.

## Попробовать

Понадобится Node.js 22 или новее.

```sh
git clone https://github.com/Poliklot/OneTapInbox.git
cd OneTapInbox
npm test
npm start
```

Откройте http://127.0.0.1:3000/ и поменяйте адрес. Демо не отправляет письма.

## Подключить

Установите [библиотеку из npm](https://www.npmjs.com/package/onetapinbox) командой `npm install onetapinbox`. Добавьте на страницу `<div id="inbox"></div>`. Если сборщик поддерживает импорт CSS, подключите виджет после отправки письма.

```js
import { createInboxWidget } from 'onetapinbox'
import 'onetapinbox/widget.css'

const widget = createInboxWidget({
  target: document.querySelector('#inbox'),
  email: 'demo@gmail.com',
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
