// The same entry point and relative assets work in every server template.
const src = "/onetapinbox/src/element.js";
const script = `<script type="module" src="${src}"></script>`;
const tag = (value) => `<one-tap-inbox
  email="${value}"
  address="masked">
</one-tap-inbox>`;
const template = (value) => script + "\n" + tag(value);
export const examples = {
  html: {
    name: "HTML",
    file: "sent.html",
    ru: "Замените hello@gmail.com адресом получателя. Если адрес появляется после запроса, задайте его через setAttribute('email', email).",
    en: "Replace hello@gmail.com with the recipient. If you have the address only after a request, set it with setAttribute('email', email).",
    code: template("hello@gmail.com"),
  },
  php: {
    name: "PHP",
    file: "sent.php",
    ru: "Передайте в шаблон $email из обработчика отправки. Оставьте экранирование внутри атрибута.",
    en: "Pass $email from the handler that sent the message. Keep the escaping inside the attribute.",
    code: template("<?= htmlspecialchars($email, ENT_QUOTES, 'UTF-8') ?>"),
  },
  go: {
    name: "Go",
    file: "inbox.go",
    ru: "Укажите имя своего пакета. В обработчике после отправки вызовите renderInbox(w, email) и обработайте ошибку. html/template экранирует адрес.",
    en: "Match your package name. After sending, call renderInbox(w, email) in your handler and handle the error. html/template escapes the address.",
    code: `package main

import (
    "html/template"
    "io"
)

const inboxHTML = \`${template("{{ . }}")}\`

var inbox = template.Must(
    template.New("inbox").Parse(inboxHTML),
)

func renderInbox(w io.Writer, email string) error {
    return inbox.Execute(w, email)
}`,
  },
  next: {
    name: "Next.js",
    file: "app/Inbox.tsx",
    ru: "В App Router отрисуйте <Inbox email={email} /> на странице успеха. next/script загрузит модуль в браузере. При наличии basePath добавьте его к src.",
    en: "In the App Router, render <Inbox email={email} /> on success. next/script loads the module in the browser. Prefix src if you use basePath.",
    code: `import Script from 'next/script'
import { createElement } from 'react'

export default function Inbox({ email }: { email: string }) {
  return (
    <>
      <Script type="module" src="${src}" />
      {createElement('one-tap-inbox', {
        email, address: 'masked'
      })}
    </>
  )
}`,
  },
  npm: {
    name: "JavaScript",
    file: "inbox.js",
    npm: true,
    ru: 'Добавьте <div id="inbox"></div> на страницу. Импортируйте showInbox и вызовите showInbox(email) после успешной отправки.',
    en: 'Add <div id="inbox"></div> to your page. Import showInbox and call showInbox(email) after sending succeeds.',
    code: `import 'onetapinbox/element'

export function showInbox(email) {
  const box = document.createElement('one-tap-inbox')
  box.setAttribute('email', email)
  box.setAttribute('address', 'masked')
  document.querySelector('#inbox').replaceChildren(box)
}`,
  },
  react: {
    name: "React",
    file: "Inbox.jsx",
    npm: true,
    ru: "В клиентском приложении покажите <Inbox email={email} /> после отправки. Для серверного рендеринга выберите пример Next.js или загрузите модуль в useEffect.",
    en: "In a client app, render <Inbox email={email} /> after sending. For server rendering, use the Next.js example or load the module in useEffect.",
    code: `import 'onetapinbox/element'

export default function Inbox({ email }) {
  return <one-tap-inbox email={email} address="masked" />
}`,
  },
  vue: {
    name: "Vue 3",
    file: "Inbox.vue",
    npm: true,
    ru: 'В клиентском приложении импортируйте Inbox.vue и покажите <Inbox :email="email" /> после отправки. Функция h создаёт тег без настройки компилятора.',
    en: 'In a client app, import Inbox.vue and render <Inbox :email="email" /> after sending. Using h avoids extra compiler configuration.',
    code: `<script>
import { h } from 'vue'
import 'onetapinbox/element'

export default {
  props: { email: { type: String, required: true } },
  render() {
    return h('one-tap-inbox', {
      email: this.email, address: 'masked'
    })
  }
}
</script>`,
  },
  django: {
    name: "Django",
    file: "templates/sent.html",
    ru: "Передайте email в контекст шаблона. Оставьте автоэкранирование включённым. При деплое соберите статику через collectstatic.",
    en: "Pass email in the template context. Leave autoescaping enabled. Run collectstatic for deployment.",
    code: `{% load static %}
<script type="module"
  src="{% static 'onetapinbox/src/element.js' %}"></script>
${tag("{{ email }}")}`,
  },
  laravel: {
    name: "Laravel",
    file: "resources/views/sent.blade.php",
    ru: "Передайте $email в представление sent. Blade экранирует значение в двойных фигурных скобках.",
    en: "Pass $email to the sent view. Blade escapes values inside double braces.",
    code: `<script type="module"
  src="{{ asset('onetapinbox/src/element.js') }}"></script>
${tag("{{ $email }}")}`,
  },
};
