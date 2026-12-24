// Shows the page at http://localhost:8080. Pictures this repo leaves out (see PICTURES.md) come from the live site.
//   node build.js && node serve.js
const http = require("http"), fs = require("fs"), path = require("path"), port = process.env.PORT || 8080, LIVE = "https://history-of-digital.2draw.net/";
const types = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
http.createServer((q, r) => {
  let u; try { u = decodeURIComponent(new URL(q.url, "http://x").pathname); } catch { r.writeHead(400).end(); return; }
  const f = path.join(__dirname, u === "/" ? "index.html" : u), ok = f.startsWith(__dirname + path.sep) && !u.includes("/.") && fs.existsSync(f) && fs.statSync(f).isFile();
  if (ok) { r.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); return; }
  if (/^\/(icons|screens|shots|thumbs|social|tools)\/[\w./-]*$/.test(u) && !u.includes("..")) r.writeHead(302, { Location: LIVE + u.slice(1) }).end(); else r.writeHead(404).end("Not found");
}).listen(port, "127.0.0.1", () => console.log("http://localhost:" + port));
