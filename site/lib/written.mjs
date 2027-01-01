// The bodies of the pages, written once, and which pages link to which.
import { P } from "./catalog.mjs";
import { appPage } from "../pages/app.mjs";
import { begin, refList } from "./text.mjs";
import { categoryPage, featurePage, makerPage } from "../pages/topics.mjs";
import { long } from "../pages/article.mjs";
import { slug } from "./base.mjs";
export const made = new Map();
// A heading's address is its own words, so the search can point at it.
const addressed = (h) => h.replace(/<h2 id="[^"]*"([^>]*)>([^<]*)/g, (m, a, t) => `<h2 id="${slug(t.replace(/&amp;/g, "&"))}"${a}>${t}`);
for (const [k, p] of P) {
  if (["home", "index", "articles", "about", "how-this-site-works", "feedback", "changes", "search", "timeline"].includes(k)) continue;
  begin(k);
  made.set(
    k,
    addressed(p.t ? appPage(p.t) : p.f ? featurePage(p.f) : p.m ? makerPage(p) : p.c ? categoryPage(p.c) : long(p.a.body) + refList()),
  );
}
export const linked = new Map([...P.keys()].map((k) => [k, [...P.values()].filter((x) => x.links.has(k) && !x.c && !x.f).map((x) => x.k)]));
