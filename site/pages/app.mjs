// The page of an app or an art website.
import { A, cite, refList, text } from "../lib/text.mjs";
import { MARKS } from "./article.mjs";
import { MAKER, P, catsOf } from "../lib/catalog.mjs";
import { TREE } from "../lib/family.mjs";
import { button, featIcon, only, place, placeRow, shop } from "../lib/buttons.mjs";
import { credit, fig, pcite, shown } from "../lib/pictures.mjs";
import { and, cap, date, esc, features, gone, nm, shotOf, slug, small, yr } from "../lib/base.mjs";
import { table } from "../lib/lists.mjs";
const lead = (t) => {
  // the record's one-line summary, joined to the name, with its clipped sentences made whole
  const be = gone(t) ? "was" : "is",
    s = t.summary
      .replace(/(?<=[.!?] )(Made|Aimed|Used in|Meant) /g, (_, x) => `It ${be} ${x.toLowerCase()} `)
      .replace(/(?<=[.!?] )(For) (?=beginners|home|anyone)/g, `It ${be} for `)
      .replace(/(?<=[.!?] )Imports /g, "It imports ")
      .replace(/(?<=[.!?] )Includes /g, "It includes "),
    w = gone(t) ? "was" : "is",
    own = /^(?:[\w.]+['’]s) /.test(s),
    an = /^(An?|The|One) /.test(s),
    mass =
      /^(Desktop painting software|English-language software|Oekaki board software|Drawing, |Interface design|Vector drawing for|Illustration, manga|Illustration, comic)/.test(
        s,
      ),
    plural = /^Adobe’s drawing apps/.test(s);
  const low = own ? s : /^[A-Z]{2}|^(?:Japanese|English)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
  const join =
    an || own
      ? low
      : /^Drawing, /.test(s)
        ? "for " + low
        : /^(Interface|Vector drawing for|Illustration, manga|Illustration, comic)/.test(s)
          ? "a program for " + low.replace(/^vector drawing for/, "vector drawing on").replace(/ (?:program|app) for /, " work, for ")
          : mass
            ? low
            : (/^[aeiou]/i.test(low) && !/^(?:uni|use)/i.test(low) ? "an " : "a ") + low;
  return `<b>${esc(nm(t))}</b> ${plural || / and Artstudio Pro$/.test(nm(t)) ? (gone(t) ? "were" : "are") : w} ${text(join, t.id)}${cite(t.cites?.summary || [], t.id)}`;
};
// Who made it, with each maker who has a page linked to it.
const madeBy = (t) => {
  let h = esc(t.maker);
  for (const k of makers(t)) {
    const n = MAKER[k].names.map(esc).find((x) => h.includes(x));
    if (n) h = h.replace(n, A(k, n));
  }
  return h;
};
const makers = (t) => catsOf.get(t.id).filter((k) => MAKER[k]),
  linkedMaker = (t, k) => MAKER[k]?.names.some((n) => t.maker?.includes(n));
/** "By Adobe", for under the title: everyone it has belonged to, oldest first, or the first of many. An app named after its own company names the people instead. */
export const byline = (t) => {
  const l = [...(t.orgs || [])],
    own = (s) => slug(s).startsWith(slug(nm(t)));
  if (l.some((o) => slug(o) === slug(nm(t)))) {
    const m = t.maker.split(";")[0];
    return own(m) || /^(Not |Un)named/.test(m) ? "" : esc(m);
  }
  for (const m of Object.values(MAKER)) if (t.maker?.includes(m.names[0]) && !l.some((o) => m.names.includes(o))) l.push(m.names[0]);
  const h = l.map((o) => {
    const k = Object.keys(MAKER).find((x) => MAKER[x].names.includes(o));
    return k ? A(k, esc(o)) : esc(o);
  });
  return h.length > 3 ? `${h[0]} and ${h.length - 1} others` : and(h);
};
const infobox = (t) => {
  const s = shotOf(t),
    c = (k) => cite(t.cites?.[k] || [], t.id),
    row = (a, b) => (b ? `<tr><th scope="row">${a}</th><td>${b}</td></tr>` : ""),
    known = (x) => x && !/^unknown/i.test(x);
  return `<aside class="box" aria-label="Facts about ${esc(nm(t))}">${s ? `<figure><a href="${shown(s)}"><img src="${small(s.file)}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}"></a><figcaption>${esc(credit(s))}${pcite(s)}</figcaption></figure>` : ""}<table>${row(/^(people|community)$/.test(t.byKind) ? "Made by" : "Maker", known(t.maker) && madeBy(t) + c("maker"))}${row("Came out", esc(yr(t)) + (t.yearNote ? `<small>${esc(t.yearNote)}${c("year")}</small>` : c("year")))}${row("Ended", t.ended && esc((t.approx?.includes("ended") ? "c. " : "") + t.ended) + (t.endedNote ? `<small>${esc(t.endedNote)}${c("ended")}</small>` : c("ended")))}${row("Brought back", t.revived && esc(t.revived) + (t.revivedNote ? `<small>${esc(t.revivedNote)}${c("revived")}</small>` : c("revived")))}${row("Latest update", t.lastRelease?.date && esc(date(t.lastRelease.date)) + (t.lastRelease.what ? `<small>${esc(t.lastRelease.what)}${cite(t.lastRelease.src || [], t.id)}</small>` : cite(t.lastRelease.src || [], t.id)))}${row("Why a demo", t.demo && esc(t.demo.why) + cite(t.demo.src, t.id))}${row("Runs on", known(t.platforms) && esc(t.platforms) + c("platforms"))}${row("Price", known(t.price) && esc(t.price) + c("price"))}${row("License", known(t.tags?.license) && esc(t.tags.license) + cite(t.features?.opensource?.src || [], t.id))}${row(P.has("how-brushes-work") && MARKS[t.id] ? A("how-brushes-work", "Brushes") : "", MARKS[t.id] && text(MARKS[t.id], t.id, false))}${row("AI-built", t.tags?.ai === "yes" && "Yes" + cite(t.tags.aiSrc || [], t.id))}${row("Built with", known(t.tech) && esc(t.tech) + c("tech"))}${row("From", known(t.origin) && esc(t.origin) + c("origin"))}${(t.url && row(placeRow(t.url), (t.try || []).length && !t.try.some((x) => x.url === t.url) && !shop(t.url) && `<a class="ext" href="${esc(t.url)}">${esc(place(t.url)).replace(/\./g, "<wbr>.")}</a>`)) || ""}</table>${(t.try || []).length ? `<ul class="try">${t.try.map((x) => button(t, x)).join("")}</ul>` : t.url ? `<ul class="try">${only(t)}</ul>` : ""}</aside>`;
};
const catBar = (l) => `<nav class="cats" aria-label="Categories"><b>Categories</b> ${l.map((k) => A(k)).join("")}</nav>`;
// Which answers a page needs: the facts already say where it runs and what it costs.
const TOLD = new Set(["browser", "ipad", "iphone", "android", "desktop"]),
  PRICE = new Set(["free", "once", "subscription", "opensource"]),
  said = (x) => x && !/^(unknown|not (stated|known|checked|specified)|none stated|no license stated)\b/i.test(x),
  worth = (f, c, t) =>
    !!c &&
    (PRICE.has(f.id)
      ? /yes|partial/.test(c.v) && !said(f.id === "opensource" ? t.tags?.license : t.price)
      : TOLD.has(f.id)
        ? /yes|partial/.test(c.v) && !!c.note
        : /yes|partial/.test(c.v));
// Every picture that the page doesn't show above, oldest first. One without a year stays after the one before it.
const gallery = (t) => {
  let y = 0;
  return [
    ...(t.versions || []).filter((v) => v.shot && v.name !== t.storyShot).map((v) => [v.year, v.shot]),
    ...(t.pics || []).map((s) => [+(/\b(?:19|20)\d\d\b/.exec(s.version || "") || [])[0] || 0, s]),
  ]
    .filter(([, s]) => s.file !== shotOf(t)?.file)
    .map(([v, s]) => [(y = +v || y), s])
    .sort((a, b) => a[0] - b[0])
    .map(([, s]) => s);
};
// Use, when it says more than that a few people starred it.
const useOf = (t) => {
  const x = t.traction || "",
    stars = /^([\d,]+) GitHub stars?\.?$/.exec(x);
  if (t.reach?.length || /^(unknown|none|no |see its|new in|in beta)/i.test(x) || (stars && +stars[1].replace(/,/g, "") < 50)) return "";
  return cap(x.replace(/\b\d{4,}(?= GitHub stars)/, (n) => (+n).toLocaleString("en-US")).replace(/([^.!?])$/, "$1."));
};
export const appPage = (t) => {
  const first = lead(t),
    story = text(t.story, t.id),
    box = infobox(t); // in reading order, so the footnotes count up
  let h = `<div class="top">${box}<div class="lead"><p>${first}</p></div><div class="hist"><h2 id="history">History</h2>${t.storyShot ? fig(`${t.id} ${t.storyShot}`, "th lt") : ""}<p>${story}</p></div></div>`;
  if (t.versions?.length) {
    // A website has changes, not versions, and the short names they have on the timeline would only repeat what changed.
    const site = t.era === "share",
      what = (v) => text(cap(v.what || (site ? v.name : "")), t.id) + cite(v.src || [], t.id);
    h +=
      `<h3 id="versions">${site ? "Changes" : "Versions"}</h3>` +
      table(
        site ? ["Year", "What changed"] : ["Year", "Version", "What changed"],
        t.versions.map((v) => (site ? [esc(v.year), what(v)] : [esc(v.year), esc(v.name), what(v)])),
        "ver",
      );
  }
  if (gallery(t).length)
    h += `<h3 id="pictures">Pictures</h3><div class="gal" tabindex="0" role="group" aria-label="Pictures of its versions">${gallery(t)
      .map(
        (s) =>
          `<figure><a href="${shown(s)}"><img src="${small(s.file)}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" loading="lazy"></a><figcaption>${esc(credit(s))}${pcite(s)}</figcaption></figure>`,
      )
      .join("")}</div>`;
  h += TREE(t);
  const on =
    t.era === "share"
      ? []
      : features.filter((f) => worth(f, t.features?.[f.id], t)).sort((a, b) => !!t.features[a.id].note - !!t.features[b.id].note);
  if (on.length) {
    const g = Object.groupBy(on, (f) => f.group);
    h += `<h2 id="featureset">Featureset</h2>${t.strengths && !/^unknown/i.test(t.strengths) ? `<p>${text(t.strengths, t.id)}${cite(t.cites?.strengths || [], t.id)}</p>` : ""}<dl class="ft">${Object.entries(
      g,
    )
      .map(
        ([n, l]) =>
          `<div><dt>${esc(n)}</dt><dd><ul>${l
            .map((f) => {
              const v = t.features[f.id];
              return `<li${v.note ? ' class="nt"' : ""}>${featIcon(f.id)}${A("f:" + f.id)}${v.v === "partial" ? " <i>(in part)</i>" : ""}${v.note ? `<small>${esc(cap(v.note))}${cite(v.src || [], t.id)}</small>` : cite(v.src || [], t.id)}</li>`;
            })
            .join("")}</ul></dd></div>`,
      )
      .join(
        "",
      )}</dl><p class="cap">Not listed: it doesn’t have it, it doesn’t apply, or we couldn’t tell. Each item’s own page has the apps that have it.</p>`;
  }
  const use = useOf(t);
  if (use || t.reach?.length)
    h += `<h2 id="use">Use</h2>${use ? `<p>${text(use, t.id)}${cite(t.cites?.traction || [], t.id)}</p>` : ""}${
      t.reach?.length
        ? `<ul>${[...t.reach]
            .sort((a, b) => a.year - b.year)
            .map((r) => `<li><b>${esc(r.year)}</b>: ${text(r.text, t.id)}${cite(r.src || [], t.id)}</li>`)
            .join("")}</ul>`
        : ""
    }`;
  return h + refList() + catBar(catsOf.get(t.id).filter((k) => !linkedMaker(t, k)));
};
