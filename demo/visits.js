// Public site only. The widget and private previews never import this module.
// Keys and titles are fixed, including for copied examples. No form values,
// code, page URLs, provider names or query strings go to GoatCounter.
const pages = new Map([
  ["/", "Демо"],
  ["/install/", "Инструкция"],
]);
const actions = new Map([
  ["builder", "Открыли конструктор"],
  ["copy/widget", "Скопировали виджет"],
  ["copy/command", "Скопировали команду установки"],
  ["download/html", "Скачали HTML"],
  ["download/zip", "Перешли к ZIP"],
  ["github", "Перешли на GitHub"],
  ["registry/npm", "Перешли в npm"],
  ["registry/pypi", "Перешли в PyPI"],
  ["registry/packagist", "Перешли в Packagist"],
  ["registry/go", "Перешли в Go Modules"],
]);
for (const stack of [
  "html",
  "php",
  "go",
  "next",
  "npm",
  "react",
  "vue",
  "django",
  "laravel",
])
  actions.set("copy/" + stack, "Скопировали пример · " + stack);

let viewed = false;

function count(action) {
  const page = location.pathname.replace(/index\.html$/, "");
  const title = action ? actions.get(action) : pages.get(page);
  if (!title || !viewed) return;
  try {
    if (localStorage.getItem("skipgc") === "t") return;
    const params = new URLSearchParams({
      p: action ? "onetapinbox/" + action : "/onetapinbox" + page,
      t: "OneTapInbox · " + title,
      s: screen.width,
      b: navigator.webdriver ? 153 : 0,
    });
    if (action) params.set("e", "true");
    if (!action && document.referrer) {
      const source = new URL(document.referrer);
      if (
        source.origin !== location.origin &&
        /^https?:$/.test(source.protocol)
      )
        params.set("r", source.origin);
    }
    fetch("/analytics/count?" + params, {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  } catch {
    // Storage and tracking may be blocked. Never interrupt the demo.
  }
}

function preference(hash) {
  if (hash !== "#analytics-off" && hash !== "#analytics-on") return;
  const off = hash === "#analytics-off";
  const ru = document.documentElement.lang === "ru";
  try {
    if (off) localStorage.setItem("skipgc", "t");
    else localStorage.removeItem("skipgc");
  } catch {
    alert(
      ru
        ? "Не удалось сохранить настройку."
        : "Could not save your preference.",
    );
    return;
  }
  alert(
    ru
      ? off
        ? "Учёт посещений отключён в этом браузере."
        : "Учёт посещений включён в этом браузере."
      : off
        ? "Visits from this browser are excluded."
        : "Visits from this browser are counted.",
  );
}

function view() {
  if (document.visibilityState !== "visible" || viewed) return;
  viewed = true;
  document.removeEventListener("visibilitychange", view);
  count();
}

function follow(event) {
  if (!event.isTrusted || (event.type === "auxclick" && event.button !== 1))
    return;
  const link = event.target.closest("a[href]");
  if (!link) return;
  if (link.closest(".packages")) {
    const registry = link
      .querySelector("img")
      ?.src.split("/")
      .pop()
      .split(".")[0];
    count("registry/" + registry);
  } else if (link.hostname === "github.com") {
    count(link.pathname.endsWith(".zip") ? "download/zip" : "github");
  }
}

export function startVisits(hash) {
  if (
    location.origin !== "https://onetapinbox.poliklot.ru" ||
    window.top !== window ||
    !pages.has(location.pathname.replace(/index\.html$/, ""))
  )
    return;
  preference(hash);
  window.addEventListener("hashchange", () => preference(location.hash));
  document.addEventListener("visibilitychange", view);
  document.addEventListener("click", follow);
  document.addEventListener("auxclick", follow);
  view();
  return count;
}
