// The pages of the articles, apps, features, and categories: their text with a title above and what links to them below.
import { A, begin } from "../lib/text.mjs";
import { NAME, REPO, date, esc, save, span } from "../lib/base.mjs";
import { P, url } from "../lib/catalog.mjs";
import { byline } from "./app.mjs";
import { brief, cover, minutes } from "../lib/covers.mjs";
import { dayOf } from "../lib/dates.mjs";
import { icon } from "../lib/pictures.mjs";
import { linked, made } from "../lib/written.mjs";
import { shell, toc } from "../lib/layout.mjs";
export const writeWritten = () => {
  for (const [k, h] of made) {
    const p = P.get(k);
    begin(k);
    const back = linked.get(k),
      file = p.t ? `apps/${p.t.id}.json` : p.m ? `articles/makers/${p.m.k}.md` : null;
    save(
      p.slug,
      shell(
        p,
        `${p.a ? `<header class="ah"><div><div class="tx"><p class="kind"><a class="ty" href="/wiki/articles">Article</a> ${minutes(k)} min read · Updated ${brief(dayOf(p))}</p><h1>${esc(p.title)}</h1><p class="say">${esc(p.desc)}</p></div><div class="cv" aria-hidden="true">${cover(k)}</div></div></header>` : ""}<div class="page">${toc(h)}<main id="main">${p.a ? "" : `<p class="kind"><a class="ty" href="${p.t?.demo ? url("c:demos-and-experiments") : "/wiki/all" + (p.c ? "#categories" : p.f ? "#featureset" : "")}">${esc(p.type)}</a>${p.t ? ` <span class="yrs">${esc(span(p.t))}</span>` : ""}</p>`}${p.a ? "" : p.t ? `<h1 class="wi">${icon(p.t, 48)}<span>${esc(p.title).replace(/\(now .+\)/, (x) => `<span class="now">${x}</span>`)}</span></h1>` : `<h1>${esc(p.title)}</h1>`}${p.a ? "" : `<p class="upd">${p.t && byline(p.t) ? `By ${byline(p.t)} · ` : ""}Updated ${date(dayOf(p))}</p>`}${h}
<div class="end">${back.length && !p.c ? `<details><summary>Linked from ${back.length} ${back.length === 1 ? "page" : "pages"}</summary><p>${back.map((x) => A(x)).join(", ")}</p></details>` : ""}<details><summary>Cite this page</summary><p>“${esc(p.title)}.” <i>${NAME}</i>. 2draw.net. Updated ${date(dayOf(p))}. <span class="u" data-url></span></p></details><p>Something wrong or missing? <a class="ext" href="${file ? `${REPO}/blob/main/${file}` : `${REPO}/issues`}">${file ? "Edit this record on GitHub" : "Tell us on GitHub"}</a>${file ? ` or see <a class="ext" href="${REPO}/commits/main/${file}">what changed in it</a>` : ""}. <a href="/wiki/feedback">More ways to help</a>.</p></div></main></div>`,
      ),
    );
  }
};
