// check.js in the shared browser: no script error, no empty section, every picture there, and every typed year, name, and count as the records say.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; const { run } = createRequire(import.meta.url)("../check.js");
/** Opens a page made by check.js in a browser context, with its pictures from `dir`, and returns what it found. */
export const look = async (context, dir, html) => { const p = await context.newPage(); try {
  await p.route("http://check.test/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname); if (u === "/check.html") return r.fulfill({ contentType: "text/html; charset=utf-8", body: html }); const f = path.join(dir, u); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
  await p.goto("http://check.test/check.html#paintbbs", { waitUntil: "domcontentloaded" }); return JSON.parse(await p.waitForSelector("#verdict", { state: "attached" }).then((e) => e.evaluate((x) => decodeURIComponent(escape(atob(x.textContent)))))); } finally { await p.close(); } };
/** A server for LOOK (see check.js). */
export const lend = (context, dir) => new Promise((r) => { const s = http.createServer(async (q, a) => { let b = ""; q.setEncoding("utf8"); for await (const x of q) b += x; try { a.end(JSON.stringify(await look(context, dir, b))); } catch { a.end("null"); } }).listen(0, "127.0.0.1", () => r({ url: `http://127.0.0.1:${s.address().port}/`, close: () => { s.close(); s.closeAllConnections(); } })); });
const size = { viewport: { width: 1280, height: 900 } };
export default [{ name: "check", async run(t) { t.reads("check.js", "preview.html", "index.html", "data.json", "events.json", "thumbs", "icons", "screens", "shots");
  const c = await t.context(size), bad = await run((html) => look(c, t.root, html(150))); t.ok("the page", !bad.length, bad); } }];
