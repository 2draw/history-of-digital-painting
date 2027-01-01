// What every page has around its text: the head, the bar, and the foot.
import fs from "node:fs";
import { HERE, NAME, REPO, esc, root } from "./base.mjs";
import { dayOf } from "./dates.mjs";
import { face } from "./card-specs.mjs";
/** The maker's own words. */
export const WORDS = JSON.parse(fs.readFileSync(root + "data/words.json", "utf8"));
export const toc = (h) => {
  const l = [...h.matchAll(/<h2 id="([\w-]+)">(.*?)<\/h2>/g)];
  return l.length > 2
    ? `<nav class="toc" aria-label="Contents"><details open><summary>Contents</summary><ol><li><a href="#top">Overview</a></li>${l.map((m) => `<li><a href="#${m[1]}">${m[2]}</a></li>`).join("")}</ol></details></nav>`
    : "";
};
const note = `<p class="note" role="note">${WORDS.note}</p>`;
// The main page's notice also has the under construction sign.
export const signed = note.replace(
  /<p class="note"([^>]*)>([\s\S]*)<\/p>/,
  (m, a, words) =>
    `<p class="note uc"${a}><picture><source media="(prefers-reduced-motion:reduce)" srcset="/wiki/construction.png"><img src="/wiki/construction.gif" width="40" height="40" alt=""></picture><span><strong>Under construction</strong>${words}</span></p>`,
);
// What search engines and link previews read. A picture's page and the search page stay out of the results: the article that shows the picture is the one to find.
const ME = { "@type": "Person", name: "Marcello Bastéa-Forte", url: "https://2draw.net/", sameAs: ["https://x.com/marcello3d"] },
  ORG = { "@type": "Organization", name: "2draw.net", url: "https://2draw.net/" };
export const web = (p, home) => HERE + (home ? "" : "wiki/" + p.slug);
const meta = (p, home) => {
  const title = home ? NAME : `${p.m ? "Apps by " : ""}${p.title}${p.f ? " (feature)" : ""} | ${NAME}`,
    u = web(p, home),
    hide = p.pic || p.k === "search" || p.lost,
    pic = face(p, home),
    tag = (k, v, a = "property") => `<meta ${a}="${k}" content="${esc(v)}">`,
    crumbs = [
      [NAME, HERE],
      ...(p.t || p.f || p.c ? [["Apps", HERE + "wiki/all"]] : p.a ? [["Articles", HERE + "wiki/articles"]] : []),
      [p.title, u],
    ];
  const ld = {
    "@context": "https://schema.org",
    "@graph": home
      ? [{ "@type": "WebSite", "@id": HERE + "#site", url: HERE, name: NAME, description: p.desc, inLanguage: "en", publisher: ORG }]
      : [
          {
            "@type": p.a ? "Article" : "WebPage",
            "@id": u,
            url: u,
            [p.a ? "headline" : "name"]: p.title,
            description: p.desc,
            inLanguage: "en",
            isPartOf: { "@id": HERE + "#site" },
            author: ME,
            publisher: ORG,
            ...(p.type && p.type !== "About" ? { dateModified: dayOf(p) } : {}),
            image: pic.url,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
          },
        ],
  };
  return (
    `<title>${esc(title)}</title><meta name="description" content="${esc(p.desc)}">` +
    (hide
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${u}"><meta name="robots" content="max-image-preview:large">`) +
    (p.lost
      ? ""
      : `
${tag("og:site_name", NAME)}${tag("og:title", home ? NAME : p.t || p.a || p.pic ? p.title : `${p.m ? "Apps by " : ""}${p.title} | ${NAME}`)}${tag("og:description", p.desc)}${tag("og:url", u)}${tag("og:type", home ? "website" : "article")}${tag("og:image", pic.url)}${tag("og:image:width", pic.w)}${tag("og:image:height", pic.h)}${tag("og:image:alt", pic.alt)}${tag("twitter:card", "summary_large_image", "name")}${tag("twitter:creator", "@marcello3d", "name")}`) +
    (hide
      ? ""
      : `
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`) +
    "\n"
  );
};
export const shell = (p, body, home) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${meta(p, home)}<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png"><link rel="apple-touch-icon" href="/icon-180.png">${["dotgothic16n-400", "mplus1p-400"].map((f) => `<link rel="preload" href="/fonts/${f}-latin.woff2" as="font" type="font/woff2" crossorigin>`).join("")}<link rel="stylesheet" href="/wiki/wiki.css"></head>
<body${home ? ' class="home"' : p.k === "timeline" ? ' class="tl-page"' : p.pic ? ' class="pic"' : ""} id="top"><a class="skip" href="#main">Skip to the page</a>
${home ? '<div class="hm">' : ""}<header class="bar"><a class="logo" href="/"><img src="/icon-96.png" width="28" height="28" alt="">${NAME}</a><form class="find" role="search" action="/wiki/search"><label class="sr" for="q">Search the articles and apps</label><input id="q" type="search" placeholder="Search" autocomplete="off" name="q" role="combobox" aria-expanded="false" aria-controls="hits"><ul id="hits" role="listbox" hidden></ul></form><a class="ib" id="fb" href="/wiki/search" aria-label="Search"><svg class="i" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10 4a6 6 0 1 1 0 12a6 6 0 0 1 0-12M14.5 14.5L21 21" fill="none" stroke="currentColor" stroke-width="2"/></svg></a><a class="ib" href="/wiki/all" aria-label="All apps"><svg class="i" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11" fill="none" stroke="currentColor" stroke-width="2"/></svg></a><nav class="nav" aria-label="Site">${[
  ["articles", "Articles", p.a || p.k === "articles"],
  ["all", "Apps", p.t || p.f || p.c || p.k === "index"],
  ["timeline", "Timeline", p.k === "timeline"],
  ["feedback", "Feedback", p.k === "feedback", "fb"],
]
  .map(([u, l, on, c]) => `<a href="/wiki/${u}"${c ? ` class="${c}"` : ""}${on ? ' aria-current="true"' : ""}>${l}</a>`)
  .join("")}<a href="/wiki/all" id="rnd">Random</a></nav></header>
${body}${home ? "</div>" : ""}
${p.k === "timeline" ? "" : `<footer class="foot">${p.k === "home" ? "" : note}<p><a href="/wiki/about">About</a> · <a href="/wiki/changes">Changelog</a> · <a href="${REPO}">Open source on GitHub</a>: MIT code, CC BY 4.0 text and data</p></footer>`}
${p.k === "timeline" ? `<script src="/wiki/map.js" defer></script>` : ""}<script src="/wiki/wiki.js" defer></script></body></html>`;
