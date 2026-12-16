// The fragment stays in the browser. Authenticate the entire preview before
// rendering any markup or making the attached file available for download.
async function openPreview(fragment) {
  if (!/^[\w-]{43}$/.test(fragment)) return;
  const bytes = Uint8Array.from(
    atob(fragment.replaceAll("-", "+").replaceAll("_", "/") + "="),
    (c) => c.charCodeAt(0),
  );
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "decrypt",
  ]);
  const response = await fetch("./preview.bin");
  if (!response.ok) throw new Error("Missing preview");
  const data = new Uint8Array(await response.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(0, 12) },
    key,
    data.subarray(12),
  );
  const { title, html, pages, php } = JSON.parse(
    new TextDecoder().decode(plain),
  );
  document.title = title;
  document.body.innerHTML = html;
  const link = document.querySelector("#download");
  link.href = URL.createObjectURL(
    new Blob([php], { type: "application/octet-stream" }),
  );
  const nav = document.querySelector("nav");
  for (const [domain, markup] of Object.entries(pages)) {
    const button = document.createElement("button");
    button.textContent =
      domain === "example.org" ? "Другой домен" : "@" + domain;
    button.onclick = () => {
      for (const item of nav.children)
        item.setAttribute("aria-pressed", String(item === button));
      document.querySelector("article").innerHTML = markup;
    };
    nav.append(button);
  }
  nav.firstChild.click();
}
window.addEventListener("hashchange", () => location.reload());
openPreview(location.hash.slice(1)).catch(() => {
  document.getElementById("status").textContent =
    "Не удалось открыть пример. Проверьте, что ссылка скопирована целиком, и обновите страницу.";
});
