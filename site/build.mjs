// Builds the whole site, an encyclopedia: an article for every app, feature, and category, a few longer ones, and a front page.
//   node site/build.mjs [<folder>]      dist/ when no folder is named
// Everything comes from apps/, articles/, and data/. A mistake in a record, or a footnote, link, or picture that isn't there, stops the build.
import fs from "node:fs";
import { C } from "./lib/card-specs.mjs";
import { I } from "./lib/pictures.mjs";
import { LONG, P, cats } from "./lib/catalog.mjs";
import { W, bad, features, out, tools } from "./lib/base.mjs";
import { check, load } from "./lib/records.mjs";
import { cited, writeFront } from "./pages/front.mjs";
import { closeAll } from "../scripts/browser.mjs";
import { writeAbout } from "./pages/about.mjs";
import { writeAll } from "./pages/all.mjs";
import { writeFiles } from "./lib/files.mjs";
import { writeImages } from "./pages/images.mjs";
import { writeTimeline } from "./pages/timeline.mjs";
import { writeWritten } from "./pages/written.mjs";
const wrong = check(load());
if (wrong.bad.length) {
  console.log("PROBLEMS\n" + wrong.bad.join("\n"));
  process.exit(1);
}
fs.rmSync(W, { recursive: true, force: true });
fs.mkdirSync(W, { recursive: true });
writeWritten();
writeAbout();
writeTimeline();
writeAll();
writeFront();
writeImages();
const size = writeFiles(),
  cards = await C.make(out);
bad.push(...cards.wrong);
if (cards.drawn) console.log(`${cards.drawn} of ${cards.all} cards drawn`);
await closeAll();
if (bad.length) {
  console.log("PROBLEMS\n" + [...new Set(bad)].join("\n"));
  process.exit(1);
}
console.log(wrong.said);
console.log(
  `${I.size} pictures with pages; ${P.size} pages: ${tools.length} tools, ${features.length} features, ${cats.size} categories, ${LONG.length} longer articles; ${cited} sources; ${[...P.values()].reduce((n, p) => n + p.links.size, 0)} links between articles; ${Math.round(size.text / 1024)} KB of text to search`,
);
