// A page for every picture: the whole picture, its credits, and where it is shown.
import { A, aside } from "../lib/text.mjs";
import { HOW, I, credit } from "../lib/pictures.mjs";
import { P, url } from "../lib/catalog.mjs";
import { REPO, T, date, esc, nm, save, small, span } from "../lib/base.mjs";
import { shell } from "../lib/layout.mjs";
const chev = (d) =>
  `<svg class="i" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d < 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
export const inOrder = [...I.values()],
  bySame = Object.groupBy(inOrder, (i) => i.t.id),
  called = (i) => (i.t.extra ? i.t.name : nm(i.t)) + (i.s.version ? ", " + i.s.version[0].toUpperCase() + i.s.version.slice(1) : "");
export const writeImages = () => {
  for (const i of inOrder) {
    const { s, t } = i;
    aside();
    const row = (a, x) => (x ? `<tr><th scope="row">${a}</th><td>${x}</td></tr>` : ""),
      set = bySame[t.id],
      at0 = set.indexOf(i),
      others = set.filter((x) => x !== i),
      at = [...i.at].filter((k) => k !== t.id),
      file = T.has(t.id) ? `apps/${t.id}.json` : null;
    const w = /web\.archive\.org\/web\/(\d{4})(\d\d)?(\d\d)?/.exec(s.url || ""),
      when = w && date([w[1], w[2], w[3]].filter(Boolean).join("-"));
    const step = (d, word) => {
      const o = set[(at0 + d + set.length) % set.length];
      return `<a href="/wiki/${o.slug}" aria-label="${word} image: ${esc(called(o))}">${chev(d)}</a>`;
    };
    // A picture viewer, not an article: the whole picture on black, a way back, and its neighbors; the facts are in a window below.
    save(
      i.slug,
      shell(
        { title: "Image: " + called(i), desc: s.alt, pic: true, slug: i.slug, t: { shot: s } },
        `<main id="main"><div class="vw"><nav class="vb" aria-label="Images"><a class="bk" href="${url(t.id)}">${chev(-1)}<span><i>Back to </i>${esc(P.get(t.id).title)}</span></a><span class="ct">Image${set.length > 1 ? ` ${at0 + 1} of ${set.length}` : ""}</span>${set.length > 1 ? `<span class="pn">${step(-1, "Previous")}${step(1, "Next")}</span>` : ""}</nav>
<a class="full" href="/${s.file}"><img src="/${s.file}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}"></a></div>
<div class="page wide"><div class="pi"><h1>${esc(called(i))}</h1><p class="says">${esc(s.alt)}</p>
<div class="im"><section><h2 id="source">Where it’s from</h2><table>${row("Shows", t.extra ? esc(t.name) : A(t.id) + `, ${esc(span(t))}`)}${row(/^([A-Z][a-z]+ )?(\d+, )?\d{4}$/.test(s.version || "") ? "Date" : "Version", esc(s.version))}${row("Picture by", esc(s.by))}${row("Source", s.url ? `<a class="ext" href="${esc(s.url)}">${esc(s.site || new URL(s.url).hostname)}</a>${when ? `<small>as archived ${when}</small>` : ""}` : esc(s.site))}${row("How we got it", s.how !== "other" && HOW[s.how || "captured"])}${row("Saved", s.read && date(s.read))}${row("License", esc(s.license))}${row("Size", `${s.w} × ${s.h} pixels. <a href="/${s.file}">Open the file</a>`)}</table></section>
<section><h2 id="used">Where it’s shown</h2><ul>${[t.id, ...at].map((k) => `<li>${k === "home" ? `<a href="/">Main page</a>` : A(k)}</li>`).join("")}</ul></section></div>
${others.length ? `<h2 id="more">More images ${t.extra ? `in ${esc(P.get(t.id).title)}` : `of ${esc(nm(t))}`}</h2><div class="gal">${others.map((o) => `<figure><a href="/wiki/${o.slug}"><img src="${small(o.s.file)}" width="${o.s.w}" height="${o.s.h}" alt="${esc(o.s.alt)}" loading="lazy"></a><figcaption>${esc(t.extra ? o.t.name : credit(o.s) || nm(t))}</figcaption></figure>`).join("")}</div>` : ""}
<div class="end"><p>Is this yours, or is something wrong? <a href="/wiki/feedback">Tell us</a>, and we’ll fix the credit or take it down.${file ? ` <a class="ext" href="${REPO}/blob/main/${file}">Edit this record on GitHub</a>.` : ""}</p></div></div></div></main>`,
      ),
    );
  }
};
