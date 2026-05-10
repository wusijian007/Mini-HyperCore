const { createServer } = require("node:http");
const { createReadStream, existsSync, statSync } = require("node:fs");
const { extname, join, normalize } = require("node:path");

const root = __dirname;
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || `${host}:${port}`}`);
  const pathname = decodeURIComponent(url.pathname);

  let filePath;
  if (pathname === "/" || pathname === "/index.html") {
    filePath = join(root, ".next", "server", "app", "index.html");
  } else if (pathname.startsWith("/_next/static/")) {
    filePath = join(root, ".next", "static", pathname.replace("/_next/static/", ""));
  } else {
    filePath = join(root, ".next", "server", "app", "index.html");
  }

  const normalized = normalize(filePath);
  if (!normalized.startsWith(root) || !existsSync(normalized) || !statSync(normalized).isFile()) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": mime[extname(normalized)] || "application/octet-stream",
    "cache-control": pathname.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-store"
  });
  createReadStream(normalized).pipe(response);
});

server.listen(port, host, () => {
  console.log(`Mini HyperCore web preview listening at http://${host}:${port}`);
});
