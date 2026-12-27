// What only a browser can make, drawn from preview.html and kept in .draw-cache/ until that page or this file changes:
//   popups.json   every tool's popup as the page draws it; pages.js turns them into pages
//   map/          the timeline map for the encyclopedia's front page, once for each grouping and width, so that page needs no data and
//                 no drawing code; wiki/map.mjs puts them in the site
//   node preview.js && node draw.mjs      browser.mjs says which browser it uses
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { warmPage, closeAll } from "./browser.mjs";
const dir = import.meta.dirname, cache = path.join(dir, ".draw-cache"), GROUPS = ["type", "family", "org", "decade"], WIDTHS = { wide: 1280, slim: 760 }, sha = (...l) => l.reduce((h, x) => h.update(x), createHash("sha256")).digest("hex");
export const popupFile = path.join(cache, "popups.json"), mapDir = path.join(cache, "map");

// ---- these run in the page ----
const mapNow = () => { const s = document.getElementById("map").cloneNode(true), NS = "http://www.w3.org/2000/svg"; s.removeAttribute("id"); s.removeAttribute("style"); s.setAttribute("class", "map"); s.querySelectorAll("[transform]").forEach((x) => x.removeAttribute("transform"));
        s.querySelectorAll("image").forEach((x) => { const h = x.getAttribute("href") || x.dataset.src; x.setAttribute("href", "/" + h.replace(/^\/+/, "")); x.removeAttribute("data-src"); });
        // every tool is a plain link to its article
        s.querySelectorAll(".nd2[data-tool], .nb[data-tool]").forEach((g) => { const a = document.createElementNS(NS, "a"); a.setAttribute("href", "/wiki/" + g.dataset.tool); a.setAttribute("class", g.getAttribute("class")); a.setAttribute("data-n", g.dataset.n); if (g.matches(".nb")) { a.setAttribute("tabindex", "-1"); a.setAttribute("aria-hidden", "true"); } else a.setAttribute("aria-label", g.getAttribute("aria-label")); a.append(...g.childNodes); g.replaceWith(a); });
        return [s.outerHTML, document.getElementById("maplg").innerHTML.replace(/<span class="mo2">.*?<\/span>/, ""), s.querySelectorAll("a.nd2").length];
};
const popupsNow = (ids) => {
  const $ = (i) => document.getElementById(i), ev = [$("ev").innerHTML, $("ev2").innerHTML], o = {}, e = [];
  // The words are the same whether or not they are laid out, and not laying them out is twice as fast.
  document.head.append(Object.assign(document.createElement("style"), { textContent: "body>section,body>header,body>footer,#dtb{display:none!important}" }));
  for (const id of ids) try { openTool(id); if ($("dt").dataset.id !== id) throw Error("did not open"); o[id] = { years: $("dty").textContent, icon: $("dti").innerHTML, name: $("dtn").innerHTML, sum: $("dts").innerHTML, body: $("dtb").innerHTML }; } catch (x) { e.push(id + ": " + x.message); }
  return { o, e, ev };
};

/** Draws both again if anything they are made from has changed. Returns whether it did. */
export async function draw() {
  const file = path.join(dir, "preview.html"), html = fs.readFileSync(file), want = sha(html, fs.readFileSync(import.meta.filename)), keyFile = path.join(cache, "key");
  if (fs.existsSync(keyFile) && fs.readFileSync(keyFile, "utf8") === want) return false;
  const maps = {}, ids = JSON.parse(fs.readFileSync(path.join(dir, "data.json"), "utf8")).tools.map((t) => t.id); let popups;
  await Promise.all(Object.entries(WIDTHS).map(async ([size, width]) => {
    const p = await warmPage(width), errs = [], err = (e) => errs.push(e.message); p.on("pageerror", err);
    try {
      // Only the markup is wanted, never the painted picture: what the page puts off until the next frame runs at once instead, and nothing waits for one.
      if (!p.quick) { p.quick = true; await p.addInitScript(() => { window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0); }); }
      const settled = () => p.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(() => setTimeout(() => setTimeout(r, 0), 0), 0))));
      await p.goto("about:blank"); await p.goto("file://" + file, { waitUntil: "domcontentloaded" }); await p.waitForSelector("#map .nd2", { state: "attached" }); await settled();
      for (const g of GROUPS) {
        await p.evaluate((g) => document.querySelector(`[data-group="${g}"]`).click(), g); await settled(); const [svg, legend, n] = await p.evaluate(mapNow);
        if (n < 100) throw new Error(`only ${n} tools on the ${g} map`); maps[`${g}-${size}.html`] = svg.replace(/(\d+\.\d)\d{2,}/g, "$1"); maps["legend.html"] = legend;
      }
      if (size === "wide") popups = await p.evaluate(popupsNow, ids);
      if (errs.length) throw new Error("the page failed: " + errs[0]);
    } finally { p.off("pageerror", err); }
  }));
  fs.rmSync(cache, { recursive: true, force: true }); fs.mkdirSync(mapDir, { recursive: true }); for (const f in maps) fs.writeFileSync(path.join(mapDir, f), maps[f]);
  fs.writeFileSync(popupFile, JSON.stringify({ key: sha(html), ...popups })); fs.writeFileSync(keyFile, want); return true;
}
if (process.argv[1] === import.meta.filename) { console.log((await draw()) ? "map and popups drawn again" : "map and popups are up to date"); await closeAll(); }
