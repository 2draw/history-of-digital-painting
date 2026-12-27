// The list of every app with its filters, and the list of articles.
import { A, begin } from "../lib/text.mjs";
import { LONG, P, cats, kinds, url } from "../lib/catalog.mjs";
import { bad, esc, features, gone, jp, save, slug, tools, yr } from "../lib/base.mjs";
import { cover, minutes } from "../lib/covers.mjs";
import { icon } from "../lib/pictures.mjs";
import { shell } from "../lib/layout.mjs";
import { tagIcon } from "../lib/buttons.mjs";
const byFeature = () =>
  Object.entries(Object.groupBy(features, (f) => f.group))
    .map(([g, l]) => `<div><dt>${esc(g)}</dt><dd>${l.map((f) => A("f:" + f.id)).join(", ")}</dd></div>`)
    .join("");
export const az = [...P.values()]
    .filter((p) => p.t)
    .sort((a, b) => a.title.replace(/^[^\p{L}\p{N}]+/u, "").localeCompare(b.title, "en", { sensitivity: "base" })),
  letter = (p) => {
    const c = p.title[0].toUpperCase();
    return /[A-Z]/.test(c) ? c : jp(p.title[0]) ? "あ" : "0–9";
  };
const groups = Object.groupBy(az, letter),
  order = Object.keys(groups).sort((a, b) => (a === "0–9" ? -1 : b === "0–9" ? 1 : a === "あ" ? 1 : b === "あ" ? -1 : a < b ? -1 : 1));
// Tags: short words on every entry, and the same words as filters above the list.
const TYPE = {
  studio: "Desktop",
  vector: "Vector",
  mobile: "Phone and tablet",
  console: "Game console",
  applet: "Oekaki",
  browser: "Browser",
  canvas: "Shared canvas",
  game: "Drawing game",
  social: "Community",
  share: "Art website",
};
const TAGS = [
  ["Type", Object.values(TYPE)],
  ["Runs on", ["Web", "Mac", "Windows", "Linux", "iPad", "iPhone", "Android"]],
  ["Cost", ["Free", "Freemium", "Paid"]],
  ["More", ["Built with AI", "Open source", "Independent maker", "Demo", "Discontinued"]],
  ["Decade", [...new Set(tools.map((t) => Math.floor(t.year / 10) * 10 + "s"))].sort()],
];
const tagsOf = (p) => {
  const t = p.t,
    s = t.tags || {},
    l = [
      ...kinds(t).map((k) => TYPE[k]),
      ...(s.platforms || []).filter((x) => x !== "Other" && x !== "Console"),
      { free: "Free", "free with paid extras": "Freemium", paid: "Paid" }[s.cost],
      s.ai === "yes" && "Built with AI",
      s.open === "yes" && "Open source",
      t.size === "indie" && "Independent maker",
      t.demo && "Demo",
      gone(t) && "Discontinued",
      Math.floor(t.year / 10) * 10 + "s",
    ];
  return [...new Set(l.filter(Boolean))];
};
export const every = new Set(TAGS.flatMap(([, l]) => l)),
  tagged = new Map(az.map((p) => [p.k, tagsOf(p)]));
for (const [k, l] of tagged) for (const x of l) if (!every.has(x)) bad.push(`tag ${x} on ${k}`);
const count = (x) => [...tagged.values()].filter((l) => l.includes(x)).length;
export const tagGroups = TAGS.map(
  ([g, l]) =>
    `<div class="tg" role="group" aria-label="${g}"><span>${g}</span><p>${l.map((x) => `<button type="button" aria-pressed="false" data-tag="${slug(x)}">${tagIcon(x)}<span>${esc(x)}</span> <small>${count(x)}</small></button>`).join("")}</p></div>`,
).join("");
const tagBox = `<details class="tb" id="tb" open><summary><b>Filter by tag</b> <span id="tnow"></span></summary><div>${tagGroups}<button type="button" id="tgo" hidden></button></div></details>`;
const tagRow = (p) => {
  const l = tagged.get(p.k).filter((x) => !/^\d{4}s$/.test(x));
  return `<span class="tags">${l.map((x) => `<button type="button" tabindex="-1" data-tag="${slug(x)}">${esc(x)}</button>`).join("")}</span>`;
};
export const writeAll = () => {
  begin("index");
  save(
    "all",
    shell(
      P.get("index"),
      `<div class="page wide"><main id="main"><h1>Apps and sites</h1><p id="found" role="status">All ${az.length}, A to Z, then their <a href="#featureset">featureset</a> and <a href="#categories">categories</a>. The ${LONG.length} longer <a href="/wiki/articles">articles</a> have their own page.</p>${tagBox}<div id="list"><nav class="az" aria-label="Letters">${order.map((l) => `<a href="#l-${l === "0–9" ? "0" : l === "あ" ? "ja" : l}">${l}</a>`).join("")}</nav>${order.map((l) => `<section class="ls"><h2 id="l-${l === "0–9" ? "0" : l === "あ" ? "ja" : l}">${l}</h2><ul>${groups[l].map((p) => `<li data-t="${tagged.get(p.k).map(slug).join(" ")}">${p.t ? icon(p.t, 24) : '<i class="ic"></i>'}<span>${A(p.k)}${p.t ? ` <small>${esc(yr(p.t))}</small>` : ""}${tagRow(p)}</span></li>`).join("")}</ul></section>`).join("")}</div><h2 id="featureset">Featureset</h2><p>Each of these ${features.length} items has a page with the apps that have it.</p><dl class="ft by2">${byFeature()}</dl><h2 id="categories">Categories</h2><div class="cg">${Object.entries(
        Object.groupBy([...cats], ([, c]) => c.g),
      )
        .map(
          ([g, l]) =>
            `<div><h3>${g}</h3><ul>${l
              .sort((a, b) =>
                g === "By decade"
                  ? a[1].title < b[1].title
                    ? -1
                    : 1
                  : b[1].l.length - a[1].l.length || a[1].title.localeCompare(b[1].title),
              )
              .map(([k, c]) => `<li>${A(k)} <small>${c.l.length}</small></li>`)
              .join("")}</ul></div>`,
        )
        .join("")}</div></main></div>`,
    ),
  );
  save(
    "articles",
    shell(
      P.get("articles"),
      `<div class="page wide"><main id="main"><h1>Articles</h1><p>Stories and explainers. Each program also has a page of its own, in <a href="/wiki/all">Apps</a>.</p><ul class="acs" role="list">${LONG.map((a) => `<li><a href="${url(a.k)}"><span class="cv" aria-hidden="true">${cover(a.k)}</span><b>${esc(a.title)}</b><span class="say">${esc(a.desc)}</span><small>${minutes(a.k)} min read</small></a></li>`).join("")}</ul></main></div>`,
    ),
  );
};
