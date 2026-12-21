// Inlined before the first stylesheet so parsing starts with the right language and palette.
{
  const root = document.documentElement;
  const url = new URL(location.href);
  // Legacy Pages links can include a language, a stack or a builder anchor.
  if (url.hostname === "poliklot.github.io") {
    const target = document.querySelector('link[rel="canonical"]').href;
    location.replace(target + url.search + url.hash);
  }
  const lang = url.searchParams.get("lang");
  root.lang = ["en", "ru"].includes(lang)
    ? lang
    : /^ru(-|$)/i.test(navigator.language)
      ? "ru"
      : "en";
  const mode = url.searchParams.get("theme");
  root.dataset.theme = ["light", "dark"].includes(mode)
    ? mode
    : matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  document.querySelector('meta[name="theme-color"]').content =
    root.dataset.theme === "dark" ? "#101b36" : "#dceeff";
  if (url.pathname.endsWith("/install/") && url.searchParams.has("stack")) {
    if (!url.hash) url.hash = url.searchParams.get("stack");
    url.searchParams.delete("stack");
    history.replaceState(null, "", url);
  }
}
