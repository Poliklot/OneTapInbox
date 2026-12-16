const script = `<script
  type="module"
  referrerpolicy="no-referrer"
  src="https://cdn.jsdelivr.net/npm/onetapinbox@0.5.1/src/element.js"
></script>`;
const tag = (email) => `<one-tap-inbox
  email="${email}"
  address="masked"
></one-tap-inbox>`;
const template = (email) => script + "\n" + tag(email);
const npm = ["Terminal", "bash", "npm install onetapinbox"];

export const examples = {
  html: ["HTML", ["sent.html", "html", template("hello@gmail.com")]],
  php: [
    "PHP",
    [
      "sent.php",
      "php",
      template("<?= htmlspecialchars($email, ENT_QUOTES, 'UTF-8') ?>"),
    ],
  ],
  go: [
    "Go",
    [
      "inbox.go",
      "go",
      `package main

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
    ],
  ],
  next: [
    "Next.js",
    npm,
    [
      "next.config.mjs",
      "js",
      `import { cpSync } from "node:fs";

cpSync("node_modules/onetapinbox/src", "public/onetapinbox", { recursive: true });

export default {};`,
      "nextConfig",
    ],
    [
      "app/Inbox.tsx",
      "tsx",
      `import Script from "next/script";
import { createElement } from "react";

export default function Inbox({email}: {email: string}) {
  return (
    <>
      <Script type="module" src="/onetapinbox/element.js" />
      {createElement("one-tap-inbox", {email,address:"masked"})}
    </>
  );
}`,
      "nextComponent",
    ],
  ],
  npm: [
    "JavaScript",
    npm,
    [
      "inbox.js",
      "js",
      `import "onetapinbox/element";

export function showInbox(email) {
  const box = document.createElement("one-tap-inbox");
  box.setAttribute("email", email);
  box.setAttribute("address", "masked");
  document.querySelector("#inbox").replaceChildren(box);
}`,
    ],
  ],
  react: [
    "React",
    npm,
    [
      "Inbox.jsx",
      "jsx",
      `import "onetapinbox/element";

export default function Inbox({ email }) {
  return <one-tap-inbox email={email} address="masked" />;
}`,
    ],
  ],
  vue: [
    "Vue 3",
    npm,
    [
      "Inbox.vue",
      "vue",
      `<script>
import { h } from "vue";
import "onetapinbox/element";

export default {
  props: { email: { type: String, required: true } },
  render() {
    return h("one-tap-inbox", {email: this.email, address: "masked"});
  },
};
</script>`,
    ],
  ],
  django: ["Django", ["templates/sent.html", "jinja", template("{{ email }}")]],
  laravel: [
    "Laravel",
    npm,
    [
      "resources/js/app.js",
      "js",
      'import "onetapinbox/element";',
      "laravelImport",
    ],
    [
      "resources/views/sent.blade.php",
      "blade",
      tag("{{ $email }}"),
      "laravelView",
    ],
    ["Terminal", "bash", "npm run build", "laravelBuild"],
  ],
};
