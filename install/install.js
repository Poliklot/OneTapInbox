import "../src/element.js?v=stable1";
import { count, setupSite, siteText } from "../demo/site.js?v=domain1";

const messages = {
  en: { ...siteText.en, title: "Install OneTapInbox", stacks: "On this page" },
  ru: {
    ...siteText.ru,
    title: "Установка виджета",
    stacks: "На этой странице",
  },
};
const $ = (s) => document.querySelector(s);
const preview = $("one-tap-inbox");
const sections = [...document.querySelectorAll("article section")];
const links = [...document.querySelectorAll("#stacks a")];
function highlight() {
  const atEnd =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd
    ? sections.length - 1
    : sections.findLastIndex(
        (section) => section.getBoundingClientRect().top <= 100,
      );
  links.forEach((link, i) => {
    if (i === Math.max(0, current))
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
setupSite(messages, (lang, theme) => {
  const t = messages[lang];
  $(".note").textContent = "";
  preview.lang = lang;
  preview.setAttribute("theme", theme);
  document.title = t.title + (lang === "ru" ? " · OneTapInbox" : "");
  $("#stacks").setAttribute("aria-label", t.stacks);
  $("#docs").href =
    "https://github.com/Poliklot/OneTapInbox" +
    (lang === "ru" ? "/blob/main/README.ru.md" : "#readme");
  highlight();
});
window.addEventListener("scroll", highlight, { passive: true });
let timer;
for (const button of document.querySelectorAll(".codebox button")) {
  button.onclick = async () => {
    const code = button.closest(".codebox").querySelector("pre code");
    const text = messages[document.documentElement.lang];
    try {
      await navigator.clipboard.writeText(code.textContent);
      count("copy/" + button.closest("section").id);
      $(".note").textContent = text.copied;
    } catch {
      window.getSelection().selectAllChildren(code);
      $(".note").textContent = text.manual;
    }
    clearTimeout(timer);
    timer = setTimeout(() => ($(".note").textContent = ""), 2300);
  };
}
