import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { lookupProvider } from "./src/mx.js";
import { providers } from "./src/providers.js";
import { logoFile } from "./src/logo-url.js";
import { validDomain } from "./src/index.js";

const assets = new Map([
  ["/", "text/html"],
  ["/install/", "text/html"],
  ["/docs/inboxes.json", "application/json"],
  ...["npm", "pypi", "packagist", "go"].map(name => [`/docs/packages/${name}.svg`, "image/svg+xml"]),
  ["/install/install.css", "text/css"],
  ["/install/install.js", "text/javascript"],
  ["/demo/messages.js", "text/javascript"],
  ["/demo/samples.js", "text/javascript"],
  ["/demo/visits.js", "text/javascript"],
  ["/demo/site.js", "text/javascript"],
  ["/src/post.js", "text/javascript"],
  ["/src/element.js", "text/javascript"],
  ["/demo/onetapinbox-social-v1.jpg", "image/jpeg"],
  ["/demo/onetapinbox-preview-v1.mp4", "video/mp4"],
  ["/demo/onetapinbox-preview-v2.mp4", "video/mp4"],
  ["/demo/onetapinbox-preview-v3.mp4", "video/mp4"],
  ["/demo/author.png", "image/png"],
  ["/demo/fonts/manrope-cyrillic-wght-normal.woff2", "font/woff2"],
  ["/demo/fonts/manrope-latin-wght-normal.woff2", "font/woff2"],
  ["/demo/mark.svg", "image/svg+xml"],
  ["/demo/demo.js", "text/javascript"],
  ["/demo/builder.js", "text/javascript"],
  ["/demo/fonts.css", "text/css"],
  ["/demo/style.css", "text/css"],
  ["/src/logo-url.js", "text/javascript"],
  ["/demo/logo-url.js", "text/javascript"],
  ["/src/logos.js", "text/javascript"],
  ["/src/logos.svg", "image/svg+xml"],
  ["/src/index.js", "text/javascript"],
  ["/src/providers.js", "text/javascript"],
  ["/src/widget.css", "text/css"],
]);
for (const { id } of providers) {
  const file = logoFile(id);
  assets.set(
    "/src/icons/" + file,
    file.endsWith(".svg") ? "image/svg+xml" : "image/png",
  );
}
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json");
  const error = (status, message) =>
    res.writeHead(status).end(JSON.stringify({ error: message }));
  if (req.method !== "GET") return error(405, "GET only");
  if (!req.url.startsWith("/")) return error(400, "Invalid path");
  const { pathname, searchParams } = new URL("http://localhost" + req.url);
  if (pathname === "/v1/provider") {
    const domain = searchParams.get("domain");
    if (!validDomain(domain)) return error(400, "Invalid domain");
    try {
      const providerId = await lookupProvider(domain);
      res.end(JSON.stringify({ providerId }));
    } catch {
      error(502, "DNS lookup failed");
    }
    return;
  }
  if (pathname === "/src/logos.svg" || pathname.startsWith("/src/icons/"))
    res.setHeader("Cache-Control", "public, max-age=600");
  if (!assets.has(pathname)) return error(404, "Not found");
  try {
    const file = await readFile(
      new URL(
        "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
        import.meta.url,
      ),
    );
    const type = assets.get(pathname);
    res
      .writeHead(200, {
        "Content-Type": /^(image|video|font)\//.test(type) ? type : type + "; charset=utf-8",
      })
      .end(file);
  } catch {
    error(500, "Asset unavailable");
  }
}).listen(port, host, () =>
  console.log("OneTapInbox • http://" + host + ":" + port),
);
