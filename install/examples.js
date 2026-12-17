const release =
  "https://github.com/Poliklot/OneTapInbox/releases/download/v0.6.0";
const npm = [
  "Terminal",
  "bash",
  `npm install onetapinbox@^0.6 && npx onetapinbox assets`,
];
const composer = [
  "Terminal",
  "bash",
  `composer config repositories.onetapinbox vcs https://github.com/Poliklot/OneTapInbox && composer require poliklot/onetapinbox:^0.6 && vendor/bin/onetapinbox-assets`,
];
const react = `import { InboxButton } from "onetapinbox/react";
import "onetapinbox/widget.css";

export default function Sent({email}) {
  return <InboxButton email={email} lang="ru" />;
}`;
export const examples = {
  html: [
    "HTML",
    [
      "Terminal",
      "bash",
      `npm install onetapinbox@^0.6 && npx onetapinbox assets && npx onetapinbox html gmail.com ru > public/inbox.html`,
    ],
    [
      "sent.html",
      "html",
      `<script type="module" referrerpolicy="no-referrer" src="https://poliklot.github.io/OneTapInbox/src/element.js"></script>
<one-tap-inbox email="***@gmail.com" address="hidden"></one-tap-inbox>`,
      "dynamic",
    ],
  ],
  php: [
    "PHP",
    composer,
    [
      "public/sent.php",
      "php",
      `<?php
require __DIR__ . '/../vendor/autoload.php';
use OneTapInbox\\Inbox;
?>
<head>
  <?= Inbox::stylesheet() ?>
</head>
<body>
  <?= Inbox::button($email, 'ru') ?>
</body>`,
    ],
  ],
  go: [
    "Go",
    ["Terminal", "bash", "go get github.com/Poliklot/OneTapInbox@v0.6.0"],
    [
      "inbox.go",
      "go",
      `package main

import (
    "html/template"
    "io"
    "net/http"

    inbox "github.com/Poliklot/OneTapInbox"
)

func registerAssets(mux *http.ServeMux) {
    mux.Handle("/onetapinbox/", inbox.Assets())
}

var page = template.Must(template.New("sent").Parse(
    \`<link rel="stylesheet" href="{{.CSS}}">
     {{.Button}}\`,
))

func renderInbox(w io.Writer, email string) error {
    return page.Execute(w, struct {
        CSS    string
        Button template.HTML
    }{inbox.Stylesheet(), inbox.Button(email, "ru")})
}`,
    ],
  ],
  next: [
    "Next.js",
    npm,
    [
      "app/Sent.tsx",
      "tsx",
      react.replace("{email}", "{email}: {email: string}"),
    ],
  ],
  npm: [
    "JavaScript",
    npm,
    [
      "sent.mjs",
      "js",
      `import { button, stylesheet } from "onetapinbox/server";

export function renderSent(email) {
  return \`<link rel="stylesheet" href="\${stylesheet}">
    \${button(email, "ru")}\`;
}`,
    ],
  ],
  react: ["React", npm, ["Sent.jsx", "jsx", react]],
  vue: [
    "Vue 3",
    npm,
    [
      "Sent.vue",
      "vue",
      `<script setup>
import { InboxButton } from "onetapinbox/vue";
import "onetapinbox/widget.css";
defineProps({ email: { type: String, required: true } });
</script>
<template>
  <InboxButton :email="email" lang="ru" />
</template>`,
    ],
  ],
  django: [
    "Django",
    [
      "Terminal",
      "bash",
      `python -m pip install ${release}/onetapinbox-0.6.0-py3-none-any.whl`,
    ],
    ["settings.py", "python", 'INSTALLED_APPS += ["onetapinbox"]'],
    [
      "templates/sent.html",
      "jinja",
      `{% load onetapinbox %}
<link rel="stylesheet" href="{% inbox_stylesheet %}">
{% inbox_button email %}`,
    ],
    ["Terminal", "bash", "python manage.py collectstatic --noinput"],
  ],
  laravel: [
    "Laravel",
    composer,
    [
      "resources/views/sent.blade.php",
      "blade",
      `<head>
  {!! \\OneTapInbox\\Inbox::stylesheet() !!}
</head>
<body>
  {!! \\OneTapInbox\\Inbox::button($email, app()->getLocale()) !!}
</body>`,
    ],
  ],
};
