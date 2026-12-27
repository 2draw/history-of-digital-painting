// The timeline is a page of its own that fills the window: the map, the same filters as the list of apps, and its key.
import { P } from "../lib/catalog.mjs";
import { az, tagGroups, tagged } from "./all.mjs";
import { events, save, shotOf, slug, tools } from "../lib/base.mjs";
import { shell } from "../lib/layout.mjs";
import { timeline } from "../timeline/timeline.mjs";
export const LINE = timeline(
  tools,
  events,
  (t) => tagged.get(az.find((p) => p.t === t).k).map(slug),
  (t) => ({ icon: t.icon?.file, shot: shotOf(t)?.file }),
);
export const writeTimeline = () => {
  save(
    "timeline",
    shell(
      P.get("timeline"),
      `<main id="main"><section id="mapw" aria-labelledby="mth"><div class="mt"><h1 id="mth">Timeline</h1><select id="gsel" aria-label="Group by"><option value="type">Type</option><option value="family">Family</option><option value="org">Maker</option><option value="decade">Decade</option></select><div class="seg by4" role="group" aria-label="Group by">${[
        ["type", "Type"],
        ["family", "Family"],
        ["org", "Company"],
        ["decade", "Decade"],
      ]
        .map(([k, l]) => `<button type="button" data-group="${k}" aria-pressed="${k === "type"}">${l}</button>`)
        .join(
          "",
        )}</div><div class="seg zm" role="group" aria-label="Zoom"><button type="button" id="zout" aria-label="Zoom out">−</button><span id="zpc" role="status">100%</span><button type="button" id="zin" aria-label="Zoom in">+</button><button type="button" id="zfit">Fit</button></div>
<details class="mk go"><summary>Sections</summary><nav class="lg" aria-label="Sections of the map"><ol></ol></nav></details>
<details class="mk mf"><summary>Filter</summary><div class="lg"><p class="fs"><span id="fsay" role="status"></span><button type="button" id="fclr" hidden>Clear</button></p>${tagGroups}</div></details>
<details class="mk ky"><summary>Key</summary><div class="lg"><p class="ms">Drag or scroll to move, pinch or hold Ctrl and scroll to zoom, click an app to read about it.</p><p class="fg">Slide to move, pinch to zoom, tap an app.</p>${LINE.key}</div></details></div>
<div id="mapv" tabindex="0" role="region" aria-label="Map of ${tools.length} apps and art websites by year"><p>Loading the map…</p><noscript><p>The map needs JavaScript. <a href="/wiki/all">The list</a> has every app.</p></noscript></div></section></main>`,
    ),
  );
};
