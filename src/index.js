import { providerLogo } from "./logos.js";
import { providers, providerName } from "./providers.js";

export function domainOf(email) {
  if (typeof email !== "string") return null;
  const match = /^[^@\s]+@([^@\s]+)$/.exec(email.trim());
  return match && validDomain(match[1]) ? match[1].toLowerCase() : null;
}

// Safe to call on the server before passing a masked value to the browser.
export function maskEmail(email) {
  const domain = domainOf(email);
  if (!domain) return "";
  const [first, second] = email.trim().split("@")[0];
  const initial = second && first !== "*" && first !== "•" ? first : "";
  return initial + "••••@" + domain;
}

export function validDomain(domain) {
  return (
    typeof domain === "string" &&
    domain.length <= 253 &&
    domain.includes(".") &&
    /^[a-z]{2,63}$/i.test(domain.slice(domain.lastIndexOf(".") + 1)) &&
    domain
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  );
}

function platform() {
  const ua = globalThis.navigator?.userAgent || "";
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod|Macintosh.*Mobile/i.test(ua)) return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh/i.test(ua)) return "macos";
  return "web";
}

export function getInbox({
  email,
  sender,
  target = platform(),
  providerId,
  selectAccount = false,
  lang = "en",
}) {
  const domain = domainOf(email);
  if (!domain) return null;
  const provider =
    providers.find((p) => p.domains.includes(domain)) ??
    providers.find((p) => p.id === providerId);
  if (!provider) return null;
  const { id, apps = {} } = provider;
  let webUrl = provider.webByDomain?.[domain] ?? provider.webUrl;
  if (id === "gmail") {
    const url = new URL(webUrl);
    url.pathname = "/mail/";
    if (selectAccount) url.searchParams.set("authuser", email.trim());
    url.hash = domainOf(sender)
      ? "search/" + encodeURIComponent("from:" + sender.trim())
      : "inbox";
    webUrl = url.href;
  }
  if (id === "outlook" && !provider.domains.includes(domain))
    webUrl = "https://outlook.office.com/mail/";
  if (id === "zoho" && domain.endsWith(".eu")) webUrl = "https://mail.zoho.eu/";
  return {
    id,
    name: providerName(provider, lang),
    webUrl,
    appUrl: Object.prototype.hasOwnProperty.call(apps, target) ? apps[target] : null,
  };
}

export function openInbox(options) {
  const inbox = getInbox(options);
  if (!inbox) return false;
  window.open(inbox.webUrl, "_blank", "noopener,noreferrer");
  return true;
}

export function widgetText(lang, address = "full") {
  return /^ru(?:-|$)/i.test(lang)
    ? {
        heading: "Проверьте почту",
        message:
          address === "hidden"
            ? "Мы отправили вам письмо."
            : "Мы отправили письмо на адрес",
        button: "Открыть {provider}",
        app: "В приложении",
        unknown: "Проверьте входящие и папку «Спам».",
      }
    : {
        heading: "Check your inbox",
        message:
          address === "hidden"
            ? "We sent you an email."
            : "We sent an email to",
        button: "Open {provider}",
        app: "Open app",
        unknown: "Check your inbox or spam folder.",
      };
}

export function createInboxWidget({
  target,
  device,
  lang = document.documentElement.lang || navigator.language,
  labels = {},
  logo = true,
  ...options
}) {
  const text = widgetText(lang);
  const button =
    labels.button ??
    (labels.open == null ? text.button : labels.open + " {provider}");

  const root = document.createElement("div");
  root.className = "oti";
  root.setAttribute("aria-live", "polite");
  target.replaceChildren(root);
  function link(href, label, id) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    if (logo && id) a.prepend(providerLogo(id));
    a.rel = "noopener noreferrer";
    if (href.startsWith("https:")) a.target = "_blank";
    root.append(a);
  }
  function updateEmail(email, providerId) {
    root.replaceChildren();
    const info = getInbox({
      ...options,
      email,
      providerId,
      target: device,
      lang,
    });
    if (!info) {
      root.textContent = labels.unknown ?? text.unknown;
      return;
    }
    link(info.webUrl, button.replaceAll("{provider}", info.name), info.id);
    if (info.appUrl) link(info.appUrl, labels.app ?? text.app);
  }
  updateEmail(options.email, options.providerId);
  return { updateEmail, destroy: () => root.remove() };
}
