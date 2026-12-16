import { providers } from "./providers.js";

export function domainOf(email) {
  if (typeof email !== "string") return null;
  const match = /^[^@\s]+@([^@\s]+)$/.exec(email.trim());
  return match && validDomain(match[1]) ? match[1].toLowerCase() : null;
}

export function validDomain(domain) {
  return (
    typeof domain === "string" &&
    domain.length <= 253 &&
    domain.includes(".") &&
    /^[a-z]{2,63}$/i.test(domain.split(".").at(-1)) &&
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
}) {
  const domain = domainOf(email);
  if (!domain) return null;
  const provider =
    providers.find((p) => p.domains.includes(domain)) ??
    providers.find((p) => p.id === providerId);
  if (!provider) return null;
  const { id, name, apps } = provider;
  let webUrl = provider.webUrl;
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
    name,
    webUrl,
    appUrl: Object.hasOwn(apps, target) ? apps[target] : null,
  };
}

export function openInbox(options) {
  const inbox = getInbox(options);
  if (!inbox) return false;
  window.open(inbox.webUrl, "_blank", "noopener,noreferrer");
  return true;
}

export function createInboxWidget({ target, device, labels = {}, ...options }) {
  const root = document.createElement("div");
  root.className = "oti";
  root.setAttribute("aria-live", "polite");
  target.replaceChildren(root);
  function link(href, label) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    a.rel = "noopener noreferrer";
    if (href.startsWith("https:")) a.target = "_blank";
    root.append(a);
  }
  function updateEmail(email, providerId) {
    root.replaceChildren();
    const info = getInbox({ ...options, email, providerId, target: device });
    if (!info) {
      root.textContent = labels.unknown ?? "Check your inbox or spam folder.";
      return;
    }
    link(info.webUrl, (labels.open ?? "Open") + " " + info.name);
    if (info.appUrl) link(info.appUrl, labels.app ?? "Open app");
  }
  updateEmail(options.email, options.providerId);
  return { updateEmail, destroy: () => root.remove() };
}
