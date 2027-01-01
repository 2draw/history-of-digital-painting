// The pages of features and categories: lists of apps.
import { A, cite, refList, text } from "../lib/text.mjs";
import { FRESH, KIND, P, THIS, TOPIC, cats } from "../lib/catalog.mjs";
import { bad, cap, esc, features, nm, slug, tools } from "../lib/base.mjs";
import { fig } from "../lib/pictures.mjs";
import { featIcon } from "../lib/buttons.mjs";
import { long } from "./article.mjs";
import { toolRows } from "../lib/lists.mjs";
export const featurePage = (f) => {
  const l = (v) => tools.filter((t) => t.features?.[f.id]?.v === v),
    some = [...l("yes"), ...l("partial")].sort((a, b) => a.year - b.year || nm(a).localeCompare(nm(b))),
    rows = (v) => esc(cap(v.note));
  let h = TOPIC[f.id] ? long(TOPIC[f.id]) : `<p><b>${esc(f.label)}</b>: ${text(f.desc)}</p>`;
  const same = features.filter((x) => x.group === f.group && x !== f);
  h +=
    `<h2 id="tools">Apps with it</h2><p>${some.length} of the ${tools.length} apps and websites here have it, at least in part. The years are the app’s own, not when it gained this. An answer without a footnote still needs a source.</p>` +
    toolRows(some, (t) => {
      const v = t.features[f.id];
      return (v.v === "partial" ? "<i>In part.</i> " : "") + rows(v) + cite(v.src || [], t.id);
    });
  return (
    h +
    `<h2 id="see-also">See also</h2><ul class="cols fi">${same.map((x) => `<li>${featIcon(x.id)}${A("f:" + x.id)}</li>`).join("")}</ul>` +
    refList()
  );
};
// The few categories and articles closest to this one, at the top of its page.
const NEAR = {
  [FRESH]: ["apps-of-the-2020s", "@ai-built", "demos-and-experiments"],
  "Browser drawing apps": ["oekaki-applets-and-boards", "shared-canvases", "drawing-communities"],
  "Oekaki applets and boards": ["@oekaki", "browser-drawing-apps", "drawing-communities"],
  "Shared canvases": ["drawing-games", "drawing-communities"],
  "Drawing games": ["shared-canvases", "drawing-on-game-consoles"],
  "Drawing communities": ["art-websites", "shared-canvases", "browser-drawing-apps"],
  "Desktop painting programs": ["vector-drawing-programs", "phone-and-tablet-apps", "@natural-media"],
  "Vector drawing programs": ["desktop-painting-programs", "@how-brushes-work"],
  "Phone and tablet apps": ["apps-for-ipad", "apps-for-iphone", "apps-for-android", "@how-drawing-tablets-work"],
  "Drawing on game consoles": ["drawing-games"],
  "Apps built with AI": ["@ai-built", "demos-and-experiments"],
  "Demos and experiments": ["apps-built-with-ai"],
  "Open-source apps": ["apps-by-independent-makers"],
  "Apps by independent makers": ["open-source-apps"],
  "Apps on the web": ["browser-drawing-apps"],
  "Apps for iPad": ["apps-for-iphone", "apps-for-mac", "phone-and-tablet-apps"],
  "Apps for iPhone": ["apps-for-ipad", "phone-and-tablet-apps"],
  "Apps for Android": ["phone-and-tablet-apps"],
  "Apps for Mac": ["apps-for-windows", "apps-for-linux", "apps-for-ipad"],
  "Apps for Windows": ["apps-for-mac", "apps-for-linux"],
  "Apps for Linux": ["open-source-apps", "apps-for-mac", "apps-for-windows"],
};
const nearest = (c) => {
  const d = +(/^Apps of the (\d{4})s$/.exec(c.title) || [])[1],
    l = d
      ? [
          ...[d - 10, d + 10].map((y) => `apps-of-the-${y}s`).filter((x) => cats.has("c:" + x)),
          ...(d === Math.floor(THIS / 10) * 10 ? [slug(FRESH)] : []),
        ]
      : NEAR[c.title] || [];
  for (const x of l) if (x[0] === "@" ? !P.has(x.slice(1)) : !cats.has("c:" + x)) bad.push("no related page " + x);
  return l;
};
const near = (l) =>
  l.length ? `<p class="near">Related: ${l.map((x) => (x[0] === "@" ? A(x.slice(1)) : A("c:" + x))).join(" · ")}</p>` : "";
export const categoryPage = (c) => {
  const l = nearest(c);
  return (
    `<p>${c.l.length} ${c.title === KIND.share ? "sites" : c.l.length === 1 ? "app" : c.l.some((t) => t.era === "share") ? "apps and sites" : "apps"}.${c.title === KIND.browser ? ` The early ones ran on Java or Flash.` : c.title === KIND.share ? ` People post art here, mostly made elsewhere. Sites with their own drawing apps, such as ${A("2draw")}, are in ${A("c:" + slug(KIND.social))}.` : ""}${c.title === "Demos and experiments" ? " An app is here when its maker or publisher calls it a demo, an experiment, or a test, or when all its public work took less than a month and then stopped. Being new, small, or unfinished isn’t enough. Each app’s page gives the reason and its source." : ""}</p>${near(l)}` +
    toolRows(c.l, null, c.title === KIND.share ? "Site" : "App") +
    `<h2 id="see-also">Other categories</h2><ul class="cols">${[...cats]
      .filter(([k, x]) => x.g === c.g && x !== c && !l.includes(k.slice(2)))
      .sort(([, a], [, b]) => (c.g === "By decade" ? a.title.localeCompare(b.title, "en", { sensitivity: "base" }) : 0))
      .map(([k]) => `<li>${A(k)}</li>`)
      .join("")}</ul>`
  );
};
// A maker's page: a few words about them, their apps, and anything more that its text has under a heading.
export const makerPage = ({ c, m }) => {
  const at = m.body.search(/^## /m),
    [first, more] = at < 0 ? [m.body, ""] : [m.body.slice(0, at), m.body.slice(at)],
    pic = /^!(\S+)$/m.exec(first);
  return (
    (pic ? `<div class="who"><div>${long(first.replace(pic[0], ""))}</div>${fig(pic[1], "th")}</div>` : long(first)) +
    `<h2 id="apps">Apps</h2>` +
    toolRows(c.l, null, "App") +
    (more && long(more)) +
    `<h2 id="other-makers">Other makers</h2><ul class="cols">${[...cats]
      .filter(([, x]) => x.g === c.g && x !== c)
      .sort(([, a], [, b]) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }))
      .map(([k]) => `<li>${A(k)}</li>`)
      .join("")}</ul>` +
    refList()
  );
};
