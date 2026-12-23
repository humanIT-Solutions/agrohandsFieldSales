/**
 * Static server for the built Field Sales web app (the `www/` folder from `npm run build:web`).
 * Dependency-free — Node built-ins only — so it runs under PM2 next to farmerApp with no install.
 * The app uses hash routing, so any unknown path falls back to index.html.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "www");
const PORT = process.env.PORT || 3044;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".woff": "font/woff",
  ".ttf": "font/ttf", ".txt": "text/plain", ".map": "application/json",
};

const sendIndex = (res) => {
  fs.readFile(path.join(ROOT, "index.html"), (err, html) => {
    if (err) { res.writeHead(500).end("App not built — run: npm run build:web"); return; }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }).end(html);
  });
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const file = path.join(ROOT, path.normalize(urlPath));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end("Forbidden"); return; }
  fs.stat(file, (err, stat) => {
    if (err || stat.isDirectory()) { sendIndex(res); return; }
    fs.readFile(file, (readErr, buf) => {
      if (readErr) { sendIndex(res); return; }
      const ext = path.extname(file).toLowerCase();
      const headers = { "Content-Type": TYPES[ext] || "application/octet-stream" };
      headers["Cache-Control"] = urlPath.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache";
      res.writeHead(200, headers).end(buf);
    });
  });
}).listen(PORT, () => console.log(`Agro Hands Field Sales serving ./www on :${PORT}`));
