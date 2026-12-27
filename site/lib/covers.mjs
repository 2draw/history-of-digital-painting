// What stands for an article on the front page and at its top, and how long it takes to read.
import { DRAW } from "./diagrams.mjs";
import { LONG } from "./catalog.mjs";
import { T, bad, date, esc, nm, shotOf, small, yr } from "./base.mjs";
import { made } from "./written.mjs";
export const pic = (id) => `<span class="pc"><img src="${small(shotOf(T.get(id)).file)}" alt=""></span>`;
const COVER = {
  history: () =>
    `<span class="steps">${["superpaint", "macpaint", "mariopaint", "opencanvas", "procreate", "lascauxpro"].map((id) => `<span><img src="/thumbs/cut-${id}.webp" width="420" height="324" alt="${esc(nm(T.get(id)))}"><b>${esc(id === "procreate" ? "2015" : yr(T.get(id)))}</b></span>`).join("")}</span>`,
  oekaki: () =>
    `<span class="pc tri">${["oekakibbs", "paintbbs", "shipainter"].map((id) => `<img src="${small(shotOf(T.get(id)).file)}" alt="">`).join("")}</span>`,
  "ai-built": () => pic("paint-irl"),
  "how-brushes-work": () => `<span class="pc dg">${DRAW.dabs()}</span>`,
  "how-drawing-tablets-work": () => `<span class="pc"><img src="${small("wiki/cintiq.webp")}" alt=""></span>`,
  "natural-media": () => pic("rebelle"),
};
for (const a of LONG) if (!COVER[a.k]) bad.push("no cover for the article " + a.k);
export const cover = (k) => COVER[k]?.() || "",
  minutes = (k) =>
    Math.max(
      1,
      Math.round(
        made
          .get(k)
          .replace(/<ol class="refs">[\s\S]*/, "")
          .replace(/<table[\s\S]*?<\/table>|<[^>]+>/g, " ")
          .split(/\s+/).length / 230,
      ),
    );
export const brief = (d) => date(d).replace(/^([A-Z][a-z]{2})[a-z]+ /, (m, x) => (m === "May " ? m : x + " "));
