// Photographs one part of the map for the main page's Timeline tile: the oekaki family (PaintBBS, 2draw.net, Kleki, and Lascaux), from the narrow drawing, where it is densest.
//   node wiki/mapshot.mjs <address of the encyclopedia, served locally> <folder that has playwright-core>
// Run it again when that part of the map changes, and commit the four pictures in wiki/part/. Needs cwebp.
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const [url, mods] = process.argv.slice(2), { chromium } = createRequire(path.resolve(mods) + "/")("playwright-core"), out = path.join(import.meta.dirname, "part"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "part-"));
const b = await chromium.launch({ channel: "chrome", headless: true }); fs.mkdirSync(out, { recursive: true });
for (const colorScheme of ["light", "dark"]) {
  const p = await (await b.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2, colorScheme })).newPage(); await p.goto(new URL("timeline", url).href); await p.waitForSelector("#mapw[data-ready=type]"); await p.selectOption("#gsel", "family"); await p.waitForSelector("#mapw[data-ready=family]");
  await p.waitForFunction(() => document.querySelectorAll("#mapv svg image").length > 50, null, { timeout: 8000 });
  // A copy of the drawing by itself, at its own size: the map would redraw the original.
  await p.evaluate(() => { const s = document.querySelector("#mapv svg.map:not(.rule)").cloneNode(true), [, , W, H] = s.getAttribute("viewBox").split(" "); s.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;max-width:none;background:var(--panel)`; document.body.append(s); for (const e of [...document.body.children]) if (e !== s) e.remove(); scrollTo(0, 0); }); await p.setViewportSize({ width: 800, height: 1300 });
  await p.waitForFunction(() => document.fonts.status === "loaded" && [...document.querySelectorAll("svg image")].length > 50); await p.waitForTimeout(400);
  const at = (id) => p.locator(`a.nd2[data-n="${id}"]`).first().boundingBox(), kl = await at("kleki");
  for (const [k, clip] of [["wide", { x: kl.x - 246, y: kl.y - 80, width: 582, height: 294 }], ["slim", { x: kl.x - 238, y: kl.y - 33, width: 368, height: 168 }]]) { const f = path.join(tmp, `${k}-${colorScheme}.png`); await p.screenshot({ path: f, clip }); execFileSync("cwebp", ["-quiet", "-q", "86", f, "-o", path.join(out, `${k}-${colorScheme}.webp`)]); }
}
await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
