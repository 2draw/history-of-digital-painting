// Shows the encyclopedia at http://localhost:8080. Pictures this repo leaves out (see PICTURES.md) come from the live site, and so does
// the timeline's drawing when it wasn't made here.
//   node build.js && node wiki/build.mjs dist && node serve.js
//   node serve.js first      shows the site's first version instead, which needs only build.js
const http = require("http"), fs = require("fs"), path = require("path"), port = process.env.PORT || 8080, LIVE = "https://history-of-digital.2draw.net";
const types = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain; charset=utf-8", ".wasm": "application/wasm", ".webp": "image/webp", ".png": "image/png", ".gif": "image/gif", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const roots = process.argv[2] === "first" ? [__dirname] : [path.join(__dirname, "dist"), __dirname];
if (!fs.existsSync(path.join(roots[0], "index.html"))) { console.log("Build it first: node build.js && node wiki/build.mjs dist"); process.exit(1); }
const find = (u) => { for (const r of roots) for (const f of [u === "/" ? "/index.html" : u, u + ".html"].map((x) => path.join(r, x))) if (f.startsWith(r + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return f; };
http.createServer(async (q, r) => {
  let u; try { u = decodeURIComponent(new URL(q.url, "http://x").pathname); } catch { return r.writeHead(400).end(); }
  const f = !u.includes("/.") && find(u); if (f) { r.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); return fs.createReadStream(f).pipe(r); }
  if (/^\/(icons|screens|shots|thumbs|social|cards)\/[\w./-]+$|^\/icon-\d+\.png$|^\/wiki\/([\w-]+\.(webp|png|gif)|(part|map)\/[\w.-]+)$/.test(u) && !u.includes("..")) try {
    const a = await fetch(LIVE + u); if (a.ok) return r.writeHead(200, { "Content-Type": a.headers.get("content-type"), "Cache-Control": "max-age=3600" }).end(Buffer.from(await a.arrayBuffer()));
  } catch { /* offline: the page works without it */ }
  r.writeHead(404).end("Not found");
}).listen(port, "127.0.0.1", () => console.log("http://localhost:" + port));
