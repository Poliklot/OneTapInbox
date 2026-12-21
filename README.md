# OneTapInbox

[![npm](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/npm.svg)](https://www.npmjs.com/package/onetapinbox)
[![PyPI](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/pypi.svg)](https://pypi.org/project/onetapinbox/)
[![Packagist](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/packagist.svg)](https://packagist.org/packages/poliklot/onetapinbox)
[![Go Modules](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/packages/go.svg)](https://pkg.go.dev/github.com/Poliklot/OneTapInbox)

Give people an **Open Gmail** button right after they sign up with a Gmail address. OneTapInbox picks the right inbox for each address so users can find a verification email, magic link or password reset without hunting for their mail app.

[Live demo](https://onetapinbox.poliklot.ru/?lang=en) · [Widget builder](https://onetapinbox.poliklot.ru/?lang=en#builder) · [Installation guide](https://onetapinbox.poliklot.ru/install/?lang=en) · [По-русски](https://github.com/Poliklot/OneTapInbox/blob/main/README.ru.md)

[![Your site sends a verification email. The user taps Open Gmail and reaches their inbox.](https://raw.githubusercontent.com/Poliklot/OneTapInbox/main/docs/flow-en.png)](https://onetapinbox.poliklot.ru/?lang=en)

OneTapInbox matches 366 domains locally. The button links directly to the mail provider without reading messages or tracking clicks.

**For password resets**, keep your form unchanged. Render a link on your server after sending the email. Host the CSS and icons yourself to avoid requests to OneTapInbox. You can also use [just the domain list](https://onetapinbox.poliklot.ru/install/?lang=en#local) without installing a library.

Created by [Igor Mayorov / Poliklot](https://poliklot.ru/en/).

[Server-rendered PHP and Laravel buttons](https://github.com/Poliklot/OneTapInbox/blob/main/php/README.md) · No client JavaScript. The email stays on your server.

[![npm](https://img.shields.io/npm/v/onetapinbox)](https://www.npmjs.com/package/onetapinbox) [![ISC](https://img.shields.io/npm/l/onetapinbox)](https://github.com/Poliklot/OneTapInbox/blob/main/LICENSE) [![Zero dependencies](https://img.shields.io/badge/dependencies-0-168158)](https://github.com/Poliklot/OneTapInbox/blob/main/package.json) [![41 providers](https://img.shields.io/badge/providers-41-2555eb)](https://github.com/Poliklot/OneTapInbox/blob/main/src/providers.js)

## Quick start

Add the widget to the page users see after you send the email. This example loads files from onetapinbox.poliklot.ru. A placeholder such as `***@gmail.com` is enough to select the provider.

```html
<script type="module" referrerpolicy="no-referrer"
  src="https://onetapinbox.poliklot.ru/src/element.js"></script>
<one-tap-inbox email="***@gmail.com" address="hidden" lang="en"></one-tap-inbox>
```

Using npm? Install the package and import the component in your client code. Keep the same `<one-tap-inbox>` tag and omit the hosted script.

```sh
npm install onetapinbox
```

```js
import 'onetapinbox/element'
```

**Ready-to-copy examples for your stack**

[HTML](https://onetapinbox.poliklot.ru/install/?lang=en&stack=html) · [PHP](https://onetapinbox.poliklot.ru/install/?lang=en&stack=php) · [Go](https://onetapinbox.poliklot.ru/install/?lang=en&stack=go) · [Next.js](https://onetapinbox.poliklot.ru/install/?lang=en&stack=next) · [JavaScript](https://onetapinbox.poliklot.ru/install/?lang=en&stack=npm) · [React](https://onetapinbox.poliklot.ru/install/?lang=en&stack=react) · [Vue 3](https://onetapinbox.poliklot.ru/install/?lang=en&stack=vue) · [Django](https://onetapinbox.poliklot.ru/install/?lang=en&stack=django) · [Laravel](https://onetapinbox.poliklot.ru/install/?lang=en&stack=laravel)

## Server rendering and static HTML

For Node.js 22.12+, Next.js, React or Vue 3, run this in the project root.

```sh
npm install onetapinbox && npx onetapinbox assets
```

```js
import { button, stylesheet } from "onetapinbox/server";

export function renderSent(email) {
  return `<link rel="stylesheet" href="${stylesheet}">${button(email, "en")}`;
}
```

Generate a static fragment with `npx onetapinbox html gmail.com en`. Import `InboxButton` from `onetapinbox/react` for React and Next.js or `onetapinbox/vue` for Vue. Import `onetapinbox/widget.css` once. Use a Server Component in Next.js. The server selects a prebuilt button from the catalog. Keep real addresses out of client props. Cache assets by version and keep personalized pages private.

## Customize your widget

Open the [builder](https://onetapinbox.poliklot.ru/?lang=en#builder), choose a card or just the buttons, then pick one of six styles. You can also fine-tune colors and corners or edit the text. Try the result with another provider. Use **Copy HTML** from any settings tab, or open **Code & files** to review the snippet, save the configured page or get the source ZIP. The source ZIP contains the default widget files. To use your design offline, keep your generated markup and point its script to the local module.

The demo follows the browser language and system theme. To share a particular view, use `?lang=ru` or `?lang=en` and `theme=light` or `theme=dark`, for example [English in dark mode](https://onetapinbox.poliklot.ru/?lang=en&theme=dark#builder).

- **Style** includes a light and a dark palette for every preset. Edit them separately and switch back to Auto to export both. The automatic colors use CSS `light-dark()`.
- **Layout** switches between an illustrated card, a plain card and buttons only. The envelope flaps its wings on illustrated cards unless reduced motion is enabled. The provider logo appears by default. Hide it with `no-logo` or pass `logo: false` to `createInboxWidget`.
- **Text** defaults to the language of the surrounding page, then the browser. Russian and English are supported, with English as the fallback. Custom labels stay as written.
- The widget follows the system theme unless you set `theme="light"` or `theme="dark"`. The demo URL controls only the demo. In Auto mode the copied HTML omits the corresponding override.
- `heading` and `message` change the card text. Set `plain` to hide the illustration and postal stripe.
- `button-label` accepts a complete label, e.g. `Go to {provider}`. The provider name updates when the email changes. Set `app-label` for the optional app link and `fallback` for unknown domains.
- `--oti-radius` and `--oti-button-radius` are CSS lengths for the card and the buttons. The builder also exposes the four color variables listed below.
- For the JavaScript API, pass `lang: 'en'` or `lang: 'ru'` to getInbox or createInboxWidget. The latter also accepts `labels.button` with the same placeholder and still supports the `labels.open` prefix.

The directory matches exact domains. Some providers open a sign-in page or web portal first. Availability of native links depends on the provider and platform. Domain aliases include the lists published by [Fastmail](https://www.fastmail.help/hc/en-us/articles/6239365719055-What-domains-can-I-use-with-Fastmail), [mail.com](https://www.mail.com/mail/domains/) and [Tuta](https://tuta.com/support/general).

## Widget options

Add the `compact` attribute for buttons only. Set `lang="ru"` for Russian. An optional `provider-id` supplies the result of your own MX lookup. For dynamic data, use `element.setAttribute('email', recipient)` to avoid interpolating addresses into markup. Customize `--oti-accent`, `--oti-ink`, `--oti-surface` and `--oti-text` on the element.

### Address display

In **Layout → Email**, choose **Full** (default), **Masked** or **Hidden**. The domain stays intact for inbox detection. For hidden addresses and buttons only, the local part can be a placeholder.

```html
<one-tap-inbox email="a••••@gmail.com" address="masked"></one-tap-inbox>
<one-tap-inbox email="***@gmail.com" address="hidden"></one-tap-inbox>
```

These settings control the display. A full email in HTML remains readable in the DOM. To keep it off the page, call `maskEmail(recipient)` from `onetapinbox` on your server or send only `***@` followed by the domain. Leave `selectAccount` off when using placeholders with the JavaScript API.

### Logo requests

The embedded widget requests only the selected [service mark](https://github.com/Poliklot/OneTapInbox/tree/main/demo/icons) from the script host (onetapinbox.poliklot.ru in this example). The image path identifies the service but contains no address. Unknown providers and `no-logo` make no icon request. Only the demo uses the shared sheet. Marks belong to their respective owners.

To self-host, serve the contents of src/ including `icons/` and point the script at your own element.js. You can omit the demo file `logos.svg`. The main entry point remains safe to import on the server.

The public demo and installation guide use self-hosted GoatCounter for page views and actions such as copying example code. The counter receives no email addresses, code, URL queries or fragments. The widget and private previews contain no analytics. [Exclude this browser](https://onetapinbox.poliklot.ru/#analytics-off) · [Count visits again](https://onetapinbox.poliklot.ru/#analytics-on).

## Try it locally

With Node.js 22 or newer, run the following and open http://127.0.0.1:3000/.

```sh
git clone https://github.com/Poliklot/OneTapInbox.git
cd OneTapInbox
npm test
npm start
```

The demo never sends mail. Type an address to preview the button. Click the button or press Enter in the field to open webmail.

## Create buttons with JavaScript

Install [onetapinbox](https://www.npmjs.com/package/onetapinbox) with `npm install onetapinbox`. In a bundler that supports CSS imports, mount the widget after sending your email.

```html
<div id="inbox"></div>
```

```js
import { createInboxWidget } from 'onetapinbox'
import 'onetapinbox/widget.css'

const widget = createInboxWidget({
  target: document.querySelector('#inbox'),
  email: 'demo@gmail.com'
})
// If the recipient changes, call widget.updateEmail(newAddress).
// Call widget.destroy() on unmount.
```

For plain HTML, copy src/ to your site and load the CSS with a link tag and import createInboxWidget from ./src/index.js in a module script. Customize the CSS variables `--oti-accent`, `--oti-text` and `--oti-focus`. Translate the widget with `labels: { open, app, unknown }`.

### Bring your own UI

```js
import { getInbox, openInbox } from 'onetapinbox'

const options = { email: 'demo@gmail.com', sender: 'welcome@example.org' }
const inbox = getInbox(options)
if (inbox) {
  button.textContent = 'Open ' + inbox.name
  button.onclick = () => openInbox(options)
} else {
  button.hidden = true
}
```

- getInbox returns `{ id, name, webUrl, appUrl }` or null. Use openInbox from a user gesture to open webmail. A true return value means the browser was asked to open a tab.
- The optional app link depends on the platform and installed apps. Keep the web link available. Override device detection with `target` in getInbox or `device` in the widget (web, ios, android, windows, macos).
- Gmail supports optional sender search and `selectAccount: true`. The latter includes the recipient in the Gmail URL and may leave it in browser history. Both options are off by default. Search and account selection are hints, with no guarantee of finding a particular message.
- Unknown addresses get a neutral hint. No mailto fallback, mailbox access or delivery checks. Input handling targets common ASCII domains, not full email validation.

## Corporate domains

The optional Node.js helper uses DNS MX records. Keep DNS on your own backend. The domain is visible to the DNS resolver. Gateways can obscure the actual mailbox provider.

```js
import { lookupProvider } from 'onetapinbox/mx'
const providerId = await lookupProvider('example.org')
```

Pass providerId to getInbox or createInboxWidget alongside the address. Only known IDs can select a destination. The demo server also offers `GET /v1/provider?domain=example.org` returning `{"providerId":null}` when unknown. Invalid domains return 400 and DNS failures return 502. Do not send full addresses. Keep this endpoint internal or limit traffic at your proxy.

```sh
docker build -t onetapinbox .
docker run --rm -p 127.0.0.1:3000:3000 onetapinbox
```

## Contribute

The site is prerendered for onetapinbox.poliklot.ru. GitHub Pages keeps old links and embeds working. Edit the templates and messages under `demo/` and `install/`, then run `npm run guide` and commit both generated HTML pages. Run the same command after changing the default widget, artwork or provider list. `npm test` checks that the output is current.

Add public aliases and inbox links in [providers.js](https://github.com/Poliklot/OneTapInbox/blob/main/src/providers.js), a local [service logo](https://github.com/Poliklot/OneTapInbox/tree/main/demo/icons) with its source, regenerate the sheet with `npm run icons`, then add MX rules in [mx.js](https://github.com/Poliklot/OneTapInbox/blob/main/src/mx.js) and regression tests in test/. Run npm test. For app links please include the OS and mail app version you tested. Never include real mailbox data or keys.

The [2025 prototype](https://github.com/Poliklot/OneTapInbox/tree/prototype-2025) includes the old NestJS service, admin UI, dashboard and catalog experiment for historical reference. Its API differs from this release. Do not deploy the prototype.

[ISC license](LICENSE). Product names and trademarks belong to their owners.
