// Puts the timeline map in the encyclopedia's folder. The drawings are made by draw.mjs, only when the main page or its data has changed.
//   node preview.js && node wiki/map.mjs <site folder>/wiki
import fs from "node:fs"; import path from "node:path"; import { draw, mapDir } from "../draw.mjs"; import { closeAll, ready } from "../browser.mjs";
if (!ready && fs.existsSync(path.join(import.meta.dirname, "../pictures.txt"))) { console.log("The timeline comes from the live site. To draw it from your own changes: npm install --no-save playwright-core"); const to = path.join(path.resolve(process.argv[2]), "map"); fs.mkdirSync(to, { recursive: true });
  fs.writeFileSync(path.join(to, "legend.html"), await fetch("https://history-of-digital.2draw.net/wiki/map/legend.html").then((r) => (r.ok ? r.text() : ""), () => "")); process.exit(0); }
const out = path.join(path.resolve(process.argv[2]), "map"); if (await draw()) console.log("map drawn again"); await closeAll();
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(mapDir)) fs.copyFileSync(path.join(mapDir, f), path.join(out, f));
