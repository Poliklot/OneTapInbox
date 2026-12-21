import { post } from "../src/post.js";
const $ = (selector) => document.querySelector(selector);
export const siteText = {
  en: {
    author: "by Igor Mayorov",
    theme: "Theme",
    system: "System",
    dark: "Dark",
    light: "Light",
    copied: "Copied!",
    manual: "Copy the selected text",
  },
  ru: {
    author: "Игорь Майоров",
    theme: "Тема",
    system: "Системная",
    dark: "Тёмная",
    light: "Светлая",
    copied: "Скопировано!",
    manual: "Скопируйте выделенный текст",
  },
};
// Blocking the counter must never block the builder or installation guide.
let visits;
export function count(action) {
  visits?.then((send) => send?.(action));
}

export function setupSite(messages, update) {
  const { hash } = location;
  visits = import("./visits.js")
    .then(({ startVisits }) => startVisits(hash))
    .catch(() => null);
  for (const el of document.querySelectorAll(".mini.art"))
    el.insertAdjacentHTML("afterbegin", post);
  const sky = $(".sky");
  function moveClouds() {
    const offset = Math.min(140, Math.max(0, window.scrollY) * 0.5);
    sky.style.setProperty("--drift", offset + "px");
  }
  window.addEventListener("scroll", moveClouds, { passive: true });
  moveClouds();

  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  let language;
  let lastSearch;
  function applyPreferences() {
    lastSearch = location.search;
    const params = new URLSearchParams(location.search);
    const lang = params.get("lang");
    language =
      lang === "ru" || lang === "en"
        ? lang
        : /^ru(-|$)/i.test(navigator.language)
          ? "ru"
          : "en";
    const theme = params.get("theme");
    const mode = theme === "light" || theme === "dark" ? theme : "auto";
    const resolved =
      mode === "auto" ? (systemTheme.matches ? "dark" : "light") : mode;
    document.documentElement.dataset.theme = resolved;
    $('meta[name="theme-color"]').content =
      resolved === "dark" ? "#101b36" : "#dceeff";
    document.documentElement.lang = language;
    const text = messages[language];
    for (const icon of document.querySelectorAll("#theme [data-mode]"))
      icon.toggleAttribute("hidden", icon.dataset.mode !== resolved);
    for (const button of document.querySelectorAll("#themes button"))
      button.setAttribute("aria-pressed", button.dataset.mode === mode);

    const title = text.theme + " · " + text[mode === "auto" ? "system" : mode];
    $("#theme").setAttribute("aria-label", title);
    $("#theme").title = title;
    $(".by").href =
      language === "ru" ? "https://poliklot.ru/" : "https://poliklot.ru/en/";
    $(".by").hreflang = language;
    const toggle = $("#language");
    toggle.lang = language === "ru" ? "en" : "ru";
    toggle.textContent = toggle.lang.toUpperCase();
    toggle.setAttribute(
      "aria-label",
      language === "ru" ? "Switch to English" : "Переключить на русский",
    );
    for (const el of document.querySelectorAll("dialog [data-t]"))
      el.textContent = text[el.dataset.t];

    for (const link of document.querySelectorAll("a[data-site]")) {
      const url = new URL(link.href);
      url.searchParams.set("lang", language);
      if (mode === "auto") url.searchParams.delete("theme");
      else url.searchParams.set("theme", mode);
      link.href = url;
    }
    update(language, resolved);
  }
  function setPreference(key, value) {
    const url = new URL(location.href);
    if (value === "auto") url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.pushState(null, "", url);
    applyPreferences();
  }
  $("#language").onclick = () =>
    setPreference("lang", language === "en" ? "ru" : "en");
  for (const button of document.querySelectorAll("#themes button"))
    button.onclick = () => {
      $("#themes").hidePopover();
      setPreference("theme", button.dataset.mode);
    };
  window.addEventListener("popstate", () => {
    if (location.search !== lastSearch) applyPreferences();
  });
  window.addEventListener("languagechange", applyPreferences);
  systemTheme.addEventListener("change", applyPreferences);
  applyPreferences();
}
