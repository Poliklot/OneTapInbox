import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { lookupProvider } from "./src/mx.js";
import { validDomain } from "./src/index.js";
import { iconFile } from "./demo/icons.js";
import { providers } from "./src/providers.js";

const assets = new Map([
  ["/", "text/html"],
  ["/src/post.svg", "image/svg+xml"],
  ["/src/element.js", "text/javascript"],
  ["/demo/author.png", "image/png"],
  ["/demo/fonts/manrope-cyrillic-wght-normal.woff2", "font/woff2"],
  ["/demo/fonts/manrope-latin-wght-normal.woff2", "font/woff2"],
  ["/demo/mark.svg", "image/svg+xml"],
  ["/demo/demo.js", "text/javascript"],
  ["/demo/builder.js", "text/javascript"],
  ["/demo/style.css", "text/css"],
  ["/demo/icons.js", "text/javascript"],
  ...providers.map(({ id }) => {
    const file = iconFile(id);
    return [
      "/demo/icons/" + file,
      file.endsWith(".svg") ? "image/svg+xml" : "image/png",
    ];
  }),
  ["/src/index.js", "text/javascript"],
  ["/src/providers.js", "text/javascript"],
  ["/src/widget.css", "text/css"],
]);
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
  if (!assets.has(pathname)) return error(404, "Not found");
  try {
    const file = await readFile(
      new URL(
        pathname === "/" ? "./index.html" : "." + pathname,
        import.meta.url,
      ),
    );
    res
      .writeHead(200, {
        "Content-Type": assets.get(pathname) + "; charset=utf-8",
      })
      .end(file);
  } catch {
    error(500, "Asset unavailable");
  }
}).listen(port, host, () =>
  console.log("OneTapInbox • http://" + host + ":" + port),
);
