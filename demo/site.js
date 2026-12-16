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
export function setupSite(messages, update) {
  $("nav").insertAdjacentHTML(
    "beforeend",
    `        <button
          type="button"
          id="theme"
          popovertarget="themes"
          aria-label="Theme"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" data-mode="light">
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"
            />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden="true" data-mode="dark">
            <path d="M21 14A9 9 0 1110 3a8 8 0 0011 11Z" />
            <path d="M17 2v6m-3-3h6m1 4v2m-1-1h2" />
          </svg>
          <span data-t="theme">Theme</span>
          <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        <div popover id="themes">
          <button type="button" data-mode="auto" data-t="system">System</button>
          <button type="button" data-mode="light" data-t="light">Light</button>
          <button type="button" data-mode="dark" data-t="dark">Dark</button>
        </div>
        <button id="language" type="button" lang="ru">RU</button>
`,
  );
  $(".sky").innerHTML =
    `      <svg viewBox="0 0 1600 540" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cloud" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="white" />
            <stop offset="1" stop-color="#f6fcff" />
          </linearGradient>
        </defs>
        <path
          class="far"
          d="M-50 38Q60-38 132 58Q222 46 248 140Q318 90 382 165Q480 125 518 232Q600 210 642 291Q733 237 814 311Q891 208 966 244Q1050 157 1137 200Q1201 99 1290 148Q1308 71 1402 89Q1460-14 1546 47Q1580 7 1650 8V550H-50Z"
        />
        <path
          class="middle"
          d="M-50 69Q87 12 118 103Q214 87 243 192Q310 169 360 236Q434 198 476 294Q554 253 607 334Q703 308 757 404Q872 317 942 361Q1011 262 1095 289Q1133 232 1221 251Q1285 182 1362 198C1372 129 1435 76 1503 102Q1535 21 1650 23V550H-50Z"
        />
        <path
          class="low"
          d="M-50 145C38 136 89 165 106 198C176 174 258 229 263 290C351 245 449 290 461 356C538 309 609 343 624 385Q717 342 769 425Q857 362 953 403C994 333 1086 315 1154 350Q1199 268 1300 281C1329 206 1387 199 1431 209C1462 135 1534 112 1650 130V550H-50Z"
        />
        <path
          class="near"
          d="M-50 270Q45 173 151 280Q235 241 300 346Q375 328 418 401Q540 351 599 447Q675 393 766 478Q832 413 929 457Q974 378 1099 415Q1182 321 1296 373Q1330 280 1423 302Q1515 197 1650 249V550H-50Z"
        />
      </svg>
`;
  for (const el of document.querySelectorAll(".brand, .mini.art"))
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
  function applyPreferences() {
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
    for (const el of document.querySelectorAll("[data-t]"))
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
  window.addEventListener("popstate", applyPreferences);
  window.addEventListener("languagechange", applyPreferences);
  systemTheme.addEventListener("change", applyPreferences);
  applyPreferences();
}
